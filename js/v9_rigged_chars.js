'use strict';
// Dhool Nagar v13.8 — True Procedural 13-Bone THREE.SkinnedMesh Rigged Character Engine
// Builds seamless continuous organic lofted body geometry weighted smoothly across a real
// THREE.Skeleton (Hips, Spine, Chest, Neck, Head, L/R UpperArm/Forearm, L/R Thigh/Shin)
// with dual-bone hermite blending so elbows, knees, shoulders & waist bend cleanly with ZERO seams!
// Includes optional live THREE.SkeletonHelper inspection & multi-phase natural animations.
(function (global) {
  const T = THREE;

  // Bone indices inside our 13-bone humanoid skeleton
  const B = {
    HIPS: 0,
    SPINE: 1,
    CHEST: 2,
    NECK: 3,
    HEAD: 4,
    L_ARM: 5,
    L_FORE: 6,
    R_ARM: 7,
    R_FORE: 8,
    L_THIGH: 9,
    L_SHIN: 10,
    R_THIGH: 11,
    R_SHIN: 12
  };

  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
  function smoothstep(a, b, x) {
    const t = clamp01((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  }

  // Push vertex + normalized 4-bone skin weights + vertex RGB tint
  function makeBuilder() {
    const pos = [];
    const uv = [];
    const col = [];
    const si = [];
    const sw = [];
    const idx = [];
    const tmpCol = new T.Color();

    function addVertex(x, y, z, u, v, hex, b0, w0, b1, w1) {
      pos.push(x, y, z);
      uv.push(u, v);
      tmpCol.setHex(hex);
      col.push(tmpCol.r, tmpCol.g, tmpCol.b);
      const sum = w0 + w1 || 1;
      si.push(b0, b1, 0, 0);
      sw.push(w0 / sum, w1 / sum, 0, 0);
      return (pos.length / 3) - 1;
    }

    // Add a lofted tube of elliptical cross-sections (zero caps gap, smooth dual-bone weighting!)
    function addLoft(rings, radialSegs, weightFn, colorFn) {
      const startIdx = pos.length / 3;
      for (let r = 0; r < rings.length; r++) {
        const rg = rings[r];
        const vCoord = r / (rings.length - 1);
        const w = weightFn(rg, r, vCoord);
        const cHex = colorFn(rg, r, vCoord);
        for (let s = 0; s <= radialSegs; s++) {
          const uCoord = s / radialSegs;
          const ang = uCoord * Math.PI * 2;
          const ca = Math.cos(ang), sa = Math.sin(ang);
          const x = rg.x + ca * rg.rx;
          const y = rg.y + (rg.tiltY ? sa * rg.tiltY : 0);
          const z = rg.z + sa * rg.rz;
          addVertex(x, y, z, uCoord, vCoord, cHex, w[0], w[1], w[2], w[3]);
        }
      }
      const stride = radialSegs + 1;
      for (let r = 0; r < rings.length - 1; r++) {
        for (let s = 0; s < radialSegs; s++) {
          const a = startIdx + r * stride + s;
          const b = a + 1;
          const c = a + stride;
          const d = c + 1;
          idx.push(a, c, b);
          idx.push(b, c, d);
        }
      }
      // Close bottom & top caps smoothly
      const bot = rings[0];
      const wb = weightFn(bot, 0, 0);
      const botC = addVertex(bot.x, bot.y, bot.z, 0.5, 0, colorFn(bot, 0, 0), wb[0], wb[1], wb[2], wb[3]);
      for (let s = 0; s < radialSegs; s++) {
        idx.push(botC, startIdx + s, startIdx + s + 1);
      }
      const top = rings[rings.length - 1];
      const wt = weightFn(top, rings.length - 1, 1);
      const topRingStart = startIdx + (rings.length - 1) * stride;
      const topC = addVertex(top.x, top.y, top.z, 0.5, 1, colorFn(top, rings.length - 1, 1), wt[0], wt[1], wt[2], wt[3]);
      for (let s = 0; s < radialSegs; s++) {
        idx.push(topC, topRingStart + s + 1, topRingStart + s);
      }
    }

    function toBufferGeometry() {
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(si, 4));
      geo.setAttribute('skinWeight', new T.Float32BufferAttribute(sw, 4));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
      return geo;
    }

    return { addLoft, toBufferGeometry };
  }

  // Generate a smooth continuous skinned humanoid geometry using the provided palette
  function buildSkinnedBodyGeometry(pal) {
    const b = makeBuilder();
    const bulk = pal.bulk || 1.0;

    // 1. CONTINUOUS PELVIS -> WAIST -> CHEST -> NECK -> HEAD LOFT
    const torsoRings = [
      { x: 0, y: 0.80, z: 0.00, rx: 0.145 * bulk, rz: 0.105 * bulk },
      { x: 0, y: 0.90, z: 0.00, rx: 0.175 * bulk, rz: 0.125 * bulk }, // Hips
      { x: 0, y: 1.02, z: 0.00, rx: 0.155 * bulk, rz: 0.112 * bulk }, // Waist
      { x: 0, y: 1.14, z: 0.01, rx: 0.168 * bulk, rz: 0.118 * bulk }, // Lower rib
      { x: 0, y: 1.28, z: 0.01, rx: 0.212 * bulk, rz: 0.136 * bulk }, // Chest
      { x: 0, y: 1.40, z: 0.01, rx: 0.228 * bulk, rz: 0.132 * bulk }, // Shoulders
      { x: 0, y: 1.47, z: 0.00, rx: 0.130 * bulk, rz: 0.100 * bulk }, // Traps
      { x: 0, y: 1.52, z: 0.00, rx: 0.072,        rz: 0.072 },        // Neck base
      { x: 0, y: 1.60, z: 0.01, rx: 0.068,        rz: 0.068 },        // Neck top
      { x: 0, y: 1.65, z: 0.01, rx: 0.118,        rz: 0.132 },        // Jaw/Chin
      { x: 0, y: 1.74, z: 0.01, rx: 0.134,        rz: 0.148 },        // Cheek/Eye
      { x: 0, y: 1.83, z: 0.00, rx: 0.124,        rz: 0.138 },        // Forehead
      { x: 0, y: 1.89, z: -0.01, rx: 0.075,       rz: 0.088 },        // Crown
      { x: 0, y: 1.91, z: -0.01, rx: 0.016,       rz: 0.018 }         // Apex
    ];
    b.addLoft(
      torsoRings,
      14,
      (rg) => {
        const y = rg.y;
        if (y < 0.98) { const t = smoothstep(0.90, 1.02, y); return [B.HIPS, 1 - t, B.SPINE, t]; }
        if (y < 1.22) { const t = smoothstep(1.06, 1.26, y); return [B.SPINE, 1 - t, B.CHEST, t]; }
        if (y < 1.49) { const t = smoothstep(1.40, 1.52, y); return [B.CHEST, 1 - t, B.NECK, t]; }
        if (y < 1.63) { const t = smoothstep(1.54, 1.64, y); return [B.NECK, 1 - t, B.HEAD, t]; }
        return [B.HEAD, 1, B.NECK, 0];
      },
      (rg) => {
        if (rg.y >= 1.63) return pal.head;
        if (rg.y >= 1.50) return pal.skin;
        if (rg.y >= 1.42) return pal.trim;
        if (rg.y >= 1.04) return pal.torso;
        if (rg.y >= 0.96) return pal.belt;
        return pal.pants;
      }
    );

    // 2. CONTINUOUS LEFT & RIGHT ARMS (Shoulder cap -> Bicep -> Elbow -> Forearm -> Hand)
    for (const side of [-1, 1]) {
      const sx = side * 0.238 * bulk;
      const bUpper = side < 0 ? B.L_ARM : B.R_ARM;
      const bLower = side < 0 ? B.L_FORE : B.R_FORE;
      const armRings = [
        { x: sx,               y: 1.42, z: 0.00, rx: 0.082 * bulk, rz: 0.082 * bulk }, // Deltoid
        { x: sx + side * 0.03, y: 1.32, z: 0.00, rx: 0.070 * bulk, rz: 0.070 * bulk }, // Bicep
        { x: sx + side * 0.04, y: 1.19, z: 0.00, rx: 0.056 * bulk, rz: 0.058 * bulk }, // Elbow
        { x: sx + side * 0.05, y: 1.05, z: 0.01, rx: 0.052 * bulk, rz: 0.054 * bulk }, // Forearm
        { x: sx + side * 0.05, y: 0.93, z: 0.01, rx: 0.038,        rz: 0.040 },        // Wrist
        { x: sx + side * 0.05, y: 0.85, z: 0.02, rx: 0.034,        rz: 0.046 }         // Hand/Gauntlet
      ];
      b.addLoft(
        armRings,
        10,
        (rg) => {
          const y = rg.y;
          if (y > 1.38) { const t = smoothstep(1.44, 1.34, y); return [B.CHEST, 1 - t, bUpper, t]; }
          const t = smoothstep(1.26, 1.13, y);
          return [bUpper, 1 - t, bLower, t];
        },
        (rg) => {
          if (rg.y > 1.24) return pal.arm;
          if (rg.y > 0.96) return pal.forearm;
          return pal.gloves;
        }
      );
    }

    // 3. CONTINUOUS LEFT & RIGHT LEGS (Hip -> Thigh -> Knee -> Calf -> Ankle -> Boot)
    for (const side of [-1, 1]) {
      const lx = side * 0.105 * bulk;
      const bThigh = side < 0 ? B.L_THIGH : B.R_THIGH;
      const bShin = side < 0 ? B.L_SHIN : B.R_SHIN;
      const legRings = [
        { x: lx, y: 0.89, z: 0.00, rx: 0.095 * bulk, rz: 0.098 * bulk }, // Hip socket
        { x: lx, y: 0.72, z: 0.00, rx: 0.088 * bulk, rz: 0.092 * bulk }, // Mid thigh
        { x: lx, y: 0.50, z: 0.01, rx: 0.068 * bulk, rz: 0.072 * bulk }, // Knee
        { x: lx, y: 0.34, z: -0.01, rx: 0.066 * bulk, rz: 0.072 * bulk }, // Calf
        { x: lx, y: 0.14, z: -0.01, rx: 0.048,       rz: 0.052 },        // Ankle
        { x: lx, y: 0.06, z: 0.04, rx: 0.054,        rz: 0.096 },        // Boot upper
        { x: lx, y: 0.00, z: 0.05, rx: 0.058,        rz: 0.112 }         // Sole contact
      ];
      b.addLoft(
        legRings,
        10,
        (rg) => {
          const y = rg.y;
          if (y > 0.82) { const t = smoothstep(0.91, 0.78, y); return [B.HIPS, 1 - t, bThigh, t]; }
          const t = smoothstep(0.58, 0.42, y);
          return [bThigh, 1 - t, bShin, t];
        },
        (rg) => {
          if (rg.y > 0.18) return pal.pants;
          if (rg.y > 0.09) return pal.trim;
          return pal.boots;
        }
      );
    }

    return b.toBufferGeometry();
  }

  // Create the real 13-bone hierarchy + bindPose inverseBindMatrices
  function createHumanoidSkeleton() {
    const bones = [];
    const makeBone = (name, x, y, z, parent) => {
      const bn = new T.Bone();
      bn.name = name;
      bn.position.set(x, y, z);
      if (parent) parent.add(bn);
      bones.push(bn);
      return bn;
    };

    const hips    = makeBone('Hips',       0,      0.90, 0, null);
    const spine   = makeBone('Spine',      0,      0.16, 0, hips);
    const chest   = makeBone('Chest',      0,      0.22, 0, spine);
    const neck    = makeBone('Neck',       0,      0.22, 0, chest);
    const head    = makeBone('Head',       0,      0.14, 0, neck);

    const lArm    = makeBone('L_UpperArm', -0.24,  0.14, 0, chest);
    const lFore   = makeBone('L_Forearm',   0,    -0.23, 0, lArm);
    const rArm    = makeBone('R_UpperArm',  0.24,  0.14, 0, chest);
    const rFore   = makeBone('R_Forearm',   0,    -0.23, 0, rArm);

    const lThigh  = makeBone('L_Thigh',    -0.105, -0.02, 0, hips);
    const lShin   = makeBone('L_Shin',      0,     -0.38, 0, lThigh);
    const rThigh  = makeBone('R_Thigh',     0.105, -0.02, 0, hips);
    const rShin   = makeBone('R_Shin',      0,     -0.38, 0, rThigh);

    hips.updateMatrixWorld(true);
    const skeleton = new T.Skeleton(bones);
    const restRot = bones.map((bn) => bn.rotation.clone());
    const restHipY = hips.position.y;
    return { bones, skeleton, restRot, restHipY };
  }

  // Presets for playable RIGGED HERO + diverse rigged city NPCs
  const PRESETS = {
    hero: {
      torso: 0x0f2b44, trim: 0x38bdf8, belt: 0xf5b942, arm: 0x103556,
      forearm: 0x0ea5e9, gloves: 0x111827, pants: 0x17202d, boots: 0x0b0f17,
      head: 0x152536, skin: 0xa4714f, visor: 0x38bdf8, core: 0xf5b942, bulk: 1.06, isHero: true
    },
    runner: {
      torso: 0xc23828, trim: 0xfbbf24, belt: 0x1f2937, arm: 0xd94835,
      forearm: 0x8f5b3c, gloves: 0x8f5b3c, pants: 0x1e293b, boots: 0xf8fafc,
      head: 0x8f5b3c, skin: 0x8f5b3c, visor: null, core: null, bulk: 0.96
    },
    enforcer: {
      torso: 0x1e293b, trim: 0x60a5fa, belt: 0x0f172a, arm: 0x263547,
      forearm: 0x1e293b, gloves: 0x0b0f17, pants: 0x111827, boots: 0x090d14,
      head: 0x1e293b, skin: 0x70452b, visor: 0x38bdf8, core: 0x60a5fa, bulk: 1.08
    },
    cyber: {
      torso: 0x2d1b4e, trim: 0xf43f8e, belt: 0x14b8a6, arm: 0x3b2366,
      forearm: 0x14b8a6, gloves: 0x120b20, pants: 0x181326, boots: 0xf43f8e,
      head: 0x24173c, skin: 0xa4714f, visor: 0xf43f8e, core: 0x2dd4bf, bulk: 1.00
    },
    street: {
      torso: 0x1e6b34, trim: 0x4ade80, belt: 0x3f2e21, arm: 0x22793c,
      forearm: 0xa4714f, gloves: 0xa4714f, pants: 0x273549, boots: 0x1c1917,
      head: 0xa4714f, skin: 0xa4714f, visor: null, core: null, bulk: 1.00
    }
  };

  const _geoCache = {};
  const _matCache = {};
  const _skelHelpers = [];

  function createSkinnedCharacter(presetName, opts) {
    const o = opts || {};
    const key = PRESETS[presetName] ? presetName : 'hero';
    const pal = PRESETS[key];

    if (!_geoCache[key]) _geoCache[key] = buildSkinnedBodyGeometry(pal);
    if (!_matCache[key]) {
      _matCache[key] = new T.MeshStandardMaterial({
        vertexColors: true,
        skinning: true,
        roughness: pal.isHero ? 0.36 : 0.62,
        metalness: pal.isHero ? 0.42 : 0.14
      });
    }

    const sk = createHumanoidSkeleton();
    const root = new T.Group();
    const mesh = new T.SkinnedMesh(_geoCache[key], _matCache[key]);
    mesh.castShadow = !!o.castShadow;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;

    mesh.add(sk.bones[B.HIPS]);
    mesh.bind(sk.skeleton);
    root.add(mesh);

    // Attach crisp sculpted accessories directly onto live Bones!
    if (pal.visor != null) {
      const visor = new T.Mesh(
        new T.BoxGeometry(0.185, 0.056, 0.068),
        new T.MeshBasicMaterial({ color: pal.visor })
      );
      visor.position.set(0, 0.10, 0.125);
      sk.bones[B.HEAD].add(visor);
    } else {
      // Hair crown + simple expressive face eyes bound to Head bone
      const hair = new T.Mesh(
        new T.SphereGeometry(0.132, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
        new T.MeshStandardMaterial({ color: 0x16110e, roughness: 0.85 })
      );
      hair.position.set(0, 0.14, -0.01);
      hair.scale.set(0.96, 1.0, 1.08);
      sk.bones[B.HEAD].add(hair);

      const eyeMat = new T.MeshBasicMaterial({ color: 0x111111 });
      for (const ex of [-0.044, 0.044]) {
        const eye = new T.Mesh(new T.SphereGeometry(0.014, 6, 6), eyeMat);
        eye.position.set(ex, 0.095, 0.136);
        sk.bones[B.HEAD].add(eye);
      }
    }

    if (pal.core != null) {
      const core = new T.Mesh(
        new T.OctahedronGeometry(0.052, 0),
        new T.MeshBasicMaterial({ color: pal.core })
      );
      core.position.set(0, 0.04, 0.145);
      core.scale.set(1.0, 1.0, 0.35);
      sk.bones[B.CHEST].add(core);
    }

    if (pal.isHero) {
      // Sleek twin shoulder fin badges + glowing spine energy strip bound to Chest bone
      const finMat = new T.MeshBasicMaterial({ color: pal.trim });
      const backStrip = new T.Mesh(new T.BoxGeometry(0.055, 0.24, 0.025), finMat);
      backStrip.position.set(0, 0.04, -0.14);
      sk.bones[B.CHEST].add(backStrip);
    }

    // Live THREE.SkeletonHelper so user can toggle X-ray bone visualization!
    const helper = new T.SkeletonHelper(mesh);
    helper.visible = !!_skeletonsVisible;
    if (helper.material) {
      helper.material.linewidth = 2;
      helper.material.depthTest = false;
      helper.material.transparent = true;
      helper.material.opacity = 0.92;
    }
    _skelHelpers.push(helper);

    return {
      g: root,
      root,
      mesh,
      bones: sk.bones,
      skeleton: sk.skeleton,
      restHipY: sk.restHipY,
      helper,
      phase: Math.random() * Math.PI * 2,
      kind: 'rigged'
    };
  }

  let _skeletonsVisible = false;
  function setSkeletonHelpersVisible(scene, flag) {
    _skeletonsVisible = !!flag;
    for (let i = 0; i < _skelHelpers.length; i++) {
      const h = _skelHelpers[i];
      if (scene && !h.parent) scene.add(h);
      h.visible = _skeletonsVisible;
    }
  }

  // Smooth multi-phase skeletal animation (walk/run/sprint/idle/jump/melee twist!)
  function animateSkinnedChar(rig, speed, dt, now, moving, airborne, swingT) {
    if (!rig || !rig.bones) return;
    const bn = rig.bones;
    const k = 1 - Math.exp(-14 * dt);
    const lerpR = (b, rx, ry, rz) => {
      b.rotation.x += (rx - b.rotation.x) * k;
      b.rotation.y += (ry - b.rotation.y) * k;
      b.rotation.z += (rz - b.rotation.z) * k;
    };

    const sw = swingT || 0;
    if (airborne) {
      bn[B.HIPS].position.y += (rig.restHipY + 0.04 - bn[B.HIPS].position.y) * k;
      lerpR(bn[B.SPINE], 0.14, 0, 0);
      lerpR(bn[B.CHEST], 0.12, 0, 0);
      lerpR(bn[B.HEAD], -0.14, 0, 0);
      lerpR(bn[B.L_THIGH], -0.58, 0, -0.06);
      lerpR(bn[B.L_SHIN],  0.75, 0, 0);
      lerpR(bn[B.R_THIGH],  0.22, 0, 0.06);
      lerpR(bn[B.R_SHIN],  0.55, 0, 0);
      lerpR(bn[B.L_ARM],  -0.55, 0, -0.28);
      lerpR(bn[B.L_FORE], -0.45, 0, 0);
      lerpR(bn[B.R_ARM],  -0.42, 0, 0.28);
      lerpR(bn[B.R_FORE], -0.45, 0, 0);
    } else if (moving && speed > 0.25) {
      const sprint = speed > 6.2;
      rig.phase += speed * dt * (sprint ? 2.15 : 1.85);
      const p = rig.phase;
      const amp = sprint ? 0.78 : Math.min(0.62, 0.22 + speed * 0.065);
      const bob = Math.abs(Math.sin(p)) * (sprint ? 0.075 : 0.042);

      bn[B.HIPS].position.y += (rig.restHipY + bob - bn[B.HIPS].position.y) * k;
      lerpR(bn[B.HIPS], 0, Math.sin(p) * 0.09, Math.cos(p) * 0.035);
      lerpR(bn[B.SPINE], sprint ? 0.18 : 0.06, -Math.sin(p) * 0.11, 0);
      lerpR(bn[B.CHEST], sprint ? 0.08 : 0.02, -Math.sin(p) * 0.14 + sw * 0.5, 0);
      lerpR(bn[B.HEAD], sprint ? -0.18 : -0.05, Math.sin(p) * 0.08, 0);

      const sL = Math.sin(p), sR = -sL;
      lerpR(bn[B.L_THIGH], sL * amp, 0, -0.02);
      lerpR(bn[B.L_SHIN],  Math.max(0, -Math.cos(p + 0.3)) * amp * 1.15 + 0.06, 0, 0);
      lerpR(bn[B.R_THIGH], sR * amp, 0, 0.02);
      lerpR(bn[B.R_SHIN],  Math.max(0, Math.cos(p + 0.3)) * amp * 1.15 + 0.06, 0, 0);

      lerpR(bn[B.L_ARM],  sR * amp * 0.85, 0, -0.09);
      lerpR(bn[B.L_FORE], -0.26 - Math.max(0, -sR) * (sprint ? 0.72 : 0.42), 0, 0);
      lerpR(bn[B.R_ARM],  sw > 0.05 ? -1.45 * Math.sin(sw * Math.PI) : sL * amp * 0.85, 0, 0.09);
      lerpR(bn[B.R_FORE], -0.26 - Math.max(0, -sL) * (sprint ? 0.72 : 0.42), 0, 0);
    } else {
      const br = Math.sin(now * 2.1 + rig.phase);
      bn[B.HIPS].position.y += (rig.restHipY + br * 0.012 - bn[B.HIPS].position.y) * k;
      lerpR(bn[B.HIPS], 0, 0, 0);
      lerpR(bn[B.SPINE], br * 0.018, 0, 0);
      lerpR(bn[B.CHEST], br * 0.024, sw * 0.6, 0);
      lerpR(bn[B.NECK], 0, Math.sin(now * 0.7 + rig.phase) * 0.09, 0);
      lerpR(bn[B.HEAD], -br * 0.018, Math.sin(now * 0.55 + rig.phase) * 0.14, 0);
      lerpR(bn[B.L_THIGH], -0.03, 0, -0.03);
      lerpR(bn[B.L_SHIN],   0.05, 0, 0);
      lerpR(bn[B.R_THIGH],  0.03, 0, 0.03);
      lerpR(bn[B.R_SHIN],   0.05, 0, 0);
      lerpR(bn[B.L_ARM],   0.04 + br * 0.02, 0, -0.11);
      lerpR(bn[B.L_FORE], -0.18, 0, 0);
      lerpR(bn[B.R_ARM],  sw > 0.05 ? -1.55 * Math.sin(sw * Math.PI) : 0.04 + br * 0.02, 0, 0.11);
      lerpR(bn[B.R_FORE], -0.18, 0, 0);
    }
  }

  // Spawn a squad of live patrolling TRUE SkinnedMesh characters around Grove St & Central Chowk!
  function spawnRiggedSquad(scene, surfaceInfoFn, ramps) {
    const squad = [];
    const getY = (x, z) => (typeof surfaceInfoFn === 'function' ? surfaceInfoFn(x, z, ramps).y : 0);
    const routes = [
      { preset: 'hero',     ax: 139.0, az: 63.0, bx: 126.0, bz: 63.0, speed: 1.9 },
      { preset: 'cyber',    ax: 141.0, az: 72.5, bx: 152.5, bz: 72.5, speed: 2.1 },
      { preset: 'enforcer', ax: 130.0, az: 68.0, bx: 140.5, bz: 68.0, speed: 1.7 },
      { preset: 'runner',   ax: -7.5,  az: 16.5, bx: 7.5,   bz: 16.5, speed: 2.6 },
      { preset: 'street',   ax: -10.0, az: 11.5, bx: -10.0, bz: 22.0, speed: 1.8 },
      { preset: 'cyber',    ax: 10.0,  az: 22.0, bx: 10.0,  bz: 11.5, speed: 2.0 }
    ];

    for (let i = 0; i < routes.length; i++) {
      const r = routes[i];
      const rig = createSkinnedCharacter(r.preset, { castShadow: false });
      const sy = getY(r.ax, r.az);
      rig.root.position.set(r.ax, sy, r.az);
      scene.add(rig.root);
      scene.add(rig.helper);
      squad.push({
        rig,
        ax: r.ax, az: r.az,
        bx: r.bx, bz: r.bz,
        x: r.ax, z: r.az,
        t: i * 0.17,
        dir: i % 2 === 0 ? 1 : -1,
        speed: r.speed
      });
    }
    return squad;
  }

  function updateRiggedSquad(squad, camX, camZ, dt, now, getY) {
    if (!squad || !squad.length) return;
    for (let i = 0; i < squad.length; i++) {
      const s = squad[i];
      const dxC = s.x - camX, dzC = s.z - camZ;
      const vis = (dxC * dxC + dzC * dzC) < 72 * 72;
      s.rig.root.visible = vis;
      if (s.rig.helper) s.rig.helper.visible = vis && _skeletonsVisible;
      if (!vis) continue;

      const dist = Math.hypot(s.bx - s.ax, s.bz - s.az) || 1;
      s.t += s.dir * (s.speed / dist) * dt;
      if (s.t >= 1) { s.t = 1; s.dir = -1; }
      else if (s.t <= 0) { s.t = 0; s.dir = 1; }

      const nx = s.ax + (s.bx - s.ax) * s.t;
      const nz = s.az + (s.bz - s.az) * s.t;
      const vx = nx - s.x, vz = nz - s.z;
      s.x = nx; s.z = nz;
      const ny = getY ? getY(s.x, s.z) : 0;
      s.rig.root.position.set(s.x, ny, s.z);
      if (Math.hypot(vx, vz) > 0.0001) {
        s.rig.root.rotation.y = Math.atan2(vx, vz);
      }
      animateSkinnedChar(s.rig, s.speed, dt, now + i * 0.6, true, false, 0);
    }
  }

  global.GaonRigged = {
    createSkinnedCharacter,
    animateSkinnedChar,
    spawnRiggedSquad,
    updateRiggedSquad,
    setSkeletonHelpersVisible,
    isSkeletonVisible: () => _skeletonsVisible,
    PRESETS
  };
})(window);
