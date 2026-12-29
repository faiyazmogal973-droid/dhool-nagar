'use strict';
(function (global) {
  const T = THREE;

  // Dhool Nagar v13.9 Next-Gen Mobile Graphics Pack:
  //  1) Real PBR Displacement Map surfaces (subdivided cobblestone pads, jagged cliff boulders,
  //     beach dune ridges & live animated displacement relief plinths using displacementMap + normalMap + roughnessMap)
  //  2) Reynolds Boids Flocking Simulation (48 wing-flapping InstancedMesh pigeons/seagulls across
  //     3 draw calls + 18 InstancedMesh koi fish schooling inside the Park Pond)
  //  3) True GPU THREE.Points Particle System (custom GLSL soft-glow shader: ambient dust/fireflies,
  //     fountain mist plume, warm incense/ember wisps & zero-GC burst ring buffer)
  // Zero PointLights, zero MeshPhysicalMaterial, zero GC allocations in update(), WebGL1 & WebGL2 safe.

  function hash2(x, y) {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  function valueNoise(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x - ix, fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy);
    const b = hash2(ix + 1, iy);
    const c = hash2(ix, iy + 1);
    const d = hash2(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }

  function fbm(x, y, octaves) {
    let v = 0, amp = 0.5, freq = 1;
    for (let i = 0; i < octaves; i++) {
      v += amp * valueNoise(x * freq, y * freq);
      freq *= 2.0;
      amp *= 0.5;
    }
    return v;
  }

  function buildNormalFromHeight(heightData, size, strength) {
    const c = document.createElement('canvas');
    c.width = size; c.height = size;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(size, size);
    const d = img.data;
    for (let y = 0; y < size; y++) {
      const ym = (y - 1 + size) % size;
      const yp = (y + 1) % size;
      for (let x = 0; x < size; x++) {
        const xm = (x - 1 + size) % size;
        const xp = (x + 1) % size;
        const dx = (heightData[y * size + xp] - heightData[y * size + xm]) * strength;
        const dy = (heightData[yp * size + x] - heightData[ym * size + x]) * strength;
        const len = Math.hypot(dx, dy, 1.0);
        const i = (y * size + x) * 4;
        d[i]     = Math.floor((-dx / len * 0.5 + 0.5) * 255);
        d[i + 1] = Math.floor((-dy / len * 0.5 + 0.5) * 255);
        d[i + 2] = Math.floor(( 1.0 / len * 0.5 + 0.5) * 255);
        d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new T.CanvasTexture(c);
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    return tex;
  }

  // Generate paired PBR Albedo + Height/Displacement + Normal + Roughness CanvasTextures
  function makePBRDisplacementSet(kind, size) {
    size = size || 128;
    const hArr = new Float32Array(size * size);
    const cAlb = document.createElement('canvas');
    const cHgt = document.createElement('canvas');
    const cRgh = document.createElement('canvas');
    cAlb.width = cHgt.width = cRgh.width = size;
    cAlb.height = cHgt.height = cRgh.height = size;
    const ctxA = cAlb.getContext('2d');
    const ctxH = cHgt.getContext('2d');
    const ctxR = cRgh.getContext('2d');
    const imgA = ctxA.createImageData(size, size);
    const imgH = ctxH.createImageData(size, size);
    const imgR = ctxR.createImageData(size, size);

    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        let h = 0.5, r = 128, g = 128, b = 128, rgh = 200;

        if (kind === 'cobble') {
          // Seamless beveled stone cobbles with sunken mortar joints
          const rows = 6, cols = 6;
          const ry = v * rows;
          const row = Math.floor(ry);
          const ox = (row % 2) * 0.5;
          const rx = (u * cols + ox) % cols;
          const fx = rx - Math.floor(rx) - 0.5;
          const fy = ry - row - 0.5;
          const edge = Math.max(Math.abs(fx), Math.abs(fy));
          const mortar = Math.min(1, Math.max(0, (0.48 - edge) / 0.14));
          const round = Math.max(0, 1 - (fx * fx + fy * fy) * 2.1);
          const stoneId = hash2(Math.floor(rx), row);
          const micro = fbm(u * 14, v * 14, 3);
          h = mortar * (0.52 + 0.34 * round + 0.14 * micro);
          const shade = 0.72 + stoneId * 0.28;
          const warm = stoneId > 0.55 ? 1.07 : 0.96;
          if (mortar < 0.25) {
            r = 72 + micro * 24; g = 68 + micro * 22; b = 62 + micro * 20;
            rgh = 242;
          } else {
            r = (146 * shade * warm + micro * 28) * (0.68 + 0.32 * h);
            g = (138 * shade + micro * 26) * (0.68 + 0.32 * h);
            b = (126 * shade + micro * 24) * (0.68 + 0.32 * h);
            rgh = Math.floor(135 + (1 - h) * 85 + micro * 22);
          }
        } else if (kind === 'rock') {
          // Jagged volcanic basalt + warm sandstone strata & subtle moss
          const n1 = fbm(u * 6, v * 6, 4);
          const ridge = 1.0 - Math.abs(n1 * 2.0 - 1.0);
          const strata = 0.5 + 0.5 * Math.sin(v * Math.PI * 10 + n1 * 5.0);
          h = Math.min(1, Math.max(0, n1 * 0.55 + ridge * 0.32 + strata * 0.13));
          const moss = Math.max(0, n1 - 0.58) * 1.9;
          r = 86 + h * 72 - moss * 34;
          g = 80 + h * 64 + moss * 30;
          b = 72 + h * 54 - moss * 26;
          rgh = Math.floor(170 + (1 - h) * 65);
        } else if (kind === 'sand') {
          // Wind-sculpted wavy beach dune ripples
          const warp = fbm(u * 4, v * 4, 3) * 1.8;
          const wave = 0.5 + 0.5 * Math.sin((u * 4.0 + v * 2.0) * Math.PI * 2 + warp);
          const micro = valueNoise(u * 32, v * 32);
          h = Math.min(1, Math.max(0, wave * 0.78 + micro * 0.22));
          r = 212 + h * 28;
          g = 186 + h * 26;
          b = 132 + h * 24;
          rgh = Math.floor(195 + micro * 40);
        } else {
          // Carved bronze-marble relief wave plinth
          const dx = u - 0.5, dy = v - 0.5;
          const dist = Math.hypot(dx, dy) * 2.0;
          const ripple = 0.5 + 0.5 * Math.cos(dist * Math.PI * 7.0);
          const n = fbm(u * 8, v * 8, 3);
          h = Math.min(1, Math.max(0, ripple * 0.65 + n * 0.35));
          const crest = Math.max(0, h - 0.62) * 2.6;
          r = 56 + h * 88 + crest * 78;
          g = 94 + h * 92 + crest * 54;
          b = 112 + h * 96 + crest * 22;
          rgh = Math.floor(85 + (1 - h) * 115);
        }

        const idx = y * size + x;
        hArr[idx] = h;
        const p = idx * 4;
        imgA.data[p]     = Math.max(0, Math.min(255, Math.floor(r)));
        imgA.data[p + 1] = Math.max(0, Math.min(255, Math.floor(g)));
        imgA.data[p + 2] = Math.max(0, Math.min(255, Math.floor(b)));
        imgA.data[p + 3] = 255;

        const hv = Math.floor(Math.max(0, Math.min(1, h)) * 255);
        imgH.data[p] = imgH.data[p + 1] = imgH.data[p + 2] = hv;
        imgH.data[p + 3] = 255;

        const rv = Math.max(20, Math.min(255, rgh));
        imgR.data[p] = imgR.data[p + 1] = imgR.data[p + 2] = rv;
        imgR.data[p + 3] = 255;
      }
    }
    ctxA.putImageData(imgA, 0, 0);
    ctxH.putImageData(imgH, 0, 0);
    ctxR.putImageData(imgR, 0, 0);

    const map = new T.CanvasTexture(cAlb);
    const displacementMap = new T.CanvasTexture(cHgt);
    const roughnessMap = new T.CanvasTexture(cRgh);
    const normalMap = buildNormalFromHeight(hArr, size, kind === 'cobble' ? 5.2 : 3.8);
    if (T.sRGBEncoding !== undefined) map.encoding = T.sRGBEncoding;
    [map, displacementMap, roughnessMap, normalMap].forEach((tx) => {
      tx.wrapS = tx.wrapT = T.RepeatWrapping;
      tx.needsUpdate = true;
    });
    return { map, displacementMap, normalMap, roughnessMap };
  }

  function buildDisplacementLandmarks(root, surfaceInfo, ramps, envOpts) {
    const beachZ = (envOpts && envOpts.BEACH_Z) ? envOpts.BEACH_Z : 165;
    const cobble = makePBRDisplacementSet('cobble', 128);
    const rock = makePBRDisplacementSet('rock', 128);
    const sand = makePBRDisplacementSet('sand', 128);
    const wave = makePBRDisplacementSet('wave', 128);

    const getY = (x, z) => (surfaceInfo ? surfaceInfo(x, z, ramps).y : 0);

    // 1. Subdivided Cobblestone Displacement Pads (Grove St & Central Chowk)
    const cobMat = new T.MeshStandardMaterial({
      map: cobble.map,
      normalMap: cobble.normalMap,
      normalScale: new T.Vector2(1.1, 1.1),
      roughnessMap: cobble.roughnessMap,
      roughness: 0.84,
      metalness: 0.08,
      displacementMap: cobble.displacementMap,
      displacementScale: 0.14,
      displacementBias: -0.05
    });
    cobble.map.repeat.set(2, 2);
    cobble.normalMap.repeat.set(2, 2);
    cobble.roughnessMap.repeat.set(2, 2);
    cobble.displacementMap.repeat.set(2, 2);

    const padGeo = new T.PlaneGeometry(7.2, 4.4, 24, 16);
    padGeo.rotateX(-Math.PI / 2);
    const padSpots = [
      { x: 146.0, z: 68.5, ry: 0.0, sx: 1.15, sz: 0.9 },   // Grove St cul-de-sac entrance apron
      { x: 138.8, z: 78.2, ry: 0.55, sx: 0.9, sz: 0.85 },  // Grove St side garden pad
      { x: -11.5, z: 16.5, ry: 0.0, sx: 1.25, sz: 1.1 },   // Central Chowk West relief apron
      { x: 11.5,  z: 16.5, ry: 0.0, sx: 1.25, sz: 1.1 }    // Central Chowk East relief apron
    ];
    for (let i = 0; i < padSpots.length; i++) {
      const s = padSpots[i];
      const m = new T.Mesh(padGeo, cobMat);
      m.position.set(s.x, getY(s.x, s.z) + 0.055, s.z);
      m.rotation.y = s.ry;
      m.scale.set(s.sx, 1, s.sz);
      m.receiveShadow = true;
      root.add(m);
    }

    // 2. Jagged Displaced PBR Cliff Boulders (InstancedMesh! 1 draw call!)
    const rockMat = new T.MeshStandardMaterial({
      map: rock.map,
      normalMap: rock.normalMap,
      normalScale: new T.Vector2(1.25, 1.25),
      roughnessMap: rock.roughnessMap,
      roughness: 0.92,
      metalness: 0.05,
      displacementMap: rock.displacementMap,
      displacementScale: 0.34,
      displacementBias: -0.14
    });
    const boulderGeo = new T.IcosahedronGeometry(1.0, 3);
    const boulderSpots = [
      // Park Pond shoreline boulders
      [-55.5, 42.0, 1.9, 1.2, 1.6], [-57.0, 48.0, 2.2, 1.5, 1.8], [-53.0, 54.0, 1.4, 0.95, 1.3],
      [-37.5, 39.5, 1.5, 1.0, 1.4], [-35.5, 49.0, 1.8, 1.1, 1.6], [-41.0, 56.5, 2.1, 1.3, 1.8],
      // Grove St park edge accents (clear of driving path)
      [133.2, 82.8, 1.25, 0.85, 1.1], [156.5, 84.0, 1.35, 0.95, 1.2], [157.8, 66.5, 1.15, 0.78, 1.05],
      // Central Chowk outer planter outcrops
      [-14.2, 8.2, 1.05, 0.72, 0.95], [14.2, 8.2, 1.05, 0.72, 0.95],
      // Marine Beach coastal rocks
      [-38.0, beachZ + 12, 2.4, 1.4, 2.0], [-28.0, beachZ + 15, 1.8, 1.1, 1.6],
      [34.0,  beachZ + 13, 2.6, 1.6, 2.1], [44.0,  beachZ + 16, 1.9, 1.2, 1.7],
      [58.0,  beachZ + 14, 2.2, 1.35, 1.9], [-56.0, beachZ + 15, 2.5, 1.5, 2.1]
    ];
    const boulderIM = new T.InstancedMesh(boulderGeo, rockMat, boulderSpots.length);
    const dummy = new T.Object3D();
    for (let i = 0; i < boulderSpots.length; i++) {
      const b = boulderSpots[i];
      const by = getY(b[0], b[1]);
      dummy.position.set(b[0], by + b[3] * 0.42, b[1]);
      dummy.rotation.set(i * 0.61, i * 1.17, i * 0.37);
      dummy.scale.set(b[2], b[3], b[4]);
      dummy.updateMatrix();
      boulderIM.setMatrixAt(i, dummy.matrix);
    }
    boulderIM.instanceMatrix.needsUpdate = true;
    boulderIM.receiveShadow = true;
    boulderIM.castShadow = false; // Mobile-smooth! Ground blobs/AO already anchor them
    root.add(boulderIM);

    // 3. Displaced Sand Dune Ridges along Marine Beach
    const sandMat = new T.MeshStandardMaterial({
      map: sand.map,
      normalMap: sand.normalMap,
      roughnessMap: sand.roughnessMap,
      roughness: 0.94,
      metalness: 0.0,
      displacementMap: sand.displacementMap,
      displacementScale: 0.45,
      displacementBias: -0.18
    });
    sand.map.repeat.set(4, 2);
    sand.normalMap.repeat.set(4, 2);
    sand.roughnessMap.repeat.set(4, 2);
    sand.displacementMap.repeat.set(4, 2);
    const duneGeo = new T.PlaneGeometry(36, 12, 32, 10);
    duneGeo.rotateX(-Math.PI / 2);
    for (const dx of [-42, 42]) {
      const dm = new T.Mesh(duneGeo, sandMat);
      dm.position.set(dx, getY(dx, beachZ + 6) + 0.06, beachZ + 6);
      dm.receiveShadow = true;
      root.add(dm);
    }

    // 4. Live Animated PBR Displacement Relief Plinths (Grove St + Central Chowk)
    // Smoothly scrolling displacementMap shows real-time 3D wave vertex height displacement!
    const waveMat = new T.MeshStandardMaterial({
      map: wave.map,
      normalMap: wave.normalMap,
      normalScale: new T.Vector2(1.0, 1.0),
      roughnessMap: wave.roughnessMap,
      roughness: 0.28,
      metalness: 0.58,
      displacementMap: wave.displacementMap,
      displacementScale: 0.22,
      displacementBias: -0.06
    });
    const baseMat = new T.MeshStandardMaterial({ color: 0x262c36, roughness: 0.42, metalness: 0.65 });
    const plinthGeo = new T.BoxGeometry(3.2, 0.52, 2.2);
    const slabGeo = new T.PlaneGeometry(2.75, 1.75, 22, 14);
    slabGeo.rotateX(-Math.PI / 2);
    const plinthSpots = [
      { x: 138.6, z: 72.2, ry: 0.42 },  // Right beside Grove St spawn view!
      { x: 10.6,  z: 10.4, ry: -0.55 }  // Right beside Central Chowk Fountain!
    ];
    for (let i = 0; i < plinthSpots.length; i++) {
      const ps = plinthSpots[i];
      const py = getY(ps.x, ps.z);
      const grp = new T.Group();
      grp.position.set(ps.x, py, ps.z);
      grp.rotation.y = ps.ry;
      const box = new T.Mesh(plinthGeo, baseMat);
      box.position.y = 0.26;
      box.receiveShadow = true;
      grp.add(box);
      const slab = new T.Mesh(slabGeo, waveMat);
      slab.position.y = 0.56;
      slab.receiveShadow = true;
      grp.add(slab);
      root.add(grp);
    }

    return { waveTex: wave };
  }

  // --- 2. Reynolds Boids Flocking System (48 Flapping Birds + 18 Pond Koi Fish) ---
  function buildBoidsSystem(root) {
    // Bird geometries: body + left wing + right wing = 3 InstancedMesh draw calls for 48 living birds!
    const BIRD_COUNT = 48;
    const bodyGeo = new T.ConeGeometry(0.11, 0.56, 5);
    bodyGeo.rotateX(Math.PI / 2);
    const bodyMat = new T.MeshStandardMaterial({ color: 0xeef2f6, roughness: 0.72, metalness: 0.05 });

    const wingGeoL = new T.BoxGeometry(0.56, 0.032, 0.22);
    wingGeoL.translate(-0.28, 0, -0.02);
    const wingGeoR = new T.BoxGeometry(0.56, 0.032, 0.22);
    wingGeoR.translate(0.28, 0, -0.02);
    const wingMat = new T.MeshStandardMaterial({ color: 0xd9e1ea, roughness: 0.68, metalness: 0.05 });

    const birdBodyIM = new T.InstancedMesh(bodyGeo, bodyMat, BIRD_COUNT);
    const birdWingLIM = new T.InstancedMesh(wingGeoL, wingMat, BIRD_COUNT);
    const birdWingRIM = new T.InstancedMesh(wingGeoR, wingMat, BIRD_COUNT);
    birdBodyIM.frustumCulled = false;
    birdWingLIM.frustumCulled = false;
    birdWingRIM.frustumCulled = false;

    const palette = [new T.Color(0xf8fafc), new T.Color(0xdbeafe), new T.Color(0xcbd5e1), new T.Color(0x94a3b8), new T.Color(0xe5e7eb)];
    for (let i = 0; i < BIRD_COUNT; i++) {
      const c = palette[i % palette.length];
      if (birdBodyIM.setColorAt) birdBodyIM.setColorAt(i, c);
      if (birdWingLIM.setColorAt) birdWingLIM.setColorAt(i, c);
      if (birdWingRIM.setColorAt) birdWingRIM.setColorAt(i, c);
    }
    if (birdBodyIM.instanceColor) birdBodyIM.instanceColor.needsUpdate = true;
    if (birdWingLIM.instanceColor) birdWingLIM.instanceColor.needsUpdate = true;
    if (birdWingRIM.instanceColor) birdWingRIM.instanceColor.needsUpdate = true;

    root.add(birdBodyIM, birdWingLIM, birdWingRIM);

    // Preallocated typed arrays for zero-GC Reynolds Boids simulation
    const bx = new Float32Array(BIRD_COUNT), by = new Float32Array(BIRD_COUNT), bz = new Float32Array(BIRD_COUNT);
    const bvx = new Float32Array(BIRD_COUNT), bvy = new Float32Array(BIRD_COUNT), bvz = new Float32Array(BIRD_COUNT);
    const bPhase = new Float32Array(BIRD_COUNT);
    const bScale = new Float32Array(BIRD_COUNT);

    for (let i = 0; i < BIRD_COUNT; i++) {
      const ang = (i / BIRD_COUNT) * Math.PI * 2;
      const rad = 6 + (i % 7) * 3.2;
      bx[i] = 146 + Math.cos(ang) * rad;
      by[i] = 11.5 + (i % 5) * 2.1;
      bz[i] = 74 + Math.sin(ang) * rad;
      bvx[i] = -Math.sin(ang) * 7.0;
      bvy[i] = 0;
      bvz[i] = Math.cos(ang) * 7.0;
      bPhase[i] = Math.random() * Math.PI * 2;
      bScale[i] = 0.85 + Math.random() * 0.45;
    }

    // Pond Koi Fish Boids (18 fish in 1 InstancedMesh draw call!)
    const KOI_COUNT = 18;
    const koiGeo = new T.ConeGeometry(0.11, 0.52, 5);
    koiGeo.rotateX(Math.PI / 2);
    const koiMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.15 });
    const koiIM = new T.InstancedMesh(koiGeo, koiMat, KOI_COUNT);
    const koiColors = [new T.Color(0xff6b1a), new T.Color(0xf8fafc), new T.Color(0xfbbf24), new T.Color(0xef4444), new T.Color(0xfb923c)];
    for (let i = 0; i < KOI_COUNT; i++) {
      if (koiIM.setColorAt) koiIM.setColorAt(i, koiColors[i % koiColors.length]);
    }
    if (koiIM.instanceColor) koiIM.instanceColor.needsUpdate = true;
    root.add(koiIM);

    const kx = new Float32Array(KOI_COUNT), kz = new Float32Array(KOI_COUNT);
    const kvx = new Float32Array(KOI_COUNT), kvz = new Float32Array(KOI_COUNT);
    const kPhase = new Float32Array(KOI_COUNT);
    const pondCX = -46, pondCZ = 46, pondR = 7.4;
    for (let i = 0; i < KOI_COUNT; i++) {
      const a = (i / KOI_COUNT) * Math.PI * 2;
      const r = 1.6 + (i % 5) * 1.1;
      kx[i] = pondCX + Math.cos(a) * r;
      kz[i] = pondCZ + Math.sin(a) * r;
      kvx[i] = -Math.sin(a) * 1.4;
      kvz[i] = Math.cos(a) * 1.4;
      kPhase[i] = Math.random() * Math.PI * 2;
    }

    // Reusable transform helpers (zero GC!)
    const _dummy = new T.Object3D();
    const _wingL = new T.Object3D();
    const _wingR = new T.Object3D();
    const _m4 = new T.Matrix4();
    const _qBody = new T.Quaternion();
    const _qWing = new T.Quaternion();
    const _euler = new T.Euler(0, 0, 0, 'YXZ');
    const _pos = new T.Vector3();
    const _scl = new T.Vector3();
    let anchorX = 146, anchorZ = 74;

    function updateBoids(dt, now, playerX, playerY, playerZ, camX, camZ, playerSpeed) {
      // Gently drift flock home center toward player's neighborhood so flock stays alive everywhere!
      anchorX += (playerX - anchorX) * Math.min(1, dt * 0.22);
      anchorZ += (playerZ - anchorZ) * Math.min(1, dt * 0.22);

      // Snap flock instantly if player teleports far away
      if (Math.hypot(playerX - anchorX, playerZ - anchorZ) > 95) {
        const dx = playerX - anchorX, dz = playerZ - anchorZ;
        anchorX = playerX; anchorZ = playerZ;
        for (let i = 0; i < BIRD_COUNT; i++) { bx[i] += dx; bz[i] += dz; }
      }

      const sepDistSq = 3.6 * 3.6;
      const nbrDistSq = 10.5 * 10.5;
      const scatterR = playerSpeed > 6 ? 16 : 9;
      const maxSpd = 10.5, minSpd = 4.6;

      for (let i = 0; i < BIRD_COUNT; i++) {
        let px = bx[i], py = by[i], pz = bz[i];
        let vx = bvx[i], vy = bvy[i], vz = bvz[i];
        let sx = 0, sy = 0, sz = 0;
        let ax = 0, ay = 0, az = 0;
        let cx = 0, cy = 0, cz = 0;
        let nCount = 0;

        for (let j = 0; j < BIRD_COUNT; j++) {
          if (i === j) continue;
          const dx = px - bx[j], dy = py - by[j], dz = pz - bz[j];
          const dSq = dx * dx + dy * dy + dz * dz;
          if (dSq > 0.0001 && dSq < nbrDistSq) {
            ax += bvx[j]; ay += bvy[j]; az += bvz[j];
            cx += bx[j];  cy += by[j];  cz += bz[j];
            nCount++;
            if (dSq < sepDistSq) {
              const inv = 1.0 / (dSq + 0.15);
              sx += dx * inv; sy += dy * inv; sz += dz * inv;
            }
          }
        }

        if (nCount > 0) {
          const invN = 1.0 / nCount;
          // Alignment
          vx += (ax * invN - vx) * 1.15 * dt;
          vy += (ay * invN - vy) * 1.15 * dt;
          vz += (az * invN - vz) * 1.15 * dt;
          // Cohesion
          vx += (cx * invN - px) * 0.42 * dt;
          vy += (cy * invN - py) * 0.42 * dt;
          vz += (cz * invN - pz) * 0.42 * dt;
        }
        // Separation
        vx += sx * 8.2 * dt;
        vy += sy * 5.0 * dt;
        vz += sz * 8.2 * dt;

        // Soft circling orbit around anchor neighborhood (altitude 10..23m)
        const odx = anchorX - px, odz = anchorZ - pz;
        const od = Math.hypot(odx, odz);
        if (od > 28) {
          vx += (odx / od) * 6.5 * dt;
          vz += (odz / od) * 6.5 * dt;
        } else if (od > 0.5) {
          // Gentle clockwise swirl
          vx += (-odz / od) * 2.2 * dt;
          vz += ( odx / od) * 2.2 * dt;
        }
        const targetY = 13.5 + Math.sin(now * 0.35 + i * 0.15) * 4.5;
        vy += (targetY - py) * 0.65 * dt;

        // Predator scatter if player or fast car approaches low birds!
        const pdx = px - playerX, pdy = py - (playerY + 1.5), pdz = pz - playerZ;
        const pd = Math.hypot(pdx, pdy, pdz);
        if (pd < scatterR && pd > 0.1) {
          const push = (1 - pd / scatterR) * 16.0 * dt;
          vx += (pdx / pd) * push;
          vy += Math.abs(push) * 0.55;
          vz += (pdz / pd) * push;
        }

        // Clamp speed
        const spd = Math.hypot(vx, vy, vz) || 1;
        const tgtSpd = spd > maxSpd ? maxSpd : spd < minSpd ? minSpd : spd;
        const sMul = tgtSpd / spd;
        vx *= sMul; vy *= sMul; vz *= sMul;

        px += vx * dt;
        py = Math.max(8.5, Math.min(28.0, py + vy * dt));
        pz += vz * dt;
        bx[i] = px; by[i] = py; bz[i] = pz;
        bvx[i] = vx; bvy[i] = vy; bvz[i] = vz;

        // Compute orientation (yaw toward velocity, pitch from vy, gentle bank roll)
        const hSpd = Math.hypot(vx, vz) || 0.001;
        const yaw = Math.atan2(vx, vz);
        const pitch = -Math.atan2(vy, hSpd) * 0.65;
        const bank = Math.sin(now * 1.4 + bPhase[i]) * 0.18 + Math.max(-0.55, Math.min(0.55, (vx * sz - vz * sx) * 0.18));

        _pos.set(px, py, pz);
        _euler.set(pitch, yaw, bank, 'YXZ');
        _qBody.setFromEuler(_euler);
        const sc = bScale[i];
        _scl.set(sc, sc, sc);
        _m4.compose(_pos, _qBody, _scl);
        birdBodyIM.setMatrixAt(i, _m4);

        // Animated 3D wing flap!
        const flap = Math.sin(now * (7.5 + (i % 4) * 0.85) + bPhase[i]) * 0.58 + (vy > 0.4 ? 0.18 : 0.0);
        _euler.set(0, 0, -flap, 'XYZ');
        _qWing.setFromEuler(_euler);
        _wingL.position.copy(_pos);
        _wingL.quaternion.copy(_qBody).multiply(_qWing);
        _wingL.scale.set(sc, sc, sc);
        _wingL.updateMatrix();
        birdWingLIM.setMatrixAt(i, _wingL.matrix);

        _euler.set(0, 0, flap, 'XYZ');
        _qWing.setFromEuler(_euler);
        _wingR.position.copy(_pos);
        _wingR.quaternion.copy(_qBody).multiply(_qWing);
        _wingR.scale.set(sc, sc, sc);
        _wingR.updateMatrix();
        birdWingRIM.setMatrixAt(i, _wingR.matrix);
      }
      birdBodyIM.instanceMatrix.needsUpdate = true;
      birdWingLIM.instanceMatrix.needsUpdate = true;
      birdWingRIM.instanceMatrix.needsUpdate = true;

      // Update Pond Koi Fish Boids ONLY when camera is reasonably close
      if (Math.hypot(camX - pondCX, camZ - pondCZ) < 95) {
        koiIM.visible = true;
        for (let i = 0; i < KOI_COUNT; i++) {
          let px = kx[i], pz = kz[i], vx = kvx[i], vz = kvz[i];
          let sx = 0, sz = 0, ax = 0, az = 0, cx = 0, cz = 0, nc = 0;
          for (let j = 0; j < KOI_COUNT; j++) {
            if (i === j) continue;
            const dx = px - kx[j], dz = pz - kz[j];
            const dSq = dx * dx + dz * dz;
            if (dSq > 0.0001 && dSq < 12.25) {
              ax += kvx[j]; az += kvz[j];
              cx += kx[j];  cz += kz[j];
              nc++;
              if (dSq < 2.25) {
                const inv = 1.0 / (dSq + 0.12);
                sx += dx * inv; sz += dz * inv;
              }
            }
          }
          if (nc > 0) {
            const invN = 1 / nc;
            vx += (ax * invN - vx) * 1.4 * dt + (cx * invN - px) * 0.55 * dt;
            vz += (az * invN - vz) * 1.4 * dt + (cz * invN - pz) * 0.55 * dt;
          }
          vx += sx * 2.2 * dt;
          vz += sz * 2.2 * dt;
          // Keep inside pond circle with swirl
          const odx = pondCX - px, odz = pondCZ - pz;
          const od = Math.hypot(odx, odz);
          if (od > pondR - 1.2) {
            vx += (odx / od) * 3.8 * dt;
            vz += (odz / od) * 3.8 * dt;
          } else if (od > 0.2) {
            vx += (-odz / od) * 0.65 * dt;
            vz += ( odx / od) * 0.65 * dt;
          }
          const spd = Math.hypot(vx, vz) || 0.001;
          const tgt = Math.max(0.85, Math.min(2.3, spd));
          vx = (vx / spd) * tgt; vz = (vz / spd) * tgt;
          px += vx * dt; pz += vz * dt;
          kx[i] = px; kz[i] = pz; kvx[i] = vx; kvz[i] = vz;

          _dummy.position.set(px, 0.28 + Math.sin(now * 2.4 + kPhase[i]) * 0.03, pz);
          _dummy.rotation.set(0, Math.atan2(vx, vz) + Math.sin(now * 9.0 + kPhase[i]) * 0.14, 0);
          _dummy.scale.set(0.95, 0.8, 1.0);
          _dummy.updateMatrix();
          koiIM.setMatrixAt(i, _dummy.matrix);
        }
        koiIM.instanceMatrix.needsUpdate = true;
      } else {
        koiIM.visible = false;
      }
    }

    return { updateBoids };
  }

  // --- 3. True GPU THREE.Points Particle System (Custom GLSL Soft-Glow Shaders) ---
  function buildGPUParticles(root) {
    // Shared soft radial glow GLSL fragment shader (WebGL1 & WebGL2 safe)
    const softFrag = `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec2 c = gl_PointCoord - vec2(0.5);
        float d = dot(c, c) * 4.0;
        if (d > 1.0) discard;
        float glow = exp(-d * 3.4) * (1.0 - d);
        gl_FragColor = vec4(vColor, glow * vAlpha);
      }
    `;

    // A) Ambient Sunlit Dust Motes / Night Fireflies (140 GPU particles orbiting camera!)
    const MOTE_COUNT = 140;
    const mPos = new Float32Array(MOTE_COUNT * 3);
    const mSeed = new Float32Array(MOTE_COUNT * 3);
    const mSize = new Float32Array(MOTE_COUNT);
    for (let i = 0; i < MOTE_COUNT; i++) {
      mPos[i * 3]     = (Math.random() - 0.5) * 38;
      mPos[i * 3 + 1] = 0.6 + Math.random() * 8.5;
      mPos[i * 3 + 2] = (Math.random() - 0.5) * 38;
      mSeed[i * 3]     = Math.random() * Math.PI * 2;
      mSeed[i * 3 + 1] = 0.4 + Math.random() * 1.1;
      mSeed[i * 3 + 2] = Math.random();
      mSize[i] = 5.0 + Math.random() * 7.5;
    }
    const mGeo = new T.BufferGeometry();
    mGeo.setAttribute('position', new T.BufferAttribute(mPos, 3));
    mGeo.setAttribute('aSeed', new T.BufferAttribute(mSeed, 3));
    mGeo.setAttribute('aSize', new T.BufferAttribute(mSize, 1));
    const mUniforms = {
      uTime: { value: 0 },
      uNight: { value: 0 },
      uRain: { value: 0 },
      uScale: { value: 1.0 }
    };
    const mMat = new T.ShaderMaterial({
      uniforms: mUniforms,
      vertexShader: `
        attribute vec3 aSeed;
        attribute float aSize;
        uniform float uTime;
        uniform float uNight;
        uniform float uRain;
        uniform float uScale;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          p.x += sin(uTime * 0.45 * aSeed.y + aSeed.x) * 1.45;
          p.y += cos(uTime * 0.55 * aSeed.y + aSeed.z * 6.28) * 0.85;
          p.z += cos(uTime * 0.40 * aSeed.y + aSeed.x * 1.3) * 1.45;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float pulse = 0.55 + 0.45 * sin(uTime * (1.8 + aSeed.y * 2.0) + aSeed.x * 3.0);
          float dist = max(1.0, -mv.z);
          gl_PointSize = clamp(aSize * uScale * (14.0 / dist) * (0.75 + 0.55 * uNight), 2.0, 22.0);
          vec3 dayCol = vec3(1.0, 0.92, 0.68);
          vec3 nightCol = mix(vec3(0.76, 1.0, 0.34), vec3(1.0, 0.82, 0.32), aSeed.z);
          vColor = mix(dayCol, nightCol, uNight);
          vAlpha = mix(0.46, 0.88 * pulse, uNight) * (1.0 - uRain * 0.65);
        }
      `,
      fragmentShader: softFrag,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending
    });
    const motePoints = new T.Points(mGeo, mMat);
    motePoints.frustumCulled = false;
    root.add(motePoints);

    // B) Central Chowk Fountain GPU Spray Mist Plume (110 parabolic droplets!)
    const FOUNT_COUNT = 110;
    const fSeed = new Float32Array(FOUNT_COUNT * 4);
    const fPos = new Float32Array(FOUNT_COUNT * 3);
    for (let i = 0; i < FOUNT_COUNT; i++) {
      fSeed[i * 4]     = (i / FOUNT_COUNT) * Math.PI * 2 + Math.random() * 0.25; // azimuth
      fSeed[i * 4 + 1] = Math.random();                                          // life phase
      fSeed[i * 4 + 2] = 0.8 + Math.random() * 1.4;                              // radial speed
      fSeed[i * 4 + 3] = 2.8 + Math.random() * 2.4;                              // up speed
    }
    const fGeo = new T.BufferGeometry();
    fGeo.setAttribute('position', new T.BufferAttribute(fPos, 3));
    fGeo.setAttribute('aSeed', new T.BufferAttribute(fSeed, 4));
    const fUniforms = { uTime: { value: 0 }, uScale: { value: 1.0 } };
    const fMat = new T.ShaderMaterial({
      uniforms: fUniforms,
      vertexShader: `
        attribute vec4 aSeed;
        uniform float uTime;
        uniform float uScale;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float life = fract(uTime * 0.72 + aSeed.y);
          float r = aSeed.z * life;
          vec3 p = vec3(
            cos(aSeed.x) * r,
            0.95 + aSeed.w * life - 4.9 * life * life,
            6.5 + sin(aSeed.x) * r
          );
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp((5.5 + 8.0 * life) * uScale * (12.0 / max(1.0, -mv.z)), 2.0, 26.0);
          vColor = mix(vec3(0.86, 0.96, 1.0), vec3(0.62, 0.88, 1.0), life);
          vAlpha = sin(life * 3.14159) * 0.72;
        }
      `,
      fragmentShader: softFrag,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending
    });
    const fountainPoints = new T.Points(fGeo, fMat);
    fountainPoints.frustumCulled = false;
    root.add(fountainPoints);

    // C) Zero-GC Dynamic Burst Particle Ring Buffer (64 slots — sparks, dust, hero landings!)
    const BURST_MAX = 64;
    const bPos = new Float32Array(BURST_MAX * 3);
    const bCol = new Float32Array(BURST_MAX * 3);
    const bLife = new Float32Array(BURST_MAX);
    const bMaxLife = new Float32Array(BURST_MAX);
    const bVel = new Float32Array(BURST_MAX * 3);
    const bSize = new Float32Array(BURST_MAX);
    let bCursor = 0;

    const brGeo = new T.BufferGeometry();
    const brPosAttr = new T.BufferAttribute(bPos, 3);
    const brColAttr = new T.BufferAttribute(bCol, 3);
    const brLifeAttr = new T.BufferAttribute(bLife, 1);
    const brSizeAttr = new T.BufferAttribute(bSize, 1);
    brGeo.setAttribute('position', brPosAttr);
    brGeo.setAttribute('aColor', brColAttr);
    brGeo.setAttribute('aLife', brLifeAttr);
    brGeo.setAttribute('aSize', brSizeAttr);

    const brMat = new T.ShaderMaterial({
      uniforms: { uScale: { value: 1.0 } },
      vertexShader: `
        attribute vec3 aColor;
        attribute float aLife;
        attribute float aSize;
        uniform float uScale;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          vColor = aColor;
          vAlpha = aLife;
          gl_PointSize = aLife > 0.001 ? clamp(aSize * uScale * (14.0 / max(1.0, -mv.z)) * (0.4 + 0.8 * aLife), 2.0, 34.0) : 0.0;
        }
      `,
      fragmentShader: softFrag,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending
    });
    const burstPoints = new T.Points(brGeo, brMat);
    burstPoints.frustumCulled = false;
    root.add(burstPoints);

    const _cTmp = new T.Color();
    function spawnBurst(x, y, z, colorHex, count) {
      _cTmp.setHex(colorHex !== undefined ? colorHex : 0xffd27a);
      const n = Math.min(20, count || 10);
      for (let i = 0; i < n; i++) {
        const k = bCursor;
        bCursor = (bCursor + 1) % BURST_MAX;
        const a = Math.random() * Math.PI * 2;
        const spd = 1.6 + Math.random() * 4.2;
        bPos[k * 3] = x; bPos[k * 3 + 1] = y; bPos[k * 3 + 2] = z;
        bVel[k * 3] = Math.cos(a) * spd;
        bVel[k * 3 + 1] = 2.0 + Math.random() * 3.8;
        bVel[k * 3 + 2] = Math.sin(a) * spd;
        bCol[k * 3] = _cTmp.r; bCol[k * 3 + 1] = _cTmp.g; bCol[k * 3 + 2] = _cTmp.b;
        bLife[k] = 1.0;
        bMaxLife[k] = 0.45 + Math.random() * 0.45;
        bSize[k] = 7.0 + Math.random() * 6.0;
      }
      brColAttr.needsUpdate = true;
      brSizeAttr.needsUpdate = true;
    }

    // D) Rising Warm Grove St Embers / Bazaar Incense Wisps (48 GPU particles!)
    const WISP_COUNT = 48;
    const wSeed = new Float32Array(WISP_COUNT * 4);
    const wPos = new Float32Array(WISP_COUNT * 3);
    const anchors = [[146, 74], [139, 72], [0, 16.5], [-10, 12], [10, 12]];
    for (let i = 0; i < WISP_COUNT; i++) {
      const an = anchors[i % anchors.length];
      wPos[i * 3]     = an[0] + (Math.random() - 0.5) * 9.0;
      wPos[i * 3 + 1] = 0.3;
      wPos[i * 3 + 2] = an[1] + (Math.random() - 0.5) * 9.0;
      wSeed[i * 4]     = Math.random();
      wSeed[i * 4 + 1] = 0.6 + Math.random() * 0.8;
      wSeed[i * 4 + 2] = Math.random() * Math.PI * 2;
      wSeed[i * 4 + 3] = (i % 3 === 0) ? 1.0 : 0.0; // amber ember vs warm mist
    }
    const wGeo = new T.BufferGeometry();
    wGeo.setAttribute('position', new T.BufferAttribute(wPos, 3));
    wGeo.setAttribute('aSeed', new T.BufferAttribute(wSeed, 4));
    const wUniforms = { uTime: { value: 0 }, uNight: { value: 0 }, uScale: { value: 1.0 } };
    const wMat = new T.ShaderMaterial({
      uniforms: wUniforms,
      vertexShader: `
        attribute vec4 aSeed;
        uniform float uTime;
        uniform float uNight;
        uniform float uScale;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float life = fract(uTime * 0.22 * aSeed.y + aSeed.x);
          vec3 p = position;
          p.x += sin(life * 5.0 + aSeed.z) * 0.9;
          p.y += life * 6.5;
          p.z += cos(life * 4.2 + aSeed.z) * 0.9;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp((6.5 + 8.0 * (1.0 - aSeed.w) * life) * uScale * (11.0 / max(1.0, -mv.z)), 2.0, 26.0);
          vColor = mix(vec3(0.95, 0.84, 0.68), vec3(1.0, 0.56, 0.16), aSeed.w);
          vAlpha = sin(life * 3.14159) * mix(0.28, 0.72, max(aSeed.w, uNight * 0.8));
        }
      `,
      fragmentShader: softFrag,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending
    });
    const wispPoints = new T.Points(wGeo, wMat);
    wispPoints.frustumCulled = false;
    root.add(wispPoints);

    function updateParticles(dt, now, playerX, playerY, playerZ, camX, camZ, isNight, rainIntensity, prScale) {
      motePoints.position.set(playerX, Math.max(0, playerY * 0.5), playerZ);
      mUniforms.uTime.value = now;
      mUniforms.uNight.value = isNight ? 1.0 : 0.0;
      mUniforms.uRain.value = rainIntensity || 0;
      mUniforms.uScale.value = prScale;

      const fDist = Math.hypot(camX, camZ - 6.5);
      fountainPoints.visible = fDist < 105;
      if (fountainPoints.visible) {
        fUniforms.uTime.value = now;
        fUniforms.uScale.value = prScale;
      }

      wUniforms.uTime.value = now;
      wUniforms.uNight.value = isNight ? 1.0 : 0.0;
      wUniforms.uScale.value = prScale;

      let anyBurst = false;
      for (let i = 0; i < BURST_MAX; i++) {
        if (bLife[i] > 0) {
          anyBurst = true;
          bLife[i] = Math.max(0, bLife[i] - dt / bMaxLife[i]);
          bVel[i * 3 + 1] -= 9.5 * dt;
          bPos[i * 3]     += bVel[i * 3] * dt;
          bPos[i * 3 + 1] += bVel[i * 3 + 1] * dt;
          bPos[i * 3 + 2] += bVel[i * 3 + 2] * dt;
        }
      }
      if (anyBurst) {
        brPosAttr.needsUpdate = true;
        brLifeAttr.needsUpdate = true;
      }
    }

    return { updateParticles, spawnBurst };
  }

  function buildGfx139(scene, surfaceInfo, ramps, envOpts) {
    const root = new T.Group();
    root.name = 'GfxV139Root';
    scene.add(root);

    const disp = buildDisplacementLandmarks(root, surfaceInfo, ramps, envOpts);
    const boids = buildBoidsSystem(root);
    const fx = buildGPUParticles(root);
    let enabled = true;

    return {
      root,
      setEnabled(on) {
        enabled = !!on;
        root.visible = enabled;
      },
      isEnabled() {
        return enabled;
      },
      spawnBurst(x, y, z, colorHex, count) {
        if (enabled) fx.spawnBurst(x, y, z, colorHex, count);
      },
      update(dt, now, playerX, playerY, playerZ, camX, camZ, isNight, rainIntensity, playerSpeed, pixelRatio) {
        if (!enabled) return;
        const clampedDt = Math.min(0.05, Math.max(0.001, dt));
        // Scroll animated relief plinth displacement map smoothly (zero vertex re-upload!)
        if (disp.waveTex) {
          const ox = (now * 0.08) % 1;
          const oy = (now * 0.05) % 1;
          disp.waveTex.displacementMap.offset.set(ox, oy);
          disp.waveTex.normalMap.offset.set(ox, oy);
          disp.waveTex.map.offset.set(ox, oy);
        }
        boids.updateBoids(clampedDt, now, playerX, playerY, playerZ, camX, camZ, playerSpeed || 0);
        fx.updateParticles(clampedDt, now, playerX, playerY, playerZ, camX, camZ, isNight, rainIntensity, pixelRatio || 1.0);
      }
    };
  }

  global.GaonGfx139 = { buildGfx139 };
})(window);
