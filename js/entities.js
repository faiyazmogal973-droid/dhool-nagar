'use strict';
(function (global) {
  const T = THREE;
  const Tex = global.GaonTextures;

  const VEHICLE_SPECS = {
    sedan:  { name: 'Premier Sedan',     halfW: 1.02, halfL: 2.24, hoodY: 0.98, roofY: 1.56, hoodZMin: 0.72, wheelR: 0.38, maxSpeed: 22.0, accel: 7.4,  brake: 16.5, turn: 1.95, drag: 0.48, mass: 1.3, maxHp: 150, isAuto: false },
    taxi:   { name: 'Kaali-Peeli Taxi',  halfW: 1.02, halfL: 2.22, hoodY: 0.98, roofY: 1.62, hoodZMin: 0.72, wheelR: 0.38, maxSpeed: 21.5, accel: 7.6,  brake: 16.5, turn: 2.02, drag: 0.48, mass: 1.3, maxHp: 160, isAuto: false },
    auto:   { name: 'Auto Rickshaw',     halfW: 0.84, halfL: 1.56, hoodY: 0.90, roofY: 1.84, hoodZMin: 0.55, wheelR: 0.34, maxSpeed: 13.5, accel: 5.8,  brake: 13.0, turn: 2.45, drag: 0.58, mass: 0.8, maxHp: 100, isAuto: true },
    jeep:   { name: 'Rancher SUV',       halfW: 1.08, halfL: 2.22, hoodY: 1.18, roofY: 1.94, hoodZMin: 0.62, wheelR: 0.45, maxSpeed: 23.0, accel: 7.2,  brake: 15.0, turn: 1.78, drag: 0.50, mass: 1.8, maxHp: 220, isAuto: false },
    sports: { name: 'Dhool GT',          halfW: 1.06, halfL: 2.34, hoodY: 0.84, roofY: 1.32, hoodZMin: 0.68, wheelR: 0.38, maxSpeed: 31.0, accel: 10.6, brake: 21.0, turn: 2.15, drag: 0.42, mass: 1.2, maxHp: 130, isAuto: false },
    police: { name: 'Nagar Police',      halfW: 1.06, halfL: 2.28, hoodY: 1.02, roofY: 1.62, hoodZMin: 0.68, wheelR: 0.38, maxSpeed: 26.0, accel: 9.0,  brake: 18.5, turn: 2.05, drag: 0.46, mass: 1.4, maxHp: 195, isAuto: false, isPolice: true },
    bike:   { name: 'Street Bullet',     halfW: 0.46, halfL: 1.18, hoodY: 0.82, roofY: 1.24, hoodZMin: 0.30, wheelR: 0.36, maxSpeed: 28.0, accel: 9.6,  brake: 17.5, turn: 2.25, drag: 0.45, mass: 0.6, maxHp: 90,  isAuto: false, isBike: true },
    bus:    { name: 'India Express Bus', halfW: 1.32, halfL: 4.35, hoodY: 1.35, roofY: 3.15, hoodZMin: 2.50, wheelR: 0.54, maxSpeed: 16.5, accel: 4.4,  brake: 11.0, turn: 1.25, drag: 0.52, mass: 3.6, maxHp: 420, isAuto: false, isHeavy: true },
    truck:  { name: 'Desi Cargo Truck',  halfW: 1.28, halfL: 3.95, hoodY: 1.48, roofY: 3.18, hoodZMin: 1.60, wheelR: 0.56, maxSpeed: 17.5, accel: 4.8,  brake: 11.5, turn: 1.32, drag: 0.50, mass: 3.2, maxHp: 380, isAuto: false, isHeavy: true },
    tanker: { name: 'War Tanker 6x6',    halfW: 1.38, halfL: 4.25, hoodY: 1.72, roofY: 3.82, hoodZMin: 1.75, wheelR: 0.60, maxSpeed: 18.5, accel: 5.4,  brake: 12.0, turn: 1.28, drag: 0.48, mass: 4.6, maxHp: 620, isAuto: false, isHeavy: true },
    monster:{ name: 'Beast Monster GT',  halfW: 1.42, halfL: 2.38, hoodY: 1.78, roofY: 2.52, hoodZMin: 0.65, wheelR: 0.76, maxSpeed: 29.0, accel: 11.2, brake: 19.5, turn: 1.98, drag: 0.43, mass: 2.6, maxHp: 360, isAuto: false, isHeavy: false },
    plane:  { name: 'Dhool Wing X1',     halfW: 1.45, halfL: 3.45, hoodY: 1.25, roofY: 2.15, hoodZMin: 1.20, wheelR: 0.36, maxSpeed: 58.0, accel: 20.0, brake: 18.0, turn: 1.55, drag: 0.25, mass: 2.0, maxHp: 280, isAuto: false, isPlane: true }
  };

  function makeContactShadow(w, l) {
    const m = new T.Mesh(
      new T.PlaneGeometry(w, l),
      new T.MeshBasicMaterial({ map: Tex.contactShadow(), transparent: true, depthWrite: false, opacity: 0.86 })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.035;
    return m;
  }

  // Parametric 3D cross-section loft builder for REAL sculpted automotive hulls!
  // Each station: { z, wBot, yBot, wMid, yMid, wBelt, yBelt, wTop, yTop }
  // Automatically builds compound-curved sides, tumblehome shoulders, rounded hood crown & smooth normals!
  // Nose faces STRICTLY +Z.
  function loftHull(stations) {
    const ringPts = 12; // vertices around each closed cross-section loop
    const positions = [];
    const uvs = [];
    const indices = [];

    for (let s = 0; s < stations.length; s++) {
      const st = stations[s];
      const { z, wBot, yBot, wMid, yMid, wBelt, yBelt, wTop, yTop } = st;
      // Slight rounded crown across roof/hood & belly underpan
      const crown = (yTop - yBelt) * 0.08 + 0.02;
      const ring = [
        [0,             yBot],
        [wBot * 0.72,   yBot],
        [wBot,          yBot + 0.04],
        [wMid,          yMid],
        [wBelt,         yBelt],
        [wTop,          yTop],
        [0,             yTop + crown],
        [-wTop,         yTop],
        [-wBelt,        yBelt],
        [-wMid,         yMid],
        [-wBot,         yBot + 0.04],
        [-wBot * 0.72,  yBot]
      ];
      const vCoord = s / Math.max(1, stations.length - 1);
      for (let k = 0; k < ringPts; k++) {
        positions.push(ring[k][0], ring[k][1], z);
        uvs.push(k / ringPts, vCoord);
      }
    }

    // Connect adjacent cross-sections (outward CCW winding!)
    for (let s = 0; s < stations.length - 1; s++) {
      const a0 = s * ringPts;
      const b0 = (s + 1) * ringPts;
      for (let k = 0; k < ringPts; k++) {
        const kn = (k + 1) % ringPts;
        indices.push(a0 + k, a0 + kn, b0 + kn);
        indices.push(a0 + k, b0 + kn, b0 + k);
      }
    }

    // Cap rear (s = 0) & front (s = last) with center fan vertex
    const rearCIdx = positions.length / 3;
    const s0 = stations[0];
    positions.push(0, (s0.yBot + s0.yTop) * 0.5, s0.z - 0.03);
    uvs.push(0.5, 0);
    for (let k = 0; k < ringPts; k++) {
      const kn = (k + 1) % ringPts;
      indices.push(rearCIdx, kn, k);
    }

    const last = stations.length - 1;
    const sl = stations[last];
    const frontCIdx = positions.length / 3;
    positions.push(0, (sl.yBot + sl.yTop) * 0.5, sl.z + 0.03);
    uvs.push(0.5, 1);
    const l0 = last * ringPts;
    for (let k = 0; k < ringPts; k++) {
      const kn = (k + 1) % ringPts;
      indices.push(frontCIdx, l0 + k, l0 + kn);
    }

    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  // Sculpted Lathe torso helper for natural athletic GTA San Andreas muscular silhouette
  function buildSculptedTorsoGeo() {
    const pts = [
      new T.Vector2(0.01, 0.82),
      new T.Vector2(0.195, 0.86), // athletic hips/pelvis
      new T.Vector2(0.208, 0.96), // iliac crest
      new T.Vector2(0.174, 1.12), // tighter athletic V-taper waist
      new T.Vector2(0.236, 1.31), // strong lats/ribcage flare
      new T.Vector2(0.268, 1.44), // broad muscular chest & pecs
      new T.Vector2(0.222, 1.53), // athletic trapezius slope
      new T.Vector2(0.095, 1.568),// neck base
      new T.Vector2(0.01, 1.58)
    ];
    const g = new T.LatheGeometry(pts, 20);
    g.scale(1.20, 1.0, 0.77);
    g.computeVertexNormals();
    return g;
  }

  // Shared sculpted 3D hero head (real 3D eyes, eyelids, eyebrows, nose bridge+tip+nostrils,
  // cheekbones, jawline, lips, ears & crisp fade haircut — faces STRICTLY +Z!)
  function buildDetailedHead(headGroup, matSkin, matFace, matHair, beard = true, isHero = true) {
    // Wrap skull inside un-rotated pivot so scale.x = width, scale.y = height, scale.z = depth (FIXES flat-face bug!)
    const cranium = new T.Group();
    cranium.scale.set(0.90, 1.07, 1.00);
    headGroup.add(cranium);

    const skull = new T.Mesh(new T.SphereGeometry(0.158, 24, 20), matFace);
    skull.rotation.y = -Math.PI / 2;
    skull.castShadow = skull.receiveShadow = true;
    cranium.add(skull);

    const p = (geo, mat, x, y, z, par = headGroup) => {
      const m = new T.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = m.receiveShadow = true;
      par.add(m);
      return m;
    };

    // Sculpted Jawline & Chin (contoured athletic jaw instead of bulky ball!)
    const jaw = p(new T.SphereGeometry(0.114, 16, 12), matSkin, 0, -0.078, 0.036);
    jaw.scale.set(0.92, 0.74, 0.94);
    const chin = p(new T.SphereGeometry(0.048, 12, 10), matSkin, 0, -0.128, 0.098);
    chin.scale.set(1.08, 0.78, 0.90);

    // Subtle 3D Cheekbones for strong face structure under golden/sunset light
    for (const sx of [-1, 1]) {
      const cheek = p(new T.SphereGeometry(0.056, 10, 8), matSkin, sx * 0.082, -0.022, 0.098);
      cheek.scale.set(1.0, 0.70, 0.78);
    }

    // Smooth Contoured 3D Brow Ridge (rounded capsule feel — zero blocky BoxGeometry!)
    const browRidge = p(new T.SphereGeometry(0.088, 16, 10), matSkin, 0, 0.050, 0.118);
    browRidge.scale.set(1.06, 0.18, 0.42);
    browRidge.rotation.x = 0.14;

    // 3D Expressive Almond Eyes (glossy sclera + warm dark iris + pupil + specular catchlight + blinking lids!)
    const matSclera = new T.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.18, metalness: 0.04 });
    const matIris = new T.MeshStandardMaterial({ color: 0x3b2212, roughness: 0.12, metalness: 0.08 });
    const matPupil = new T.MeshBasicMaterial({ color: 0x070505 });
    const matCatch = new T.MeshBasicMaterial({ color: 0xffffff });
    const eyelids = [];

    for (const sx of [-1, 1]) {
      const eyeG = new T.Group();
      eyeG.position.set(sx * 0.052, 0.022, 0.132);
      headGroup.add(eyeG);

      // Eyeball
      const sclera = new T.Mesh(new T.SphereGeometry(0.026, 12, 10), matSclera);
      sclera.scale.set(1.08, 0.74, 0.62);
      eyeG.add(sclera);

      const iris = new T.Mesh(new T.CircleGeometry(0.0135, 12), matIris);
      iris.position.set(0, 0.001, 0.0168);
      eyeG.add(iris);

      const pupil = new T.Mesh(new T.CircleGeometry(0.0068, 10), matPupil);
      pupil.position.set(0, 0.001, 0.0176);
      eyeG.add(pupil);

      const glint = new T.Mesh(new T.CircleGeometry(0.003, 8), matCatch);
      glint.position.set(0.004, 0.005, 0.0182);
      eyeG.add(glint);

      // Upper eyelid crease (also scales vertically during smooth natural blink!)
      const lid = new T.Mesh(new T.SphereGeometry(0.0285, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), matSkin);
      lid.scale.set(1.12, 0.80, 0.66);
      lid.rotation.x = -0.35;
      eyeG.add(lid);
      eyelids.push(lid);

      // Smoothly contoured angled 3D eyebrow
      const brow = p(new T.SphereGeometry(0.032, 10, 6), matHair, sx * 0.052, 0.056, 0.138);
      brow.scale.set(1.05, 0.24, 0.36);
      brow.rotation.z = sx < 0 ? -0.14 : 0.14;
      brow.rotation.y = sx < 0 ? 0.18 : -0.18;
    }

    // Realistic Sculpted 3D Nose (tapered rounded bridge + fleshy tip + nostrils — ZERO boxes!)
    const bridge = p(new T.CylinderGeometry(0.011, 0.016, 0.068, 10), matSkin, 0, 0.008, 0.146);
    bridge.scale.set(1.0, 1.0, 0.85);
    bridge.rotation.x = -0.24;
    const tip = p(new T.SphereGeometry(0.022, 12, 10), matSkin, 0, -0.026, 0.164);
    tip.scale.set(1.10, 0.86, 1.02);
    for (const sx of [-1, 1]) {
      p(new T.SphereGeometry(0.015, 8, 8), matSkin, sx * 0.019, -0.032, 0.151).scale.set(1.0, 0.78, 0.90);
    }

    // Natural Sculpted 3D Lips (upper + fuller lower lip with subtle smile contour)
    const matLip = new T.MeshStandardMaterial({ color: 0x563226, roughness: 0.44, metalness: 0.04 });
    const upperLip = p(new T.SphereGeometry(0.038, 12, 8), matLip, 0, -0.072, 0.132);
    upperLip.scale.set(1.15, 0.28, 0.48);
    const lowerLip = p(new T.SphereGeometry(0.036, 12, 8), matLip, 0, -0.088, 0.128);
    lowerLip.scale.set(1.06, 0.36, 0.52);

    // Smoothly contoured 3D Goatee & Mustache if bearded
    if (beard && isHero) {
      const stache = p(new T.SphereGeometry(0.042, 10, 6), matHair, 0, -0.056, 0.136);
      stache.scale.set(1.02, 0.22, 0.36);
      stache.rotation.x = 0.08;
      const goatee = p(new T.SphereGeometry(0.038, 10, 8), matHair, 0, -0.118, 0.114);
      goatee.scale.set(0.95, 0.65, 0.52);
    }

    // Sculpted 3D Ears (outer helix + inner shadow)
    const earInnerMat = new T.MeshStandardMaterial({ color: 0x4b2d1c, roughness: 0.72 });
    for (const sx of [-1, 1]) {
      const ear = p(new T.SphereGeometry(0.038, 10, 8), matSkin, sx * 0.144, -0.006, -0.008);
      ear.scale.set(0.42, 1.18, 0.78);
      p(new T.SphereGeometry(0.021, 8, 6), earInnerMat, sx * 0.150, -0.008, -0.004).scale.set(0.32, 0.85, 0.55);
    }

    // Crisp Low-Fade Haircut + Textured Crown Volume (hero)
    if (isHero) {
      const crown = p(new T.SphereGeometry(0.156, 20, 14, 0, Math.PI * 2, 0, 1.18), matHair, 0, 0.032, -0.008);
      crown.scale.set(0.91, 1.07, 1.01);
      // Tapered back-of-head hairline cap
      const backHair = p(new T.SphereGeometry(0.152, 16, 12, Math.PI * 0.55, Math.PI * 0.90, 0.35, 1.35), matHair, 0, 0.016, -0.026);
      backHair.scale.set(0.90, 1.02, 0.96);
      // Tapered curved sideburns
      for (const sx of [-1, 1]) {
        const sb = p(new T.CylinderGeometry(0.009, 0.006, 0.068, 8), matHair, sx * 0.131, 0.002, 0.048);
        sb.scale.set(0.85, 1.0, 1.45);
      }
    }

    return eyelids;
  }

  // Smooth rounded sneaker mesh (replaces blocky Minecraft box shoes!)
  function buildSneaker(parent, shoeMat, accentMat, soleMat) {
    const sg = new T.Group();
    sg.position.set(0, -0.785, 0.032);
    // Curved upper vamp + rounded toe box
    const upper = new T.Mesh(new T.SphereGeometry(0.072, 12, 10), shoeMat);
    upper.scale.set(0.95, 0.62, 1.85);
    upper.position.set(0, 0.008, 0.018);
    upper.castShadow = upper.receiveShadow = true;
    sg.add(upper);
    // Sculpted padded ankle collar
    const collar = new T.Mesh(new T.CylinderGeometry(0.064, 0.068, 0.088, 12), shoeMat);
    collar.position.set(0, 0.038, -0.025);
    sg.add(collar);
    // Side swoosh/stripe trim accent + tongue/lace patch + dark heel counter
    const stripe = new T.Mesh(new T.SphereGeometry(0.068, 10, 8), accentMat);
    stripe.scale.set(0.98, 0.24, 1.2);
    stripe.position.set(0, 0.006, 0.012);
    sg.add(stripe);
    const laces = new T.Mesh(new T.BoxGeometry(0.062, 0.022, 0.095), soleMat);
    laces.position.set(0, 0.036, 0.042);
    laces.rotation.x = 0.28;
    sg.add(laces);
    const heel = new T.Mesh(new T.SphereGeometry(0.060, 10, 8), accentMat);
    heel.scale.set(0.96, 0.72, 0.65);
    heel.position.set(0, 0.012, -0.058);
    sg.add(heel);
    // Rounded sculpted rubber sole (exact ground contact!)
    const sole = new T.Mesh(new T.CylinderGeometry(0.066, 0.070, 0.034, 14), soleMat);
    sole.scale.set(1.02, 1.0, 1.98);
    sole.position.set(0, -0.036, 0.022);
    sg.add(sole);
    parent.add(sg);
  }

  const sharedTorsoGeo = buildSculptedTorsoGeo();

  function createPerson(scene, opts = {}) {
    const {
      isCJ = false,
      shirt = 0xc8c4bc,
      pants = 0x263547,
      skin = isCJ ? 0x6b432b : 0xa4714f,
      hair = 0x14100d,
      shades = false,
      beard = true,
      policeCap = false,
      turban = null,
      showWeapons = false,
      jacket = null,
      bandana = null
    } = opts;

    const g = new T.Group();
    const torso = new T.Group();
    g.add(torso);
    g.add(makeContactShadow(1.26, 1.26));

    const matShirt = isCJ
      ? new T.MeshStandardMaterial({ map: Tex.cjTankTop(0xf4f2ec), roughness: 0.78, metalness: 0.02 })
      : new T.MeshStandardMaterial({ map: Tex.cloth(shirt, true), roughness: 0.84, metalness: 0.02 });
    const matPants = isCJ
      ? new T.MeshStandardMaterial({ map: Tex.denimJeans(0x233c5d), roughness: 0.88, metalness: 0.03 })
      : new T.MeshStandardMaterial({ map: Tex.cloth(pants, false), roughness: 0.9, metalness: 0.02 });
    const matSkin = new T.MeshStandardMaterial({ color: skin, roughness: 0.50, metalness: 0.04, emissive: new T.Color(skin), emissiveIntensity: 0.06 });
    const matFace = isCJ
      ? new T.MeshStandardMaterial({ map: Tex.cjFace(skin, beard), roughness: 0.48, emissive: new T.Color(0x523420), emissiveIntensity: 0.14 })
      : new T.MeshStandardMaterial({ map: Tex.face(skin, shades, beard), roughness: 0.52, emissive: new T.Color(skin), emissiveIntensity: 0.06 });
    const matHair = new T.MeshStandardMaterial({ color: hair, roughness: 0.84 });
    const matShoe = new T.MeshStandardMaterial({ color: isCJ ? 0xeae8e2 : 0x1c1d20, roughness: 0.48 });
    const matShoeTrim = new T.MeshStandardMaterial({ color: isCJ ? 0x1b1d22 : 0x3b4048, roughness: 0.52 });
    const matSole = new T.MeshStandardMaterial({ color: isCJ ? 0xd2cfc8 : 0xb8b5ae, roughness: 0.76 });
    const matBuckle = new T.MeshStandardMaterial({ color: 0xd4b254, metalness: 0.9, roughness: 0.22 });
    const matChain = new T.MeshStandardMaterial({ color: 0xdde2e8, metalness: 0.95, roughness: 0.14 });

    const part = (geo, mat, x, y, z, par = torso) => {
      const m = new T.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = m.receiveShadow = true;
      par.add(m);
      return m;
    };

    // Sculpted organic torso
    part(sharedTorsoGeo, matShirt, 0, 0, 0);

    // If CJ: sculpted muscular upper chest, collarbones, tank straps & silver chain resting cleanly!
    if (isCJ) {
      // Natural trapezius/shoulder upper chest skin (blends smoothly into neck & deltoids)
      const skinChest = part(new T.SphereGeometry(0.158, 18, 14), matSkin, 0, 1.462, 0.036);
      skinChest.scale.set(1.28, 0.68, 0.82);
      // Slight pectoral definition underneath white tank top
      for (const sx of [-0.088, 0.088]) {
        const pec = part(new T.SphereGeometry(0.102, 12, 10), matShirt, sx, 1.325, 0.115);
        pec.scale.set(1.06, 0.78, 0.52);
      }
      // Curved tank top shoulder straps hugging trapezius
      for (const sx of [-0.148, 0.148]) {
        const strap = part(new T.BoxGeometry(0.068, 0.18, 0.14), matShirt, sx, 1.48, 0.015);
        strap.rotation.z = sx < 0 ? 0.30 : -0.30;
        strap.rotation.x = 0.08;
      }
      // Silver chain & dog-tag lying neatly on upper chest
      const chain = part(new T.TorusGeometry(0.108, 0.0085, 8, 22), matChain, 0, 1.445, 0.052);
      chain.rotation.x = 1.08;
      part(new T.BoxGeometry(0.030, 0.044, 0.009), matChain, 0, 1.34, 0.175);
      // Optional toggleable Hero Aviator Sunglasses!
      var heroShades = new T.Group();
      const shFrame = new T.MeshStandardMaterial({ color: 0x111317, metalness: 0.9, roughness: 0.18 });
      const shLens = new T.MeshStandardMaterial({ color: 0x0b1118, metalness: 0.96, roughness: 0.08 });
      for (const sx of [-0.052, 0.052]) {
        const l = new T.Mesh(new T.BoxGeometry(0.068, 0.036, 0.016), shLens);
        l.position.set(sx, 0.022, 0.156); heroShades.add(l);
      }
      const br = new T.Mesh(new T.BoxGeometry(0.042, 0.010, 0.014), shFrame);
      br.position.set(0, 0.032, 0.158); heroShades.add(br);
      heroShades.visible = !!shades;
    }

    // Optional realistic open jacket lapels / vest / gang bandana for NPCs & Grove/Ballas!
    if (jacket && !isCJ) {
      const jkMat = new T.MeshStandardMaterial({ color: jacket, roughness: 0.72, metalness: 0.08 });
      for (const sx of [-0.155, 0.155]) {
        const flap = part(new T.BoxGeometry(0.14, 0.56, 0.24), jkMat, sx, 1.24, 0.02);
        flap.rotation.z = sx < 0 ? 0.06 : -0.06;
      }
      part(new T.BoxGeometry(0.46, 0.52, 0.10), jkMat, 0, 1.26, -0.14);
      part(new T.CylinderGeometry(0.115, 0.13, 0.085, 14), jkMat, 0, 1.54, 0);
    }
    if (bandana) {
      const bdMat = new T.MeshStandardMaterial({ color: bandana, roughness: 0.85 });
      part(new T.TorusGeometry(0.102, 0.022, 6, 14), bdMat, 0, 1.535, 0.01).rotation.x = Math.PI / 2;
      part(new T.ConeGeometry(0.065, 0.10, 4), bdMat, 0, 1.485, 0.105).rotation.x = Math.PI;
    }

    // Smooth hip pelvis bridge so thighs NEVER leave a hollow gap when running
    const pelvis = part(new T.SphereGeometry(0.195, 16, 12), matPants, 0, 0.84, 0);
    pelvis.scale.set(1.24, 0.58, 0.82);

    // Jeans waistband, leather belt, chrome buckle & belt loops
    const waist = part(new T.CylinderGeometry(0.198, 0.214, 0.175, 18), matPants, 0, 0.895, 0);
    waist.scale.set(1.18, 1, 0.78);
    const belt = part(new T.CylinderGeometry(0.205, 0.205, 0.054, 18), matShoeTrim, 0, 0.965, 0);
    belt.scale.set(1.19, 1, 0.79);
    part(new T.SphereGeometry(0.034, 10, 8), matBuckle, 0, 0.965, 0.162).scale.set(1.28, 0.90, 0.45);
    for (const bx of [-0.12, 0.12]) {
      part(new T.BoxGeometry(0.018, 0.072, 0.018), matPants, bx, 0.965, 0.156);
      part(new T.BoxGeometry(0.018, 0.072, 0.018), matPants, bx, 0.965, -0.152);
    }
    // Athletic Neck & collar
    part(new T.CylinderGeometry(0.072, 0.094, 0.17, 14), matSkin, 0, 1.575, 0.006);
    if (!isCJ) {
      part(new T.TorusGeometry(0.098, 0.022, 6, 14), matShirt, 0, 1.515, 0).rotation.x = Math.PI / 2;
    }

    // Sculpted Head facing +Z with real 3D eyes, eyelids, nose, lips, cheekbones, jaw & ears!
    const head = new T.Group();
    head.position.set(0, 1.755, 0.01);
    if (isCJ) head.scale.setScalar(1.06);
    torso.add(head);

    let eyelids = [];
    if (isCJ) {
      eyelids = buildDetailedHead(head, matSkin, matFace, matHair, beard, true);
      if (typeof heroShades !== 'undefined') head.add(heroShades);
    } else {
      // Upgrade ALL NPCs, Police & Gangs to sculpted realistic 3D heads!
      eyelids = buildDetailedHead(head, matSkin, matFace, matHair, beard && !shades, false);
      if (shades) {
        const shLens = new T.MeshStandardMaterial({ color: 0x0b1118, metalness: 0.92, roughness: 0.1 });
        for (const sx of [-0.052, 0.052]) {
          part(new T.BoxGeometry(0.064, 0.032, 0.014), shLens, sx, 0.022, 0.153, head);
        }
        part(new T.BoxGeometry(0.038, 0.010, 0.012), shLens, 0, 0.030, 0.155, head);
      }
    }

    if (policeCap) {
      const capMat = new T.MeshStandardMaterial({ color: 0x1b2740, roughness: 0.54 });
      part(new T.CylinderGeometry(0.18, 0.158, 0.105, 16), capMat, 0, 0.13, 0, head).scale.set(0.94, 1, 1.04);
      part(new T.CylinderGeometry(0.148, 0.148, 0.02, 14, 1, false, -0.9, 1.8), matShoeTrim, 0, 0.08, 0.08, head);
      part(new T.SphereGeometry(0.028, 6, 6), matBuckle, 0, 0.13, 0.168, head);
    } else if (turban) {
      const tMat = new T.MeshStandardMaterial({ color: turban, roughness: 0.85 });
      part(new T.TorusGeometry(0.145, 0.066, 10, 18), tMat, 0, 0.09, 0, head).rotation.x = Math.PI / 2;
      part(new T.SphereGeometry(0.138, 12, 8), tMat, 0, 0.13, 0, head);
    } else if (!isCJ) {
      const hCap = part(new T.SphereGeometry(0.166, 16, 12, 0, Math.PI * 2, 0, 1.48), matHair, 0, 0.026, -0.02, head);
      hCap.scale.set(0.92, 1.04, 1.02);
    }

    // Articulated muscular limbs with separate thigh/knee/shin & shoulder/bicep/elbow/forearm pivots!
    const limbs = [];
    const knees = [];
    const elbows = [];
    const armMatTop = isCJ ? matSkin : matShirt;
    for (const sx of [-0.125, 0.125]) {
      const hip = new T.Group();
      hip.position.set(sx, 0.84, 0);
      torso.add(hip);
      // Baggy athletic thigh
      part(new T.CylinderGeometry(isCJ ? 0.106 : 0.096, isCJ ? 0.088 : 0.076, 0.42, 14), matPants, 0, -0.20, 0, hip);
      const knee = new T.Group();
      knee.position.set(0, -0.40, 0);
      hip.add(knee);
      part(new T.SphereGeometry(isCJ ? 0.086 : 0.076, 10, 10), matPants, 0, 0, 0, knee);
      // Tapered calf pant leg
      part(new T.CylinderGeometry(isCJ ? 0.082 : 0.072, isCJ ? 0.070 : 0.058, 0.36, 14), matPants, 0, -0.18, 0, knee);
      // Sculpted rounded sneaker (NO blocky Minecraft boxes!)
      buildSneaker(knee, matShoe, matShoeTrim, matSole);
      // Offset buildSneaker cleanly relative to knee (-0.40 -> -0.385)
      knee.children[knee.children.length - 1].position.y = -0.385;
      limbs.push(hip);
      knees.push(knee);
    }

    for (const sx of [-0.305, 0.305]) {
      const sh = new T.Group();
      sh.position.set(sx, 1.43, 0);
      torso.add(sh);
      // Defined deltoid shoulder cap & muscular bicep!
      part(new T.SphereGeometry(isCJ ? 0.098 : 0.084, 12, 10), armMatTop, 0, 0.01, 0, sh);
      part(new T.CylinderGeometry(isCJ ? 0.088 : 0.074, isCJ ? 0.072 : 0.060, 0.25, 12), armMatTop, 0, -0.14, 0, sh);
      const elbow = new T.Group();
      elbow.position.set(0, -0.26, 0);
      sh.add(elbow);
      part(new T.SphereGeometry(isCJ ? 0.064 : 0.056, 10, 8), matSkin, 0, 0, 0, elbow);
      // Sculpted forearm
      part(new T.CylinderGeometry(isCJ ? 0.064 : 0.055, isCJ ? 0.048 : 0.043, 0.25, 12), matSkin, 0, -0.13, 0, elbow);
      // Watch on CJ's left wrist!
      if (isCJ && sx < 0) {
        part(new T.CylinderGeometry(0.052, 0.052, 0.028, 12), matChain, 0, -0.215, 0, elbow);
      }
      // Sculpted palm + thumb (natural hand silhouette!)
      const palm = part(new T.SphereGeometry(0.052, 10, 8), matSkin, 0, -0.275, 0.008, elbow);
      palm.scale.set(0.76, 1.25, 0.98);
      part(new T.SphereGeometry(0.022, 6, 6), matSkin, sx < 0 ? 0.032 : -0.032, -0.265, 0.042, elbow);
      limbs.push(sh);
      elbows.push(elbow);
    }

    const weaponMeshes = {};
    if (showWeapons) {
      const gunMetal = new T.MeshStandardMaterial({ color: 0x1c1f24, metalness: 0.88, roughness: 0.26 });
      const gunWood = new T.MeshStandardMaterial({ color: 0x5c3318, roughness: 0.72 });

      const pistol = new T.Group();
      pistol.position.set(0, -0.26, 0.08);
      part(new T.BoxGeometry(0.042, 0.066, 0.25), gunMetal, 0, 0.02, 0.09, pistol);
      part(new T.BoxGeometry(0.038, 0.11, 0.062), gunMetal, 0, -0.05, -0.02, pistol).rotation.x = 0.24;
      pistol.visible = false;
      elbows[1].add(pistol);
      weaponMeshes.pistol = pistol;

      const shotgun = new T.Group();
      shotgun.position.set(0, -0.26, 0.14);
      part(new T.CylinderGeometry(0.022, 0.022, 0.58, 10), gunMetal, 0, 0.03, 0.19, shotgun).rotation.x = Math.PI / 2;
      part(new T.BoxGeometry(0.052, 0.074, 0.29), gunWood, 0, -0.01, -0.08, shotgun);
      part(new T.CylinderGeometry(0.027, 0.027, 0.17, 10), gunWood, 0, -0.005, 0.16, shotgun).rotation.x = Math.PI / 2;
      shotgun.visible = false;
      elbows[1].add(shotgun);
      weaponMeshes.shotgun = shotgun;

      const rifle = new T.Group();
      rifle.position.set(0, -0.26, 0.14);
      part(new T.BoxGeometry(0.048, 0.072, 0.34), gunMetal, 0, 0.02, 0.08, rifle);
      part(new T.CylinderGeometry(0.017, 0.017, 0.35, 10), gunMetal, 0, 0.03, 0.38, rifle).rotation.x = Math.PI / 2;
      // Classic curved AK-47 banana magazine!
      part(new T.CylinderGeometry(0.024, 0.022, 0.18, 8), gunMetal, 0, -0.085, 0.115, rifle).rotation.x = -0.34;
      part(new T.BoxGeometry(0.048, 0.08, 0.23), gunWood, 0, -0.01, -0.14, rifle);
      rifle.visible = false;
      elbows[1].add(rifle);
      weaponMeshes.rifle = rifle;

      // v10.0 Ornate Gold & Silver Longsword + Dual Jagged Assassin Blades!
      if (global.GaonEpic) {
        const lSword = global.GaonEpic.buildOrnateLongsword(0.95);
        lSword.position.set(0, -0.28, 0.06);
        lSword.rotation.x = Math.PI * 0.42;
        lSword.visible = false;
        elbows[1].add(lSword);
        weaponMeshes.longsword = lSword;

        const dGrp = new T.Group();
        const jR = global.GaonEpic.buildJaggedBlade(0.92);
        jR.position.set(0, -0.28, 0.05);
        jR.rotation.x = Math.PI * 0.44;
        dGrp.add(jR);
        dGrp.visible = false;
        elbows[1].add(dGrp);
        weaponMeshes.dualblades = dGrp;
      }
    }

    scene.add(g);
    return { g, torso, head, limbs, knees, elbows, eyelids, weaponMeshes, shadesObj: isCJ ? heroShades : null, phase: 0, aimTimer: 0 };
  }

  function setPersonWeapon(p, weaponId) {
    if (!p.weaponMeshes) return;
    for (const k of Object.keys(p.weaponMeshes)) p.weaponMeshes[k].visible = k === weaponId;
  }

  // Fluid GTA San Andreas CJ locomotion (hip twist, knee/elbow bends, shoulder swagger, aim recoil!)
  function animatePerson(p, speed, dt, now, moving, firing = false, airborne = false, sitting = false, turnLean = 0) {
    if (firing) p.aimTimer = 0.28;
    else p.aimTimer = Math.max(0, p.aimTimer - dt);
    const hasJoints = p.knees && p.elbows;

    if (sitting) {
      p.limbs[0].rotation.x = -1.35; p.limbs[1].rotation.x = -1.35;
      p.limbs[2].rotation.x = -0.68; p.limbs[3].rotation.x = -0.68;
      if (hasJoints) {
        p.knees[0].rotation.x = 1.25; p.knees[1].rotation.x = 1.25;
        p.elbows[0].rotation.x = -0.5; p.elbows[1].rotation.x = -0.5;
      }
      p.torso.position.y = -0.34;
      p.torso.rotation.x = 0.06;
      p.torso.rotation.y = 0;
      p.torso.rotation.z = turnLean * 0.2;
      return;
    }

    if (airborne) {
      p.limbs[0].rotation.x = -0.48; p.limbs[1].rotation.x = 0.32;
      p.limbs[2].rotation.x = -0.58; if (p.aimTimer <= 0) p.limbs[3].rotation.x = -0.46;
      if (hasJoints) {
        p.knees[0].rotation.x = 0.52; p.knees[1].rotation.x = 0.22;
        p.elbows[0].rotation.x = -0.55; if (p.aimTimer <= 0) p.elbows[1].rotation.x = -0.45;
      }
      p.torso.rotation.x = 0.12;
      p.torso.rotation.z = 0;
    } else if (moving && speed > 0.2) {
      const sprint = speed > 6.0;
      p.phase += speed * dt * (sprint ? 2.4 : 2.1);
      const amp = Math.min(sprint ? 1.0 : 0.78, 0.22 + speed * 0.084);
      const s = Math.sin(p.phase) * amp;
      p.limbs[0].rotation.x = s; p.limbs[1].rotation.x = -s;
      p.limbs[2].rotation.x = -s * (sprint ? 0.88 : 0.68);
      if (p.aimTimer <= 0) p.limbs[3].rotation.x = s * (sprint ? 0.88 : 0.68);
      if (hasJoints) {
        // Real human knee bend on backswing & natural forward elbow flex!
        p.knees[0].rotation.x = Math.max(0.06, Math.sin(p.phase + 0.85) * (sprint ? 1.05 : 0.68));
        p.knees[1].rotation.x = Math.max(0.06, Math.sin(p.phase + Math.PI + 0.85) * (sprint ? 1.05 : 0.68));
        p.elbows[0].rotation.x = -(sprint ? 0.98 : 0.34) - Math.max(0, -s * 0.35);
        if (p.aimTimer <= 0) p.elbows[1].rotation.x = -(sprint ? 0.98 : 0.34) - Math.max(0, s * 0.35);
      }
      p.torso.position.y = Math.abs(Math.sin(p.phase)) * (sprint ? 0.068 : 0.044);
      p.torso.rotation.x = Math.min(0.24, speed * (sprint ? 0.028 : 0.018));
      p.torso.rotation.y = Math.sin(p.phase) * (sprint ? 0.14 : 0.09); // authentic CJ swagger twist!
      p.torso.rotation.z += (turnLean * 0.12 - p.torso.rotation.z) * Math.min(1, dt * 10);
      p.head.rotation.y = -Math.sin(p.phase) * 0.06;
    } else {
      const damp = Math.min(1, dt * 10);
      for (let i = 0; i < 4; i++) {
        if (i === 3 && p.aimTimer > 0) continue;
        p.limbs[i].rotation.x += (0 - p.limbs[i].rotation.x) * damp;
      }
      if (hasJoints) {
        p.knees[0].rotation.x += (0.04 - p.knees[0].rotation.x) * damp;
        p.knees[1].rotation.x += (0.04 - p.knees[1].rotation.x) * damp;
        p.elbows[0].rotation.x += (-0.18 - p.elbows[0].rotation.x) * damp;
        if (p.aimTimer <= 0) p.elbows[1].rotation.x += (-0.18 - p.elbows[1].rotation.x) * damp;
      }
      p.torso.position.y += (Math.sin(now * 2.1) * 0.012 - p.torso.position.y) * damp;
      p.torso.rotation.x += (0 - p.torso.rotation.x) * damp;
      p.torso.rotation.y += (0.06 * Math.sin(now * 0.6) - p.torso.rotation.y) * damp;
      p.torso.rotation.z += (0 - p.torso.rotation.z) * damp;
      p.head.rotation.y = Math.sin(now * 0.75) * 0.11;
    }

    if (p.aimTimer > 0) {
      const kick = Math.sin(p.aimTimer * 36) * 0.14;
      p.limbs[3].rotation.x = -Math.PI * 0.48 - Math.max(0, kick);
      if (hasJoints) p.elbows[1].rotation.x = -0.06;
    }

    // Smooth natural eye blink every ~4 seconds (looks super alive in Front/Face Cam!)
    if (p.eyelids && p.eyelids.length) {
      const bCycle = now % 4.2;
      const blinkAmt = bCycle > 4.02 ? Math.sin(((bCycle - 4.02) / 0.18) * Math.PI) : 0;
      const lidRot = -0.35 + blinkAmt * 1.15;
      for (const lid of p.eyelids) lid.rotation.x = lidRot;
    }
  }

  // Shared low-overhead materials for detailed GTA V alloy wheels & brakes
  const _wheelBarrelMat = new T.MeshStandardMaterial({ color: 0x16181c, roughness: 0.58, metalness: 0.45 });
  const _brakeRotorMat  = new T.MeshStandardMaterial({ color: 0x8e959e, roughness: 0.34, metalness: 0.88 });
  const _lugMat         = new T.MeshStandardMaterial({ color: 0xe6e8ec, roughness: 0.16, metalness: 0.96 });

  function makeWheel(r, w, tireMat, rimMat, caliperMat) {
    const spin = new T.Group();
    // Main vulcanized rubber tire tread
    const tire = new T.Mesh(new T.CylinderGeometry(r, r, w, 24), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    spin.add(tire);
    // Rounded sidewall shoulder lips (gives realistic bulbous radial tire silhouette!)
    const wallR = r * 0.84;
    const lipGeo = new T.TorusGeometry(wallR, r * 0.145, 7, 22);
    for (const sx of [-w * 0.41, w * 0.41]) {
      const lip = new T.Mesh(lipGeo, tireMat);
      lip.rotation.y = Math.PI / 2;
      lip.position.x = sx;
      spin.add(lip);
    }
    // Deep-dish inner barrel
    const inner = new T.Mesh(new T.CylinderGeometry(r * 0.70, r * 0.70, w + 0.010, 18), _wheelBarrelMat);
    inner.rotation.z = Math.PI / 2;
    spin.add(inner);
    // Brushed metallic brake rotor disc inside wheel
    const rotor = new T.Mesh(new T.CylinderGeometry(r * 0.52, r * 0.52, w * 0.45, 16), _brakeRotorMat);
    rotor.rotation.z = Math.PI / 2;
    spin.add(rotor);
    // Painted brake caliper peeking through alloy spokes!
    if (caliperMat) {
      const cal = new T.Mesh(new T.BoxGeometry(w * 0.78, r * 0.34, r * 0.24), caliperMat);
      cal.position.set(0, r * 0.08, r * 0.38);
      spin.add(cal);
    }
    // Machined outer rim lip ring
    const outerLip = new T.Mesh(new T.TorusGeometry(r * 0.675, r * 0.042, 6, 20), rimMat);
    outerLip.rotation.y = Math.PI / 2;
    outerLip.position.x = w * 0.46;
    spin.add(outerLip);
    const outerLip2 = outerLip.clone();
    outerLip2.position.x = -w * 0.46;
    spin.add(outerLip2);
    // 6-spoke split beveled alloy design + lug cap
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const sp = new T.Mesh(new T.BoxGeometry(w + 0.024, r * 0.56, r * 0.095), rimMat);
      sp.position.set(0, Math.cos(ang) * r * 0.34, Math.sin(ang) * r * 0.34);
      sp.rotation.x = -ang;
      spin.add(sp);
    }
    const hub = new T.Mesh(new T.CylinderGeometry(r * 0.20, r * 0.20, w + 0.036, 12), rimMat);
    hub.rotation.z = Math.PI / 2;
    spin.add(hub);
    const cap = new T.Mesh(new T.CylinderGeometry(r * 0.10, r * 0.10, w + 0.044, 10), _lugMat);
    cap.rotation.z = Math.PI / 2;
    spin.add(cap);
    spin.userData.rimMat = rimMat;
    return spin;
  }

  let plateCounter = 1001;
  const paintMaterials = [];
  let _sharedVehMats = null;
  function getSharedVehMats() {
    if (_sharedVehMats) return _sharedVehMats;
    const tirePBR = Tex.tireTreadPBR();
    _sharedVehMats = {
      trim:       new T.MeshStandardMaterial({ color: 0x14161a, roughness: 0.64, metalness: 0.30 }),
      carbonMat:  new T.MeshStandardMaterial({ color: 0x1a1c21, roughness: 0.34, metalness: 0.55 }),
      grilleMat:  new T.MeshStandardMaterial({ color: 0x0d0f13, roughness: 0.78, metalness: 0.48 }),
      chrome:     new T.MeshStandardMaterial({ color: 0xe6eaf0, roughness: 0.08, metalness: 0.98, envMapIntensity: 1.9 }),
      glass:      new T.MeshStandardMaterial({ color: 0x0d1924, roughness: 0.05, metalness: 0.92, envMapIntensity: 2.0, transparent: true, opacity: 0.74 }),
      tireMat:    new T.MeshStandardMaterial({ map: tirePBR.map, normalMap: tirePBR.normalMap, normalScale: new T.Vector2(0.85, 0.85), roughness: 0.88 }),
      calRed:     new T.MeshStandardMaterial({ color: 0xd92626, roughness: 0.28, metalness: 0.35 }),
      calGold:    new T.MeshStandardMaterial({ color: 0xd4a428, roughness: 0.32, metalness: 0.4 }),
      calGrey:    new T.MeshStandardMaterial({ color: 0x5c6470, roughness: 0.4, metalness: 0.5 }),
      drlMat:     new T.MeshBasicMaterial({ color: 0xf0f8ff }),
      seatMat:    new T.MeshStandardMaterial({ color: 0x1c1d22, roughness: 0.86 }),
      seatRed:    new T.MeshStandardMaterial({ color: 0x8f2222, roughness: 0.78 }),
      seatTan:    new T.MeshStandardMaterial({ color: 0x5c4a38, roughness: 0.78 }),
      dashCyan:   new T.MeshBasicMaterial({ color: 0x38bdf8 }),
      dashYellow: new T.MeshBasicMaterial({ color: 0xfde047 }),
      driverMat:  new T.MeshStandardMaterial({ color: 0x3b4049, roughness: 0.84 }),
      driverSkin: new T.MeshStandardMaterial({ color: 0x94684b, roughness: 0.7 }),
      bikeStripe: new T.MeshStandardMaterial({ color: 0xefe8d5, roughness: 0.4 }),
      plateMat:   new T.MeshStandardMaterial({ map: Tex.licensePlate('DN 01 A 47'), roughness: 0.42 })
    };
    return _sharedVehMats;
  }

  let _useClearcoat = false;
  function setVehicleClearcoat(enabled) {
    _useClearcoat = !!enabled;
    for (const m of paintMaterials) {
      if ('clearcoat' in m) {
        m.clearcoat = enabled ? 0.92 : 0.0;
        m.clearcoatRoughness = 0.07;
      }
      m.envMapIntensity = enabled ? 1.85 : 1.15;
    }
  }

  function createVehicle(scene, type = 'sedan', colorHex = null) {
    const spec = VEHICLE_SPECS[type] || VEHICLE_SPECS.sedan;
    const root = new T.Group();
    const body = new T.Group();
    root.add(body);
    root.add(makeContactShadow(spec.halfW * 2.65, spec.halfL * 2.55));

    // Realistic muted automotive paint colors (NO toy primaries!)
    const defaultColors = {
      sedan:  0x8e867c, // warm silver taupe
      taxi:   0x16181c, // classic Mumbai Kaali-Peeli black body + yellow top
      auto:   0x1c5135, // realistic muted dark green
      jeep:   0x454e46, // olive charcoal metallic
      sports: 0x8f2222, // deep metallic crimson
      police: 0x16191e, // deep cruiser black
      bike:   0x1d2633, // Royal cruiser gunmetal blue
      bus:    0xb8382c, // BEST/India Express muted red-cream
      truck:  0xd48e24, // Indian Highway Tata-style ochre gold
      tanker: 0x6b4226, // Rusty Desert-Camo War Tanker
      monster:0x7c221b, // Weathered Red-Black Monster Muscle
      plane:  0xf2ede2  // classic ivory stunt-plane fuselage
    };
    const paintColor = colorHex != null ? colorHex : defaultColors[type];
    const baseHexColor = new T.Color(paintColor);

    const paint = new T.MeshStandardMaterial({
      color: paintColor,
      roughness: 0.22,
      metalness: 0.68,
      envMapIntensity: _useClearcoat ? 1.85 : 1.15
    });
    paintMaterials.push(paint);

    const sm = getSharedVehMats();
    const trim = sm.trim;
    const carbonMat = sm.carbonMat;
    const grilleMat = sm.grilleMat;
    const chrome = sm.chrome;
    const rimMat = new T.MeshStandardMaterial({ color: 0xe0e5ec, roughness: 0.14, metalness: 0.94, envMapIntensity: 1.65 });
    const glass = sm.glass;
    const tireMat = sm.tireMat;
    const caliperMat = type === 'sports' ? sm.calRed : (type === 'police' || type === 'jeep') ? sm.calGold : sm.calGrey;
    const headMat = new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3d8, emissiveIntensity: 0.55, roughness: 0.06, metalness: 0.2 });
    const drlMat  = sm.drlMat;
    const tailMat = new T.MeshStandardMaterial({ color: 0x8a1010, emissive: 0xff2014, emissiveIntensity: 0.58, roughness: 0.12 });
    const revMat  = new T.MeshStandardMaterial({ color: 0xd8dce0, emissive: 0xffffff, emissiveIntensity: 0.0, roughness: 0.15 });
    const plateMat = sm.plateMat;
    plateCounter++;

    const shadowMeshes = [];
    const part = (geo, mat, x, y, z, par = body) => {
      const m = new T.Mesh(geo, mat);
      m.position.set(x, y, z);
      const isOuterShadow = (par === body) && (mat === paint || mat === glass || mat === trim);
      m.castShadow = isOuterShadow;
      m.receiveShadow = (par === body);
      if (isOuterShadow) shadowMeshes.push(m);
      par.add(m);
      return m;
    };

    const steerPivots = [];
    const wheelSpinners = [];
    let sirenRed = null, sirenBlue = null, propSpinner = null;

    // Detailed GTA V Interior: two-tone bucket seats, center console, dash cowl, digital gauge & steering wheel
    const interior = new T.Group();
    const seatMat = sm.seatMat;
    const seatAccent = type === 'sports' ? sm.seatRed : sm.seatTan;
    const dashGlow = type === 'sports' ? sm.dashCyan : sm.dashYellow;
    const driverMat = sm.driverMat;
    const driverHead = new T.Group();
    const driverDefaultBodyMat = driverMat;
    const driverDefaultHeadMat = type === 'bike' ? new T.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.25 }) : sm.driverSkin;
    const driverDefaultHairMat = sm.trim;
    const driverDefaultAccentMat = type === 'sports' ? sm.seatRed : sm.seatTan;
    const driverDefaultVisorMat = sm.trim;
    const driverRefs = { bodyMeshes: [], headMesh: null, neckMesh: null, hairMesh: null, visorMesh: null, accentMesh: null, armMeshes: [], handMeshes: [], legMeshes: [], earMeshes: [], flame: null };
    const buildDriverRig = (x, torsoY, z, opts = {}) => {
      const parent = opts.parent || driverHead;
      const headScale = opts.headScale || 1.0;
      const leanX = opts.leanX || 0;
      const armReach = opts.armReach || 0.34;
      const armDown = opts.armDown || -0.14;
      const showLegs = !!opts.showLegs;
      const wideScale = opts.wideScale || 1.0;
      const torsoMat = opts.bodyMat || driverDefaultBodyMat;
      const headMat = opts.headMat || driverDefaultHeadMat;
      const grp = new T.Group();
      grp.position.set(x, torsoY, z);
      grp.rotation.x = leanX;
      // Sculpted torso + broad shoulders + chest accent badge/collar
      const torso = new T.Mesh(new T.CylinderGeometry(0.165 * wideScale, 0.145 * wideScale, 0.38, 10), torsoMat);
      torso.scale.set(1.16, 1.0, 0.78);
      grp.add(torso);
      driverRefs.bodyMeshes.push(torso);
      const shoulders = new T.Mesh(new T.CylinderGeometry(0.088 * wideScale, 0.088 * wideScale, 0.38 * wideScale, 8), torsoMat);
      shoulders.rotation.z = Math.PI / 2;
      shoulders.position.set(0, 0.15, 0);
      grp.add(shoulders);
      driverRefs.bodyMeshes.push(shoulders);
      const accent = new T.Mesh(new T.BoxGeometry(0.18 * wideScale, 0.14, 0.045), driverDefaultAccentMat);
      accent.position.set(0, 0.07, 0.12);
      grp.add(accent);
      driverRefs.accentMesh = accent;
      // Neck (matches skin or suit!)
      const neck = new T.Mesh(new T.CylinderGeometry(0.056 * headScale, 0.064 * headScale, 0.08, 8), headMat);
      neck.position.set(0, 0.21, 0);
      grp.add(neck);
      driverRefs.neckMesh = neck;
      // Sculpted head + hair cap / hood + optional glowing visor/eye slit + panther ears!
      const headY = 0.26 + 0.115 * headScale;
      const headM = new T.Mesh(new T.SphereGeometry(0.122 * headScale, 12, 10), headMat);
      headM.scale.set(0.92, 1.05, 0.96);
      headM.position.set(0, headY, 0.01);
      grp.add(headM);
      driverRefs.headMesh = headM;
      const hair = new T.Mesh(new T.SphereGeometry(0.128 * headScale, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), driverDefaultHairMat);
      hair.position.set(0, headY + 0.02 * headScale, -0.012 * headScale);
      grp.add(hair);
      driverRefs.hairMesh = hair;
      const visor = new T.Mesh(new T.BoxGeometry(0.155 * headScale, 0.036 * headScale, 0.045 * headScale), driverDefaultVisorMat);
      visor.position.set(0, headY + 0.012 * headScale, 0.105 * headScale);
      visor.visible = false;
      grp.add(visor);
      driverRefs.visorMesh = visor;
      // Pointed mask ears (Panther!) hidden unless hero uses them
      for (const sx of [-1, 1]) {
        const ear = new T.Mesh(new T.ConeGeometry(0.028 * headScale, 0.075 * headScale, 5), headMat);
        ear.position.set(sx * 0.068 * headScale, headY + 0.11 * headScale, 0.005);
        ear.rotation.z = -sx * 0.22;
        ear.visible = false;
        grp.add(ear);
        driverRefs.earMeshes.push(ear);
      }
      // Forward-reaching arms gripping wheel/handlebars!
      for (const sx of [-1, 1]) {
        const arm = new T.Mesh(new T.CylinderGeometry(0.048, 0.040, armReach, 7), torsoMat);
        arm.rotation.x = Math.PI * 0.5 + armDown;
        arm.rotation.z = -sx * 0.18;
        arm.position.set(sx * 0.175 * wideScale, 0.08, armReach * 0.42);
        grp.add(arm);
        driverRefs.bodyMeshes.push(arm);
        driverRefs.armMeshes.push(arm);
        const hand = new T.Mesh(new T.SphereGeometry(0.040, 7, 7), headMat);
        hand.position.set(sx * 0.15 * wideScale, 0.08 - Math.sin(armDown) * armReach * 0.45, armReach * 0.86);
        grp.add(hand);
        driverRefs.handMeshes.push(hand);
        if (showLegs) {
          const leg = new T.Mesh(new T.CylinderGeometry(0.068, 0.056, 0.36, 7), torsoMat);
          leg.rotation.x = 0.88;
          leg.rotation.z = sx * 0.16;
          leg.position.set(sx * 0.145, -0.22, 0.16);
          grp.add(leg);
          driverRefs.legMeshes.push(leg);
        }
      }
      if (opts.withFlame) {
        const fl = new T.Mesh(
          new T.ConeGeometry(0.14 * headScale, 0.30 * headScale, 7),
          new T.MeshBasicMaterial({ color: 0xff6a18, transparent: true, opacity: 0.86 })
        );
        fl.position.set(0, headY + 0.18 * headScale, 0);
        fl.visible = false;
        grp.add(fl);
        driverRefs.flame = fl;
      }
      parent.add(grp);
      return grp;
    };
    let driverBodyMesh = null, driverHeadMesh = null;
    let driverFlame = null;
    if (type !== 'auto' && type !== 'bike' && type !== 'bus' && type !== 'truck' && type !== 'tanker' && type !== 'monster' && type !== 'plane') {
      // Rear bench & front sport seats
      part(new T.BoxGeometry(1.38, 0.28, 0.56), seatMat, 0, 0.76, -0.78, interior);
      part(new T.BoxGeometry(1.38, 0.44, 0.16), seatMat, 0, 0.98, -1.00, interior);
      for (const sx of [-0.36, 0.36]) {
        part(new T.BoxGeometry(0.46, 0.22, 0.48), seatMat, sx, 0.74, -0.02, interior);
        part(new T.BoxGeometry(0.44, 0.50, 0.14), seatAccent, sx, 1.00, -0.22, interior).rotation.x = -0.18;
        part(new T.BoxGeometry(0.24, 0.14, 0.12), seatMat, sx, 1.28, -0.27, interior); // headrest
      }
      // Center console tunnel + dashboard + glowing digital speedo cluster!
      part(new T.BoxGeometry(0.22, 0.32, 0.92), trim, 0, 0.78, 0.20, interior);
      part(new T.BoxGeometry(1.42, 0.20, 0.42), seatMat, 0, 0.92, 0.62, interior);
      part(new T.BoxGeometry(0.32, 0.08, 0.06), dashGlow, -0.34, 1.02, 0.56, interior);
      part(new T.BoxGeometry(0.24, 0.11, 0.05), dashGlow, 0.0, 1.02, 0.54, interior); // infotainment screen
      part(new T.TorusGeometry(0.145, 0.024, 6, 14), trim, -0.34, 1.01, 0.44, interior).rotation.x = 0.45;
      // Articulated seated driver (exact roof clearance: sports head top 1.24 < 1.33 roof!)
      const drvY = type === 'sports' ? 0.80 : (type === 'jeep' ? 0.98 : 0.90);
      const drvZ = type === 'sports' ? -0.12 : -0.05;
      buildDriverRig(-0.34, drvY, drvZ, { headScale: 0.92, leanX: type === 'sports' ? -0.12 : -0.04, armReach: 0.38, withFlame: true });
      driverBodyMesh = driverRefs.bodyMeshes[0];
      driverHeadMesh = driverRefs.headMesh;
      driverFlame = driverRefs.flame;
      interior.add(driverHead);
    }
    body.add(interior);

    if ((type === 'tanker' || type === 'monster') && global.GaonEpic) {
      const cfg = type === 'tanker'
        ? global.GaonEpic.buildTankerTruck(body, part, spec, sm)
        : global.GaonEpic.buildMonsterMuscle(body, part, sm);
      // Articulated hero driver inside War Tanker & Monster Muscle cabs (FIXES invisible driver!)
      if (type === 'tanker') {
        buildDriverRig(-0.56, 2.02, 1.22, { headScale: 0.95, armReach: 0.36, withFlame: true });
      } else {
        buildDriverRig(-0.42, 1.72, -0.22, { headScale: 0.90, leanX: -0.08, armReach: 0.36, withFlame: true });
      }
      driverBodyMesh = driverRefs.bodyMeshes[0];
      driverHeadMesh = driverRefs.headMesh;
      driverFlame = driverRefs.flame;
      body.add(driverHead);
      const tW = cfg.tireWidth || 0.44;
      for (const [wx, wz, front] of cfg.wheels) {
        const sp = new T.Group(); sp.position.set(wx, cfg.wheelR, wz); root.add(sp);
        const sn = makeWheel(cfg.wheelR, tW, cfg.tireMat || tireMat, cfg.rimMat || rimMat, null); sp.add(sn);
        if (front) steerPivots.push(sp);
        wheelSpinners.push(sn);
      }
    } else if (type === 'bike') {
      // Iconic Red Royal Enfield Bullet-style Indian Cruiser Motorcycle (matching reference!)
      part(new T.BoxGeometry(0.18, 0.30, 1.30), trim, 0, 0.54, -0.02); // steel cradle frame
      // Detailed chrome engine block + cooling fins + crankcase
      part(new T.CylinderGeometry(0.19, 0.21, 0.38, 12), chrome, 0, 0.52, 0.08).rotation.z = Math.PI / 2;
      part(new T.BoxGeometry(0.32, 0.26, 0.28), chrome, 0, 0.64, 0.14);
      // Sculpted teardrop fuel tank with cream pinstripe badge
      const tank = part(new T.SphereGeometry(0.24, 16, 12), paint, 0, 0.90, 0.24);
      tank.scale.set(0.88, 0.74, 1.72);
      part(new T.SphereGeometry(0.08, 10, 8), sm.bikeStripe, 0.18, 0.92, 0.28).scale.set(0.2, 0.55, 1.2);
      part(new T.SphereGeometry(0.08, 10, 8), sm.bikeStripe, -0.18, 0.92, 0.28).scale.set(0.2, 0.55, 1.2);
      // Ribbed leather saddle + pillion seat + chrome rear grab rail
      part(new T.BoxGeometry(0.28, 0.12, 0.74), seatMat, 0, 0.78, -0.34);
      part(new T.TorusGeometry(0.14, 0.018, 6, 12, Math.PI), chrome, 0, 0.82, -0.74).rotation.x = Math.PI / 2;
      // Front & rear painted fenders
      part(new T.TorusGeometry(0.41, 0.06, 8, 14, Math.PI * 0.7), paint, 0, 0.38, 0.84).rotation.set(0, Math.PI / 2, 0.9);
      part(new T.TorusGeometry(0.40, 0.07, 8, 14, Math.PI * 0.65), paint, 0, 0.40, -0.82).rotation.set(0, Math.PI / 2, 0.95);
      // Chrome twin-style exhaust silencer
      part(new T.CylinderGeometry(0.056, 0.048, 1.24, 10), chrome, 0.22, 0.37, -0.36).rotation.x = Math.PI / 2;
      // Twin front forks + wide chrome cruiser handlebars + round mirrors
      const forkL = part(new T.CylinderGeometry(0.030, 0.028, 0.68, 8), chrome, -0.14, 0.68, 0.72);
      const forkR = part(new T.CylinderGeometry(0.030, 0.028, 0.68, 8), chrome, 0.14, 0.68, 0.72);
      forkL.rotation.x = forkR.rotation.x = 0.32;
      part(new T.CylinderGeometry(0.026, 0.026, 0.78, 8), chrome, 0, 1.03, 0.54).rotation.z = Math.PI / 2;
      for (const sx of [-0.34, 0.34]) {
        part(new T.CylinderGeometry(0.014, 0.014, 0.16, 6), chrome, sx, 1.12, 0.52);
        part(new T.CylinderGeometry(0.055, 0.055, 0.02, 10), chrome, sx, 1.20, 0.52).rotation.x = Math.PI / 2;
      }
      // Classic round chrome headlight cowl + amber turn indicators + taillight
      part(new T.CylinderGeometry(0.14, 0.125, 0.15, 14), chrome, 0, 0.92, 0.78).rotation.x = Math.PI / 2;
      part(new T.CylinderGeometry(0.115, 0.115, 0.05, 14), headMat, 0, 0.92, 0.855).rotation.x = Math.PI / 2;
      part(new T.SphereGeometry(0.04, 8, 8), new T.MeshStandardMaterial({ color: 0xf59f00, emissive: 0xd97706, emissiveIntensity: 0.4 }), -0.19, 0.88, 0.74);
      part(new T.SphereGeometry(0.04, 8, 8), new T.MeshStandardMaterial({ color: 0xf59f00, emissive: 0xd97706, emissiveIntensity: 0.4 }), 0.19, 0.88, 0.74);
      part(new T.BoxGeometry(0.15, 0.09, 0.07), tailMat, 0, 0.78, -0.99);
      part(new T.BoxGeometry(0.26, 0.12, 0.03), plateMat, 0, 0.62, -1.03);
      // Articulated seated cruiser rider (arms reaching handlebars, legs hugging tank, dynamic hero skin!)
      buildDriverRig(0, 1.04, -0.14, { headScale: 1.0, leanX: 0.24, armReach: 0.48, armDown: -0.06, showLegs: true, withFlame: true });
      driverBodyMesh = driverRefs.bodyMeshes[0];
      driverHeadMesh = driverRefs.headMesh;
      driverFlame = driverRefs.flame;
      body.add(driverHead);
      for (const [wz, front] of [[0.84, true], [-0.82, false]]) {
        const sp = new T.Group(); sp.position.set(0, spec.wheelR, wz); root.add(sp);
        const sn = makeWheel(spec.wheelR, 0.15, tireMat, rimMat, null); sp.add(sn);
        if (front) steerPivots.push(sp);
        wheelSpinners.push(sn);
      }
    } else if (type === 'bus') {
      // Sculpted India Express / GTA V City Coach (rounded loftHull body, panoramic glass, pillars, AC pods!)
      const creamMat = new T.MeshStandardMaterial({ color: 0xe6e0cf, roughness: 0.38, metalness: 0.22 });
      const ledMat = new T.MeshBasicMaterial({ color: 0xffb830 });
      const busHull = loftHull([
        { z: -4.28, wBot: 1.18, yBot: 0.44, wMid: 1.28, yMid: 0.96, wBelt: 1.29, yBelt: 1.62, wTop: 1.24, yTop: 1.72 },
        { z: -3.70, wBot: 1.24, yBot: 0.40, wMid: 1.32, yMid: 0.98, wBelt: 1.31, yBelt: 1.66, wTop: 1.26, yTop: 1.74 },
        { z:  3.75, wBot: 1.24, yBot: 0.40, wMid: 1.32, yMid: 0.98, wBelt: 1.31, yBelt: 1.66, wTop: 1.26, yTop: 1.74 },
        { z:  4.28, wBot: 1.12, yBot: 0.46, wMid: 1.26, yMid: 0.94, wBelt: 1.24, yBelt: 1.56, wTop: 1.18, yTop: 1.64 }
      ]);
      part(busHull, paint, 0, 0, 0);
      // Cream upper window belt & rounded roof cap
      part(new T.BoxGeometry(2.58, 0.22, 8.48), creamMat, 0, 1.72, 0);
      part(new T.BoxGeometry(2.56, 0.20, 8.42), creamMat, 0, 2.86, 0);
      const busRoof = loftHull([
        { z: -4.18, wBot: 1.24, yBot: 2.90, wMid: 1.22, yMid: 3.00, wBelt: 1.14, yBelt: 3.08, wTop: 0.92, yTop: 3.12 },
        { z:  4.18, wBot: 1.24, yBot: 2.90, wMid: 1.22, yMid: 3.00, wBelt: 1.14, yBelt: 3.08, wTop: 0.92, yTop: 3.12 }
      ]);
      part(busRoof, creamMat, 0, 0, 0);
      // Wide panoramic tinted window wrap + sleek pillars + sliding entry door seam
      part(new T.BoxGeometry(2.58, 0.96, 7.9), glass, 0, 2.28, 0.04);
      for (let pz = -3.65; pz <= 3.65; pz += 1.22) {
        part(new T.BoxGeometry(2.61, 1.00, 0.12), trim, 0, 2.28, pz);
      }
      // Front wraparound windshield, wipers, amber roof markers, LED route sign & side mirrors
      part(new T.BoxGeometry(2.38, 1.04, 0.08), glass, 0, 2.28, 4.24).rotation.x = -0.06;
      part(new T.BoxGeometry(1.52, 0.24, 0.09), ledMat, 0, 2.86, 4.24);
      for (const mx of [-0.95, 0.95]) part(new T.SphereGeometry(0.05, 6, 6), new T.MeshBasicMaterial({ color: 0xffa820 }), mx, 3.04, 4.18);
      for (const sx of [-1, 1]) {
        part(new T.BoxGeometry(0.04, 0.03, 0.72), trim, sx * 0.42, 1.82, 4.28).rotation.z = sx * 0.08;
        part(new T.BoxGeometry(0.16, 0.50, 0.22), trim, sx * 1.42, 2.14, 3.98);
        part(new T.BoxGeometry(0.42, 0.18, 0.09), headMat, sx * 0.86, 0.96, 4.30);
        part(new T.BoxGeometry(0.38, 0.04, 0.06), drlMat, sx * 0.86, 1.08, 4.30);
        part(new T.BoxGeometry(0.28, 0.48, 0.09), tailMat, sx * 1.06, 1.12, -4.30);
        // Sculpted ribbed side trim strip
        part(new T.BoxGeometry(0.04, 0.10, 7.8), chrome, sx * 1.32, 1.14, 0);
      }
      part(new T.BoxGeometry(2.60, 0.26, 0.28), trim, 0, 0.56, 4.26);
      part(new T.BoxGeometry(2.60, 0.26, 0.28), trim, 0, 0.56, -4.26);
      part(new T.BoxGeometry(1.16, 0.30, 0.08), grilleMat, 0, 0.88, 4.30);
      part(new T.BoxGeometry(0.68, 0.20, 0.04), plateMat, 0, 0.60, -4.35);
      // Dual sculpted roof AC pods
      part(new T.BoxGeometry(1.48, 0.32, 1.85), new T.MeshStandardMaterial({ color: 0xd8dce0, roughness: 0.42 }), 0, 3.22, 1.2);
      part(new T.BoxGeometry(1.48, 0.32, 1.85), new T.MeshStandardMaterial({ color: 0xd8dce0, roughness: 0.42 }), 0, 3.22, -1.5);
      // Articulated bus driver
      buildDriverRig(-0.72, 1.56, 3.55, { headScale: 0.96, armReach: 0.34, withFlame: true });
      driverBodyMesh = driverRefs.bodyMeshes[0];
      driverHeadMesh = driverRefs.headMesh;
      driverFlame = driverRefs.flame;
      body.add(driverHead);
    } else if (type === 'truck') {
      // Sculpted Indian Highway Heavy Cargo Truck (aerodynamic cab, fuel tanks, chrome bullbar, ribbed cargo box!)
      const bedMat = new T.MeshStandardMaterial({ color: 0x4b5c6e, roughness: 0.62, metalness: 0.32 });
      const stripeMat = new T.MeshStandardMaterial({ color: 0xc23026, roughness: 0.46 });
      const woodBed = new T.MeshStandardMaterial({ color: 0x7c542e, roughness: 0.86 });
      // Heavy steel chassis rails + twin side fuel tanks + mudflaps
      part(new T.BoxGeometry(2.1, 0.34, 7.6), trim, 0, 0.72, -0.05);
      for (const sx of [-1, 1]) {
        part(new T.CylinderGeometry(0.28, 0.28, 1.35, 12), chrome, sx * 1.06, 0.76, 0.52).rotation.x = Math.PI / 2;
        part(new T.BoxGeometry(0.46, 0.48, 0.06), trim, sx * 1.05, 0.52, -3.55); // mudflap
      }
      // Sculpted forward aerodynamic cab hull
      const cabHull = loftHull([
        { z:  1.48, wBot: 1.12, yBot: 0.86, wMid: 1.22, yMid: 1.48, wBelt: 1.20, yBelt: 2.15, wTop: 1.06, yTop: 2.86 },
        { z:  3.05, wBot: 1.12, yBot: 0.84, wMid: 1.22, yMid: 1.46, wBelt: 1.18, yBelt: 2.08, wTop: 1.02, yTop: 2.76 },
        { z:  3.78, wBot: 1.04, yBot: 0.82, wMid: 1.14, yMid: 1.36, wBelt: 1.08, yBelt: 1.82, wTop: 0.94, yTop: 2.02 }
      ]);
      part(cabHull, paint, 0, 0, 0);
      part(new T.BoxGeometry(2.44, 0.30, 1.98), stripeMat, 0, 1.20, 2.52);
      // Angled windshield, sun visor, roof crown fairing & side glass windows
      part(new T.BoxGeometry(2.14, 0.76, 0.08), glass, 0, 2.24, 3.48).rotation.x = -0.34;
      part(new T.BoxGeometry(2.22, 0.14, 0.34), trim, 0, 2.68, 3.42);
      part(new T.BoxGeometry(2.38, 0.22, 1.15), paint, 0, 2.94, 2.55);
      for (const sx of [-1, 1]) {
        part(new T.BoxGeometry(0.06, 0.62, 0.92), glass, sx * 1.18, 2.18, 2.65);
        part(new T.BoxGeometry(0.14, 0.44, 0.18), trim, sx * 1.36, 2.10, 3.46);
        part(new T.BoxGeometry(0.36, 0.18, 0.08), headMat, sx * 0.86, 1.04, 3.80);
        part(new T.BoxGeometry(0.32, 0.16, 0.08), tailMat, sx * 0.96, 1.04, -3.86);
      }
      // Ribbed cargo box with vertical structural stiffeners
      part(new T.BoxGeometry(2.48, 0.24, 5.15), woodBed, 0, 1.04, -1.25);
      part(new T.BoxGeometry(2.46, 1.68, 5.05), bedMat, 0, 1.98, -1.25);
      part(new T.BoxGeometry(2.50, 0.24, 5.10), stripeMat, 0, 1.48, -1.25);
      part(new T.BoxGeometry(2.50, 0.24, 5.10), stripeMat, 0, 2.48, -1.25);
      for (let rz = -3.4; rz <= 1.0; rz += 0.88) {
        part(new T.BoxGeometry(2.52, 1.72, 0.09), carbonMat, 0, 1.98, rz);
      }
      // Heavy chrome front bumper + multi-slat grille + amber roof beacons
      part(new T.BoxGeometry(2.48, 0.30, 0.28), chrome, 0, 0.70, 3.84);
      part(new T.BoxGeometry(1.42, 0.44, 0.09), grilleMat, 0, 1.24, 3.81);
      for (let gy = 1.12; gy <= 1.36; gy += 0.12) part(new T.BoxGeometry(1.36, 0.04, 0.10), chrome, 0, gy, 3.82);
      part(new T.BoxGeometry(0.68, 0.22, 0.04), plateMat, 0, 0.72, -3.90);
      buildDriverRig(-0.62, 1.68, 2.75, { headScale: 0.96, armReach: 0.34, withFlame: true });
      driverBodyMesh = driverRefs.bodyMeshes[0];
      driverHeadMesh = driverRefs.headMesh;
      driverFlame = driverRefs.flame;
      body.add(driverHead);
    } else if (type === 'auto') {
      // Properly curved sculpted Auto-Rickshaw
      const yellowTop = new T.MeshStandardMaterial({ color: 0xc29e2e, roughness: 0.68, metalness: 0.1 });
      const hull = loftHull([
        { z: -1.42, wBot: 0.66, yBot: 0.34, wMid: 0.76, yMid: 0.64, wBelt: 0.78, yBelt: 0.98, wTop: 0.72, yTop: 1.15 },
        { z: -0.60, wBot: 0.70, yBot: 0.32, wMid: 0.80, yMid: 0.62, wBelt: 0.80, yBelt: 1.02, wTop: 0.74, yTop: 1.16 },
        { z:  0.48, wBot: 0.68, yBot: 0.32, wMid: 0.78, yMid: 0.56, wBelt: 0.78, yBelt: 0.76, wTop: 0.70, yTop: 0.80 },
        { z:  1.12, wBot: 0.58, yBot: 0.34, wMid: 0.70, yMid: 0.62, wBelt: 0.68, yBelt: 0.96, wTop: 0.58, yTop: 1.08 },
        { z:  1.46, wBot: 0.36, yBot: 0.42, wMid: 0.50, yMid: 0.68, wBelt: 0.48, yBelt: 0.88, wTop: 0.36, yTop: 0.98 }
      ]);
      part(hull, paint, 0, 0, 0);
      const canopy = loftHull([
        { z: -1.40, wBot: 0.72, yBot: 1.56, wMid: 0.74, yMid: 1.72, wBelt: 0.70, yBelt: 1.82, wTop: 0.56, yTop: 1.88 },
        { z:  0.55, wBot: 0.72, yBot: 1.58, wMid: 0.74, yMid: 1.74, wBelt: 0.68, yBelt: 1.84, wTop: 0.52, yTop: 1.89 },
        { z:  0.90, wBot: 0.64, yBot: 1.56, wMid: 0.64, yMid: 1.68, wBelt: 0.58, yBelt: 1.74, wTop: 0.42, yTop: 1.78 }
      ]);
      part(canopy, yellowTop, 0, 0, 0);
      part(new T.BoxGeometry(1.16, 0.52, 0.05), glass, 0, 1.38, 0.92).rotation.x = -0.22;
      for (const [px, pz] of [[-0.68, 0.82], [0.68, 0.82], [-0.68, -1.26], [0.68, -1.26]]) {
        part(new T.CylinderGeometry(0.032, 0.032, 0.65, 8), chrome, px, 1.35, pz);
      }
      part(new T.CylinderGeometry(0.13, 0.13, 0.08, 12), headMat, 0, 0.78, 1.48).rotation.x = Math.PI / 2;
      part(new T.BoxGeometry(0.24, 0.1, 0.06), tailMat, -0.52, 0.58, -1.44);
      part(new T.BoxGeometry(0.24, 0.1, 0.06), tailMat, 0.52, 0.58, -1.44);
      part(new T.BoxGeometry(0.46, 0.14, 0.04), plateMat, 0, 0.44, -1.46);
      buildDriverRig(0, 0.96, 0.10, { headScale: 0.92, armReach: 0.34, showLegs: true, withFlame: true });
      driverBodyMesh = driverRefs.bodyMeshes[0];
      driverHeadMesh = driverRefs.headMesh;
      driverFlame = driverRefs.flame;
      body.add(driverHead);
      for (const [wx, wz, front] of [[0, 1.12, true], [-0.78, -0.92, false], [0.78, -0.92, false]]) {
        const sp = new T.Group(); sp.position.set(wx, spec.wheelR, wz); root.add(sp);
        const sn = makeWheel(spec.wheelR, 0.22, tireMat, rimMat, null); sp.add(sn);
        if (front) steerPivots.push(sp);
        wheelSpinners.push(sn);
      }
    } else if (type === 'sports') {
      // REAL sculpted GT coupe with wide haunches, compound curves & narrow tumblehome greenhouse!
      const hull = loftHull([
        { z: -2.28, wBot: 0.80, yBot: 0.34, wMid: 0.96, yMid: 0.56, wBelt: 0.96, yBelt: 0.82, wTop: 0.82, yTop: 0.88 },
        { z: -1.78, wBot: 0.92, yBot: 0.28, wMid: 1.08, yMid: 0.56, wBelt: 1.05, yBelt: 0.88, wTop: 0.88, yTop: 0.93 },
        { z: -0.92, wBot: 0.94, yBot: 0.26, wMid: 1.05, yMid: 0.56, wBelt: 1.02, yBelt: 0.86, wTop: 0.88, yTop: 0.89 },
        { z:  0.65, wBot: 0.94, yBot: 0.26, wMid: 1.04, yMid: 0.54, wBelt: 1.01, yBelt: 0.84, wTop: 0.88, yTop: 0.86 },
        { z:  1.52, wBot: 0.92, yBot: 0.27, wMid: 1.05, yMid: 0.52, wBelt: 1.00, yBelt: 0.78, wTop: 0.86, yTop: 0.80 },
        { z:  2.14, wBot: 0.82, yBot: 0.29, wMid: 0.94, yMid: 0.48, wBelt: 0.90, yBelt: 0.64, wTop: 0.74, yTop: 0.68 },
        { z:  2.32, wBot: 0.68, yBot: 0.32, wMid: 0.76, yMid: 0.45, wBelt: 0.72, yBelt: 0.56, wTop: 0.58, yTop: 0.59 }
      ]);
      part(hull, paint, 0, 0, 0);
      // Narrow tumblehome sculpted cabin greenhouse
      const cabin = loftHull([
        { z: -1.62, wBot: 0.84, yBot: 0.88, wMid: 0.80, yMid: 0.92, wBelt: 0.76, yBelt: 0.96, wTop: 0.62, yTop: 0.98 },
        { z: -0.92, wBot: 0.88, yBot: 0.85, wMid: 0.84, yMid: 1.08, wBelt: 0.74, yBelt: 1.24, wTop: 0.64, yTop: 1.31 },
        { z:  0.04, wBot: 0.88, yBot: 0.84, wMid: 0.84, yMid: 1.06, wBelt: 0.74, yBelt: 1.22, wTop: 0.64, yTop: 1.29 },
        { z:  0.68, wBot: 0.86, yBot: 0.84, wMid: 0.80, yMid: 0.86, wBelt: 0.76, yBelt: 0.88, wTop: 0.68, yTop: 0.90 }
      ]);
      part(cabin, glass, 0, 0, 0);
      // Roof cap, hood scoop, front chin splitter, side skirts & rear wing (iconic GT look!)
      part(new T.BoxGeometry(1.26, 0.055, 0.96), paint, 0, 1.33, -0.44);
      part(new T.BoxGeometry(0.62, 0.08, 0.68), trim, 0, 0.89, 1.36); // hood air scoop
      part(new T.BoxGeometry(1.94, 0.07, 0.36), trim, 0, 0.28, 2.26); // front splitter lip
      for (const sx of [-1, 1]) {
        part(new T.BoxGeometry(0.14, 0.11, 2.55), trim, sx * 1.00, 0.29, -0.10); // side skirts
      }
      // Full-width glowing rear brake/taillight bar
      part(new T.BoxGeometry(1.56, 0.06, 0.06), tailMat, 0, 0.74, -2.31);
      part(new T.BoxGeometry(1.94, 0.06, 0.34), trim, 0, 1.18, -2.02);
      part(new T.BoxGeometry(0.08, 0.32, 0.18), trim, -0.72, 1.0, -2.0);
      part(new T.BoxGeometry(0.08, 0.32, 0.18), trim, 0.72, 1.0, -2.0);
      part(new T.BoxGeometry(1.24, 0.16, 0.08), grilleMat, 0, 0.42, 2.31);
      for (const sx of [-1, 1]) {
        part(new T.BoxGeometry(0.18, 0.10, 0.14), paint, sx * 1.04, 0.90, 0.56);
        part(new T.BoxGeometry(0.04, 0.05, 0.22), chrome, sx * 1.04, 0.74, -0.1);
        part(new T.CylinderGeometry(0.072, 0.072, 0.18, 10), chrome, sx * 0.48, 0.34, -2.32).rotation.x = Math.PI / 2;
        part(new T.BoxGeometry(0.40, 0.09, 0.08), headMat, sx * 0.64, 0.58, 2.28);
        part(new T.BoxGeometry(0.44, 0.10, 0.08), tailMat, sx * 0.64, 0.72, -2.30);
      }
      part(new T.BoxGeometry(0.56, 0.16, 0.04), plateMat, 0, 0.46, -2.32);
    } else if (type === 'jeep') {
      // Sculpted SUV / Rancher with real fender flares & tumblehome cabin
      const hull = loftHull([
        { z: -2.18, wBot: 0.90, yBot: 0.44, wMid: 1.04, yMid: 0.76, wBelt: 1.02, yBelt: 1.18, wTop: 0.94, yTop: 1.24 },
        { z: -1.40, wBot: 0.96, yBot: 0.40, wMid: 1.10, yMid: 0.76, wBelt: 1.06, yBelt: 1.20, wTop: 0.96, yTop: 1.26 },
        { z:  0.86, wBot: 0.96, yBot: 0.40, wMid: 1.08, yMid: 0.74, wBelt: 1.05, yBelt: 1.18, wTop: 0.96, yTop: 1.22 },
        { z:  2.02, wBot: 0.90, yBot: 0.42, wMid: 1.04, yMid: 0.74, wBelt: 1.00, yBelt: 1.10, wTop: 0.90, yTop: 1.15 },
        { z:  2.20, wBot: 0.80, yBot: 0.46, wMid: 0.92, yMid: 0.72, wBelt: 0.88, yBelt: 1.02, wTop: 0.78, yTop: 1.06 }
      ]);
      part(hull, paint, 0, 0, 0);
      const cabin = loftHull([
        { z: -1.98, wBot: 0.94, yBot: 1.22, wMid: 0.90, yMid: 1.56, wBelt: 0.84, yBelt: 1.82, wTop: 0.76, yTop: 1.88 },
        { z:  0.42, wBot: 0.94, yBot: 1.20, wMid: 0.90, yMid: 1.56, wBelt: 0.84, yBelt: 1.82, wTop: 0.76, yTop: 1.88 },
        { z:  0.86, wBot: 0.92, yBot: 1.18, wMid: 0.86, yMid: 1.22, wBelt: 0.82, yBelt: 1.24, wTop: 0.76, yTop: 1.26 }
      ]);
      part(cabin, glass, 0, 0, 0);
      part(new T.BoxGeometry(1.58, 0.08, 2.38), paint, 0, 1.91, -0.78);
      // Roof luggage rack crossbars + rally amber fog lights!
      for (const rz of [-1.45, -0.82, -0.20]) {
        part(new T.BoxGeometry(1.48, 0.04, 0.08), trim, 0, 2.02, rz);
      }
      const fogMat = new T.MeshStandardMaterial({ color: 0xffc84a, emissive: 0xffa820, emissiveIntensity: 0.75 });
      for (const fx of [-0.46, 0.46]) {
        part(new T.CylinderGeometry(0.10, 0.10, 0.08, 10), fogMat, fx, 0.64, 2.30).rotation.x = Math.PI / 2;
      }
      part(new T.BoxGeometry(1.18, 0.24, 0.08), grilleMat, 0, 0.88, 2.21);
      for (const sx of [-0.74, 0.74]) {
        part(new T.CylinderGeometry(0.032, 0.032, 1.95, 8), trim, sx, 2.02, -0.72).rotation.x = Math.PI / 2;
        part(new T.BoxGeometry(0.32, 0.15, 0.08), headMat, sx * 0.92, 0.92, 2.19);
        part(new T.BoxGeometry(0.24, 0.22, 0.08), tailMat, sx * 1.06, 0.92, -2.19);
      }
      part(new T.BoxGeometry(2.12, 0.16, 0.22), chrome, 0, 0.48, 2.20);
      part(new T.BoxGeometry(2.12, 0.16, 0.22), chrome, 0, 0.48, -2.20);
      part(new T.BoxGeometry(0.54, 0.15, 0.04), plateMat, 0, 0.50, -2.32);
      const spare = makeWheel(0.41, 0.26, tireMat, chrome, null);
      spare.rotation.y = Math.PI / 2; spare.position.set(0, 1.06, -2.28); body.add(spare);
    } else if (type === 'plane') {
      // Original Flyable Stunt Propeller Airplane — "Dhool Wing X1" (nose faces +Z!)
      const accentStripe = new T.MeshStandardMaterial({ color: 0xd9581c, roughness: 0.32, metalness: 0.35 });
      const navyStripe = new T.MeshStandardMaterial({ color: 0x1a385e, roughness: 0.34, metalness: 0.35 });
      const navRed = new T.MeshBasicMaterial({ color: 0xff2b2b });
      const navGreen = new T.MeshBasicMaterial({ color: 0x22ee66 });
      // Tapered fuselage body
      const fuse = part(new T.CylinderGeometry(0.56, 0.88, 6.2, 16), paint, 0, 1.18, 0.2);
      fuse.rotation.x = -Math.PI / 2;
      // Engine cowling nose cone
      const nose = part(new T.CylinderGeometry(0.46, 0.84, 1.15, 16), accentStripe, 0, 1.18, 3.65);
      nose.rotation.x = -Math.PI / 2;
      // Tail cone
      const tailCone = part(new T.ConeGeometry(0.56, 2.2, 14), paint, 0, 1.24, -3.75);
      tailCone.rotation.x = -Math.PI / 2;
      // Racing side stripes
      part(new T.BoxGeometry(1.78, 0.14, 5.2), navyStripe, 0, 1.18, 0.3);
      part(new T.BoxGeometry(1.80, 0.08, 5.0), accentStripe, 0, 1.04, 0.3);
      // Tinted bubble cockpit canopy + pilot silhouette
      const canopy = part(new T.SphereGeometry(0.68, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), glass, 0, 1.72, 0.25);
      canopy.scale.set(0.92, 0.85, 2.05);
      buildDriverRig(0, 1.48, 0.22, { headScale: 1.02, armReach: 0.30, withFlame: true });
      driverBodyMesh = driverRefs.bodyMeshes[0];
      driverHeadMesh = driverRefs.headMesh;
      driverFlame = driverRefs.flame;
      interior.add(driverHead);
      // Swept Main Wings + wingtip nav lights
      const wingL = part(new T.BoxGeometry(5.6, 0.18, 1.65), paint, -3.15, 1.05, 0.75);
      wingL.rotation.y = 0.08; wingL.rotation.z = 0.04;
      const wingR = part(new T.BoxGeometry(5.6, 0.18, 1.65), paint, 3.15, 1.05, 0.75);
      wingR.rotation.y = -0.08; wingR.rotation.z = -0.04;
      part(new T.BoxGeometry(1.2, 0.20, 1.55), accentStripe, -5.25, 1.14, 0.56);
      part(new T.BoxGeometry(1.2, 0.20, 1.55), accentStripe, 5.25, 1.14, 0.56);
      part(new T.SphereGeometry(0.14, 8, 8), navRed, -5.9, 1.18, 0.52);
      part(new T.SphereGeometry(0.14, 8, 8), navGreen, 5.9, 1.18, 0.52);
      // Tail Horizontal Stabilizer & Vertical Fin
      part(new T.BoxGeometry(3.8, 0.14, 1.05), paint, 0, 1.32, -4.1);
      part(new T.BoxGeometry(0.16, 1.85, 1.25), accentStripe, 0, 2.15, -4.15);
      // Fixed tricycle landing gear struts
      for (const lx of [-1.15, 1.15]) {
        part(new T.BoxGeometry(0.10, 0.72, 0.14), chrome, lx, 0.62, 0.85);
      }
      part(new T.BoxGeometry(0.08, 0.62, 0.12), chrome, 0, 0.64, 3.25);
      // Nose Propeller (spins fast during flight!)
      propSpinner = new T.Group();
      propSpinner.position.set(0, 1.18, 4.30);
      const hub = new T.Mesh(new T.ConeGeometry(0.22, 0.44, 10), chrome);
      hub.rotation.x = Math.PI / 2;
      propSpinner.add(hub);
      const bladeMat = new T.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.35, metalness: 0.5 });
      const b1 = new T.Mesh(new T.BoxGeometry(2.65, 0.20, 0.06), bladeMat);
      const b2 = new T.Mesh(new T.BoxGeometry(0.20, 2.65, 0.06), bladeMat);
      propSpinner.add(b1, b2);
      body.add(propSpinner);
    } else if (type === 'taxi') {
      // Iconic Mumbai Kaali-Peeli Premier Padmini Taxi (matching reference street image!)
      const yellowMat = new T.MeshStandardMaterial({ color: 0xe6b622, roughness: 0.28, metalness: 0.35 });
      const blackMat = new T.MeshStandardMaterial({ color: 0x16181c, roughness: 0.30, metalness: 0.55 });
      const hull = loftHull([
        { z: -2.20, wBot: 0.84, yBot: 0.36, wMid: 0.94, yMid: 0.62, wBelt: 0.92, yBelt: 0.92, wTop: 0.80, yTop: 0.98 },
        { z: -1.44, wBot: 0.92, yBot: 0.32, wMid: 1.02, yMid: 0.64, wBelt: 1.00, yBelt: 0.98, wTop: 0.88, yTop: 1.02 },
        { z:  0.94, wBot: 0.92, yBot: 0.32, wMid: 1.02, yMid: 0.64, wBelt: 1.00, yBelt: 0.98, wTop: 0.88, yTop: 1.01 },
        { z:  1.98, wBot: 0.88, yBot: 0.34, wMid: 0.98, yMid: 0.60, wBelt: 0.94, yBelt: 0.88, wTop: 0.82, yTop: 0.92 },
        { z:  2.20, wBot: 0.78, yBot: 0.38, wMid: 0.88, yMid: 0.58, wBelt: 0.84, yBelt: 0.78, wTop: 0.72, yTop: 0.82 }
      ]);
      part(hull, blackMat, 0, 0, 0);
      const cabin = loftHull([
        { z: -1.40, wBot: 0.88, yBot: 0.99, wMid: 0.84, yMid: 1.02, wBelt: 0.80, yBelt: 1.04, wTop: 0.72, yTop: 1.06 },
        { z: -0.90, wBot: 0.90, yBot: 0.98, wMid: 0.86, yMid: 1.24, wBelt: 0.78, yBelt: 1.48, wTop: 0.68, yTop: 1.54 },
        { z:  0.42, wBot: 0.90, yBot: 0.98, wMid: 0.86, yMid: 1.24, wBelt: 0.78, yBelt: 1.48, wTop: 0.68, yTop: 1.54 },
        { z:  0.94, wBot: 0.88, yBot: 0.98, wMid: 0.82, yMid: 1.00, wBelt: 0.78, yBelt: 1.02, wTop: 0.70, yTop: 1.04 }
      ]);
      part(cabin, glass, 0, 0, 0);
      // Iconic bright yellow roof cap & TAXI top beacon!
      part(new T.BoxGeometry(1.42, 0.09, 1.40), yellowMat, 0, 1.56, -0.24);
      part(new T.BoxGeometry(0.46, 0.16, 0.22), new T.MeshStandardMaterial({ color: 0xffe47a, emissive: 0xffb830, emissiveIntensity: 0.65 }), 0, 1.66, -0.18);
      part(new T.BoxGeometry(2.06, 0.16, 2.0), yellowMat, 0, 0.66, -0.20); // yellow waist stripe
      part(new T.BoxGeometry(2.00, 0.14, 0.18), chrome, 0, 0.44, 2.20);
      part(new T.BoxGeometry(2.00, 0.14, 0.18), chrome, 0, 0.44, -2.20);
      part(new T.BoxGeometry(0.96, 0.20, 0.08), grilleMat, 0, 0.72, 2.20);
      part(new T.BoxGeometry(0.54, 0.16, 0.04), plateMat, 0, 0.48, -2.30);
      for (const sx of [-1, 1]) {
        part(new T.CylinderGeometry(0.14, 0.14, 0.08, 12), headMat, sx * 0.68, 0.74, 2.19).rotation.x = Math.PI / 2;
        part(new T.BoxGeometry(0.32, 0.13, 0.08), tailMat, sx * 0.66, 0.76, -2.20);
      }
    } else {
      // Sculpted Classic Sedan & LSPD/Nagar Police Cruiser!
      const isPol = type === 'police';
      const hull = loftHull([
        { z: -2.24, wBot: 0.84, yBot: 0.36, wMid: 0.94, yMid: 0.62, wBelt: 0.92, yBelt: 0.90, wTop: 0.80, yTop: 0.96 },
        { z: -1.48, wBot: 0.92, yBot: 0.32, wMid: 1.03, yMid: 0.64, wBelt: 1.00, yBelt: 0.98, wTop: 0.88, yTop: 1.02 },
        { z:  0.96, wBot: 0.92, yBot: 0.32, wMid: 1.03, yMid: 0.64, wBelt: 1.00, yBelt: 0.98, wTop: 0.88, yTop: 1.01 },
        { z:  2.02, wBot: 0.88, yBot: 0.34, wMid: 0.98, yMid: 0.60, wBelt: 0.94, yBelt: 0.88, wTop: 0.82, yTop: 0.92 },
        { z:  2.24, wBot: 0.78, yBot: 0.38, wMid: 0.88, yMid: 0.58, wBelt: 0.84, yBelt: 0.78, wTop: 0.72, yTop: 0.82 }
      ]);
      part(hull, paint, 0, 0, 0);
      const cabin = loftHull([
        { z: -1.42, wBot: 0.88, yBot: 0.99, wMid: 0.84, yMid: 1.02, wBelt: 0.80, yBelt: 1.04, wTop: 0.72, yTop: 1.06 },
        { z: -0.92, wBot: 0.90, yBot: 0.98, wMid: 0.86, yMid: 1.24, wBelt: 0.78, yBelt: 1.46, wTop: 0.68, yTop: 1.52 },
        { z:  0.42, wBot: 0.90, yBot: 0.98, wMid: 0.86, yMid: 1.24, wBelt: 0.78, yBelt: 1.46, wTop: 0.68, yTop: 1.52 },
        { z:  0.96, wBot: 0.88, yBot: 0.98, wMid: 0.82, yMid: 1.00, wBelt: 0.78, yBelt: 1.02, wTop: 0.70, yTop: 1.04 }
      ]);
      part(cabin, glass, 0, 0, 0);
      part(new T.BoxGeometry(1.38, 0.06, 1.38), isPol ? new T.MeshStandardMaterial({ color: 0xe6e8ec, roughness: 0.25, metalness: 0.45 }) : paint, 0, 1.55, -0.24);
      if (isPol) {
        const whiteMat = new T.MeshStandardMaterial({ color: 0xe6e8ec, roughness: 0.25, metalness: 0.42 });
        part(new T.BoxGeometry(2.05, 0.56, 1.88), whiteMat, 0, 0.68, -0.22);
        part(new T.BoxGeometry(1.34, 0.42, 0.16), trim, 0, 0.62, 2.30);
        sirenRed = new T.MeshStandardMaterial({ color: 0xff2222, emissive: 0xff1111, emissiveIntensity: 0.6 });
        sirenBlue = new T.MeshStandardMaterial({ color: 0x2277ff, emissive: 0x1166ff, emissiveIntensity: 0.6 });
        part(new T.BoxGeometry(0.54, 0.13, 0.26), sirenRed, -0.32, 1.65, -0.18);
        part(new T.BoxGeometry(0.54, 0.13, 0.26), sirenBlue, 0.32, 1.65, -0.18);
      }
      part(new T.BoxGeometry(2.02, 0.15, 0.18), chrome, 0, 0.44, 2.24);
      part(new T.BoxGeometry(2.02, 0.15, 0.18), chrome, 0, 0.44, -2.24);
      part(new T.BoxGeometry(0.96, 0.20, 0.08), grilleMat, 0, 0.72, 2.24);
      part(new T.BoxGeometry(0.54, 0.16, 0.04), plateMat, 0, 0.48, -2.34);
      for (const sx of [-1, 1]) {
        part(new T.BoxGeometry(0.18, 0.10, 0.12), trim, sx * 1.02, 1.00, 0.44);
        part(new T.BoxGeometry(0.04, 0.05, 0.22), chrome, sx * 1.02, 0.84, -0.12);
        part(new T.BoxGeometry(0.32, 0.13, 0.08), headMat, sx * 0.66, 0.74, 2.22);
        part(new T.BoxGeometry(0.34, 0.13, 0.08), tailMat, sx * 0.66, 0.76, -2.24);
      }
    }

    if (type === 'plane') {
      const wr = spec.wheelR;
      for (const [x, z, front] of [[-1.15, 0.85, false], [1.15, 0.85, false], [0, 3.25, true]]) {
        const sp = new T.Group(); sp.position.set(x, wr, z); root.add(sp);
        const sn = makeWheel(wr, 0.24, tireMat, rimMat, null); sp.add(sn);
        if (front) steerPivots.push(sp);
        wheelSpinners.push(sn);
      }
    } else if (type !== 'auto' && type !== 'bike') {
      const wr = spec.wheelR;
      const wx = spec.halfW - 0.07;
      const wzF = type === 'bus' ? 2.75 : type === 'truck' ? 2.55 : spec.halfL - 0.78;
      const wzR = type === 'bus' ? -2.75 : type === 'truck' ? -2.15 : -(spec.halfL - 0.78);
      const ww = (type === 'bus' || type === 'truck') ? 0.38 : 0.28;
      const wellMat = new T.MeshBasicMaterial({ color: 0x08090b });
      const archGeo = new T.TorusGeometry(wr + 0.07, (type === 'jeep' ? 0.075 : 0.052), 7, 16, Math.PI);
      const archMat = (type === 'jeep' || type === 'bus' || type === 'truck') ? trim : paint;
      for (const [x, z, front] of [[-wx, wzF, true], [wx, wzF, true], [-wx, wzR, false], [wx, wzR, false]]) {
        const well = new T.Mesh(new T.CylinderGeometry(wr + 0.08, wr + 0.08, ww + 0.08, 12), wellMat);
        well.rotation.z = Math.PI / 2;
        well.position.set(x * 0.88, wr + 0.02, z);
        body.add(well);

        // Sculpted flared wheel arch fender lip wrapping top of each wheel!
        const arch = new T.Mesh(archGeo, archMat);
        arch.rotation.y = Math.PI / 2;
        arch.position.set(x + (x > 0 ? 0.10 : -0.10), wr + 0.04, z);
        body.add(arch);

        const sp = new T.Group(); sp.position.set(x, wr, z); root.add(sp);
        const sn = makeWheel(wr, ww, tireMat, rimMat, caliperMat); sp.add(sn);
        if (front) steerPivots.push(sp);
        wheelSpinners.push(sn);
      }
    }

    // Realistic GTA V Vehicle Polish: A/B/C Window Pillars, Door Seams, Amber Indicators, Shark-fin Antenna, Diffuser & Wipers!
    if (type !== 'auto' && type !== 'bike' && type !== 'bus' && type !== 'truck' && type !== 'tanker' && type !== 'monster' && type !== 'plane') {
      const roofTop = type === 'jeep' ? 1.96 : (type === 'sports' ? 1.37 : 1.60);
      const cabLowY = type === 'jeep' ? 1.24 : (type === 'sports' ? 0.88 : 1.00);
      const cabH = roofTop - cabLowY;
      // Sculpted A, B, C window pillars framing the tinted glass greenhouse!
      const pZ_A = type === 'sports' ? 0.36 : (type === 'jeep' ? 0.64 : 0.68);
      const pZ_B = type === 'sports' ? -0.35 : (type === 'jeep' ? -0.25 : -0.24);
      const pZ_C = type === 'sports' ? -1.16 : (type === 'jeep' ? -1.48 : -1.14);
      const pX   = type === 'sports' ? 0.78 : (type === 'jeep' ? 0.86 : 0.81);
      for (const sx of [-1, 1]) {
        const aPil = part(new T.BoxGeometry(0.065, cabH * 1.18, 0.075), trim, sx * pX, cabLowY + cabH * 0.44, pZ_A);
        aPil.rotation.x = type === 'sports' ? -0.68 : (type === 'jeep' ? -0.28 : -0.52);
        aPil.rotation.z = sx * 0.24;
        const bPil = part(new T.BoxGeometry(0.055, cabH * 0.96, 0.09), trim, sx * (pX + 0.02), cabLowY + cabH * 0.48, pZ_B);
        bPil.rotation.z = sx * 0.22;
        const cPil = part(new T.BoxGeometry(0.07, cabH * 1.12, 0.14), paint, sx * pX, cabLowY + cabH * 0.46, pZ_C);
        cPil.rotation.x = type === 'sports' ? 0.64 : (type === 'jeep' ? 0.12 : 0.46);
        cPil.rotation.z = sx * 0.24;
        // Crisp recessed side door seam lines + amber front corner indicators!
        part(new T.BoxGeometry(0.014, 0.46, 0.018), trim, sx * (spec.halfW + 0.004), 0.72, pZ_B);
        part(new T.BoxGeometry(0.014, 0.42, 0.018), trim, sx * (spec.halfW + 0.004), 0.70, pZ_A + 0.12);
        part(new T.BoxGeometry(0.09, 0.055, 0.14), new T.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.48 }), sx * (spec.halfW - 0.12), (type === 'sports' ? 0.56 : 0.72), spec.halfL - 0.18);
      }
      // Roof shark-fin antenna
      const fin = part(new T.ConeGeometry(0.05, 0.14, 4), trim, 0, roofTop, -0.78);
      fin.rotation.x = -0.35; fin.scale.set(0.55, 1.0, 1.8);
      // Windshield wipers
      part(new T.BoxGeometry(0.46, 0.022, 0.028), trim, -0.26, spec.hoodY + 0.05, 0.88).rotation.z = -0.06;
      part(new T.BoxGeometry(0.46, 0.022, 0.028), trim, 0.24, spec.hoodY + 0.05, 0.88).rotation.z = -0.06;
      // 3D sculpted rear aero diffuser + reverse lamps
      part(new T.BoxGeometry(spec.halfW * 1.48, 0.14, 0.16), carbonMat, 0, 0.31, -spec.halfL - 0.02);
      for (const sx of [-1, 1]) {
        // LED DRL eyebrow strip above headlights!
        part(new T.BoxGeometry(0.38, 0.026, 0.06), drlMat, sx * (spec.halfW * 0.62), (type === 'sports' ? 0.63 : 0.81), spec.halfL - 0.01);
        // Reverse white lamp strips!
        part(new T.BoxGeometry(0.16, 0.048, 0.05), revMat, sx * (spec.halfW * 0.44), 0.72, -spec.halfL - 0.05);
        // 3D side wing mirror glossy glass + door handles
        part(new T.BoxGeometry(0.16, 0.08, 0.04), glass, sx * (spec.halfW + 0.01), (type === 'sports' ? 0.90 : 1.00), 0.46);
        part(new T.BoxGeometry(0.035, 0.035, 0.20), chrome, sx * (spec.halfW + 0.01), (type === 'sports' ? 0.76 : 0.88), -0.48);
      }
      // Quad chrome exhaust tips on GT Sports!
      if (type === 'sports') {
        for (const ex of [-0.62, -0.44, 0.44, 0.62]) {
          part(new T.CylinderGeometry(0.056, 0.056, 0.20, 10), chrome, ex, 0.32, -2.35).rotation.x = Math.PI / 2;
        }
        // Carbon front canard fins & glass engine bay louver slats
        for (const sx of [-1, 1]) {
          part(new T.BoxGeometry(0.16, 0.04, 0.32), carbonMat, sx * 0.98, 0.42, 2.08).rotation.z = sx * 0.22;
        }
        for (let lv = 0; lv < 4; lv++) {
          part(new T.BoxGeometry(0.96, 0.03, 0.14), carbonMat, 0, 1.02 - lv * 0.045, -1.24 - lv * 0.18).rotation.x = 0.25;
        }
      }
    }

    // Underbody neon glow removed for clean realistic look & zero extra overdraw
    const neonGlowMat = null;

    // FIXED headlight ground cone projecting FORWARD (+Z) away from bumper!
    const beamMat = new T.MeshBasicMaterial({
      map: Tex.headlightCone(), transparent: true, opacity: 0,
      depthWrite: false, blending: T.AdditiveBlending
    });
    const beam = new T.Mesh(new T.PlaneGeometry(5.6, 14.5), beamMat);
    beam.rotation.x = -Math.PI / 2;
    beam.position.set(0, 0.06, spec.halfL + 7.1);
    root.add(beam);

    // Attachable Customization Body Mods (hidden until selected in Garage!)
    const modSpoiler = new T.Group();
    if (!spec.isBike && !spec.isHeavy && type !== 'auto') {
      part(new T.BoxGeometry(spec.halfW * 1.85, 0.08, 0.36), trim, 0, spec.hoodY + 0.36, -spec.halfL + 0.28, modSpoiler);
      part(new T.BoxGeometry(0.08, 0.38, 0.2), trim, -spec.halfW * 0.65, spec.hoodY + 0.16, -spec.halfL + 0.28, modSpoiler);
      part(new T.BoxGeometry(0.08, 0.38, 0.2), trim, spec.halfW * 0.65, spec.hoodY + 0.16, -spec.halfL + 0.28, modSpoiler);
    }
    modSpoiler.visible = false;
    body.add(modSpoiler);

    const modBullbar = new T.Group();
    if (!spec.isBike) {
      part(new T.BoxGeometry(spec.halfW * 1.55, 0.12, 0.12), chrome, 0, 0.72, spec.halfL + 0.16, modBullbar);
      part(new T.BoxGeometry(0.10, 0.46, 0.12), chrome, -spec.halfW * 0.45, 0.56, spec.halfL + 0.16, modBullbar);
      part(new T.BoxGeometry(0.10, 0.46, 0.12), chrome, spec.halfW * 0.45, 0.56, spec.halfL + 0.16, modBullbar);
    }
    modBullbar.visible = false;
    body.add(modBullbar);

    scene.add(root);
    return {
      root, body, spec, type, steerPivots, wheelSpinners, shadowMeshes, shadowOn: true,
      paint, rimMat, baseHexColor, headMat, drlMat, tailMat, revMat, beamMat, neonGlowMat,
      sirenRed, sirenBlue, driverHead, driverBodyMesh, driverHeadMesh, driverFlame, driverRefs,
      driverDefaultBodyMat, driverDefaultHeadMat, driverDefaultHairMat, driverDefaultAccentMat, driverDefaultVisorMat,
      modSpoiler, modBullbar, propSpinner
    };
  }

  // Cached per-outfit driver materials so entering ANY car/bike keeps the player's REAL hero skin across ALL 22 outfits!
  const _heroDriverMats = {};
  function getHeroDriverMats(outfit) {
    if (_heroDriverMats[outfit]) return _heroDriverMats[outfit];
    const palettes = {
      warrior:  { body: 0x1e4c9a, head: 0xc2926e, hair: 0x261c14, accent: 0x9e1d22, visor: null,     rough: 0.62, metal: 0.12, flame: false, faceTex: true },
      rider:    { body: 0x16171a, head: 0xe6dcc8, hair: null,     accent: 0xff6a18, visor: 0xff5a10, vEm: 0xff5a10, rough: 0.45, metal: 0.10, emissive: 0xff5a10, emInt: 0.35, flame: true },
      claret:   { body: 0x6b1720, head: 0x52121a, hair: 0x3b0b12, accent: 0xd9a441, visor: 0xe5c158, vEm: 0xc9962c, rough: 0.46, metal: 0.18, flame: false },
      cyborg:   { body: 0x1f365e, head: 0x9aa6b5, hair: 0x182538, accent: 0xd4a428, visor: 0x38bdf8, vEm: 0x38bdf8, rough: 0.26, metal: 0.78, emissive: 0x38bdf8, emInt: 0.22, flame: false },
      sniper:   { body: 0x181a1d, head: 0xd9a886, hair: 0x16181c, accent: 0x3a4048, visor: 0x111827, rough: 0.64, metal: 0.08, flame: false, faceTex: true },
      ninja:    { body: 0x15171c, head: 0x22262e, hair: 0x111318, accent: 0x00c8ff, visor: 0x00e5ff, vEm: 0x00c8ff, rough: 0.34, metal: 0.58, emissive: 0x00c8ff, emInt: 0.26, flame: false },
      police:   { body: 0x181b20, head: 0x0f1318, hair: 0x111827, accent: 0xe2b64b, visor: 0x22c55e, vEm: 0x22c55e, rough: 0.32, metal: 0.52, flame: false },
      scarlet:  { body: 0x741922, head: 0xc89a78, hair: 0x4b2416, accent: 0xdc2626, visor: null,     rough: 0.50, metal: 0.22, emissive: 0xdc2626, emInt: 0.14, flame: false, faceTex: true },
      mystic:   { body: 0x1e4a5c, head: 0xc89a78, hair: 0x1d1a1a, accent: 0x991b1b, visor: null,     rough: 0.62, metal: 0.14, emissive: 0xf59e0b, emInt: 0.10, flame: false, faceTex: true },
      emerald:  { body: 0x1f5c3e, head: 0xd9b296, hair: 0x151210, accent: 0xd4a428, visor: null,     rough: 0.52, metal: 0.30, flame: false, faceTex: true },
      titan:    { body: 0x3b6e2f, head: 0x3b6e2f, hair: 0x142014, accent: 0x4b3b66, visor: null,     rough: 0.72, metal: 0.06, flame: false, wide: true },
      webhero:  { body: 0xb91c1c, head: 0xb91c1c, hair: null,     accent: 0x141519, visor: 0xf8fafc, vEm: 0xffffff, rough: 0.54, metal: 0.10, flame: false },
      thunder:  { body: 0x1a1d24, head: 0xd9b296, hair: 0xc8a45c, accent: 0x991b1b, visor: 0x60a5fa, vEm: 0x60a5fa, rough: 0.44, metal: 0.50, flame: false, faceTex: true },
      techfly:  { body: 0x991b24, head: 0xb8923d, hair: null,     accent: 0x38bdf8, visor: 0x7dd3fc, vEm: 0x0ea5e9, rough: 0.28, metal: 0.84, emissive: 0x0ea5e9, emInt: 0.24, flame: false },
      shieldcap:{ body: 0x1d3557, head: 0x1d3557, hair: null,     accent: 0xb91c1c, visor: 0xc89a78, rough: 0.58, metal: 0.22, flame: false },
      panther:  { body: 0x14151a, head: 0x14151a, hair: null,     accent: 0x9333ea, visor: 0xa855f7, vEm: 0xa855f7, rough: 0.30, metal: 0.62, ears: true, flame: false },
      archer:   { body: 0x1e2230, head: 0xc89a78, hair: 0x2a2018, accent: 0x7e22ce, visor: 0xa855f7, vEm: 0x9333ea, rough: 0.60, metal: 0.16, flame: false, faceTex: true },
      widow:    { body: 0x17181d, head: 0xdcb49a, hair: 0x7c2d12, accent: 0xd4a428, visor: null,     rough: 0.46, metal: 0.26, flame: false, faceTex: true },
      vision:   { body: 0x0f766e, head: 0x991b24, hair: null,     accent: 0xeab308, visor: 0xfde047, vEm: 0xfacc15, rough: 0.36, metal: 0.54, emissive: 0xeab308, emInt: 0.20, flame: false },
      skeleton: { body: 0x3a3e42, head: 0xd8d0c0, hair: 0x24282e, accent: 0x8b7355, visor: 0x38bdf8, vEm: 0x0ea5e9, rough: 0.68, metal: 0.05, flame: false },
      cj:       { body: 0xf2f2f0, head: 0x6b432b, hair: 0x130e0b, accent: 0x1d4ed8, visor: null,     rough: 0.56, metal: 0.02, flame: false, faceTex: true },
      peasant:  { body: 0x8b6a48, head: 0x6b432b, hair: 0x1a120d, accent: 0x5c422c, visor: null,     rough: 0.72, metal: 0.02, flame: false, faceTex: true },
      ranger:   { body: 0x334e32, head: 0x263a25, hair: 0x1e2e1d, accent: 0x5c4a32, visor: null,     rough: 0.72, metal: 0.04, flame: false }
    };
    const p = palettes[outfit] || palettes.warrior;
    const bodyMat = new T.MeshStandardMaterial({ color: p.body, roughness: p.rough, metalness: p.metal });
    const headMat = new T.MeshStandardMaterial({
      color: p.head, roughness: p.rough, metalness: p.metal,
      map: p.faceTex ? (outfit === 'cj' ? Tex.cjFace(p.head, true) : Tex.face(p.head, false, false)) : null,
      emissive: new T.Color(p.emissive || 0x000000), emissiveIntensity: p.emInt || 0
    });
    const hairMat = p.hair != null ? new T.MeshStandardMaterial({ color: p.hair, roughness: 0.78 }) : null;
    const accentMat = new T.MeshStandardMaterial({
      color: p.accent != null ? p.accent : p.body,
      roughness: 0.42, metalness: 0.35,
      emissive: new T.Color(p.emissive || 0x000000), emissiveIntensity: p.emInt ? p.emInt * 0.7 : 0
    });
    const visorMat = p.visor != null ? new T.MeshBasicMaterial({ color: p.visor }) : null;
    return (_heroDriverMats[outfit] = { bodyMat, headMat, hairMat, accentMat, visorMat, ears: !!p.ears, flame: !!p.flame, wide: !!p.wide });
  }

  function setDriverOutfit(car, outfitName) {
    if (!car || !car.mesh) return;
    const m = car.mesh;
    const r = m.driverRefs;
    if (!outfitName) {
      if (r) {
        for (let i = 0; i < r.bodyMeshes.length; i++) r.bodyMeshes[i].material = m.driverDefaultBodyMat;
        for (let i = 0; i < r.legMeshes.length; i++) r.legMeshes[i].material = m.driverDefaultBodyMat;
        if (r.headMesh) r.headMesh.material = m.driverDefaultHeadMat;
        if (r.neckMesh) r.neckMesh.material = m.driverDefaultHeadMat;
        for (let i = 0; i < r.handMeshes.length; i++) r.handMeshes[i].material = m.driverDefaultHeadMat;
        if (r.hairMesh) { r.hairMesh.visible = true; r.hairMesh.material = m.driverDefaultHairMat; }
        if (r.accentMesh) r.accentMesh.material = m.driverDefaultAccentMat;
        if (r.visorMesh) r.visorMesh.visible = false;
        for (let i = 0; i < r.earMeshes.length; i++) r.earMeshes[i].visible = false;
        if (r.flame) r.flame.visible = false;
      } else {
        if (m.driverBodyMesh && m.driverDefaultBodyMat) m.driverBodyMesh.material = m.driverDefaultBodyMat;
        if (m.driverHeadMesh && m.driverDefaultHeadMat) m.driverHeadMesh.material = m.driverDefaultHeadMat;
        if (m.driverFlame) m.driverFlame.visible = false;
      }
      return;
    }
    const hm = getHeroDriverMats(outfitName);
    if (r) {
      for (let i = 0; i < r.bodyMeshes.length; i++) r.bodyMeshes[i].material = hm.bodyMat;
      for (let i = 0; i < r.legMeshes.length; i++) r.legMeshes[i].material = hm.bodyMat;
      if (r.headMesh) r.headMesh.material = hm.headMat;
      if (r.neckMesh) r.neckMesh.material = hm.headMat;
      for (let i = 0; i < r.handMeshes.length; i++) r.handMeshes[i].material = hm.headMat;
      if (r.hairMesh) {
        r.hairMesh.visible = !!hm.hairMat;
        if (hm.hairMat) r.hairMesh.material = hm.hairMat;
      }
      if (r.accentMesh) r.accentMesh.material = hm.accentMat;
      if (r.visorMesh) {
        r.visorMesh.visible = !!hm.visorMat;
        if (hm.visorMat) r.visorMesh.material = hm.visorMat;
      }
      for (let i = 0; i < r.earMeshes.length; i++) {
        r.earMeshes[i].visible = hm.ears;
        if (hm.ears) r.earMeshes[i].material = hm.headMat;
      }
      if (r.flame) r.flame.visible = hm.flame;
    } else {
      if (m.driverBodyMesh) m.driverBodyMesh.material = hm.bodyMat;
      if (m.driverHeadMesh) m.driverHeadMesh.material = hm.headMat;
      if (m.driverFlame) m.driverFlame.visible = hm.flame;
    }
  }

  function applyVehicleMods(car, mods = {}) {
    if (!car || !car.mesh) return;
    const m = car.mesh;
    if (mods.colorHex != null) {
      m.baseHexColor.setHex(mods.colorHex);
      m.paint.color.setHex(mods.colorHex);
    }
    if (mods.finish) {
      if (mods.finish === 'matte')    { m.paint.roughness = 0.78; m.paint.metalness = 0.12; if ('clearcoat' in m.paint) m.paint.clearcoat = 0.0; }
      else if (mods.finish === 'chrome') { m.paint.roughness = 0.08; m.paint.metalness = 0.96; if ('clearcoat' in m.paint) m.paint.clearcoat = 1.0; }
      else if (mods.finish === 'gloss')  { m.paint.roughness = 0.14; m.paint.metalness = 0.35; if ('clearcoat' in m.paint) m.paint.clearcoat = 1.0; }
      else                              { m.paint.roughness = 0.24; m.paint.metalness = 0.68; if ('clearcoat' in m.paint) m.paint.clearcoat = 0.9; }
      m.paint.needsUpdate = true;
    }
    if (mods.rimHex != null && m.rimMat) {
      for (const ws of m.wheelSpinners) {
        if (ws.userData && ws.userData.rimMat) ws.userData.rimMat.color.setHex(mods.rimHex);
      }
      m.rimMat.color.setHex(mods.rimHex);
    }
    if (mods.bodyMod) {
      if (m.modSpoiler) m.modSpoiler.visible = mods.bodyMod === 'spoiler' || mods.bodyMod === 'full';
      if (m.modBullbar) m.modBullbar.visible = mods.bodyMod === 'bullbar' || mods.bodyMod === 'full';
    }
    if (mods.lightHex != null) {
      m.headMat.emissive.setHex(mods.lightHex);
      m.headMat.color.setHex(mods.lightHex);
      m.beamMat.color.setHex(mods.lightHex);
    }
  }

  function createFX(scene) {
    const parts = [];
    const geo = new T.SphereGeometry(0.22, 6, 6);
    for (let i = 0; i < 96; i++) {
      const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72 }));
      m.visible = false; scene.add(m);
      parts.push({ m, life: 0, maxLife: 1, vx: 0, vy: 0, vz: 0, grav: 0, grow: 1 });
    }
    let pCur = 0;
    function spawn(x, y, z, vx, vy, vz, kind = 'dust', maxLife = 0.7, scale = 1) {
      const p = parts[pCur]; pCur = (pCur + 1) % parts.length;
      p.life = p.maxLife = maxLife; p.vx = vx; p.vy = vy; p.vz = vz;
      p.grav = kind === 'spark' || kind === 'fire' || kind === 'splash' ? 6.5 : 0;
      p.grow = kind === 'spark' ? -0.6 : 1.75;
      const col = kind === 'smoke' ? 0x262626 : kind === 'fire' ? 0xff6a1a : kind === 'spark' ? 0xffe47a : kind === 'hit' ? 0xaa1a1a : kind === 'splash' ? 0xd9f2ff : 0xb2a48c;
      p.m.material.color.setHex(col);
      p.m.position.set(x, y, z); p.m.scale.setScalar(scale); p.m.visible = true;
    }

    const tracers = [];
    const tGeo = new T.BoxGeometry(0.05, 0.05, 1);
    const tMat = new T.MeshBasicMaterial({ color: 0xffe885 });
    for (let i = 0; i < 24; i++) {
      const m = new T.Mesh(tGeo, tMat); m.visible = false; scene.add(m);
      tracers.push({ m, life: 0 });
    }
    let tCur = 0;
    function spawnTracer(x1, y1, z1, x2, y2, z2) {
      const tr = tracers[tCur]; tCur = (tCur + 1) % tracers.length;
      const len = Math.max(0.2, Math.hypot(x2 - x1, y2 - y1, z2 - z1));
      tr.m.position.set((x1 + x2) * 0.5, (y1 + y2) * 0.5, (z1 + z2) * 0.5);
      tr.m.scale.set(1, 1, len); tr.m.lookAt(x2, y2, z2);
      tr.m.visible = true; tr.life = 0.085;
    }

    // Zero-PointLight glowing muzzle flash sprite (eliminates costly per-pixel PointLight shader across entire world!)
    const flashMesh = new T.Mesh(
      new T.SphereGeometry(0.36, 8, 6),
      new T.MeshBasicMaterial({ color: 0xffe082, transparent: true, opacity: 0.92, blending: T.AdditiveBlending, depthWrite: false })
    );
    flashMesh.visible = false;
    scene.add(flashMesh);
    let flashLife = 0;
    function muzzleFlash(x, y, z) {
      flashMesh.position.set(x, y, z);
      flashMesh.scale.setScalar(0.9 + Math.random() * 0.5);
      flashMesh.visible = true;
      flashLife = 0.055;
    }

    function update(dt) {
      if (flashLife > 0) { flashLife -= dt; if (flashLife <= 0) flashMesh.visible = false; }
      for (const p of parts) {
        if (p.life <= 0) continue;
        p.life -= dt; if (p.life <= 0) { p.m.visible = false; continue; }
        p.vy -= p.grav * dt;
        p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt;
        p.m.material.opacity = (p.life / p.maxLife) * 0.72;
        if (p.grow > 0) p.m.scale.addScalar(dt * p.grow); else p.m.scale.multiplyScalar(Math.max(0.2, 1 - dt * 2.5));
      }
      for (const tr of tracers) { if (tr.life > 0) { tr.life -= dt; if (tr.life <= 0) tr.m.visible = false; } }
    }

    return { spawn, spawnTracer, muzzleFlash, update };
  }

  global.GaonEntities = {
    VEHICLE_SPECS, createPerson, buildDetailedHead, setPersonWeapon, animatePerson, createVehicle, applyVehicleMods, setVehicleClearcoat, setDriverOutfit, createFX
  };
})(window);