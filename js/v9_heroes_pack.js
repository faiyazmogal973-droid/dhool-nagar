'use strict';
// Dhool Nagar v13.7 — Photo-Matched Sculpted Avengers Hero Pack
// Upgraded anatomy (LatheGeometry V-taper/hourglass/hulk torsos, deltoids, 3D nose/jaw/chin/ears),
// exact UV-aligned painted 256x256 face textures (skull.rotation.y = -PI/2 -> +Z front!),
// Photo 1-8 exact suit palettes, hair silhouettes, masks, helmets & iconic FX.
// Android 60 FPS safe: ZERO PointLights, ZERO MeshPhysicalMaterial, ZERO per-part castShadow.
(function (global) {
  const T = THREE;
  const _matCache = {};
  const _texCache = {};
  const _geoCache = {};

  function getMat(k, fn) {
    if (!_matCache[k]) _matCache[k] = fn();
    return _matCache[k];
  }
  function getGeo(k, fn) {
    if (!_geoCache[k]) _geoCache[k] = fn();
    return _geoCache[k];
  }

  function makeTex(size, drawFn, repeat = true) {
    const c = document.createElement('canvas');
    c.width = size; c.height = size;
    const ctx = c.getContext('2d');
    drawFn(ctx, size);
    const t = new T.CanvasTexture(c);
    if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
    t.encoding = T.sRGBEncoding;
    return t;
  }

  // Sculpted Lathe Torso profiles (y=0 hips -> y=0.58 shoulders)
  function getTorsoGeo(kind) {
    return getGeo('torso_' + kind, () => {
      let pts;
      if (kind === 'female') {
        pts = [[0.0,0.0],[0.155,0.0],[0.175,0.07],[0.132,0.18],[0.152,0.28],[0.195,0.40],[0.185,0.50],[0.095,0.56],[0.0,0.56]];
      } else if (kind === 'hulk') {
        pts = [[0.0,0.0],[0.21,0.0],[0.23,0.10],[0.25,0.22],[0.31,0.36],[0.35,0.49],[0.31,0.59],[0.16,0.64],[0.0,0.64]];
      } else if (kind === 'lean') {
        pts = [[0.0,0.0],[0.15,0.0],[0.16,0.10],[0.175,0.22],[0.215,0.36],[0.23,0.48],[0.19,0.55],[0.085,0.58],[0.0,0.58]];
      } else {
        // Athletic heroic V-taper
        pts = [[0.0,0.0],[0.17,0.0],[0.18,0.10],[0.20,0.24],[0.255,0.38],[0.27,0.50],[0.225,0.56],[0.095,0.59],[0.0,0.59]];
      }
      const g = new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), 16);
      g.scale(1.04, 1.0, 0.72);
      g.computeVertexNormals();
      return g;
    });
  }

  // Curved convex Vibranium shield dome profile
  function getCurvedShieldGeo() {
    return getGeo('curvedShield', () => {
      const pts = [];
      for (let i = 0; i <= 10; i++) {
        const r = (i / 10) * 0.39;
        const y = Math.cos((i / 10) * Math.PI * 0.42) * 0.085;
        pts.push(new T.Vector2(r, y));
      }
      pts.push(new T.Vector2(0.39, -0.025));
      pts.push(new T.Vector2(0.0, 0.02));
      const g = new T.LatheGeometry(pts, 24);
      g.rotateX(Math.PI / 2); // face dome toward +Z
      // Assign planar circular disc UVs so concentric ring + star texture maps cleanly!
      const pos = g.attributes.position;
      const uv = g.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        uv.setXY(i, 0.5 + pos.getX(i) / 0.78, 0.5 + pos.getY(i) / 0.78);
      }
      uv.needsUpdate = true;
      g.computeVertexNormals();
      return g;
    });
  }

  // Exact UV-aligned 256x256 Face Texture generator (mapped with skull.rotation.y = -Math.PI/2 so u=0.5 faces +Z!)
  function makeFaceTex(key, cfg) {
    if (_texCache['face_' + key]) return _texCache['face_' + key];
    return (_texCache['face_' + key] = makeTex(256, (ctx, S) => {
      const cx = S * 0.5;
      // Base skin fill
      ctx.fillStyle = cfg.skin;
      ctx.fillRect(0, 0, S, S);

      // Soft jawline / temple shading for realistic 3D depth
      const gShade = ctx.createRadialGradient(cx, S * 0.48, 12, cx, S * 0.48, 86);
      gShade.addColorStop(0, cfg.highlight || 'rgba(255,238,220,0.22)');
      gShade.addColorStop(0.65, 'rgba(0,0,0,0.0)');
      gShade.addColorStop(1, cfg.shadow || 'rgba(40,20,14,0.34)');
      ctx.fillStyle = gShade;
      ctx.fillRect(0, 0, S, S);

      // Correct 2:1 equirectangular SphereGeometry UV stretch so eyes, iris, mouth & goatee render 1:1 round!
      ctx.save();
      ctx.translate(cx, S * 0.5);
      ctx.scale(0.58, 1.0);
      ctx.translate(-cx, -S * 0.5);

      // Cheekbone tint / blush or storm bounce
      if (cfg.cheek) {
        ctx.fillStyle = cfg.cheek;
        ctx.beginPath(); ctx.ellipse(cx - 26, S * 0.53, 14, 7, 0.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(cx + 26, S * 0.53, 14, 7, -0.2, 0, Math.PI * 2); ctx.fill();
      }
      if (cfg.jawTint) {
        const jg = ctx.createLinearGradient(0, S * 0.62, 0, S * 0.90);
        jg.addColorStop(0, 'rgba(0,0,0,0)');
        jg.addColorStop(1, cfg.jawTint);
        ctx.fillStyle = jg;
        ctx.fillRect(-S, S * 0.62, S * 3, S * 0.38);
      }

      // Optional Helmet / Mask upper cap (for Captain America Photo 1!)
      if (cfg.capHelmet) {
        ctx.fillStyle = cfg.capHelmet;
        ctx.fillRect(-S, 0, S * 3, S * 0.405);
        // Side cheek armor wrap
        ctx.beginPath();
        ctx.moveTo(-S, S * 0.40); ctx.lineTo(cx - 38, S * 0.42); ctx.lineTo(cx - 32, S * 0.66); ctx.lineTo(-S, S * 0.72); ctx.closePath(); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(S * 2, S * 0.40); ctx.lineTo(cx + 38, S * 0.42); ctx.lineTo(cx + 32, S * 0.66); ctx.lineTo(S * 2, S * 0.72); ctx.closePath(); ctx.fill();
        // Silver-white 'A' crest on forehead
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '900 30px Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('A', cx, S * 0.34);
        // Subtle brown chin strap along lower jaw
        ctx.strokeStyle = '#3b2416';
        ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(cx, S * 0.56, 40, 0.25, Math.PI - 0.25); ctx.stroke();
      }

      // Optional Eye mask / visor strip
      const eyeY = S * 0.455;
      const eyeOff = cfg.eyeOff || 24;

      // Eye socket ambient occlusion
      ctx.fillStyle = cfg.socket || 'rgba(30,16,12,0.28)';
      for (const sx of [-1, 1]) {
        ctx.beginPath(); ctx.ellipse(cx + sx * eyeOff, eyeY, 13, 8, 0, 0, Math.PI * 2); ctx.fill();
      }

      // Eyes (sclera + iris + pupil + specular catchlight)
      for (const sx of [-1, 1]) {
        const ex = cx + sx * eyeOff;
        ctx.fillStyle = cfg.sclera || '#f1f5f9';
        ctx.beginPath(); ctx.ellipse(ex, eyeY, cfg.eyeW || 9, cfg.eyeH || 5, sx * (cfg.eyeTilt || 0.08), 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = cfg.iris || '#2563eb';
        ctx.beginPath(); ctx.arc(ex, eyeY, cfg.irisR || 4.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#09090b';
        ctx.beginPath(); ctx.arc(ex, eyeY, cfg.pupilR || 2.1, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(ex - 1.5, eyeY - 1.5, 1.3, 0, Math.PI * 2); ctx.fill();
        // Crisp upper lash line
        ctx.strokeStyle = '#18100d';
        ctx.lineWidth = cfg.liner || 2.6;
        ctx.beginPath(); ctx.moveTo(ex - 10, eyeY - 1); ctx.quadraticCurveTo(ex, eyeY - 7, ex + 10, eyeY - 1); ctx.stroke();
      }

      // Eyebrows
      ctx.strokeStyle = cfg.browCol || '#271913';
      ctx.lineWidth = cfg.browW || 4.2;
      ctx.lineCap = 'round';
      const fAng = cfg.frown || 0;
      for (const sx of [-1, 1]) {
        const ex = cx + sx * eyeOff;
        ctx.beginPath();
        ctx.moveTo(ex - sx * 10, eyeY - 11 + fAng * 4);
        ctx.quadraticCurveTo(ex, eyeY - 15, ex + sx * 11, eyeY - 10 - fAng * 2);
        ctx.stroke();
      }

      // Furrow crease lines for Hulk / stern heroes
      if (cfg.furrow) {
        ctx.strokeStyle = 'rgba(14,34,12,0.72)';
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(cx - 5, eyeY - 16); ctx.lineTo(cx - 2, eyeY - 6); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + 5, eyeY - 16); ctx.lineTo(cx + 2, eyeY - 6); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx - 18, eyeY - 22); ctx.quadraticCurveTo(cx, eyeY - 18, cx + 18, eyeY - 22); ctx.stroke();
      }

      // Nose bridge highlight & nostrils
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(cx - 2.5, eyeY + 2, 5, 19);
      ctx.fillStyle = cfg.shadow || 'rgba(40,20,14,0.42)';
      ctx.beginPath(); ctx.ellipse(cx - 5.5, S * 0.56, 3.2, 2.0, 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + 5.5, S * 0.56, 3.2, 2.0, -0.2, 0, Math.PI * 2); ctx.fill();

      // Beard / Stubble / Goatee
      if (cfg.stubble) {
        ctx.fillStyle = cfg.stubble;
        ctx.beginPath(); ctx.ellipse(cx, S * 0.69, 32, 21, 0, 0, Math.PI * 2); ctx.fill();
      }
      if (cfg.goatee) {
        ctx.fillStyle = cfg.goatee;
        // Mustache
        ctx.beginPath(); ctx.moveTo(cx - 16, S * 0.625); ctx.quadraticCurveTo(cx, S * 0.59, cx + 16, S * 0.625);
        ctx.lineTo(cx + 12, S * 0.64); ctx.quadraticCurveTo(cx, S * 0.615, cx - 12, S * 0.64); ctx.closePath(); ctx.fill();
        // Soul patch + pointed chin beard
        ctx.beginPath(); ctx.moveTo(cx - 14, S * 0.675); ctx.lineTo(cx + 14, S * 0.675); ctx.lineTo(cx + 9, S * 0.77); ctx.lineTo(cx, S * 0.795); ctx.lineTo(cx - 9, S * 0.77); ctx.closePath(); ctx.fill();
        // Cheek connector lines
        ctx.strokeStyle = cfg.goatee; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.moveTo(cx - 16, S * 0.625); ctx.lineTo(cx - 14, S * 0.68); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + 16, S * 0.625); ctx.lineTo(cx + 14, S * 0.68); ctx.stroke();
      }

      // Mouth / Roaring Hulk teeth!
      if (cfg.roar) {
        // Wide open screaming mouth (Photo 5/9!)
        ctx.fillStyle = '#240712';
        ctx.beginPath();
        ctx.ellipse(cx, S * 0.67, 24, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#7f1d38';
        ctx.beginPath();
        ctx.ellipse(cx, S * 0.71, 14, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        // Crisp upper & lower white teeth rows
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(cx - 17, S * 0.615, 34, 6);
        ctx.fillRect(cx - 15, S * 0.698, 30, 5.5);
        ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.2;
        for (let tx = cx - 12; tx <= cx + 12; tx += 6) {
          ctx.beginPath(); ctx.moveTo(tx, S * 0.615); ctx.lineTo(tx, S * 0.675); ctx.stroke();
        }
        ctx.strokeStyle = '#143310'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.ellipse(cx, S * 0.67, 24.5, 15.5, 0, 0, Math.PI * 2); ctx.stroke();
      } else {
        ctx.fillStyle = cfg.lipCol || '#a15c54';
        ctx.beginPath(); ctx.ellipse(cx, S * 0.652, cfg.lipW || 13, cfg.lipH || 3.8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(28,12,12,0.58)'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(cx - (cfg.lipW || 13), S * 0.652); ctx.quadraticCurveTo(cx, S * 0.652 + (cfg.smile || 1.2), cx + (cfg.lipW || 13), S * 0.652); ctx.stroke();
      }
      ctx.restore();
    }, false));
  }

  // Exact Photo 4/9 Red & Black Web Suit Mask Texture!
  function webMaskTex() {
    if (_texCache.webMask) return _texCache.webMask;
    return (_texCache.webMask = makeTex(256, (ctx, S) => {
      const cx = S * 0.5, cy = S * 0.50;
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(0, 0, S, S);
      // Radial black web lines converging on nose bridge
      ctx.strokeStyle = 'rgba(12,12,16,0.82)';
      ctx.lineWidth = 2.0;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(cx, cy + 4); ctx.lineTo(cx + Math.cos(a) * 140, cy + 4 + Math.sin(a) * 140); ctx.stroke();
      }
      for (const r of [16, 30, 46, 64, 84, 108]) {
        ctx.beginPath(); ctx.arc(cx, cy + 4, r, 0, Math.PI * 2); ctx.stroke();
      }
      // Large iconic angular white lenses framed with thick matte-black borders (1:1 aspect corrected!)
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(0.58, 1.0);
      ctx.translate(-cx, -cy);
      for (const sx of [-1, 1]) {
        ctx.save();
        ctx.translate(cx + sx * 26, cy - 11);
        ctx.rotate(sx * -0.24);
        ctx.fillStyle = '#09090d';
        ctx.beginPath();
        ctx.moveTo(-22 * sx, 8); ctx.quadraticCurveTo(0, -18, 24 * sx, -6);
        ctx.quadraticCurveTo(11 * sx, 16, -22 * sx, 8);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(-14 * sx, 5); ctx.quadraticCurveTo(1 * sx, -11, 17 * sx, -3);
        ctx.quadraticCurveTo(8 * sx, 11, -14 * sx, 5);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }, false));
  }

  // Exact Photo 4/9 Red & Black Web Suit Fabric Texture
  function webSuitTex() {
    if (_texCache.webSuit) return _texCache.webSuit;
    return (_texCache.webSuit = makeTex(128, (ctx, S) => {
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(0, 0, S, S);
      ctx.strokeStyle = 'rgba(14,14,18,0.72)';
      ctx.lineWidth = 2.0;
      for (let i = 0; i < S; i += 14) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, S); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(S, i); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(248,113,113,0.18)';
      ctx.lineWidth = 1;
      for (let i = 7; i < S; i += 14) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, S); ctx.stroke();
      }
    }));
  }

  // Photo 8/9 Scarlet Witch Ornate Laced Corset Texture
  function scarletCorsetTex() {
    if (_texCache.scarletCorset) return _texCache.scarletCorset;
    return (_texCache.scarletCorset = makeTex(128, (ctx, S) => {
      ctx.fillStyle = '#63121a';
      ctx.fillRect(0, 0, S, S);
      // Dark ribbed leather panel shading
      ctx.fillStyle = '#2b0d12';
      for (let x = 10; x < S; x += 28) ctx.fillRect(x, 0, 8, S);
      ctx.strokeStyle = '#991b24';
      ctx.lineWidth = 2.5;
      for (let y = 8; y < S; y += 16) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(S, y + 6); ctx.stroke();
      }
      ctx.strokeStyle = '#c45a62';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(4, 4, S - 8, S - 8);
    }));
  }

  // Photo 7/9 Doctor Strange Pleated Teal Tunic Texture
  function strangeTunicTex() {
    if (_texCache.strangeTunic) return _texCache.strangeTunic;
    return (_texCache.strangeTunic = makeTex(128, (ctx, S) => {
      ctx.fillStyle = '#184454';
      ctx.fillRect(0, 0, S, S);
      ctx.strokeStyle = 'rgba(10,24,34,0.62)';
      ctx.lineWidth = 3;
      for (let i = -S; i < S * 2; i += 12) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 32, S); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(110,190,210,0.16)';
      ctx.lineWidth = 1;
      for (let i = -S; i < S * 2; i += 12) {
        ctx.beginPath(); ctx.moveTo(i + 3, 0); ctx.lineTo(i + 35, S); ctx.stroke();
      }
    }));
  }

  // Photo 2/9 Iron Man Mk85 Nano Panel Texture
  function nanoArmorTex() {
    if (_texCache.nanoArmor) return _texCache.nanoArmor;
    return (_texCache.nanoArmor = makeTex(128, (ctx, S) => {
      ctx.fillStyle = '#9e1923';
      ctx.fillRect(0, 0, S, S);
      ctx.strokeStyle = '#2b0a0e'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(0, 28); ctx.lineTo(S, 38); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 74); ctx.lineTo(S, 64); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(42, 0); ctx.lineTo(54, S); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(86, 0); ctx.lineTo(74, S); ctx.stroke();
      // Glowing cyan nano seams
      ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(28, 52); ctx.lineTo(14, S); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(106, 0); ctx.lineTo(100, 52); ctx.lineTo(114, S); ctx.stroke();
    }));
  }

  function shieldTex() {
    if (_texCache.shield) return _texCache.shield;
    return (_texCache.shield = makeTex(256, (ctx, S) => {
      const c = S * 0.5;
      const rings = [[c, '#a1161f'], [c * 0.80, '#e2e8f0'], [c * 0.60, '#a1161f'], [c * 0.40, '#183a70']];
      for (const [r, col] of rings) {
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(c, c, r, 0, Math.PI * 2); ctx.fill();
      }
      // Radial brushed metal sheen
      ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1.5;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(c, c); ctx.lineTo(c + Math.cos(a) * c, c + Math.sin(a) * c); ctx.stroke();
      }
      ctx.fillStyle = '#f1f5f9';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 === 0 ? c * 0.30 : c * 0.12;
        const x = c + Math.cos(a) * r, y = c + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath(); ctx.fill();
    }, false));
  }

  function mandalaTex() {
    if (_texCache.mandala) return _texCache.mandala;
    return (_texCache.mandala = makeTex(256, (ctx, S) => {
      ctx.clearRect(0, 0, S, S);
      const c = S * 0.5;
      ctx.strokeStyle = 'rgba(251,191,36,0.96)';
      ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.arc(c, c, c * 0.88, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(c, c, c * 0.72, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(c, c, c * 0.50, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(c + Math.cos(a) * c * 0.50, c + Math.sin(a) * c * 0.50); ctx.lineTo(c + Math.cos(a) * c * 0.88, c + Math.sin(a) * c * 0.88); ctx.stroke();
      }
      for (const rot of [0, Math.PI / 4, Math.PI / 8]) {
        ctx.save(); ctx.translate(c, c); ctx.rotate(rot);
        ctx.strokeRect(-c * 0.44, -c * 0.44, c * 0.88, c * 0.88);
        ctx.restore();
      }
    }, false));
  }

  function addM(parent, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
    const m = new T.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (rx || ry || rz) m.rotation.set(rx, ry, rz);
    m.castShadow = false;
    m.receiveShadow = false;
    parent.add(m);
    return m;
  }

  // Proven UV-aligned sculpted head (+Z strictly forward!)
  function addSculptedHead(torso, yPos, zPos, sx, sy, sz, faceMat, skinMat, addNose = true, addEars = true, neckH = 0.09) {
    if (neckH > 0) addM(torso, getGeo('neck', () => new T.CylinderGeometry(0.056, 0.068, 1, 10)), skinMat, 0, yPos - neckH * 0.35, zPos - 0.01).scale.set(1, neckH, 1);
    const head = new T.Group();
    head.position.set(0, yPos, zPos);
    torso.add(head);

    const cranium = new T.Group();
    cranium.position.set(0, 0.16, 0);
    cranium.scale.set(sx, sy, sz);
    head.add(cranium);

    const skull = new T.Mesh(getGeo('skull', () => new T.SphereGeometry(0.122, 18, 14)), faceMat);
    skull.rotation.y = -Math.PI / 2; // u=0.5 faces STRICTLY +Z!
    cranium.add(skull);

    if (addNose) {
      addM(head, getGeo('nose', () => new T.ConeGeometry(0.017, 0.044, 6)), skinMat, 0, 0.155, 0.118 * sz + 0.008, -0.35, 0, 0).scale.set(0.85, 1.0, 0.9);
    }
    if (addEars) {
      for (const side of [-1, 1]) {
        addM(head, getGeo('ear', () => new T.SphereGeometry(0.022, 7, 6)), skinMat, side * 0.112 * sx, 0.155, -0.004).scale.set(0.45, 1.0, 0.72);
      }
    }
    return head;
  }

  function capeStrips(parent, mat, w, len, y, z) {
    const pivots = [];
    const seg = len / 3;
    let cur = parent, py = y, pz = z;
    for (let i = 0; i < 3; i++) {
      const p = new T.Group();
      p.position.set(0, py, pz);
      cur.add(p);
      addM(p, new T.PlaneGeometry(w * (1 + i * 0.10), seg * 1.15), mat, 0, -seg * 0.5, 0);
      pivots.push(p);
      cur = p; py = -seg; pz = 0;
    }
    return pivots;
  }

  function M() {
    const fab = global.GaonEpic && global.GaonEpic.fabricPBR ? global.GaonEpic.fabricPBR() : {};
    const met = global.GaonEpic && global.GaonEpic.metalPBR ? global.GaonEpic.metalPBR() : {};
    const lth = global.GaonEpic && global.GaonEpic.leatherPBR ? global.GaonEpic.leatherPBR() : {};
    const fabOpt = fab.normalMap ? { normalMap: fab.normalMap, normalScale: new T.Vector2(0.40, 0.40), roughnessMap: fab.roughnessMap } : {};
    const metOpt = met.normalMap ? { normalMap: met.normalMap, normalScale: new T.Vector2(0.28, 0.28), roughnessMap: met.roughnessMap } : {};
    const lthOpt = lth.normalMap ? { normalMap: lth.normalMap, normalScale: new T.Vector2(0.48, 0.48), roughnessMap: lth.roughnessMap } : {};
    return {
      skinWarm:   getMat('h_skinW',  () => new T.MeshStandardMaterial({ color: 0xcfa282, roughness: 0.58, metalness: 0.03 })),
      skinLight:  getMat('h_skinL',  () => new T.MeshStandardMaterial({ color: 0xdfb89f, roughness: 0.56, metalness: 0.03 })),
      skinPale:   getMat('h_skinP',  () => new T.MeshStandardMaterial({ color: 0xdcc0aa, roughness: 0.56, metalness: 0.03 })),
      skinGreen:  getMat('h_skinG',  () => new T.MeshStandardMaterial({ color: 0x3b7a2c, roughness: 0.66, metalness: 0.05 })),
      hairDark:   getMat('h_hairD',  () => new T.MeshStandardMaterial({ color: 0x171311, roughness: 0.86 })),
      hairGrey:   getMat('h_hairGr', () => new T.MeshStandardMaterial({ color: 0xbac2cc, roughness: 0.72 })),
      hairAuburn: getMat('h_hairA',  () => new T.MeshStandardMaterial({ color: 0x623121, roughness: 0.78 })),
      hairBlonde: getMat('h_hairB',  () => new T.MeshStandardMaterial({ color: 0xc5a262, roughness: 0.78 })),
      crimson:    getMat('h_crim',   () => new T.MeshStandardMaterial({ color: 0x741620, roughness: 0.54, metalness: 0.16, side: T.DoubleSide, ...fabOpt })),
      crimsonCor: getMat('h_crimC',  () => new T.MeshStandardMaterial({ map: scarletCorsetTex(), roughness: 0.44, metalness: 0.24, ...lthOpt })),
      scarlet:    getMat('h_scar',   () => new T.MeshStandardMaterial({ color: 0xa11a24, roughness: 0.30, metalness: 0.68, side: T.DoubleSide, ...metOpt })),
      nanoMat:    getMat('h_nano',   () => new T.MeshStandardMaterial({ map: nanoArmorTex(), roughness: 0.28, metalness: 0.72, ...metOpt })),
      chaosGlow:  getMat('h_chaos',  () => new T.MeshStandardMaterial({ color: 0xfecdd3, emissive: 0xe11d48, emissiveIntensity: 1.15, roughness: 0.22 })),
      goldMat:    getMat('h_gold',   () => new T.MeshStandardMaterial({ color: 0xc49c44, roughness: 0.28, metalness: 0.90, ...metOpt })),
      steelMat:   getMat('h_steel',  () => new T.MeshStandardMaterial({ color: 0x8a94a0, roughness: 0.26, metalness: 0.90, ...metOpt })),
      darkArmor:  getMat('h_dark',   () => new T.MeshStandardMaterial({ color: 0x181b22, roughness: 0.42, metalness: 0.58, ...metOpt })),
      matteBlk:   getMat('h_mblk',   () => new T.MeshStandardMaterial({ color: 0x141519, roughness: 0.68, metalness: 0.16, ...fabOpt })),
      tealRobe:   getMat('h_teal',   () => new T.MeshStandardMaterial({ map: strangeTunicTex(), roughness: 0.72, metalness: 0.08, ...fabOpt })),
      emerald:    getMat('h_em',     () => new T.MeshStandardMaterial({ color: 0x1c5938, roughness: 0.52, metalness: 0.26, side: T.DoubleSide, ...fabOpt })),
      navyTac:    getMat('h_navy',   () => new T.MeshStandardMaterial({ color: 0x1c375e, roughness: 0.64, metalness: 0.18, ...fabOpt })),
      whiteMat:   getMat('h_white',  () => new T.MeshStandardMaterial({ color: 0xe2e6ea, roughness: 0.44, metalness: 0.06 })),
      leather:    getMat('h_leath',  () => new T.MeshStandardMaterial({ color: 0x422919, roughness: 0.68, metalness: 0.08, ...lthOpt })),
      pantsDark:  getMat('h_pdark',  () => new T.MeshStandardMaterial({ color: 0x1e2025, roughness: 0.84, ...fabOpt })),
      cyanCore:   getMat('h_core',   () => new T.MeshStandardMaterial({ color: 0xdcf7ff, emissive: 0x0ea5e9, emissiveIntensity: 1.25, roughness: 0.18 })),
      purpleGlow: getMat('h_pglow',  () => new T.MeshStandardMaterial({ color: 0xf3e8ff, emissive: 0x9333ea, emissiveIntensity: 1.25, roughness: 0.22 })),
      mindGold:   getMat('h_mgold',  () => new T.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xeab308, emissiveIntensity: 1.45, roughness: 0.18 })),
      pantherBlk: getMat('h_pblk',   () => new T.MeshStandardMaterial({ color: 0x10131a, roughness: 0.34, metalness: 0.74, ...metOpt })),
      widowSuit:  getMat('h_wsuit',  () => new T.MeshStandardMaterial({ color: 0x1a1e26, roughness: 0.44, metalness: 0.42, ...lthOpt })),
      visionTeal: getMat('h_vteal',  () => new T.MeshStandardMaterial({ color: 0x1c6962, roughness: 0.40, metalness: 0.50, ...metOpt })),
      visionRed:  getMat('h_vred',   () => new T.MeshStandardMaterial({ color: 0x8e1e2c, roughness: 0.36, metalness: 0.58, ...metOpt })),
      purpleTac:  getMat('h_ptac',   () => new T.MeshStandardMaterial({ color: 0x43235e, roughness: 0.72, metalness: 0.12, ...fabOpt })),
      webMat:     getMat('h_web',    () => new T.MeshStandardMaterial({ map: webSuitTex(), roughness: 0.58, metalness: 0.10, ...fabOpt })),
      webMaskMat: getMat('h_webM',   () => new T.MeshStandardMaterial({ map: webMaskTex(), roughness: 0.52, metalness: 0.08 })),
      shieldMat:  getMat('h_shield', () => new T.MeshStandardMaterial({ map: shieldTex(), roughness: 0.24, metalness: 0.86, ...metOpt })),
      mandalaMat: getMat('h_mand',   () => new T.MeshBasicMaterial({ map: mandalaTex(), transparent: true, opacity: 0.88, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })),
      emeraldGlow:getMat('h_emglow', () => new T.MeshStandardMaterial({ color: 0x6ee7b7, emissive: 0x10b981, emissiveIntensity: 1.15, roughness: 0.22 })),
      boltGlow:   getMat('h_bolt',   () => new T.MeshBasicMaterial({ color: 0xfef9c3, transparent: true, opacity: 0.92, depthWrite: false, blending: T.AdditiveBlending })),
      chaosRingM: getMat('h_cring',  () => new T.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.62, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })),
      // High-detail painted face materials (Photo 1–8 accurate!)
      fScarlet:   getMat('hf_scar',  () => new T.MeshStandardMaterial({ map: makeFaceTex('scar', { skin: '#e0b79d', highlight: 'rgba(255,235,220,0.28)', cheek: 'rgba(204,88,92,0.16)', iris: '#3f6a4c', browCol: '#4c2619', browW: 3.2, liner: 2.8, lipCol: '#9b3a44', lipW: 11.5, lipH: 4.0, smile: 0.5 }), roughness: 0.52 })),
      fMystic:    getMat('hf_myst',  () => new T.MeshStandardMaterial({ map: makeFaceTex('myst', { skin: '#d1a485', iris: '#3b82c4', browCol: '#241a15', browW: 4.0, frown: 0.5, goatee: '#261a14', lipCol: '#9e6256', lipW: 12, lipH: 3.2 }), roughness: 0.54 })),
      fEmerald:   getMat('hf_emer',  () => new T.MeshStandardMaterial({ map: makeFaceTex('emer', { skin: '#ddc2ac', iris: '#365848', browCol: '#171412', browW: 3.6, frown: 0.4, lipCol: '#a66b61', lipW: 12, lipH: 3.0, smile: 1.8 }), roughness: 0.52 })),
      fTitan:     getMat('hf_titn',  () => new T.MeshStandardMaterial({ map: makeFaceTex('titn', { skin: '#3f822d', highlight: 'rgba(130,220,90,0.18)', shadow: 'rgba(16,44,12,0.52)', jawTint: 'rgba(110,42,140,0.34)', iris: '#162812', browCol: '#142612', browW: 6.2, frown: 1.5, furrow: true, roar: true, eyeH: 4.0, eyeW: 8.5 }), roughness: 0.62 })),
      fThunder:   getMat('hf_thnd',  () => new T.MeshStandardMaterial({ map: makeFaceTex('thnd', { skin: '#dfba9f', iris: '#60a5fa', browCol: '#7d5f36', browW: 4.6, frown: 0.7, stubble: 'rgba(132,98,52,0.34)', lipCol: '#a96c60', lipW: 12, lipH: 3.2 }), roughness: 0.54 })),
      fShield:    getMat('hf_shld',  () => new T.MeshStandardMaterial({ map: makeFaceTex('shld', { skin: '#d1a384', capHelmet: '#193358', iris: '#3b6ea5', browCol: '#402c1e', browW: 3.4, frown: 0.5, stubble: 'rgba(82,58,42,0.14)', lipCol: '#9f6156', lipW: 11.5, lipH: 3.0 }), roughness: 0.54 })),
      fArcher:    getMat('hf_arch',  () => new T.MeshStandardMaterial({ map: makeFaceTex('arch', { skin: '#cfa282', iris: '#334155', browCol: '#2e2218', browW: 4.0, frown: 0.6, stubble: 'rgba(42,32,24,0.22)', lipCol: '#9e6256' }), roughness: 0.56 })),
      fWidow:     getMat('hf_widw',  () => new T.MeshStandardMaterial({ map: makeFaceTex('widw', { skin: '#e2bda4', cheek: 'rgba(200,90,88,0.16)', iris: '#3b6a58', browCol: '#6e2d18', browW: 3.1, liner: 2.8, lipCol: '#a23842', lipW: 11.5, lipH: 3.8 }), roughness: 0.50 }))
    };
  }

  // Sculpted muscular/athletic articulated limbs with rounded shoulder deltoids & tapered boots
  function buildStdLimbs(g, torso, upperLegMat, lowerLegMat, armMat, bootMat, scaleW = 1.0, handMat = null, wristRingMat = null, thighStripe = null, shoulderMat = null, forearmMat = null, thighArmorMat = null) {
    const arms = [], forearms = [];
    for (const sx of [-1, 1]) {
      const aP = new T.Group();
      aP.position.set(sx * 0.27 * scaleW, 0.44, 0);
      torso.add(aP);
      // Rounded muscular deltoid shoulder cap!
      addM(aP, getGeo('delt', () => new T.SphereGeometry(0.088, 10, 8)), shoulderMat || armMat, sx * 0.01, 0.01, 0).scale.set(scaleW, 0.94, scaleW * 0.92);
      addM(aP, new T.CylinderGeometry(0.072 * scaleW, 0.060 * scaleW, 0.27, 9), armMat, 0, -0.145, 0);
      const fP = new T.Group();
      fP.position.set(0, -0.275, 0);
      aP.add(fP);
      addM(fP, new T.CylinderGeometry(0.062 * scaleW, 0.048 * scaleW, 0.26, 9), forearmMat || handMat || armMat, 0, -0.13, 0);
      if (wristRingMat) addM(fP, new T.TorusGeometry(0.052 * scaleW, 0.013, 5, 10), wristRingMat, 0, -0.23, 0, Math.PI / 2);
      addM(fP, new T.SphereGeometry(0.054 * scaleW, 8, 7), handMat || bootMat, 0, -0.285, 0).scale.set(0.95, 1.08, 0.85);
      arms.push(aP); forearms.push(fP);
    }
    const legs = [], knees = [];
    for (const sx of [-1, 1]) {
      const lP = new T.Group();
      lP.position.set(sx * 0.128 * scaleW, 0.95, 0);
      g.add(lP);
      addM(lP, new T.CylinderGeometry(0.098 * scaleW, 0.078 * scaleW, 0.45, 10), upperLegMat, 0, -0.225, 0);
      if (thighArmorMat) addM(lP, new T.BoxGeometry(0.055 * scaleW, 0.28, 0.11 * scaleW), thighArmorMat, sx * 0.088 * scaleW, -0.20, 0);
      if (thighStripe) addM(lP, new T.BoxGeometry(0.042, 0.14, 0.092), thighStripe, sx * 0.095 * scaleW, -0.22, 0);
      const kP = new T.Group();
      kP.position.set(0, -0.45, 0);
      lP.add(kP);
      addM(kP, new T.SphereGeometry(0.074 * scaleW, 8, 7), lowerLegMat, 0, 0, 0.025); // sculpted knee pad
      addM(kP, new T.CylinderGeometry(0.078 * scaleW, 0.062 * scaleW, 0.28, 9), lowerLegMat, 0, -0.14, 0);
      addM(kP, new T.CylinderGeometry(0.068 * scaleW, 0.062 * scaleW, 0.19, 9), bootMat, 0, -0.35, 0);
      // Shaped combat boot foot
      addM(kP, new T.BoxGeometry(0.112 * scaleW, 0.092, 0.23 * Math.min(1.2, scaleW)), bootMat, 0, -0.445, 0.05);
      addM(kP, new T.SphereGeometry(0.056 * scaleW, 8, 6), bootMat, 0, -0.44, 0.14 * Math.min(1.2, scaleW)).scale.set(1.0, 0.72, 1.0);
      legs.push(lP); knees.push(kP);
    }
    return { arms, forearms, legs, knees };
  }

  // 1. CRIMSON CHAOS SORCERESS (scarlet — Photo 8/9!)
  function buildScarletRig() {
    const m = M();
    const g = new T.Group();
    const torso = new T.Group(); torso.position.y = 0.96; g.add(torso);
    // Hourglass corset torso + sculpted chest armor straps + split flowing coat tails!
    addM(torso, getTorsoGeo('female'), m.crimsonCor, 0, 0, 0);
    addM(torso, new T.BoxGeometry(0.32, 0.06, 0.21), m.darkArmor, 0, 0.01, 0); // contoured belt
    addM(torso, new T.OctahedronGeometry(0.036, 0), m.steelMat, 0, 0.01, 0.115).scale.set(1.2, 0.9, 0.35);
    // Crimson shoulder collar trim & corset chest V
    addM(torso, new T.BoxGeometry(0.022, 0.14, 0.02), m.darkArmor, -0.055, 0.44, 0.115, 0, 0, -0.35);
    addM(torso, new T.BoxGeometry(0.022, 0.14, 0.02), m.darkArmor,  0.055, 0.44, 0.115, 0, 0,  0.35);
    // Flowing scarlet side & back coat tails (matches Photo 8/9 dramatic split coat!)
    addM(torso, new T.PlaneGeometry(0.30, 0.62), m.crimson, 0, -0.29, -0.13, 0.08);
    addM(torso, new T.PlaneGeometry(0.20, 0.56), m.crimson, -0.175, -0.26, 0.02, 0, 0.55, 0.14);
    addM(torso, new T.PlaneGeometry(0.20, 0.56), m.crimson,  0.175, -0.26, 0.02, 0, -0.55, -0.14);

    // Sculpted face with painted smoky eyes, rose lips & wavy chestnut hair + horned tiara!
    const head = addSculptedHead(torso, 0.55, 0.01, 0.90, 1.05, 0.96, m.fScarlet, m.skinLight, true, false, 0.08);
    addM(head, new T.SphereGeometry(0.128, 12, 9), m.hairAuburn, 0, 0.19, -0.042).scale.set(1.06, 1.04, 1.04);
    addM(head, new T.CylinderGeometry(0.108, 0.145, 0.34, 9), m.hairAuburn, 0, 0.04, -0.085);
    for (const sx of [-1, 1]) {
      // Framing wavy chestnut side locks!
      addM(head, new T.CylinderGeometry(0.034, 0.028, 0.30, 7), m.hairAuburn, sx * 0.118, 0.07, 0.005, 0.06, 0, -sx * 0.16);
      // Iconic sharp scarlet horned V-tiara crown (Photo 8/9!)
      addM(head, new T.ConeGeometry(0.022, 0.145, 4), m.scarlet, sx * 0.058, 0.275, 0.098, 0.18, 0, -sx * 0.22);
    }
    addM(head, new T.TorusGeometry(0.112, 0.015, 5, 14, Math.PI), m.scarlet, 0, 0.215, 0.072);

    const limbs = buildStdLimbs(g, torso, m.matteBlk, m.matteBlk, m.crimson, m.darkArmor, 0.90, m.crimson, m.darkArmor, null, m.crimson, m.darkArmor);
    const orbs = [];
    for (const fp of limbs.forearms) orbs.push(addM(fp, new T.SphereGeometry(0.085, 8, 7), m.chaosGlow, 0, -0.32, 0.04));
    const chaosRings = [];
    chaosRings.push(addM(torso, new T.TorusGeometry(0.64, 0.016, 5, 24), m.chaosRingM, 0, 0.34, -0.06, 0.28, 0.2, 0));
    chaosRings.push(addM(torso, new T.TorusGeometry(0.78, 0.012, 5, 24), m.chaosRingM, 0, 0.30, -0.10, -0.32, -0.25, 0.4));
    const capePivots = capeStrips(torso, m.crimson, 0.44, 0.95, 0.46, -0.14);
    return { g, torso, head, ...limbs, capePivots, orbs, chaosRings, phase: 0, kind: 'scarlet' };
  }

  // 2. MYSTIC CLOAK SORCERER (mystic — Photo 7/9!)
  function buildMysticRig() {
    const m = M();
    const g = new T.Group();
    const torso = new T.Group(); torso.position.y = 0.96; g.add(torso);
    addM(torso, getTorsoGeo('hero'), m.tealRobe, 0, 0, 0);
    addM(torso, new T.BoxGeometry(0.39, 0.095, 0.25), m.leather, 0, 0.02, 0); // layered mystic sash belt
    addM(torso, new T.BoxGeometry(0.14, 0.26, 0.04), m.tealRobe, 0, -0.14, 0.12); // front robe tabard
    // Iconic wide standing flared crimson Cloak collar + twin winged gold clasps! (Photo 7/9!)
    addM(torso, new T.CylinderGeometry(0.24, 0.155, 0.20, 12, 1, true, Math.PI * 0.65, Math.PI * 1.70), m.crimson, 0, 0.54, -0.03);
    for (const sx of [-1, 1]) {
      addM(torso, new T.BoxGeometry(0.085, 0.042, 0.036), m.goldMat, sx * 0.145, 0.445, 0.145, 0, sx * 0.25, -sx * 0.35);
    }
    // Gold Eye of Agamotto pendant
    addM(torso, new T.OctahedronGeometry(0.040, 0), m.goldMat, 0, 0.37, 0.175).scale.set(1.25, 0.9, 0.4);
    addM(torso, new T.SphereGeometry(0.018, 7, 6), m.emeraldGlow, 0, 0.37, 0.19);

    // Sculpted Doctor Strange face with blue eyes, sharp goatee & silver-streaked temples! (Photo 7/9!)
    const head = addSculptedHead(torso, 0.56, 0.01, 0.90, 1.08, 0.96, m.fMystic, m.skinWarm, true, true, 0.09);
    addM(head, new T.SphereGeometry(0.124, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.48), m.hairDark, 0, 0.205, -0.022).scale.set(0.96, 1.02, 1.05);
    for (const sx of [-1, 1]) {
      // Iconic silver-white temple streaks!
      addM(head, new T.BoxGeometry(0.022, 0.095, 0.075), m.hairGrey, sx * 0.106, 0.165, 0.015, -0.1, 0, 0);
    }

    const limbs = buildStdLimbs(g, torso, m.tealRobe, m.tealRobe, m.tealRobe, m.darkArmor, 1.0, m.skinWarm, m.goldMat, null, m.crimson, m.leather);
    const capePivots = capeStrips(torso, m.crimson, 0.58, 1.22, 0.49, -0.17);
    const mandala = addM(torso, new T.PlaneGeometry(0.92, 0.92), m.mandalaMat, 0, 0.62, -0.26);
    const handMandalas = [];
    for (const fp of limbs.forearms) handMandalas.push(addM(fp, new T.PlaneGeometry(0.32, 0.32), m.mandalaMat, 0, -0.30, 0.14, Math.PI * 0.12));
    return { g, torso, head, ...limbs, capePivots, mandala, handMandalas, phase: 0, kind: 'mystic' };
  }

  // 3. EMERALD TRICKSTER (emerald — Photo 6/9!)
  function buildEmeraldRig() {
    const m = M();
    const g = new T.Group();
    const torso = new T.Group(); torso.position.y = 0.96; g.add(torso);
    addM(torso, getTorsoGeo('lean'), m.emerald, 0, 0, 0);
    addM(torso, new T.BoxGeometry(0.28, 0.34, 0.22), m.darkArmor, 0, 0.28, 0.03);
    addM(torso, new T.TorusGeometry(0.115, 0.024, 6, 14), m.goldMat, 0, 0.50, 0.05, Math.PI / 2);
    // Flowing dark-green lower coat skirt
    addM(torso, new T.PlaneGeometry(0.34, 0.52), m.emerald, 0, -0.24, -0.12, 0.1);

    // Pale angular sharp face with slicked-back shoulder-length jet-black hair (Photo 6/9!)
    const head = addSculptedHead(torso, 0.55, 0.01, 0.88, 1.09, 0.96, m.fEmerald, m.skinPale, true, true, 0.09);
    addM(head, new T.SphereGeometry(0.120, 11, 8, 0, Math.PI * 2, 0, Math.PI * 0.50), m.hairDark, 0, 0.208, -0.032).scale.set(0.95, 1.04, 1.06);
    addM(head, new T.CylinderGeometry(0.105, 0.128, 0.26, 8), m.hairDark, 0, 0.075, -0.088);
    // Sleek swept gold horns crown accent
    for (const sx of [-1, 1]) {
      addM(head, new T.ConeGeometry(0.018, 0.19, 5), m.goldMat, sx * 0.080, 0.32, 0.085, -0.32, 0, -sx * 0.30);
    }

    // Iconic shattered emerald & gold fractal crystalline throne fan! (Photo 6/9!)
    const shardFan = new T.Group();
    shardFan.position.set(0, 0.48, -0.22);
    for (let i = -4; i <= 4; i++) {
      const ang = i * 0.21;
      const shMat = (Math.abs(i) % 2 === 0) ? m.emeraldGlow : m.goldMat;
      const shard = addM(shardFan, new T.OctahedronGeometry(0.092, 0), shMat, Math.sin(ang) * 0.58, Math.cos(ang) * 0.42 - 0.10, (i % 2) * -0.04, 0, 0, -ang);
      shard.scale.set(0.55, 2.25 + (4 - Math.abs(i)) * 0.18, 0.22);
    }
    torso.add(shardFan);

    const limbs = buildStdLimbs(g, torso, m.darkArmor, m.darkArmor, m.emerald, m.darkArmor, 0.96, m.goldMat, m.goldMat, null, m.goldMat, m.goldMat);
    const capePivots = capeStrips(torso, m.emerald, 0.48, 1.18, 0.48, -0.16);
    const dag = addM(limbs.forearms[1], new T.ConeGeometry(0.028, 0.48, 4), m.steelMat, 0, -0.36, 0.07, Math.PI * 0.42);
    return { g, torso, head, ...limbs, capePivots, sigWeapon: dag, shardFan, phase: 0, kind: 'emerald' };
  }

  // 4. GREEN RAGE TITAN (titan — Photo 5/9 towering roaring Hulk!)
  function buildTitanRig() {
    const m = M();
    const g = new T.Group();
    g.scale.setScalar(1.36);
    const torso = new T.Group(); torso.position.y = 0.92; g.add(torso);
    addM(torso, getTorsoGeo('hulk'), m.skinGreen, 0, 0, 0);
    // Massive sculpted pectorals & bulging upper trapezius collar (Photo 5/9!)
    for (const sx of [-1, 1]) {
      addM(torso, new T.SphereGeometry(0.185, 10, 8), m.skinGreen, sx * 0.15, 0.40, 0.11).scale.set(1.05, 0.72, 0.74);
      addM(torso, new T.SphereGeometry(0.15, 9, 7), m.skinGreen, sx * 0.16, 0.56, -0.02).scale.set(1.15, 0.78, 0.85);
    }
    addM(torso, new T.BoxGeometry(0.46, 0.24, 0.30), m.purpleTac, 0, -0.02, 0); // torn purple shorts!

    // Fierce roaring green face with furrowed brow & screaming teeth! (Photo 5/9!)
    const head = addSculptedHead(torso, 0.58, 0.07, 1.05, 1.04, 1.04, m.fTitan, m.skinGreen, true, true, 0.10);
    addM(head, new T.SphereGeometry(0.132, 11, 7, 0, Math.PI * 2, 0, Math.PI * 0.44), m.hairDark, 0, 0.212, -0.022).scale.set(1.04, 1.02, 1.04);
    for (let i = -2; i <= 2; i++) addM(head, new T.ConeGeometry(0.028, 0.075, 4), m.hairDark, i * 0.036, 0.285, 0.055, 0.52, 0, i * 0.1);

    const limbs = buildStdLimbs(g, torso, m.purpleTac, m.skinGreen, m.skinGreen, m.skinGreen, 1.36, m.skinGreen, null, null, m.skinGreen, m.skinGreen);
    return { g, torso, head, ...limbs, phase: 0, kind: 'titan' };
  }

  // 5. CRIMSON & BLACK WEB ACROBAT (webhero — exact Photo 4/9 Far From Home Suit!)
  function buildWebHeroRig() {
    const m = M();
    const g = new T.Group();
    const torso = new T.Group(); torso.position.y = 0.96; g.add(torso);
    addM(torso, getTorsoGeo('lean'), m.webMat, 0, 0, 0);
    // Matte carbon-black side torso ribs & shoulders (exact Photo 4/9!)
    for (const sx of [-1, 1]) {
      addM(torso, new T.BoxGeometry(0.10, 0.44, 0.20), m.matteBlk, sx * 0.195, 0.22, -0.01);
    }
    addM(torso, new T.BoxGeometry(0.42, 0.10, 0.22), m.matteBlk, 0, 0.01, 0); // black waist band
    // Crisp black chest spider emblem!
    addM(torso, new T.OctahedronGeometry(0.044, 0), m.matteBlk, 0, 0.36, 0.17).scale.set(0.8, 1.35, 0.3);
    for (const sx of [-1, 1]) {
      addM(torso, new T.BoxGeometry(0.09, 0.012, 0.016), m.matteBlk, sx * 0.055, 0.39, 0.168, 0, 0, sx * 0.45);
      addM(torso, new T.BoxGeometry(0.09, 0.012, 0.016), m.matteBlk, sx * 0.060, 0.33, 0.168, 0, 0, -sx * 0.42);
    }

    // Exact radial crimson web mask with large black-rimmed white almond lenses!
    const head = addSculptedHead(torso, 0.55, 0.01, 0.90, 1.08, 0.98, m.webMaskMat, m.webMat, false, false, 0.09);

    // Matte black shoulders/arms/thighs + crimson forearm cuffs, red gloves & red web boots! (Photo 4/9!)
    const limbs = buildStdLimbs(g, torso, m.matteBlk, m.webMat, m.matteBlk, m.webMat, 0.92, m.webMat, m.matteBlk, null, m.matteBlk, m.matteBlk);
    return { g, torso, head, ...limbs, phase: 0, kind: 'webhero' };
  }

  // 6. STORM THUNDER HERO (thunder — Photo 3/9!)
  function buildThunderRig() {
    const m = M();
    const g = new T.Group();
    const torso = new T.Group(); torso.position.y = 0.96; g.add(torso);
    addM(torso, getTorsoGeo('hero'), m.darkArmor, 0, 0, 0);
    // Six gleaming brushed silver chest armor discs!
    for (const sx of [-0.115, 0.115]) for (const sy of [0.22, 0.38, 0.48]) {
      addM(torso, new T.CylinderGeometry(0.044, 0.044, 0.028, 10), m.steelMat, sx, sy, 0.168, Math.PI / 2);
    }
    addM(torso, new T.BoxGeometry(0.39, 0.09, 0.25), m.leather, 0, 0.01, 0);

    // Rugged Nordic face, icy storm-blue eyes, stubble beard & wind-swept long blonde hair! (Photo 3/9!)
    const head = addSculptedHead(torso, 0.56, 0.01, 0.92, 1.06, 0.96, m.fThunder, m.skinLight, true, true, 0.09);
    addM(head, new T.SphereGeometry(0.130, 12, 9), m.hairBlonde, 0, 0.205, -0.042).scale.set(1.04, 1.02, 1.04);
    addM(head, new T.CylinderGeometry(0.112, 0.145, 0.30, 8), m.hairBlonde, 0, 0.06, -0.09);
    for (const sx of [-1, 1]) addM(head, new T.CylinderGeometry(0.032, 0.026, 0.22, 7), m.hairBlonde, sx * 0.112, 0.09, -0.01, 0.08, 0, -sx * 0.14);

    const limbs = buildStdLimbs(g, torso, m.darkArmor, m.darkArmor, m.darkArmor, m.darkArmor, 1.08, m.skinLight, m.steelMat, null, m.steelMat, m.steelMat);
    const capePivots = capeStrips(torso, m.crimson, 0.60, 1.28, 0.49, -0.17);
    // Etched Mjolnir hammer + crackling white-gold lightning arcs (Photo 3/9!)
    const hmr = new T.Group();
    addM(hmr, new T.CylinderGeometry(0.022, 0.022, 0.46, 6), m.leather, 0, -0.12, 0);
    addM(hmr, new T.BoxGeometry(0.17, 0.145, 0.25), m.steelMat, 0, 0.12, 0);
    hmr.position.set(0, -0.28, 0.06); hmr.rotation.x = Math.PI * 0.45;
    limbs.forearms[1].add(hmr);
    const boltArcs = [];
    for (let i = 0; i < 2; i++) boltArcs.push(addM(hmr, new T.TorusGeometry(0.22 + i * 0.08, 0.012, 4, 14), m.boltGlow, 0, 0.12, 0, i * 1.1, 0.6, i * 0.8));
    return { g, torso, head, ...limbs, capePivots, sigWeapon: hmr, boltArcs, phase: 0, kind: 'thunder' };
  }

  // 7. RED-GOLD NANO TECH FLYER (techfly — exact Photo 2/9 Mk85!)
  function buildTechFlyRig() {
    const m = M();
    const g = new T.Group();
    const torso = new T.Group(); torso.position.y = 0.96; g.add(torso);
    addM(torso, getTorsoGeo('hero'), m.nanoMat, 0, 0, 0);
    // Gold sculpted collar/clavicle trim + sleek Mk85 cyan triangular Arc Reactor!
    addM(torso, new T.BoxGeometry(0.36, 0.14, 0.22), m.goldMat, 0, 0.44, 0.03);
    addM(torso, new T.ConeGeometry(0.080, 0.098, 3), m.cyanCore, 0, 0.36, 0.185, Math.PI, 0, 0);
    for (const sx of [-1, 1]) {
      addM(torso, new T.BoxGeometry(0.018, 0.26, 0.018), m.cyanCore, sx * 0.115, 0.24, 0.175, 0, 0, sx * 0.22);
      addM(torso, new T.BoxGeometry(0.095, 0.30, 0.028), m.scarlet, sx * 0.21, 0.38, -0.17, 0.12, 0, sx * 0.22);
    }

    // Sleek sculpted metallic crimson helmet + antique-gold faceplate + sharp cyan eyes! (Photo 2/9!)
    const head = addSculptedHead(torso, 0.56, 0.01, 0.91, 1.07, 0.99, m.scarlet, m.scarlet, false, false, 0.08);
    addM(head, new T.BoxGeometry(0.132, 0.182, 0.085), m.goldMat, 0, 0.158, 0.088);
    addM(head, new T.BoxGeometry(0.096, 0.024, 0.02), m.scarlet, 0, 0.085, 0.122); // chin vent slit
    for (const sx of [-1, 1]) addM(head, new T.BoxGeometry(0.044, 0.015, 0.022), m.cyanCore, sx * 0.037, 0.186, 0.132, 0, 0, sx * 0.08);

    // Mk85 Gold biceps & upper thighs accented with crimson armor & cyan palm/boot jets!
    const limbs = buildStdLimbs(g, torso, m.goldMat, m.scarlet, m.goldMat, m.scarlet, 1.04, m.scarlet, m.cyanCore, null, m.scarlet, m.scarlet);
    for (const fp of limbs.forearms) addM(fp, new T.SphereGeometry(0.044, 8, 7), m.cyanCore, 0, -0.31, 0.04);
    for (const kp of limbs.knees) addM(kp, new T.CylinderGeometry(0.034, 0.052, 0.07, 7), m.cyanCore, 0, -0.49, 0.01);
    return { g, torso, head, ...limbs, phase: 0, kind: 'techfly' };
  }

  // 8. STAR SHIELD CAPTAIN (shieldcap — exact Photo 1/9!)
  function buildShieldCapRig() {
    const m = M();
    const g = new T.Group();
    const torso = new T.Group(); torso.position.y = 0.96; g.add(torso);
    addM(torso, getTorsoGeo('hero'), m.navyTac, 0, 0, 0);
    // Crisp red & white abdominal stripes + raised silver chest star!
    for (let i = -2; i <= 2; i++) addM(torso, new T.BoxGeometry(0.056, 0.21, 0.026), i % 2 === 0 ? m.crimson : m.whiteMat, i * 0.066, 0.14, 0.158);
    addM(torso, new T.OctahedronGeometry(0.062, 0), m.steelMat, 0, 0.37, 0.175).scale.set(1.15, 1.15, 0.28);
    // Cross-chest brown leather harness + utility buckle belt!
    for (const sx of [-1, 1]) addM(torso, new T.BoxGeometry(0.038, 0.44, 0.24), m.leather, sx * 0.12, 0.34, 0.01, 0, 0, sx * 0.24);
    addM(torso, new T.BoxGeometry(0.41, 0.088, 0.26), m.leather, 0, 0.01, 0);

    // Open-jaw realistic Captain face + navy combat helmet + white 'A' crest + chin strap! (Photo 1/9!)
    const head = addSculptedHead(torso, 0.56, 0.01, 0.91, 1.06, 0.97, m.fShield, m.skinWarm, true, false, 0.09);
    // Slight helmet rim bevel for crisp 3D silhouette (clears eyes!)
    addM(head, new T.SphereGeometry(0.126, 12, 9, 0, Math.PI * 2, 0, Math.PI * 0.43), m.navyTac, 0, 0.204, -0.004);
    addM(head, new T.BoxGeometry(0.038, 0.044, 0.018), m.whiteMat, 0, 0.252, 0.118);

    const limbs = buildStdLimbs(g, torso, m.navyTac, m.navyTac, m.navyTac, m.leather, 1.05, m.leather, m.leather, m.crimson, m.navyTac, m.navyTac);
    // Red circular shoulder badge patches (Photo 1/9!)
    for (let i = 0; i < 2; i++) {
      const sx = i === 0 ? -1 : 1;
      addM(limbs.arms[i], new T.CylinderGeometry(0.038, 0.038, 0.018, 10), m.crimson, sx * 0.092, -0.02, 0, 0, 0, Math.PI / 2);
    }
    // Curved convex brushed Vibranium concentric shield strapped to left forearm!
    const sh = addM(limbs.forearms[0], getCurvedShieldGeo(), m.shieldMat, -0.068, -0.18, 0.06, 0, -Math.PI / 2, 0);
    return { g, torso, head, ...limbs, sigWeapon: sh, phase: 0, kind: 'shieldcap' };
  }

  // 9. VIBRANIUM PANTHER (panther — sleek kinetic stealth suit!)
  function buildPantherRig() {
    const m = M();
    const g = new T.Group();
    const torso = new T.Group(); torso.position.y = 0.96; g.add(torso);
    addM(torso, getTorsoGeo('hero'), m.pantherBlk, 0, 0, 0);
    addM(torso, new T.TorusGeometry(0.155, 0.018, 6, 16), m.steelMat, 0, 0.50, 0.02, Math.PI / 2, 0, 0);
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.24;
      addM(torso, new T.ConeGeometry(0.014, 0.065, 5), m.steelMat, Math.sin(a) * 0.145, 0.45, Math.cos(a) * 0.13 + 0.02, 0.4, 0, -a);
    }
    addM(torso, new T.BoxGeometry(0.030, 0.34, 0.022), m.purpleGlow, -0.08, 0.26, 0.165, 0, 0, 0.22);
    addM(torso, new T.BoxGeometry(0.030, 0.34, 0.022), m.purpleGlow,  0.08, 0.26, 0.165, 0, 0, -0.22);

    const head = addSculptedHead(torso, 0.56, 0.01, 0.91, 1.06, 0.98, m.pantherBlk, m.pantherBlk, false, false, 0.09);
    for (const sx of [-1, 1]) {
      addM(head, new T.ConeGeometry(0.032, 0.088, 5), m.pantherBlk, sx * 0.072, 0.275, 0.01, 0, 0, -sx * 0.18);
      addM(head, new T.BoxGeometry(0.044, 0.014, 0.022), m.purpleGlow, sx * 0.038, 0.185, 0.118, 0, 0, sx * 0.15);
    }

    const limbs = buildStdLimbs(g, torso, m.pantherBlk, m.pantherBlk, m.pantherBlk, m.pantherBlk, 1.02, m.darkArmor, m.purpleGlow);
    for (const fp of limbs.forearms) {
      for (const cx of [-0.025, 0, 0.025]) addM(fp, new T.ConeGeometry(0.008, 0.095, 4), m.steelMat, cx, -0.36, 0.03, Math.PI, 0, 0);
    }
    return { g, torso, head, ...limbs, phase: 0, kind: 'panther' };
  }

  // 10. TACTICAL ARCHER (archer — painted face + purple visor + bow & quiver!)
  function buildArcherRig() {
    const m = M();
    const g = new T.Group();
    const torso = new T.Group(); torso.position.y = 0.96; g.add(torso);
    addM(torso, getTorsoGeo('hero'), m.darkArmor, 0, 0, 0);
    addM(torso, new T.BoxGeometry(0.32, 0.34, 0.25), m.purpleTac, 0, 0.30, 0.02);
    addM(torso, new T.BoxGeometry(0.39, 0.085, 0.25), m.leather, 0, 0.01, 0);
    const qv = new T.Group(); qv.position.set(0.08, 0.32, -0.17); qv.rotation.z = -0.32; torso.add(qv);
    addM(qv, new T.CylinderGeometry(0.065, 0.052, 0.44, 8), m.leather, 0, 0, 0);
    for (const ax of [-0.025, 0, 0.025]) addM(qv, new T.ConeGeometry(0.014, 0.08, 5), m.purpleGlow, ax, 0.26, 0);

    const head = addSculptedHead(torso, 0.56, 0.01, 0.91, 1.06, 0.96, m.fArcher, m.skinWarm, true, true, 0.09);
    addM(head, new T.SphereGeometry(0.122, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.46), m.hairDark, 0, 0.208, -0.020);
    addM(head, new T.BoxGeometry(0.16, 0.032, 0.038), m.purpleGlow, 0, 0.178, 0.106);

    const limbs = buildStdLimbs(g, torso, m.pantsDark, m.pantsDark, m.darkArmor, m.leather, 1.0, m.leather, m.purpleTac);
    const bow = new T.Group();
    addM(bow, new T.TorusGeometry(0.32, 0.018, 6, 18, Math.PI * 1.15), m.darkArmor, -0.08, 0, 0.10, 0, Math.PI / 2, Math.PI * 0.42);
    addM(bow, new T.CylinderGeometry(0.005, 0.005, 0.62, 4), m.whiteMat, -0.08, 0, -0.04);
    bow.position.set(-0.04, -0.24, 0.06);
    limbs.forearms[0].add(bow);
    return { g, torso, head, ...limbs, sigWeapon: bow, phase: 0, kind: 'archer' };
  }

  // 11. STEALTH AGENT WIDOW (widow — sculpted hourglass suit + painted face + dual shock batons!)
  function buildWidowRig() {
    const m = M();
    const g = new T.Group();
    const torso = new T.Group(); torso.position.y = 0.96; g.add(torso);
    addM(torso, getTorsoGeo('female'), m.widowSuit, 0, 0, 0);
    addM(torso, new T.BoxGeometry(0.33, 0.068, 0.22), m.goldMat, 0, 0.01, 0);
    addM(torso, new T.OctahedronGeometry(0.040, 0), m.chaosGlow, 0, 0.01, 0.12).scale.set(0.85, 1.2, 0.35);

    const head = addSculptedHead(torso, 0.55, 0.01, 0.89, 1.05, 0.95, m.fWidow, m.skinLight, true, false, 0.08);
    addM(head, new T.SphereGeometry(0.125, 11, 9, 0, Math.PI * 2, 0, Math.PI * 0.50), m.hairAuburn, 0, 0.202, -0.028);
    for (const sx of [-1, 1]) addM(head, new T.CylinderGeometry(0.040, 0.028, 0.22, 7), m.hairAuburn, sx * 0.108, 0.075, -0.03, 0.10, 0, -sx * 0.16);

    const limbs = buildStdLimbs(g, torso, m.widowSuit, m.widowSuit, m.widowSuit, m.darkArmor, 0.90, m.darkArmor, m.cyanCore);
    for (const fp of limbs.forearms) {
      addM(fp, new T.CylinderGeometry(0.018, 0.018, 0.38, 6), m.darkArmor, 0, -0.28, 0.10, Math.PI * 0.5, 0, 0);
      addM(fp, new T.CylinderGeometry(0.020, 0.020, 0.12, 6), m.cyanCore, 0, -0.28, 0.28, Math.PI * 0.5, 0, 0);
    }
    return { g, torso, head, ...limbs, phase: 0, kind: 'widow' };
  }

  // 12. SOLAR ANDROID VISION (vision — contoured crimson/teal synthezoid + Mind Gem!)
  function buildVisionRig() {
    const m = M();
    const g = new T.Group();
    const torso = new T.Group(); torso.position.y = 0.96; g.add(torso);
    addM(torso, getTorsoGeo('hero'), m.visionTeal, 0, 0, 0);
    addM(torso, new T.BoxGeometry(0.32, 0.24, 0.24), m.visionRed, 0, 0.34, 0.03);
    addM(torso, new T.BoxGeometry(0.36, 0.08, 0.25), m.goldMat, 0, 0.02, 0);
    addM(torso, new T.OctahedronGeometry(0.056, 0), m.mindGold, 0, 0.36, 0.175).scale.set(0.95, 1.15, 0.4);

    const head = addSculptedHead(torso, 0.56, 0.01, 0.90, 1.07, 0.96, m.visionRed, m.visionRed, true, true, 0.09);
    addM(head, new T.OctahedronGeometry(0.032, 0), m.mindGold, 0, 0.23, 0.118).scale.set(0.9, 1.2, 0.5);
    for (const sx of [-1, 1]) addM(head, new T.BoxGeometry(0.038, 0.014, 0.02), m.whiteMat, sx * 0.038, 0.18, 0.118);

    const limbs = buildStdLimbs(g, torso, m.visionTeal, m.visionTeal, m.visionTeal, m.goldMat, 1.02, m.goldMat, m.goldMat);
    const capePivots = capeStrips(torso, m.goldMat, 0.52, 1.10, 0.50, -0.155);
    return { g, torso, head, ...limbs, capePivots, phase: 0, kind: 'vision' };
  }

  function animateHeroPack(rig, speed, dt, now, moving, airborne, swingT = 0) {
    if (!rig || !global.GaonEpic) return;
    global.GaonEpic.animateEpicRig(rig, speed, dt, now, moving, airborne, swingT);
    if (rig.mandala) rig.mandala.rotation.z = now * 1.1;
    if (rig.handMandalas) {
      for (let i = 0; i < rig.handMandalas.length; i++) rig.handMandalas[i].rotation.z = (i === 0 ? 1 : -1) * now * 2.2;
    }
    if (rig.chaosRings) {
      rig.chaosRings[0].rotation.z = now * 1.2;
      rig.chaosRings[1].rotation.x = -0.32 + Math.sin(now * 1.7) * 0.25;
      rig.chaosRings[1].rotation.z = -now * 0.9;
    }
    if (rig.shardFan) rig.shardFan.rotation.z = Math.sin(now * 0.9) * 0.06;
    if (rig.boltArcs) {
      const bp = 0.8 + Math.sin(now * 14) * 0.22;
      for (let i = 0; i < rig.boltArcs.length; i++) {
        rig.boltArcs[i].rotation.y = now * (3.5 + i * 2.0);
        rig.boltArcs[i].scale.setScalar(bp);
      }
    }
    if (rig.orbs) {
      const p = 0.88 + Math.sin(now * 6) * 0.18;
      rig.orbs.forEach((o) => o.scale.setScalar(p));
    }
  }

  global.GaonHeroes = {
    buildScarletRig,
    buildMysticRig,
    buildEmeraldRig,
    buildTitanRig,
    buildWebHeroRig,
    buildThunderRig,
    buildTechFlyRig,
    buildShieldCapRig,
    buildPantherRig,
    buildArcherRig,
    buildWidowRig,
    buildVisionRig,
    animateHeroPack
  };
})(window);
