'use strict';
// Dhool Nagar v13.8 — Procedural Geometry Engine & Mirror-Smooth Planar Reflection Surfaces
// Real ExtrudeGeometry arches & stepped Art-Deco/Cyber towers, LatheGeometry spires/lamps/planters,
// TubeGeometry curved highway arches & organic multi-branch trees, vertex-displaced boulders,
// plus real-time Fresnel wet-asphalt & polished-plaza planar reflection mirrors!
// Android 60 FPS safe: ZERO PointLights, ZERO MeshPhysicalMaterial, cached geos/mats, distance culling.
(function (global) {
  const T = THREE;

  // Deterministic pseudo-random helper so city layout stays consistent every launch
  function hash2(x, z) {
    const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  // Smooth multi-octave noise for displaced procedural rocks & puddle masks
  function fbmNoise(x, y, z) {
    return (
      Math.sin(x * 1.9 + z * 1.3) * 0.45 +
      Math.cos(y * 2.7 - x * 2.1) * 0.30 +
      Math.sin((x + y + z) * 4.2) * 0.17 +
      Math.cos((x * 3.3 - z * 4.7)) * 0.08
    );
  }

  function makeDummyReflTex() {
    const data = new Uint8Array([140, 175, 200, 255]);
    const tex = new T.DataTexture(data, 1, 1, T.RGBAFormat);
    tex.needsUpdate = true;
    return tex;
  }

  // Real-time Fresnel planar reflection shader for wet asphalt puddles & polished marble plaza
  function createPlanarFloorMaterial(opts) {
    const o = opts || {};
    const uniforms = {
      uTime: { value: 0 },
      uPlanarTex: { value: o.dummyTex || makeDummyReflTex() },
      uPlanarMatrix: { value: new T.Matrix4() },
      uPlanarStrength: { value: 0.0 },
      uSkyColor: { value: new T.Color(o.skyHex != null ? o.skyHex : 0x8fb8d8) },
      uBaseColor: { value: new T.Color(o.baseHex != null ? o.baseHex : 0x1e252e) },
      uFogColor: { value: new T.Color(0xc5a88b) },
      uFogDensity: { value: 0.0016 },
      uSunDir: { value: new T.Vector3(0.5, 0.55, -0.45).normalize() },
      uSunColor: { value: new T.Color(0xffdfa8) },
      uRippleAmp: { value: o.rippleAmp != null ? o.rippleAmp : 0.014 },
      uIsMarble: { value: o.isMarble ? 1.0 : 0.0 },
      uAlphaBase: { value: o.alphaBase != null ? o.alphaBase : 0.72 }
    };

    const mat = new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
      vertexShader: `
        uniform mat4 uPlanarMatrix;
        varying vec3 vWorldPos;
        varying vec4 vReflUv;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vReflUv = uPlanarMatrix * wp;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform sampler2D uPlanarTex;
        uniform float uPlanarStrength;
        uniform vec3 uSkyColor;
        uniform vec3 uBaseColor;
        uniform vec3 uFogColor;
        uniform float uFogDensity;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform float uRippleAmp;
        uniform float uIsMarble;
        uniform float uAlphaBase;
        varying vec3 vWorldPos;
        varying vec4 vReflUv;
        varying vec2 vUv;

        void main() {
          vec2 p = vWorldPos.xz;
          // Radial mask so mirror fades cleanly into surrounding asphalt / stone
          float edgeR = length((vUv - 0.5) * 2.0);
          float radialMask = 1.0 - smoothstep(0.58, 0.99, edgeR);
          if (radialMask <= 0.01) discard;

          float mask;
          float ripple = 0.0;
          vec3 N = vec3(0.0, 1.0, 0.0);

          if (uIsMarble > 0.5) {
            // Subtle architectural plaza marble tiles + polished mirror inlay
            vec2 tile = abs(fract(p * 0.45) - 0.5);
            float grout = smoothstep(0.46, 0.495, max(tile.x, tile.y));
            float vein = 0.5 + 0.5 * sin(p.x * 0.9 + sin(p.y * 0.65) * 2.1);
            mask = mix(0.86, 0.25, grout) * (0.78 + 0.22 * vein);
            N = normalize(vec3(sin(p.x * 2.4) * 0.008, 1.0, cos(p.y * 2.4) * 0.008));
          } else {
            // Organic rain puddles on asphalt with gentle wind ripples
            float n1 = sin(p.x * 0.34 + p.y * 0.27) * cos(p.y * 0.41 - p.x * 0.19);
            float n2 = sin(p.x * 0.85 - p.y * 0.62) * 0.4;
            float puddle = smoothstep(-0.18, 0.36, n1 + n2 * 0.45);
            mask = max(0.32, puddle);
            float r1 = sin(p.x * 4.2 + uTime * 2.3) * cos(p.y * 3.8 - uTime * 1.9);
            float r2 = sin((p.x + p.y) * 5.6 + uTime * 2.8);
            ripple = (r1 + r2 * 0.5) * uRippleAmp * mask;
            N = normalize(vec3(r1 * uRippleAmp * 1.8 * mask, 1.0, r2 * uRippleAmp * 1.8 * mask));
          }

          vec3 V = normalize(cameraPosition - vWorldPos);
          float ndv = max(dot(N, V), 0.0);
          float fresnel = 0.26 + 0.74 * pow(1.0 - ndv, 2.4);

          vec3 reflCol = uSkyColor;
          if (uPlanarStrength > 0.01 && vReflUv.w > 0.01) {
            vec2 rUv = vReflUv.xy / vReflUv.w;
            rUv += N.xz * (uIsMarble > 0.5 ? 0.012 : 0.032) + ripple * 0.25;
            vec2 cUv = clamp(rUv, vec2(0.004), vec2(0.996));
            vec3 planar = texture2D(uPlanarTex, cUv).rgb;
            float uvEdge = smoothstep(0.0, 0.04, rUv.x) * smoothstep(1.0, 0.96, rUv.x)
                         * smoothstep(0.0, 0.04, rUv.y) * smoothstep(1.0, 0.96, rUv.y);
            reflCol = mix(uSkyColor, planar, clamp(uPlanarStrength * uvEdge, 0.0, 1.0));
          }

          vec3 L = normalize(uSunDir);
          vec3 H = normalize(L + V);
          float spec = pow(max(dot(N, H), 0.0), uIsMarble > 0.5 ? 110.0 : 88.0);
          vec3 col = mix(uBaseColor, reflCol, clamp(fresnel * 0.94, 0.24, 0.96));
          col += uSunColor * spec * (uIsMarble > 0.5 ? 0.65 : 0.95);

          float dist = length(cameraPosition - vWorldPos);
          float fogF = 1.0 - exp(-pow(uFogDensity * dist, 2.0));
          col = mix(col, uFogColor, clamp(fogF, 0.0, 1.0));

          float alpha = radialMask * mask * uAlphaBase * clamp(0.45 + uPlanarStrength * 0.55, 0.38, 1.0);
          gl_FragColor = vec4(col, alpha);
        }
      `
    });

    return { mat, uniforms };
  }

  // Sculpted ExtrudeGeometry archway with beveled inner arch cutout
  function buildArchwayGeometry(span, totalH, depth, archR, archBaseH) {
    const halfW = span * 0.5;
    const shape = new T.Shape();
    shape.moveTo(-halfW, 0);
    shape.lineTo(-halfW, totalH - 1.2);
    shape.quadraticCurveTo(-halfW, totalH, -halfW + 1.2, totalH);
    shape.lineTo(halfW - 1.2, totalH);
    shape.quadraticCurveTo(halfW, totalH, halfW, totalH - 1.2);
    shape.lineTo(halfW, 0);
    shape.lineTo(archR, 0);
    shape.lineTo(archR, archBaseH);
    shape.absarc(0, archBaseH, archR, 0, Math.PI, false);
    shape.lineTo(-archR, 0);
    shape.closePath();

    const geo = new T.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.22,
      bevelSize: 0.16,
      bevelSegments: 2,
      curveSegments: 16
    });
    geo.translate(0, 0, -depth * 0.5);
    geo.computeVertexNormals();
    return geo;
  }

  // Tapered LatheGeometry architectural spire / dome crown
  function buildSpireGeometry(radius, height) {
    const pts = [
      new T.Vector2(0.0, 0.0),
      new T.Vector2(radius, 0.0),
      new T.Vector2(radius * 0.88, height * 0.18),
      new T.Vector2(radius * 0.58, height * 0.38),
      new T.Vector2(radius * 0.44, height * 0.52),
      new T.Vector2(radius * 0.18, height * 0.78),
      new T.Vector2(radius * 0.06, height * 0.94),
      new T.Vector2(0.0, height)
    ];
    const g = new T.LatheGeometry(pts, 16);
    g.computeVertexNormals();
    return g;
  }

  // Ornate LatheGeometry amphora planter / boulevard bollard / lamp finial
  function buildOrnamentalUrnGeo() {
    const pts = [
      new T.Vector2(0.0, 0.0),
      new T.Vector2(0.36, 0.0),
      new T.Vector2(0.28, 0.14),
      new T.Vector2(0.18, 0.32),
      new T.Vector2(0.32, 0.56),
      new T.Vector2(0.42, 0.82),
      new T.Vector2(0.34, 1.04),
      new T.Vector2(0.44, 1.18),
      new T.Vector2(0.36, 1.24),
      new T.Vector2(0.28, 1.10)
    ];
    const g = new T.LatheGeometry(pts, 14);
    g.computeVertexNormals();
    return g;
  }

  // Stepped Art-Deco / Cyber Skyscraper created via ExtrudeGeometry tiers + Lathe spire
  function createProceduralTower(mats, opts) {
    const o = opts || {};
    const w = o.w || 16;
    const h = o.h || 42;
    const d = o.d || 16;
    const grp = new T.Group();

    const makeTier = (tw, td, th, yBase, chamfer) => {
      const hw = tw * 0.5, hd = td * 0.5, c = Math.min(chamfer, hw * 0.4, hd * 0.4);
      const s = new T.Shape();
      s.moveTo(-hw + c, -hd);
      s.lineTo(hw - c, -hd);
      s.lineTo(hw, -hd + c);
      s.lineTo(hw, hd - c);
      s.lineTo(hw - c, hd);
      s.lineTo(-hw + c, hd);
      s.lineTo(-hw, hd - c);
      s.lineTo(-hw, -hd + c);
      s.closePath();
      const g = new T.ExtrudeGeometry(s, {
        depth: th,
        bevelEnabled: true,
        bevelThickness: 0.28,
        bevelSize: 0.22,
        bevelSegments: 1
      });
      g.rotateX(-Math.PI / 2);
      g.computeVertexNormals();
      const mesh = new T.Mesh(g, mats.wall);
      mesh.position.y = yBase;
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      grp.add(mesh);

      // Glowing horizontal architectural trim band at tier crown
      const trim = new T.Mesh(
        new T.BoxGeometry(tw + 0.52, 0.28, td + 0.52),
        o.neonMat || mats.accentCyan
      );
      trim.position.y = yBase + th + 0.14;
      grp.add(trim);
    };

    const h1 = h * 0.52;
    const h2 = h * 0.30;
    const h3 = h * 0.18;
    makeTier(w, d, h1, 0, 2.2);
    makeTier(w * 0.78, d * 0.78, h2, h1, 1.8);
    makeTier(w * 0.54, d * 0.54, h3, h1 + h2, 1.2);

    // Sculpted vertical corner fins for unmistakable non-box silhouette
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const fin = new T.Mesh(new T.BoxGeometry(0.68, h * 0.78, 0.68), mats.trimDark);
        fin.position.set(sx * (w * 0.44), h * 0.39, sz * (d * 0.44));
        grp.add(fin);
      }
    }

    // LatheGeometry Art-Deco crown spire
    const spire = new T.Mesh(buildSpireGeometry(w * 0.22, h * 0.32), mats.spireMat);
    spire.position.y = h1 + h2 + h3;
    grp.add(spire);

    // Aviation beacon tip (emissive only, zero PointLight!)
    const beacon = new T.Mesh(new T.SphereGeometry(0.45, 8, 6), mats.beaconRed);
    beacon.position.y = h1 + h2 + h3 + h * 0.32;
    grp.add(beacon);

    return grp;
  }

  // Sweeping twin-ribbed TubeGeometry cable-stayed highway arch
  function createHighwayArch(span, height, depth, mats, accentMat) {
    const grp = new T.Group();
    const half = span * 0.5;
    for (const oz of [-depth * 0.5, depth * 0.5]) {
      const curve = new T.CatmullRomCurve3([
        new T.Vector3(-half, 0, oz),
        new T.Vector3(-half * 0.62, height * 0.72, oz),
        new T.Vector3(0, height, oz),
        new T.Vector3(half * 0.62, height * 0.72, oz),
        new T.Vector3(half, 0, oz)
      ]);
      const rib = new T.Mesh(new T.TubeGeometry(curve, 24, 0.48, 8, false), mats.trimDark);
      rib.castShadow = false;
      rib.receiveShadow = true;
      grp.add(rib);

      // Glowing neon inner arch runner
      const glowPts = curve.getPoints(20).map((pt) => new T.Vector3(pt.x, pt.y - 0.54, pt.z));
      const glowCurve = new T.CatmullRomCurve3(glowPts);
      const glow = new T.Mesh(new T.TubeGeometry(glowCurve, 20, 0.14, 6, false), accentMat);
      grp.add(glow);
    }

    // Cross-bracing struts linking twin ribs
    const struts = 5;
    for (let i = 1; i <= struts; i++) {
      const t = i / (struts + 1);
      const ang = t * Math.PI;
      const sx = -Math.cos(ang) * half;
      const sy = Math.sin(ang) * height;
      const bar = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, depth, 6), mats.spireMat);
      bar.rotation.x = Math.PI / 2;
      bar.position.set(sx, sy, 0);
      grp.add(bar);
    }
    return grp;
  }

  // Organic multi-branch procedural tree (curved TubeGeometry trunk + 4 secondary limbs + layered foliage)
  function createBranchedTree(seed, mats, scale) {
    const grp = new T.Group();
    const s = scale || 1.0;
    const leanX = (hash2(seed, 1.3) - 0.5) * 0.9;
    const leanZ = (hash2(seed, 2.7) - 0.5) * 0.9;

    const trunkCurve = new T.CatmullRomCurve3([
      new T.Vector3(0, 0, 0),
      new T.Vector3(leanX * 0.35, 1.7, leanZ * 0.35),
      new T.Vector3(leanX * 0.75, 3.6, leanZ * 0.75),
      new T.Vector3(leanX * 0.55, 5.1, leanZ * 0.55)
    ]);
    const trunk = new T.Mesh(new T.TubeGeometry(trunkCurve, 10, 0.28, 7, false), mats.bark);
    trunk.receiveShadow = true;
    grp.add(trunk);

    const topPt = trunkCurve.getPoint(0.86);
    const branchCount = 4;
    for (let i = 0; i < branchCount; i++) {
      const ang = (i / branchCount) * Math.PI * 2 + hash2(seed + i, 4.1) * 0.8;
      const reach = 1.6 + hash2(seed + i, 6.2) * 0.9;
      const rise = 1.5 + hash2(seed + i, 8.5) * 1.1;
      const endPt = new T.Vector3(
        topPt.x + Math.cos(ang) * reach,
        topPt.y + rise,
        topPt.z + Math.sin(ang) * reach
      );
      const midPt = new T.Vector3(
        topPt.x + Math.cos(ang) * reach * 0.52,
        topPt.y + rise * 0.62,
        topPt.z + Math.sin(ang) * reach * 0.52
      );
      const bCurve = new T.CatmullRomCurve3([topPt.clone(), midPt, endPt]);
      const branch = new T.Mesh(new T.TubeGeometry(bCurve, 6, 0.12, 6, false), mats.bark);
      grp.add(branch);

      // Displaced organic foliage canopy cluster per branch
      const leafGeo = mats.leafClusterGeo;
      const leafMat = (i % 2 === 0) ? mats.foliageMain : mats.foliageLight;
      const puff = new T.Mesh(leafGeo, leafMat);
      puff.position.copy(endPt).add(new T.Vector3(0, 0.35, 0));
      const ls = 0.85 + hash2(seed + i, 9.9) * 0.45;
      puff.scale.set(ls * 1.25, ls * 0.82, ls * 1.18);
      puff.rotation.y = ang;
      grp.add(puff);
    }

    // Crown foliage cap
    const crown = new T.Mesh(mats.leafClusterGeo, mats.foliageLight);
    crown.position.set(topPt.x, topPt.y + 2.35, topPt.z);
    crown.scale.set(1.55, 0.96, 1.48);
    grp.add(crown);

    grp.scale.setScalar(s);
    return grp;
  }

  // Noise-displaced procedural boulder / cliff rock
  function buildRockGeo(seed, radius, detail) {
    const geo = new T.IcosahedronGeometry(radius, detail != null ? detail : 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
      const n = fbmNoise(vx * 0.85 + seed, vy * 0.95 - seed * 0.7, vz * 0.85 + seed * 0.4);
      const factor = 0.82 + n * 0.34;
      // Slightly flatten underside so rocks sit firmly in ground
      const yFlat = vy < 0 ? 0.62 : 1.0;
      pos.setXYZ(i, vx * factor, vy * factor * yFlat, vz * factor);
    }
    geo.computeVertexNormals();
    return geo;
  }

  // Build & attach the entire Procedural Geometry + Planar Mirror upgrade into the scene
  function buildProceduralCity(scene, surfaceInfoFn, ramps) {
    const dummyTex = makeDummyReflTex();
    const root = new T.Group();
    root.name = 'ProceduralWorldRoot';
    scene.add(root);

    const getY = (x, z) => (typeof surfaceInfoFn === 'function' ? surfaceInfoFn(x, z, ramps).y : 0);

    // Shared materials (Android safe: MeshStandardMaterial only, zero MeshPhysicalMaterial!)
    const leafClusterGeo = buildRockGeo(3.1, 1.25, 1);
    const mats = {
      wall: new T.MeshStandardMaterial({ color: 0x2c3c4f, roughness: 0.46, metalness: 0.38 }),
      stone: new T.MeshStandardMaterial({ color: 0xd6cab6, roughness: 0.72, metalness: 0.06 }),
      trimDark: new T.MeshStandardMaterial({ color: 0x161d26, roughness: 0.38, metalness: 0.72 }),
      spireMat: new T.MeshStandardMaterial({ color: 0x9fb2c7, roughness: 0.24, metalness: 0.88 }),
      accentCyan: new T.MeshBasicMaterial({ color: 0x38bdf8 }),
      accentGold: new T.MeshBasicMaterial({ color: 0xf5b942 }),
      accentPink: new T.MeshBasicMaterial({ color: 0xf43f8e }),
      beaconRed: new T.MeshBasicMaterial({ color: 0xff2b3c }),
      bark: new T.MeshStandardMaterial({ color: 0x523724, roughness: 0.90 }),
      foliageMain: new T.MeshStandardMaterial({ color: 0x2d6b38, roughness: 0.82 }),
      foliageLight: new T.MeshStandardMaterial({ color: 0x438a42, roughness: 0.78 }),
      rock: new T.MeshStandardMaterial({ color: 0x6f6c66, roughness: 0.88, metalness: 0.04 }),
      urn: new T.MeshStandardMaterial({ color: 0xc29b6e, roughness: 0.62, metalness: 0.14 }),
      leafClusterGeo
    };

    const culledGroups = [];
    const registerCulled = (obj, x, z, maxDist) => {
      root.add(obj);
      culledGroups.push({ obj, x, z, maxDistSq: maxDist * maxDist });
    };

    // 1. REAL-TIME PLANAR REFLECTION SURFACES (Grove St wet asphalt & Central Chowk mirror plaza!)
    const groveMirrorRes = createPlanarFloorMaterial({
      dummyTex, isMarble: false, baseHex: 0x1b2430, alphaBase: 0.68, rippleAmp: 0.012
    });
    const groveMirrorGeo = new T.PlaneGeometry(24, 10.2);
    groveMirrorGeo.rotateX(-Math.PI / 2);
    const groveMirror = new T.Mesh(groveMirrorGeo, groveMirrorRes.mat);
    groveMirror.position.set(132.5, 0.056, 68.0);
    groveMirror.renderOrder = 2;
    groveMirror.userData.planarUniforms = groveMirrorRes.uniforms;
    root.add(groveMirror);

    const plazaMirrorRes = createPlanarFloorMaterial({
      dummyTex, isMarble: true, baseHex: 0x263442, alphaBase: 0.62, rippleAmp: 0.004
    });
    const plazaMirrorGeo = new T.CircleGeometry(14.5, 32);
    plazaMirrorGeo.rotateX(-Math.PI / 2);
    const plazaMirror = new T.Mesh(plazaMirrorGeo, plazaMirrorRes.mat);
    plazaMirror.position.set(0, 0.062, 16.5);
    plazaMirror.renderOrder = 2;
    plazaMirror.userData.planarUniforms = plazaMirrorRes.uniforms;
    root.add(plazaMirror);

    // 2. GRAND PROCEDURAL EXTRUDE ARCHWAYS (Grove St entrance + Central Chowk promenade)
    const groveArchGeo = buildArchwayGeometry(15.6, 10.4, 2.2, 5.7, 3.8);
    const groveArch = new T.Mesh(groveArchGeo, mats.stone);
    groveArch.rotation.y = Math.PI / 2;
    groveArch.position.set(119.5, getY(119.5, 68), 68);
    groveArch.receiveShadow = true;
    const gArchGrp = new T.Group();
    gArchGrp.add(groveArch);
    const gArchNeon = new T.Mesh(new T.BoxGeometry(0.28, 0.28, 12.6), mats.accentGold);
    gArchNeon.position.set(119.5, getY(119.5, 68) + 10.05, 68);
    gArchGrp.add(gArchNeon);
    registerCulled(gArchGrp, 119.5, 68, 220);

    const plazaArchGeo = buildArchwayGeometry(18.0, 12.2, 2.6, 6.6, 4.4);
    const plazaArch = new T.Mesh(plazaArchGeo, mats.stone);
    plazaArch.position.set(0, getY(0, 27.5), 27.5);
    plazaArch.receiveShadow = true;
    const pArchGrp = new T.Group();
    pArchGrp.add(plazaArch);
    const pArchNeon = new T.Mesh(new T.BoxGeometry(14.8, 0.3, 0.32), mats.accentCyan);
    pArchNeon.position.set(0, getY(0, 27.5) + 11.8, 27.5);
    pArchGrp.add(pArchNeon);
    registerCulled(pArchGrp, 0, 27.5, 250);

    // 3. SWEEPING CURVED TUBEGEOMETRY HIGHWAY ARCHES
    const arch1 = createHighwayArch(28, 18.5, 4.2, mats, mats.accentCyan);
    arch1.position.set(82, getY(82, 0), 0);
    arch1.rotation.y = Math.PI / 2;
    registerCulled(arch1, 82, 0, 260);

    const arch2 = createHighwayArch(32, 21.0, 4.6, mats, mats.accentPink);
    arch2.position.set(0, getY(0, -68), -68);
    registerCulled(arch2, 0, -68, 280);

    // 4. STEPPED ART-DECO / CYBER PROCEDURAL SKYSCRAPERS (visible from Grove St & Plaza!)
    const towerSpecs = [
      { x: 184, z: 36,   w: 18, h: 52, d: 18, neon: mats.accentGold },
      { x: 108, z: 102,  w: 16, h: 46, d: 16, neon: mats.accentCyan },
      { x: 56,  z: 112,  w: 20, h: 64, d: 18, neon: mats.accentPink },
      { x: -58, z: -64,  w: 22, h: 72, d: 20, neon: mats.accentCyan },
      { x: 64,  z: -116, w: 19, h: 60, d: 19, neon: mats.accentGold }
    ];
    for (let i = 0; i < towerSpecs.length; i++) {
      const ts = towerSpecs[i];
      const tw = createProceduralTower(mats, { w: ts.w, h: ts.h, d: ts.d, neonMat: ts.neon });
      tw.position.set(ts.x, getY(ts.x, ts.z), ts.z);
      registerCulled(tw, ts.x, ts.z, 460);
    }

    // 5. ORGANIC MULTI-BRANCH PROCEDURAL TREES (Grove cul-de-sac ring & Plaza edges)
    const treeCoords = [
      [136, 54, 1.05], [157, 54, 1.12], [160, 74, 0.96], [134, 82, 1.08],
      [126, 58, 0.92], [126, 78, 1.02], [-18, 20, 1.14], [18, 20, 1.10],
      [-24, 34, 1.06], [24, 34, 1.02], [-34, 48, 1.18], [-58, 52, 1.22]
    ];
    for (let i = 0; i < treeCoords.length; i++) {
      const [tx, tz, sc] = treeCoords[i];
      const tr = createBranchedTree(i * 1.73 + 2.1, mats, sc);
      tr.position.set(tx, getY(tx, tz), tz);
      registerCulled(tr, tx, tz, 170);
    }

    // 6. PROCEDURAL DISPLACED BOULDERS (Park Pond rim & Grove Street planters)
    const rockGeoA = buildRockGeo(1.1, 1.15, 2);
    const rockGeoB = buildRockGeo(5.7, 0.85, 2);
    const rockCoords = [
      [142.2, 68.5, 0.65, 0], [149.8, 67.2, 0.58, 1],
      [-39.5, 43.2, 1.15, 0], [-52.6, 48.0, 1.28, 1],
      [-43.0, 50.8, 0.95, 1], [-51.8, 41.4, 1.05, 0],
      [-11.8, 27.6, 0.78, 0], [11.8, 27.6, 0.72, 1]
    ];
    for (let i = 0; i < rockCoords.length; i++) {
      const [rx, rz, rs, variant] = rockCoords[i];
      const rock = new T.Mesh(variant ? rockGeoB : rockGeoA, mats.rock);
      rock.position.set(rx, getY(rx, rz) + rs * 0.22, rz);
      rock.rotation.set(hash2(rx, rz) * 0.4, hash2(rz, rx) * Math.PI * 2, 0);
      rock.scale.setScalar(rs);
      rock.receiveShadow = true;
      registerCulled(rock, rx, rz, 140);
    }

    // 7. ORNATE LATHEGEOMETRY URNS / PLANTERS flanking Grove St & Central Plaza
    const urnGeo = buildOrnamentalUrnGeo();
    const urnSpots = [
      [140.5, 74.2], [151.5, 74.2], [122.0, 62.6], [122.0, 73.4],
      [-9.5, 25.4], [9.5, 25.4], [-9.5, 10.5], [9.5, 10.5]
    ];
    for (let i = 0; i < urnSpots.length; i++) {
      const [ux, uz] = urnSpots[i];
      const urnGrp = new T.Group();
      const urn = new T.Mesh(urnGeo, mats.urn);
      urn.receiveShadow = true;
      urnGrp.add(urn);
      const bush = new T.Mesh(leafClusterGeo, i % 2 === 0 ? mats.foliageMain : mats.foliageLight);
      bush.position.y = 1.48;
      bush.scale.set(0.46, 0.42, 0.46);
      urnGrp.add(bush);
      urnGrp.position.set(ux, getY(ux, uz), uz);
      registerCulled(urnGrp, ux, uz, 120);
    }

    let enabled = true;
    function setEnabled(flag) {
      enabled = !!flag;
      for (let i = 0; i < culledGroups.length; i++) {
        culledGroups[i].obj.visible = enabled;
      }
    }

    function update(camX, camZ, timeNow) {
      groveMirrorRes.uniforms.uTime.value = timeNow;
      plazaMirrorRes.uniforms.uTime.value = timeNow;
      if (!enabled) return;
      for (let i = 0; i < culledGroups.length; i++) {
        const cg = culledGroups[i];
        const dx = cg.x - camX, dz = cg.z - camZ;
        cg.obj.visible = (dx * dx + dz * dz) < cg.maxDistSq;
      }
    }

    return {
      root,
      groveMirror,
      plazaMirror,
      culledGroups,
      setEnabled,
      update
    };
  }

  global.GaonProcWorld = {
    buildProceduralCity,
    createPlanarFloorMaterial,
    createBranchedTree,
    createProceduralTower,
    createHighwayArch,
    buildArchwayGeometry,
    buildRockGeo
  };
})(window);
