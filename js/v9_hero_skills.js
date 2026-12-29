'use strict';
// Dhool Nagar v13.6 — Full 12 Avengers Active Hero Skills & Powers Pack
// 60 FPS Android-safe: ZERO PointLights, ZERO MeshPhysicalMaterial, ZERO backdrop-filter blur,
// shared cached geometries & materials, dirty-checked DOM updates, capped VFX lifetime!
(function () {
  const T = THREE;

  const HERO_SKILLS = {
    techfly:   { label: 'REPULSOR', name: 'Repulsor Blast',    cd: 1.0,  col: '#38bdf8', bg: 'rgba(8,47,73,0.88)',   fly: true,  flyLbl: 'JET FLY' },
    shieldcap: { label: 'SHIELD',   name: 'Shield Ricochet',   cd: 2.6,  col: '#60a5fa', bg: 'rgba(30,58,138,0.88)', fly: false },
    thunder:   { label: 'STORM',    name: 'Mjolnir Lightning', cd: 4.0,  col: '#fde047', bg: 'rgba(113,63,18,0.88)', fly: false },
    titan:     { label: 'SMASH',    name: 'Gamma Smash',       cd: 3.8,  col: '#4ade80', bg: 'rgba(20,83,45,0.88)',  fly: false },
    webhero:   { label: 'WEB ZIP',  name: 'Web Zip & Snare',   cd: 1.8,  col: '#f8fafc', bg: 'rgba(127,29,29,0.88)', fly: false },
    scarlet:   { label: 'CHAOS',    name: 'Chaos Telekinesis', cd: 3.5,  col: '#fb7185', bg: 'rgba(136,19,55,0.88)', fly: false },
    mystic:    { label: 'PORTAL',   name: 'Portal Blink',      cd: 3.0,  col: '#fbbf24', bg: 'rgba(120,53,15,0.88)', fly: false },
    emerald:   { label: 'DAGGERS',  name: 'Dagger Storm',      cd: 3.2,  col: '#34d399', bg: 'rgba(6,78,59,0.88)',   fly: false },
    panther:   { label: 'PULSE',    name: 'Kinetic Pulse',     cd: 3.6,  col: '#c084fc', bg: 'rgba(59,7,100,0.88)',  fly: false },
    archer:    { label: 'ARROW',    name: 'Explosive Arrow',   cd: 2.1,  col: '#e879f9', bg: 'rgba(74,4,78,0.88)',   fly: false },
    widow:     { label: 'SHOCK',    name: 'Stinger Shock',     cd: 2.3,  col: '#22d3ee', bg: 'rgba(22,78,99,0.88)',  fly: false },
    vision:    { label: 'BEAM',     name: 'Mind-Stone Beam',   cd: 2.6,  col: '#facc15', bg: 'rgba(127,29,29,0.88)', fly: true,  flyLbl: 'PHASE' }
  };

  // Inject zero-blur crisp HUD styles
  const st = document.createElement('style');
  st.textContent = `
    #heroPowerBtn {
      display: none; position: fixed;
      right: calc(20px + env(safe-area-inset-right));
      bottom: calc(198px + env(safe-area-inset-bottom));
      width: 68px; height: 68px; border-radius: 50%;
      padding: 4px; border: none; background: transparent;
      z-index: 15; cursor: pointer;
      box-shadow: 0 5px 16px rgba(0,0,0,0.62);
      will-change: transform;
    }
    #heroPowerBtn:active { transform: scale(0.92); }
    #heroPowerInner {
      width: 100%; height: 100%; border-radius: 50%;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      border: 2px solid rgba(255,255,255,0.82);
      color: #fff; text-shadow: 0 1px 3px #000;
      font: 900 10px/1 system-ui, sans-serif; letter-spacing: 0.4px;
    }
    #heroPowerIcon { font-size: 19px; line-height: 1; margin-bottom: 2px; }
    #heroPowerLbl { font-size: 8.5px; font-weight: 900; letter-spacing: 0.5px; }
    #heroPowerCd { font-size: 8px; color: #ffe082; margin-top: 1px; display: none; }
    #heroFlyBtn {
      display: none; position: fixed;
      right: calc(24px + env(safe-area-inset-right));
      bottom: calc(274px + env(safe-area-inset-bottom));
      padding: 7px 12px; border-radius: 99px;
      border: 2px solid #7dd3fc; background: rgba(12,74,110,0.88);
      color: #e0f2fe; font: 900 10px/1 system-ui, sans-serif; letter-spacing: 0.6px;
      z-index: 15; cursor: pointer;
      box-shadow: 0 4px 12px rgba(0,0,0,0.55);
    }
    #heroFlyBtn.on {
      background: #0284c7; border-color: #fef08a; color: #fff;
      box-shadow: 0 0 14px rgba(56,189,248,0.85);
    }
  `;
  document.head.appendChild(st);

  const ICONS = {
    techfly: '⚡', shieldcap: '🛡', thunder: '🌩', titan: '💥',
    webhero: '🕸', scarlet: '🔮', mystic: '🌀', emerald: '🗡',
    panther: '🐾', archer: '🏹', widow: '✦', vision: '☀'
  };

  // Create HUD Buttons
  const pBtn = document.createElement('button');
  pBtn.id = 'heroPowerBtn';
  pBtn.type = 'button';
  pBtn.innerHTML = `<div id="heroPowerInner"><div id="heroPowerIcon">⚡</div><div id="heroPowerLbl">POWER</div><div id="heroPowerCd"></div></div>`;
  document.body.appendChild(pBtn);

  const fBtn = document.createElement('button');
  fBtn.id = 'heroFlyBtn';
  fBtn.type = 'button';
  fBtn.textContent = '▲ FLY';
  document.body.appendChild(fBtn);

  const pInner = pBtn.querySelector('#heroPowerInner');
  const pIcon  = pBtn.querySelector('#heroPowerIcon');
  const pLbl   = pBtn.querySelector('#heroPowerLbl');
  const pCd    = pBtn.querySelector('#heroPowerCd');

  // Shared Geometries & Cached Materials (0 PointLights, 0 shader stalls!)
  const _matCache = {};
  function addMat(hex, opacity = 0.85) {
    const k = hex + '_' + opacity;
    if (!_matCache[k]) {
      _matCache[k] = new T.MeshBasicMaterial({
        color: hex, transparent: true, opacity, depthWrite: false,
        side: T.DoubleSide, blending: T.AdditiveBlending
      });
    }
    return _matCache[k];
  }
  const _geoRing   = new T.RingGeometry(0.55, 1.0, 24);
  _geoRing.rotateX(-Math.PI / 2);
  const _geoSphere = new T.SphereGeometry(1.0, 12, 10);
  const _geoBolt   = new T.CylinderGeometry(0.22, 0.55, 38, 7, 1, true);
  const _geoBeam   = new T.CylinderGeometry(0.11, 0.14, 1.0, 7, 1, true);
  _geoBeam.rotateX(Math.PI / 2);
  const _geoLine   = new T.CylinderGeometry(0.032, 0.032, 1.0, 5, 1, true);
  _geoLine.rotateX(Math.PI / 2);
  const _geoDagger = new T.ConeGeometry(0.09, 0.9, 4);
  _geoDagger.rotateX(Math.PI / 2);
  const _geoArrow  = new T.CylinderGeometry(0.035, 0.045, 1.1, 5);
  _geoArrow.rotateX(Math.PI / 2);
  const _geoShield = new T.CylinderGeometry(0.42, 0.42, 0.06, 16);

  // Shield texture matching shieldcap
  const shCanvas = document.createElement('canvas');
  shCanvas.width = 128; shCanvas.height = 128;
  const sctx = shCanvas.getContext('2d');
  [[64, '#991b1b'], [51, '#e2e8f0'], [38, '#991b1b'], [24, '#1d3c72']].forEach(([r, col]) => {
    sctx.fillStyle = col; sctx.beginPath(); sctx.arc(64, 64, r, 0, Math.PI * 2); sctx.fill();
  });
  sctx.fillStyle = '#f8fafc'; sctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 === 0 ? 18 : 7.5;
    if (i === 0) sctx.moveTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r);
    else sctx.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r);
  }
  sctx.closePath(); sctx.fill();
  const shTex = new T.CanvasTexture(shCanvas);
  shTex.encoding = T.sRGBEncoding;
  const _shieldMat = new T.MeshBasicMaterial({ map: shTex });

  // Active VFX & Projectiles pools
  const vfxList = [];   // { mesh, t, dur, update(p, dt) }
  const projList = [];  // active moving projectiles (shield, dagger, arrow, repulsor)
  let _webPull = null;  // { tx, ty, tz, t, dur }
  let _slamState = null;// { vx, vz, t, landed }
  let _flyActive = false;
  let _flyHeld = false;
  let _lastHero = '';
  let _lastPct = -1;
  let _lastCdStr = '';
  let _lastShow = false;
  let _lastFlyShow = false;
  let _armorRegenAcc = 0;
  let _speedBuffT = 0;
  const cooldowns = {};
  const _tmpDir = new T.Vector3();

  function spawnRing(scene, x, y, z, color, startR, endR, dur, opacity = 0.88) {
    const mat = addMat(color, opacity).clone();
    const m = new T.Mesh(_geoRing, mat);
    m.position.set(x, y + 0.14, z);
    m.scale.set(startR, 1, startR);
    scene.add(m);
    vfxList.push({
      mesh: m, t: 0, dur, disposeMat: true,
      update(p) {
        const s = startR + (endR - startR) * p;
        m.scale.set(s, 1, s);
        mat.opacity = opacity * (1 - p);
      }
    });
  }

  function spawnDome(scene, x, y, z, color, startR, endR, dur, opacity = 0.42) {
    const mat = addMat(color, opacity).clone();
    const m = new T.Mesh(_geoSphere, mat);
    m.position.set(x, y + 1.0, z);
    m.scale.setScalar(startR);
    scene.add(m);
    vfxList.push({
      mesh: m, t: 0, dur, disposeMat: true,
      update(p) {
        const s = startR + (endR - startR) * p;
        m.scale.setScalar(s);
        mat.opacity = opacity * (1 - p * p);
      }
    });
  }

  function spawnBeamBetween(scene, ax, ay, az, bx, by, bz, color, dur, radius = 1.0, useLine = false) {
    const mat = addMat(color, 0.94).clone();
    const m = new T.Mesh(useLine ? _geoLine : _geoBeam, mat);
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    const dist = Math.hypot(dx, dy, dz) || 1;
    m.position.set((ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5);
    m.scale.set(radius, radius, dist);
    m.lookAt(bx, by, bz);
    scene.add(m);
    vfxList.push({
      mesh: m, t: 0, dur, disposeMat: true,
      update(p) {
        mat.opacity = 0.94 * (1 - p);
        if (!useLine) m.scale.set(radius * (1 - p * 0.45), radius * (1 - p * 0.45), dist);
      }
    });
  }

  function spawnBolt(scene, x, y, z, color, dur = 0.36) {
    const mat = addMat(color, 0.95).clone();
    const m = new T.Mesh(_geoBolt, mat);
    m.position.set(x, y + 18, z);
    scene.add(m);
    vfxList.push({
      mesh: m, t: 0, dur, disposeMat: true,
      update(p) {
        const s = 1.35 * (1 - p * 0.72);
        m.scale.set(s, 1, s);
        mat.opacity = 0.95 * (1 - p);
      }
    });
  }

  function pushArea(dn, cx, cz, radius, npcDmg, carDmg, pushForce, sparkType = 'spark', launchUp = 0) {
    const { npcs, vehicles, FX, damageNPC, damageCar, addWanted } = dn;
    let hits = 0;
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      if (n.dead) continue;
      const dx = n.x - cx, dz = n.z - cz;
      const d = Math.hypot(dx, dz);
      if (d <= radius) {
        hits++;
        damageNPC(n, npcDmg, true);
        const inv = 1 / Math.max(0.4, d);
        if (n.role !== 'cyborg' && !n.dead) {
          n.x += dx * inv * Math.min(4.2, pushForce * 0.25);
          n.z += dz * inv * Math.min(4.2, pushForce * 0.25);
          n.fleeT = 8;
        }
        FX.spawn(n.x, n.y + 1.2, n.z, dx * inv * 4, 2.2 + launchUp, dz * inv * 4, sparkType, 0.38, 0.85);
      }
    }
    for (let i = 0; i < vehicles.length; i++) {
      const c = vehicles[i];
      if (c.destroyed || c === dn.S.drivingCar) continue;
      const dx = c.x - cx, dz = c.z - cz;
      const d = Math.hypot(dx, dz);
      if (d <= radius + (c.spec ? c.spec.halfW : 1.2)) {
        const inv = 1 / Math.max(0.8, d);
        c.v = Math.min(24, (c.v || 0) * 0.35 + pushForce * 0.42);
        c.latV = (c.latV || 0) + (dx * inv) * pushForce * 0.14;
        if (launchUp > 0 && c.spec && !c.spec.isPlane) c.vy = Math.max(c.vy || 0, launchUp * 1.15);
        if (carDmg > 0) damageCar(c, carDmg);
        if (c.isPolice && addWanted) addWanted(1);
        hits++;
      }
    }
    return hits;
  }

  function aimDirection(dn) {
    const cam = dn.getCam ? dn.getCam() : null;
    if (cam) {
      cam.getWorldDirection(_tmpDir);
      _tmpDir.normalize();
      return _tmpDir;
    }
    _tmpDir.set(Math.sin(dn.S.face), 0, Math.cos(dn.S.face));
    return _tmpDir;
  }

  function safeClearPos(dn, x, z, radius = 0.5) {
    const cols = dn.W.boxColliders;
    for (let i = 0; i < cols.length; i++) {
      const b = cols[i];
      if (x + radius > b.minX && x - radius < b.maxX && z + radius > b.minZ && z - radius < b.maxZ && dn.S.y < b.topY - 0.3) {
        return false;
      }
    }
    return true;
  }

  function triggerPower() {
    const dn = window.__DN;
    if (!dn || !dn.isStarted() || (dn.isBlocked && dn.isBlocked())) return;
    if (dn.S.drivingCar || dn.S.drivingTrain) return;
    const heroKey = dn.getActiveOutfit ? dn.getActiveOutfit() : '';
    const spec = HERO_SKILLS[heroKey];
    if (!spec) return;
    const rem = cooldowns[heroKey] || 0;
    if (rem > 0) return;

    cooldowns[heroKey] = spec.cd;
    const { S, scene, FX, Aud, CamCtrl, npcs, vehicles, surfaceInfo, W, showMsg, damageNPC, damageCar } = dn;
    const dir = aimDirection(dn);
    // Align character face toward camera forward for crisp skill casting
    S.face = Math.atan2(dir.x, dir.z);
    if (dn.setSwordSwing) dn.setSwordSwing(0.95);

    const sx = S.x + Math.sin(S.face) * 0.7;
    const sy = S.y + 1.38;
    const sz = S.z + Math.cos(S.face) * 0.7;

    if (heroKey === 'techfly') {
      // Twin Cyan Repulsor Beam Blast!
      if (Aud.heroZap) Aud.heroZap(1120, 260, 0.24); else Aud.gun('shotgun');
      CamCtrl.addShake(0.14);
      const range = 34;
      let hx = sx + dir.x * range, hy = sy + dir.y * range, hz = sz + dir.z * range;
      let hit = false;
      for (let d = 1.4; d <= range; d += 0.9) {
        const px = sx + dir.x * d, py = sy + dir.y * d, pz = sz + dir.z * d;
        if (py <= 0.15) { hx = px; hy = 0.2; hz = pz; hit = true; break; }
        for (let i = 0; i < npcs.length; i++) {
          const n = npcs[i];
          if (!n.dead && Math.hypot(px - n.x, pz - n.z) < 1.15 && Math.abs(py - (n.y + 1.0)) < 1.4) {
            hx = px; hy = py; hz = pz; hit = true; break;
          }
        }
        if (hit) break;
        for (let i = 0; i < vehicles.length; i++) {
          const c = vehicles[i];
          if (!c.destroyed && Math.hypot(px - c.x, pz - c.z) < (c.spec ? c.spec.halfW + 0.9 : 2.0) && py <= c.y + 2.4) {
            hx = px; hy = py; hz = pz; hit = true; break;
          }
        }
        if (hit) break;
      }
      spawnBeamBetween(scene, sx - Math.cos(S.face) * 0.28, sy, sz + Math.sin(S.face) * 0.28, hx, hy, hz, 0x38bdf8, 0.24, 0.95);
      spawnBeamBetween(scene, sx + Math.cos(S.face) * 0.28, sy, sz - Math.sin(S.face) * 0.28, hx, hy, hz, 0xbae6fd, 0.20, 0.65);
      spawnDome(scene, hx, hy - 0.8, hz, 0x38bdf8, 0.5, 4.2, 0.32, 0.62);
      spawnRing(scene, hx, Math.max(0, hy - 0.4), hz, 0x7dd3fc, 0.6, 5.2, 0.34, 0.85);
      pushArea(dn, hx, hz, 5.8, 95, 65, 16, 'spark', 3.5);
      for (let i = 0; i < 6; i++) FX.spawn(hx, hy, hz, (Math.random() - 0.5) * 6, 1.5 + Math.random() * 4, (Math.random() - 0.5) * 6, 'spark', 0.34, 0.95);
      showMsg('⚡ REPULSOR BLAST!', 1.0);

    } else if (heroKey === 'shieldcap') {
      // Ricocheting Vibranium Star Shield Throw (bounces up to 4 targets then returns!)
      if (Aud.shieldHit) Aud.shieldHit(); else Aud.punch();
      const capRig = dn.getOutfits ? dn.getOutfits().shieldcap : null;
      if (capRig && capRig.sigWeapon) capRig.sigWeapon.visible = false;
      const mesh = new T.Mesh(_geoShield, _shieldMat);
      mesh.position.set(sx, sy, sz);
      scene.add(mesh);
      const speed = 28;
      projList.push({
        type: 'shield', mesh, x: sx, y: sy, z: sz,
        vx: dir.x * speed, vy: dir.y * speed * 0.4, vz: dir.z * speed,
        speed, t: 0, maxT: 2.3, hits: new Set(), bounces: 0, returning: false,
        onDone: () => { if (capRig && capRig.sigWeapon) capRig.sigWeapon.visible = true; }
      });
      CamCtrl.addShake(0.08);
      showMsg('🛡 SHIELD THROW!', 1.0);

    } else if (heroKey === 'thunder') {
      // Mjolnir Sky-to-Ground Lightning Strike + Massive Shockwave!
      Aud.thunder();
      if (Aud.heroZap) Aud.heroZap(540, 110, 0.42);
      CamCtrl.addShake(0.36);
      // Pick closest enemy in front or 10m ahead
      let tx = S.x + dir.x * 11, tz = S.z + dir.z * 11;
      let bestD = 18;
      for (let i = 0; i < npcs.length; i++) {
        const n = npcs[i];
        if (n.dead || n.role === 'cyborg') continue;
        const d = Math.hypot(n.x - S.x, n.z - S.z);
        if (d < bestD && (n.role === 'gunda' || n.role === 'skeleton' || d < 12)) {
          bestD = d; tx = n.x; tz = n.z;
        }
      }
      const ty = surfaceInfo(tx, tz, W.ramps).y;
      spawnBolt(scene, tx, ty, tz, 0xfef08a, 0.44);
      spawnBolt(scene, tx + 0.8, ty, tz - 0.5, 0x60a5fa, 0.30);
      spawnRing(scene, tx, ty, tz, 0xfde047, 1.0, 14.5, 0.52, 0.94);
      spawnRing(scene, tx, ty + 0.25, tz, 0x60a5fa, 0.6, 11.0, 0.42, 0.85);
      spawnDome(scene, tx, ty, tz, 0xfef9c3, 0.8, 6.2, 0.34, 0.55);
      pushArea(dn, tx, tz, 14.5, 130, 88, 22, 'fire', 5.2);
      for (let i = 0; i < 10; i++) {
        FX.spawn(tx + (Math.random() - 0.5) * 4, ty + 0.5, tz + (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 9, 3 + Math.random() * 6, (Math.random() - 0.5) * 9, 'spark', 0.45, 1.15);
      }
      showMsg('🌩 MJOLNIR LIGHTNING!', 1.2);

    } else if (heroKey === 'titan') {
      // Hulk Gamma Smash Leap + Ground Slam!
      if (Aud.heroSmash) Aud.heroSmash(); else Aud.explode();
      S.vy = 11.5;
      _slamState = { vx: dir.x * 16.5, vz: dir.z * 16.5, t: 0, maxT: 0.9 };
      spawnRing(scene, S.x, S.y, S.z, 0x4ade80, 0.7, 5.5, 0.30, 0.75);
      CamCtrl.addShake(0.18);
      showMsg('💥 GAMMA SMASH!', 1.1);

    } else if (heroKey === 'webhero') {
      // Web Zip forward + Snare shockwave!
      if (Aud.webZip) Aud.webZip(); else Aud.jump();
      let tx = S.x + dir.x * 19, tz = S.z + dir.z * 19, ty = Math.max(S.y + 3.2, surfaceInfo(tx, tz, W.ramps).y + 2.6);
      // Snap to nearest enemy ahead if within 22m
      for (let i = 0; i < npcs.length; i++) {
        const n = npcs[i];
        if (n.dead) continue;
        const dx = n.x - S.x, dz = n.z - S.z, d = Math.hypot(dx, dz);
        if (d > 2.5 && d < 22 && (dx * dir.x + dz * dir.z) / d > 0.78) {
          tx = n.x; tz = n.z; ty = n.y + 1.1;
          damageNPC(n, 48, true);
          spawnRing(scene, tx, n.y, tz, 0xffffff, 0.4, 2.8, 0.32, 0.92);
          break;
        }
      }
      // Keep destination outside building solid walls
      for (let k = 0; k < 12; k++) {
        if (safeClearPos(dn, tx, tz, 0.48)) break;
        tx = S.x + (tx - S.x) * 0.82;
        tz = S.z + (tz - S.z) * 0.82;
      }
      spawnBeamBetween(scene, sx, sy, sz, tx, ty, tz, 0xf8fafc, 0.42, 0.95, true);
      _webPull = { tx, ty, tz, t: 0, dur: 0.34 };
      showMsg('🕸 WEB ZIP!', 0.9);

    } else if (heroKey === 'scarlet') {
      // Crimson Chaos Telekinesis Dome + Heal + Blast!
      if (Aud.portal) Aud.portal(); else Aud.explode();
      CamCtrl.addShake(0.24);
      spawnDome(scene, S.x, S.y, S.z, 0xf43f5e, 0.9, 11.5, 0.52, 0.48);
      spawnRing(scene, S.x, S.y + 0.15, S.z, 0xfb7185, 1.0, 12.8, 0.55, 0.92);
      spawnRing(scene, S.x, S.y + 1.25, S.z, 0xdc2626, 0.8, 10.2, 0.48, 0.84);
      pushArea(dn, S.x, S.z, 12.5, 105, 58, 24, 'fire', 4.6);
      S.hp = Math.min(S.maxHp, S.hp + 15);
      showMsg('🔮 CHAOS HEX (+15 HP)!', 1.2);

    } else if (heroKey === 'mystic') {
      // Mystic Golden Mandala Portal Blink!
      if (Aud.portal) Aud.portal(); else Aud.checkpoint();
      spawnRing(scene, S.x, S.y + 0.2, S.z, 0xf59e0b, 0.5, 3.8, 0.50, 0.95);
      spawnRing(scene, S.x, S.y + 1.1, S.z, 0xfde047, 0.4, 2.8, 0.45, 0.85);
      let bx = S.x + dir.x * 16, bz = S.z + dir.z * 16;
      for (let k = 0; k < 14; k++) {
        if (safeClearPos(dn, bx, bz, 0.55)) break;
        bx = S.x + (bx - S.x) * 0.82;
        bz = S.z + (bz - S.z) * 0.82;
      }
      S.x = bx; S.z = bz;
      S.y = Math.max(surfaceInfo(bx, bz, W.ramps).y + 0.15, S.y);
      S.vy = Math.max(S.vy, 1.8);
      spawnRing(scene, bx, S.y + 0.2, bz, 0xfbbf24, 0.5, 6.8, 0.48, 0.95);
      spawnDome(scene, bx, S.y, bz, 0xf59e0b, 0.4, 4.4, 0.36, 0.38);
      pushArea(dn, bx, bz, 7.2, 72, 32, 16, 'spark', 2.4);
      CamCtrl.addShake(0.14);
      showMsg('🌀 PORTAL BLINK!', 1.0);

    } else if (heroKey === 'emerald') {
      // Emerald Trickster 5-Dagger Fan Storm + Ghost Dash!
      if (Aud.heroZap) Aud.heroZap(960, 420, 0.20); else Aud.punch();
      const spread = [-0.36, -0.18, 0, 0.18, 0.36];
      const baseA = Math.atan2(dir.x, dir.z);
      for (let i = 0; i < spread.length; i++) {
        const a = baseA + spread[i];
        const m = new T.Mesh(_geoDagger, addMat(i % 2 === 0 ? 0x10b981 : 0xfbbf24, 0.96));
        m.position.set(sx, sy, sz);
        m.rotation.y = a;
        scene.add(m);
        projList.push({
          type: 'dagger', mesh: m, x: sx, y: sy, z: sz,
          vx: Math.sin(a) * 32, vy: dir.y * 12, vz: Math.cos(a) * 32,
          t: 0, maxT: 0.95, hits: new Set()
        });
      }
      // Sleek forward illusion dash
      const dx = S.x + dir.x * 5.2, dz = S.z + dir.z * 5.2;
      if (safeClearPos(dn, dx, dz, 0.48)) {
        spawnDome(scene, S.x, S.y, S.z, 0x10b981, 0.4, 2.2, 0.28, 0.48);
        S.x = dx; S.z = dz;
      }
      _speedBuffT = 3.0;
      showMsg('🗡 DAGGER STORM!', 1.0);

    } else if (heroKey === 'panther') {
      // Vibranium Kinetic Energy Pulse!
      if (Aud.heroSmash) Aud.heroSmash(); else Aud.explode();
      CamCtrl.addShake(0.28);
      spawnDome(scene, S.x, S.y, S.z, 0xa855f7, 0.6, 11.2, 0.44, 0.60);
      spawnRing(scene, S.x, S.y + 0.12, S.z, 0xc084fc, 0.8, 12.6, 0.46, 0.95);
      pushArea(dn, S.x, S.z, 12.0, 115, 72, 22, 'spark', 4.5);
      _speedBuffT = 4.2;
      S.armor = Math.min(S.maxArmor, S.armor + 10);
      showMsg('🐾 KINETIC PULSE!', 1.1);

    } else if (heroKey === 'archer') {
      // High-Velocity Explosive Purple Trick Arrow!
      if (Aud.webZip) Aud.webZip(); else Aud.gun('rifle');
      const m = new T.Mesh(_geoArrow, addMat(0xe879f9, 0.98));
      m.position.set(sx, sy, sz);
      m.lookAt(sx + dir.x * 10, sy + dir.y * 10, sz + dir.z * 10);
      scene.add(m);
      projList.push({
        type: 'arrow', mesh: m, x: sx, y: sy, z: sz,
        vx: dir.x * 46, vy: dir.y * 46 + 1.2, vz: dir.z * 46,
        t: 0, maxT: 1.4, hits: new Set()
      });
      CamCtrl.addShake(0.06);
      showMsg('🏹 EXPLOSIVE ARROW!', 0.9);

    } else if (heroKey === 'widow') {
      // Dual Stinger Chain-Lightning Shock!
      if (Aud.heroZap) Aud.heroZap(1480, 380, 0.28); else Aud.gun('pistol');
      CamCtrl.addShake(0.14);
      spawnRing(scene, S.x, S.y + 0.15, S.z, 0x22d3ee, 0.6, 9.8, 0.34, 0.92);
      let hitCount = 0;
      for (let i = 0; i < npcs.length; i++) {
        const n = npcs[i];
        if (n.dead) continue;
        if (Math.hypot(n.x - S.x, n.z - S.z) <= 10.5) {
          spawnBeamBetween(scene, S.x, S.y + 1.2, S.z, n.x, n.y + 1.1, n.z, 0x22d3ee, 0.32, 0.72, true);
          damageNPC(n, 88, true);
          n.fleeT = 7;
          hitCount++;
          FX.spawn(n.x, n.y + 1.2, n.z, 0, 2.6, 0, 'spark', 0.32, 0.85);
        }
      }
      for (let i = 0; i < vehicles.length; i++) {
        const c = vehicles[i];
        if (!c.destroyed && c !== S.drivingCar && Math.hypot(c.x - S.x, c.z - S.z) <= 10.5) {
          spawnBeamBetween(scene, S.x, S.y + 1.2, S.z, c.x, c.y + 1.0, c.z, 0x67e8f9, 0.28, 0.8, true);
          damageCar(c, 42);
        }
      }
      _speedBuffT = 2.4;
      showMsg(hitCount > 0 ? `✦ STINGER SHOCK (${hitCount})!` : '✦ STINGER PULSE!', 1.0);

    } else if (heroKey === 'vision') {
      // Solar Mind-Stone Forehead Laser Beam + Hover Boost!
      if (Aud.heroZap) Aud.heroZap(680, 1280, 0.34); else Aud.gun('shotgun');
      CamCtrl.addShake(0.18);
      const hy0 = S.y + 1.62;
      const range = 40;
      let hx = S.x + dir.x * range, hy = hy0 + dir.y * range, hz = S.z + dir.z * range;
      let hit = false;
      for (let d = 1.6; d <= range; d += 0.9) {
        const px = S.x + dir.x * d, py = hy0 + dir.y * d, pz = S.z + dir.z * d;
        if (py <= 0.15) { hx = px; hy = 0.2; hz = pz; hit = true; break; }
        for (let i = 0; i < npcs.length; i++) {
          const n = npcs[i];
          if (!n.dead && Math.hypot(px - n.x, pz - n.z) < 1.15 && Math.abs(py - (n.y + 1.0)) < 1.45) {
            damageNPC(n, 140, true);
            hx = px; hy = py; hz = pz; hit = true; break;
          }
        }
        if (hit) break;
        for (let i = 0; i < vehicles.length; i++) {
          const c = vehicles[i];
          if (!c.destroyed && Math.hypot(px - c.x, pz - c.z) < (c.spec ? c.spec.halfW + 0.9 : 2.0) && py <= c.y + 2.5) {
            damageCar(c, 85);
            hx = px; hy = py; hz = pz; hit = true; break;
          }
        }
        if (hit) break;
      }
      spawnBeamBetween(scene, S.x, hy0, S.z, hx, hy, hz, 0xfde047, 0.34, 1.15);
      spawnBeamBetween(scene, S.x, hy0, S.z, hx, hy, hz, 0xffffff, 0.22, 0.45);
      spawnDome(scene, hx, Math.max(0, hy - 0.6), hz, 0xfacc15, 0.4, 4.4, 0.32, 0.62);
      pushArea(dn, hx, hz, 5.2, 75, 55, 14, 'fire', 2.8);
      if (S.vy < 4.5) S.vy = 5.0; // slight aerial phase hop
      showMsg('☀ MIND-STONE BEAM!', 1.0);
    }
  }

  // Bind UI & Keyboard Shortcuts
  pBtn.addEventListener('click', (e) => { e.stopPropagation(); triggerPower(); });
  pBtn.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); triggerPower(); }, { passive: false });

  fBtn.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); _flyHeld = true; _flyActive = true; fBtn.classList.add('on'); }, { passive: false });
  fBtn.addEventListener('touchend',   (e) => { e.preventDefault(); e.stopPropagation(); _flyHeld = false; }, { passive: false });
  fBtn.addEventListener('touchcancel',(e) => { _flyHeld = false; }, { passive: false });
  fBtn.addEventListener('mousedown',  (e) => { e.stopPropagation(); _flyHeld = true; _flyActive = true; fBtn.classList.add('on'); });
  window.addEventListener('mouseup',  () => { _flyHeld = false; });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyV' || e.code === 'KeyX') triggerPower();
    if (e.code === 'KeyQ') _flyHeld = true;
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'KeyQ') _flyHeld = false;
  });

  // Main per-frame update hook called from game.js
  window.__DN_HERO_SKILLS_TICK = function (dt, now) {
    const dn = window.__DN;
    if (!dn || !dn.isStarted()) return;
    const { S, scene, FX, Aud, CamCtrl, npcs, vehicles, surfaceInfo, W, damageNPC, damageCar } = dn;
    const heroKey = dn.getActiveOutfit ? dn.getActiveOutfit() : '';
    const spec = HERO_SKILLS[heroKey];
    const inVeh = !!(S.drivingCar || S.drivingTrain);
    // Avoid keeping a stale flight boost or shield-hidden state when swapping outfits
    if (heroKey !== 'techfly' && heroKey !== 'vision' && _flyActive) {
      _flyActive = false; _flyHeld = false; fBtn.classList.remove('on');
    }

    // Tick all cooldowns
    for (const k in cooldowns) {
      if (cooldowns[k] > 0) cooldowns[k] = Math.max(0, cooldowns[k] - dt);
    }

    // Dirty-checked HUD visibility & conic cooldown ring
    const show = !!spec && !inVeh && !(dn.isBlocked && dn.isBlocked());
    if (show !== _lastShow) { _lastShow = show; pBtn.style.display = show ? 'block' : 'none'; }
    const showFly = show && !!spec.fly;
    if (showFly !== _lastFlyShow) { _lastFlyShow = showFly; fBtn.style.display = showFly ? 'block' : 'none'; }
    if (!showFly && _flyActive) { _flyActive = false; _flyHeld = false; fBtn.classList.remove('on'); }

    if (show) {
      if (heroKey !== _lastHero) {
        _lastHero = heroKey;
        pInner.style.background = spec.bg;
        pInner.style.borderColor = spec.col;
        pIcon.textContent = ICONS[heroKey] || '⚡';
        pLbl.textContent = spec.label;
        if (spec.fly) fBtn.textContent = '▲ ' + (spec.flyLbl || 'FLY');
        _lastPct = -1;
      }
      const rem = cooldowns[heroKey] || 0;
      const pct = rem > 0 ? Math.min(100, Math.round((1 - rem / spec.cd) * 100)) : 100;
      if (pct !== _lastPct) {
        _lastPct = pct;
        pBtn.style.background = pct >= 100
          ? spec.col
          : `conic-gradient(${spec.col} ${pct * 3.6}deg, rgba(15,23,42,0.72) 0deg)`;
        pBtn.style.opacity = pct >= 100 ? '1' : '0.86';
      }
      const cdStr = rem > 0 ? rem.toFixed(1) + 's' : '';
      if (cdStr !== _lastCdStr) {
        _lastCdStr = cdStr;
        pCd.textContent = cdStr;
        pCd.style.display = cdStr ? 'block' : 'none';
      }
    }

    // Passive Hero Perks
    if (!inVeh && heroKey === 'shieldcap' && S.armor < S.maxArmor) {
      _armorRegenAcc += dt * 1.4;
      if (_armorRegenAcc >= 1) { S.armor = Math.min(S.maxArmor, S.armor + 1); _armorRegenAcc -= 1; }
    }
    if (_speedBuffT > 0 && !inVeh) {
      _speedBuffT = Math.max(0, _speedBuffT - dt);
      const d = aimDirection(dn);
      if (S.speed > 2.5) {
        S.x += d.x * dt * 2.8;
        S.z += d.z * dt * 2.8;
      }
    }

    // Aerial Jet Flight (Iron-Man Tech Flyer) & Phasing Hover (Vision)!
    if (showFly && !inVeh) {
      const gY = surfaceInfo(S.x, S.z, W.ramps).y;
      if (_flyHeld) {
        _flyActive = true;
        const maxH = heroKey === 'techfly' ? 68 : 42;
        if (S.y < maxH) S.vy = Math.min(18, S.vy + 42 * dt);
        else S.vy = Math.max(0, S.vy * 0.85);
        const d = aimDirection(dn);
        S.x += d.x * 16.5 * dt;
        S.z += d.z * 16.5 * dt;
        S.face = Math.atan2(d.x, d.z);
        if (Math.random() < 0.45) {
          FX.spawn(S.x - d.x * 0.3, S.y + 0.12, S.z - d.z * 0.3, (Math.random() - 0.5) * 1.2, -3.5, (Math.random() - 0.5) * 1.2, heroKey === 'techfly' ? 'spark' : 'dust', 0.28, 0.72);
        }
      } else if (_flyActive) {
        if (S.y <= gY + 0.25) {
          _flyActive = false;
          fBtn.classList.remove('on');
        } else {
          // Gentle gliding cruise until landing
          S.vy = Math.max(-5.5, S.vy - 1.2 * dt);
        }
      }
    }

    // Active Web-Zip Pull
    if (_webPull) {
      _webPull.t += dt;
      const k = Math.min(1, dt * 13);
      S.x += (_webPull.tx - S.x) * k;
      S.z += (_webPull.tz - S.z) * k;
      S.y += (_webPull.ty - S.y) * k;
      S.vy = 2.5;
      if (_webPull.t >= _webPull.dur || Math.hypot(_webPull.tx - S.x, _webPull.tz - S.z) < 1.3) {
        _webPull = null;
        S.vy = 6.2; // crisp acrobatic vault flip at top of zip!
      }
    }

    // Active Hulk Gamma Smash Leap & Ground Impact!
    if (_slamState) {
      _slamState.t += dt;
      if (safeClearPos(dn, S.x + _slamState.vx * dt, S.z + _slamState.vz * dt, 0.52)) {
        S.x += _slamState.vx * dt;
        S.z += _slamState.vz * dt;
      }
      const gY = surfaceInfo(S.x, S.z, W.ramps).y;
      if (_slamState.t > 0.18 && (S.y <= gY + 0.22 || _slamState.t >= _slamState.maxT)) {
        _slamState = null;
        Aud.explode();
        CamCtrl.addShake(0.45);
        spawnRing(scene, S.x, gY, S.z, 0x4ade80, 1.0, 15.0, 0.52, 0.96);
        spawnRing(scene, S.x, gY + 0.15, S.z, 0xfef08a, 0.8, 10.5, 0.40, 0.85);
        spawnDome(scene, S.x, gY, S.z, 0x22c55e, 0.8, 6.2, 0.32, 0.48);
        pushArea(dn, S.x, S.z, 14.5, 140, 95, 26, 'dust', 5.8);
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          FX.spawn(S.x + Math.cos(a) * 1.4, gY + 0.2, S.z + Math.sin(a) * 1.4, Math.cos(a) * 7, 3.8 + Math.random() * 3, Math.sin(a) * 7, 'dust', 0.45, 1.15);
        }
      }
    }

    // Update Active Projectiles (Shield Ricochet, Daggers, Explosive Arrow)
    for (let i = projList.length - 1; i >= 0; i--) {
      const p = projList[i];
      p.t += dt;
      let done = false;

      if (p.type === 'shield') {
        p.mesh.rotation.y += dt * 22;
        if (p.returning) {
          const tx = S.x, ty = S.y + 1.25, tz = S.z;
          const dx = tx - p.x, dy = ty - p.y, dz = tz - p.z;
          const d = Math.hypot(dx, dy, dz) || 1;
          if (d < 1.35) { done = true; }
          else { p.x += (dx / d) * 34 * dt; p.y += (dy / d) * 34 * dt; p.z += (dz / d) * 34 * dt; }
        } else {
          p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
          if (p.t > 0.72) p.returning = true;
        }
        p.mesh.position.set(p.x, p.y, p.z);
        for (let j = 0; j < npcs.length; j++) {
          const n = npcs[j];
          if (n.dead || p.hits.has(n)) continue;
          if (Math.hypot(p.x - n.x, p.z - n.z) < 1.35) {
            p.hits.add(n);
            damageNPC(n, 92, true);
            if (Aud.shieldHit) Aud.shieldHit();
            FX.spawn(n.x, n.y + 1.2, n.z, 0, 2.8, 0, 'spark', 0.28, 0.9);
            p.bounces++;
            // Ricochet to next nearest living target!
            if (p.bounces >= 4) { p.returning = true; break; }
            let nxt = null, bd = 13;
            for (let k = 0; k < npcs.length; k++) {
              const m = npcs[k];
              if (m.dead || p.hits.has(m) || m.role === 'cyborg') continue;
              const d2 = Math.hypot(m.x - p.x, m.z - p.z);
              if (d2 < bd) { bd = d2; nxt = m; }
            }
            if (nxt) {
              const dx = nxt.x - p.x, dz = nxt.z - p.z, dl = Math.hypot(dx, dz) || 1;
              p.vx = (dx / dl) * p.speed; p.vz = (dz / dl) * p.speed;
            } else {
              p.returning = true;
            }
            break;
          }
        }
        for (let j = 0; j < vehicles.length; j++) {
          const c = vehicles[j];
          if (c.destroyed || c === S.drivingCar || p.hits.has(c)) continue;
          if (Math.hypot(p.x - c.x, p.z - c.z) < (c.spec ? c.spec.halfW + 0.6 : 1.8)) {
            p.hits.add(c);
            damageCar(c, 36);
            if (Aud.shieldHit) Aud.shieldHit();
            p.returning = true;
            break;
          }
        }
        if (p.t >= p.maxT) done = true;

      } else if (p.type === 'dagger') {
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        p.mesh.position.set(p.x, p.y, p.z);
        for (let j = 0; j < npcs.length; j++) {
          const n = npcs[j];
          if (!n.dead && !p.hits.has(n) && Math.hypot(p.x - n.x, p.z - n.z) < 1.1) {
            p.hits.add(n);
            damageNPC(n, 74, true);
            FX.spawn(n.x, n.y + 1.2, n.z, 0, 2.2, 0, 'spark', 0.28, 0.8);
          }
        }
        if (p.t >= p.maxT) done = true;

      } else if (p.type === 'arrow') {
        p.vy -= 5.8 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        p.mesh.position.set(p.x, p.y, p.z);
        let boom = p.y <= surfaceInfo(p.x, p.z, W.ramps).y + 0.15 || p.t >= p.maxT;
        if (!boom) {
          for (let j = 0; j < npcs.length; j++) {
            const n = npcs[j];
            if (!n.dead && Math.hypot(p.x - n.x, p.z - n.z) < 1.25 && Math.abs(p.y - (n.y + 1.0)) < 1.4) { boom = true; break; }
          }
        }
        if (!boom) {
          for (let j = 0; j < vehicles.length; j++) {
            const c = vehicles[j];
            if (!c.destroyed && Math.hypot(p.x - c.x, p.z - c.z) < (c.spec ? c.spec.halfW + 0.7 : 1.8) && p.y <= c.y + 2.3) { boom = true; break; }
          }
        }
        if (boom) {
          Aud.explode();
          CamCtrl.addShake(0.30);
          spawnDome(scene, p.x, p.y, p.z, 0xe879f9, 0.6, 7.2, 0.40, 0.62);
          spawnRing(scene, p.x, Math.max(0.1, p.y), p.z, 0xf97316, 0.6, 9.8, 0.44, 0.90);
          pushArea(dn, p.x, p.z, 9.5, 130, 88, 22, 'fire', 4.6);
          for (let k = 0; k < 10; k++) {
            FX.spawn(p.x, p.y + 0.3, p.z, (Math.random() - 0.5) * 9, 2 + Math.random() * 6, (Math.random() - 0.5) * 9, k % 2 ? 'fire' : 'smoke', 0.62, 1.3);
          }
          done = true;
        }
      }

      if (done) {
        scene.remove(p.mesh);
        if (p.onDone) p.onDone();
        projList.splice(i, 1);
      }
    }

    // Update Active VFX Meshes & cleanly dispose cloned materials
    for (let i = vfxList.length - 1; i >= 0; i--) {
      const fx = vfxList[i];
      fx.t += dt;
      if (fx.t >= fx.dur) {
        scene.remove(fx.mesh);
        if (fx.disposeMat && fx.mesh.material) fx.mesh.material.dispose();
        vfxList.splice(i, 1);
      } else {
        fx.update(fx.t / fx.dur, dt);
      }
    }
  };
})();
