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

    const pMat = (col, ns = 0.2) => (typeof bMat === "function" ? bMat(col, ns) : (typeof smMat === "function" ? smMat(col, ns) : new THREE.MeshLambertMaterial({ color: col })));
    const sMat = (col, ns = 0.22) => (typeof smMat === "function" ? smMat(col, ns) : pMat(col, ns));

    const makeLetterSign = (letter, bgHex, fgHex, w = 1.15, h = 1.05) => {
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
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      mesh.userData.isDistrictCanvasSign = true;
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
    // 37 棟真 3D 貼地折紙建築定義（全部基底嚴格從 y = 0 長出！）
    // =========================================================================
    const buildDistrictBuilding3D = (buildingId) => {
      const grp = new THREE.Group();
      const spinners = [];
      grp.userData.spinners = spinners;
      let built = null;

      switch (buildingId) {
        // --- 🌿 翡翠生態鎮（13 棟）---
        case "bld_meadow": {
          // 厚實貼地草坪花圃庭院＋低矮木柵欄＋紙雕野花
          const turf = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.22, 3.55), sMat("#94bd74"));
          turf.position.y = 0.11; turf.receiveShadow = true; turf.castShadow = true;
          const rim = new THREE.Mesh(new THREE.BoxGeometry(3.72, 0.12, 3.72), sMat("#a67c52"));
          rim.position.y = 0.06;
          grp.add(rim, turf);
          // 4 角短木樁與橫欄
          [[-1.65, -1.65], [1.65, -1.65], [-1.65, 1.65], [1.65, 1.65]].forEach(([px, pz]) => {
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.18), sMat("#8a6240"));
            post.position.set(px, 0.31, pz); post.castShadow = true;
            grp.add(post);
          });
          [[-1.65, 0, Math.PI / 2], [1.65, 0, Math.PI / 2], [0, -1.65, 0]].forEach(([rx, rz, ry]) => {
            const rail = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.11, 0.1), sMat("#b88958"));
            rail.position.set(rx, 0.44, rz); rail.rotation.y = ry;
            grp.add(rail);
          });
          if (plazaKit?.makeProp) {
            const fA = plazaKit.makeProp("flowerA"); fA.scale.setScalar(0.7); fA.position.set(-0.7, 0.18, -0.5);
            const fB = plazaKit.makeProp("flowerB"); fB.scale.setScalar(0.65); fB.position.set(0.75, 0.18, 0.45);
            const bA = plazaKit.makeProp("bushA"); bA.scale.setScalar(0.55); bA.position.set(0.5, 0.18, -0.65);
            grp.add(fA, fB, bA);
          }
          break;
        }
        case "bld_spring_well": {
          // 八角石砌淨水井＋雙木柱小尖頂＋藍水波面
          const curb = P3.prismFold(P2.shape.ngon(8, 1.25), {
            h: 0.92, roof: "none", center: true, paper, seed: 502, print: printOpts,
            paints: { wall: (P) => { P.fill("#cbc1ae"); P.felt(0.65); } },
          });
          const water = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.06, 0.14, 8), sMat("#73c2d4", 0.12));
          water.position.y = 0.72; water.rotation.y = Math.PI / 8;
          const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.72, 1.82, 0.14, 8), sMat("#e2d6be"));
          pad.position.y = 0.07; pad.rotation.y = Math.PI / 8; pad.receiveShadow = true;
          grp.add(pad, curb, water);
          [-1.02, 1.02].forEach((px) => {
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.85, 0.18), sMat("#7a5234"));
            post.position.set(px, 1.68, 0); post.castShadow = true;
            grp.add(post);
          });
          const roof = P3.boxFold({
            w: 2.65, d: 1.85, wallH: 0.12, roofH: 0.95, overhang: 0.14, paper, seed: 503, print: printOpts,
            paints: {
              front: (P) => { P.fill("#7a5234"); },
              gable: (P) => { P.fill("#6a462a"); },
              roof: paintPencilRoof(P2, "#b56a4e", 4),
            },
          });
          roof.position.set(0, 2.52, 0.92);
          const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.34, 8), sMat("#b88450"));
          bucket.position.set(0.15, 1.48, 0);
          const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.15, 6), sMat("#68442a"));
          bar.rotation.z = Math.PI / 2; bar.position.set(0, 1.9, 0);
          grp.add(roof, bucket, bar);
          break;
        }
        case "bld_solar_patch": {
          // 暖木花床＋陽光斜置玻璃採光板＋向日葵
          const bed = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.24, 3.0), sMat("#c99d6a"));
          bed.position.y = 0.12; bed.castShadow = true;
          const soil = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.18, 2.65), sMat("#78563c"));
          soil.position.y = 0.2;
          grp.add(bed, soil);
          [-0.78, 0.78].forEach((sx) => {
            const stand = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.92, 0.14), sMat("#6d7b85"));
            stand.position.set(sx, 0.65, -0.35);
            const panel = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.1, 1.42), sMat("#3f6f99", 0.08));
            panel.position.set(sx, 1.15, -0.32); panel.rotation.x = 0.42; panel.castShadow = true;
            grp.add(stand, panel);
          });
          if (plazaKit?.makeProp) {
            const sf1 = plazaKit.makeProp("sunflower"); sf1.scale.setScalar(0.85); sf1.position.set(-0.75, 0.22, 0.78);
            const sf2 = plazaKit.makeProp("sunflower"); sf2.scale.setScalar(0.75); sf2.position.set(0.75, 0.22, 0.85);
            grp.add(sf1, sf2);
          }
          break;
        }
        case "bld_pasture": {
          // 牧場小紅穀倉＋圍欄草坪＋小綿羊
          const base = new THREE.Mesh(new THREE.BoxGeometry(3.75, 0.18, 3.75), sMat("#9ec278"));
          base.position.y = 0.09; base.receiveShadow = true;
          grp.add(base);
          const barn = makeBoxHouse({ w: 2.5, d: 2.1, wallH: 1.85, roofH: 1.25, wall: "#d48474", trim: "#f5ebd8", shutter: "#f5ebd8", archDoor: true, roof: "#7c6558", seed: 511 });
          barn.position.set(-0.45, 0.14, 0.1);
          grp.add(barn);
          if (plazaKit?.makeProp) {
            const sh1 = plazaKit.makeProp("sheep"); sh1.scale.setScalar(0.82); sh1.position.set(1.05, 0.14, 0.75);
            const sh2 = plazaKit.makeProp("sheep"); sh2.scale.setScalar(0.72); sh2.position.set(0.7, 0.14, -0.78);
            const f1 = plazaKit.makeProp("fence"); f1.scale.setScalar(0.55); f1.position.set(1.0, 0.14, 1.55);
            grp.add(sh1, sh2, f1);
          }
          break;
        }
        case "bld_wetland_park": {
          // 淺藍生態池＋木棧觀景橋＋蘆葦與紙雕小鴨
          const rim = P3.prismFold(P2.shape.ngon(8, 1.92), {
            h: 0.26, roof: "none", center: true, paper, seed: 521, print: printOpts,
            paints: { wall: (P) => { P.fill("#c5ba9c"); P.felt(0.6); } },
          });
          const pool = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 1.78, 0.14, 8), sMat("#79c4d4", 0.12));
          pool.position.y = 0.14; pool.rotation.y = Math.PI / 8;
          const dock = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.92), sMat("#b88a5b"));
          dock.position.set(0, 0.28, 0.45); dock.castShadow = true;
          grp.add(rim, pool, dock);
          if (plazaKit?.makeProp) {
            const r1 = plazaKit.makeProp("reed"); r1.scale.setScalar(0.85); r1.position.set(-1.15, 0.18, -0.75);
            const r2 = plazaKit.makeProp("reed"); r2.scale.setScalar(0.78); r2.position.set(1.1, 0.18, -0.68);
            const dk = plazaKit.makeProp("duck"); dk.scale.setScalar(0.82); dk.position.set(-0.35, 0.22, -0.55);
            grp.add(r1, r2, dk);
          }
          break;
        }
        case "bld_wind_turbine": {
          // 錐形白紙風力塔＋三葉旋轉風扇葉片
          const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.32, 0.22, 8), sMat("#d6d0c0"));
          pad.position.y = 0.11;
          const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.36, 4.9, 10), pMat("#faf7f0"));
          tower.position.y = 2.55; tower.castShadow = true;
          const nacelle = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.92), pMat("#e4ece8"));
          nacelle.position.set(0, 5.02, 0.12);
          const hub = new THREE.Group();
          hub.position.set(0, 5.02, 0.62);
          for (let i = 0; i < 3; i++) {
            const arm = new THREE.Group();
            arm.rotation.z = (i * Math.PI * 2) / 3;
            const blade = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.25, 0.08), pMat("#f2f7f5"));
            blade.position.y = 1.12; blade.castShadow = true;
            const tip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 0.09), pMat("#6ba682"));
            tip.position.y = 2.08;
            arm.add(blade, tip);
            hub.add(arm);
          }
          const nose = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), pMat("#6ba682"));
          hub.add(nose);
          hub.userData.spinAxis = "z";
          spinners.push(hub);
          grp.add(pad, tower, nacelle, hub);
          break;
        }
        case "bld_hydro_mill": {
          const mill = makeBoxHouse({ w: 2.9, d: 2.4, wallH: 2.4, roofH: 1.45, wall: "#e8dfc8", trim: "#7c5a3e", shutter: "#5d90a8", roof: "#6c8c98", seed: 531 });
          grp.add(mill);
          // 側面旋轉木水車
          const wheel = new THREE.Group();
          wheel.position.set(1.62, 1.08, 0);
          const rim = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.11, 6, 14), sMat("#8a5d38"));
          rim.rotation.y = Math.PI / 2;
          wheel.add(rim);
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.85, 0.14), sMat("#a67648"));
            spoke.rotation.x = a;
            wheel.add(spoke);
          }
          wheel.userData.spinAxis = "x";
          spinners.push(wheel);
          grp.add(wheel);
          break;
        }
        case "bld_clocktower": built = buildMiniClocktower("#5f937a", 541); grp.add(built); break;
        case "bld_blacksmith": built = buildMiniForge("#685a52", "#eb793d", "anvil", 551); grp.add(built); break;
        case "bld_library": built = buildMiniLibrary("#4d8267", "#f5e9c8", "#4e8064", 561); grp.add(built); break;
        case "bld_bank": built = buildMiniBank("#cfa354", "#f5f0e0", "#7c6244", 571); grp.add(built); break;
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
          const stoneWallMat = new THREE.MeshLambertMaterial({ map: stoneTex, normalMap: paper?.normalMap || null });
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
            new THREE.MeshLambertMaterial({ map: floorTex, normalMap: paper?.normalMap || null })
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
          const soilMat = new THREE.MeshLambertMaterial({ map: soilTex, normalMap: paper?.normalMap || null });
          const turfMat = new THREE.MeshLambertMaterial({ map: grassTex, normalMap: paper?.normalMap || null });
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

        // --- ⚓ 英語商業港（12 棟）---
        case "bld_word_subject": {
          const st = plazaKit?.makeProp ? plazaKit.makeProp("stall", 961) : makeBoxHouse({ w: 2.6, d: 1.8, wallH: 1.8, roofH: 0.8, wall: "#eee3cf", trim: "#597c94", roof: "#3b769e", seed: 601 });
          if (st) { st.scale.setScalar(0.95); grp.add(st); }
          const sg = makeLetterSign("S", "#eaf4fb", "#1e5f87", 0.96, 0.96);
          sg.position.set(0, 3.35, 0.45);
          grp.add(sg);
          break;
        }
        case "bld_word_verb": {
          const bk = makeBoxHouse({ w: 3.1, d: 2.4, wallH: 2.2, roofH: 1.35, wall: "#f2c4ba", trim: "#8a5a48", shutter: "#9cb894", roof: "#c4684e", seed: 611 });
          grp.add(bk);
          addAwning(grp, 2.1, 1.25, 1.45, "#d46a4e", "#fdf6e6", 612);
          const sg = makeLetterSign("V", "#fff0ea", "#ad4422", 0.96, 0.96);
          sg.position.set(0, 4.18, 0.35);
          grp.add(sg);
          break;
        }
        case "bld_word_object": {
          const ob = makeBoxHouse({ w: 3.0, d: 2.3, wallH: 2.15, roofH: 1.3, wall: "#e2ebd8", trim: "#4d7864", shutter: "#d4887c", roof: "#4c8b6e", seed: 621 });
          grp.add(ob);
          const gift = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.82, 0.92), pMat("#e87c74"));
          gift.position.set(0, 3.85, 0); gift.castShadow = true;
          const rib = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.16, 0.98), pMat("#f2c852"));
          rib.position.set(0, 3.9, 0);
          const sg = makeLetterSign("O", "#eaf7f0", "#226648", 0.88, 0.88);
          sg.position.set(0, 1.75, 1.28);
          grp.add(gift, rib, sg);
          break;
        }
        case "bld_svo_cafe": {
          const cf = makeBoxHouse({ w: 3.3, d: 2.45, wallH: 2.35, roofH: 1.3, wall: "#ebd8bc", trim: "#466e88", shutter: "#5d90b0", roof: "#3c6c8c", seed: 631 });
          grp.add(cf);
          addAwning(grp, 2.4, 1.32, 1.5, "#3c6c8c", "#faf5ea", 632);
          const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.4, 0.72, 12), pMat("#fffcf2"));
          cup.position.set(0, 4.02, 0);
          const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.56, 0.12, 12), pMat("#d8e8f2"));
          rim.position.set(0, 3.66, 0);
          grp.add(rim, cup);
          break;
        }
        case "bld_phrase_plaza": {
          built = buildMiniLibrary("#3b7394", "#f0e6d2", "#3b7394", 641);
          grp.add(built);
          break;
        }
        case "bld_trade_pier": {
          const deck = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.36, 3.4), sMat("#b88a5b"));
          deck.position.y = 0.18; deck.receiveShadow = true; deck.castShadow = true;
          const cranePole = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.4, 0.28), sMat("#734f32"));
          cranePole.position.set(-0.95, 1.9, -0.75);
          const craneArm = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.2, 0.2), sMat("#734f32"));
          craneArm.position.set(0.05, 3.45, -0.75);
          const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.2, 6), sMat("#4a382a"));
          rope.position.set(0.95, 2.8, -0.75);
          const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.95), sMat("#cfa06e"));
          c1.position.set(0.85, 0.78, 0.65); c1.castShadow = true;
          const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.68, 0.78), sMat("#b57e4e"));
          c2.position.set(-0.65, 0.68, 0.85); c2.rotation.y = 0.25; c2.castShadow = true;
          grp.add(deck, cranePole, craneArm, rope, c1, c2);
          break;
        }
        case "bld_lighthouse_post": {
          // 紅白海港燈塔郵局＋旋轉暖光燈頂
          const base = makeBoxHouse({ w: 2.6, d: 2.1, wallH: 1.85, roofH: 0.9, wall: "#f5efe0", trim: "#597c94", roof: "#c9584a", seed: 651 });
          base.position.set(-0.45, 0, 0.15);
          const tBot = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.72, 1.8, 12), pMat("#fffcf2"));
          tBot.position.set(0.92, 0.9, -0.2); tBot.castShadow = true;
          const tMid = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.56, 1.25, 12), pMat("#d4584c"));
          tMid.position.set(0.92, 2.4, -0.2);
          const tTop = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 1.0, 12), pMat("#fffcf2"));
          tTop.position.set(0.92, 3.5, -0.2);
          const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.56, 10), new THREE.MeshBasicMaterial({ color: "#ffe58c" }));
          lamp.position.set(0.92, 4.28, -0.2);
          const cap = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.65, 10), pMat("#c94c40"));
          cap.position.set(0.92, 4.86, -0.2);
          grp.add(base, tBot, tMid, tTop, lamp, cap);
          break;
        }
        case "bld_harbor_clock": built = buildMiniClocktower("#3b6e94", 661); grp.add(built); break;
        case "bld_harbor_forge": built = buildMiniForge("#4e606e", "#f08844", "anchor", 671); grp.add(built); break;
        case "bld_harbor_lib": built = buildMiniLibrary("#2e6b92", "#eef3f6", "#316e96", 681); grp.add(built); break;
        case "bld_harbor_bank": built = buildMiniBank("#d4a448", "#f7f3ea", "#4a6c82", 691); grp.add(built); break;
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
          const dockMat = new THREE.MeshLambertMaterial({ map: dockPlankTex, normalMap: paper?.normalMap || null });
          const brickMat = new THREE.MeshLambertMaterial({ map: brickTex, normalMap: paper?.normalMap || null });
          const stoneBaseMat = new THREE.MeshLambertMaterial({ map: ashlarTex, normalMap: paper?.normalMap || null });
          const roofMat = new THREE.MeshLambertMaterial({ map: roofTex, normalMap: paper?.normalMap || null });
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

        // --- 📐 數學幾何城（12 棟）---
        case "bld_unit_block": {
          const blk = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.72, 3.45), sMat("#ebe0c6"));
          blk.position.y = 0.36; blk.castShadow = true; blk.receiveShadow = true;
          const cap = new THREE.Mesh(new THREE.BoxGeometry(3.22, 0.14, 3.22), sMat("#f7f0de"));
          cap.position.y = 0.76;
          [[-1.42, -1.42], [1.42, -1.42], [-1.42, 1.42], [1.42, 1.42]].forEach(([bx, bz]) => {
            const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.22, 8), pMat("#cfa354"));
            stud.position.set(bx, 0.86, bz);
            grp.add(stud);
          });
          grp.add(blk, cap);
          break;
        }
        case "bld_pipe_half": {
          const base = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.26, 2.6), sMat("#d9cfb8"));
          base.position.y = 0.13;
          const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 3.1, 12), pMat("#c99848"));
          pipe.rotation.z = Math.PI / 2; pipe.position.set(0, 0.95, 0); pipe.castShadow = true;
          const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 1.25, 12), sMat("#72bfd6", 0.1));
          tank.position.set(0, 1.55, -0.35);
          const sg = makeLetterSign("1/2", "#eef7fc", "#1c5e80", 1.28, 0.82);
          sg.position.set(0, 1.55, 0.82);
          grp.add(base, pipe, tank, sg);
          break;
        }
        case "bld_pipe_quarter": {
          const base = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.24, 2.5), sMat("#d9cfb8"));
          base.position.y = 0.12;
          const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 2.8, 10), pMat("#d4a454"));
          p1.rotation.z = Math.PI / 2; p1.position.set(0, 0.78, 0);
          const p2 = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 2.1, 10), pMat("#d4a454"));
          p2.rotation.x = Math.PI / 2; p2.position.set(0, 0.78, 0);
          const beaker = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.4, 1.05, 10), sMat("#8ad0e4", 0.1));
          beaker.position.set(0, 1.32, -0.25);
          const sg = makeLetterSign("1/4", "#eef7fc", "#236282", 1.24, 0.78);
          sg.position.set(0, 1.32, 0.72);
          grp.add(base, p1, p2, beaker, sg);
          break;
        }
        case "bld_budget_mint": {
          const gz = plazaKit?.makeProp ? plazaKit.makeProp("gazebo") : makeBoxHouse({ w: 2.8, d: 2.8, wallH: 2.2, roofH: 1.4, wall: "#eee3cc", trim: "#8c6532", roof: "#b58234", seed: 705 });
          if (gz) { gz.scale.setScalar(0.68); grp.add(gz); }
          const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.14, 12), pMat("#f2c249"));
          coin.rotation.x = Math.PI / 2; coin.position.set(0, 3.85, 0);
          grp.add(coin);
          break;
        }
        case "bld_square_plaza": {
          const base = P3.prismFold(P2.shape.ngon(8, 1.98), {
            h: 0.42, roof: "flat", center: true, paper, seed: 711, print: printOpts,
            paints: { wall: (P) => { P.fill("#dfd4bc"); }, roof: (P) => { P.fill("#f4ecda"); } },
          });
          const water = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 0.16, 8), sMat("#7ec2d4", 0.1));
          water.position.y = 0.46; water.rotation.y = Math.PI / 8;
          const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), pMat("#d9a441"));
          spire.position.y = 1.65; spire.castShadow = true;
          spire.userData.spinAxis = "y";
          spinners.push(spire);
          grp.add(base, water, spire);
          break;
        }
        case "bld_aqueduct_hub": {
          // 高腳木石配平水塔＋藍水位刻度
          [[-0.85, -0.85], [0.85, -0.85], [-0.85, 0.85], [0.85, 0.85]].forEach(([lx, lz]) => {
            const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.35, 0.24), sMat("#8a6240"));
            leg.position.set(lx, 1.18, lz); leg.castShadow = true;
            grp.add(leg);
          });
          const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 1.75, 14), sMat("#73c0d8", 0.1));
          tank.position.y = 3.15; tank.castShadow = true;
          const roof = new THREE.Mesh(new THREE.ConeGeometry(1.48, 1.1, 14), pMat("#b88234"));
          roof.position.y = 4.55;
          grp.add(tank, roof);
          break;
        }
        case "bld_budget_hall": built = buildMiniBank("#a8782c", "#f5ebd4", "#6e522c", 721); grp.add(built); break;
        case "bld_math_clock": built = buildMiniClocktower("#c99438", 731); grp.add(built); break;
        case "bld_math_forge": built = buildMiniForge("#8c652e", "#f5bc48", "gear", 741); grp.add(built); break;
        case "bld_math_lib": built = buildMiniLibrary("#9e7430", "#f5ecd8", "#8f6528", 751); grp.add(built); break;
        case "bld_math_bank": built = buildMiniBank("#e0b248", "#fcf6e6", "#8c6528", 761); grp.add(built); break;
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

          const creamMat = new THREE.MeshLambertMaterial({ map: creamTex, normalMap: paper?.normalMap || null });
          const plazaMat = new THREE.MeshLambertMaterial({ map: plazaTex, normalMap: paper?.normalMap || null });
          const ivoryTrimMat = pMat("#e8dcc4", 0.14);
          const ivoryCapMat = pMat("#dcd0b6", 0.16);
          const goldMat = new THREE.MeshLambertMaterial({ map: goldTex, normalMap: paper?.normalMap || null });
          const goldTrimMat = pMat("#dfba54", 0.10);
          const goldBrightMat = pMat("#f0cf6a", 0.10);
          const glassWinMat = new THREE.MeshLambertMaterial({ map: leadGlassTex });
          const nightWinMat = new THREE.MeshBasicMaterial({ color: "#ffe392", transparent: true, opacity: 0.0, depthWrite: false });

          // 1) 方形暖象牙石造露台基座（擴大前庭以獨立矗立渾天儀！）
          const PLINTH_H = 0.34;
          const platGeo = new THREE.BoxGeometry(4.12, PLINTH_H, 4.38);
          const plat = new THREE.Mesh(platGeo, ivoryCapMat);
          plat.position.set(0, PLINTH_H * 0.5, 0.22); plat.castShadow = true; plat.receiveShadow = true;
          const platEdge = mkEdge(platGeo, 25, 0.42); platEdge.position.copy(plat.position);
          const topTileGeo = new THREE.BoxGeometry(4.06, 0.05, 4.32);
          const topTile = new THREE.Mesh(topTileGeo, plazaMat);
          topTile.position.set(0, PLINTH_H + 0.02, 0.22); topTile.receiveShadow = true;
          grp.add(plat, platEdge, topTile);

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
          const Y0 = PLINTH_H + 0.045;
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

    // 星級榮譽裝飾（Lv.3-4 暖金基座邊框、Lv.5 屋頂小旗！）
    const attachStarDecor = (group, level = 1, active = true) => {
      if (!group) return;
      if (level >= 3 && active) {
        const trim = new THREE.Mesh(
          new THREE.RingGeometry(1.75, 2.0, 16),
          new THREE.MeshBasicMaterial({ color: level >= 5 ? "#f5bf3d" : "#e6c46e", transparent: true, opacity: level >= 5 ? 0.85 : 0.58, side: THREE.DoubleSide })
        );
        trim.rotation.x = -Math.PI / 2;
        trim.position.y = 0.045;
        group.add(trim);
      }
      if (level >= 5 && active) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.35, 6), sMat("#cfa354"));
        pole.position.set(1.35, 0.68, 1.35);
        const flag = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.36, 0.05), pMat("#e85d4a"));
        flag.position.set(1.66, 1.16, 1.35);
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

    return {
      buildDistrictBuilding3D,
      attachStarDecor,
      buildTerrainFeature3D,
      buildFogCloudCluster,
    };
  }

  global.createDistrictModelFactory = createDistrictModelFactory;
})(window);
