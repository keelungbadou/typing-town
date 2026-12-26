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
          // 👑 生命方舟溫室：長拱形溫室方舟＋金框拱肋＋屋頂藍寶水滴徽
          const base = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.62, 2.9), sMat("#dfd7c2"));
          base.position.y = 0.31; base.castShadow = true;
          const hall = new THREE.Mesh(
            new THREE.CylinderGeometry(1.38, 1.38, 3.65, 14, 1, false, 0, Math.PI),
            new THREE.MeshLambertMaterial({ color: "#b6e2e8", transparent: true, opacity: 0.62, side: THREE.DoubleSide })
          );
          hall.rotation.z = Math.PI / 2;
          hall.position.y = 0.62;
          const leafCore = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.85, 1.9), sMat("#70a668"));
          leafCore.position.y = 1.02;
          [-1.2, 0, 1.2].forEach((rx) => {
            const rib = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.08, 6, 16, Math.PI), pMat("#cfa354"));
            rib.rotation.y = Math.PI / 2; rib.position.set(rx, 0.62, 0);
            grp.add(rib);
          });
          const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), pMat("#54b4d4"));
          gem.position.y = 2.68;
          gem.userData.spinAxis = "y";
          spinners.push(gem);
          grp.add(base, leafCore, hall, gem);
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
          // 👑 國際語文大港：雙塔鐘樓港務殿＋拱門＋飄揚金旗
          const deck = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.34, 3.5), sMat("#d4c7b0"));
          deck.position.y = 0.17;
          const hall = makeBoxHouse({ w: 3.1, d: 2.3, wallH: 2.8, roofH: 1.45, wall: "#f5efe2", trim: "#2d5f85", archDoor: true, roof: "#2c6790", stories: 2, seed: 699 });
          hall.position.y = 0.32;
          [-1.48, 1.48].forEach((tx) => {
            const tw = new THREE.Mesh(new THREE.BoxGeometry(0.92, 4.6, 0.92), pMat("#ebe2cf"));
            tw.position.set(tx, 2.6, 0); tw.castShadow = true;
            const tp = new THREE.Mesh(new THREE.ConeGeometry(0.76, 1.4, 4), pMat("#2c6790"));
            tp.rotation.y = Math.PI / 4; tp.position.set(tx, 5.55, 0);
            const flag = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.32, 0.05), pMat("#e06852"));
            flag.position.set(tx + 0.32, 6.1, 0);
            grp.add(tw, tp, flag);
          });
          const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), pMat("#f2c249"));
          crown.position.y = 5.4;
          crown.userData.spinAxis = "y";
          spinners.push(crown);
          grp.add(deck, hall, crown);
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
          // 👑 黃金幾何聖殿：八角階梯神殿＋金字塔頂＋懸浮緩旋金色八面體！
          const s1 = P3.prismFold(P2.shape.ngon(8, 2.28), { h: 0.55, roof: "flat", center: true, paper, seed: 791, print: printOpts, paints: { wall: (P) => P.fill("#dfd0b2"), roof: (P) => P.fill("#f0e3c6") } });
          const s2 = P3.prismFold(P2.shape.ngon(8, 1.72), { h: 2.35, roof: "pyramid", roofH: 2.0, center: true, paper, seed: 792, print: printOpts, paints: { wall: paintPencilHouseWall(P2, { wall: "#faf0d8", trim: "#a87c32", archDoor: true, stories: 1 }), roof: paintPencilRoof(P2, "#cfa042", 5) } });
          s2.position.y = 0.52;
          const halo = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.08, 6, 20), pMat("#f2c854"));
          halo.rotation.x = Math.PI / 2; halo.position.y = 5.35;
          const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), pMat("#ffd45c"));
          gem.position.y = 5.55; gem.castShadow = true;
          gem.userData.spinAxis = "y";
          spinners.push(gem);
          grp.add(s1, s2, halo, gem);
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
