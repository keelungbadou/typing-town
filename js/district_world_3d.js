// 《紙雕小鎮：打字物語》比照主廣場工藝之三座真 3D 紙雕知識城鎮引擎
// 設計原則：
// 1) 完全比照主小鎮廣場（createValleyGround + P3 折紙山巒 + 真實水彩樹木／花叢／燈柱／帆船／觀星塔／風車／小動物）
// 2) 所有 37 棟知識建築與自然地形（丘陵／晶礦／海灣／迷霧雲）皆採真 3D y=0 接地折紙模型，徹底告別 2D 浮空貼紙與畫在草地的圓圈！
// 3) 正常漫步無棋盤格線；僅於「🏠 佈置」編輯模式浮現柔和地塊光環、建築師金光柱與拖曳搬遷吸附提示。

(function (global) {
  "use strict";

  const GRID_COLS = 9;
  const GRID_ROWS = 6;
  // 文明帝國風格 odd-r pointy-top 六角格幾何（分區微留街距：西 c=0..2｜中 c=3..5｜東 c=6..8；南北 r=0..2｜r=3..5）
  const HEX_R = 5.65;
  const HEX_W = Math.sqrt(3) * HEX_R;     // ≈ 9.786
  const HEX_ROW_H = 1.5 * HEX_R;          // = 8.475
  const CLUSTER_GAP_X = 3.1;              // 西／中／東三區之間的石磚大道寬度
  const CLUSTER_GAP_Z = 2.9;              // 北／南兩區之間的橫向石磚大道寬度
  const TILE_W = HEX_W;
  const TILE_H = HEX_ROW_H;
  const BOARD_W = (GRID_COLS + 0.5) * HEX_W + CLUSTER_GAP_X * 2; // ≈ 97.1 units
  const BOARD_H = (GRID_ROWS - 1) * HEX_ROW_H + HEX_R * 2 + CLUSTER_GAP_Z; // ≈ 55.5 units
  const HALF_W = BOARD_W / 2;
  const HALF_H = BOARD_H / 2;
  const OVERLAY_W = 120;
  const OVERLAY_H = 78;
  const VALLEY_W = 300;
  const VALLEY_H = 230;

  // === Unified Vertex-Color + Multi-Material Static Papercraft Batcher ===
  // Collapses dozens of solid-color paperMaterial meshes into 1 vertex-color draw call,
  // merges multi-material makeCard/crossCard groups by material, and safely disposes temporary VBOs.
  const isVcSolidLambert = (mat) => Boolean(
    mat &&
    mat.isMeshLambertMaterial &&
    !mat.map &&
    !mat.emissiveMap &&
    !mat.alphaMap &&
    (!mat.emissive || mat.emissive.getHex() === 0) &&
    !mat.transparent &&
    (mat.opacity === undefined || mat.opacity >= 0.999) &&
    !(mat.alphaTest > 0)
  );

  const isVcSolidBasic = (mat, mesh = null) => Boolean(
    mat &&
    mat.isMeshBasicMaterial &&
    !mat.map &&
    !mat.alphaMap &&
    !(mesh && mesh.userData?.isDistrictWindowGlow && mat.transparent && (mat.opacity ?? 1) <= 0.01) &&
    (!mat.transparent || (mat.opacity !== undefined && mat.opacity > 0.01)) &&
    !(mat.alphaTest > 0)
  );

  const isVcGlowTexturedLambert = (mat) => Boolean(
    mat &&
    mat.isMeshLambertMaterial &&
    mat.map &&
    mat.map.image &&
    mat.emissiveMap &&
    mat.emissiveMap.image &&
    !mat.alphaMap &&
    !mat.userData?._hasSnowMask &&
    !mat.transparent &&
    (mat.opacity === undefined || mat.opacity >= 0.999)
  );

  const isVcTexturedLambert = (mat) => Boolean(
    mat &&
    mat.isMeshLambertMaterial &&
    mat.map &&
    mat.map.image &&
    !mat.emissiveMap &&
    !mat.alphaMap &&
    !mat.userData?.setGlow &&
    !mat.userData?._hasSnowMask &&
    (!mat.emissive || mat.emissive.getHex() === 0)
  );

  const isVcTexturedBasic = (mat) => Boolean(
    mat &&
    mat.isMeshBasicMaterial &&
    mat.map &&
    mat.map.image &&
    !mat.alphaMap &&
    !mat.userData?.setGlow
  );

  const _canonTexByImg = new WeakMap();
  const getCanonicalTexture = (THREE, tex, sharedTexSet) => {
    if (!tex) return null;
    const base = tex.userData?._canonicalTex || tex;
    const img = base.image;
    if (!img) return base;
    const isIdentity = (base.rotation === 0 && base.offset.x === 0 && base.offset.y === 0 && base.repeat.x === 1 && base.repeat.y === 1);
    const key = `${base.wrapS}|${base.wrapT}|${base.colorSpace}|${base.flipY ? 1 : 0}`;
    let map = _canonTexByImg.get(img);
    if (!map) { map = new Map(); _canonTexByImg.set(img, map); }
    let ct = map.get(key);
    if (!ct) {
      if (isIdentity) {
        ct = base;
      } else {
        ct = base.clone();
        ct.repeat.set(1, 1);
        ct.offset.set(0, 0);
        ct.center.set(0, 0);
        ct.rotation = 0;
        ct.needsUpdate = true;
      }
      map.set(key, ct);
      if (sharedTexSet) sharedTexSet.add(ct);
    }
    return ct;
  };

  const getSharedVcMatFactory = (THREE, P3, paper, sharedSet, sharedTexSet, onGlowMat = null) => {
    const cache = new Map();
    const fn = (hasNormal, side, isBasic = false, texOpts = null) => {
      if (texOpts && texOpts.map) {
        const isTexBasic = Boolean(texOpts.isBasic || isBasic);
        const nm = isTexBasic ? null : (texOpts.normalMap || null);
        const ns = nm ? 0.45 : 0;
        const sd = side ?? THREE.FrontSide;
        const tr = texOpts.transparent ? 1 : 0;
        const op = Math.round((texOpts.opacity ?? 1) * 100);
        const at = Math.round((texOpts.alphaTest ?? 0) * 100);
        const nos = texOpts.noSnow ? 1 : 0;
        const eMap = texOpts.emissiveMap || null;
        const eHex = eMap ? (texOpts.emissiveHex || "ffc45a") : "";
        const k = `${isTexBasic ? "TB" : (eMap ? "TG" : "T")}|${texOpts.map.uuid}|${eMap?.uuid || ""}|${eHex}|${nm?.uuid || ""}|${ns}|${sd}|${tr}|${op}|${at}|${nos}`;
        let m = cache.get(k);
        if (!m) {
          if (isTexBasic) {
            m = new THREE.MeshBasicMaterial({
              color: "#ffffff",
              map: texOpts.map,
              side: sd,
              vertexColors: true,
              transparent: Boolean(tr),
              opacity: texOpts.opacity ?? 1,
              ...(texOpts.alphaTest > 0 ? { alphaTest: texOpts.alphaTest } : {}),
            });
          } else if (P3?.paperMaterial && !tr) {
            m = P3.paperMaterial({
              color: "#ffffff",
              map: texOpts.map,
              normalMap: nm,
              normalScale: ns || 0.45,
              side: sd,
              vertexColors: true,
              alphaTest: texOpts.alphaTest || 0,
              noSnow: Boolean(texOpts.noSnow),
              ...(eMap ? { emissive: `#${eHex}`, emissiveIntensity: 0.22 } : {}),
            });
            if (eMap) {
              m.emissiveMap = eMap;
              m.needsUpdate = true;
              if (typeof onGlowMat === "function") onGlowMat(m);
            }
          } else {
            m = new THREE.MeshLambertMaterial({
              color: "#ffffff",
              map: texOpts.map,
              normalMap: nm,
              side: sd,
              vertexColors: true,
              transparent: Boolean(tr),
              opacity: texOpts.opacity ?? 1,
              ...(texOpts.alphaTest > 0 ? { alphaTest: texOpts.alphaTest } : {}),
            });
            if (nm && m.normalScale) m.normalScale.set(ns || 0.45, ns || 0.45);
          }
          cache.set(k, m);
          if (sharedSet) sharedSet.add(m);
        }
        return m;
      }
      if (isBasic) {
        const sd = side ?? THREE.FrontSide;
        const tr = texOpts?.transparent ? 1 : 0;
        const op = Math.round((texOpts?.opacity ?? 1) * 100);
        const dw = texOpts?.depthWrite === false ? 0 : 1;
        const k = `B|${sd}|${tr}|${op}|${dw}`;
        let m = cache.get(k);
        if (!m) {
          m = new THREE.MeshBasicMaterial({
            color: "#ffffff",
            side: sd,
            vertexColors: true,
            transparent: Boolean(tr),
            opacity: texOpts?.opacity ?? 1,
            depthWrite: dw === 1,
          });
          cache.set(k, m);
          if (sharedSet) sharedSet.add(m);
        }
        return m;
      }
      const k = `L|${hasNormal ? 1 : 0}|${side ?? THREE.FrontSide}`;
      let m = cache.get(k);
      if (!m) {
        m = (hasNormal && P3?.paperMaterial && paper?.normalMap)
          ? P3.paperMaterial({ color: "#ffffff", normalMap: paper.normalMap, normalScale: 0.30, side: side ?? THREE.FrontSide, vertexColors: true })
          : new THREE.MeshLambertMaterial({ color: "#ffffff", side: side ?? THREE.FrontSide, vertexColors: true });
        cache.set(k, m);
        if (sharedSet) sharedSet.add(m);
      }
      return m;
    };
    fn.sharedTexSet = sharedTexSet || null;
    return fn;
  };

  function collectAndMergeStaticMeshes(THREE, root, {
    skipNode = null,
    getVcMat = null,
    runtimeAtlas = null,
    minBucketCount = 2,
    includeHidden = false,
    stripTinyShadows = true,
  } = {}) {
    if (!root) return { mergedGroup: null, sourceMeshes: [], sourceLines: [] };
    root.updateMatrixWorld(true);
    const invRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
    const relMat = new THREE.Matrix4();
    const nMat = new THREE.Matrix3();
    const vTmp = new THREE.Vector3();
    const uvTmp = new THREE.Vector2();
    const meshBuckets = new Map();
    const lineBuckets = new Map();
    const touchedMeshes = new Map(); // mesh -> total slices matched

    const isSliceAtlasSafe = (geo, start, count, tex, bakeUvMat) => {
      if (tex.wrapS === THREE.ClampToEdgeWrapping && tex.wrapT === THREE.ClampToEdgeWrapping) return true;
      const uAttr = geo.attributes?.uv;
      if (!uAttr) return false;
      const idxAttr = geo.index;
      const end = start + count;
      for (let k = start; k < end; k++) {
        const si = idxAttr ? idxAttr.getX(k) : k;
        let u = uAttr.getX(si), v = uAttr.getY(si);
        if (bakeUvMat) { uvTmp.set(u, v).applyMatrix3(bakeUvMat); u = uvTmp.x; v = uvTmp.y; }
        if (u < -0.025 || u > 1.025 || v < -0.025 || v > 1.025) return false;
      }
      return true;
    };

    const addSlice = (o, mat, start, count, vcKind, castShadow, receiveShadow) => {
      const geo = o.geometry;
      const hasUv = Boolean(geo.attributes?.uv && geo.attributes.uv.itemSize === 2);
      const hasCol = Boolean(geo.attributes?.color && geo.attributes.color.itemSize === 3);
      let bk, bucketMat, outUv, outCol, useVc = false, bakeUvMat = null, atlasSlot = null;
      let effReceive = receiveShadow;
      if ((vcKind === "lambert" || vcKind === "basic") && getVcMat) {
        const isBasic = vcKind === "basic";
        const hasNormal = !isBasic && Boolean(mat.normalMap);
        const side = mat.side ?? THREE.FrontSide;
        const tr = isBasic && Boolean(mat.transparent);
        const op = isBasic ? (mat.opacity ?? 1) : 1;
        const dw = isBasic ? (mat.depthWrite !== false) : true;
        effReceive = isBasic ? receiveShadow : Boolean(castShadow || receiveShadow);
        bk = isBasic
          ? `VC|B|${side}|${tr ? 1 : 0}|${Math.round(op * 100)}|${dw ? 1 : 0}|${castShadow ? 1 : 0}`
          : `VC|L|${hasNormal ? 1 : 0}|${side}|${castShadow ? 1 : 0}|${effReceive ? 1 : 0}`;
        bucketMat = getVcMat(hasNormal, side, isBasic, isBasic ? { transparent: tr, opacity: op, depthWrite: dw } : null);
        outUv = hasNormal;
        outCol = true;
        useVc = true;
      } else if (vcKind === "glowTexLambert" && getVcMat && hasUv && runtimeAtlas) {
        const tex = mat.map;
        const eTex = mat.emissiveMap;
        const isIdent = (tex.rotation === 0 && tex.offset.x === 0 && tex.offset.y === 0 && tex.repeat.x === 1 && tex.repeat.y === 1);
        if (!isIdent) {
          tex.updateMatrix();
          bakeUvMat = tex.matrix.clone();
        }
        const srcTex = tex.userData?._canonicalTex || tex;
        const slot = isSliceAtlasSafe(geo, start, count, tex, bakeUvMat)
          ? runtimeAtlas.packWithGlow(srcTex, eTex)
          : null;
        if (slot) {
          atlasSlot = slot;
          const nm = mat.normalMap ? (runtimeAtlas.normalMap || mat.normalMap) : null;
          const side = mat.side ?? THREE.FrontSide;
          const eHex = mat.emissive ? mat.emissive.getHexString() : "ffc45a";
          const nos = Boolean(mat.userData?._noSnow);
          effReceive = Boolean(castShadow || receiveShadow);
          bk = `VCTG|${slot.tex.uuid}|${slot.glowTex.uuid}|${eHex}|${nm?.uuid || ""}|${side}|${nos ? 1 : 0}|${castShadow ? 1 : 0}|${effReceive ? 1 : 0}`;
          bucketMat = getVcMat(Boolean(nm), side, false, {
            map: slot.tex, emissiveMap: slot.glowTex, emissiveHex: eHex, normalMap: nm, normalScale: 0.45, noSnow: nos,
          });
          outUv = true;
          outCol = true;
          useVc = true;
        } else {
          bakeUvMat = null;
          bk = `M|${mat.uuid}|${castShadow ? 1 : 0}|${receiveShadow ? 1 : 0}|${hasUv ? 1 : 0}|${hasCol ? 1 : 0}`;
          bucketMat = mat;
          outUv = hasUv;
          outCol = hasCol;
        }
      } else if ((vcKind === "texLambert" || vcKind === "texBasic") && getVcMat && hasUv) {
        const tex = mat.map;
        const isBasic = vcKind === "texBasic";
        const canBakeUv = (
          tex.wrapS === THREE.RepeatWrapping && tex.wrapT === THREE.RepeatWrapping
        ) || Boolean(tex.userData?._srcCanvas) || (
          Math.abs(tex.repeat.x) <= 1.001 && Math.abs(tex.repeat.y) <= 1.001
        );
        if (canBakeUv) {
          const isIdent = (tex.rotation === 0 && tex.offset.x === 0 && tex.offset.y === 0 && tex.repeat.x === 1 && tex.repeat.y === 1);
          if (!isIdent) {
            tex.updateMatrix();
            bakeUvMat = tex.matrix.clone();
          }
          const srcTex = tex.userData?._canonicalTex || tex;
          let canonTex = null;
          if (runtimeAtlas && runtimeAtlas.canPack(srcTex) && isSliceAtlasSafe(geo, start, count, tex, bakeUvMat)) {
            atlasSlot = runtimeAtlas.pack(srcTex);
            if (atlasSlot) canonTex = atlasSlot.tex;
          }
          if (!canonTex) canonTex = getCanonicalTexture(THREE, tex, getVcMat.sharedTexSet);
          const nm = isBasic ? null : (mat.normalMap ? ((atlasSlot && runtimeAtlas?.normalMap) ? runtimeAtlas.normalMap : mat.normalMap) : null);
          const ns = nm ? 0.45 : 0;
          const side = mat.side ?? THREE.FrontSide;
          const tr = Boolean(mat.transparent);
          const op = mat.opacity ?? 1;
          const at = mat.alphaTest || 0;
          const nos = Boolean(mat.userData?._noSnow);
          effReceive = (!tr && !isBasic) ? Boolean(castShadow || receiveShadow) : receiveShadow;
          bk = `${isBasic ? "VCTB" : "VCT"}|${canonTex.uuid}|${nm?.uuid || ""}|${ns}|${side}|${tr ? 1 : 0}|${Math.round(op * 100)}|${Math.round(at * 100)}|${nos ? 1 : 0}|${castShadow ? 1 : 0}|${effReceive ? 1 : 0}`;
          bucketMat = getVcMat(Boolean(nm), side, isBasic, {
            isBasic, map: canonTex, normalMap: nm, normalScale: ns, transparent: tr, opacity: op, alphaTest: at, noSnow: nos,
          });
          outUv = true;
          outCol = true;
          useVc = true;
        } else {
          bk = `M|${mat.uuid}|${castShadow ? 1 : 0}|${receiveShadow ? 1 : 0}|${hasUv ? 1 : 0}|${hasCol ? 1 : 0}`;
          bucketMat = mat;
          outUv = hasUv;
          outCol = hasCol;
        }
      } else {
        bk = `M|${mat.uuid}|${castShadow ? 1 : 0}|${receiveShadow ? 1 : 0}|${hasUv ? 1 : 0}|${hasCol ? 1 : 0}`;
        bucketMat = mat;
        outUv = hasUv;
        outCol = hasCol;
      }
      let arr = meshBuckets.get(bk);
      if (!arr) {
        arr = { mat: bucketMat, useVc, castShadow, receiveShadow: effReceive, hasUv: outUv, hasCol: outCol, items: [] };
        meshBuckets.set(bk, arr);
      }
      arr.items.push({ mesh: o, mat, start, count, bakeUvMat, atlasSlot });
    };

    root.traverse((o) => {
      if (o === root) return;
      if (!includeHidden && !o.visible) return;
      if (skipNode && skipNode(o)) return;
      if (o.userData?.isWorldBatch || o.userData?.isAnimatedNode || o.userData?.isSpinningHub) return;
      if (o.isInstancedMesh) return;
      // Check hidden ancestor when !includeHidden
      if (!includeHidden) {
        let anc = o.parent;
        while (anc && anc !== root) {
          if (!anc.visible) return;
          anc = anc.parent;
        }
      }
      if (o.isMesh && o.geometry && o.material) {
        const geo = o.geometry;
        const pos = geo.attributes?.position;
        const norm = geo.attributes?.normal;
        if (!pos || !norm || pos.itemSize !== 3 || norm.itemSize !== 3) return;
        relMat.multiplyMatrices(invRoot, o.matrixWorld);
        if (relMat.determinant() < 0) return;
        let castShadow = Boolean(o.castShadow);
        if (castShadow && stripTinyShadows) {
          if (!geo.boundingSphere) geo.computeBoundingSphere();
          const sx = Math.hypot(relMat.elements[0], relMat.elements[1], relMat.elements[2]);
          const sy = Math.hypot(relMat.elements[4], relMat.elements[5], relMat.elements[6]);
          const sz = Math.hypot(relMat.elements[8], relMat.elements[9], relMat.elements[10]);
          const worldR = (geo.boundingSphere?.radius || 0) * Math.max(sx, sy, sz);
          if (worldR > 0 && worldR < 0.22) castShadow = false;
        }
        const receiveShadow = Boolean(o.receiveShadow);
        const totalDraw = geo.index ? geo.index.count : pos.count;
        if (totalDraw <= 0) return;

        const vcKindOf = (mat) => (
          isVcSolidLambert(mat) ? "lambert"
            : (isVcSolidBasic(mat, o) ? "basic"
              : (isVcGlowTexturedLambert(mat) ? "glowTexLambert"
                : (isVcTexturedLambert(mat) ? "texLambert"
                  : (isVcTexturedBasic(mat) ? "texBasic" : null))))
        );
        if (!Array.isArray(o.material)) {
          const mat = o.material;
          addSlice(o, mat, 0, totalDraw, vcKindOf(mat), castShadow, receiveShadow);
          touchedMeshes.set(o, 1);
        } else if (Array.isArray(geo.groups) && geo.groups.length > 0) {
          let validGroups = 0;
          for (let gi = 0; gi < geo.groups.length; gi++) {
            const grp = geo.groups[gi];
            const mat = o.material[grp.materialIndex];
            if (!mat || grp.count <= 0) continue;
            validGroups++;
          }
          if (validGroups === geo.groups.length) {
            for (let gi = 0; gi < geo.groups.length; gi++) {
              const grp = geo.groups[gi];
              const mat = o.material[grp.materialIndex];
              addSlice(o, mat, grp.start, grp.count, vcKindOf(mat), castShadow, receiveShadow);
            }
            touchedMeshes.set(o, validGroups);
          }
        }
      } else if (o.isLineSegments && o.geometry && o.material && !Array.isArray(o.material)) {
        const pos = o.geometry.attributes?.position;
        if (!pos || pos.itemSize !== 3) return;
        const lm = o.material;
        const lk = lm.color ? `L|${lm.color.getHexString()}|${Math.round((lm.opacity ?? 1) * 100)}|${lm.transparent ? 1 : 0}` : lm.uuid;
        let arr = lineBuckets.get(lk);
        if (!arr) { arr = { mat: lm, items: [] }; lineBuckets.set(lk, arr); }
        arr.items.push(o);
      }
    });

    // Only keep buckets that pass minBucketCount (or VC buckets that collapse colors, or singletons when minBucketCount === 1)
    const mergedSliceCountByMesh = new Map();
    const activeMeshBuckets = [];
    for (const bucket of meshBuckets.values()) {
      if (bucket.items.length < minBucketCount) continue;
      // For multi-material meshes, ensure ALL slices of a mesh are in active buckets so we never drop half a card!
      activeMeshBuckets.push(bucket);
      for (const it of bucket.items) {
        mergedSliceCountByMesh.set(it.mesh, (mergedSliceCountByMesh.get(it.mesh) || 0) + 1);
      }
    }
    const fullyMergedMeshes = new Set();
    for (const [m, expected] of touchedMeshes.entries()) {
      if (mergedSliceCountByMesh.get(m) === expected) fullyMergedMeshes.add(m);
    }

    const mergedGroup = new THREE.Group();
    mergedGroup.name = "staticMergedBatch";
    mergedGroup.userData.isMergedBatch = true;
    const sourceMeshes = [];
    const sourceLines = [];
    const addedSrcSet = new Set();

    for (const bucket of activeMeshBuckets) {
      const items = bucket.items.filter((it) => fullyMergedMeshes.has(it.mesh));
      if (items.length < minBucketCount) continue;
      let totalVerts = 0;
      for (let i = 0; i < items.length; i++) totalVerts += items[i].count;
      if (totalVerts <= 0) continue;

      const posArr = new Float32Array(totalVerts * 3);
      const normArr = new Float32Array(totalVerts * 3);
      const uvArr = bucket.hasUv ? new Float32Array(totalVerts * 2) : null;
      const colArr = bucket.hasCol ? new Float32Array(totalVerts * 3) : null;
      let vi = 0;

      for (let bi = 0; bi < items.length; bi++) {
        const it = items[bi];
        const m = it.mesh;
        const geo = m.geometry;
        relMat.multiplyMatrices(invRoot, m.matrixWorld);
        nMat.getNormalMatrix(relMat);
        const pAttr = geo.attributes.position;
        const nAttr = geo.attributes.normal;
        const uAttr = uvArr ? geo.attributes.uv : null;
        const cAttr = geo.attributes.color || null;
        const idxAttr = geo.index;
        const mr = bucket.useVc && it.mat?.color ? it.mat.color.r : 1;
        const mg = bucket.useVc && it.mat?.color ? it.mat.color.g : 1;
        const mb = bucket.useVc && it.mat?.color ? it.mat.color.b : 1;
        const end = it.start + it.count;

        const bakeUv = it.bakeUvMat || null;
        const aSlot = it.atlasSlot || null;
        for (let k = it.start; k < end; k++) {
          const srcIdx = idxAttr ? idxAttr.getX(k) : k;
          const o3 = vi * 3;
          vTmp.fromBufferAttribute(pAttr, srcIdx).applyMatrix4(relMat);
          posArr[o3] = vTmp.x; posArr[o3 + 1] = vTmp.y; posArr[o3 + 2] = vTmp.z;
          vTmp.fromBufferAttribute(nAttr, srcIdx).applyMatrix3(nMat).normalize();
          normArr[o3] = vTmp.x; normArr[o3 + 1] = vTmp.y; normArr[o3 + 2] = vTmp.z;
          if (uvArr) {
            const o2 = vi * 2;
            if (uAttr) {
              let uu = uAttr.getX(srcIdx), vv = uAttr.getY(srcIdx);
              if (bakeUv) {
                uvTmp.set(uu, vv).applyMatrix3(bakeUv);
                uu = uvTmp.x; vv = uvTmp.y;
              }
              if (aSlot) {
                const cu = uu < 0 ? 0 : (uu > 1 ? 1 : uu);
                const cv = vv < 0 ? 0 : (vv > 1 ? 1 : vv);
                uvArr[o2] = aSlot.u0 + cu * aSlot.uSpan;
                uvArr[o2 + 1] = aSlot.v0 + cv * aSlot.vSpan;
              } else {
                uvArr[o2] = uu; uvArr[o2 + 1] = vv;
              }
            } else { uvArr[o2] = 0; uvArr[o2 + 1] = 0; }
          }
          if (colArr) {
            if (cAttr) {
              colArr[o3] = cAttr.getX(srcIdx) * mr;
              colArr[o3 + 1] = cAttr.getY(srcIdx) * mg;
              colArr[o3 + 2] = cAttr.getZ(srcIdx) * mb;
            } else {
              colArr[o3] = mr; colArr[o3 + 1] = mg; colArr[o3 + 2] = mb;
            }
          }
          vi++;
        }
        if (!addedSrcSet.has(m)) { addedSrcSet.add(m); sourceMeshes.push(m); }
      }

      const mGeo = new THREE.BufferGeometry();
      mGeo.setAttribute("position", new THREE.BufferAttribute(posArr, 3));
      mGeo.setAttribute("normal", new THREE.BufferAttribute(normArr, 3));
      if (uvArr) mGeo.setAttribute("uv", new THREE.BufferAttribute(uvArr, 2));
      if (colArr) mGeo.setAttribute("color", new THREE.BufferAttribute(colArr, 3));
      const merged = new THREE.Mesh(mGeo, bucket.mat);
      merged.castShadow = bucket.castShadow;
      merged.receiveShadow = bucket.receiveShadow;
      merged.userData.isMergedBatch = true;
      merged.matrixAutoUpdate = false;
      merged.updateMatrix();
      mergedGroup.add(merged);
    }

    for (const bucket of lineBuckets.values()) {
      if (bucket.items.length < minBucketCount) continue;
      let totalVerts = 0;
      for (let i = 0; i < bucket.items.length; i++) {
        const g = bucket.items[i].geometry;
        totalVerts += g.index ? g.index.count : g.attributes.position.count;
      }
      if (totalVerts <= 0) continue;
      const posArr = new Float32Array(totalVerts * 3);
      let vi = 0;
      for (let bi = 0; bi < bucket.items.length; bi++) {
        const ls = bucket.items[bi];
        const geo = ls.geometry;
        relMat.multiplyMatrices(invRoot, ls.matrixWorld);
        const pAttr = geo.attributes.position;
        const idxAttr = geo.index;
        const cnt = idxAttr ? idxAttr.count : pAttr.count;
        for (let k = 0; k < cnt; k++) {
          const srcIdx = idxAttr ? idxAttr.getX(k) : k;
          const o3 = vi * 3;
          vTmp.fromBufferAttribute(pAttr, srcIdx).applyMatrix4(relMat);
          posArr[o3] = vTmp.x; posArr[o3 + 1] = vTmp.y; posArr[o3 + 2] = vTmp.z;
          vi++;
        }
        sourceLines.push(ls);
      }
      const lGeo = new THREE.BufferGeometry();
      lGeo.setAttribute("position", new THREE.BufferAttribute(posArr, 3));
      const mLine = new THREE.LineSegments(lGeo, bucket.mat);
      mLine.userData.isMergedBatch = true;
      mLine.matrixAutoUpdate = false;
      mLine.updateMatrix();
      mergedGroup.add(mLine);
    }

    if (runtimeAtlas) runtimeAtlas.flush();
    mergedGroup.matrixAutoUpdate = false;
    mergedGroup.updateMatrix();
    return { mergedGroup, sourceMeshes, sourceLines };
  }

  const DISTRICT_THEMES = {
    science_ecosystem_v1: {
      skyHex: "#d3e8df",
      sceneryStyle: "forest",
      mountainCols: ["#8fa8b8", "#7ba695", "#81ab77"],
      groundBase: "#c6daa2",
      padCol: "rgba(235, 226, 204, 0.88)",
      padEdge: "rgba(130, 114, 86, 0.32)",
      subtitleColor: "#256649",
    },
    english_harbor_v1: {
      skyHex: "#cae1f1",
      sceneryStyle: "harbor",
      mountainCols: ["#8ea7bd", "#739cb3", "#6a91a4"],
      groundBase: "#82bdd0",
      padCol: "rgba(238, 229, 212, 0.90)",
      padEdge: "rgba(116, 98, 76, 0.34)",
      subtitleColor: "#245c82",
    },
    math_geometry_v1: {
      skyHex: "#ece2cb",
      sceneryStyle: "geometry",
      mountainCols: ["#a2a4b6", "#b6a98a", "#a4b37e"],
      groundBase: "#d0daa6",
      padCol: "rgba(246, 237, 214, 0.92)",
      padEdge: "rgba(154, 116, 56, 0.38)",
      subtitleColor: "#8a5a14",
    },
  };

  const SKIN_FRAME_ACCENTS = {
    skin_spring_sakura:   { petal: "#f4b6c4", accent: "#e88da3", ring: "#fff5f7" },
    skin_summer_festival: { petal: "#f6ca6e", accent: "#d18426", ring: "#fff7e2" },
    skin_autumn_pumpkin:  { petal: "#e5894b", accent: "#b84e22", ring: "#fff2e4" },
    skin_winter_snow:     { petal: "#cfe2f5", accent: "#5a82aa", ring: "#f4f9ff" },
  };

  function getTheme(districtId) {
    return DISTRICT_THEMES[districtId] || DISTRICT_THEMES.science_ecosystem_v1;
  }

  function tileToWorld(r, c) {
    const rowShift = (r & 1) ? 0.5 : 0;
    const gx = c >= 6 ? CLUSTER_GAP_X : (c >= 3 ? 0 : -CLUSTER_GAP_X);
    const gz = r >= 3 ? CLUSTER_GAP_Z * 0.5 : -CLUSTER_GAP_Z * 0.5;
    return {
      x: (c + rowShift - (GRID_COLS - 0.5) / 2) * HEX_W + gx,
      z: (r - (GRID_ROWS - 1) / 2) * HEX_ROW_H + gz,
    };
  }

  function getHexDividerPolylines() {
    const lines = [];
    // 兩條南北鋸齒石磚大道（精準沿六角格共享邊緣 c=2|3、c=5|6 折線！）
    for (const splitCol of [2, 5]) {
      const pts = [];
      for (let r = 0; r < GRID_ROWS; r++) {
        const a = tileToWorld(r, splitCol);
        const b = tileToWorld(r, splitCol + 1);
        const xm = (a.x + b.x) * 0.5;
        const zm = (a.z + b.z) * 0.5;
        pts.push([xm, zm - HEX_R * 0.48]);
        pts.push([xm, zm + HEX_R * 0.48]);
      }
      lines.push(pts);
    }
    // 一條東西鋸齒石磚大道（精準沿南北分區 r=2|3 六角邊緣鋸齒！）
    {
      const pts = [];
      const zMid = (tileToWorld(2, 0).z + tileToWorld(3, 0).z) * 0.5;
      for (let c = 0; c < GRID_COLS; c++) {
        const pTop = tileToWorld(2, c);
        if (c === 0 || c === 3 || c === 6) {
          pts.push([pTop.x - HEX_W * 0.5, zMid - HEX_R * 0.24]);
        }
        pts.push([pTop.x, zMid + HEX_R * 0.24]);
        pts.push([pTop.x + HEX_W * 0.5, zMid - HEX_R * 0.24]);
      }
      lines.push(pts);
    }
    return lines;
  }

  function getHexOuterRingPolyline() {
    const pts = [];
    const padX = HEX_W * 0.5 + 1.15;
    const padZPeak = HEX_R + 1.35;
    const padZShoulder = HEX_R * 0.5 + 1.15;

    // 1) 上緣（r=0, c=0→8 沿六角鋸齒邊）
    for (let c = 0; c < GRID_COLS; c++) {
      const p = tileToWorld(0, c);
      if (c === 0 || c === 3 || c === 6) {
        pts.push([p.x - padX, p.z - padZShoulder]);
      }
      pts.push([p.x, p.z - padZPeak]);
      pts.push([p.x + padX, p.z - padZShoulder]);
    }
    // 2) 右緣（c=8, r=0→5 沿奇偶列鋸齒右邊）
    for (let r = 0; r < GRID_ROWS; r++) {
      const p = tileToWorld(r, GRID_COLS - 1);
      pts.push([p.x + padX, p.z - HEX_R * 0.45]);
      pts.push([p.x + padX, p.z + HEX_R * 0.45]);
    }
    // 3) 下緣（r=5, c=8→0 沿六角鋸齒底邊）
    for (let c = GRID_COLS - 1; c >= 0; c--) {
      const p = tileToWorld(GRID_ROWS - 1, c);
      if (c === GRID_COLS - 1 || c === 5 || c === 2) {
        pts.push([p.x + padX, p.z + padZShoulder]);
      }
      pts.push([p.x, p.z + padZPeak]);
      pts.push([p.x - padX, p.z + padZShoulder]);
    }
    // 4) 左緣（c=0, r=5→0 沿奇偶列鋸齒左邊，最後閉合回起點）
    for (let r = GRID_ROWS - 1; r >= 0; r--) {
      const p = tileToWorld(r, 0);
      pts.push([p.x - padX, p.z + HEX_R * 0.45]);
      pts.push([p.x - padX, p.z - HEX_R * 0.45]);
    }
    pts.push(pts[0]);
    return pts;
  }

  function computeHexEdgeSegment(edgeKey) {
    const parts = String(edgeKey || "").split("|");
    if (parts.length !== 2) return null;
    const [r1, c1] = parts[0].split(",").map(Number);
    const [r2, c2] = parts[1].split(",").map(Number);
    if (!Number.isInteger(r1) || !Number.isInteger(c1) || !Number.isInteger(r2) || !Number.isInteger(c2)) return null;
    if (r1 < 0 || r1 >= GRID_ROWS || c1 < 0 || c1 >= GRID_COLS || r2 < 0 || r2 >= GRID_ROWS || c2 < 0 || c2 >= GRID_COLS) return null;
    const p1 = tileToWorld(r1, c1);
    const p2 = tileToWorld(r2, c2);
    const mx = (p1.x + p2.x) * 0.5;
    const mz = (p1.z + p2.z) * 0.5;
    const dx = p2.x - p1.x;
    const dz = p2.z - p1.z;
    const len = Math.hypot(dx, dz);
    if (len < 0.01) return null;
    // 共享六角邊方向＝垂直於兩相鄰中心連線，長度＝HEX_R * 1.06（與圓形接頭無縫融合！）
    const nx = -dz / len;
    const nz = dx / len;
    const half = HEX_R * 0.53;
    return {
      edgeKey: parts[0] < parts[1] ? `${parts[0]}|${parts[1]}` : `${parts[1]}|${parts[0]}`,
      ax: mx - nx * half,
      az: mz - nz * half,
      bx: mx + nx * half,
      bz: mz + nz * half,
      mx,
      mz,
      ang: Math.atan2(nz, nx),
    };
  }

  function worldToNearestHexEdge(wx, wz) {
    let best = null;
    let bestD2 = (HEX_R * 0.72) * (HEX_R * 0.72);
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        for (const nb of getHexNeighborsLocal(r, c)) {
          if (nb.r < r || (nb.r === r && nb.c <= c)) continue;
          const kA = `${r},${c}`;
          const kB = `${nb.r},${nb.c}`;
          const seg = computeHexEdgeSegment(`${kA}|${kB}`);
          if (!seg) continue;
          const ddx = wx - seg.mx;
          const ddz = wz - seg.mz;
          const d2 = ddx * ddx + ddz * ddz;
          if (d2 < bestD2) {
            bestD2 = d2;
            best = seg;
          }
        }
      }
    }
    return best;
  }

  function paintHexIslandUnion(ctx, padU, fillStyle, pxFn, pzFn, scaleX, scaleY) {
    ctx.save();
    ctx.fillStyle = fillStyle;
    const radX = (HEX_R + padU) * scaleX;
    const radY = (HEX_R + padU) * scaleY;
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const pt = tileToWorld(r, c);
        drawHexPath(ctx, pxFn(pt.x), pzFn(pt.z), radX, radY);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function footprintSizeOf(defOrTier) {
    const tier = typeof defOrTier === "number" ? defOrTier : Number(defOrTier?.tier || 1);
    if (tier >= 3) return 2;
    return 1;
  }

  function getHexFootprintCells(r, c, size = 1) {
    if (size <= 1) return [{ r, c }];
    const southC = c + (r & 1);
    return [{ r, c }, { r, c: c + 1 }, { r: r + 1, c: southC }];
  }

  function footprintCenterWorld(r, c, size = 1) {
    const cells = getHexFootprintCells(r, c, size);
    let sx = 0, sz = 0;
    for (const fc of cells) {
      const p = tileToWorld(fc.r, fc.c);
      sx += p.x;
      sz += p.z;
    }
    return { x: sx / cells.length, z: sz / cells.length };
  }

  function worldToTile(wx, wz) {
    let best = null;
    let bestD2 = (HEX_R * 1.02) * (HEX_R * 1.02);
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const pt = tileToWorld(r, c);
        const dx = wx - pt.x;
        const dz = wz - pt.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestD2) {
          bestD2 = d2;
          best = { r, c, key: `${r},${c}` };
        }
      }
    }
    return best;
  }

  function drawHexPath(ctx, cx, cy, radX, radY = radX) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 180) * (60 * i - 30); // pointy-top
      const px = cx + Math.cos(a) * radX;
      const py = cy + Math.sin(a) * radY;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function getHexNeighborsLocal(r, c) {
    const dirs = (r & 1)
      ? [[-1, 0], [-1, 1], [0, -1], [0, 1], [1, 0], [1, 1]]
      : [[-1, -1], [-1, 0], [0, -1], [0, 1], [1, -1], [1, 0]];
    const out = [];
    for (const [dr, dc] of dirs) {
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < GRID_ROWS && nc >= 0 && nc < GRID_COLS) out.push({ r: nr, c: nc });
    }
    return out;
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

    const PEBBLE_COLS = ["#bdb3a4", "#d1c8b8", "#c5bcae", "#dbd3c5", "#b2a898"];
    const paintAoE4Meadow = (baseCol, tones, earthTones, flowerSet) => {
      // 解析 hex 轉 RGB
      const hexRgb = (h) => {
        const s = String(h).replace("#", "");
        return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
      };
      const lerp = (a, b, t) => a + (b - a) * t;
      const cBase = hexRgb(baseCol);
      const cDeep = hexRgb(tones[0] || baseCol);
      const cMid  = hexRgb(tones[1] || baseCol);
      const cSun  = hexRgb(tones[2] || baseCol);
      const cHi   = hexRgb(tones[3] || baseCol);
      const cDirt = hexRgb(earthTones[0] || "#7d704a");
      const cOchre = hexRgb(earthTones[1] || "#938358");

      // 快速可重現 2D 雜湊平滑 value noise（真正世紀帝國 4 無接縫有機 fBM 草坡，零圓斑！）
      const seedBase = Math.floor(r() * 99999) + 17;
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
        const a = hash(ix, iy), b = hash(ix + 1, iy);
        const c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
        return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
      };
      const fbm = (x, y) => (
        vNoise(x, y) * 0.50 +
        vNoise(x * 2.03 + 11.7, y * 2.01 + 3.1) * 0.28 +
        vNoise(x * 4.17 + 5.3, y * 4.11 + 19.3) * 0.14 +
        vNoise(x * 8.41 + 2.9, y * 8.33 + 7.7) * 0.08
      );

      // 產生平滑低頻地貌層（再雙線性放大到 full canvas，極速且絲滑無鋸齒）
      const nw = isMobile ? 360 : 540;
      const nh = isMobile ? 276 : 414;
      const off = document.createElement("canvas");
      off.width = nw; off.height = nh;
      const og = off.getContext("2d");
      const img = og.createImageData(nw, nh);
      const data = img.data;
      for (let y = 0; y < nh; y++) {
        const vy = y / nh;
        for (let x = 0; x < nw; x++) {
          const vx = x / nw;
          // 1) 大尺度陽光／苔蘚起伏
          const macro = fbm(vx * 6.5, vy * 5.0);
          // 2) 中尺度乾燥泥土斑塊（集中於某些柔和谷地）
          const dirtMask = Math.max(0, Math.min(1, (fbm(vx * 9.0 + 31.4, vy * 7.2 + 12.8) - 0.57) * 3.1));
          // 3) 細微土壤與草簇雜訊
          const micro = (vNoise(vx * 62.0 + 4.2, vy * 48.0 + 8.7) - 0.5) * 0.22 + (hash(x, y) - 0.5) * 0.09;

          let cr, cg, cb;
          if (macro < 0.42) {
            const t = Math.max(0, Math.min(1, macro / 0.42));
            cr = lerp(cDeep[0], cMid[0], t);
            cg = lerp(cDeep[1], cMid[1], t);
            cb = lerp(cDeep[2], cMid[2], t);
          } else if (macro < 0.66) {
            const t = (macro - 0.42) / 0.24;
            cr = lerp(cMid[0], cSun[0], t);
            cg = lerp(cMid[1], cSun[1], t);
            cb = lerp(cMid[2], cSun[2], t);
          } else {
            const t = Math.max(0, Math.min(1, (macro - 0.66) / 0.34));
            cr = lerp(cSun[0], cHi[0], t);
            cg = lerp(cSun[1], cHi[1], t);
            cb = lerp(cSun[2], cHi[2], t);
          }
          // 混合柔和乾草／裸土斑塊
          if (dirtMask > 0.01) {
            const dt = dirtMask * 0.58;
            const ochreMix = Math.max(0, Math.min(1, vNoise(vx * 18, vy * 14)));
            const er = lerp(cDirt[0], cOchre[0], ochreMix);
            const eg = lerp(cDirt[1], cOchre[1], ochreMix);
            const eb = lerp(cDirt[2], cOchre[2], ochreMix);
            cr = lerp(cr, er, dt);
            cg = lerp(cg, eg, dt);
            cb = lerp(cb, eb, dt);
          }
          // 細微基色融合與明暗微擾動
          const grain = 1 + micro;
          const idx = (y * nw + x) * 4;
          data[idx]     = Math.max(0, Math.min(255, Math.round(lerp(cBase[0], cr, 0.88) * grain)));
          data[idx + 1] = Math.max(0, Math.min(255, Math.round(lerp(cBase[1], cg, 0.88) * grain)));
          data[idx + 2] = Math.max(0, Math.min(255, Math.round(lerp(cBase[2], cb, 0.88) * grain)));
          data[idx + 3] = 255;
        }
      }
      og.putImageData(img, 0, 0);
      g.imageSmoothingEnabled = true;
      g.drawImage(off, 0, 0, W, H);

      // 4) 僅保留極細微無方向性的有機土壤／苔蘚微斑（不畫立面草莖或平貼假花，花草全交由真實 3D InstancedMesh 表現！）
      g.save();
      const speckCount = isMobile ? 2200 : 4200;
      for (let i = 0; i < speckCount; i++) {
        const sx = r() * W;
        const sy = r() * H;
        const rad = 0.8 + r() * 1.8;
        if (i % 4 === 0) g.fillStyle = "rgba(38, 52, 24, 0.14)";
        else if (i % 4 === 1) g.fillStyle = "rgba(176, 194, 120, 0.11)";
        else if (i % 4 === 2) g.fillStyle = "rgba(124, 106, 66, 0.11)";
        else g.fillStyle = "rgba(72, 98, 46, 0.12)";
        g.beginPath();
        g.arc(sx, sy, rad, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
    };
    const drawBankRocks = (pts, offsetW, count, seedOffset = 0) => {
      const rockCols = ["#6e6b62", "#848075", "#5a5952", "#979284", "#4d4c46"];
      const mossCols = ["rgba(72,96,44,0.45)", "rgba(92,118,54,0.38)"];
      g.save();
      for (let i = 0; i < count; i++) {
        const seg = Math.floor(r() * (pts.length - 1));
        const t = r();
        const [x0, z0] = pts[seg], [x1, z1] = pts[seg + 1];
        const cx = x0 + (x1 - x0) * t;
        const cz = z0 + (z1 - z0) * t;
        const side = i % 2 === 0 ? 1 : -1;
        const off = offsetW + (r() - 0.35) * 2.4;
        const ang = Math.atan2(z1 - z0, x1 - x0);
        const rxU = cx - Math.sin(ang) * off * side;
        const rzU = cz + Math.cos(ang) * off * side;
        const sx = px(rxU), sy = pz(rzU);
        const radX = (0.35 + r() * 0.95) * PPU;
        const radY = radX * (0.58 + r() * 0.35);
        g.save();
        g.translate(sx, sy);
        g.rotate((r() - 0.5) * 1.6);
        // 濕泥暗影
        g.fillStyle = "rgba(32, 34, 24, 0.36)";
        g.beginPath(); g.ellipse(1.8, 2.6, radX * 1.05, radY * 1.02, 0, 0, Math.PI * 2); g.fill();
        // 鵝卵岩體
        g.fillStyle = rockCols[(i + seedOffset) % rockCols.length];
        g.beginPath(); g.ellipse(0, 0, radX, radY, 0, 0, Math.PI * 2); g.fill();
        // 頂緣微光
        g.fillStyle = "rgba(218, 214, 198, 0.24)";
        g.beginPath(); g.ellipse(-radX * 0.22, -radY * 0.24, radX * 0.45, radY * 0.35, 0, 0, Math.PI * 2); g.fill();
        // 岸邊青苔
        if (i % 3 === 0) {
          g.fillStyle = mossCols[i % 2];
          g.beginPath(); g.ellipse(radX * 0.38, radY * 0.28, radX * 0.52, radY * 0.42, 0.4, 0, Math.PI * 2); g.fill();
        }
        g.restore();
      }
      g.restore();
    };
    const drawPebbleLane = (pts, widthW, skipFn = null) => {
      g.save();
      g.lineCap = "round";
      g.lineJoin = "round";
      // 柔和自然泥土草緣過渡（比照主鎮明亮粉彩紙雕彩度！）
      g.strokeStyle = "rgba(138, 122, 92, 0.24)";
      g.lineWidth = (widthW + 2.2) * PPU;
      g.beginPath();
      pts.forEach(([x, z], i) => (i ? g.lineTo(px(x), pz(z)) : g.moveTo(px(x), pz(z))));
      g.stroke();
      g.strokeStyle = "rgba(226, 216, 196, 0.82)";
      g.lineWidth = (widthW + 1.1) * PPU;
      g.stroke();
      g.strokeStyle = "#dfd7c7";
      g.lineWidth = widthW * PPU;
      g.stroke();

      const rows = Math.max(3, Math.round(widthW * 1.1));
      for (let s = 0; s < pts.length - 1; s++) {
        const [x0, z0] = pts[s], [x1, z1] = pts[s + 1];
        const segLen = Math.hypot(x1 - x0, z1 - z0);
        const ang = Math.atan2(z1 - z0, x1 - x0);
        const nx = -Math.sin(ang), nz = Math.cos(ang);
        const steps = Math.max(4, Math.floor(segLen / 0.96));
        for (let k = 0; k <= steps; k++) {
          const t = k / steps;
          const cx = x0 + (x1 - x0) * t, cz = z0 + (z1 - z0) * t;
          if (skipFn && skipFn(cx, cz)) continue;
          for (let ri = 0; ri < rows; ri++) {
            const frac = (ri + 0.5) / rows - 0.5;
            const off = frac * (widthW * 0.80) + ((k + ri) % 2 ? 0.14 : -0.14);
            const jx = cx + nx * off + (r() - 0.5) * 0.22;
            const jz = cz + nz * off + (r() - 0.5) * 0.22;
            g.save();
            g.translate(px(jx), pz(jz));
            g.rotate(ang + (r() - 0.5) * 0.65);
            const rx = 2.8 + r() * 2.1, ry = 2.0 + r() * 1.45;
            g.fillStyle = PEBBLE_COLS[(k * 3 + ri * 2) % PEBBLE_COLS.length];
            g.strokeStyle = "rgba(62, 54, 40, 0.30)";
            g.lineWidth = 0.85;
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
      // === ⚓ 英語商業港：明亮粉彩水彩港灣海面 ＋ 石板港島半島 ＋ 木質碼頭棧橋 ===
      g.fillStyle = "#82bdd0";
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

      // 港島半島底盤：取消方形磚島！改用貼合六角聚落群的有機海島輪廓＋細緻柔沙海岸！
      paintHexIslandUnion(g, 8.6, "rgba(244, 236, 214, 0.50)", px, pz, PPU, PPU); // 淺海泡沫
      paintHexIslandUnion(g, 6.2, "#d9c7a4", px, pz, PPU, PPU);                   // 暖沙海岸
      paintHexIslandUnion(g, 4.4, "#c2b69e", px, pz, PPU, PPU);                   // 石岸外緣
      paintHexIslandUnion(g, 3.3, "#ebe3d2", px, pz, PPU, PPU);                   // 溫潤海島基底（無方形磚紋！）
      paintHexIslandUnion(g, 2.2, "#e4dcc9", px, pz, PPU, PPU);                   // 柔和內層石坪

      // 木頭碼頭棧橋（北、西、東三座銜接有機六角海島邊緣！）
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
      drawWoodenPier(-3.4, -49.5, 6.8, 16.5, false); // 北方海港棧橋
      drawWoodenPier(-71.0, -3.2, 17.5, 6.4, true);  // 西方貿易碼頭
      drawWoodenPier(53.5, -3.2, 17.5, 6.4, true);   // 東方商船碼頭

      // 四向直通石板港街（柔和匯入六角港島外緣，無方框！）
      drawPebbleLane([[-56, 0], [-HALF_W + 4.5, 0]], 3.6);
      drawPebbleLane([[HALF_W - 4.5, 0], [56, 0]], 3.6);
      drawPebbleLane([[0, -36.5], [0, -HALF_H + 3.0]], 3.6);
      drawPebbleLane([[0, HALF_H - 3.0], [0, 42.5]], 3.6);
    } else if (theme.sceneryStyle === "geometry") {
      // === 📐 數學幾何城：比照主鎮彩度之明亮紙雕 fBM 暖橄欖草坡 ＋ 有機六角群暖石台地（取消大方框！） ===
      paintAoE4Meadow(
        "#d0daa6",
        ["#b8ca8e", "#c4d498", "#d6e2ae", "#e0e8ba", "#adc084"],
        ["#d9cfa8", "#e4dbb8", "#c8be96"],
        ["#fff8e6", "#f2cf64", "#e8d6b2"]
      );

      // 四向直通林蔭大道（銜接有機六角外緣）
      drawPebbleLane([[-142, 0], [-HALF_W + 4.5, 0]], 3.6);
      drawPebbleLane([[HALF_W - 4.5, 0], [142, 0]], 3.6);
      drawPebbleLane([[0, -64], [0, -HALF_H + 3.0]], 3.6);
      drawPebbleLane([[0, HALF_H - 3.0], [0, 108]], 3.8);

      // 有機六角聚落暖石台地（完全配合六角邊界起伏，告別外圍大方框！）
      paintHexIslandUnion(g, 5.2, "rgba(182, 162, 128, 0.30)", px, pz, PPU, PPU);
      paintHexIslandUnion(g, 3.8, "#c9ba9c", px, pz, PPU, PPU);
      paintHexIslandUnion(g, 2.7, "#f2e9d6", px, pz, PPU, PPU);
      paintHexIslandUnion(g, 1.7, "#eae0c9", px, pz, PPU, PPU);

      // 精緻淡黃銅天文星盤細線（優雅浮水印裝飾）
      g.save();
      g.strokeStyle = "rgba(182, 138, 64, 0.24)";
      g.lineWidth = 2.0;
      g.beginPath(); g.arc(px(0), pz(0), 22.0 * PPU, 0, Math.PI * 2); g.stroke();
      g.setLineDash([10, 7]);
      g.beginPath(); g.arc(px(0), pz(0), 14.5 * PPU, 0, Math.PI * 2); g.stroke();
      g.setLineDash([]);
      g.restore();
    } else {
      // === 🌿 翡翠生態鎮：比照主鎮彩度之明亮紙雕 fBM 草坡 × 柔和泥斑 × 清透水彩礫石河岸 ===
      paintAoE4Meadow(
        "#c6daa2",
        ["#a8c484", "#b8d294", "#cde0a8", "#dae8b8", "#e3e8b6", "#9db87a"],
        ["#d2c6a2", "#dfd4b2", "#c4b68e", "#e6dcc0"],
        ["#fff9ea", "#f4d262", "#f0b8b0"]
      );

      const isNearRiver = (cx, cz) => Math.abs(cz - (-42.0 + Math.sin(cx * 0.048) * 1.6)) < 6.4;

      // 地表不再貼畫 2D 花草（改以真實 3D InstancedMesh 立體草叢與野花點綴）

      // 四向直通自然泥土石板村道（無縫匯入 90×57.6 外框道路中心線！）
      drawPebbleLane([[-142, 0], [-44.2, 0]], 3.8, isNearRiver);
      drawPebbleLane([[44.2, 0], [142, 0]], 3.8, isNearRiver);
      drawPebbleLane([[0, -64], [0, -28.0]], 3.8, isNearRiver);
      drawPebbleLane([[0, 28.0], [0, 108]], 4.0, isNearRiver);

      // 村莊北側世紀帝國 4 風格深藍礫石溪流（濕泥苔岸＋多層深淺藍水流＋岸邊亂石！）
      const riverPts = [
        [-146, -41.0], [-102, -43.5], [-60, -40.5], [-24, -42.5], [0, -42.0], [26, -43.5], [64, -40.5], [104, -43.0], [146, -40.5],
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
      strokeRiver("rgba(138, 128, 96, 0.32)", 13.0);
      strokeRiver("#bcae90", 11.2);
      strokeRiver("#d6cab0", 9.6);
      strokeRiver("#98cbd8", 8.2);
      strokeRiver("#78b8cc", 6.6);
      strokeRiver("#5fa2b8", 4.0);
      // 柔和碎白水紋與深水反光
      g.save();
      g.strokeStyle = "rgba(210, 236, 246, 0.42)";
      g.lineWidth = 2.0;
      g.lineCap = "round";
      for (let x = -140; x <= 140; x += 4.8) {
        const rz = -42.0 + Math.sin(x * 0.048) * 1.6 + (r() - 0.5) * 3.8;
        g.beginPath();
        g.moveTo(px(x - 1.4 - r() * 1.4), pz(rz));
        g.quadraticCurveTo(px(x), pz(rz + (r() - 0.5) * 0.6), px(x + 1.6 + r() * 1.2), pz(rz));
        g.stroke();
      }
      g.strokeStyle = "rgba(242, 250, 252, 0.55)";
      g.lineWidth = 1.6;
      for (let x = -138; x <= 138; x += 7.5) {
        const side = r() > 0.5 ? 1 : -1;
        const rz = -42.0 + Math.sin(x * 0.048) * 1.6 + side * 3.1;
        g.beginPath();
        g.moveTo(px(x - 1.2), pz(rz));
        g.lineTo(px(x + 1.2), pz(rz));
        g.stroke();
      }
      g.restore();
      // 沿岸自然鵝卵岩塊與青苔
      drawBankRocks(riverPts, 4.9, isMobile ? 120 : 210, 3);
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
    const ppuX = W / OVERLAY_W;
    const ppuY = H / OVERLAY_H;
    const ppu = (ppuX + ppuY) * 0.5;
    const toPxX = (u) => (u + OVERLAY_W / 2) * ppuX;
    const toPxY = (u) => (u + OVERLAY_H / 2) * ppuY;
    const toPx = toPxX;
    const tMap = dist.terrainMap || [];

    const isUnlocked = (r, c) => Boolean(dState.unlockedCells?.[`${r},${c}`]);
    const terrAt = (r, c) => (r >= 0 && r < GRID_ROWS && c >= 0 && c < GRID_COLS && tMap[r]?.[c]) || "plain";

    // 1) 分區鋸齒石磚大道改由 buildDistrictRoadRibbons 以高解析 3D 主道路貼圖沿六角邊緣繪製（清晰無糊且抗積雪！）
    // 1.1) 繪本級細緻六角地形插畫（高解析烘焙零額外效能：柔光漸層＋紙雕內邊＋草葉野花／等高線梯田／結晶礦脈／浪花沙灘／溪底卵石！）
    const HEX_TERRAIN_PALETTE = {
      plain: theme.sceneryStyle === "harbor"
        ? { c0: "#d6e2b6", c1: "#b8c994", dot: "rgba(92,112,68,0.12)", rim: "rgba(255,252,238,0.34)" }
        : (theme.sceneryStyle === "geometry"
          ? { c0: "#dfe4ae", c1: "#c0c886", dot: "rgba(116,114,68,0.12)", rim: "rgba(255,252,232,0.36)" }
          : { c0: "#c0dc8e", c1: "#98bc66", dot: "rgba(74,104,48,0.14)", rim: "rgba(248,255,226,0.34)" }),
      meadow:   { c0: "#9ed474", c1: "#74aa4e", dot: "rgba(54,90,34,0.16)", rim: "rgba(232,255,204,0.32)" },
      forest:   { c0: "#7bb06e", c1: "#508046", dot: "rgba(34,62,32,0.18)", rim: "rgba(202,236,188,0.26)" },
      highland: { c0: "#e2d48c", c1: "#b8a254", dot: "rgba(112,92,38,0.15)", rim: "rgba(255,248,208,0.36)" },
      mineral:  { c0: "#c6d2dc", c1: "#8a9cae", dot: "rgba(58,76,96,0.16)", rim: "rgba(236,248,255,0.40)" },
      coast:    { c0: "#f0deb0", c1: "#d2b87e", dot: "rgba(146,112,62,0.14)", rim: "rgba(255,248,224,0.42)" },
      river:    { c0: "#7ac6dc", c1: "#428ea8", dot: "rgba(255,255,255,0.22)", rim: "rgba(218,248,255,0.38)" },
    };
    const hexPxX = (HEX_R + 0.03) * ppuX;
    const hexPxY = (HEX_R + 0.03) * ppuY;
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        if (!isUnlocked(r, c)) continue;
        const pt = tileToWorld(r, c);
        const cx = toPxX(pt.x), cy = toPxY(pt.z);
        const t = terrAt(r, c);
        const pal = HEX_TERRAIN_PALETTE[t] || HEX_TERRAIN_PALETTE.plain;
        const tRng = makeSimpleRng(9101 + r * 97 + c * 31);
        ctx.save();
        drawHexPath(ctx, cx, cy, hexPxX, hexPxY);
        ctx.clip();

        // 1) 左上向右下手繪水彩柔光漸層
        const grad = ctx.createRadialGradient(
          cx - hexPxX * 0.28, cy - hexPxY * 0.30, hexPxX * 0.08,
          cx + hexPxX * 0.12, cy + hexPxY * 0.14, hexPxX * 1.18
        );
        grad.addColorStop(0, pal.c0);
        grad.addColorStop(1, pal.c1);
        ctx.fillStyle = grad;
        ctx.fillRect(cx - hexPxX - 2, cy - hexPxY - 2, hexPxX * 2 + 4, hexPxY * 2 + 4);

        // 2) 有機水彩暈染斑塊（低對比層次感）
        ctx.fillStyle = pal.dot;
        for (let di = 0; di < 18; di++) {
          const rx = cx + (tRng() - 0.5) * hexPxX * 1.55;
          const ry = cy + (tRng() - 0.5) * hexPxY * 1.55;
          ctx.beginPath();
          ctx.ellipse(rx, ry, (0.36 + tRng() * 0.72) * ppu, (0.24 + tRng() * 0.45) * ppu, tRng() * Math.PI, 0, Math.PI * 2);
          ctx.fill();
        }

        // 3) 細緻手繪水彩纖維短紋（紙張手作質感）
        ctx.strokeStyle = "rgba(255, 250, 236, 0.14)";
        ctx.lineWidth = Math.max(0.8, 0.06 * ppu);
        for (let fi = 0; fi < 10; fi++) {
          const fx = cx + (tRng() - 0.5) * hexPxX * 1.4;
          const fy = cy + (tRng() - 0.5) * hexPxY * 1.4;
          ctx.beginPath();
          ctx.moveTo(fx, fy);
          ctx.lineTo(fx + (0.35 + tRng() * 0.55) * ppu, fy + (tRng() - 0.5) * 0.18 * ppu);
          ctx.stroke();
        }

        // 4) 依地形專屬手繪微插畫
        if (t === "plain" || t === "meadow") {
          // 細膩搖曳草叢（雙葉弧線）
          const tuftCnt = t === "meadow" ? 9 : 6;
          ctx.lineCap = "round";
          for (let ti = 0; ti < tuftCnt; ti++) {
            const tx = cx + (tRng() - 0.5) * hexPxX * 1.25;
            const ty = cy + (tRng() - 0.5) * hexPxY * 1.2;
            const th = (0.42 + tRng() * 0.32) * ppu;
            ctx.strokeStyle = ti % 2 === 0 ? "rgba(68, 108, 44, 0.34)" : "rgba(96, 138, 56, 0.28)";
            ctx.lineWidth = Math.max(1.0, 0.09 * ppu);
            ctx.beginPath();
            ctx.moveTo(tx, ty); ctx.quadraticCurveTo(tx - th * 0.25, ty - th * 0.6, tx - th * 0.42, ty - th);
            ctx.moveTo(tx, ty); ctx.quadraticCurveTo(tx + th * 0.22, ty - th * 0.55, tx + th * 0.36, ty - th * 0.85);
            ctx.stroke();
          }
          // 零星手繪小野花
          const flwCnt = t === "meadow" ? 4 : 2;
          const fCols = ["#fffaf0", "#f7d468", "#f4b4bc"];
          for (let fi = 0; fi < flwCnt; fi++) {
            const fx = cx + (tRng() - 0.5) * hexPxX * 1.15;
            const fy = cy + (tRng() - 0.5) * hexPxY * 1.1;
            const fr = (0.14 + tRng() * 0.07) * ppu;
            ctx.fillStyle = fCols[(r + c + fi) % fCols.length];
            ctx.beginPath(); ctx.arc(fx, fy, fr, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "rgba(218, 162, 54, 0.72)";
            ctx.beginPath(); ctx.arc(fx, fy, fr * 0.42, 0, Math.PI * 2); ctx.fill();
          }
        } else if (t === "forest") {
          // 深淺樹影斑＋蕨類／小鬆葉暗紋
          for (let si = 0; si < 5; si++) {
            const sx = cx + (tRng() - 0.5) * hexPxX * 1.25;
            const sy = cy + (tRng() - 0.5) * hexPxY * 1.15;
            const sr = (0.55 + tRng() * 0.55) * ppu;
            ctx.fillStyle = "rgba(38, 72, 34, 0.20)";
            ctx.beginPath(); ctx.ellipse(sx, sy, sr, sr * 0.72, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = "rgba(52, 92, 42, 0.38)";
            ctx.lineWidth = Math.max(0.9, 0.08 * ppu);
            ctx.beginPath();
            ctx.moveTo(sx - sr * 0.35, sy); ctx.lineTo(sx, sy - sr * 0.42); ctx.lineTo(sx + sr * 0.35, sy);
            ctx.stroke();
          }
        } else if (t === "highland") {
          // 雙層階梯式等高線＋向陽岩脊排線（立體山坡感！）
          ctx.strokeStyle = "rgba(128, 102, 42, 0.32)";
          ctx.lineWidth = Math.max(1.2, 0.13 * ppu);
          ctx.beginPath(); ctx.ellipse(cx, cy, hexPxX * 0.68, hexPxY * 0.58, -0.1, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = "rgba(255, 248, 212, 0.45)";
          ctx.lineWidth = Math.max(1.0, 0.10 * ppu);
          ctx.beginPath(); ctx.ellipse(cx - 0.15 * ppu, cy - 0.15 * ppu, hexPxX * 0.65, hexPxY * 0.55, -0.1, Math.PI * 0.9, Math.PI * 1.9); ctx.stroke();
          ctx.strokeStyle = "rgba(128, 102, 42, 0.26)";
          ctx.lineWidth = Math.max(1.1, 0.11 * ppu);
          ctx.beginPath(); ctx.ellipse(cx - 0.1 * ppu, cy - 0.15 * ppu, hexPxX * 0.40, hexPxY * 0.33, 0.1, 0, Math.PI * 2); ctx.stroke();
          // 坡邊短斜排線
          ctx.strokeStyle = "rgba(110, 88, 36, 0.22)";
          for (let hi = 0; hi < 8; hi++) {
            const ang = (hi / 8) * Math.PI * 2 + 0.25;
            const hx0 = cx + Math.cos(ang) * hexPxX * 0.68;
            const hy0 = cy + Math.sin(ang) * hexPxY * 0.58;
            ctx.beginPath();
            ctx.moveTo(hx0, hy0);
            ctx.lineTo(hx0 + Math.cos(ang) * 0.55 * ppu, hy0 + Math.sin(ang) * 0.48 * ppu);
            ctx.stroke();
          }
        } else if (t === "mineral") {
          // 頁岩層紋理＋閃耀四芒水晶簇
          ctx.strokeStyle = "rgba(72, 92, 112, 0.24)";
          ctx.lineWidth = Math.max(1.0, 0.10 * ppu);
          for (let li = 0; li < 4; li++) {
            const ly = cy + (li - 1.5) * hexPxY * 0.34;
            ctx.beginPath();
            ctx.moveTo(cx - hexPxX * 0.65, ly + (tRng() - 0.5) * 0.3 * ppu);
            ctx.lineTo(cx, ly - (tRng() - 0.5) * 0.3 * ppu);
            ctx.lineTo(cx + hexPxX * 0.65, ly + (tRng() - 0.5) * 0.3 * ppu);
            ctx.stroke();
          }
          for (let ki = 0; ki < 6; ki++) {
            const kx = cx + (tRng() - 0.5) * hexPxX * 1.15;
            const ky = cy + (tRng() - 0.5) * hexPxY * 1.1;
            const ks = (0.24 + tRng() * 0.28) * ppu;
            ctx.fillStyle = ki % 2 === 0 ? "rgba(232, 248, 255, 0.80)" : "rgba(156, 214, 244, 0.68)";
            ctx.beginPath();
            ctx.moveTo(kx, ky - ks); ctx.lineTo(kx + ks * 0.62, ky);
            ctx.lineTo(kx, ky + ks); ctx.lineTo(kx - ks * 0.62, ky);
            ctx.closePath(); ctx.fill();
            ctx.strokeStyle = "rgba(92, 134, 168, 0.36)";
            ctx.lineWidth = Math.max(0.8, 0.06 * ppu);
            ctx.stroke();
          }
        } else if (t === "coast") {
          // 柔和乾沙波紋＋雙層碧藍淺浪弧線＋細小白沫
          ctx.strokeStyle = "rgba(156, 122, 68, 0.20)";
          ctx.lineWidth = Math.max(1.0, 0.10 * ppu);
          for (let si = 0; si < 3; si++) {
            const sy = cy - hexPxY * 0.38 + si * 0.42 * ppu;
            ctx.beginPath();
            ctx.moveTo(cx - hexPxX * 0.55, sy);
            ctx.quadraticCurveTo(cx, sy - 0.32 * ppu, cx + hexPxX * 0.55, sy);
            ctx.stroke();
          }
          ctx.strokeStyle = "rgba(88, 182, 206, 0.42)";
          ctx.lineWidth = Math.max(2.0, 0.34 * ppu);
          ctx.beginPath();
          ctx.ellipse(cx, cy + hexPxY * 0.62, hexPxX * 0.96, hexPxY * 0.48, 0, Math.PI, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = "rgba(255, 253, 248, 0.65)";
          ctx.lineWidth = Math.max(1.2, 0.14 * ppu);
          ctx.setLineDash([0.55 * ppu, 0.45 * ppu]);
          ctx.beginPath();
          ctx.ellipse(cx, cy + hexPxY * 0.56, hexPxX * 0.92, hexPxY * 0.42, 0, Math.PI * 1.05, Math.PI * 1.95);
          ctx.stroke();
          ctx.setLineDash([]);
          // 偶爾點綴一枚暖橘小海星／貝殼
          if ((r + c) % 2 === 0) {
            const sx = cx + (tRng() - 0.5) * hexPxX * 0.7;
            const sy = cy - hexPxY * 0.15 + (tRng() - 0.5) * 0.4 * ppu;
            ctx.fillStyle = "rgba(232, 138, 96, 0.72)";
            ctx.beginPath(); ctx.arc(sx, sy, 0.18 * ppu, 0, Math.PI * 2); ctx.fill();
          }
        } else if (t === "river") {
          // 溪底鵝卵石陰影＋多層流暢水彩波紋
          for (let pi = 0; pi < 6; pi++) {
            const rx = cx + (tRng() - 0.5) * hexPxX * 1.15;
            const ry = cy + (tRng() - 0.5) * hexPxY * 1.1;
            ctx.fillStyle = "rgba(38, 96, 118, 0.24)";
            ctx.beginPath();
            ctx.ellipse(rx, ry, (0.28 + tRng() * 0.34) * ppu, (0.18 + tRng() * 0.22) * ppu, tRng() * Math.PI, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.strokeStyle = "rgba(232, 248, 255, 0.54)";
          ctx.lineWidth = Math.max(1.4, 0.15 * ppu);
          ctx.lineCap = "round";
          for (let wi = 0; wi < 4; wi++) {
            const wx = cx + (tRng() - 0.5) * hexPxX * 0.85;
            const wy = cy + (wi - 1.5) * hexPxY * 0.30 + (tRng() - 0.5) * 0.25 * ppu;
            const wl = (0.75 + tRng() * 0.95) * ppu;
            ctx.beginPath();
            ctx.moveTo(wx - wl, wy);
            ctx.quadraticCurveTo(wx, wy - 0.26 * ppu, wx + wl, wy);
            ctx.stroke();
          }
        }

        // 5) 柔和內層卡紙亮邊（微立體浮彫感）
        drawHexPath(ctx, cx, cy, hexPxX - 0.22 * ppuX, hexPxY - 0.22 * ppuY);
        ctx.strokeStyle = pal.rim;
        ctx.lineWidth = Math.max(1.2, 0.14 * ppu);
        ctx.stroke();
        ctx.restore();

        // 極淡六角外格線（無空隙緊密蜂巢）
        ctx.save();
        drawHexPath(ctx, cx, cy, hexPxX, hexPxY);
        ctx.strokeStyle = "rgba(72, 62, 44, 0.22)";
        ctx.lineWidth = Math.max(1.0, 0.08 * ppu);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 1.5) 城內溪流已改由六角河水地形格直接呈現水彩波光（移除重複繪製之舊式河岸與木橋！）

    // 2) 柔化建築接地（取消生硬小白豆腐底座！一階改柔和環境陰影、異常才顯示溫柔紅暈、三階奇觀用六角三連大廣場）
    const bldByIdOv = {};
    (dist.buildings || []).forEach((b) => { if (b?.id) bldByIdOv[b.id] = b; });
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        if (!isUnlocked(r, c)) continue;
        const k = `${r},${c}`;
        const placed = dState.placed?.[k];
        if (!placed?.buildingId) continue;
        const sz = footprintSizeOf(bldByIdOv[placed.buildingId]);
        const tr = evalRes?.tileResults?.[k];

        ctx.save();
        if (sz >= 2) {
          for (const fc of getHexFootprintCells(r, c, sz)) {
            const fp = tileToWorld(fc.r, fc.c);
            drawHexPath(ctx, toPxX(fp.x), toPxY(fp.z), (HEX_R - 0.1) * ppuX, (HEX_R - 0.1) * ppuY);
            ctx.fillStyle = tr && !tr.active ? "rgba(222, 110, 74, 0.34)" : theme.padCol;
            ctx.fill();
            ctx.lineWidth = Math.max(2, 0.28 * ppu);
            ctx.strokeStyle = tr && !tr.active ? "rgba(204, 72, 42, 0.65)" : "rgba(208, 162, 66, 0.85)";
            ctx.stroke();
          }
        } else {
          const pt = tileToWorld(r, c);
          const cx = toPxX(pt.x), cy = toPxY(pt.z);
          if (tr && !tr.active) {
            const wg = ctx.createRadialGradient(cx, cy, 0.7 * ppu, cx, cy, 3.0 * ppu);
            wg.addColorStop(0, "rgba(222, 90, 44, 0.34)");
            wg.addColorStop(0.72, "rgba(222, 90, 44, 0.12)");
            wg.addColorStop(1, "rgba(222, 90, 44, 0)");
            ctx.fillStyle = wg;
            ctx.beginPath(); ctx.arc(cx, cy, 3.0 * ppu, 0, Math.PI * 2); ctx.fill();
          } else {
            const sg = ctx.createRadialGradient(cx, cy, 0.3 * ppu, cx, cy, 2.5 * ppu);
            sg.addColorStop(0, "rgba(56, 62, 48, 0.18)");
            sg.addColorStop(1, "rgba(56, 62, 48, 0)");
            ctx.fillStyle = sg;
            ctx.beginPath(); ctx.ellipse(cx, cy + 2, 2.5 * ppu, 2.15 * ppu, 0, 0, Math.PI * 2); ctx.fill();
          }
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

    // 4) 數學幾何城：於暖石廣場邊緣清晰鑲嵌大型圓石座標銘牌（A–I / 1–6）
    if (theme.sceneryStyle === "geometry") {
      ctx.save();
      const cols = ["A", "B", "C", "D", "E", "F", "G", "H", "I"];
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
      const southY = toPxY(tileToWorld(GRID_ROWS - 1, 0).z + HEX_R + 1.8);
      for (let i = 0; i < GRID_COLS; i++) {
        const pt = tileToWorld(GRID_ROWS - 1, i);
        drawPlaque(cols[i] || String(i + 1), toPxX(pt.x), southY);
      }
      for (let i = 0; i < GRID_ROWS; i++) {
        const pr = tileToWorld(i, 0);
        drawPlaque(String(i + 1), toPxX(pr.x - HEX_R - 1.65), toPxY(pr.z));
      }
      ctx.restore();
    }

    // 5) 英語商業港：對齊西／中／東三大六角聚落的黃銅語序引導（S 主詞 → V 動詞 → O 受詞）
    if (theme.sceneryStyle === "harbor") {
      ctx.save();
      const ribbonY = toPxY(tileToWorld(GRID_ROWS - 1, 4).z + HEX_R + 2.0);
      const xS = toPxX(tileToWorld(GRID_ROWS - 1, 1).x);
      const xV = toPxX(tileToWorld(GRID_ROWS - 1, 4).x);
      const xO = toPxX(tileToWorld(GRID_ROWS - 1, 7).x);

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
  // 建置每座分鎮的真實 3D 紙雕遠景與城鎮環景（支援管理員編輯並存為全站預設！）
  // =========================================================================
  function buildDistrictScenery(THREE, districtId, plazaKit) {
    const theme = getTheme(districtId);
    const group = new THREE.Group();
    group.name = `scenery_${districtId}`;
    const animated = []; // { obj, id, kind, baseY, baseX, baseZ, yaw, phase }
    const scCloudInstData = [];
    let scCloudInst = null;
    const scBirdInstData = [];
    let scBirdBodyInst = null;
    let scBirdWingInst = null;
    const _scDummy = new THREE.Object3D();
    const _scParentM = new THREE.Matrix4();
    const _scLocalM = new THREE.Matrix4();
    const _scFinalM = new THREE.Matrix4();
    const _scQuat = new THREE.Quaternion();
    const _scEuler = new THREE.Euler();
    const _scPos = new THREE.Vector3();
    const _scScl = new THREE.Vector3();
    const items = new Map(); // scId -> { id, obj, defX, defZ, defYaw, defSc, defY, animKind, isUserAdded, type, kind }
    const pickables = []; // meshes stamped with userData.sceneryId
    let scSeq = 0;

    const stampScenery = (obj, scId) => {
      if (!obj) return;
      obj.traverse((o) => {
        if (o.isMesh) {
          o.userData = { ...(o.userData || {}), sceneryId: scId };
          pickables.push(o);
        }
      });
    };

    const place = (obj, x, z, sc = 1, yaw = 0, animKind = "", yOff = 0, meta = {}) => {
      if (!obj) return null;
      const scId = meta.id || `${theme.sceneryStyle}_${scSeq++}`;
      obj.position.set(x, yOff, z);
      obj.rotation.y = yaw;
      if (sc !== 1) obj.scale.setScalar(sc);
      group.add(obj);
      stampScenery(obj, scId);
      const rec = {
        id: scId,
        obj,
        defX: x, defZ: z, defYaw: yaw, defSc: sc, defY: yOff,
        animKind,
        isUserAdded: Boolean(meta.isUserAdded),
        type: meta.type || "",
        kind: meta.kind || "prop",
      };
      items.set(scId, rec);
      if (animKind) {
        animated.push({ obj, id: scId, kind: animKind, baseY: yOff, baseX: x, baseZ: z, yaw, phase: (x * 0.37 + z * 0.21) });
      }
      return obj;
    };

    // 1) 三層全景折紙水彩山巒（100% 比照主小鎮廣場！）
    if (plazaKit?.makeMountain) {
      const [cFar, cMid, cNear] = theme.mountainCols;
      const m1 = plazaKit.makeMountain(
        [[-290, 0], [-250, 21], [-204, 11], [-162, 27], [-120, 12], [-78, 25], [-38, 13], [4, 29], [48, 13], [92, 26], [134, 12], [176, 24], [226, 13], [290, 0]],
        cFar, -98, theme.sceneryStyle !== "geometry", 1511
      );
      const m2 = plazaKit.makeMountain(
        [[-278, 0], [-230, 15], [-180, 8], [-132, 20], [-88, 9], [-42, 18], [0, 8.5], [44, 18.5], [90, 9.5], [138, 19.5], [188, 9], [238, 16], [278, 0]],
        cMid, -78, false, 1622
      );
      const m3 = plazaKit.makeMountain(
        [[-266, 0], [-212, 10.5], [-160, 6], [-108, 13], [-58, 6.5], [-10, 11.5], [38, 6.2], [86, 12.5], [138, 6.5], [192, 11.5], [266, 0]],
        cNear, -60, false, 1733
      );
      group.add(m1, m2, m3);

      // 補齊天空氛圍：溫暖紙雕太陽＋漂浮白雲＋展翅紙雕小鳥（直接沿用主小鎮共享 GPU 材質，零額外貼圖！）
      const skySunGrp = new THREE.Group();
      const sunDisc = new THREE.Mesh(
        new THREE.CircleGeometry(4.6, 24),
        new THREE.MeshBasicMaterial({ color: theme.sceneryStyle === "harbor" ? "#ffe99e" : "#ffe17d" })
      );
      const sunHalo = new THREE.Mesh(
        new THREE.RingGeometry(5.1, 7.2, 24),
        new THREE.MeshBasicMaterial({ color: "#fff3c4", transparent: true, opacity: 0.52, side: THREE.DoubleSide })
      );
      skySunGrp.add(sunDisc, sunHalo);
      skySunGrp.position.set(theme.sceneryStyle === "geometry" ? -56 : 58, 34, -108);
      group.add(skySunGrp);
      animated.push({ obj: sunHalo, kind: "sunHalo", baseY: 34, baseX: 0, phase: 0 });

      if (plazaKit?.makeCloud) {
        const cloudDefs = [
          [-92, 30, -82, 2.0, 0.72],
          [-38, 34, -86, 1.8, 0.58],
          [16, 31, -80, 2.1, 0.66],
          [68, 35, -88, 1.9, 0.54],
          [108, 29, -84, 1.75, 0.62],
        ];
        const protoC = plazaKit.makeCloud();
        if (protoC && THREE.InstancedMesh && protoC.isMesh && !Array.isArray(protoC.material)) {
          scCloudInst = new THREE.InstancedMesh(protoC.geometry, protoC.material, cloudDefs.length);
          scCloudInst.castShadow = false; scCloudInst.frustumCulled = false;
          scCloudInst.userData.isAnimatedNode = true;
          group.add(scCloudInst);
          cloudDefs.forEach(([cx, cy, cz, sc, spd], ci) => {
            scCloudInstData.push({ baseX: cx, baseY: cy, baseZ: cz, sc, spd, phase: ci * 1.45 });
            _scDummy.position.set(cx, cy, cz);
            _scDummy.rotation.set(0, 0, 0);
            _scDummy.scale.setScalar(sc);
            _scDummy.updateMatrix();
            scCloudInst.setMatrixAt(ci, _scDummy.matrix);
          });
          scCloudInst.instanceMatrix.needsUpdate = true;
        } else {
          cloudDefs.forEach(([cx, cy, cz, sc, spd], ci) => {
            const cm = ci === 0 ? protoC : plazaKit.makeCloud();
            if (!cm) return;
            cm.position.set(cx, cy, cz);
            cm.scale.setScalar(sc);
            cm.traverse((o) => { if (o.isMesh) o.castShadow = false; });
            group.add(cm);
            animated.push({ obj: cm, kind: "cloud", baseX: cx, baseY: cy, baseZ: cz, spd, phase: ci * 1.45 });
          });
        }
      }

      if (plazaKit?.makeBird) {
        const protoBg = plazaKit.makeBird();
        const bBody = protoBg?.children?.[0];
        const bWing = protoBg?.userData?.wR;
        if (THREE.InstancedMesh && bBody?.isMesh && bWing?.isMesh && !Array.isArray(bBody.material) && !Array.isArray(bWing.material)) {
          scBirdBodyInst = new THREE.InstancedMesh(bBody.geometry, bBody.material, 4);
          scBirdBodyInst.castShadow = false; scBirdBodyInst.frustumCulled = false;
          scBirdBodyInst.userData.isAnimatedNode = true;
          scBirdWingInst = new THREE.InstancedMesh(bWing.geometry, bWing.material, 8);
          scBirdWingInst.castShadow = false; scBirdWingInst.frustumCulled = false;
          scBirdWingInst.userData.isAnimatedNode = true;
          group.add(scBirdBodyInst, scBirdWingInst);
          for (let bi = 0; bi < 4; bi++) {
            scBirdInstData.push({
              sc: 1.15 + (bi % 2) * 0.22,
              radX: 38 + bi * 11,
              radZ: 18 + bi * 5,
              baseY: 20 + (bi % 3) * 3.5,
              spd: 0.22 + bi * 0.04,
              phase: bi * 1.6,
            });
          }
        } else {
          for (let bi = 0; bi < 4; bi++) {
            const bg = bi === 0 ? protoBg : plazaKit.makeBird();
            if (!bg) continue;
            bg.scale.setScalar(1.15 + (bi % 2) * 0.22);
            group.add(bg);
            animated.push({
              obj: bg,
              kind: "bird",
              wL: bg.userData?.wL || null,
              wR: bg.userData?.wR || null,
              radX: 38 + bi * 11,
              radZ: 18 + bi * 5,
              baseY: 20 + (bi % 3) * 3.5,
              spd: 0.22 + bi * 0.04,
              phase: bi * 1.6,
            });
          }
        }
      }
    }

    if (plazaKit?.makeTree && plazaKit?.makeProp) {
      if (theme.sceneryStyle === "harbor") {
        // === ⚓ 英語商業港（外推適配 90×57.6 長方形港島）===
        [
          [-68, -32, 1.18, 0.35], [68, -30, 1.24, -0.45], [-70, 22, 1.08, 0.5],
          [69, 24, 1.12, -0.4], [26, -50, 1.1, -0.25],
        ].forEach(([x, z, sc, yaw]) => {
          place(plazaKit.makeProp("boat"), x, z, sc, yaw, "boat", 0.08, { type: "boat", kind: "prop" });
        });
        place(plazaKit.makeProp("stall", 961), -52.5, -24.5, 1.0, 0.25, "", 0, { type: "stall", kind: "prop" });
        place(plazaKit.makeProp("stall", 962), 52.5, -24.5, 1.0, -0.25, "", 0, { type: "stall", kind: "prop" });
        [[-63, -1.5], [63.5, -1.8], [-53, -29.5], [53, -29.5], [-3.8, -42.5]].forEach(([x, z], i) => {
          place(plazaKit.makeProp("crate", 930), x, z, 1.08, i % 2 ? -0.3 : 0.25, "", 0, { type: "crate", kind: "prop" });
        });
        [[-48.5, -31.5], [48.5, -31.5], [-48.5, 32.5], [48.5, 32.5]].forEach(([x, z], i) => {
          place(plazaKit.makeProp("lamp", 851), x, z, 1.0, 0.2, "", 0, { type: "lamp", kind: "prop" });
        });
        [[-65, -3.5], [65, -3.5], [-5.2, -39]].forEach(([x, z], i) => {
          place(plazaKit.makeProp("hangLantern", 875), x, z, 1.0, i === 0 ? 0.2 : -0.2, "", 0, { type: "hangLantern", kind: "prop" });
        });
        place(plazaKit.makeProp("bench"), -24.0, 35.0, 1.0, 0.12, "", 0, { type: "bench", kind: "prop" });
        place(plazaKit.makeProp("bench"), 24.0, 35.0, 1.0, -0.12, "", 0, { type: "bench", kind: "prop" });
        [[-52.0, 27.5], [52.0, 27.5], [-52.5, -14.5], [52.5, -14.5]].forEach(([x, z], i) => {
          place(plazaKit.makeProp("planter", 938), x, z, 1.0, i % 2 ? -0.2 : 0.2, "", 0, { type: "planter", kind: "prop" });
        });
        [
          ["pine", -54.5, -28.5, 1.24], ["sakura", 54.5, -27.8, 1.22],
          ["matcha", -54.5, 22.5, 1.18], ["ginkgo", 54.5, 22.8, 1.2],
        ].forEach(([k, x, z, sc], i) => place(plazaKit.makeTree(k, 760 + i), x, z, sc, i % 2 ? -0.2 : 0.2, "", 0, { type: k, kind: "tree" }));
        [[-53.5, -18.5, "flowerA"], [53.5, -18.5, "flowerB"], [-51.5, 31.8, "bushA"], [51.5, 31.8, "bushB"]].forEach(([x, z, k], i) => {
          place(plazaKit.makeProp(k), x, z, 1.0, i % 2 ? -0.15 : 0.15, "", 0, { type: k, kind: "prop" });
        });
        place(plazaKit.makeProp("cat"), -29.5, 34.0, 1.0, 0.2, "", 0, { type: "cat", kind: "prop" });
        place(plazaKit.makeProp("dog"), 29.8, 34.0, 1.0, -0.2, "", 0, { type: "dog", kind: "prop" });
      } else if (theme.sceneryStyle === "geometry") {
        // === 📐 數學幾何城（外推適配 90×57.6 歐風學院大廣場）===
        place(plazaKit.makeProp("clocktower"), -58.0, -32.0, 1.0, 0.18, "", 0, { type: "clocktower", kind: "prop" });
        place(plazaKit.makeProp("observatory", 303), 58.0, -32.0, 1.08, -0.18, "", 0, { type: "observatory", kind: "prop" });
        place(plazaKit.makeProp("gazebo"), 58.5, 25.0, 1.0, -0.28, "", 0, { type: "gazebo", kind: "prop" });
        place(plazaKit.makeProp("miniPond"), -58.5, 25.0, 1.15, 0, "", 0, { type: "miniPond", kind: "prop" });
        [
          ["ginkgo", -69, -35, 1.4], ["pine", -28, -44, 1.48], ["ginkgo", 28, -44, 1.44],
          ["matcha", 69, -35, 1.4], ["sakura", -69, -6, 1.32], ["ginkgo", 69, -6, 1.34],
          ["matcha", -68, 28, 1.3], ["ginkgo", 68, 29, 1.3], ["pine", -80, -45, 1.62],
          ["pine", 80, -45, 1.62], ["ginkgo", -44, -48, 1.5], ["matcha", 44, -48, 1.5],
        ].forEach(([k, x, z, sc], i) => place(plazaKit.makeTree(k, 780 + i), x, z, sc, i % 2 ? -0.22 : 0.22, "", 0, { type: k, kind: "tree" }));
        [[-48.5, -31.8], [48.5, -31.8], [-48.5, 32.8], [48.5, 32.8]].forEach(([x, z], i) => {
          place(plazaKit.makeProp("lamp", 856), x, z, 1.0, 0.2, "", 0, { type: "lamp", kind: "prop" });
        });
        place(plazaKit.makeProp("bench"), -24.0, 36.2, 1.0, 0.1, "", 0, { type: "bench", kind: "prop" });
        place(plazaKit.makeProp("bench"), 24.0, 36.2, 1.0, -0.1, "", 0, { type: "bench", kind: "prop" });
        place(plazaKit.makeProp("table"), -55.0, 14.5, 1.0, 0.15, "", 0, { type: "table", kind: "prop" });
        place(plazaKit.makeProp("table"), 55.0, 14.5, 1.0, -0.15, "", 0, { type: "table", kind: "prop" });
        [[-34, 35.8], [34, 35.8], [-53.5, -16.5], [53.5, -16.5]].forEach(([x, z], i) => {
          place(plazaKit.makeProp("planter", 942), x, z, 1.0, i % 2 ? -0.2 : 0.2, "", 0, { type: "planter", kind: "prop" });
        });
        [[-60, -16, "bushA"], [60, -16, "bushB"], [-62, 14, "flowerA"], [62, 14, "flowerB"]].forEach(([x, z, k], i) => {
          place(plazaKit.makeProp(k), x, z, 1.0, i % 2 ? -0.16 : 0.16, "", 0, { type: k, kind: "prop" });
        });
        place(plazaKit.makeProp("cat"), -38.5, 35.2, 1.0, 0.2, "", 0, { type: "cat", kind: "prop" });
        place(plazaKit.makeProp("rabbit"), 38.5, 35.2, 1.0, -0.2, "", 0, { type: "rabbit", kind: "prop" });
      } else {
        // === 🌿 翡翠生態鎮（外推適配 90×57.6 長方形森谷小鎮）===
        if (plazaKit.makeBridge) {
          place(plazaKit.makeBridge(166), 0, -42.0, 1.06, 1.57, "", 0, { type: "bridge", kind: "prop" });
        }
        place(plazaKit.makeProp("windmill"), 58.5, -31.5, 1.06, -0.25, "", 0, { type: "windmill", kind: "prop" });
        place(plazaKit.makeProp("cabin", 248), -58.5, -31.5, 1.02, 0.22, "", 0, { type: "cabin", kind: "prop" });
        [
          ["pine", -72, -48, 1.56], ["pine", -38, -50, 1.52], ["ginkgo", -18, -48, 1.42],
          ["sakura", 19, -49, 1.44], ["pine", 39, -50, 1.56], ["pine", 72, -48, 1.56],
          ["matcha", -67, -20, 1.38], ["sakura", 67, -19, 1.38], ["ginkgo", -66, 8, 1.32],
          ["matcha", 66, 8, 1.32], ["sakura", -64, 27, 1.3], ["pine", 65, 27, 1.34],
          ["pine", -78, -14, 1.56], ["pine", 78, -14, 1.56],
        ].forEach(([k, x, z, sc], i) => place(plazaKit.makeTree(k, 740 + i), x, z, sc, i % 2 ? -0.22 : 0.22, "", 0, { type: k, kind: "tree" }));
        [[-34, -38.4], [-15, -38.2], [15.5, -38.2], [35.5, -38.6], [-48, -45.2], [48, -45.4]].forEach(([x, z], i) => {
          place(plazaKit.makeProp("reed"), x, z, 1.0 + (i % 3) * 0.1, i % 2 ? 0.16 : -0.16, "", 0, { type: "reed", kind: "prop" });
        });
        [[-26.5, -42.1], [24.5, -42.3], [58.5, -41.0]].forEach(([x, z]) => {
          place(plazaKit.makeProp("duck"), x, z, 0.98, 0.1, "duck", 0.08, { type: "duck", kind: "prop" });
        });
        [
          [-53, -24, "bushA"], [52.5, -23.5, "berry"], [-56, 18.5, "flowerA"], [56, 18.5, "flowerB"],
          [-30, 34.5, "bushB"], [30, 34.5, "bushA"], [-60, -4.5, "berry"], [60, -4.5, "flowerA"],
        ].forEach(([x, z, k], i) => place(plazaKit.makeProp(k), x, z, 1.04, i % 2 ? -0.15 : 0.15, "", 0, { type: k, kind: "prop" }));
        [[-54.5, -15.5], [54.5, -15.5], [-57.5, 25.5], [57.5, 25.5]].forEach(([x, z], i) => {
          place(plazaKit.makeProp("rock"), x, z, 1.04, i % 2 ? 0.2 : -0.2, "", 0, { type: "rock", kind: "prop" });
          place(plazaKit.makeProp("mushroom"), x + (i % 2 ? -1.4 : 1.4), z + 0.5, 0.98, 0.1, "", 0, { type: "mushroom", kind: "prop" });
        });
        place(plazaKit.makeProp("sunflower"), -59, 19.5, 1.1, 0.16, "", 0, { type: "sunflower", kind: "prop" });
        place(plazaKit.makeProp("sunflower"), 59, 19.2, 1.1, -0.16, "", 0, { type: "sunflower", kind: "prop" });
        place(plazaKit.makeProp("fence"), -59.5, -13.5, 1.08, 0.15, "", 0, { type: "fence", kind: "prop" });
        place(plazaKit.makeProp("fence"), 59.5, -13.5, 1.08, -0.15, "", 0, { type: "fence", kind: "prop" });
        place(plazaKit.makeProp("cart"), -52.5, 25.5, 1.04, 0.22, "", 0, { type: "cart", kind: "prop" });
        place(plazaKit.makeProp("bench"), -24.0, 35.0, 1.04, 0.12, "", 0, { type: "bench", kind: "prop" });
        place(plazaKit.makeProp("bench"), 24.0, 35.0, 1.04, -0.12, "", 0, { type: "bench", kind: "prop" });
        [[-48.5, -31.5], [48.5, -31.5], [-48.5, 32.8], [48.5, 32.8]].forEach(([x, z], i) => {
          place(plazaKit.makeProp("hangLantern", 875), x, z, 1.04, i % 2 ? -0.22 : 0.22, "", 0, { type: "hangLantern", kind: "prop" });
        });
        place(plazaKit.makeProp("deer"), -59.5, 12.2, 1.04, 0.25, "", 0, { type: "deer", kind: "prop" });
        place(plazaKit.makeProp("sheep"), 59.2, 11.8, 1.04, -0.2, "", 0, { type: "sheep", kind: "prop" });
        place(plazaKit.makeProp("rabbit"), -34.5, 34.0, 1.04, 0.2, "", 0, { type: "rabbit", kind: "prop" });
        place(plazaKit.makeProp("fox"), 40.5, -30.5, 1.04, -0.22, "", 0, { type: "fox", kind: "prop" });
      }
    }

    // 真實 3D 立體 InstancedMesh 草叢與野花（僅 2 次 draw call，零平面貼紙拉伸！）
    if (theme.sceneryStyle !== "harbor" && THREE.InstancedMesh && THREE.BufferGeometry) {
      const mRng = makeSimpleRng(theme.sceneryStyle === "geometry" ? 6421 : 5189);
      const positions = [];
      const flowerPositions = [];
      const isRoadOrRiver = (x, z) => {
        // 避開城鎮內部 9×6 建築核心與環城路
        if (Math.abs(x) < HALF_W + 2.8 && Math.abs(z) < HALF_H + 2.8) return true;
        // 避開四向聯外石道
        if (Math.abs(x) < 4.2 || Math.abs(z) < 4.2) return true;
        // 避開數學城中央大石廣場
        if (theme.sceneryStyle === "geometry" && Math.abs(x) < 54.5 && Math.abs(z - 1) < 37.5) return true;
        // 避開翡翠生態鎮北側溪流水面
        if (theme.sceneryStyle === "forest") {
          const rz = -42.0 + Math.sin(x * 0.048) * 1.6;
          if (Math.abs(z - rz) < 5.6) return true;
        }
        return false;
      };
      // 採樣外圍谷地與河岸草叢（自然分群，低矮柔和融入草坡）
      const tuftTarget = 680;
      let attempts = 0;
      const patchCenters = [];
      for (let i = 0; i < 42; i++) {
        const px = (mRng() - 0.5) * 176;
        const pz = (mRng() - 0.5) * 116;
        if (pz < -54 || pz > 62 || Math.abs(px) > 92) continue;
        if (isRoadOrRiver(px, pz)) continue;
        patchCenters.push({ x: px, z: pz });
      }
      while (positions.length < tuftTarget && attempts < 6000) {
        attempts++;
        let x, z;
        if (patchCenters.length > 0 && mRng() < 0.72) {
          const pc = patchCenters[Math.floor(mRng() * patchCenters.length)];
          const a = mRng() * Math.PI * 2;
          const dist = Math.sqrt(mRng()) * 5.8;
          x = pc.x + Math.cos(a) * dist;
          z = pc.z + Math.sin(a) * dist;
        } else {
          x = (mRng() - 0.5) * 188;
          z = (mRng() - 0.5) * 124;
        }
        if (z < -56 || z > 66 || Math.abs(x) > 96) continue;
        if (isRoadOrRiver(x, z)) continue;
        const sc = 0.70 + mRng() * 0.62;
        const yaw = mRng() * Math.PI * 2;
        positions.push({ x, z, sc, yaw });
        if (mRng() < 0.22) {
          flowerPositions.push({ x: x + (mRng() - 0.5) * 0.55, z: z + (mRng() - 0.5) * 0.55, sc: 0.68 + mRng() * 0.45, yaw: mRng() * Math.PI * 2 });
        }
      }
      if (positions.length > 0) {
        // 7 片由根部向外放射彎曲的纖細柔草葉（絕非尖錐小樹！）
        const verts = [];
        const bladeCount = 7;
        for (let b = 0; b < bladeCount; b++) {
          const ang = (b / bladeCount) * Math.PI * 2 + (b % 2) * 0.22;
          const dirX = Math.cos(ang), dirZ = Math.sin(ang);
          const tanX = -dirZ, tanZ = dirX;
          const h = 0.34 + (b % 3) * 0.11;
          const reach = 0.28 + (b % 2) * 0.14;
          const rootOff = 0.04;
          const hwBase = 0.048;
          const hwMid = 0.032;
          const rX = dirX * rootOff, rZ = dirZ * rootOff;
          const mX = dirX * (rootOff + reach * 0.46), mZ = dirZ * (rootOff + reach * 0.46);
          const tX = dirX * (rootOff + reach), tZ = dirZ * (rootOff + reach);
          const yMid = h * 0.58;
          const yTip = h;
          // 下段四邊形（兩三角）
          verts.push(
            rX - tanX * hwBase, 0, rZ - tanZ * hwBase,
            rX + tanX * hwBase, 0, rZ + tanZ * hwBase,
            mX + tanX * hwMid, yMid, mZ + tanZ * hwMid,
            rX - tanX * hwBase, 0, rZ - tanZ * hwBase,
            mX + tanX * hwMid, yMid, mZ + tanZ * hwMid,
            mX - tanX * hwMid, yMid, mZ - tanZ * hwMid
          );
          // 上段收尖彎葉
          verts.push(
            mX - tanX * hwMid, yMid, mZ - tanZ * hwMid,
            mX + tanX * hwMid, yMid, mZ + tanZ * hwMid,
            tX, yTip, tZ
          );
        }
        const tuftGeo = new THREE.BufferGeometry();
        tuftGeo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
        // AAA 草地秘訣：將草葉法線全數朝上，受光與草坡完全無縫融合，零黑面！
        const upNormals = [];
        for (let vi = 0; vi < verts.length; vi += 3) upNormals.push(0, 1, 0);
        tuftGeo.setAttribute("normal", new THREE.Float32BufferAttribute(upNormals, 3));
        const tuftMat = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
        const tuftMesh = new THREE.InstancedMesh(tuftGeo, tuftMat, positions.length);
        tuftMesh.receiveShadow = true;
        const dummy = new THREE.Object3D();
        // 明度比照主鎮明亮粉彩紙雕彩度，與草坡無縫融合！
        const grassPalette = theme.sceneryStyle === "geometry"
          ? ["#a6ba7a", "#b4c686", "#c0d092", "#9ab06e", "#cad69e"]
          : ["#98b872", "#a8c682", "#b6d290", "#8cae66", "#c2da9c"];
        positions.forEach((p, idx) => {
          dummy.position.set(p.x, 0.01, p.z);
          dummy.rotation.set(0, p.yaw, 0);
          dummy.scale.set(p.sc, p.sc * (0.85 + (idx % 3) * 0.14), p.sc);
          dummy.updateMatrix();
          tuftMesh.setMatrixAt(idx, dummy.matrix);
          tuftMesh.setColorAt(idx, new THREE.Color(grassPalette[idx % grassPalette.length]));
        });
        tuftMesh.instanceMatrix.needsUpdate = true;
        if (tuftMesh.instanceColor) tuftMesh.instanceColor.needsUpdate = true;
        group.add(tuftMesh);
      }
      if (flowerPositions.length > 0) {
        // 接地纖細綠花莖 ＋ 低矮柔和紙雕小花頭（絕不浮空）
        const stemGeo = new THREE.CylinderGeometry(0.022, 0.028, 0.42, 4);
        const stemMat = new THREE.MeshLambertMaterial({ color: "#688944" });
        const stemMesh = new THREE.InstancedMesh(stemGeo, stemMat, flowerPositions.length);
        const flGeo = new THREE.CylinderGeometry(0.16, 0.08, 0.06, 6);
        const flMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
        const flMesh = new THREE.InstancedMesh(flGeo, flMat, flowerPositions.length);
        const dummy = new THREE.Object3D();
        const flPalette = theme.sceneryStyle === "geometry"
          ? ["#f7f0dc", "#f0cc5c", "#e8d29c", "#d8e6f0"]
          : ["#fff8e6", "#f4cf58", "#ec9a92", "#b4ceee", "#f2b85c"];
        flowerPositions.forEach((p, idx) => {
          const h = 0.42 * p.sc;
          dummy.position.set(p.x, h * 0.5, p.z);
          dummy.rotation.set(0, p.yaw, 0);
          dummy.scale.set(p.sc, p.sc, p.sc);
          dummy.updateMatrix();
          stemMesh.setMatrixAt(idx, dummy.matrix);

          dummy.position.set(p.x, h + 0.02, p.z);
          dummy.rotation.set((idx % 2 ? 0.22 : -0.16), p.yaw, (idx % 3 - 1) * 0.14);
          dummy.scale.setScalar(p.sc);
          dummy.updateMatrix();
          flMesh.setMatrixAt(idx, dummy.matrix);
          flMesh.setColorAt(idx, new THREE.Color(flPalette[idx % flPalette.length]));
        });
        stemMesh.instanceMatrix.needsUpdate = true;
        flMesh.instanceMatrix.needsUpdate = true;
        if (flMesh.instanceColor) flMesh.instanceColor.needsUpdate = true;
        group.add(stemMesh, flMesh);
      }
    }

    let sceneryBatchGrp = null;
    let sceneryBatchHidden = [];
    let sceneryBatchBypass = false;
    const sceneryGlowMats = [];
    const sceneryVcMat = getSharedVcMatFactory(THREE, plazaKit?.P3, plazaKit?.paper || null, plazaKit?.sharedMats, plazaKit?.sharedTexs, (m) => {
      if (!sceneryGlowMats.includes(m)) sceneryGlowMats.push(m);
    });

    const disposeSceneryBatch = () => {
      if (sceneryBatchHidden.length > 0) {
        for (let i = 0; i < sceneryBatchHidden.length; i++) sceneryBatchHidden[i].visible = true;
        sceneryBatchHidden = [];
      }
      if (sceneryBatchGrp) {
        group.remove(sceneryBatchGrp);
        sceneryBatchGrp.traverse((o) => { if (o.geometry?.dispose) { try { o.geometry.dispose(); } catch {} } });
        sceneryBatchGrp = null;
      }
    };

    const rebuildSceneryBatch = () => {
      disposeSceneryBatch();
      if (sceneryBatchBypass) return;
      const animSet = new Set(animated.map((a) => a.obj).filter(Boolean));
      const skipFn = (node) => {
        let p = node;
        while (p && p !== group) {
          if (animSet.has(p) || p.userData?.isAnimatedNode || p.userData?.isSpinningHub) return true;
          p = p.parent;
        }
        return false;
      };
      const res = collectAndMergeStaticMeshes(THREE, group, {
        skipNode: skipFn,
        getVcMat: sceneryVcMat,
        runtimeAtlas: plazaKit?.runtimeAtlas || null,
        minBucketCount: 1,
        includeHidden: false,
        stripTinyShadows: true,
      });
      if (res.mergedGroup && res.mergedGroup.children.length > 0) {
        sceneryBatchGrp = res.mergedGroup;
        sceneryBatchGrp.userData.isWorldBatch = true;
        sceneryBatchGrp.traverse((o) => { o.userData.isWorldBatch = true; });
        sceneryBatchHidden = [...res.sourceMeshes, ...res.sourceLines];
        for (let i = 0; i < sceneryBatchHidden.length; i++) sceneryBatchHidden[i].visible = false;
        group.add(sceneryBatchGrp);
      }
    };

    const setBatchBypass = (bypass) => {
      const next = Boolean(bypass);
      if (sceneryBatchBypass === next) return;
      sceneryBatchBypass = next;
      if (next) {
        disposeSceneryBatch();
      } else {
        rebuildSceneryBatch();
      }
    };

    const rebuildPickables = () => {
      disposeSceneryBatch();
      pickables.length = 0;
      for (const rec of items.values()) {
        if (!rec.obj.visible) continue;
        rec.obj.traverse((o) => {
          if (o.isMesh) {
            o.userData = { ...(o.userData || {}), sceneryId: rec.id };
            pickables.push(o);
          }
        });
      }
      if (!sceneryBatchBypass) rebuildSceneryBatch();
    };

    const removeAddedItems = ({ includePersonal = false } = {}) => {
      for (const [id, rec] of [...items.entries()]) {
        if (!rec.isUserAdded) continue;
        if (rec.isPersonal && !includePersonal) continue;
        plazaKit?.unregisterSubtree?.(rec.obj);
        group.remove(rec.obj);
        items.delete(id);
        for (let i = animated.length - 1; i >= 0; i--) {
          if (animated[i].id === id) animated.splice(i, 1);
        }
      }
    };

    const removePersonalItems = () => {
      for (const [id, rec] of [...items.entries()]) {
        if (!rec.isPersonal) continue;
        plazaKit?.unregisterSubtree?.(rec.obj);
        group.remove(rec.obj);
        items.delete(id);
        for (let i = animated.length - 1; i >= 0; i--) {
          if (animated[i].id === id) animated.splice(i, 1);
        }
      }
    };

    const applyPersonalItems = (list) => {
      removePersonalItems();
      (Array.isArray(list) ? list : []).forEach((a, idx) => {
        if (!a || !a.type) return;
        const scVal = Math.max(0.4, Math.min(2.0, Number(a.sc || 1)));
        const clamped = clampOutsideMainBoard(Number(a.x || 0), Number(a.z || 0), getPersonalPadFor(a.kind, a.type, scVal));
        const obj = spawnSceneryAsset(a.kind === "tree" ? "tree" : "prop", a.type, 1950 + idx * 11);
        if (!obj) return;
        place(obj, clamped.x, clamped.z, scVal, Number(a.yaw || 0), "", 0, {
          id: a.id || `psc_${Date.now()}_${idx}`,
          isUserAdded: false,
          isPersonal: true,
          type: a.type,
          kind: a.kind === "tree" ? "tree" : "prop",
          cost: Math.max(0, Math.floor(Number(a.cost || 0))),
        });
      });
      rebuildPickables();
    };

    const spawnSceneryAsset = (kind, type, seed = 900) => {
      if (kind === "tree" && plazaKit?.makeTree) return plazaKit.makeTree(type || "pine", seed);
      if (plazaKit?.makeProp) return plazaKit.makeProp(type || "bushA", seed);
      return null;
    };

    const applyEdits = (edits) => {
      removeAddedItems();
      const moved = edits?.moved && typeof edits.moved === "object" ? edits.moved : {};
      const deleted = new Set(Array.isArray(edits?.deleted) ? edits.deleted : []);
      const added = Array.isArray(edits?.added) ? edits.added : [];
      for (const [id, rec] of items.entries()) {
        if (rec.isPersonal) continue;
        rec.obj.visible = !deleted.has(id);
        const mv = moved[id];
        const x = Number.isFinite(mv?.x) ? mv.x : rec.defX;
        const z = Number.isFinite(mv?.z) ? mv.z : rec.defZ;
        const yaw = Number.isFinite(mv?.yaw) ? mv.yaw : rec.defYaw;
        const sc = Number.isFinite(mv?.sc) ? Math.max(0.4, Math.min(2.6, mv.sc)) : rec.defSc;
        rec.obj.position.set(x, rec.defY, z);
        rec.obj.rotation.y = yaw;
        rec.obj.scale.setScalar(sc);
        const a = animated.find((it) => it.id === id);
        if (a) { a.baseX = x; a.baseZ = z; a.yaw = yaw; }
      }
      added.forEach((a, idx) => {
        if (!a || !a.type) return;
        const obj = spawnSceneryAsset(a.kind === "tree" ? "tree" : "prop", a.type, 950 + idx * 7);
        if (!obj) return;
        place(obj, Number(a.x || 0), Number(a.z || 0), Math.max(0.4, Math.min(2.6, Number(a.sc || 1))), Number(a.yaw || 0), "", 0, {
          id: a.id || `user_sc_${Date.now()}_${idx}`,
          isUserAdded: true,
          type: a.type,
          kind: a.kind === "tree" ? "tree" : "prop",
        });
      });
      rebuildPickables();
    };

    const update = (elapsed) => {
      if (scCloudInst && scCloudInstData.length > 0) {
        const span = 260;
        _scDummy.rotation.set(0, 0, 0);
        for (let i = 0; i < scCloudInstData.length; i++) {
          const c = scCloudInstData[i];
          const nx = ((c.baseX + elapsed * c.spd + span / 2) % span) - span / 2;
          _scDummy.position.set(nx, c.baseY + Math.sin(elapsed * 0.55 + c.phase) * 0.7, c.baseZ);
          _scDummy.scale.setScalar(c.sc);
          _scDummy.updateMatrix();
          scCloudInst.setMatrixAt(i, _scDummy.matrix);
        }
        scCloudInst.instanceMatrix.needsUpdate = true;
      }
      if (scBirdBodyInst && scBirdWingInst && scBirdInstData.length > 0) {
        for (let i = 0; i < scBirdInstData.length; i++) {
          const b = scBirdInstData[i];
          const ang = elapsed * b.spd + b.phase;
          const bx = Math.cos(ang) * b.radX;
          const bz = Math.sin(ang) * b.radZ - 26;
          const yaw = Math.atan2(-Math.sin(ang) * b.radX, Math.cos(ang) * b.radZ);
          _scPos.set(bx, b.baseY + Math.sin(elapsed * 1.8 + b.phase) * 0.85, bz);
          _scEuler.set(0, yaw, 0);
          _scQuat.setFromEuler(_scEuler);
          _scScl.set(b.sc, b.sc, b.sc);
          _scParentM.compose(_scPos, _scQuat, _scScl);

          _scPos.set(0, 0, 0);
          _scEuler.set(0, -Math.PI / 2, 0);
          _scQuat.setFromEuler(_scEuler);
          _scScl.set(1, 1, 1);
          _scLocalM.compose(_scPos, _scQuat, _scScl);
          _scFinalM.multiplyMatrices(_scParentM, _scLocalM);
          scBirdBodyInst.setMatrixAt(i, _scFinalM);

          const flap = Math.sin(elapsed * 7.2 + b.phase) * 0.42;
          _scPos.set(0, 0.16, 0.06);
          _scEuler.set(Math.PI / 2, 0, flap);
          _scQuat.setFromEuler(_scEuler);
          _scScl.set(-1, 1, 1);
          _scLocalM.compose(_scPos, _scQuat, _scScl);
          _scFinalM.multiplyMatrices(_scParentM, _scLocalM);
          scBirdWingInst.setMatrixAt(i * 2, _scFinalM);

          _scEuler.set(Math.PI / 2, 0, -flap);
          _scQuat.setFromEuler(_scEuler);
          _scScl.set(1, 1, 1);
          _scLocalM.compose(_scPos, _scQuat, _scScl);
          _scFinalM.multiplyMatrices(_scParentM, _scLocalM);
          scBirdWingInst.setMatrixAt(i * 2 + 1, _scFinalM);
        }
        scBirdBodyInst.instanceMatrix.needsUpdate = true;
        scBirdWingInst.instanceMatrix.needsUpdate = true;
      }
      for (const a of animated) {
        if (!a.obj.visible) continue;
        if (a.kind === "boat") {
          a.obj.position.y = a.baseY + Math.sin(elapsed * 1.65 + a.phase) * 0.18;
          a.obj.rotation.z = Math.sin(elapsed * 1.25 + a.phase) * 0.055;
        } else if (a.kind === "duck") {
          a.obj.position.x = a.baseX + Math.sin(elapsed * 0.6 + a.phase) * 1.4;
          a.obj.position.y = a.baseY + Math.sin(elapsed * 2.4 + a.phase) * 0.05;
        } else if (a.kind === "cloud") {
          const span = 260;
          const nx = ((a.baseX + elapsed * a.spd + span / 2) % span) - span / 2;
          a.obj.position.x = nx;
          a.obj.position.y = a.baseY + Math.sin(elapsed * 0.55 + a.phase) * 0.7;
        } else if (a.kind === "sunHalo") {
          const hs = 1 + Math.sin(elapsed * 1.1) * 0.05;
          a.obj.scale.set(hs, hs, 1);
        } else if (a.kind === "bird") {
          const ang = elapsed * a.spd + a.phase;
          const bx = Math.cos(ang) * a.radX;
          const bz = Math.sin(ang) * a.radZ - 26;
          const dx = -Math.sin(ang) * a.radX;
          const dz = Math.cos(ang) * a.radZ;
          a.obj.position.set(bx, a.baseY + Math.sin(elapsed * 1.8 + a.phase) * 0.85, bz);
          a.obj.rotation.y = Math.atan2(dx, dz);
          const flap = Math.sin(elapsed * 7.2 + a.phase) * 0.42;
          if (a.wL) a.wL.rotation.z = flap;
          if (a.wR) a.wR.rotation.z = -flap;
        }
      }
    };

    const dispose = () => {
      disposeSceneryBatch();
      plazaKit?.unregisterSubtree?.(group);
      const shared = plazaKit?.sharedMats;
      const sharedTexs = plazaKit?.sharedTexs;
      const isShared = (m) => Boolean(m && ((shared && shared.has(m)) || plazaKit?.isSharedMat?.(m)));
      const disposedGeos = new Set();
      const disposedMats = new Set();
      group.traverse((o) => {
        if (o.geometry && o.geometry.dispose && !o.geometry.userData?._sharedCardGeo && !o.geometry.userData?._sharedGeo && !disposedGeos.has(o.geometry)) {
          disposedGeos.add(o.geometry);
          try { o.geometry.dispose(); } catch {}
        }
        if (o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach((m) => {
            if (!m || isShared(m) || disposedMats.has(m)) return;
            disposedMats.add(m);
            try {
              if (m.map && !m.map.userData?._isRuntimeAtlasTex && !(sharedTexs && sharedTexs.has(m.map))) m.map.dispose?.();
              m.dispose();
            } catch {}
          });
        }
      });
    };

    // Build initial static scenery batch so background mountains/trees/props render in ~8 draw calls!
    rebuildPickables();

    return { group, items, pickables, animated, glowMats: sceneryGlowMats, place, spawnSceneryAsset, rebuildPickables, applyEdits, applyPersonalItems, setBatchBypass, update, dispose };
  }

  // =========================================================================
  // 主工廠：建立真 3D 知識城鎮實景控制器（無 3D 路牌、全 3D y=0 折紙建築與地形）
  // =========================================================================
  function createDistrictWorld3D({ THREE, paper, scene, getAniso, isMobile = false, plazaKit = null, modelFactory = null }) {
    const safeAniso = () => (typeof getAniso === "function" ? getAniso() : 4);
    const valleyCache = new Map(); // districtId -> { mesh, tex, mat, geo }
    const sceneryCache = new Map(); // districtId -> { group, update, dispose }
    const entitiesCache = new Map(); // districtId -> { group, sig, overlayCanvas, overlayTex, buildingGroupMap, spinnerRefs, fogClusterRefs, warnPinRefs }
    let activeViewId = "plaza";
    let activeScenery = null;
    let isEditMode = false;
    let lastSnapshot = null;

    // 知識城鎮獨立 3D 舞台
    const districtStage = new THREE.Group();
    districtStage.name = "knowledgeDistrictStage";
    districtStage.visible = false;
    scene.add(districtStage);

    // 城鎮核心動態地景覆蓋層（桌面 1536×1072px／手機 1280×894px 銳利度與 VRAM 最佳平衡，烘焙一次零持續耗能！）
    const overlayCanvas = document.createElement("canvas");
    overlayCanvas.width = isMobile ? 1280 : 1536;
    overlayCanvas.height = isMobile ? 894 : 1072;
    const overlayTex = new THREE.CanvasTexture(overlayCanvas);
    overlayTex.colorSpace = THREE.SRGBColorSpace;
    overlayTex.anisotropy = safeAniso();
    const overlayGeo = new THREE.PlaneGeometry(OVERLAY_W, OVERLAY_H);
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

    let sharedRoadTex = null;
    let sharedCurblessRoadTex = null;
    const drawRoadBrickGrid = (rg, rW, rH, withCurb) => {
      rg.fillStyle = "#afa393";
      rg.fillRect(0, 0, rW, rH);
      const curbPx = withCurb ? rH * 0.08 : 0;
      if (withCurb) {
        rg.fillStyle = "#e6dfd0";
        rg.fillRect(0, 0, rW, curbPx);
        rg.fillRect(0, rH - curbPx, rW, curbPx);
        rg.fillStyle = "#f5efe2";
        rg.fillRect(0, curbPx * 0.25, rW, curbPx * 0.55);
        rg.fillRect(0, rH - curbPx * 0.80, rW, curbPx * 0.55);
      }
      // 6 色對齊 6 欄，搭配確定性 hash 讓 U=0 / U=1 橫向無縫重複！
      const roadCols = ["#d6cab9", "#c8bba7", "#dfd5c6", "#cec1ae", "#d3c6b4", "#c5b7a3"];
      const rRows = 5;
      const rCols = 6;
      const innerH = rH - curbPx * (withCurb ? 2.2 : 0);
      const cellW = rW / rCols;
      const cellH = innerH / rRows;
      const gap = isMobile ? 3.5 : 7.0;
      const bwR = cellW - gap;
      const bhR = cellH - gap * 0.9;
      const radR = isMobile ? 4 : 8;
      const pHash = (c, rw, salt) => {
        const x = Math.sin((c * 127.1 + rw * 311.7 + salt * 74.7)) * 43758.5453;
        return x - Math.floor(x);
      };
      for (let row = 0; row < rRows; row++) {
        const yC = curbPx * (withCurb ? 1.1 : 0) + (row + 0.5) * cellH;
        const offX = (row % 2) * (cellW * 0.5);
        for (let col = -1; col <= rCols; col++) {
          const wCol = ((col % rCols) + rCols) % rCols;
          const xC = (col + 0.5) * cellW + offX;
          const bx = xC + (pHash(wCol, row, 1) - 0.5) * (gap * 0.2);
          const bz = yC + (pHash(wCol, row, 2) - 0.5) * (gap * 0.15);
          rg.fillStyle = "rgba(86, 72, 56, 0.26)";
          rg.beginPath(); rg.roundRect(bx - bwR * 0.5 + 1.2, bz - bhR * 0.5 + 1.4, bwR, bhR, radR); rg.fill();
          rg.fillStyle = roadCols[(wCol + row * 2) % roadCols.length];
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
      if (paper?.sheet) {
        rg.save();
        rg.globalCompositeOperation = "multiply";
        rg.globalAlpha = 0.34;
        rg.fillStyle = rg.createPattern(paper.sheet, "repeat");
        rg.fillRect(0, 0, rW, rH);
        rg.restore();
      }
    };
    const getSharedRoadTex = (withCurb = true) => {
      if (withCurb && sharedRoadTex) return sharedRoadTex;
      if (!withCurb && sharedCurblessRoadTex) return sharedCurblessRoadTex;
      const rW = isMobile ? 256 : 512;
      const rH = isMobile ? 128 : 256;
      const rCanvas = document.createElement("canvas");
      rCanvas.width = rW; rCanvas.height = rH;
      drawRoadBrickGrid(rCanvas.getContext("2d"), rW, rH, withCurb);
      const tex = new THREE.Texture(rCanvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = withCurb ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = safeAniso();
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.needsUpdate = true;
      if (withCurb) sharedRoadTex = tex;
      else sharedCurblessRoadTex = tex;
      return tex;
    };

    const buildDistrictRoadRibbons = (districtId) => {
      const theme = getTheme(districtId);
      const baseTex = getSharedRoadTex(true);
      const hubTex = getSharedRoadTex(false);
      const roadGrp = new THREE.Group();
      roadGrp.name = `districtRoads_${districtId}`;

      const addStrip = (ax, az, bx, bz, w, yOff = 0.015, rOrd = 0) => {
        const len = Math.hypot(bx - ax, bz - az);
        if (len < 0.8) return;
        const tex = baseTex.clone();
        tex.needsUpdate = true;
        tex.repeat.set(Math.max(0.5, len / Math.max(4.5, w * 1.45)), 1);
        const mat = new THREE.MeshLambertMaterial({
          map: tex,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        });
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(len, w), mat);
        mesh.rotation.x = -Math.PI / 2;
        mesh.rotation.z = -Math.atan2(bz - az, bx - ax);
        mesh.position.set((ax + bx) * 0.5, yOff, (az + bz) * 0.5);
        mesh.receiveShadow = true;
        mesh.renderOrder = rOrd;
        roadGrp.add(mesh);
      };

      // 無路緣石圓角方塊補丁：蓋住 4 個轉角與 4 個 T 字路口，消除路緣石橫切接縫！
      const addJunctionPatch = (cx, cz, pw, ph, yOff = 0.020, rOrd = 3) => {
        const tex = hubTex.clone();
        tex.needsUpdate = true;
        tex.repeat.set(Math.max(0.4, pw / 5.2), Math.max(0.4, ph / 4.2));
        const mat = new THREE.MeshLambertMaterial({
          map: tex,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        });
        const cap = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), mat);
        cap.rotation.x = -Math.PI / 2;
        cap.position.set(cx, yOff, cz);
        cap.receiveShadow = true;
        cap.renderOrder = rOrd;
        roadGrp.add(cap);
      };

      // 取消死板矩形環城大道，只保留四向聯外石磚大道平順銜接六角聚落外緣！
      const addSegWithSkip = (ax, az, bx, bz, w, skipFn) => {
        if (!skipFn) { addStrip(ax, az, bx, bz, w, 0.015, 0); return; }
        const len = Math.hypot(bx - ax, bz - az);
        const steps = Math.max(2, Math.ceil(len / 1.5));
        let start = null, prev = null;
        for (let k = 0; k <= steps; k++) {
          const t = k / steps;
          const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
          if (!skipFn(x, z)) {
            if (!start) start = [x, z];
            prev = [x, z];
          } else if (start && prev) {
            addStrip(start[0], start[1], prev[0], prev[1], w, 0.015, 0);
            start = null; prev = null;
          }
        }
        if (start && prev) addStrip(start[0], start[1], prev[0], prev[1], w, 0.015, 0);
      };

      const edgeX = HALF_W - 2.4;
      const edgeZ = HALF_H - 1.2;
      if (theme.sceneryStyle === "harbor") {
        addStrip(-58.5, 0, -edgeX, 0, 3.6, 0.015, 0);
        addStrip(edgeX, 0, 58.5, 0, 3.6, 0.015, 0);
        addStrip(0, -37.2, 0, -edgeZ, 3.6, 0.015, 0);
        addStrip(0, edgeZ, 0, 42.5, 3.6, 0.015, 0);
      } else if (theme.sceneryStyle === "geometry") {
        addStrip(-142, 0, -edgeX, 0, 3.6, 0.015, 0);
        addStrip(edgeX, 0, 142, 0, 3.6, 0.015, 0);
        addStrip(0, -64, 0, -edgeZ, 3.6, 0.015, 0);
        addStrip(0, edgeZ, 0, 108, 3.8, 0.015, 0);
      } else {
        const isNearRiver = (cx, cz) => Math.abs(cz - (-42.0 + Math.sin(cx * 0.048) * 1.6)) < 6.2;
        addSegWithSkip(-142, 0, -edgeX, 0, 3.6, isNearRiver);
        addSegWithSkip(edgeX, 0, 142, 0, 3.6, isNearRiver);
        addSegWithSkip(0, -64, 0, -edgeZ, 3.6, isNearRiver);
        addSegWithSkip(0, edgeZ, 0, 108, 3.8, isNearRiver);
      }
      // 保留四條聯外進出大道（左右進出＋北邊橋／南邊入口）；城內分區與外圍環城道路以「單一合併幾何＋單一 InstancedMesh 圓接頭」僅 2 draw calls 渲染，效能飆升 90×！
      const adminRoadGrp = new THREE.Group();
      adminRoadGrp.name = `districtAdminRoads_${districtId}`;
      const sharedStripMat = new THREE.MeshLambertMaterial({
        map: baseTex,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const sharedCapMat = new THREE.MeshLambertMaterial({
        map: hubTex,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const buildMergedRoadBatch = (segments, capsList, targetGrp) => {
        if (segments.length > 0) {
          const posArr = new Float32Array(segments.length * 18); // 6 verts * 3
          const normArr = new Float32Array(segments.length * 18);
          const uvArr = new Float32Array(segments.length * 12);
          let pi = 0, ui = 0;
          for (let s = 0; s < segments.length; s++) {
            const { ax, az, bx, bz, w, yOff } = segments[s];
            const dx = bx - ax, dz = bz - az;
            const len = Math.hypot(dx, dz);
            const nx = (-dz / len) * (w * 0.5);
            const nz = (dx / len) * (w * 0.5);
            const uMax = Math.max(0.5, len / Math.max(4.5, w * 1.45));
            const x0 = ax + nx, z0 = az + nz;
            const x1 = ax - nx, z1 = az - nz;
            const x2 = bx + nx, z2 = bz + nz;
            const x3 = bx - nx, z3 = bz - nz;
            const verts = [
              x0, yOff, z0,  x2, yOff, z2,  x1, yOff, z1,
              x2, yOff, z2,  x3, yOff, z3,  x1, yOff, z1,
            ];
            for (let k = 0; k < 18; k += 3) {
              posArr[pi] = verts[k]; posArr[pi + 1] = verts[k + 1]; posArr[pi + 2] = verts[k + 2];
              normArr[pi] = 0; normArr[pi + 1] = 1; normArr[pi + 2] = 0;
              pi += 3;
            }
            const uvs = [0, 1,  uMax, 1,  0, 0,  uMax, 1,  uMax, 0,  0, 0];
            for (let k = 0; k < 12; k++) uvArr[ui++] = uvs[k];
          }
          const mGeo = new THREE.BufferGeometry();
          mGeo.setAttribute("position", new THREE.BufferAttribute(posArr, 3));
          mGeo.setAttribute("normal", new THREE.BufferAttribute(normArr, 3));
          mGeo.setAttribute("uv", new THREE.BufferAttribute(uvArr, 2));
          const mMesh = new THREE.Mesh(mGeo, sharedStripMat);
          mMesh.receiveShadow = true;
          mMesh.renderOrder = 2;
          targetGrp.add(mMesh);
        }
        if (capsList.length > 0) {
          const cGeo = new THREE.CircleGeometry(1, 14);
          cGeo.rotateX(-Math.PI / 2);
          const inst = new THREE.InstancedMesh(cGeo, sharedCapMat, capsList.length);
          const dummy = new THREE.Object3D();
          for (let i = 0; i < capsList.length; i++) {
            const c = capsList[i];
            dummy.position.set(c.x, c.y, c.z);
            dummy.scale.set(c.r, 1, c.r);
            dummy.updateMatrix();
            inst.setMatrixAt(i, dummy.matrix);
          }
          inst.instanceMatrix.needsUpdate = true;
          inst.receiveShadow = true;
          inst.renderOrder = 4;
          targetGrp.add(inst);
        }
      };

      const adminSegs = [];
      const adminCaps = [];
      const seenCapKeys = new Set();
      const pushCap = (cx, cz, rad, yOff) => {
        const ck = `${Math.round(cx * 2)},${Math.round(cz * 2)}`;
        if (seenCapKeys.has(ck)) return;
        seenCapKeys.add(ck);
        adminCaps.push({ x: cx, y: yOff, z: cz, r: rad });
      };
      const divW = 2.85;
      getHexDividerPolylines().forEach((pts) => {
        for (let i = 0; i < pts.length - 1; i++) {
          const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
          if (Math.hypot(bx - ax, bz - az) < 0.4) continue;
          adminSegs.push({ ax, az, bx, bz, w: divW, yOff: 0.020 });
          pushCap(ax, az, divW * 0.50, 0.022);
        }
        const [lx, lz] = pts[pts.length - 1];
        pushCap(lx, lz, divW * 0.50, 0.022);
      });
      const outerW = 2.65;
      const outerRing = getHexOuterRingPolyline();
      for (let i = 0; i < outerRing.length - 1; i++) {
        const [ax, az] = outerRing[i], [bx, bz] = outerRing[i + 1];
        if (Math.hypot(bx - ax, bz - az) < 0.4) continue;
        adminSegs.push({ ax, az, bx, bz, w: outerW, yOff: 0.018 });
        pushCap(ax, az, outerW * 0.50, 0.021);
      }
      buildMergedRoadBatch(adminSegs, adminCaps, adminRoadGrp);
      adminRoadGrp.userData.isAdminShowcaseRoads = true;
      roadGrp.add(adminRoadGrp);
      return roadGrp;
    };

    const ensureDistrictBackdrop = (districtId) => {
      for (const [id, rec] of valleyCache.entries()) {
        rec.mesh.visible = (id === districtId);
        if (rec.roads) rec.roads.visible = (id === districtId);
      }
      if (!valleyCache.has(districtId)) {
        const theme = getTheme(districtId);
        const cv = createDistrictValleyCanvas(districtId, plazaKit, isMobile);
        const tex = new THREE.CanvasTexture(cv);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = safeAniso();
        // Snow mask for each knowledge district (keeps rivers, ocean bays, piers, and outward roads snow-free!)
        const smW = 512, smH = 392;
        const smCv = document.createElement("canvas");
        smCv.width = smW; smCv.height = smH;
        const smg = smCv.getContext("2d");
        const spx = (x) => ((x + VALLEY_W / 2) / VALLEY_W) * smW;
        const spz = (z) => ((z + VALLEY_H / 2) / VALLEY_H) * smH;
        const sScale = smW / VALLEY_W;
        const drawMaskLane = (pts, w) => {
          smg.lineWidth = (w + 1.0) * sScale;
          smg.lineCap = "round"; smg.lineJoin = "round";
          smg.beginPath();
          pts.forEach(([x, z], i) => (i ? smg.lineTo(spx(x), spz(z)) : smg.moveTo(spx(x), spz(z))));
          smg.stroke();
        };
        if (theme.sceneryStyle === "harbor") {
          // Ocean stays snow-free (black); organic hex island gets thick silver-white snow (white) minus roads & piers!
          smg.fillStyle = "#000000";
          smg.fillRect(0, 0, smW, smH);
          paintHexIslandUnion(smg, 3.6, "#ffffff", spx, spz, sScale, sScale);
          smg.fillStyle = "#000000";
          smg.strokeStyle = "#000000";
          drawMaskLane([[-56, 0], [-HALF_W + 4.5, 0]], 3.6);
          drawMaskLane([[HALF_W - 4.5, 0], [56, 0]], 3.6);
          drawMaskLane([[0, -36.5], [0, -HALF_H + 3.0]], 3.6);
          drawMaskLane([[0, HALF_H - 3.0], [0, 42.5]], 3.6);
          // Wooden piers
          smg.fillRect(spx(-3.4), spz(-49.5), 6.8 * sScale, 16.5 * sScale);
          smg.fillRect(spx(-71.0), spz(-3.2), 17.5 * sScale, 6.4 * sScale);
          smg.fillRect(spx(53.5), spz(-3.2), 17.5 * sScale, 6.4 * sScale);
        } else {
          // Eco & Math towns: entire meadow/courtyard gets thick silver-white snow, minus roads & river!
          smg.fillStyle = "#ffffff";
          smg.fillRect(0, 0, smW, smH);
          smg.strokeStyle = "#000000";
          drawMaskLane([[-142, 0], [-44.2, 0]], 4.0);
          drawMaskLane([[44.2, 0], [142, 0]], 4.0);
          drawMaskLane([[0, -64], [0, -28.0]], 4.0);
          drawMaskLane([[0, 28.0], [0, 108]], 4.2);
          if (theme.sceneryStyle !== "geometry") {
            const ecoRiverPts = [
              [-146, -41.0], [-102, -43.5], [-60, -40.5], [-24, -42.5], [0, -42.0], [26, -43.5], [64, -40.5], [104, -43.0], [146, -40.5],
            ];
            smg.lineWidth = 11.4 * sScale;
            smg.lineCap = "round"; smg.lineJoin = "round";
            smg.beginPath();
            ecoRiverPts.forEach(([x, z], i) => (i ? smg.lineTo(spx(x), spz(z)) : smg.moveTo(spx(x), spz(z))));
            smg.stroke();
          }
        }
        // 四向聯外道路保持不積雪；學生自繪道路採獨立 3D 網格不受 snowMask 覆蓋！
        const snowMask = new THREE.CanvasTexture(smCv);
        snowMask.minFilter = THREE.LinearFilter;
        snowMask.magFilter = THREE.LinearFilter;
        snowMask.generateMipmaps = false;

        const geo = new THREE.PlaneGeometry(VALLEY_W, VALLEY_H);
        const mat = plazaKit?.P3?.paperMaterial
          ? plazaKit.P3.paperMaterial({
              map: tex,
              normalMap: paper?.normalMap || null,
              normalScale: 0.42,
              snowMask,
            })
          : new THREE.MeshLambertMaterial({
              map: tex,
              normalMap: paper?.normalMap || null,
              normalScale: new THREE.Vector2(0.42, 0.42),
            });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.rotation.x = -Math.PI / 2;
        mesh.receiveShadow = true;
        districtStage.add(mesh);
        const roads = buildDistrictRoadRibbons(districtId);
        districtStage.add(roads);
        valleyCache.set(districtId, { mesh, tex, mat, geo, roads, snowMask });
      }
      for (const [id, sc] of sceneryCache.entries()) {
        sc.group.visible = (id === districtId);
      }
      if (!sceneryCache.has(districtId)) {
        const sc = buildDistrictScenery(THREE, districtId, plazaKit);
        districtStage.add(sc.group);
        sceneryCache.set(districtId, sc);
        const savedEd = sceneryEditsByDistrict.get(districtId);
        if (savedEd) sc.applyEdits(savedEd);
        const savedPers = personalSceneryByDistrict.get(districtId);
        if (savedPers) sc.applyPersonalItems(savedPers);
      }
      activeScenery = sceneryCache.get(districtId) || null;
      activeScenery?.setBatchBypass?.(isEditMode);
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

    // 滑鼠／觸控懸停六角地塊高亮（僅編輯模式或游標指向地塊時浮現！）
    const hoverCanvas = document.createElement("canvas");
    hoverCanvas.width = 160;
    hoverCanvas.height = 160;
    {
      const hctx = hoverCanvas.getContext("2d");
      drawHexPath(hctx, 80, 80, 68, 68);
      hctx.lineWidth = 8;
      hctx.strokeStyle = "#f2b830";
      hctx.stroke();
      hctx.fillStyle = "rgba(255, 245, 200, 0.24)";
      hctx.fill();
    }
    const hoverTex = new THREE.CanvasTexture(hoverCanvas);
    hoverTex.colorSpace = THREE.SRGBColorSpace;
    const hoverFrameGeo = new THREE.PlaneGeometry(HEX_R * 2.15, HEX_R * 2.15);
    const hoverFrameMat = new THREE.MeshBasicMaterial({ map: hoverTex, transparent: true, depthWrite: false });
    const hoverFrameMesh = new THREE.Mesh(hoverFrameGeo, hoverFrameMat);
    hoverFrameMesh.rotation.x = -Math.PI / 2;
    hoverFrameMesh.position.y = 0.085;
    hoverFrameMesh.visible = false;
    districtStage.add(hoverFrameMesh);

    // 鋪路模式專屬：懸停六角邊緣的半透明金色石磚預覽條
    const roadHoverGeo = new THREE.PlaneGeometry(HEX_R * 1.06, 2.75);
    roadHoverGeo.rotateX(-Math.PI / 2);
    const roadHoverMat = new THREE.MeshBasicMaterial({ color: "#f5b82e", transparent: true, opacity: 0.58, depthWrite: false, side: THREE.DoubleSide });
    const roadHoverMesh = new THREE.Mesh(roadHoverGeo, roadHoverMat);
    roadHoverMesh.position.y = 0.12;
    roadHoverMesh.visible = false;
    districtStage.add(roadHoverMesh);

    // === 編輯模式專屬：極淡 odd-r 六角輔助網格 + 綠／橘／紅／藍／金擺放光環 ===
    const placementGuidesGroup = new THREE.Group();
    placementGuidesGroup.name = "districtPlacementGuides";
    placementGuidesGroup.visible = false;
    districtStage.add(placementGuidesGroup);

    const gridLinePts = [];
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const pt = tileToWorld(r, c);
        for (let i = 0; i < 6; i++) {
          const a0 = (Math.PI / 180) * (60 * i - 30);
          const a1 = (Math.PI / 180) * (60 * (i + 1) - 30);
          gridLinePts.push(
            new THREE.Vector3(pt.x + Math.cos(a0) * (HEX_R - 0.14), 0.065, pt.z + Math.sin(a0) * (HEX_R - 0.14)),
            new THREE.Vector3(pt.x + Math.cos(a1) * (HEX_R - 0.14), 0.065, pt.z + Math.sin(a1) * (HEX_R - 0.14)),
          );
        }
      }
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
        if (nr < 0 || nr >= GRID_ROWS || nc < 0 || nc >= GRID_COLS) return;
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
            if (nr < 0 || nr >= GRID_ROWS || nc < 0 || nc >= GRID_COLS) continue;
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
            if (nr < 0 || nr >= GRID_ROWS || nc < 0 || nc >= GRID_COLS) continue;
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
    let spinnerInsts = []; // { inst, items: [{ mesh, sp }], invRoot }
    const _spTmpMat = new THREE.Matrix4();
    let fogClusterRefs = []; // { obj, baseY, phase }
    let warnPinRefs = []; // { mesh, baseY, phase }
    let spawnAnimRefs = []; // { obj, t }
    let selectedTileKey = "";
    let lastAppliedYaw = 0;

    const districtSharedMats = new Set();
    const dimmedMatCache = new Map();
    const tierPresenceCache = {
      geos: null,
      mats: new Map(),
      getGeos() {
        if (this.geos) return this.geos;
        this.geos = {
          t2Dais: new THREE.CylinderGeometry(2.58, 2.88, 0.14, 6),
          t2Trim: new THREE.RingGeometry(2.42, 2.64, 6),
          t3Plaza: new THREE.CylinderGeometry(5.55, 5.95, 0.16, 6),
          t3OuterBorder: new THREE.RingGeometry(5.38, 5.66, 6),
          t3Step1: new THREE.CylinderGeometry(3.85, 4.2, 0.12, 6),
          t3Step2: new THREE.CylinderGeometry(3.2, 3.55, 0.12, 6),
          t3Halo: new THREE.RingGeometry(4.28, 4.58, 32),
          t3InnerRim: new THREE.RingGeometry(3.05, 3.28, 6),
          t3Plinth: new THREE.BoxGeometry(0.54, 0.18, 0.54),
          t3Pillar: new THREE.CylinderGeometry(0.10, 0.16, 0.86, 4),
          t3Cap: new THREE.OctahedronGeometry(0.16, 0),
        };
        return this.geos;
      },
      mat(key, factory) {
        let m = this.mats.get(key);
        if (!m) {
          m = factory();
          this.mats.set(key, m);
          districtSharedMats.add(m);
        }
        return m;
      },
    };
    const SQUARE_ROT45_IDS = new Set([
      // 🌿 翡翠生態鎮（方形／矩形建物；排除圓形水井 bld_spring_well 與圓塔風車 bld_wind_turbine）
      "bld_meadow", "bld_solar_patch", "bld_pasture", "bld_wetland_park",
      "bld_hydro_mill", "bld_clocktower", "bld_blacksmith", "bld_library", "bld_bank",
      // ⚓ 英語商業港（方形／矩形建物；排除圓塔燈塔 bld_lighthouse_post）
      "bld_word_subject", "bld_word_verb", "bld_word_object", "bld_svo_cafe",
      "bld_phrase_plaza", "bld_trade_pier", "bld_harbor_clock", "bld_harbor_forge",
      "bld_harbor_lib", "bld_harbor_bank",
      // 📐 數學幾何城（方形／矩形建物；排除水平水管與八角水塔 bld_aqueduct_hub）
      "bld_unit_block", "bld_budget_mint", "bld_square_plaza", "bld_budget_hall",
      "bld_math_clock", "bld_math_forge", "bld_math_lib", "bld_math_bank",
    ]);

    const districtGlowMats = [];
    let lastDistrictWindowGlow = 0.22;
    const districtVcMat = getSharedVcMatFactory(THREE, plazaKit?.P3, paper, districtSharedMats, plazaKit?.sharedTexs, (m) => {
      m.emissiveIntensity = lastDistrictWindowGlow;
      if (!districtGlowMats.includes(m)) districtGlowMats.push(m);
    });

    const batchStaticBuildingMeshes = (content, skipSet) => {
      if (!content) return;
      const tierGeos = tierPresenceCache.geos ? new Set(Object.values(tierPresenceCache.geos)) : null;
      const skipFn = (node) => {
        let p = node;
        while (p && p !== content) {
          if ((skipSet && skipSet.has(p)) || p.userData?.isAnimatedNode || p.userData?.isSpinningHub) return true;
          p = p.parent;
        }
        return false;
      };
      const res = collectAndMergeStaticMeshes(THREE, content, {
        skipNode: skipFn,
        getVcMat: districtVcMat,
        runtimeAtlas: plazaKit?.runtimeAtlas || null,
        minBucketCount: 1,
        includeHidden: false,
        stripTinyShadows: true,
      });
      if (!res.mergedGroup || res.mergedGroup.children.length === 0) return;
      const allSrc = [...res.sourceMeshes, ...res.sourceLines];
      if (allSrc.length <= res.mergedGroup.children.length) {
        // Nothing reduced; discard temporary merged geometries
        res.mergedGroup.traverse((o) => { if (o.geometry?.dispose) { try { o.geometry.dispose(); } catch {} } });
        return;
      }
      while (res.mergedGroup.children.length > 0) {
        content.add(res.mergedGroup.children[0]);
      }
      const disposedGeos = new Set();
      for (const obj of allSrc) {
        if (obj.parent) obj.parent.remove(obj);
        const g = obj.geometry;
        if (g && g.dispose && !g.userData?._sharedCardGeo && !g.userData?._sharedGeo && g !== warnPinGeo && !(tierGeos && tierGeos.has(g)) && !disposedGeos.has(g)) {
          disposedGeos.add(g);
          try { g.dispose(); } catch {}
        }
      }
    };

    const disposeObjectTree = (rootObj) => {
      if (!rootObj) return;
      plazaKit?.unregisterSubtree?.(rootObj);
      const shared = plazaKit?.sharedMats;
      const sharedTexs = plazaKit?.sharedTexs;
      const tierGeos = tierPresenceCache.geos ? new Set(Object.values(tierPresenceCache.geos)) : null;
      const isShared = (m) => Boolean(
        m && (
          districtSharedMats.has(m) ||
          (shared && shared.has(m)) ||
          plazaKit?.isSharedMat?.(m) ||
          modelFactory?.isSharedMat?.(m)
        )
      );
      const disposedGeos = new Set();
      const disposedMats = new Set();
      rootObj.traverse((o) => {
        if (o.userData?.isSharedSign) return;
        if (o.geometry && o.geometry.dispose && !o.geometry.userData?._sharedCardGeo && !o.geometry.userData?._sharedGeo && !disposedGeos.has(o.geometry) && o.geometry !== warnPinGeo && !(tierGeos && tierGeos.has(o.geometry))) {
          disposedGeos.add(o.geometry);
          try { o.geometry.dispose(); } catch {}
        }
        if (o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach((m) => {
            if (!m || m === warnPinMat || isShared(m) || disposedMats.has(m)) return;
            disposedMats.add(m);
            try {
              if (
                m.map &&
                !m.map.userData?._isRuntimeAtlasTex &&
                m.map !== sharedRoadTex &&
                m.map !== sharedCurblessRoadTex &&
                !modelFactory?.isSharedTex?.(m.map) &&
                (o.userData?.isDistrictCanvasSign || !(sharedTexs && sharedTexs.has(m.map)))
              ) {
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

    const computeSnapshotSig = (snapshot) => {
      if (!snapshot?.district || !snapshot?.dState) return "";
      const dist = snapshot.district;
      const ds = snapshot.dState;
      const trs = snapshot.evalRes?.tileResults || {};
      const unlockedKeys = Object.keys(ds.unlockedCells || {}).filter((k) => ds.unlockedCells[k]).sort().join(";");
      const placedKeys = Object.keys(ds.placed || {}).sort().map((k) => {
        const p = ds.placed[k];
        if (!p?.buildingId) return "";
        const tr = trs[k];
        const yaw = Number.isFinite(p.yaw) ? p.yaw.toFixed(2) : (localYawMap.get(`${dist.districtId}:${k}`) || 0).toFixed(2);
        return `${k}:${p.buildingId}:${tr?.level || p.level || 1}:${tr?.active ? 1 : 0}:${yaw}`;
      }).filter(Boolean).join(";");
      const roadKeys = Array.isArray(ds.customRoads) ? [...ds.customRoads].sort().join(";") : "";
      return `${dist.districtId}|${ds.activeSkin || ""}|${unlockedKeys}|${placedKeys}|R:${roadKeys}`;
    };

    const clearEntities = () => {
      for (const rec of entitiesCache.values()) {
        entitiesGroup.remove(rec.group);
        disposeObjectTree(rec.group);
        rec.overlayTex?.dispose?.();
      }
      entitiesCache.clear();
      while (entitiesGroup.children.length) {
        const ch = entitiesGroup.children[0];
        entitiesGroup.remove(ch);
        disposeObjectTree(ch);
      }
      buildingGroupMap.clear();
      spinnerRefs = [];
      spinnerInsts = [];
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

    const wrapBuildingWithTierPresence = (bGrp, tier = 1, active = true, themeAccent = "#d4a442", buildingId = "") => {
      const t = Math.max(1, Math.min(3, Number(tier || 1)));
      const skipSpin = new Set();
      if (Array.isArray(bGrp.userData?.spinners)) {
        bGrp.userData.spinners.forEach((sp) => {
          const node = sp?.obj || (sp?.isObject3D ? sp : null);
          if (node) skipSpin.add(node);
        });
      }
      const content = new THREE.Group();
      while (bGrp.children.length > 0) {
        content.add(bGrp.children[0]);
      }
      bGrp.add(content);
      batchStaticBuildingMeshes(content, skipSpin);
      // Also collapse every spinning hub internally (e.g. 20 windmill sail slats -> 1 draw call per spinner!)
      let spIdx = 0;
      skipSpin.forEach((spNode) => {
        if (spNode && !spNode.isMesh) {
          batchStaticBuildingMeshes(spNode, null);
          let mi = 0;
          spNode.traverse((ch) => {
            if (ch.isMesh && ch.geometry && ch.material && !Array.isArray(ch.material)) {
              ch.userData._spinProtoKey = `${buildingId}:sp${spIdx}:${mi++}`;
            }
          });
        }
        spIdx++;
      });

      // 量測建物原始高度與寬度，讓低矮／平面型建築（太陽能板、牧草、濕地、水管、方磚、攤位）自動加倍飽滿顯眼！
      const rawBox = new THREE.Box3().setFromObject(content);
      const rawH = Math.max(0.2, rawBox.max.y - rawBox.min.y);
      const rawSpan = Math.max(0.5, rawBox.max.x - rawBox.min.x, rawBox.max.z - rawBox.min.z);
      const rot45 = SQUARE_ROT45_IDS.has(buildingId);

      if (t === 1) {
        // 一階建築（高塔 ~1.22×，低矮建物依高度自動放大至最多 1.88×，寬度限制在六角格內不溢界！）
        const lowBoost = rawH < 1.0 ? 1.52 : (rawH < 2.0 ? 1.28 : (rawH < 2.8 ? 1.12 : 1.0));
        const maxByHex = 7.8 / rawSpan;
        const targetS = Math.min(1.88, Math.max(1.16, Math.min(maxByHex, 1.22 * lowBoost)));
        content.scale.setScalar(targetS);
        if (rot45) content.rotation.y = Math.PI / 4;
        return;
      }

      const tg = tierPresenceCache.getGeos();
      if (t === 2) {
        // Tier 2 適中比例（明顯小於三階奇觀、略大於一階，層次分明！）
        const daisH = 0.14;
        const dais = new THREE.Mesh(
          tg.t2Dais,
          tierPresenceCache.mat("dais_ece3cf", () => new THREE.MeshLambertMaterial({ color: "#ece3cf" }))
        );
        dais.rotation.y = Math.PI / 6;
        dais.position.y = daisH * 0.5;
        dais.receiveShadow = true;
        dais.castShadow = true;
        const trimCol = active ? themeAccent : "#8f877b";
        const trim = new THREE.Mesh(
          tg.t2Trim,
          tierPresenceCache.mat(`t2trim_${trimCol}_${active ? 1 : 0}`, () => new THREE.MeshBasicMaterial({ color: trimCol, side: THREE.DoubleSide, transparent: true, opacity: active ? 0.8 : 0.36 }))
        );
        trim.rotation.x = -Math.PI / 2;
        trim.rotation.z = Math.PI / 6;
        trim.position.y = daisH + 0.02;
        bGrp.add(dais, trim);
        const lowBoost = rawH < 1.6 ? 1.20 : (rawH < 2.6 ? 1.08 : 1.0);
        const maxByHex = 7.2 / rawSpan;
        const targetS = Math.min(1.62, Math.max(1.26, Math.min(maxByHex, 1.34 * lowBoost)));
        content.scale.setScalar(targetS);
        if (rot45) content.rotation.y = Math.PI / 4;
        content.position.y = daisH;
        return;
      }

      // Tier 3 奇觀（佔三格互鄰三角形）：明確壓軸的宏偉比例（2.55×）＋雙層六角聖壇！
      const plazaH = 0.16;
      const step1H = 0.12;
      const step2H = 0.12;
      const totalH = plazaH + step1H + step2H;
      const plaza = new THREE.Mesh(
        tg.t3Plaza,
        tierPresenceCache.mat("plaza_ede4cf", () => new THREE.MeshLambertMaterial({ color: "#ede4cf" }))
      );
      plaza.rotation.y = Math.PI / 6;
      plaza.position.y = plazaH * 0.5;
      plaza.receiveShadow = true;
      const outerBorder = new THREE.Mesh(
        tg.t3OuterBorder,
        tierPresenceCache.mat(`t3ob_${active ? 1 : 0}`, () => new THREE.MeshBasicMaterial({ color: active ? "#d6a944" : "#8f877b", side: THREE.DoubleSide, transparent: true, opacity: active ? 0.88 : 0.42 }))
      );
      outerBorder.rotation.x = -Math.PI / 2;
      outerBorder.rotation.z = Math.PI / 6;
      outerBorder.position.y = plazaH + 0.02;
      const step1 = new THREE.Mesh(
        tg.t3Step1,
        tierPresenceCache.mat("step1_d8ccb3", () => new THREE.MeshLambertMaterial({ color: "#d8ccb3" }))
      );
      step1.rotation.y = Math.PI / 6;
      step1.position.y = plazaH + step1H * 0.5;
      step1.receiveShadow = true;
      step1.castShadow = true;
      const step2 = new THREE.Mesh(
        tg.t3Step2,
        tierPresenceCache.mat("step2_f6efe0", () => new THREE.MeshLambertMaterial({ color: "#f6efe0" }))
      );
      step2.rotation.y = Math.PI / 6;
      step2.position.y = plazaH + step1H + step2H * 0.5;
      step2.receiveShadow = true;
      step2.castShadow = true;
      const halo = new THREE.Mesh(
        tg.t3Halo,
        tierPresenceCache.mat(`t3halo_${active ? 1 : 0}`, () => new THREE.MeshBasicMaterial({
          color: active ? "#f5c242" : "#9b9387",
          side: THREE.DoubleSide,
          transparent: true,
          opacity: active ? 0.78 : 0.32,
        }))
      );
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = plazaH + 0.025;
      const rimCol = active ? themeAccent : "#8c857c";
      const innerRim = new THREE.Mesh(
        tg.t3InnerRim,
        tierPresenceCache.mat(`t3ir_${rimCol}_${active ? 1 : 0}`, () => new THREE.MeshBasicMaterial({
          color: rimCol,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: active ? 0.90 : 0.38,
        }))
      );
      innerRim.rotation.x = -Math.PI / 2;
      innerRim.rotation.z = Math.PI / 6;
      innerRim.position.y = totalH + 0.025;
      bGrp.add(outerBorder, plaza, step1, step2, halo, innerRim);

      const plinthMat = tierPresenceCache.mat("plinth_cfc1a5", () => new THREE.MeshLambertMaterial({ color: "#cfc1a5" }));
      const postMat = tierPresenceCache.mat("post_f5eddc", () => new THREE.MeshLambertMaterial({ color: "#f5eddc" }));
      const capMat = tierPresenceCache.mat(`cap_${active ? 1 : 0}`, () => new THREE.MeshBasicMaterial({ color: active ? "#ffcf4a" : "#9c968b" }));
      for (let oi = 0; oi < 6; oi++) {
        const ang = (Math.PI / 180) * (60 * oi + 30);
        const px = Math.cos(ang) * 4.72;
        const pz = Math.sin(ang) * 4.72;
        const plinth = new THREE.Mesh(tg.t3Plinth, plinthMat);
        plinth.position.set(px, plazaH + 0.09, pz);
        const pillar = new THREE.Mesh(tg.t3Pillar, postMat);
        pillar.rotation.y = Math.PI / 4;
        pillar.position.set(px, plazaH + 0.61, pz);
        pillar.castShadow = true;
        const cap = new THREE.Mesh(tg.t3Cap, capMat);
        cap.position.set(px, plazaH + 1.15, pz);
        bGrp.add(plinth, pillar, cap);
      }
      content.scale.setScalar(2.55);
      content.rotation.y = Math.PI / 4;
      content.position.y = totalH;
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
      rootObj.traverse((o) => {
        if (!o.isMesh || !o.material || o.userData?.isDistrictCanvasSign) return;
        const m = o.material;
        if (Array.isArray(m)) return;
        if (!m.color) return;
        let cloned = dimmedMatCache.get(m);
        if (!cloned) {
          cloned = (typeof plazaKit?.P3?.cloneMaterial === "function" && m.isMeshLambertMaterial)
            ? plazaKit.P3.cloneMaterial(m)
            : m.clone();
          cloned.color.multiplyScalar(0.68);
          cloned.color.lerp(new THREE.Color("#7f756a"), 0.25);
          dimmedMatCache.set(m, cloned);
          districtSharedMats.add(cloned);
        }
        o.material = cloned;
      });
    };

    const rebuildEntities = (snapshot) => {
      clearCausalLinks();
      lastSnapshot = snapshot || null;
      if (!snapshot?.district || !snapshot?.dState) return;
      const dist = snapshot.district;
      const dState = snapshot.dState;
      const evalRes = snapshot.evalRes;
      const did = dist.districtId;
      const tMap = dist.terrainMap || [];
      const bldById = {};
      (dist.buildings || []).forEach((b) => { if (b?.id) bldById[b.id] = b; });

      // 1) 確保本分鎮主谷底盤與 3D 環景已掛載顯示，並依身分切換是否呈現管理員示範道路網
      ensureDistrictBackdrop(did);
      const vRec = valleyCache.get(did);
      if (vRec?.roads) {
        const adminRd = vRec.roads.children.find((ch) => ch?.userData?.isAdminShowcaseRoads);
        if (adminRd) adminRd.visible = Boolean(snapshot.isAdmin);
      }

      // 2) 快取命中判定：其他分鎮切換回來時只要快照未變動，0ms 直接切換可見性，免重建數十棟 3D 紙雕！
      const sig = computeSnapshotSig(snapshot);
      for (const [cid, rec] of entitiesCache.entries()) {
        rec.group.visible = (cid === did);
      }
      const existingRec = entitiesCache.get(did);
      if (existingRec && existingRec.sig === sig) {
        buildingGroupMap.clear();
        for (const [bk, bg] of existingRec.buildingGroupMap.entries()) buildingGroupMap.set(bk, bg);
        spinnerRefs = existingRec.spinnerRefs;
        spinnerInsts = existingRec.spinnerInsts || [];
        fogClusterRefs = existingRec.fogClusterRefs;
        warnPinRefs = existingRec.warnPinRefs;
        spawnAnimRefs = [];
        if (existingRec.overlayTex && overlayMat.map !== existingRec.overlayTex) {
          overlayMat.map = existingRec.overlayTex;
          overlayMat.needsUpdate = true;
        }
        syncSelectedVisual();
        return;
      }

      // 快取未命中或資料異動：僅重建「該分鎮」的建築群與地景貼圖（其餘分鎮快取原封保留！）
      if (existingRec) {
        entitiesGroup.remove(existingRec.group);
        disposeObjectTree(existingRec.group);
        existingRec.overlayTex?.dispose?.();
        entitiesCache.delete(did);
      }
      const distGroup = new THREE.Group();
      distGroup.name = `districtEntities_${did}`;
      entitiesGroup.add(distGroup);

      const dOverlayCanvas = document.createElement("canvas");
      dOverlayCanvas.width = overlayCanvas.width;
      dOverlayCanvas.height = overlayCanvas.height;
      paintDistrictTownOverlay(dOverlayCanvas, snapshot);
      const dOverlayTex = new THREE.CanvasTexture(dOverlayCanvas);
      dOverlayTex.colorSpace = THREE.SRGBColorSpace;
      dOverlayTex.anisotropy = safeAniso();
      overlayMat.map = dOverlayTex;
      overlayMat.needsUpdate = true;

      // 繪製學生自由鋪設的純裝飾六角邊緣 3D 石磚路（單一合併幾何＋單一 InstancedMesh，僅 2 draw calls，不受積雪覆蓋！）
      const customRoadsList = Array.isArray(dState.customRoads) ? dState.customRoads : [];
      if (customRoadsList.length > 0) {
        const crBaseTex = getSharedRoadTex(true);
        const crHubTex = getSharedRoadTex(false);
        const crW = 2.65;
        const cSegs = [];
        const cCaps = [];
        const placedCaps = new Set();
        for (const rk of customRoadsList) {
          const seg = computeHexEdgeSegment(rk);
          if (!seg) continue;
          cSegs.push({ ax: seg.ax, az: seg.az, bx: seg.bx, bz: seg.bz, w: crW, yOff: 0.022 });
          for (const [cx, cz] of [[seg.ax, seg.az], [seg.bx, seg.bz]]) {
            const ck = `${Math.round(cx * 2)},${Math.round(cz * 2)}`;
            if (placedCaps.has(ck)) continue;
            placedCaps.add(ck);
            cCaps.push({ x: cx, y: 0.024, z: cz, r: crW * 0.50 });
          }
        }
        if (cSegs.length > 0) {
          const posArr = new Float32Array(cSegs.length * 18);
          const normArr = new Float32Array(cSegs.length * 18);
          const uvArr = new Float32Array(cSegs.length * 12);
          let pi = 0, ui = 0;
          for (let s = 0; s < cSegs.length; s++) {
            const { ax, az, bx, bz, w, yOff } = cSegs[s];
            const dx = bx - ax, dz = bz - az;
            const len = Math.hypot(dx, dz);
            const nx = (-dz / len) * (w * 0.5);
            const nz = (dx / len) * (w * 0.5);
            const uMax = Math.max(0.5, len / Math.max(4.2, w * 1.45));
            const verts = [
              ax + nx, yOff, az + nz,  bx + nx, yOff, bz + nz,  ax - nx, yOff, az - nz,
              bx + nx, yOff, bz + nz,  bx - nx, yOff, bz - nz,  ax - nx, yOff, az - nz,
            ];
            for (let k = 0; k < 18; k += 3) {
              posArr[pi] = verts[k]; posArr[pi + 1] = verts[k + 1]; posArr[pi + 2] = verts[k + 2];
              normArr[pi] = 0; normArr[pi + 1] = 1; normArr[pi + 2] = 0;
              pi += 3;
            }
            const uvs = [0, 1,  uMax, 1,  0, 0,  uMax, 1,  uMax, 0,  0, 0];
            for (let k = 0; k < 12; k++) uvArr[ui++] = uvs[k];
          }
          const cGeo = new THREE.BufferGeometry();
          cGeo.setAttribute("position", new THREE.BufferAttribute(posArr, 3));
          cGeo.setAttribute("normal", new THREE.BufferAttribute(normArr, 3));
          cGeo.setAttribute("uv", new THREE.BufferAttribute(uvArr, 2));
          const cMat = new THREE.MeshLambertMaterial({
            map: crBaseTex,
            polygonOffset: true,
            polygonOffsetFactor: -1,
            polygonOffsetUnits: -1,
          });
          const cMesh = new THREE.Mesh(cGeo, cMat);
          cMesh.receiveShadow = true;
          cMesh.renderOrder = 3;
          cMesh.userData.isCustomRoadMesh = true;
          distGroup.add(cMesh);
        }
        if (cCaps.length > 0) {
          const crCapGeo = new THREE.CircleGeometry(1, 12);
          crCapGeo.rotateX(-Math.PI / 2);
          const crCapMat = new THREE.MeshLambertMaterial({
            map: crHubTex,
            polygonOffset: true,
            polygonOffsetFactor: -1,
            polygonOffsetUnits: -1,
          });
          const crInst = new THREE.InstancedMesh(crCapGeo, crCapMat, cCaps.length);
          const dummy = new THREE.Object3D();
          for (let i = 0; i < cCaps.length; i++) {
            dummy.position.set(cCaps[i].x, cCaps[i].y, cCaps[i].z);
            dummy.scale.set(cCaps[i].r, 1, cCaps[i].r);
            dummy.updateMatrix();
            crInst.setMatrixAt(i, dummy.matrix);
          }
          crInst.instanceMatrix.needsUpdate = true;
          crInst.receiveShadow = true;
          crInst.renderOrder = 4;
          distGroup.add(crInst);
        }
      }

      const dBuildingMap = new Map();
      const dSpinners = [];
      const dSpinnerInsts = [];
      const dFogClusters = [];
      const dWarnPins = [];
      buildingGroupMap.clear();
      spinnerRefs = dSpinners;
      spinnerInsts = dSpinnerInsts;
      fogClusterRefs = dFogClusters;
      warnPinRefs = dWarnPins;
      spawnAnimRefs = [];

      const nextSigMap = new Map();
      const hasPrev = initializedDistricts.has(did);
      // 預先標記所有被三格三角形奇觀佔據之子格（避免地形裝飾穿模）
      const coveredByMulti = new Set();
      for (const [ak, ap] of Object.entries(dState.placed || {})) {
        if (!ap?.buildingId) continue;
        const adef = bldById[ap.buildingId];
        const sz = footprintSizeOf(adef);
        if (sz <= 1) continue;
        const [ar, ac] = ak.split(",").map(Number);
        for (const fc of getHexFootprintCells(ar, ac, sz)) {
          if (fc.r === ar && fc.c === ac) continue;
          coveredByMulti.add(`${fc.r},${fc.c}`);
        }
      }

      // 3) 逐格建置真 3D 折紙建築、3D 自然地形與 3D 蓬鬆迷霧雲
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const k = `${r},${c}`;
          const sigKey = `${did}:${k}`;
          const pos = tileToWorld(r, c);

          if (!dState.unlockedCells?.[k]) {
            const fogGrp = modelFactory?.buildFogCloudCluster
              ? modelFactory.buildFogCloudCluster(r * 7 + c + 1)
              : new THREE.Mesh(new THREE.DodecahedronGeometry(1.4, 0), new THREE.MeshLambertMaterial({ color: "#f4efe4" }));
            fogGrp.position.set(pos.x, 0, pos.z);
            distGroup.add(fogGrp);
            dFogClusters.push({ obj: fogGrp, baseY: 0, phase: r * 1.15 + c * 0.72 });
            continue;
          }

          const placed = dState.placed?.[k];
          if (placed?.buildingId) {
            const def = bldById[placed.buildingId];
            if (!def) continue;
            const sz = footprintSizeOf(def);
            const bPos = footprintCenterWorld(r, c, sz);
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
            wrapBuildingWithTierPresence(bGrp, def.tier || 1, active, getTheme(did)?.subtitleColor || "#d4a442", def.id);
            // 未手動旋轉的非方形一階建築加入細微自然抖動（±7° 朝向）；所有方形建築統一俐落 45° 對齊六角格！
            const hSeed = ((r * 31 + c * 17) % 97) / 97;
            const jitterYaw = ((def.tier || 1) === 1 && !SQUARE_ROT45_IDS.has(def.id) && !Number.isFinite(placed.yaw) && !localYawMap.has(sigKey))
              ? (hSeed - 0.5) * 0.24
              : 0;
            const jitterX = (def.tier || 1) === 1 ? (((r * 13 + c * 29) % 53) / 53 - 0.5) * 0.72 : 0;
            const jitterZ = (def.tier || 1) === 1 ? (((r * 19 + c * 11) % 47) / 47 - 0.5) * 0.62 : 0;
            const storedYaw = Number.isFinite(placed.yaw) ? placed.yaw : (localYawMap.get(sigKey) || jitterYaw);
            bGrp.position.set(bPos.x + jitterX, 0, bPos.z + jitterZ);
            bGrp.rotation.y = storedYaw;
            bGrp.userData = {
              ...(bGrp.userData || {}),
              districtCellKey: k,
              r, c,
              size: sz,
              buildingId: def.id,
              yaw: storedYaw,
              active,
              level: lv,
            };
            distGroup.add(bGrp);
            // 三階奇觀三個六角格多出的三個外角空位：留白構圖（每角精選 3 件、寬鬆三角間距不擁擠！）
            if ((def.tier || 1) >= 3 && sz >= 2 && plazaKit?.makeTree && plazaKit?.makeProp) {
              const sStyle = getTheme(did)?.sceneryStyle || "forest";
              const POCKET_RECIPES = sStyle === "geometry"
                ? [
                    { props: [["miniPond", 0.0, 0.0, 0.52], ["rock", -1.75, 0.55, 0.68], ["lamp", 1.65, -0.75, 0.72]] },
                    { props: [["table", 0.1, 0.0, 0.80], ["planter", -1.55, 0.45, 0.74], ["sunflower", 1.45, -0.45, 0.78]] },
                    { tree: ["ginkgo", 0.52, -0.75, -0.45], props: [["signpost", 1.42, -0.35, 0.72], ["rabbit", 0.65, 1.05, 0.78]] },
                  ]
                : (sStyle === "harbor"
                  ? [
                      { props: [["table", 0.0, 0.0, 0.82], ["lamp", -1.55, -0.55, 0.72], ["cat", 1.45, 0.65, 0.80]] },
                      { props: [["cart", 0.15, 0.0, 0.58], ["crate", -1.55, 0.55, 0.70], ["signpost", 1.48, -0.55, 0.72]] },
                      { tree: ["sakura", 0.52, -0.85, -0.45], props: [["bench", 1.15, 0.45, 0.58], ["flowerA", -0.15, 1.25, 0.78]] },
                    ]
                  : [
                      { props: [["sunflower", -1.15, -0.15, 0.84], ["beehive", 1.25, -0.35, 0.76], ["fence", 0.15, 1.15, 0.60]] },
                      { tree: ["pine", 0.50, -0.85, -0.45], props: [["deer", 1.35, 0.35, 0.76], ["rock", 0.15, 1.25, 0.68]] },
                      { props: [["bench", 0.05, 0.10, 0.62], ["hangLantern", -1.55, -0.35, 0.72], ["rabbit", 1.35, 0.75, 0.80]] },
                    ]);
              const cells3 = getHexFootprintCells(r, c, sz);
              cells3.forEach((fc, ci) => {
                const fp = tileToWorld(fc.r, fc.c);
                const dx = fp.x - bPos.x;
                const dz = fp.z - bPos.z;
                const rec = POCKET_RECIPES[ci % POCKET_RECIPES.length];
                const gPocket = new THREE.Group();
                gPocket.position.set(bPos.x + dx * 1.42, 0, bPos.z + dz * 1.42);
                const seedBase = 1700 + (ci % 2);
                if (rec.tree) {
                  const treeObj = plazaKit.makeTree(rec.tree[0], seedBase);
                  if (treeObj) {
                    treeObj.position.set(rec.tree[2] || 0, 0, rec.tree[3] || 0);
                    treeObj.scale.setScalar(rec.tree[1]);
                    treeObj.rotation.y = (ci % 2 ? -0.18 : 0.18);
                    gPocket.add(treeObj);
                  }
                }
                rec.props.forEach(([pk, px0, pz0, ps], pi) => {
                  const pObj = plazaKit.makeProp(pk, seedBase);
                  if (!pObj) return;
                  pObj.position.set(px0, 0, pz0);
                  pObj.scale.setScalar(ps);
                  pObj.rotation.y = (pi % 2 ? -0.12 : 0.12);
                  gPocket.add(pObj);
                });
                gPocket.traverse((o) => { if (o.isMesh) o.castShadow = false; });
                distGroup.add(gPocket);
              });
            }
            for (const fc of getHexFootprintCells(r, c, sz)) {
              dBuildingMap.set(`${fc.r},${fc.c}`, bGrp);
              buildingGroupMap.set(`${fc.r},${fc.c}`, bGrp);
            }

            if (Array.isArray(bGrp.userData.spinners)) {
              bGrp.userData.spinners.forEach((sp) => {
                if (!sp) return;
                if (sp.obj) dSpinners.push(sp);
                else if (sp.isObject3D) dSpinners.push({ obj: sp, axis: sp.userData?.spinAxis || "y", speed: sp.userData?.spinSpeed || 1.25 });
              });
            }

            if (hasPrev && prevBuildSigMap.get(sigKey) !== sigVal) {
              bGrp.scale.set(0.25, 0.25, 0.25);
              spawnAnimRefs.push({ obj: bGrp, t: 0 });
            }

            if (!active) {
              const bBox = new THREE.Box3().setFromObject(bGrp);
              const pinY = Math.max(2.8, bBox.max.y + 0.92);
              dWarnPins.push({ x: bPos.x, baseY: pinY, z: bPos.z, phase: r + c });
            }
            continue;
          }

          if (coveredByMulti.has(k)) continue;

          // 空格且已解鎖：若有自然地形（highland / mineral / coast），擺放真 3D 地貌！
          const terr = tMap[r]?.[c] || "plain";
          if (terr !== "plain" && terr !== "river" && modelFactory?.buildTerrainFeature3D) {
            const terrGrp = modelFactory.buildTerrainFeature3D(terr, did);
            if (terrGrp) {
              terrGrp.position.set(pos.x, 0, pos.z);
              distGroup.add(terrGrp);
            }
          }
        }
      }

      // Single InstancedMesh for ALL warning pins (up to 45 pins -> 1 draw call!)
      let warnPinInst = null;
      if (dWarnPins.length > 0) {
        warnPinInst = new THREE.InstancedMesh(warnPinGeo, warnPinMat, dWarnPins.length);
        warnPinInst.frustumCulled = false;
        const wpDummy = new THREE.Object3D();
        for (let i = 0; i < dWarnPins.length; i++) {
          const wp = dWarnPins[i];
          wpDummy.position.set(wp.x, wp.baseY, wp.z);
          wpDummy.rotation.set(0, 0, 0);
          wpDummy.updateMatrix();
          warnPinInst.setMatrixAt(i, wpDummy.matrix);
        }
        warnPinInst.instanceMatrix.needsUpdate = true;
        distGroup.add(warnPinInst);
      }
      dWarnPins.instMesh = warnPinInst;

      // World-level static batching across ALL placed buildings, Tier plazas/pillars, pocket gardens, and terrain!
      // Plus automatic InstancedMesh pooling for identical spinning hubs (e.g. 9 wind turbines -> 1 draw call)!
      let distWorldBatch = null;
      let distWorldHidden = [];
      let distSpinInstGroup = null;
      let distSpinHidden = [];
      const rebuildWorldBatch = () => {
        if (distWorldHidden.length > 0) {
          for (let i = 0; i < distWorldHidden.length; i++) distWorldHidden[i].visible = true;
          distWorldHidden = [];
        }
        if (distWorldBatch) {
          distGroup.remove(distWorldBatch);
          distWorldBatch.traverse((o) => { if (o.geometry?.dispose) { try { o.geometry.dispose(); } catch {} } });
          distWorldBatch = null;
        }
        if (distSpinHidden.length > 0) {
          for (let i = 0; i < distSpinHidden.length; i++) distSpinHidden[i].visible = true;
          distSpinHidden = [];
        }
        if (distSpinInstGroup) {
          distGroup.remove(distSpinInstGroup);
          distSpinInstGroup = null;
        }
        dSpinnerInsts.length = 0;

        const dynSkip = new Set();
        const spawnSet = new Set();
        for (let i = 0; i < dSpinners.length; i++) if (dSpinners[i]?.obj) dynSkip.add(dSpinners[i].obj);
        for (let i = 0; i < dFogClusters.length; i++) if (dFogClusters[i]?.obj) dynSkip.add(dFogClusters[i].obj);
        for (let i = 0; i < dWarnPins.length; i++) if (dWarnPins[i]?.mesh) dynSkip.add(dWarnPins[i].mesh);
        for (let i = 0; i < spawnAnimRefs.length; i++) if (spawnAnimRefs[i]?.obj) { dynSkip.add(spawnAnimRefs[i].obj); spawnSet.add(spawnAnimRefs[i].obj); }
        const skipFn = (node) => {
          if (node.userData?.isCustomRoadMesh) return true;
          let p = node;
          while (p && p !== distGroup) {
            if (dynSkip.has(p) || p.userData?.isAnimatedNode || p.userData?.isSpinningHub) return true;
            p = p.parent;
          }
          return false;
        };
        const res = collectAndMergeStaticMeshes(THREE, distGroup, {
          skipNode: skipFn,
          getVcMat: districtVcMat,
          runtimeAtlas: plazaKit?.runtimeAtlas || null,
          minBucketCount: 1,
          includeHidden: false,
          stripTinyShadows: true,
        });
        if (res.mergedGroup && res.mergedGroup.children.length > 0) {
          distWorldBatch = res.mergedGroup;
          distWorldBatch.userData.isWorldBatch = true;
          distWorldBatch.traverse((o) => { o.userData.isWorldBatch = true; });
          distWorldHidden = [...res.sourceMeshes, ...res.sourceLines];
          for (let i = 0; i < distWorldHidden.length; i++) distWorldHidden[i].visible = false;
          distGroup.add(distWorldBatch);
        }

        // Pool identical animated spinners into InstancedMesh (e.g. 9 bld_wind_turbine rotors -> 1 draw call!)
        if (THREE.InstancedMesh && dSpinners.length >= 2) {
          distGroup.updateMatrixWorld(true);
          const invDist = new THREE.Matrix4().copy(distGroup.matrixWorld).invert();
          const protoGroups = new Map();
          for (let i = 0; i < dSpinners.length; i++) {
            const sp = dSpinners[i];
            if (!sp?.obj) continue;
            let inSpawn = false, p = sp.obj;
            while (p && p !== distGroup) { if (spawnSet.has(p) || !p.visible) { inSpawn = true; break; } p = p.parent; }
            if (inSpawn) continue;
            sp.obj.traverse((ch) => {
              const pk = ch.isMesh && ch.visible && ch.userData?._spinProtoKey;
              if (!pk) return;
              let list = protoGroups.get(pk);
              if (!list) { list = []; protoGroups.set(pk, list); }
              list.push({ mesh: ch, sp });
            });
          }
          const spGrp = new THREE.Group();
          spGrp.name = "districtSpinnerInsts";
          spGrp.userData.isWorldBatch = true;
          const tmpM = new THREE.Matrix4();
          for (const list of protoGroups.values()) {
            if (list.length < 2) continue;
            const proto = list[0].mesh;
            const inst = new THREE.InstancedMesh(proto.geometry, proto.material, list.length);
            inst.castShadow = Boolean(proto.castShadow);
            inst.receiveShadow = Boolean(proto.receiveShadow);
            inst.frustumCulled = false;
            inst.userData.isWorldBatch = true;
            for (let j = 0; j < list.length; j++) {
              const it = list[j];
              tmpM.multiplyMatrices(invDist, it.mesh.matrixWorld);
              inst.setMatrixAt(j, tmpM);
              it.mesh.visible = false;
              distSpinHidden.push(it.mesh);
            }
            inst.instanceMatrix.needsUpdate = true;
            spGrp.add(inst);
            dSpinnerInsts.push({ inst, items: list, invRoot: invDist });
          }
          if (spGrp.children.length > 0) {
            distSpinInstGroup = spGrp;
            distGroup.add(spGrp);
          }
        }
      };
      rebuildWorldBatch();

      entitiesCache.set(did, {
        group: distGroup,
        sig,
        overlayCanvas: dOverlayCanvas,
        overlayTex: dOverlayTex,
        buildingGroupMap: dBuildingMap,
        spinnerRefs: dSpinners,
        spinnerInsts: dSpinnerInsts,
        fogClusterRefs: dFogClusters,
        warnPinRefs: dWarnPins,
        rebuildWorldBatch,
      });

      // 僅覆蓋本分鎮的簽章（保留其他分鎮已記住的建造動畫狀態）
      for (const oldK of [...prevBuildSigMap.keys()]) {
        if (oldK.startsWith(`${did}:`)) prevBuildSigMap.delete(oldK);
      }
      for (const [nk, nv] of nextSigMap.entries()) prevBuildSigMap.set(nk, nv);
      initializedDistricts.add(did);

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
      activeScenery?.setBatchBypass?.(isEditMode);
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
      entitiesCache.get(activeViewId)?.rebuildWorldBatch?.();
      syncSelectedVisual();
      return nextYaw;
    };

    const showArchitectBeacon = (r, c, durationMs = 12000, size = 1) => {
      const s = Math.max(1, Math.floor(Number(size || 1)));
      const pt = footprintCenterWorld(r, c, s);
      beaconGroup.position.set(pt.x, 0, pt.z);
      beaconGroup.scale.set(s > 1 ? s * 0.72 : 1, 1, s > 1 ? s * 0.72 : 1);
      beaconGroup.visible = true;
      beaconUntil = performance.now() + durationMs;
    };

    const clearArchitectBeacon = () => {
      beaconGroup.visible = false;
      beaconGroup.scale.set(1, 1, 1);
      beaconUntil = 0;
    };

    const setDragPreviewPos = (wx, wz, ok = true, size = 1, anchorR = null, anchorC = null) => {
      const tile = worldToTile(wx, wz);
      if (!tile && (anchorR === null || anchorC === null)) {
        dragPreviewRing.visible = false;
        return null;
      }
      const s = Math.max(1, Math.floor(Number(size || 1)));
      const r = Number.isInteger(anchorR) ? anchorR : tile.r;
      const c = Number.isInteger(anchorC) ? anchorC : tile.c;
      const pt = footprintCenterWorld(r, c, s);
      dragPreviewRing.material = ok ? dragRingOkMat : dragRingBadMat;
      dragPreviewRing.position.set(pt.x, 0.14, pt.z);
      dragPreviewRing.scale.set(s, s, 1);
      dragPreviewRing.visible = true;
      return tile || { r, c, key: `${r},${c}` };
    };

    const clearDragPreview = () => {
      dragPreviewRing.visible = false;
      dragPreviewRing.scale.set(1, 1, 1);
    };

    const getAnchorKeyByTile = (key) => {
      const grp = buildingGroupMap.get(key);
      return grp?.userData?.districtCellKey || "";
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
      if (spinnerInsts.length > 0) {
        for (let si = 0; si < spinnerInsts.length; si++) {
          const rec = spinnerInsts[si];
          const inst = rec.inst;
          const items = rec.items;
          const invR = rec.invRoot;
          for (let j = 0; j < items.length; j++) {
            const it = items[j];
            it.sp.obj.updateMatrixWorld(true);
            _spTmpMat.multiplyMatrices(invR, it.mesh.matrixWorld);
            inst.setMatrixAt(j, _spTmpMat);
          }
          inst.instanceMatrix.needsUpdate = true;
        }
      }

      for (const fc of fogClusterRefs) {
        fc.obj.position.y = fc.baseY + Math.sin(elapsed * 1.15 + fc.phase) * 0.14;
      }

      const yawChanged = Math.abs(curYaw - lastAppliedYaw) > 0.002;
      if (yawChanged) lastAppliedYaw = curYaw;
      if (warnPinRefs.length > 0 && warnPinRefs.instMesh) {
        const inst = warnPinRefs.instMesh;
        if (!warnPinRefs._dummy) warnPinRefs._dummy = new THREE.Object3D();
        const dm = warnPinRefs._dummy;
        dm.rotation.set(0, curYaw, 0);
        for (let i = 0; i < warnPinRefs.length; i++) {
          const wp = warnPinRefs[i];
          dm.position.set(wp.x, wp.baseY + Math.sin(elapsed * 3.4 + wp.phase) * 0.12, wp.z);
          dm.updateMatrix();
          inst.setMatrixAt(i, dm.matrix);
        }
        inst.instanceMatrix.needsUpdate = true;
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
            if (spawnAnimRefs.length === 0) {
              entitiesCache.get(activeViewId)?.rebuildWorldBatch?.();
            }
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

    const pickHexEdgeFromWorldPoint = (hitPoint) => {
      if (activeViewId === "plaza" || !hitPoint) return null;
      return worldToNearestHexEdge(hitPoint.x, hitPoint.z);
    };

    const setRoadHoverEdge = (hitPoint) => {
      if (activeViewId === "plaza" || !hitPoint) {
        roadHoverMesh.visible = false;
        return null;
      }
      const seg = worldToNearestHexEdge(hitPoint.x, hitPoint.z);
      if (!seg) {
        roadHoverMesh.visible = false;
        return null;
      }
      roadHoverMesh.position.set(seg.mx, 0.12, seg.mz);
      roadHoverMesh.rotation.y = -seg.ang;
      roadHoverMesh.visible = true;
      return seg;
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
        rec.snowMask?.dispose?.();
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

    // === 管理員週遭景物預設 + 學生自費個人景物（互不干擾，個人景物禁止放進主要 9×6 格子內）===
    const sceneryEditsByDistrict = new Map(); // districtId -> { moved, deleted, added }
    const personalSceneryByDistrict = new Map(); // districtId -> [{ id, kind, type, x, z, yaw, sc, cost }]
    const getPersonalPadFor = (kind, type, sc = 1) => {
      const baseR = kind === "tree" ? 1.8 : ({ windmill: 2.8, cabin: 3.0, gazebo: 2.6, boat: 2.4, lamp: 1.0, hangLantern: 1.0 }[type] ?? 1.4);
      return 4.6 + baseR * Math.max(0.4, Math.min(2.0, Number(sc || 1)));
    };
    const isInsideMainBoard = (x, z, pad = 4.2) => Math.abs(x) < HALF_W + pad && Math.abs(z) < HALF_H + pad;
    const clampOutsideMainBoard = (x, z, pad = 4.8) => {
      const safeX = Number.isFinite(Number(x)) ? Math.max(-VALLEY_W / 2 + 8, Math.min(VALLEY_W / 2 - 8, Number(x))) : HALF_W + pad;
      const safeZ = Number.isFinite(Number(z)) ? Math.max(-VALLEY_H / 2 + 8, Math.min(VALLEY_H / 2 - 8, Number(z))) : 0;
      if (!isInsideMainBoard(safeX, safeZ, pad)) return { x: safeX, z: safeZ };
      const limX = HALF_W + pad;
      const limZ = HALF_H + pad;
      const dx = limX - Math.abs(safeX);
      const dz = limZ - Math.abs(safeZ);
      if (dx < dz) return { x: safeX >= 0 ? limX : -limX, z: safeZ };
      return { x: safeX, z: safeZ >= 0 ? limZ : -limZ };
    };
    const cloneEdits = (e) => ({
      moved: e?.moved && typeof e.moved === "object" ? JSON.parse(JSON.stringify(e.moved)) : {},
      deleted: Array.isArray(e?.deleted) ? [...e.deleted] : [],
      added: Array.isArray(e?.added) ? JSON.parse(JSON.stringify(e.added)) : [],
    });
    const setDistrictSceneryEdits = (districtId, edits) => {
      if (!districtId) return;
      const cloned = cloneEdits(edits);
      sceneryEditsByDistrict.set(districtId, cloned);
      const sc = sceneryCache.get(districtId);
      if (sc) sc.applyEdits(cloned);
    };
    const setDistrictPersonalScenery = (districtId, list) => {
      if (!districtId) return;
      const clean = Array.isArray(list) ? JSON.parse(JSON.stringify(list)) : [];
      personalSceneryByDistrict.set(districtId, clean);
      const sc = sceneryCache.get(districtId);
      if (sc) sc.applyPersonalItems(clean);
    };
    const ensureEditableEdits = (districtId) => {
      if (!sceneryEditsByDistrict.has(districtId)) {
        sceneryEditsByDistrict.set(districtId, { moved: {}, deleted: [], added: [] });
      }
      return sceneryEditsByDistrict.get(districtId);
    };
    const ensurePersonalList = (districtId) => {
      if (!personalSceneryByDistrict.has(districtId)) personalSceneryByDistrict.set(districtId, []);
      return personalSceneryByDistrict.get(districtId);
    };
    const pickSceneryAtRay = (raycaster, { onlyPersonal = false } = {}) => {
      if (!activeScenery || !raycaster || activeViewId === "plaza") return "";
      const hits = raycaster.intersectObjects(activeScenery.pickables, false);
      for (const h of hits) {
        const sid = h.object?.userData?.sceneryId;
        const rec = sid ? activeScenery.items.get(sid) : null;
        if (!rec || !rec.obj.visible) continue;
        if (onlyPersonal && !rec.isPersonal) continue;
        return sid;
      }
      return "";
    };
    const getSceneryObjById = (scId) => activeScenery?.items?.get(scId)?.obj || null;
    const selectSceneryById = (scId) => {
      const obj = scId ? getSceneryObjById(scId) : null;
      if (!obj || !obj.visible) {
        selBoxHelper.visible = false;
        return false;
      }
      selBoxHelper.setFromObject(obj);
      selBoxHelper.visible = true;
      return true;
    };
    const moveScenery = (scId, x, z, { clampOutside = false } = {}) => {
      if (!activeScenery || activeViewId === "plaza") return false;
      const rec = activeScenery.items.get(scId);
      if (!rec) return false;
      let tx = Number(x), tz = Number(z);
      if (!Number.isFinite(tx) || !Number.isFinite(tz)) return false;
      if (clampOutside || rec.isPersonal) {
        const clamped = clampOutsideMainBoard(tx, tz, getPersonalPadFor(rec.kind, rec.type, rec.obj.scale.x));
        tx = clamped.x;
        tz = clamped.z;
      }
      const cx = Number(tx.toFixed(2)), cz = Number(tz.toFixed(2));
      rec.obj.position.x = cx;
      rec.obj.position.z = cz;
      const a = activeScenery.animated.find((it) => it.id === scId);
      if (a) { a.baseX = cx; a.baseZ = cz; }
      if (rec.isPersonal) {
        const entry = ensurePersonalList(activeViewId).find((it) => it.id === scId);
        if (entry) { entry.x = cx; entry.z = cz; }
      } else if (rec.isUserAdded) {
        const entry = ensureEditableEdits(activeViewId).added.find((it) => it.id === scId);
        if (entry) { entry.x = cx; entry.z = cz; }
      } else {
        const ed = ensureEditableEdits(activeViewId);
        ed.moved[scId] = { ...(ed.moved[scId] || {}), x: cx, z: cz, yaw: Number(rec.obj.rotation.y.toFixed(3)), sc: Number(rec.obj.scale.x.toFixed(3)) };
      }
      selectSceneryById(scId);
      return true;
    };
    const rotateScenery = (scId, dYaw) => {
      if (!activeScenery || activeViewId === "plaza") return false;
      const rec = activeScenery.items.get(scId);
      if (!rec) return false;
      let ny = Number(rec.obj.rotation.y || 0) + dYaw;
      while (ny > Math.PI) ny -= Math.PI * 2;
      while (ny < -Math.PI) ny += Math.PI * 2;
      ny = Number(ny.toFixed(3));
      rec.obj.rotation.y = ny;
      if (rec.isPersonal) {
        const entry = ensurePersonalList(activeViewId).find((it) => it.id === scId);
        if (entry) entry.yaw = ny;
      } else if (rec.isUserAdded) {
        const entry = ensureEditableEdits(activeViewId).added.find((it) => it.id === scId);
        if (entry) entry.yaw = ny;
      } else {
        const ed = ensureEditableEdits(activeViewId);
        ed.moved[scId] = { ...(ed.moved[scId] || {}), x: Number(rec.obj.position.x.toFixed(2)), z: Number(rec.obj.position.z.toFixed(2)), yaw: ny, sc: Number(rec.obj.scale.x.toFixed(3)) };
      }
      selectSceneryById(scId);
      return true;
    };
    const scaleScenery = (scId, dScale) => {
      if (!activeScenery || activeViewId === "plaza") return false;
      const rec = activeScenery.items.get(scId);
      if (!rec) return false;
      const maxSc = rec.isPersonal ? 2.0 : 2.6;
      const ns = Number(Math.max(0.4, Math.min(maxSc, rec.obj.scale.x + dScale)).toFixed(2));
      rec.obj.scale.setScalar(ns);
      if (rec.isPersonal) {
        const clamped = clampOutsideMainBoard(rec.obj.position.x, rec.obj.position.z, getPersonalPadFor(rec.kind, rec.type, ns));
        const cx = Number(clamped.x.toFixed(2)), cz = Number(clamped.z.toFixed(2));
        rec.obj.position.x = cx;
        rec.obj.position.z = cz;
        const entry = ensurePersonalList(activeViewId).find((it) => it.id === scId);
        if (entry) { entry.sc = ns; entry.x = cx; entry.z = cz; }
      } else if (rec.isUserAdded) {
        const entry = ensureEditableEdits(activeViewId).added.find((it) => it.id === scId);
        if (entry) entry.sc = ns;
      } else {
        const ed = ensureEditableEdits(activeViewId);
        ed.moved[scId] = { ...(ed.moved[scId] || {}), x: Number(rec.obj.position.x.toFixed(2)), z: Number(rec.obj.position.z.toFixed(2)), yaw: Number(rec.obj.rotation.y.toFixed(3)), sc: ns };
      }
      selectSceneryById(scId);
      return true;
    };
    const deleteScenery = (scId) => {
      if (!activeScenery || activeViewId === "plaza") return { ok: false };
      const rec = activeScenery.items.get(scId);
      if (!rec) return { ok: false };
      const wasPersonal = Boolean(rec.isPersonal);
      const itemCost = Math.max(0, Math.floor(Number(rec.cost || 0)));
      if (rec.isPersonal) {
        plazaKit?.unregisterSubtree?.(rec.obj);
        activeScenery.group.remove(rec.obj);
        activeScenery.items.delete(scId);
        const nextList = ensurePersonalList(activeViewId).filter((it) => it.id !== scId);
        personalSceneryByDistrict.set(activeViewId, nextList);
      } else if (rec.isUserAdded) {
        plazaKit?.unregisterSubtree?.(rec.obj);
        activeScenery.group.remove(rec.obj);
        activeScenery.items.delete(scId);
        const ed = ensureEditableEdits(activeViewId);
        ed.added = ed.added.filter((it) => it.id !== scId);
      } else {
        const ed = ensureEditableEdits(activeViewId);
        rec.obj.visible = false;
        if (!ed.deleted.includes(scId)) ed.deleted.push(scId);
        delete ed.moved[scId];
      }
      activeScenery.rebuildPickables();
      selBoxHelper.visible = false;
      return { ok: true, isPersonal: wasPersonal, cost: itemCost };
    };
    const addSceneryProp = (kind, type, x, z, { isPersonal = false, cost = 0 } = {}) => {
      if (!activeScenery || activeViewId === "plaza") return "";
      let tx = x, tz = z;
      if (isPersonal) {
        const clamped = clampOutsideMainBoard(tx, tz, 5.2);
        tx = clamped.x;
        tz = clamped.z;
      }
      const cx = Number(tx.toFixed(2)), cz = Number(tz.toFixed(2));
      if (isPersonal) {
        const pList = ensurePersonalList(activeViewId);
        const obj = activeScenery.spawnSceneryAsset(kind, type, 1950 + pList.length * 17);
        if (!obj) return "";
        const id = `psc_${Date.now()}_${Math.floor(Math.random() * 999)}`;
        const cleanCost = Math.max(0, Math.floor(Number(cost || 0)));
        activeScenery.place(obj, cx, cz, 1, 0, "", 0, { id, isUserAdded: false, isPersonal: true, type, kind, cost: cleanCost });
        pList.push({ id, type, kind, x: cx, z: cz, yaw: 0, sc: 1, cost: cleanCost });
        activeScenery.rebuildPickables();
        selectSceneryById(id);
        return id;
      }
      const ed = ensureEditableEdits(activeViewId);
      const obj = activeScenery.spawnSceneryAsset(kind, type, 950 + ed.added.length * 13);
      if (!obj) return "";
      const id = `user_sc_${Date.now()}_${Math.floor(Math.random() * 999)}`;
      activeScenery.place(obj, cx, cz, 1, 0, "", 0, { id, isUserAdded: true, type, kind });
      ed.added.push({ id, type, kind, x: cx, z: cz, yaw: 0, sc: 1 });
      activeScenery.rebuildPickables();
      selectSceneryById(id);
      return id;
    };
    const getSceneryEdits = (districtId = activeViewId) => cloneEdits(sceneryEditsByDistrict.get(districtId));
    const getPersonalScenery = (districtId = activeViewId) => JSON.parse(JSON.stringify(personalSceneryByDistrict.get(districtId) || []));
    const resetSceneryEdits = (districtId = activeViewId) => {
      setDistrictSceneryEdits(districtId, { moved: {}, deleted: [], added: [] });
      selBoxHelper.visible = false;
    };

    const getNightLightSources = () => {
      if (activeViewId === "plaza") return [];
      const out = [];
      if (activeScenery?.items) {
        for (const rec of activeScenery.items.values()) {
          if (!rec?.obj?.visible) continue;
          if (rec.type === "lamp" || rec.type === "hangLantern") {
            const p = rec.obj.position;
            out.push({ type: rec.type, x: p.x, z: p.z, sc: Math.max(0.75, Math.min(1.6, Number(rec.sc || 1))) });
          }
        }
      }
      // 運作中的 2/3 階建築於夜間也散發溫馨金黃微光
      const seenAnchors = new Set();
      for (const grp of buildingGroupMap.values()) {
        const ak = grp?.userData?.districtCellKey;
        if (!ak || seenAnchors.has(ak)) continue;
        seenAnchors.add(ak);
        if (!grp.userData?.active) continue;
        const sz = Number(grp.userData?.size || 1);
        const p = grp.position;
        if (sz >= 2) {
          out.push({ type: "wonder", x: p.x, z: p.z, sc: 1.0 });
        }
      }
      return out;
    };

    const setNightGlow = (windowGlow = 0.22) => {
      lastDistrictWindowGlow = windowGlow;
      for (let i = 0; i < districtGlowMats.length; i++) {
        districtGlowMats[i].emissiveIntensity = windowGlow;
      }
      if (activeScenery?.glowMats) {
        for (let i = 0; i < activeScenery.glowMats.length; i++) {
          activeScenery.glowMats[i].emissiveIntensity = windowGlow;
        }
      }
      if (!activeScenery?.group) return;
      activeScenery.group.traverse((o) => {
        if (o.userData?.setGlow) o.userData.setGlow(windowGlow);
      });
      entitiesGroup.traverse((o) => {
        if (o.userData?.setGlow) o.userData.setGlow(windowGlow);
      });
    };

    const syncAnisotropy = (nextAniso) => {
      const n = Math.max(1, Number(nextAniso) || safeAniso());
      const seen = new Set();
      const upd = (tex) => {
        if (tex && tex.isTexture && !seen.has(tex)) {
          seen.add(tex);
          tex.anisotropy = n;
          tex.needsUpdate = true;
        }
      };
      for (const rec of valleyCache.values()) upd(rec.tex);
      for (const rec of entitiesCache.values()) upd(rec.overlayTex);
      upd(overlayTex);
      if (sharedRoadTex) upd(sharedRoadTex);
      if (sharedCurblessRoadTex) upd(sharedCurblessRoadTex);
    };

    return {
      districtStage,
      setActiveView,
      refreshSnapshot,
      syncAnisotropy,
      getActiveView: () => activeViewId,
      getLastSnapshot: () => lastSnapshot,
      getBuildingGroupByKey: (key) => buildingGroupMap.get(key) || null,
      getNightLightSources,
      setNightGlow,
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
      pickHexEdgeFromWorldPoint,
      setRoadHoverEdge,
      tileToWorld,
      footprintCenterWorld,
      getAnchorKeyByTile,
      worldToTile,
      setDistrictSceneryEdits,
      setDistrictPersonalScenery,
      getPersonalScenery,
      isInsideMainBoard,
      clampOutsideMainBoard,
      pickSceneryAtRay,
      getSceneryObjById,
      selectSceneryById,
      moveScenery,
      rotateScenery,
      scaleScenery,
      deleteScenery,
      addSceneryProp,
      getSceneryEdits,
      resetSceneryEdits,
      update,
      dispose,
    };
  }

  global.createDistrictWorld3D = createDistrictWorld3D;
})(window);
