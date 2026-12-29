'use strict';
// Dhool Nagar v10.0 — Epic Legends Pack
// Procedural realistic 3D models & weathered PBR CanvasTextures (Android 60 FPS safe:
// zero PointLights, no MeshPhysicalMaterial, shared materials, lightweight meshes):
//   1. Blue-Tunic Muscular Warrior + Flowing Red Tattered Cape + Ornate Gold & Silver Longsword
//   2. Brave Cyborg Hero (Dark Blue Metallic Armor, Gold Accents, Mechanical Joints, Flowing Scarf)
//   3. Winged Demon Gargoyle perched on Cracked Stone Pedestal (Skull Motif + Red Energy Cracks + Blue Glow)
//   4. Frozen Wastes Skeleton Assassin (Hooded Skull, Fur Mantle, Tattered Armor, Dual Jagged Short Swords)
//   5. Rusty 6x6 Spiked War Tanker Truck
//   6. Lifted Rusty Monster Muscle Car (Huge Tractor Tires, Chrome V8 Blower, Caged Windshield)
(function (global) {
  const T = THREE;

  // --- Shared Deterministic Noise & Canvas Texture Helpers ---
  function hash(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }
  function makeCanvasTex(size, drawFn, repeatX = 1, repeatY = 1, srgb = true) {
    const c = document.createElement('canvas');
    c.width = size; c.height = size;
    const ctx = c.getContext('2d');
    drawFn(ctx, size);
    const tex = new T.CanvasTexture(c);
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = 2;
    if (srgb) tex.encoding = T.sRGBEncoding;
    return tex;
  }

  const _texCache = {};
  const _matCache = {};

  function getTex(key, fn) {
    if (!_texCache[key]) _texCache[key] = fn();
    return _texCache[key];
  }
  function getMat(key, fn) {
    if (!_matCache[key]) _matCache[key] = fn();
    return _matCache[key];
  }

  function rustyCamoTex() {
    return getTex('rustyCamo', () => makeCanvasTex(256, (ctx, S) => {
      ctx.fillStyle = '#5e3c24';
      ctx.fillRect(0, 0, S, S);
      // Desert tan camouflage patches peeling through rust
      for (let i = 0; i < 42; i++) {
        ctx.fillStyle = i % 3 === 0 ? 'rgba(196,172,126,0.52)' : (i % 2 === 0 ? 'rgba(116,58,28,0.68)' : 'rgba(54,32,20,0.62)');
        const x = hash(i * 3.1) * S, y = hash(i * 7.3) * S;
        const w = 22 + hash(i * 11.7) * 68, h = 16 + hash(i * 5.9) * 52;
        ctx.beginPath(); ctx.ellipse(x, y, w * 0.5, h * 0.5, hash(i) * Math.PI, 0, Math.PI * 2); ctx.fill();
      }
      // Vertical rust drips & grime streaks
      for (let i = 0; i < 85; i++) {
        const x = hash(i * 13.7) * S, y = hash(i * 2.3) * S;
        const len = 18 + hash(i * 19.1) * 55;
        const g = ctx.createLinearGradient(x, y, x, y + len);
        g.addColorStop(0, i % 2 ? 'rgba(38,20,10,0.65)' : 'rgba(146,62,24,0.52)');
        g.addColorStop(1, 'rgba(54,28,14,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x, y, 2 + hash(i * 4.1) * 5, len);
      }
      // Rivet rows
      ctx.fillStyle = 'rgba(26,18,12,0.75)';
      for (let y = 16; y < S; y += 64) {
        ctx.fillRect(0, y, S, 2);
        for (let x = 8; x < S; x += 14) {
          ctx.beginPath(); ctx.arc(x, y + 6, 1.8, 0, Math.PI * 2); ctx.fill();
        }
      }
    }));
  }

  function monsterPaintTex() {
    return getTex('monsterPaint', () => makeCanvasTex(256, (ctx, S) => {
      ctx.fillStyle = '#6f221b';
      ctx.fillRect(0, 0, S, S);
      // Charred black & rusted orange blotches
      for (let i = 0; i < 55; i++) {
        ctx.fillStyle = i % 3 === 0 ? 'rgba(26,24,24,0.72)' : (i % 3 === 1 ? 'rgba(138,56,22,0.56)' : 'rgba(164,34,26,0.45)');
        const x = hash(i * 4.3) * S, y = hash(i * 8.9) * S;
        ctx.beginPath(); ctx.ellipse(x, y, 16 + hash(i * 2.1) * 44, 12 + hash(i * 6.7) * 32, hash(i * 9.3) * 3.14, 0, Math.PI * 2); ctx.fill();
      }
      // Deep scratch marks & bare metal streaks
      ctx.strokeStyle = 'rgba(178,162,146,0.34)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 38; i++) {
        const x = hash(i * 17.3) * S, y = hash(i * 5.1) * S;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (hash(i) - 0.5) * 46, y + (hash(i * 3) - 0.5) * 16); ctx.stroke();
      }
      // Panel seam & mud splatter near bottom
      const g = ctx.createLinearGradient(0, S * 0.6, 0, S);
      g.addColorStop(0, 'rgba(64,38,20,0)');
      g.addColorStop(1, 'rgba(48,28,14,0.78)');
      ctx.fillStyle = g;
      ctx.fillRect(0, S * 0.6, S, S * 0.4);
    }));
  }

  function tractorTreadTex() {
    return getTex('tractorTread', () => makeCanvasTex(128, (ctx, S) => {
      ctx.fillStyle = '#26211c';
      ctx.fillRect(0, 0, S, S);
      // Heavy chevron mud lugs dusted with dried earth
      ctx.fillStyle = '#473a2c';
      for (let y = 0; y < S; y += 16) {
        ctx.beginPath();
        ctx.moveTo(4, y + 2); ctx.lineTo(S * 0.5, y + 10); ctx.lineTo(S * 0.5, y + 16); ctx.lineTo(4, y + 8); ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(S - 4, y + 2); ctx.lineTo(S * 0.5, y + 10); ctx.lineTo(S * 0.5, y + 16); ctx.lineTo(S - 4, y + 8); ctx.closePath();
        ctx.fill();
      }
    }, 1, 3));
  }

  function cageMeshTex() {
    return getTex('cageMesh', () => makeCanvasTex(128, (ctx, S) => {
      ctx.clearRect(0, 0, S, S);
      ctx.strokeStyle = '#38302a';
      ctx.lineWidth = 4;
      for (let i = 0; i <= S; i += 16) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, S); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(S, i); ctx.stroke();
      }
    }, 2, 1));
  }

  function blueTunicTex() {
    return getTex('blueTunic', () => makeCanvasTex(128, (ctx, S) => {
      ctx.fillStyle = '#1d4d8f';
      ctx.fillRect(0, 0, S, S);
      for (let i = 0; i < 60; i++) {
        ctx.fillStyle = i % 2 ? 'rgba(20,42,88,0.35)' : 'rgba(56,118,196,0.22)';
        ctx.fillRect(hash(i * 3.7) * S, 0, 3 + hash(i) * 8, S);
      }
      ctx.strokeStyle = 'rgba(218,176,84,0.55)';
      ctx.lineWidth = 3;
      ctx.strokeRect(4, 4, S - 8, S - 8);
    }));
  }

  function redCapeTex() {
    return getTex('redCape', () => makeCanvasTex(128, (ctx, S) => {
      ctx.clearRect(0, 0, S, S);
      const g = ctx.createLinearGradient(0, 0, 0, S);
      g.addColorStop(0, '#9e1b1b');
      g.addColorStop(0.65, '#b91c1c');
      g.addColorStop(1, '#580d0d');
      ctx.fillStyle = g;
      // Solid top with tattered frayed bottom edge
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(S, 0); ctx.lineTo(S, S * 0.72);
      const segs = 12;
      for (let i = segs; i >= 0; i--) {
        const px = (i / segs) * S;
        const notch = i % 2 === 0 ? S * (0.76 + hash(i * 9.1) * 0.22) : S * (0.58 + hash(i * 4.3) * 0.22);
        ctx.lineTo(px, notch);
      }
      ctx.closePath(); ctx.fill();
      // Subtle cloth folds
      for (let i = 0; i < 24; i++) {
        ctx.fillStyle = i % 2 ? 'rgba(40,4,4,0.26)' : 'rgba(230,72,56,0.16)';
        ctx.fillRect(hash(i * 6.3) * S, 0, 5 + hash(i) * 6, S * 0.9);
      }
    }));
  }

  function cyborgArmorTex() {
    return getTex('cyborgArmor', () => makeCanvasTex(128, (ctx, S) => {
      ctx.fillStyle = '#182840';
      ctx.fillRect(0, 0, S, S);
      // Brushed metal streaks
      for (let i = 0; i < 90; i++) {
        ctx.fillStyle = i % 2 ? 'rgba(92,138,196,0.12)' : 'rgba(8,14,24,0.22)';
        ctx.fillRect(0, hash(i * 7.1) * S, S, 1.6);
      }
      // Tech panel seams + gold accents
      ctx.strokeStyle = '#09111c';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, S * 0.32); ctx.lineTo(S, S * 0.32); ctx.moveTo(S * 0.5, 0); ctx.lineTo(S * 0.5, S); ctx.stroke();
      ctx.strokeStyle = '#d4a644';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(10, S * 0.36); ctx.lineTo(S - 10, S * 0.36); ctx.stroke();
    }));
  }

  function gargoyleStoneTex() {
    return getTex('gargoyleStone', () => makeCanvasTex(256, (ctx, S) => {
      ctx.fillStyle = '#363b42';
      ctx.fillRect(0, 0, S, S);
      for (let i = 0; i < 120; i++) {
        ctx.fillStyle = i % 3 === 0 ? 'rgba(24,27,32,0.55)' : (i % 3 === 1 ? 'rgba(88,96,108,0.34)' : 'rgba(42,58,64,0.28)');
        const x = hash(i * 5.7) * S, y = hash(i * 9.3) * S;
        ctx.beginPath(); ctx.ellipse(x, y, 8 + hash(i) * 24, 5 + hash(i * 2) * 16, hash(i * 4) * 3.14, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(12,14,18,0.68)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 18; i++) {
        let x = hash(i * 11.1) * S, y = hash(i * 13.3) * S;
        ctx.beginPath(); ctx.moveTo(x, y);
        for (let k = 0; k < 4; k++) { x += (hash(i * 3 + k) - 0.5) * 34; y += (hash(i * 7 + k) - 0.2) * 28; ctx.lineTo(x, y); }
        ctx.stroke();
      }
    }));
  }

  function pedestalCrackTex(isEmissive) {
    return getTex(isEmissive ? 'pedCrackEm' : 'pedCrackCol', () => makeCanvasTex(256, (ctx, S) => {
      ctx.fillStyle = isEmissive ? '#000000' : '#2d2b2e';
      ctx.fillRect(0, 0, S, S);
      if (!isEmissive) {
        for (let i = 0; i < 90; i++) {
          ctx.fillStyle = i % 2 ? 'rgba(18,16,20,0.5)' : 'rgba(72,68,74,0.32)';
          ctx.fillRect(hash(i * 2.9) * S, hash(i * 6.1) * S, 16 + hash(i) * 24, 12 + hash(i * 3) * 22);
        }
      }
      // Jagged glowing red energy cracks
      ctx.strokeStyle = isEmissive ? '#ff2a16' : '#8b160e';
      ctx.lineWidth = isEmissive ? 4.5 : 5;
      for (let i = 0; i < 12; i++) {
        let x = hash(i * 19.3) * S, y = hash(i * 4.7) * S;
        ctx.beginPath(); ctx.moveTo(x, y);
        for (let k = 0; k < 5; k++) {
          x += (hash(i * 11 + k * 3.1) - 0.5) * 58;
          y += (hash(i * 17 + k * 2.7) - 0.35) * 56;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      if (isEmissive) {
        ctx.strokeStyle = '#ffaa38';
        ctx.lineWidth = 1.6;
        for (let i = 0; i < 12; i++) {
          let x = hash(i * 19.3) * S, y = hash(i * 4.7) * S;
          ctx.beginPath(); ctx.moveTo(x, y);
          for (let k = 0; k < 5; k++) {
            x += (hash(i * 11 + k * 3.1) - 0.5) * 58;
            y += (hash(i * 17 + k * 2.7) - 0.35) * 56;
            ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }
    }));
  }

  function tatteredClothTex() {
    return getTex('tatteredCloth', () => makeCanvasTex(128, (ctx, S) => {
      ctx.clearRect(0, 0, S, S);
      ctx.fillStyle = '#31373d';
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(S, 0); ctx.lineTo(S, S * 0.68);
      for (let i = 10; i >= 0; i--) {
        ctx.lineTo((i / 10) * S, i % 2 === 0 ? S * (0.78 + hash(i * 3.3) * 0.2) : S * (0.55 + hash(i * 7.7) * 0.2));
      }
      ctx.closePath(); ctx.fill();
      for (let i = 0; i < 36; i++) {
        ctx.fillStyle = i % 2 ? 'rgba(18,22,26,0.45)' : 'rgba(92,102,110,0.22)';
        ctx.fillRect(hash(i * 5.1) * S, hash(i * 2.7) * S, 4 + hash(i) * 8, 18 + hash(i * 9) * 38);
      }
    }));
  }

  function furTex() {
    return getTex('furTex', () => makeCanvasTex(128, (ctx, S) => {
      ctx.fillStyle = '#47433e';
      ctx.fillRect(0, 0, S, S);
      for (let i = 0; i < 180; i++) {
        ctx.strokeStyle = i % 3 === 0 ? '#78726a' : (i % 2 ? '#292622' : '#5e5850');
        ctx.lineWidth = 2;
        const x = hash(i * 3.9) * S, y = hash(i * 8.1) * S;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (hash(i) - 0.5) * 10, y + 10 + hash(i * 5) * 14); ctx.stroke();
      }
    }));
  }

  // --- v11.0 Shared Procedural PBR Maps (Fabric Weave, Brushed Metal, Grained Leather) ---
  function buildNormalFromFn(size, heightFn, strength = 2.0) {
    const hArr = new Float32Array(size * size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        hArr[y * size + x] = heightFn(x, y, size);
      }
    }
    return makeCanvasTex(size, (ctx, S) => {
      const img = ctx.createImageData(S, S);
      const d = img.data;
      const at = (x, y) => hArr[(((y % S) + S) % S) * S + (((x % S) + S) % S)];
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
          const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
          const inv = 1 / Math.hypot(dx, dy, 1.0);
          const idx = (y * S + x) * 4;
          d[idx]     = Math.round((-dx * inv * 0.5 + 0.5) * 255);
          d[idx + 1] = Math.round((dy * inv * 0.5 + 0.5) * 255);
          d[idx + 2] = Math.round((inv * 0.5 + 0.5) * 255);
          d[idx + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
    }, 2, 2, false);
  }

  function fabricPBR() {
    return getTex('pbr_fabric', () => {
      const normalMap = buildNormalFromFn(64, (x, y) => {
        return 0.5 + Math.sin(x * 1.15) * Math.cos(y * 1.15) * 0.35 + hash(x * 13.7 + y * 31.3) * 0.18;
      }, 1.45);
      const roughnessMap = makeCanvasTex(64, (ctx, S) => {
        ctx.fillStyle = '#d4d4d4'; ctx.fillRect(0, 0, S, S);
        for (let i = 0; i < 180; i++) {
          const v = 190 + Math.floor(hash(i * 4.7) * 55);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.fillRect(hash(i * 2.3) * S, hash(i * 9.1) * S, 3, 3);
        }
      }, 2, 2, false);
      return { normalMap, roughnessMap };
    });
  }

  function metalPBR() {
    return getTex('pbr_metal', () => {
      const normalMap = buildNormalFromFn(64, (x, y) => {
        return 0.5 + hash(y * 17.9) * 0.25 + Math.sin(x * 0.3 + y * 0.05) * 0.08 + hash(x * 3.1 + y * 7.3) * 0.08;
      }, 1.35);
      const roughnessMap = makeCanvasTex(64, (ctx, S) => {
        ctx.fillStyle = '#5c5c5c'; ctx.fillRect(0, 0, S, S);
        for (let y = 0; y < S; y++) {
          const v = 64 + Math.floor(hash(y * 11.3) * 58);
          ctx.fillStyle = `rgba(${v},${v},${v},0.48)`;
          ctx.fillRect(0, y, S, 1);
        }
      }, 2, 2, false);
      return { normalMap, roughnessMap };
    });
  }

  function leatherPBR() {
    return getTex('pbr_leather', () => {
      const normalMap = buildNormalFromFn(64, (x, y) => {
        return 0.5 + Math.sin(x * 0.72) * Math.sin(y * 0.72) * 0.22 + hash(x * 7.9 + y * 23.1) * 0.28;
      }, 1.75);
      const roughnessMap = makeCanvasTex(64, (ctx, S) => {
        ctx.fillStyle = '#a8a8a8'; ctx.fillRect(0, 0, S, S);
        for (let i = 0; i < 240; i++) {
          const v = 128 + Math.floor(hash(i * 6.3) * 82);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.fillRect(hash(i * 3.1) * S, hash(i * 5.7) * S, 4, 4);
        }
      }, 2, 2, false);
      return { normalMap, roughnessMap };
    });
  }

  // Shared PBR Materials (real normalMap + roughnessMap separation: cloth vs leather vs brushed metal!)
  function M() {
    const fab = fabricPBR();
    const met = metalPBR();
    const lth = leatherPBR();
    return {
      gold:     getMat('gold',     () => new T.MeshStandardMaterial({ color: 0xc8a24a, normalMap: met.normalMap, normalScale: new T.Vector2(0.32, 0.32), roughnessMap: met.roughnessMap, roughness: 0.30, metalness: 0.90 })),
      silver:   getMat('silver',   () => new T.MeshStandardMaterial({ color: 0xc8d0da, normalMap: met.normalMap, normalScale: new T.Vector2(0.28, 0.28), roughnessMap: met.roughnessMap, roughness: 0.24, metalness: 0.92 })),
      steel:    getMat('steel',    () => new T.MeshStandardMaterial({ color: 0x6f7884, normalMap: met.normalMap, normalScale: new T.Vector2(0.36, 0.36), roughnessMap: met.roughnessMap, roughness: 0.34, metalness: 0.86 })),
      darkIron: getMat('darkIron', () => new T.MeshStandardMaterial({ color: 0x2a2f36, normalMap: met.normalMap, normalScale: new T.Vector2(0.38, 0.38), roughnessMap: met.roughnessMap, roughness: 0.44, metalness: 0.78 })),
      leather:  getMat('leather',  () => new T.MeshStandardMaterial({ color: 0x3b2618, normalMap: lth.normalMap, normalScale: new T.Vector2(0.55, 0.55), roughnessMap: lth.roughnessMap, roughness: 0.74, metalness: 0.08 })),
      skinHero: getMat('skinHero', () => new T.MeshStandardMaterial({ color: 0xc2926d, roughness: 0.62, metalness: 0.03 })),
      hairBrn:  getMat('hairBrn',  () => new T.MeshStandardMaterial({ color: 0x422a1b, roughness: 0.86 })),
      hairDrk:  getMat('hairDrk',  () => new T.MeshStandardMaterial({ color: 0x241812, roughness: 0.88 })),
      blueTunic:getMat('blueTunic',() => new T.MeshStandardMaterial({ map: blueTunicTex(), normalMap: fab.normalMap, normalScale: new T.Vector2(0.45, 0.45), roughnessMap: fab.roughnessMap, roughness: 0.84, metalness: 0.04 })),
      redCape:  getMat('redCape',  () => new T.MeshStandardMaterial({ map: redCapeTex(), normalMap: fab.normalMap, normalScale: new T.Vector2(0.5, 0.5), roughnessMap: fab.roughnessMap, roughness: 0.86, alphaTest: 0.35, side: T.DoubleSide })),
      cyborgArm:getMat('cyborgArm',() => new T.MeshStandardMaterial({ map: cyborgArmorTex(), normalMap: met.normalMap, normalScale: new T.Vector2(0.35, 0.35), roughnessMap: met.roughnessMap, roughness: 0.30, metalness: 0.86 })),
      cyanGlow: getMat('cyanGlow', () => new T.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x0ea5e9, emissiveIntensity: 0.95, roughness: 0.24 })),
      blueGlow: getMat('blueGlow', () => new T.MeshStandardMaterial({ color: 0x93c5fd, emissive: 0x2563eb, emissiveIntensity: 1.05, roughness: 0.22 })),
      iceGlow:  getMat('iceGlow',  () => new T.MeshStandardMaterial({ color: 0xbce6fc, emissive: 0x0ea5e9, emissiveIntensity: 0.90, roughness: 0.24 })),
      goldGem:  getMat('goldGem',  () => new T.MeshStandardMaterial({ color: 0xfcd34d, emissive: 0xd97706, emissiveIntensity: 0.72, roughness: 0.22, metalness: 0.5 })),
      gargStone:getMat('gargStone',() => new T.MeshStandardMaterial({ map: gargoyleStoneTex(), roughness: 0.84, metalness: 0.14 })),
      gargWing: getMat('gargWing', () => new T.MeshStandardMaterial({ color: 0x262a31, normalMap: lth.normalMap, normalScale: new T.Vector2(0.4, 0.4), roughness: 0.82, metalness: 0.10, side: T.DoubleSide })),
      pedCrack: getMat('pedCrack', () => new T.MeshStandardMaterial({ map: pedestalCrackTex(false), emissive: new T.Color(0xff3b1f), emissiveMap: pedestalCrackTex(true), emissiveIntensity: 0.95, roughness: 0.86 })),
      bone:     getMat('bone',     () => new T.MeshStandardMaterial({ color: 0xc8bfa9, roughness: 0.76, metalness: 0.04 })),
      tattered: getMat('tattered', () => new T.MeshStandardMaterial({ map: tatteredClothTex(), normalMap: fab.normalMap, normalScale: new T.Vector2(0.55, 0.55), roughness: 0.92, alphaTest: 0.35, side: T.DoubleSide })),
      fur:      getMat('fur',      () => new T.MeshStandardMaterial({ map: furTex(), roughness: 0.98, metalness: 0.01 })),
      bandage:  getMat('bandage',  () => new T.MeshStandardMaterial({ color: 0x9e9584, normalMap: fab.normalMap, normalScale: new T.Vector2(0.4, 0.4), roughness: 0.94 })),
      rustTank: getMat('rustTank', () => new T.MeshStandardMaterial({ map: rustyCamoTex(), normalMap: met.normalMap, roughness: 0.82, metalness: 0.36 })),
      rustIron: getMat('rustIron', () => new T.MeshStandardMaterial({ color: 0x452b1d, normalMap: met.normalMap, roughness: 0.80, metalness: 0.58 })),
      monBody:  getMat('monBody',  () => new T.MeshStandardMaterial({ map: monsterPaintTex(), normalMap: met.normalMap, normalScale: new T.Vector2(0.28, 0.28), roughness: 0.58, metalness: 0.48 })),
      monTread: getMat('monTread', () => new T.MeshStandardMaterial({ map: tractorTreadTex(), roughness: 0.94, metalness: 0.04 })),
      cage:     getMat('cage',     () => new T.MeshStandardMaterial({ map: cageMeshTex(), alphaTest: 0.4, side: T.DoubleSide, roughness: 0.55, metalness: 0.72 })),
      chrome:   getMat('chrome',   () => new T.MeshStandardMaterial({ color: 0xe6ecf2, normalMap: met.normalMap, normalScale: new T.Vector2(0.18, 0.18), roughness: 0.16, metalness: 0.96 })),
      darkTrim: getMat('darkTrim', () => new T.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.74, metalness: 0.28 })),
      amberGlow:getMat('amberGlow',() => new T.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xd97706, emissiveIntensity: 0.78, roughness: 0.24 })),
      redTail:  getMat('redTail',  () => new T.MeshStandardMaterial({ color: 0x8a1010, emissive: 0xef4444, emissiveIntensity: 0.78, roughness: 0.24 }))
    };
  }

  // Android 60 FPS safe helper: disable per-part shadow acne & 600+ tiny shadow draw calls!
  function addM(parent, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, _cast = false) {
    const m = new T.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (rx || ry || rz) m.rotation.set(rx, ry, rz);
    m.castShadow = false;
    m.receiveShadow = false;
    parent.add(m);
    return m;
  }

  // --- 1. ORNATE GOLD & SILVER LONGSWORD ---
  function buildOrnateLongsword(scale = 1.0) {
    const m = M();
    const g = new T.Group();
    // Wrapped leather hilt + gold wire bands
    addM(g, new T.CylinderGeometry(0.022, 0.026, 0.28, 8), m.leather, 0, -0.02, 0);
    for (let i = -2; i <= 2; i++) {
      addM(g, new T.TorusGeometry(0.025, 0.005, 5, 10), m.gold, 0, -0.02 + i * 0.052, 0, Math.PI / 2);
    }
    // Ornate jewel pommel
    addM(g, new T.OctahedronGeometry(0.046, 0), m.gold, 0, -0.19, 0);
    addM(g, new T.OctahedronGeometry(0.026, 0), m.goldGem, 0, -0.19, 0.022);
    // Winged ornate gold crossguard
    addM(g, new T.BoxGeometry(0.32, 0.042, 0.055), m.gold, 0, 0.13, 0);
    for (const sx of [-1, 1]) {
      const wing = addM(g, new T.ConeGeometry(0.036, 0.16, 4), m.gold, sx * 0.18, 0.16, 0, 0, 0, -sx * 1.15);
      wing.scale.set(1, 1, 0.6);
      addM(g, new T.SphereGeometry(0.026, 6, 6), m.gold, sx * 0.15, 0.13, 0);
    }
    addM(g, new T.OctahedronGeometry(0.032, 0), m.cyanGlow, 0, 0.13, 0.032);
    // Wide beveled silver longsword blade
    const blade = addM(g, new T.BoxGeometry(0.095, 1.02, 0.022), m.silver, 0, 0.66, 0);
    blade.scale.set(1, 1, 0.85);
    // Central gold fuller inlay
    addM(g, new T.BoxGeometry(0.026, 0.72, 0.028), m.gold, 0, 0.56, 0);
    // Sharp diamond-profile tip
    const tip = addM(g, new T.ConeGeometry(0.068, 0.24, 4), m.silver, 0, 1.29, 0, 0, Math.PI / 4, 0);
    tip.scale.set(1, 1, 0.24);
    g.scale.setScalar(scale);
    return g;
  }

  // --- 2. JAGGED SKELETON ASSASSIN SHORT SWORD ---
  function buildJaggedBlade(scale = 1.0) {
    const m = M();
    const g = new T.Group();
    addM(g, new T.CylinderGeometry(0.02, 0.022, 0.22, 7), m.leather, 0, -0.02, 0);
    addM(g, new T.OctahedronGeometry(0.034, 0), m.bone, 0, -0.14, 0);
    addM(g, new T.BoxGeometry(0.16, 0.032, 0.04), m.darkIron, 0, 0.10, 0);
    // Main jagged curved steel blade
    const blade = addM(g, new T.BoxGeometry(0.075, 0.58, 0.018), m.steel, 0.01, 0.40, 0, 0, 0, -0.06);
    // Serrated teeth along outer spine
    for (let i = 0; i < 4; i++) {
      addM(g, new T.ConeGeometry(0.026, 0.06, 3), m.silver, 0.048 + i * 0.004, 0.22 + i * 0.11, 0, 0, 0, -1.25);
    }
    const tip = addM(g, new T.ConeGeometry(0.052, 0.19, 4), m.steel, 0.03, 0.77, 0, 0, Math.PI / 4, -0.12);
    tip.scale.set(1, 1, 0.22);
    g.scale.setScalar(scale);
    return g;
  }

  // --- 3. SHARED HUMANOID BUILDER FOR WARRIOR, CYBORG & SKELETON ASSASSIN ---
  function createCapeStrips(parent, mat, w, len, y, z) {
    const pivots = [];
    const segLen = len / 3;
    const p1 = new T.Group();
    p1.position.set(0, y, z);
    parent.add(p1);
    const m1 = addM(p1, new T.PlaneGeometry(w, segLen * 1.12), mat, 0, -segLen * 0.5, 0, 0, 0, 0, false);
    m1.rotation.x = 0.08;
    pivots.push(p1);

    const p2 = new T.Group();
    p2.position.set(0, -segLen, 0);
    p1.add(p2);
    addM(p2, new T.PlaneGeometry(w * 1.08, segLen * 1.15), mat, 0, -segLen * 0.5, 0, 0, 0, 0, false);
    pivots.push(p2);

    const p3 = new T.Group();
    p3.position.set(0, -segLen, 0);
    p2.add(p3);
    addM(p3, new T.PlaneGeometry(w * 1.18, segLen * 1.25), mat, 0, -segLen * 0.55, 0, 0, 0, 0, false);
    pivots.push(p3);

    return pivots;
  }

  function buildWarriorRig() {
    const m = M();
    const g = new T.Group();
    const torso = new T.Group();
    torso.position.y = 0.96;
    g.add(torso);

    // Muscular blue tunic torso & flared warrior tabard skirt
    addM(torso, new T.CylinderGeometry(0.24, 0.175, 0.56, 10), m.blueTunic, 0, 0.24, 0).scale.set(1.22, 1, 0.78);
    // Broad sculpted chest pectoral armor plates
    addM(torso, new T.BoxGeometry(0.46, 0.26, 0.26), m.blueTunic, 0, 0.36, 0.03);
    // Front/back hanging blue tunic tabard panels with gold trim
    addM(torso, new T.BoxGeometry(0.24, 0.44, 0.05), m.blueTunic, 0, -0.22, 0.14);
    addM(torso, new T.BoxGeometry(0.26, 0.04, 0.06), m.gold, 0, -0.43, 0.14);
    addM(torso, new T.BoxGeometry(0.24, 0.40, 0.05), m.blueTunic, 0, -0.20, -0.14);

    // Heavy dark leather cross-belts + waist belt with ornate gold buckle
    addM(torso, new T.BoxGeometry(0.43, 0.10, 0.28), m.leather, 0, -0.01, 0);
    addM(torso, new T.BoxGeometry(0.11, 0.11, 0.06), m.gold, 0, -0.01, 0.15);
    addM(torso, new T.BoxGeometry(0.085, 0.62, 0.045), m.leather, -0.02, 0.28, 0.155, 0, 0, 0.62);
    addM(torso, new T.BoxGeometry(0.085, 0.62, 0.045), m.leather, 0.02, 0.28, -0.145, 0, 0, -0.62);

    // Heavy layered metal pauldrons (iconic warrior silhouette!)
    for (const sx of [-1, 1]) {
      const pGrp = new T.Group();
      pGrp.position.set(sx * 0.33, 0.47, 0);
      pGrp.rotation.z = -sx * 0.26;
      addM(pGrp, new T.SphereGeometry(0.155, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), m.steel, 0, 0, 0);
      addM(pGrp, new T.TorusGeometry(0.14, 0.02, 6, 12), m.gold, 0, -0.01, 0, Math.PI / 2);
      addM(pGrp, new T.SphereGeometry(0.125, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), m.darkIron, sx * 0.05, -0.08, 0);
      torso.add(pGrp);
    }

    // Heroic Neck & Head (muscular jaw, beard, determined brow, swept brown hair)
    const head = new T.Group();
    head.position.set(0, 0.56, 0.01);
    torso.add(head);
    addM(head, new T.CylinderGeometry(0.078, 0.095, 0.14, 8), m.skinHero, 0, 0.04, 0);
    addM(head, new T.SphereGeometry(0.132, 12, 10), m.skinHero, 0, 0.18, 0.01).scale.set(0.92, 1.06, 0.96);
    // Jaw / short heroic beard
    addM(head, new T.BoxGeometry(0.14, 0.085, 0.13), m.hairDrk, 0, 0.11, 0.045);
    // Thick windswept dark hair
    addM(head, new T.SphereGeometry(0.14, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), m.hairDrk, 0, 0.21, -0.01);
    addM(head, new T.BoxGeometry(0.20, 0.10, 0.12), m.hairDrk, 0, 0.25, -0.08, -0.25);
    // Eyes
    for (const sx of [-1, 1]) {
      addM(head, new T.BoxGeometry(0.036, 0.016, 0.02), m.darkIron, sx * 0.044, 0.20, 0.125, 0, 0, -sx * 0.12, false);
    }

    // Flowing red tattered cape draped across shoulders (animated!)
    addM(torso, new T.BoxGeometry(0.60, 0.08, 0.28), m.redCape, 0, 0.52, -0.04);
    const capePivots = createCapeStrips(torso, m.redCape, 0.64, 1.24, 0.50, -0.18);

    // Muscular Arms + Heavy Bracers
    const arms = [];
    const forearms = [];
    for (const sx of [-1, 1]) {
      const aP = new T.Group();
      aP.position.set(sx * 0.34, 0.42, 0);
      torso.add(aP);
      addM(aP, new T.CylinderGeometry(0.082, 0.070, 0.30, 8), m.skinHero, 0, -0.15, 0);
      const fP = new T.Group();
      fP.position.set(0, -0.28, 0);
      aP.add(fP);
      addM(fP, new T.CylinderGeometry(0.070, 0.056, 0.28, 8), m.steel, 0, -0.14, 0);
      addM(fP, new T.TorusGeometry(0.062, 0.012, 5, 10), m.gold, 0, -0.24, 0, Math.PI / 2);
      addM(fP, new T.SphereGeometry(0.058, 7, 7), m.skinHero, 0, -0.30, 0);
      arms.push(aP);
      forearms.push(fP);
    }

    // Muscular Legs + Armored Greaves & Heavy Boots
    const legs = [];
    const knees = [];
    for (const sx of [-1, 1]) {
      const lP = new T.Group();
      lP.position.set(sx * 0.14, 0.94, 0);
      g.add(lP);
      addM(lP, new T.CylinderGeometry(0.105, 0.084, 0.46, 8), m.blueTunic, 0, -0.22, 0);
      const kP = new T.Group();
      kP.position.set(0, -0.44, 0);
      lP.add(kP);
      addM(kP, new T.CylinderGeometry(0.084, 0.068, 0.42, 8), m.steel, 0, -0.20, 0);
      addM(kP, new T.BoxGeometry(0.12, 0.11, 0.26), m.leather, 0, -0.44, 0.06);
      legs.push(lP);
      knees.push(kP);
    }

    // Signature Ornate Gold & Silver Longsword attached in Right Hand!
    const sword = buildOrnateLongsword(0.95);
    sword.position.set(0, -0.30, 0.06);
    sword.rotation.x = Math.PI * 0.42;
    forearms[1].add(sword);

    // Optional back-mounted sword sheath visual when unarmed
    return { g, torso, head, arms, forearms, legs, knees, capePivots, weaponSlot: forearms[1], sigWeapon: sword, phase: 0, kind: 'warrior' };
  }

  function buildCyborgRig() {
    const m = M();
    const g = new T.Group();
    const torso = new T.Group();
    torso.position.y = 0.96;
    g.add(torso);

    // Sleek dark blue metallic chestplate with gold trim & glowing chest arc core
    addM(torso, new T.CylinderGeometry(0.25, 0.16, 0.56, 10), m.cyborgArm, 0, 0.25, 0).scale.set(1.22, 1, 0.78);
    addM(torso, new T.BoxGeometry(0.46, 0.24, 0.26), m.cyborgArm, 0, 0.37, 0.04);
    addM(torso, new T.TorusGeometry(0.065, 0.015, 6, 12), m.gold, 0, 0.38, 0.17);
    addM(torso, new T.CircleGeometry(0.048, 12), m.cyanGlow, 0, 0.38, 0.175, 0, 0, 0, false);
    // Gold collar armor & shoulder fins
    addM(torso, new T.TorusGeometry(0.16, 0.032, 6, 12), m.gold, 0, 0.52, 0.01, Math.PI / 2 - 0.15);
    addM(torso, new T.BoxGeometry(0.40, 0.09, 0.26), m.darkIron, 0, -0.02, 0);
    addM(torso, new T.BoxGeometry(0.10, 0.10, 0.05), m.gold, 0, -0.02, 0.14);

    // Exposed glowing mechanical hip/shoulder sockets + sculpted armor pauldrons
    for (const sx of [-1, 1]) {
      const sh = addM(torso, new T.SphereGeometry(0.135, 10, 8), m.cyborgArm, sx * 0.33, 0.46, 0);
      sh.scale.set(1.15, 0.9, 1.0);
      addM(torso, new T.TorusGeometry(0.088, 0.016, 6, 10), m.gold, sx * 0.31, 0.41, 0, Math.PI / 2);
      // Tall cyber wing-fin accents
      addM(torso, new T.ConeGeometry(0.03, 0.18, 4), m.gold, sx * 0.24, 0.62, -0.04, -0.25, 0, -sx * 0.22);
    }

    // Heroic Face + Short Spiked Brown Hair + Tech Brow Fins
    const head = new T.Group();
    head.position.set(0, 0.56, 0.01);
    torso.add(head);
    addM(head, new T.CylinderGeometry(0.072, 0.088, 0.14, 8), m.darkIron, 0, 0.04, 0);
    addM(head, new T.SphereGeometry(0.128, 12, 10), m.skinHero, 0, 0.18, 0.01).scale.set(0.92, 1.05, 0.95);
    // Short brown hair with dynamic swept spikes
    addM(head, new T.SphereGeometry(0.135, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), m.hairBrn, 0, 0.21, -0.01);
    for (let i = -2; i <= 2; i++) {
      addM(head, new T.ConeGeometry(0.042, 0.13, 4), m.hairBrn, i * 0.045, 0.29, -0.04 + Math.abs(i) * 0.01, -0.65, 0, -i * 0.22);
    }
    // Cyber ear-fin headsets + glowing blue eyes
    for (const sx of [-1, 1]) {
      addM(head, new T.BoxGeometry(0.025, 0.14, 0.04), m.gold, sx * 0.13, 0.24, -0.01, -0.35, 0, -sx * 0.25);
      addM(head, new T.BoxGeometry(0.032, 0.016, 0.02), m.cyanGlow, sx * 0.044, 0.20, 0.122, 0, 0, 0, false);
    }

    // Long flowing metallic-gold & dark blue scarf!
    const scarfMat = getMat('cyborgScarf', () => new T.MeshStandardMaterial({
      color: 0xc29b46, roughness: 0.48, metalness: 0.45, side: T.DoubleSide
    }));
    const capePivots = createCapeStrips(torso, scarfMat, 0.24, 1.55, 0.54, -0.15);

    // Mechanical Arms with glowing elbow joints
    const arms = [], forearms = [];
    for (const sx of [-1, 1]) {
      const aP = new T.Group();
      aP.position.set(sx * 0.34, 0.41, 0);
      torso.add(aP);
      addM(aP, new T.CylinderGeometry(0.076, 0.066, 0.28, 8), m.cyborgArm, 0, -0.14, 0);
      const fP = new T.Group();
      fP.position.set(0, -0.28, 0);
      aP.add(fP);
      addM(fP, new T.SphereGeometry(0.064, 8, 8), m.gold, 0, 0, 0);
      addM(fP, new T.CylinderGeometry(0.072, 0.056, 0.28, 8), m.cyborgArm, 0, -0.15, 0);
      addM(fP, new T.BoxGeometry(0.09, 0.09, 0.09), m.darkIron, 0, -0.31, 0);
      addM(fP, new T.TorusGeometry(0.054, 0.011, 5, 10), m.cyanGlow, 0, -0.26, 0, Math.PI / 2);
      arms.push(aP); forearms.push(fP);
    }

    // Mechanical Armored Legs with glowing knee joints
    const legs = [], knees = [];
    for (const sx of [-1, 1]) {
      const lP = new T.Group();
      lP.position.set(sx * 0.145, 0.94, 0);
      g.add(lP);
      addM(lP, new T.CylinderGeometry(0.102, 0.078, 0.44, 8), m.cyborgArm, 0, -0.22, 0);
      const kP = new T.Group();
      kP.position.set(0, -0.44, 0);
      lP.add(kP);
      addM(kP, new T.SphereGeometry(0.076, 8, 8), m.gold, 0, 0, 0);
      addM(kP, new T.CylinderGeometry(0.080, 0.064, 0.42, 8), m.cyborgArm, 0, -0.21, 0);
      addM(kP, new T.BoxGeometry(0.125, 0.09, 0.27), m.darkIron, 0, -0.44, 0.06);
      legs.push(lP); knees.push(kP);
    }

    const sword = buildOrnateLongsword(0.92);
    sword.position.set(0, -0.30, 0.06);
    sword.rotation.x = Math.PI * 0.42;
    sword.visible = false;
    forearms[1].add(sword);

    return { g, torso, head, arms, forearms, legs, knees, capePivots, weaponSlot: forearms[1], sigWeapon: sword, phase: 0, kind: 'cyborg' };
  }

  function buildSkeletonAssassinRig() {
    const m = M();
    const g = new T.Group();
    const torso = new T.Group();
    torso.position.y = 0.95;
    g.add(torso);

    // Tattered layered dark armor torso + bony ribcage hint
    addM(torso, new T.CylinderGeometry(0.22, 0.15, 0.56, 8), m.darkIron, 0, 0.24, 0).scale.set(1.18, 1, 0.78);
    // Visible aged rib bones on chest
    for (let i = 0; i < 3; i++) {
      addM(torso, new T.TorusGeometry(0.12 - i * 0.014, 0.016, 5, 10, Math.PI), m.bone, 0, 0.34 - i * 0.07, 0.11, Math.PI * 0.5, 0, 0);
    }
    // Leather belts + tattered waist sashes
    addM(torso, new T.BoxGeometry(0.40, 0.11, 0.27), m.leather, 0, -0.02, 0);
    addM(torso, new T.PlaneGeometry(0.24, 0.46), m.tattered, 0, -0.25, 0.145, 0, 0, 0, false);
    addM(torso, new T.PlaneGeometry(0.14, 0.38), m.tattered, -0.15, -0.22, 0.10, 0, 0.4, 0.1, false);
    addM(torso, new T.PlaneGeometry(0.14, 0.38), m.tattered, 0.15, -0.22, 0.10, 0, -0.4, -0.1, false);

    // Thick fur shoulder mantle & layered shoulder pads
    addM(torso, new T.TorusGeometry(0.26, 0.095, 7, 12), m.fur, 0, 0.48, -0.01, Math.PI / 2, 0, 0).scale.set(1.22, 0.85, 0.85);
    for (const sx of [-1, 1]) {
      addM(torso, new T.SphereGeometry(0.135, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.6), m.darkIron, sx * 0.31, 0.45, 0, 0, 0, -sx * 0.28);
    }

    // Hooded Skull + Jaw Bandage Wrap + Glowing Ice-Blue Eyes
    const head = new T.Group();
    head.position.set(0, 0.56, 0.01);
    torso.add(head);
    // Deep dark cowl hood
    addM(head, new T.SphereGeometry(0.168, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.68), m.tattered, 0, 0.20, -0.02);
    addM(head, new T.ConeGeometry(0.145, 0.24, 7), m.tattered, 0, 0.28, -0.12, -0.82);
    // Sculpted Bone Skull inside hood
    addM(head, new T.SphereGeometry(0.118, 10, 8), m.bone, 0, 0.17, 0.02).scale.set(0.92, 1.05, 0.96);
    // Recessed dark eye sockets + glowing pale cyan eyes
    for (const sx of [-1, 1]) {
      addM(head, new T.SphereGeometry(0.028, 6, 6), m.darkTrim, sx * 0.042, 0.185, 0.108, 0, 0, 0, false);
      addM(head, new T.SphereGeometry(0.014, 6, 6), m.iceGlow, sx * 0.042, 0.185, 0.128, 0, 0, 0, false);
    }
    // Weathered cloth wrap over lower jaw
    addM(head, new T.CylinderGeometry(0.095, 0.088, 0.09, 8), m.bandage, 0, 0.10, 0.035);

    // Tattered flowing back cloak
    const capePivots = createCapeStrips(torso, m.tattered, 0.62, 1.26, 0.48, -0.19);

    // Bony Arms with weathered wraps + DUAL JAGGED SHORT SWORDS!
    const arms = [], forearms = [];
    const dualSwords = [];
    for (const sx of [-1, 1]) {
      const aP = new T.Group();
      aP.position.set(sx * 0.32, 0.42, 0);
      torso.add(aP);
      addM(aP, new T.CylinderGeometry(0.056, 0.046, 0.28, 7), m.darkIron, 0, -0.14, 0);
      const fP = new T.Group();
      fP.position.set(0, -0.28, 0);
      aP.add(fP);
      addM(fP, new T.CylinderGeometry(0.038, 0.030, 0.28, 6), m.bone, 0, -0.14, 0);
      addM(fP, new T.BoxGeometry(0.068, 0.07, 0.068), m.bone, 0, -0.29, 0);
      const jb = buildJaggedBlade(0.95);
      jb.position.set(0, -0.29, 0.05);
      jb.rotation.x = Math.PI * 0.44;
      jb.rotation.z = sx * 0.12;
      fP.add(jb);
      dualSwords.push(jb);
      arms.push(aP); forearms.push(fP);
    }

    // Armored tattered Legs
    const legs = [], knees = [];
    for (const sx of [-1, 1]) {
      const lP = new T.Group();
      lP.position.set(sx * 0.135, 0.93, 0);
      g.add(lP);
      addM(lP, new T.CylinderGeometry(0.082, 0.062, 0.44, 7), m.darkIron, 0, -0.22, 0);
      const kP = new T.Group();
      kP.position.set(0, -0.44, 0);
      lP.add(kP);
      addM(kP, new T.CylinderGeometry(0.064, 0.052, 0.42, 7), m.bandage, 0, -0.21, 0);
      addM(kP, new T.BoxGeometry(0.11, 0.09, 0.24), m.darkTrim, 0, -0.44, 0.05);
      legs.push(lP); knees.push(kP);
    }

    return { g, torso, head, arms, forearms, legs, knees, capePivots, weaponSlot: forearms[1], dualSwords, phase: 0, kind: 'skeleton' };
  }

  function animateEpicRig(rig, speed, dt, now, moving, airborne, swingT = 0) {
    if (!rig) return;
    if (moving && speed > 0.2) {
      rig.phase += speed * dt * (speed > 6 ? 2.4 : 2.1);
      const amp = Math.min(0.95, 0.22 + speed * 0.08);
      const s = Math.sin(rig.phase) * amp;
      rig.legs[0].rotation.x = s; rig.legs[1].rotation.x = -s;
      rig.knees[0].rotation.x = Math.max(0.08, -s * 0.65);
      rig.knees[1].rotation.x = Math.max(0.08, s * 0.65);
      rig.arms[0].rotation.x = -s * 0.72;
      if (swingT <= 0) rig.arms[1].rotation.x = s * 0.72;
      rig.forearms[0].rotation.x = -0.35;
      if (swingT <= 0) rig.forearms[1].rotation.x = -0.42;
      rig.torso.position.y = 0.96 + Math.abs(Math.cos(rig.phase)) * 0.055;
      rig.torso.rotation.x = Math.min(0.24, speed * 0.025);
      rig.torso.rotation.y = Math.sin(rig.phase) * 0.10;
    } else if (airborne) {
      rig.legs[0].rotation.x = -0.45; rig.legs[1].rotation.x = 0.30;
      rig.knees[0].rotation.x = 0.50; rig.knees[1].rotation.x = 0.25;
      rig.arms[0].rotation.x = -0.55; if (swingT <= 0) rig.arms[1].rotation.x = -0.50;
      rig.torso.rotation.x = 0.10;
    } else {
      // Heroic breathing idle pose
      const br = Math.sin(now * 2.4);
      rig.legs[0].rotation.x = -0.05; rig.legs[1].rotation.x = 0.08;
      rig.knees[0].rotation.x = 0.05; rig.knees[1].rotation.x = 0.05;
      rig.arms[0].rotation.x = -0.18 + br * 0.03; rig.arms[0].rotation.z = 0.16;
      if (swingT <= 0) {
        rig.arms[1].rotation.x = -0.28 - br * 0.03;
        rig.arms[1].rotation.z = -0.18;
        rig.forearms[1].rotation.x = -0.42;
      }
      rig.torso.position.y = 0.96 + br * 0.014;
      rig.torso.rotation.x = 0.02;
      rig.torso.rotation.y = Math.sin(now * 0.9) * 0.04;
    }

    // Satisfying overhead/diagonal sword slash arc!
    if (swingT > 0) {
      const k = 1.0 - swingT;
      const slash = Math.sin(k * Math.PI);
      rig.arms[1].rotation.x = -2.0 + slash * 2.55;
      rig.arms[1].rotation.z = -0.45 + slash * 0.85;
      rig.forearms[1].rotation.x = -0.3 + slash * 0.2;
      if (rig.kind === 'skeleton') {
        rig.arms[0].rotation.x = -1.7 + slash * 2.25;
        rig.arms[0].rotation.z = 0.45 - slash * 0.85;
      }
      rig.torso.rotation.y = -0.35 + slash * 0.72;
    }

    // Real-Time Spring-Damper Cloth Simulation for Capes, Scarves & Ninja Ribbons!
    if (rig.capePivots && rig.capePivots.length) {
      const cDt = Math.min(0.05, Math.max(0.004, dt || 0.016));
      if (!rig.clothState) {
        rig.clothState = rig.capePivots.map(() => ({ ax: 0.14, vx: 0, az: 0, vz: 0 }));
      }
      const gust = Math.sin(now * 1.9) * 0.14 + Math.sin(now * 4.3 + 1.2) * 0.06;
      const moveDrag = Math.min(1.05, speed * 0.10) + (airborne ? 0.36 : 0);
      const swingWhip = swingT > 0 ? Math.sin((1 - swingT) * Math.PI) * 0.38 : 0;
      const kSpring = 36.0;
      const kDamp = 6.2;

      for (let i = 0; i < rig.capePivots.length; i++) {
        const st = rig.clothState[i];
        const waveX = Math.sin(now * (4.2 + speed * 0.35) - i * 1.05) * (0.08 + speed * 0.018);
        const waveZ = Math.cos(now * 3.1 - i * 0.85) * (0.06 + speed * 0.010) + swingWhip * (i + 1) * 0.35;
        const targetX = (i === 0 ? 0.18 + moveDrag * 0.95 : moveDrag * 0.32) + gust * (i + 1) * 0.35 + waveX;
        const targetZ = waveZ;
        // Spring-damper semi-implicit Euler integration (zero GC alloc!)
        st.vx += ((targetX - st.ax) * kSpring - st.vx * kDamp) * cDt;
        st.vz += ((targetZ - st.az) * kSpring - st.vz * kDamp) * cDt;
        st.ax += st.vx * cDt;
        st.az += st.vz * cDt;
        rig.capePivots[i].rotation.x = Math.max(-0.25, Math.min(1.45, st.ax));
        rig.capePivots[i].rotation.z = Math.max(-0.65, Math.min(0.65, st.az));
      }
    }
  }

  // --- 4. WINGED DEMON GARGOYLE ON CRACKED STONE SKULL PEDESTAL ---
  function createGargoyleShrine(scene, x, z, y = 0, scale = 1.0, yaw = 0) {
    const m = M();
    const root = new T.Group();
    root.position.set(x, y, z);
    root.rotation.y = yaw;
    root.scale.setScalar(scale);

    // Cracked Stone Pedestal with glowing red energy veins
    addM(root, new T.BoxGeometry(2.3, 0.38, 2.3), m.pedCrack, 0, 0.19, 0);
    addM(root, new T.BoxGeometry(1.75, 1.48, 1.75), m.pedCrack, 0, 1.12, 0);
    addM(root, new T.BoxGeometry(2.15, 0.30, 2.15), m.pedCrack, 0, 2.00, 0);
    // Carved Skull Motifs on front & back faces of pedestal
    for (const sz of [-1, 1]) {
      const sk = new T.Group();
      sk.position.set(0, 1.16, sz * 0.90);
      if (sz < 0) sk.rotation.y = Math.PI;
      addM(sk, new T.SphereGeometry(0.30, 9, 8), m.gargStone, 0, 0.08, 0).scale.set(0.95, 1.05, 0.55);
      addM(sk, new T.BoxGeometry(0.28, 0.18, 0.16), m.gargStone, 0, -0.14, 0.04);
      for (const sx of [-1, 1]) {
        addM(sk, new T.SphereGeometry(0.068, 6, 6), m.darkTrim, sx * 0.10, 0.08, 0.14, 0, 0, 0, false);
        addM(sk, new T.SphereGeometry(0.032, 6, 6), m.redTail, sx * 0.10, 0.08, 0.17, 0, 0, 0, false);
      }
      root.add(sk);
    }

    // Crouched Winged Demon Gargoyle perched atop the pedestal
    const garg = new T.Group();
    garg.position.y = 2.15;
    root.add(garg);
    // Muscular crouched torso hunched forward
    addM(garg, new T.CylinderGeometry(0.46, 0.32, 1.08, 8), m.gargStone, 0, 0.86, 0.08, 0.52).scale.set(1.22, 1, 0.86);
    // Glowing blue rune core on chest
    addM(garg, new T.OctahedronGeometry(0.11, 0), m.blueGlow, 0, 0.96, 0.44, 0, 0, 0, false);

    // Demonic Head + Sharp Curved Horns + Glowing Blue Eyes
    const gHead = new T.Group();
    gHead.position.set(0, 1.38, 0.48);
    garg.add(gHead);
    addM(gHead, new T.SphereGeometry(0.28, 10, 8), m.gargStone, 0, 0, 0).scale.set(0.95, 0.98, 1.15);
    addM(gHead, new T.BoxGeometry(0.24, 0.16, 0.24), m.gargStone, 0, -0.10, 0.22); // snout
    for (const sx of [-1, 1]) {
      // Swept sharp demon horns
      addM(gHead, new T.ConeGeometry(0.075, 0.62, 6), m.gargStone, sx * 0.24, 0.30, -0.16, -0.78, 0, -sx * 0.42);
      addM(gHead, new T.ConeGeometry(0.042, 0.28, 5), m.gargStone, sx * 0.32, 0.10, -0.02, -0.25, 0, -sx * 0.95);
      // Glowing electric blue eyes
      addM(gHead, new T.BoxGeometry(0.075, 0.038, 0.04), m.blueGlow, sx * 0.11, 0.06, 0.26, 0, 0, -sx * 0.18, false);
    }

    // Crouched haunches & clawed hands gripping the pedestal ledge
    for (const sx of [-1, 1]) {
      // Muscular arms planted down
      addM(garg, new T.CylinderGeometry(0.16, 0.11, 0.95, 7), m.gargStone, sx * 0.56, 0.52, 0.42, -0.45, 0, sx * 0.14);
      addM(garg, new T.BoxGeometry(0.26, 0.12, 0.32), m.gargStone, sx * 0.52, 0.06, 0.72);
      // Haunch legs folded tight
      addM(garg, new T.CylinderGeometry(0.22, 0.14, 0.72, 7), m.gargStone, sx * 0.44, 0.38, -0.16, -0.72, 0, -sx * 0.18);
      addM(garg, new T.BoxGeometry(0.24, 0.12, 0.36), m.gargStone, sx * 0.38, 0.06, 0.18);
    }

    // Dramatic Bat-Like Ribbed Demon Wings
    const wingShape = new T.Shape();
    wingShape.moveTo(0, 0);
    wingShape.lineTo(1.65, 1.48);
    wingShape.lineTo(1.92, 0.42);
    wingShape.quadraticCurveTo(1.42, 0.52, 1.32, -0.22);
    wingShape.quadraticCurveTo(0.86, 0.10, 0.68, -0.35);
    wingShape.quadraticCurveTo(0.32, 0.02, 0, -0.18);
    wingShape.closePath();
    const wingGeo = new T.ShapeGeometry(wingShape);
    const wings = [];
    for (const sx of [-1, 1]) {
      const wp = new T.Group();
      wp.position.set(sx * 0.30, 1.24, -0.16);
      const wm = addM(wp, wingGeo, m.gargWing, 0, 0, 0, 0, sx > 0 ? -0.35 : Math.PI + 0.35, 0);
      if (sx < 0) wm.scale.y = 1;
      // Wing bone strut ribs
      addM(wp, new T.CylinderGeometry(0.055, 0.032, 2.15, 6), m.gargStone, sx * 0.78, 0.70, -0.24, 0, 0, -sx * 0.84);
      addM(wp, new T.ConeGeometry(0.045, 0.24, 5), m.blueGlow, sx * 1.56, 1.42, -0.48, 0, 0, -sx * 0.55, false);
      garg.add(wp);
      wings.push(wp);
    }

    // Curled spiked tail behind pedestal
    addM(garg, new T.TorusGeometry(0.45, 0.06, 6, 12, Math.PI * 1.3), m.gargStone, 0, 0.32, -0.58, 0, Math.PI / 2, -0.5);

    scene.add(root);
    return { root, garg, wings, blueGlow: m.blueGlow, pedCrack: m.pedCrack };
  }

  // --- 5. RUSTY 6x6 SPIKED WAR TANKER TRUCK ---
  function buildTankerTruck(body, part, spec, sm) {
    const m = M();
    // Heavy steel ladder frame chassis
    part(new T.BoxGeometry(1.48, 0.34, 7.75), m.rustIron, 0, 0.88, 0.0);
    // Armored hood & engine bay
    part(new T.BoxGeometry(2.12, 1.02, 1.98), m.rustTank, 0, 1.54, 2.68);
    // Flared rugged fenders
    for (const sx of [-1, 1]) {
      part(new T.BoxGeometry(0.44, 0.16, 1.42), m.rustIron, sx * 1.18, 1.38, 2.48);
      part(new T.BoxGeometry(0.40, 0.16, 2.86), m.rustIron, sx * 1.24, 1.22, -1.96);
    }
    // Armored cab + visor + split windshield
    part(new T.BoxGeometry(2.38, 1.56, 1.78), m.rustTank, 0, 2.18, 1.15);
    part(new T.BoxGeometry(2.44, 0.14, 0.38), m.rustIron, 0, 2.94, 1.96).rotation.x = 0.25;
    part(new T.BoxGeometry(1.94, 0.56, 0.08), sm.glass, 0, 2.44, 2.02);
    part(new T.BoxGeometry(0.10, 0.62, 0.10), m.rustIron, 0, 2.44, 2.04); // windshield center bar
    // Side windows
    for (const sx of [-1, 1]) {
      part(new T.BoxGeometry(0.08, 0.54, 1.08), sm.glass, sx * 1.19, 2.42, 1.20);
      // Heavy exterior mirrors
      part(new T.BoxGeometry(0.16, 0.38, 0.12), m.rustIron, sx * 1.38, 2.38, 1.75);
    }
    // Upright armored exhaust stack behind cab
    part(new T.CylinderGeometry(0.085, 0.095, 2.35, 8), m.rustIron, 1.18, 2.55, 0.22);
    part(new T.CylinderGeometry(0.09, 0.09, 0.35, 8), m.darkTrim, 1.18, 3.74, 0.12).rotation.x = -0.6;

    // Massive Spiked Front Ram / Plow!
    part(new T.BoxGeometry(2.68, 0.68, 0.32), m.rustIron, 0, 0.92, 3.88).rotation.x = 0.32;
    part(new T.BoxGeometry(2.58, 0.18, 0.62), m.rustIron, 0, 0.60, 4.02);
    for (let i = -3; i <= 3; i++) {
      part(new T.ConeGeometry(0.095, 0.54, 4), m.steel, i * 0.36, 0.72, 4.24).rotation.x = Math.PI / 2 - 0.18;
    }

    // Headlights & grill slats
    part(new T.BoxGeometry(1.52, 0.62, 0.08), m.darkTrim, 0, 1.48, 3.68);
    for (const sx of [-1, 1]) {
      part(new T.BoxGeometry(0.32, 0.18, 0.10), m.amberGlow, sx * 0.88, 1.42, 3.68);
      part(new T.BoxGeometry(0.28, 0.18, 0.10), m.redTail, sx * 0.96, 1.16, -4.02);
    }

    // HUGE Cylindrical Riveted Tanker Drum + Reinforcement Rings
    const drum = part(new T.CylinderGeometry(1.18, 1.18, 4.18, 18), m.rustTank, 0, 2.28, -1.96);
    drum.rotation.x = Math.PI / 2;
    for (const rz of [-3.92, -2.92, -1.96, -1.00, -0.02]) {
      const ring = part(new T.TorusGeometry(1.20, 0.075, 6, 18), m.rustIron, 0, 2.28, rz);
      ring.rotation.z = 0;
    }
    // Side access climb ladder
    for (const sx of [-1, 1]) {
      part(new T.BoxGeometry(0.055, 1.78, 0.055), m.rustIron, sx * 1.24, 2.15, -1.78);
      part(new T.BoxGeometry(0.055, 1.78, 0.055), m.rustIron, sx * 1.24, 2.15, -2.28);
      for (let ry = 1.42; ry <= 2.86; ry += 0.36) {
        part(new T.BoxGeometry(0.045, 0.045, 0.52), m.rustIron, sx * 1.24, ry, -2.03);
      }
    }
    // Twin circular top hatches + upper safety catwalk railing!
    for (const hz of [-2.85, -1.05]) {
      part(new T.CylinderGeometry(0.38, 0.42, 0.18, 12), m.rustIron, 0, 3.48, hz);
      part(new T.CylinderGeometry(0.32, 0.32, 0.06, 10), m.darkTrim, 0, 3.59, hz);
    }
    // Top catwalk rails
    part(new T.BoxGeometry(1.88, 0.08, 3.92), m.rustIron, 0, 3.42, -1.96);
    for (const sx of [-0.90, 0.90]) {
      part(new T.BoxGeometry(0.06, 0.06, 3.92), m.rustIron, sx, 3.92, -1.96);
      part(new T.BoxGeometry(0.06, 0.06, 3.92), m.rustIron, sx, 3.68, -1.96);
      for (const pz of [-3.82, -2.60, -1.32, -0.10]) {
        part(new T.BoxGeometry(0.06, 0.54, 0.06), m.rustIron, sx, 3.68, pz);
      }
    }

    return {
      wheelR: 0.60,
      wheels: [
        [-1.26, 2.48, true], [1.26, 2.48, true],
        [-1.26, -1.32, false], [1.26, -1.32, false],
        [-1.26, -2.68, false], [1.26, -2.68, false]
      ],
      tireMat: m.monTread,
      rimMat: m.rustIron
    };
  }

  // --- 6. LIFTED RUSTY MONSTER MUSCLE CAR ---
  function buildMonsterMuscle(body, part, sm) {
    const m = M();
    // Heavy Lifted Steel Subframe Chassis + Axles + Coilover Shock Struts
    part(new T.BoxGeometry(1.38, 0.24, 3.85), m.rustIron, 0, 1.02, 0);
    for (const az of [-1.42, 1.48]) {
      const axle = part(new T.CylinderGeometry(0.095, 0.095, 2.52, 8), m.darkTrim, 0, 0.72, az);
      axle.rotation.z = Math.PI / 2;
      part(new T.SphereGeometry(0.18, 8, 8), m.rustIron, 0, 0.72, az); // diff pumpkin
      for (const sx of [-1, 1]) {
        // Angled suspension shocks connecting lifted body to axle
        part(new T.CylinderGeometry(0.055, 0.055, 0.66, 6), m.chrome, sx * 0.78, 0.96, az).rotation.z = sx * 0.22;
      }
    }

    // Classic Wide Fastback Muscle Car Shell (raised high on chassis!)
    part(new T.BoxGeometry(1.94, 0.66, 4.35), m.monBody, 0, 1.44, 0);
    part(new T.BoxGeometry(1.76, 0.14, 1.62), m.monBody, 0, 1.79, 1.32); // sculpted hood
    // Fastback greenhouse cabin
    part(new T.BoxGeometry(1.68, 0.56, 1.88), m.monBody, 0, 2.02, -0.34);
    part(new T.BoxGeometry(1.62, 0.12, 1.38), m.monBody, 0, 2.34, -0.36);
    // Side window cutouts + rear sloped fastback louvers
    for (const sx of [-1, 1]) {
      part(new T.BoxGeometry(0.08, 0.42, 1.12), sm.glass, sx * 0.84, 2.02, -0.32);
    }
    part(new T.BoxGeometry(1.54, 0.48, 0.06), m.monBody, 0, 2.02, -1.52).rotation.x = 0.78;
    // Welded steel CAGED WINDSHIELD MESH (signature detail from screenshot!)
    const cageW = part(new T.PlaneGeometry(1.52, 0.62), m.cage, 0, 2.04, 0.68);
    cageW.rotation.x = -0.52;
    part(new T.BoxGeometry(1.56, 0.06, 0.06), m.rustIron, 0, 2.28, 0.52);
    part(new T.BoxGeometry(1.56, 0.06, 0.06), m.rustIron, 0, 1.80, 0.82);

    // Roof Wing Spoiler
    part(new T.BoxGeometry(1.66, 0.08, 0.36), m.rustIron, 0, 2.48, -0.98).rotation.x = 0.16;
    for (const sx of [-0.62, 0.62]) {
      part(new T.BoxGeometry(0.08, 0.22, 0.16), m.rustIron, sx, 2.38, -0.96);
    }

    // MASSIVE Chrome Supercharged V8 Blower bursting out of the hood!
    part(new T.BoxGeometry(0.76, 0.46, 0.92), m.darkIron, 0, 1.98, 1.24);
    part(new T.BoxGeometry(0.56, 0.32, 0.72), m.chrome, 0, 2.28, 1.24);
    part(new T.BoxGeometry(0.48, 0.18, 0.52), m.chrome, 0, 2.50, 1.32); // supercharger scoop
    for (const bx of [-0.14, 0, 0.14]) {
      part(new T.CylinderGeometry(0.062, 0.062, 0.08, 8), m.redTail, bx, 2.50, 1.59).rotation.x = Math.PI / 2;
    }
    // Swept angled twin upright exhaust stacks flanking blower!
    for (const sx of [-1, 1]) {
      const pipe = part(new T.CylinderGeometry(0.085, 0.095, 1.05, 8), m.rustIron, sx * 0.58, 2.32, 1.34);
      pipe.rotation.z = -sx * 0.36;
      pipe.rotation.x = -0.18;
    }

    // Heavy Tubular Front Bullbar & Headlights / Taillights
    part(new T.BoxGeometry(2.04, 0.16, 0.18), m.rustIron, 0, 1.28, 2.26);
    part(new T.BoxGeometry(1.78, 0.10, 0.12), m.rustIron, 0, 1.66, 2.26);
    for (const sx of [-0.74, -0.32, 0.32, 0.74]) {
      part(new T.BoxGeometry(0.09, 0.44, 0.10), m.rustIron, sx, 1.48, 2.26);
    }
    for (const sx of [-1, 1]) {
      part(new T.BoxGeometry(0.32, 0.18, 0.08), m.amberGlow, sx * 0.68, 1.46, 2.18);
      part(new T.BoxGeometry(0.42, 0.16, 0.08), m.redTail, sx * 0.64, 1.48, -2.18);
    }

    return {
      wheelR: 0.76,
      wheels: [
        [-1.36, 1.48, true], [1.36, 1.48, true],
        [-1.36, -1.42, false], [1.36, -1.42, false]
      ],
      tireMat: m.monTread,
      rimMat: m.rustIron,
      tireWidth: 0.64
    };
  }

  // ============================================================
  // v10.1 ADDITIONS: Interstellar Battleship, Crimson Dragon,
  //   Claret Assassin Leather Armor & Flaming Skull Biker (Ghost Rider)
  // ============================================================

  function shipHullTex() {
    return getTex('shipHull', () => makeCanvasTex(256, (ctx, S) => {
      ctx.fillStyle = '#2b3038';
      ctx.fillRect(0, 0, S, S);
      // Heavy interlocking armor plating panels
      for (let y = 0; y < S; y += 32) {
        for (let x = 0; x < S; x += 64) {
          const v = 36 + Math.floor(hash(x * 0.13 + y * 0.71) * 28);
          ctx.fillStyle = `rgb(${v},${v + 4},${v + 10})`;
          ctx.fillRect(x + 2, y + 2, 60, 28);
        }
      }
      ctx.strokeStyle = 'rgba(10,12,16,0.85)';
      ctx.lineWidth = 2;
      for (let y = 0; y < S; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(S, y); ctx.stroke(); }
      for (let x = 0; x < S; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, S); ctx.stroke(); }
      // Tiny lit porthole specks
      ctx.fillStyle = '#ff9c3b';
      for (let i = 0; i < 18; i++) {
        ctx.fillRect(Math.floor(hash(i * 4.7) * 32) * 8 + 2, Math.floor(hash(i * 9.3) * 16) * 16 + 12, 4, 2);
      }
    }, 2, 1));
  }

  function dragonScaleTex() {
    return getTex('dragonScale', () => makeCanvasTex(256, (ctx, S) => {
      ctx.fillStyle = '#141518';
      ctx.fillRect(0, 0, S, S);
      const step = 16;
      for (let y = 0; y < S + step; y += step) {
        const off = ((y / step) % 2) * (step / 2);
        for (let x = -step; x < S + step; x += step) {
          const lum = 22 + Math.floor(hash(x * 0.4 + y * 0.9) * 26);
          ctx.fillStyle = `rgb(${lum + 4},${lum},${lum})`;
          ctx.beginPath();
          ctx.arc(x + off, y, step * 0.52, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#070709';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      }
    }, 2, 2));
  }

  function dragonWingTex() {
    return getTex('dragonWing', () => makeCanvasTex(256, (ctx, S) => {
      ctx.clearRect(0, 0, S, S);
      const g = ctx.createLinearGradient(0, 0, S, S);
      g.addColorStop(0, '#5a1111');
      g.addColorStop(0.55, '#8f1d1d');
      g.addColorStop(1, '#3b0909');
      ctx.fillStyle = g;
      // Tattered scalloped membrane
      ctx.beginPath();
      ctx.moveTo(0, S * 0.1);
      ctx.lineTo(S * 0.98, S * 0.05);
      ctx.lineTo(S * 0.92, S * 0.55);
      ctx.quadraticCurveTo(S * 0.72, S * 0.44, S * 0.68, S * 0.88);
      ctx.quadraticCurveTo(S * 0.48, S * 0.58, S * 0.42, S * 0.94);
      ctx.quadraticCurveTo(S * 0.24, S * 0.60, S * 0.18, S * 0.86);
      ctx.lineTo(0, S * 0.52);
      ctx.closePath();
      ctx.fill();
      // Dark wing veins & fiery inner glow streaks
      ctx.strokeStyle = 'rgba(28,4,4,0.72)';
      ctx.lineWidth = 3;
      for (let i = 1; i <= 4; i++) {
        ctx.beginPath(); ctx.moveTo(0, S * 0.12); ctx.lineTo(S * (0.22 * i), S * 0.88); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(220,64,36,0.34)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 24; i++) {
        const y = hash(i * 3.1) * S * 0.6 + S * 0.1;
        ctx.beginPath(); ctx.moveTo(hash(i * 7.7) * S * 0.5, y); ctx.lineTo(hash(i * 7.7) * S * 0.5 + 32, y + 18); ctx.stroke();
      }
    }));
  }

  function claretLeatherTex() {
    return getTex('claretLeather', () => makeCanvasTex(128, (ctx, S) => {
      ctx.fillStyle = '#5a121b';
      ctx.fillRect(0, 0, S, S);
      for (let i = 0; i < 70; i++) {
        ctx.fillStyle = i % 2 ? 'rgba(132,26,38,0.38)' : 'rgba(32,6,10,0.44)';
        ctx.beginPath(); ctx.ellipse(hash(i * 3.3) * S, hash(i * 7.1) * S, 10 + hash(i) * 26, 6 + hash(i * 2) * 16, hash(i * 5) * 3.14, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(28,6,8,0.78)';
      ctx.lineWidth = 2;
      ctx.strokeRect(6, 6, S - 12, S - 12);
      ctx.fillStyle = '#d4a644';
      for (let i = 14; i < S - 8; i += 20) {
        ctx.beginPath(); ctx.arc(i, 12, 2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(i, S - 12, 2, 0, Math.PI * 2); ctx.fill();
      }
    }));
  }

  function denimTex() {
    return getTex('denimJeans', () => makeCanvasTex(128, (ctx, S) => {
      ctx.fillStyle = '#2c3d52';
      ctx.fillRect(0, 0, S, S);
      for (let y = 0; y < S; y += 2) {
        ctx.fillStyle = (y % 4 === 0) ? 'rgba(72,96,128,0.22)' : 'rgba(16,24,36,0.25)';
        ctx.fillRect(0, y, S, 1);
      }
      // Subtle worn thigh wash
      const g = ctx.createRadialGradient(S * 0.5, S * 0.5, 8, S * 0.5, S * 0.5, S * 0.65);
      g.addColorStop(0, 'rgba(110,136,166,0.24)');
      g.addColorStop(1, 'rgba(16,22,30,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, S, S);
    }));
  }

  function flameTex() {
    return getTex('skullFlame', () => makeCanvasTex(128, (ctx, S) => {
      ctx.clearRect(0, 0, S, S);
      const g = ctx.createRadialGradient(S * 0.5, S * 0.68, 6, S * 0.5, S * 0.45, S * 0.48);
      g.addColorStop(0, '#fff7b0');
      g.addColorStop(0.38, '#ffae1a');
      g.addColorStop(0.75, '#f03e12');
      g.addColorStop(1, 'rgba(180,20,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(S * 0.22, S * 0.95);
      ctx.quadraticCurveTo(S * 0.08, S * 0.5, S * 0.5, S * 0.06);
      ctx.quadraticCurveTo(S * 0.92, S * 0.5, S * 0.78, S * 0.95);
      ctx.closePath();
      ctx.fill();
    }));
  }

  function M2() {
    const base = M();
    return Object.assign(base, {
      shipHull:   getMat('shipHull',   () => new T.MeshStandardMaterial({ map: shipHullTex(), roughness: 0.42, metalness: 0.82 })),
      shipTrim:   getMat('shipTrim',   () => new T.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.52, metalness: 0.74 })),
      shipYellow: getMat('shipYellow', () => new T.MeshStandardMaterial({ color: 0xeab308, roughness: 0.48, metalness: 0.35 })),
      hangarGlow: getMat('hangarGlow', () => new T.MeshStandardMaterial({ color: 0xffd08a, emissive: 0xff6a00, emissiveIntensity: 1.8, roughness: 0.2 })),
      ionGlow:    getMat('ionGlow',    () => new T.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x0ea5e9, emissiveIntensity: 2.0, roughness: 0.15 })),
      drgScale:   getMat('drgScale',   () => new T.MeshStandardMaterial({ map: dragonScaleTex(), roughness: 0.56, metalness: 0.32 })),
      drgWing:    getMat('drgWing',    () => new T.MeshStandardMaterial({ map: dragonWingTex(), alphaTest: 0.32, side: T.DoubleSide, roughness: 0.68, metalness: 0.08 })),
      drgEye:     getMat('drgEye',     () => new T.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xff6b00, emissiveIntensity: 1.9, roughness: 0.15 })),
      claretArm:  getMat('claretArm',  () => new T.MeshStandardMaterial({ map: claretLeatherTex(), roughness: 0.48, metalness: 0.38 })),
      bikerBlk:   getMat('bikerBlk',   () => new T.MeshStandardMaterial({ color: 0x17181b, roughness: 0.42, metalness: 0.28 })),
      denim:      getMat('denim',      () => new T.MeshStandardMaterial({ map: denimTex(), roughness: 0.88, metalness: 0.04 })),
      flameMat:   getMat('flameMat',   () => new T.MeshBasicMaterial({ map: flameTex(), transparent: true, opacity: 0.94, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }))
    });
  }

  // --- 7. LARGE ELONGATED INTERSTELLAR BATTLESHIP ---
  function buildInterstellarShip(scene, x, y, z, scale = 1.0) {
    const m = M2();
    const root = new T.Group();
    root.position.set(x, y, z);
    root.scale.setScalar(scale);

    // Elongated heavy armored main hull (+Z forward bow)
    addM(root, new T.BoxGeometry(14, 5.2, 48), m.shipHull, 0, 0, 0, 0, 0, 0, false);
    // Tapered reinforced prow / armored bow wedge
    addM(root, new T.BoxGeometry(10.5, 4.2, 16), m.shipHull, 0, -0.2, 30, 0, 0, 0, false);
    addM(root, new T.ConeGeometry(7.6, 14, 4), m.shipHull, 0, -0.3, 44, Math.PI / 2, Math.PI / 4, 0, false).scale.set(1.0, 1.0, 0.42);
    // Upper armored deck spine & heavy flank sponsons
    addM(root, new T.BoxGeometry(10, 2.2, 38), m.shipTrim, 0, 3.6, -2, 0, 0, 0, false);
    for (const sx of [-1, 1]) {
      addM(root, new T.BoxGeometry(5.2, 4.0, 34), m.shipHull, sx * 9.2, -0.6, -1, 0, 0, 0, false);
      // Yellow industrial accent stripes across dark metallic hull!
      addM(root, new T.BoxGeometry(0.45, 4.2, 2.4), m.shipYellow, sx * 11.8, -0.6, 11, 0, 0, 0, false);
      addM(root, new T.BoxGeometry(0.45, 4.2, 2.4), m.shipYellow, sx * 11.8, -0.6, -9, 0, 0, 0, false);
      addM(root, new T.BoxGeometry(0.45, 2.4, 3.2), m.shipYellow, sx * 7.1, 0.4, 24, 0, 0, 0, false);
      // Glowing ORANGE HANGAR BAYS recessed along both flanks!
      for (const hz of [4.5, -3.5]) {
        addM(root, new T.BoxGeometry(0.6, 2.1, 6.2), m.shipTrim, sx * 11.75, -0.8, hz, 0, 0, 0, false);
        addM(root, new T.BoxGeometry(0.4, 1.35, 5.2), m.hangarGlow, sx * 11.95, -0.8, hz, 0, 0, 0, false);
      }
      // Side armored bow stripe
      addM(root, new T.BoxGeometry(2.8, 0.5, 11), m.shipYellow, sx * 4.8, 2.6, 22, 0, 0, 0, false);
    }

    // Stepped Command Bridge Superstructure + Red Beacon Antenna Masts
    addM(root, new T.BoxGeometry(7.2, 4.8, 12.5), m.shipHull, 0, 7.0, -8.5, 0, 0, 0, false);
    addM(root, new T.BoxGeometry(9.6, 2.4, 6.2), m.shipHull, 0, 10.6, -8.0, 0, 0, 0, false);
    addM(root, new T.BoxGeometry(8.2, 0.75, 0.6), m.ionGlow, 0, 10.6, -4.8, 0, 0, 0, false);
    const beacons = [];
    for (const [bx, bz] of [[-3.6, -9.5], [3.6, -9.5], [0, -11.5], [0, -18.5]]) {
      addM(root, new T.CylinderGeometry(0.18, 0.28, 7.2, 6), m.shipTrim, bx, 14.5, bz, 0, 0, 0, false);
      const b = addM(root, new T.SphereGeometry(0.55, 6, 6), m.redTail, bx, 18.2, bz, 0, 0, 0, false);
      beacons.push(b);
    }

    // Multiple Mounted Dual-Barrel Artillery Turrets (animated slow tracking!)
    const turrets = [];
    for (const [tx, ty, tz] of [
      [-4.2, 4.9, 14], [4.2, 4.9, 14],
      [-5.2, 2.8, 24], [5.2, 2.8, 24],
      [-8.8, 1.8, -12], [8.8, 1.8, -12]
    ]) {
      const tp = new T.Group();
      tp.position.set(tx, ty, tz);
      addM(tp, new T.BoxGeometry(2.6, 1.2, 2.8), m.shipTrim, 0, 0.6, 0, 0, 0, 0, false);
      addM(tp, new T.CylinderGeometry(0.22, 0.26, 4.8, 6), m.steel, -0.58, 0.75, 2.4, Math.PI / 2, 0, 0, false);
      addM(tp, new T.CylinderGeometry(0.22, 0.26, 4.8, 6), m.steel,  0.58, 0.75, 2.4, Math.PI / 2, 0, 0, false);
      root.add(tp);
      turrets.push(tp);
    }

    // Massive Glowing Rear Ion Engine Thrusters
    for (const [ex, ey] of [[-4.8, 0.2], [0, 0.6], [4.8, 0.2], [-9.2, -0.6], [9.2, -0.6]]) {
      addM(root, new T.CylinderGeometry(2.0, 2.4, 3.8, 10), m.shipTrim, ex, ey, -25.2, Math.PI / 2, 0, 0, false);
      addM(root, new T.CylinderGeometry(1.65, 1.65, 0.8, 10), m.ionGlow, ex, ey, -27.2, Math.PI / 2, 0, 0, false);
      addM(root, new T.ConeGeometry(1.6, 10.5, 10), m.ionGlow, ex, ey, -32.2, -Math.PI / 2, 0, 0, false);
    }

    scene.add(root);
    return { root, turrets, beacons, hangGlow: m.hangarGlow, ionGlow: m.ionGlow, baseY: y };
  }

  // --- 8. POWERFUL CRIMSON DRAGON (Dark Black Scales + Tattered Red Wings + Horns & Claws) ---
  function buildCrimsonDragon(scene, x, y, z, scale = 1.0, flying = false) {
    const m = M2();
    const root = new T.Group();
    root.position.set(x, y, z);
    root.scale.setScalar(scale);

    // Muscular black scaled body (+Z forward)
    const body = addM(root, new T.CylinderGeometry(0.72, 0.86, 3.4, 10), m.drgScale, 0, 1.6, 0, Math.PI / 2);
    body.scale.set(1.05, 1.0, 0.92);
    // Broad chest keel
    addM(root, new T.SphereGeometry(0.95, 10, 8), m.drgScale, 0, 1.68, 1.45).scale.set(1.0, 0.95, 1.25);

    // Sinuous Neck & Fierce Horned Head
    const neck = new T.Group();
    neck.position.set(0, 1.85, 1.9);
    root.add(neck);
    addM(neck, new T.CylinderGeometry(0.42, 0.62, 2.2, 8), m.drgScale, 0, 0.82, 0.72, 0.68);
    const head = new T.Group();
    head.position.set(0, 1.72, 1.55);
    neck.add(head);
    addM(head, new T.BoxGeometry(0.86, 0.64, 1.38), m.drgScale, 0, 0, 0.35);
    addM(head, new T.BoxGeometry(0.62, 0.34, 1.05), m.drgScale, 0, -0.34, 0.45); // jaw
    // Prominent swept curved horns
    for (const sx of [-1, 1]) {
      addM(head, new T.ConeGeometry(0.14, 1.45, 6), m.darkTrim, sx * 0.38, 0.46, -0.45, -0.82, 0, -sx * 0.36);
      addM(head, new T.ConeGeometry(0.08, 0.65, 5), m.darkTrim, sx * 0.48, 0.14, -0.22, -0.35, 0, -sx * 0.75);
      // Glowing fiery amber dragon eyes
      addM(head, new T.SphereGeometry(0.10, 6, 6), m.drgEye, sx * 0.40, 0.12, 0.56, 0, 0, 0, false);
    }

    // Jagged Dorsal Spine Crest down neck & back
    for (let i = 0; i < 9; i++) {
      addM(root, new T.ConeGeometry(0.14, 0.52, 4), m.drgWing, 0, 2.48 - (i * 0.04), 1.4 - i * 0.48, -0.42);
    }

    // Long Whipping Scaled Tail with Barbed Spade Tip
    const tail = new T.Group();
    tail.position.set(0, 1.5, -1.65);
    root.add(tail);
    addM(tail, new T.ConeGeometry(0.55, 5.2, 8), m.drgScale, 0, -0.1, -2.55, -Math.PI / 2 - 0.06);
    addM(tail, new T.OctahedronGeometry(0.42, 0), m.darkTrim, 0, 0.05, -5.2).scale.set(1.25, 0.35, 1.65);

    // 4 Muscular Clawed Legs
    for (const [lx, lz] of [[-0.86, 1.15], [0.86, 1.15], [-0.90, -1.18], [0.90, -1.18]]) {
      const rx = flying ? -0.95 : 0.08;
      addM(root, new T.CylinderGeometry(0.28, 0.18, 1.55, 7), m.drgScale, lx, flying ? 0.9 : 0.78, lz, rx);
      addM(root, new T.BoxGeometry(0.42, 0.20, 0.58), m.drgScale, lx, flying ? 0.35 : 0.10, lz + (flying ? -0.35 : 0.22));
      for (let c = -1; c <= 1; c++) {
        addM(root, new T.ConeGeometry(0.055, 0.32, 4), m.bone, lx + c * 0.12, flying ? 0.28 : 0.08, lz + (flying ? -0.58 : 0.52), Math.PI / 2);
      }
    }

    // HUGE Tattered Crimson-Red Bat Wings (signature silhouette!)
    const wingGeo = new T.PlaneGeometry(5.6, 3.8);
    const wings = [];
    for (const sx of [-1, 1]) {
      const wp = new T.Group();
      wp.position.set(sx * 0.72, 2.28, 0.85);
      // Black wing arm + clawed thumb spike
      addM(wp, new T.CylinderGeometry(0.14, 0.09, 5.2, 6), m.drgScale, sx * 2.25, 1.38, -0.25, 0, 0, -sx * 1.04);
      addM(wp, new T.ConeGeometry(0.09, 0.52, 4), m.bone, sx * 1.9, 1.65, 0.05, 0.2, 0, -sx * 0.4);
      // Tattered crimson wing membrane
      const wm = addM(wp, wingGeo, m.drgWing, sx * 2.75, 0.62, -0.75, 0.18, sx > 0 ? 0.12 : Math.PI - 0.12, -sx * 0.28, false);
      wm.castShadow = true;
      root.add(wp);
      wings.push(wp);
    }

    scene.add(root);
    return { root, wings, head, tail, flying, baseY: y };
  }

  // --- 9. CLARET ASSASSIN LEATHER ARMOR (Playable Outfit!) ---
  function buildClaretAssassinRig() {
    const m = M2();
    const g = new T.Group();
    const torso = new T.Group();
    torso.position.y = 0.96;
    g.add(torso);

    // Sculpted embossed claret crimson leather cuirass
    addM(torso, new T.CylinderGeometry(0.24, 0.16, 0.56, 10), m.claretArm, 0, 0.24, 0).scale.set(1.22, 1, 0.78);
    addM(torso, new T.BoxGeometry(0.46, 0.28, 0.26), m.claretArm, 0, 0.36, 0.03);
    // Signature twin brass chest clasps & ornate GOLD 4-point star emblem!
    for (const sx of [-1, 1]) {
      addM(torso, new T.CylinderGeometry(0.055, 0.055, 0.04, 10), m.gold, sx * 0.16, 0.44, 0.155, Math.PI / 2);
      // Crossed dark leather straps
      addM(torso, new T.BoxGeometry(0.045, 0.56, 0.03), m.leather, sx * 0.06, 0.25, 0.152, 0, 0, sx * 0.58);
    }
    addM(torso, new T.OctahedronGeometry(0.068, 0), m.gold, 0, 0.36, 0.175).scale.set(0.95, 1.35, 0.35);
    addM(torso, new T.OctahedronGeometry(0.068, 0), m.gold, 0, 0.36, 0.175).scale.set(1.35, 0.95, 0.35);

    // Heavy belt + layered armored claret hip tasset skirts
    addM(torso, new T.BoxGeometry(0.42, 0.10, 0.28), m.leather, 0, -0.01, 0);
    addM(torso, new T.BoxGeometry(0.11, 0.10, 0.05), m.gold, 0, -0.01, 0.15);
    addM(torso, new T.BoxGeometry(0.22, 0.42, 0.045), m.claretArm, 0, -0.22, 0.14);
    for (const sx of [-1, 1]) {
      addM(torso, new T.BoxGeometry(0.14, 0.42, 0.20), m.claretArm, sx * 0.20, -0.22, 0.02, 0, 0, -sx * 0.12);
    }

    // Layered segmented claret shoulder pauldrons
    for (const sx of [-1, 1]) {
      const pGrp = new T.Group();
      pGrp.position.set(sx * 0.33, 0.46, 0);
      pGrp.rotation.z = -sx * 0.28;
      addM(pGrp, new T.SphereGeometry(0.155, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), m.claretArm, 0, 0, 0);
      addM(pGrp, new T.SphereGeometry(0.125, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.56), m.claretArm, sx * 0.05, -0.075, 0);
      addM(pGrp, new T.TorusGeometry(0.14, 0.016, 5, 12), m.gold, 0, -0.01, 0, Math.PI / 2);
      torso.add(pGrp);
    }

    // Hooded Claret Assassin Head + Crimson Mask
    const head = new T.Group();
    head.position.set(0, 0.56, 0.01);
    torso.add(head);
    addM(head, new T.SphereGeometry(0.155, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.65), m.claretArm, 0, 0.20, -0.02);
    addM(head, new T.ConeGeometry(0.13, 0.22, 6), m.claretArm, 0, 0.26, -0.11, -0.82);
    addM(head, new T.SphereGeometry(0.116, 10, 8), m.skinHero, 0, 0.17, 0.02).scale.set(0.92, 1.05, 0.96);
    addM(head, new T.CylinderGeometry(0.098, 0.09, 0.10, 8), m.bikerBlk, 0, 0.11, 0.032);
    for (const sx of [-1, 1]) {
      addM(head, new T.BoxGeometry(0.032, 0.015, 0.02), m.goldGem, sx * 0.042, 0.20, 0.124, 0, 0, -sx * 0.14, false);
    }

    const capePivots = createCapeStrips(torso, m.claretArm, 0.56, 1.12, 0.48, -0.18);

    const arms = [], forearms = [];
    for (const sx of [-1, 1]) {
      const aP = new T.Group();
      aP.position.set(sx * 0.34, 0.41, 0);
      torso.add(aP);
      addM(aP, new T.CylinderGeometry(0.078, 0.066, 0.28, 8), m.leather, 0, -0.14, 0);
      const fP = new T.Group();
      fP.position.set(0, -0.28, 0);
      aP.add(fP);
      addM(fP, new T.CylinderGeometry(0.070, 0.056, 0.28, 8), m.claretArm, 0, -0.14, 0);
      addM(fP, new T.TorusGeometry(0.060, 0.011, 5, 10), m.gold, 0, -0.25, 0, Math.PI / 2);
      addM(fP, new T.BoxGeometry(0.088, 0.088, 0.088), m.bikerBlk, 0, -0.30, 0);
      arms.push(aP); forearms.push(fP);
    }

    const legs = [], knees = [];
    for (const sx of [-1, 1]) {
      const lP = new T.Group();
      lP.position.set(sx * 0.14, 0.94, 0);
      g.add(lP);
      addM(lP, new T.CylinderGeometry(0.10, 0.08, 0.45, 8), m.leather, 0, -0.22, 0);
      const kP = new T.Group();
      kP.position.set(0, -0.44, 0);
      lP.add(kP);
      addM(kP, new T.CylinderGeometry(0.082, 0.066, 0.42, 8), m.claretArm, 0, -0.21, 0);
      addM(kP, new T.BoxGeometry(0.12, 0.10, 0.26), m.bikerBlk, 0, -0.44, 0.06);
      legs.push(lP); knees.push(kP);
    }

    const sword = buildOrnateLongsword(0.92);
    sword.position.set(0, -0.30, 0.06);
    sword.rotation.x = Math.PI * 0.42;
    forearms[1].add(sword);

    return { g, torso, head, arms, forearms, legs, knees, capePivots, weaponSlot: forearms[1], sigWeapon: sword, phase: 0, kind: 'claret' };
  }

  // --- 10. FLAMING SKULL BIKER / GHOST RIDER (Playable Outfit + Spawn Showcase!) ---
  function buildGhostRiderRig() {
    const m = M2();
    const g = new T.Group();
    const torso = new T.Group();
    torso.position.y = 0.96;
    g.add(torso);

    // Black leather biker jacket with asymmetrical diagonal zipper & lapels
    addM(torso, new T.CylinderGeometry(0.24, 0.18, 0.56, 10), m.bikerBlk, 0, 0.24, 0).scale.set(1.22, 1, 0.78);
    addM(torso, new T.BoxGeometry(0.46, 0.34, 0.26), m.bikerBlk, 0, 0.32, 0.03);
    // Silver diagonal biker zipper + crossed heavy silver chain across chest!
    addM(torso, new T.BoxGeometry(0.025, 0.44, 0.03), m.silver, -0.06, 0.26, 0.162, 0, 0, -0.32);
    addM(torso, new T.BoxGeometry(0.055, 0.62, 0.045), m.silver, 0.02, 0.28, 0.168, 0, 0, 0.64);
    // Silver studded leather belt
    addM(torso, new T.BoxGeometry(0.43, 0.095, 0.28), m.bikerBlk, 0, -0.02, 0);
    for (let sx = -0.17; sx <= 0.17; sx += 0.085) {
      addM(torso, new T.SphereGeometry(0.018, 5, 5), m.silver, sx, -0.02, 0.145);
    }

    // Silver spikes along both jacket shoulders!
    for (const sx of [-1, 1]) {
      for (let k = -1; k <= 1; k++) {
        addM(torso, new T.ConeGeometry(0.028, 0.11, 4), m.silver, sx * (0.28 + Math.abs(k) * 0.03), 0.51, k * 0.07, 0, 0, -sx * 0.45);
      }
    }

    // FLAMING BONE SKULL HEAD + Layered Animated Fire Tongues!
    const head = new T.Group();
    head.position.set(0, 0.56, 0.01);
    torso.add(head);
    addM(head, new T.SphereGeometry(0.125, 11, 10), m.bone, 0, 0.18, 0.02).scale.set(0.92, 1.08, 0.98);
    addM(head, new T.BoxGeometry(0.115, 0.085, 0.125), m.bone, 0, 0.08, 0.055);
    // Hollow dark sockets + fiery glowing orange eyes
    for (const sx of [-1, 1]) {
      addM(head, new T.SphereGeometry(0.032, 6, 6), m.darkTrim, sx * 0.044, 0.185, 0.112, 0, 0, 0, false);
      addM(head, new T.SphereGeometry(0.018, 6, 6), m.drgEye, sx * 0.044, 0.185, 0.132, 0, 0, 0, false);
    }
    // Layered crossed flickering flame billboards licking upward!
    const flames = [];
    for (let i = 0; i < 4; i++) {
      const fp = addM(head, new T.PlaneGeometry(0.36 + (i % 2) * 0.08, 0.52), m.flameMat, 0, 0.34, -0.02, 0, (i / 4) * Math.PI, 0, false);
      flames.push(fp);
    }

    // Black leather biker sleeves with silver-spiked gauntlets!
    const arms = [], forearms = [];
    for (const sx of [-1, 1]) {
      const aP = new T.Group();
      aP.position.set(sx * 0.34, 0.41, 0);
      torso.add(aP);
      addM(aP, new T.CylinderGeometry(0.082, 0.068, 0.28, 8), m.bikerBlk, 0, -0.14, 0);
      const fP = new T.Group();
      fP.position.set(0, -0.28, 0);
      aP.add(fP);
      addM(fP, new T.CylinderGeometry(0.072, 0.058, 0.28, 8), m.bikerBlk, 0, -0.14, 0);
      for (let sy = -0.08; sy >= -0.22; sy -= 0.07) {
        addM(fP, new T.ConeGeometry(0.018, 0.07, 4), m.silver, sx * 0.075, sy, 0, 0, 0, -sx * Math.PI / 2);
      }
      addM(fP, new T.BoxGeometry(0.09, 0.09, 0.09), m.bikerBlk, 0, -0.30, 0);
      arms.push(aP); forearms.push(fP);
    }

    // Washed Indigo Denim Jeans + Heavy Black Leather Boots
    const legs = [], knees = [];
    for (const sx of [-1, 1]) {
      const lP = new T.Group();
      lP.position.set(sx * 0.14, 0.94, 0);
      g.add(lP);
      addM(lP, new T.CylinderGeometry(0.104, 0.084, 0.46, 8), m.denim, 0, -0.22, 0);
      const kP = new T.Group();
      kP.position.set(0, -0.44, 0);
      lP.add(kP);
      addM(kP, new T.CylinderGeometry(0.086, 0.074, 0.28, 8), m.denim, 0, -0.14, 0);
      addM(kP, new T.CylinderGeometry(0.082, 0.072, 0.18, 8), m.bikerBlk, 0, -0.35, 0);
      addM(kP, new T.BoxGeometry(0.125, 0.11, 0.27), m.bikerBlk, 0, -0.44, 0.06);
      legs.push(lP); knees.push(kP);
    }

    return { g, torso, head, arms, forearms, legs, knees, flames, weaponSlot: forearms[1], phase: 0, kind: 'rider' };
  }

  // --- v10.3 Procedural Textures: Tactical Camo, Cargo, Bark, Foliage & Cyber Energy ---
  function camoBandTex() {
    return getTex('camoBand', () => makeCanvasTex(128, (ctx, S) => {
      ctx.fillStyle = '#4e5242';
      ctx.fillRect(0, 0, S, S);
      for (let i = 0; i < 38; i++) {
        ctx.fillStyle = i % 3 === 0 ? '#2b2d24' : (i % 3 === 1 ? '#72755f' : '#3a3930');
        const x = hash(i * 5.7) * S, y = hash(i * 9.1) * S;
        ctx.beginPath(); ctx.ellipse(x, y, 10 + hash(i) * 18, 5 + hash(i * 2) * 10, hash(i * 4) * 3.14, 0, Math.PI * 2); ctx.fill();
      }
      // Subtle geometric tactical weave lines
      ctx.strokeStyle = 'rgba(20,20,16,0.28)';
      ctx.lineWidth = 1.5;
      for (let y = 8; y < S; y += 16) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(S, y); ctx.stroke();
      }
    }));
  }

  function cargoTex() {
    return getTex('cargoTex', () => makeCanvasTex(128, (ctx, S) => {
      ctx.fillStyle = '#1b1d20';
      ctx.fillRect(0, 0, S, S);
      // Subtle ripstop grid
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.lineWidth = 1;
      for (let p = 0; p < S; p += 12) {
        ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, S); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(S, p); ctx.stroke();
      }
      // Slight fabric crease highlights & dust wear near hem
      for (let i = 0; i < 24; i++) {
        ctx.fillStyle = i % 2 ? 'rgba(60,64,70,0.22)' : 'rgba(10,11,13,0.34)';
        ctx.fillRect(hash(i * 3.3) * S, hash(i * 6.1) * S, 18 + hash(i) * 24, 6 + hash(i * 7) * 10);
      }
    }));
  }

  function barkTex(isFantasy = false) {
    const key = isFantasy ? 'mossBark' : 'oakBark';
    return getTex(key, () => makeCanvasTex(256, (ctx, S) => {
      ctx.fillStyle = isFantasy ? '#323a3b' : '#4a3524';
      ctx.fillRect(0, 0, S, S);
      for (let i = 0; i < 110; i++) {
        const x = hash(i * 3.7) * S;
        const w = 3 + hash(i * 7.3) * 10;
        ctx.fillStyle = isFantasy
          ? (i % 3 === 0 ? 'rgba(38,68,66,0.58)' : (i % 2 ? 'rgba(24,28,30,0.65)' : 'rgba(72,88,82,0.48)'))
          : (i % 3 === 0 ? 'rgba(98,74,50,0.55)' : (i % 2 ? 'rgba(42,28,18,0.65)' : 'rgba(116,92,64,0.38)'));
        ctx.fillRect(x, 0, w, S);
      }
      // Organic horizontal bark crevices
      ctx.strokeStyle = isFantasy ? 'rgba(16,22,22,0.55)' : 'rgba(28,18,10,0.52)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 42; i++) {
        const y = hash(i * 11.3) * S;
        const x = hash(i * 2.9) * S;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 22 + hash(i) * 32, y + (hash(i * 5) - 0.5) * 12); ctx.stroke();
      }
      if (isFantasy) {
        // Subtle glowing cyan sap veins inside bark!
        ctx.strokeStyle = 'rgba(56,228,255,0.42)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 10; i++) {
          let x = hash(i * 17.1) * S, y = 0;
          ctx.beginPath(); ctx.moveTo(x, y);
          for (let s = 0; s < 6; s++) { x += (hash(i * 13 + s) - 0.5) * 26; y += S / 6; ctx.lineTo(x, y); }
          ctx.stroke();
        }
      }
    }, 1, 2));
  }

  function foliageClusterTex(isFantasy = false) {
    const key = isFantasy ? 'fantasyLeaf' : 'lushLeaf';
    return getTex(key, () => makeCanvasTex(256, (ctx, S) => {
      ctx.clearRect(0, 0, S, S);
      const count = 95;
      for (let i = 0; i < count; i++) {
        const a = hash(i * 7.1) * Math.PI * 2;
        const r = Math.pow(hash(i * 3.3), 0.58) * S * 0.42;
        const x = S * 0.5 + Math.cos(a) * r;
        const y = S * 0.5 + Math.sin(a) * r * 0.82;
        const sz = 14 + hash(i * 11.9) * 20;
        const rot = hash(i * 5.3) * Math.PI;
        const lit = 1 - Math.max(0, (y / S) - 0.15) * 0.9;
        if (isFantasy) {
          ctx.fillStyle = lit > 0.65 ? '#4ea8a4' : (lit > 0.38 ? '#235e66' : '#12363e');
          if (i % 13 === 0) ctx.fillStyle = '#7cefff'; // magical bioluminescent leaf tips!
        } else {
          ctx.fillStyle = lit > 0.68 ? '#6da338' : (lit > 0.42 ? '#427622' : '#244b14');
        }
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, sz, sz * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }));
  }

  function energyTrailTex() {
    return getTex('energyTrail', () => makeCanvasTex(128, (ctx, S) => {
      ctx.clearRect(0, 0, S, S);
      const g = ctx.createLinearGradient(0, 0, S, 0);
      g.addColorStop(0.0, 'rgba(14,165,233,0)');
      g.addColorStop(0.35, 'rgba(56,189,248,0.85)');
      g.addColorStop(0.55, 'rgba(224,242,254,1.0)');
      g.addColorStop(0.8, 'rgba(14,165,233,0.6)');
      g.addColorStop(1.0, 'rgba(14,165,233,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, S * 0.72);
      ctx.quadraticCurveTo(S * 0.5, S * 0.14, S, S * 0.58);
      ctx.quadraticCurveTo(S * 0.5, S * 0.36, 0, S * 0.78);
      ctx.closePath();
      ctx.fill();
    }));
  }

  function M3() {
    const base = M2();
    return Object.assign(base, {
      camoBand:    getMat('camoBand',    () => new T.MeshStandardMaterial({ map: camoBandTex(), roughness: 0.82, metalness: 0.04 })),
      cargoBlk:    getMat('cargoBlk',    () => new T.MeshStandardMaterial({ map: cargoTex(), roughness: 0.78, metalness: 0.08 })),
      gunBlack:    getMat('gunBlack',    () => new T.MeshStandardMaterial({ color: 0x16181c, roughness: 0.36, metalness: 0.76 })),
      scopeGlass:  getMat('scopeGlass',  () => new T.MeshStandardMaterial({ color: 0x1d4ed8, emissive: 0x0ea5e9, emissiveIntensity: 0.45, roughness: 0.12, metalness: 0.9 })),
      alphaSkin:   getMat('alphaSkin',   () => new T.MeshStandardMaterial({ color: 0xd9a886, roughness: 0.56, metalness: 0.04 })),
      hairDark:    getMat('hairDark',    () => new T.MeshStandardMaterial({ color: 0x1c1410, roughness: 0.85, metalness: 0.02 })),
      ninjaCloth:  getMat('ninjaCloth',  () => new T.MeshStandardMaterial({ color: 0x16181d, roughness: 0.76, metalness: 0.14, side: T.DoubleSide })),
      cyberMetal:  getMat('cyberMetal',  () => new T.MeshStandardMaterial({ color: 0x525a66, roughness: 0.28, metalness: 0.86 })),
      cyberCyan:   getMat('cyberCyan',   () => new T.MeshStandardMaterial({ color: 0x9ce2f8, emissive: 0x0a8fd4, emissiveIntensity: 1.05, roughness: 0.24 })),
      cyberTrail:  getMat('cyberTrail',  () => new T.MeshBasicMaterial({ map: energyTrailTex(), transparent: true, opacity: 0.62, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })),
      oakBarkMat:  getMat('oakBarkMat',  () => new T.MeshStandardMaterial({ map: barkTex(false), roughness: 0.96, metalness: 0.01 })),
      mossBarkMat: getMat('mossBarkMat', () => new T.MeshStandardMaterial({ map: barkTex(true), roughness: 0.92, metalness: 0.02 })),
      lushLeafMat: getMat('lushLeafMat', () => new T.MeshStandardMaterial({ map: foliageClusterTex(false), alphaTest: 0.36, side: T.DoubleSide, roughness: 0.86 })),
      fantLeafMat: getMat('fantLeafMat', () => new T.MeshStandardMaterial({ map: foliageClusterTex(true), alphaTest: 0.34, side: T.DoubleSide, roughness: 0.78, emissive: 0x0a444d, emissiveIntensity: 0.16 })),
      crystalGlow: getMat('crystalGlow', () => new T.MeshStandardMaterial({ color: 0x9be6f2, emissive: 0x16a8c4, emissiveIntensity: 0.95, roughness: 0.22, metalness: 0.18 })),
      rootGlow:    getMat('rootGlow',    () => new T.MeshStandardMaterial({ color: 0x6dc8dc, emissive: 0x0c7ca8, emissiveIntensity: 0.82, roughness: 0.34 })),
      rockBase:    getMat('rockBase',    () => new T.MeshStandardMaterial({ color: 0x45494a, roughness: 0.92, metalness: 0.06 }))
    });
  }

  // --- 11. LARGE BLACK TACTICAL SNIPER RIFLE WITH SCOPE ---
  function buildSniperRifle(scale = 1.0) {
    const m = M3();
    const g = new T.Group();
    g.scale.setScalar(scale);
    // Heavy black receiver & chassis (+Z forward barrel!)
    addM(g, new T.BoxGeometry(0.068, 0.088, 0.48), m.gunBlack, 0, 0, 0.05);
    // Fluted long barrel + suppressor/muzzle brake
    addM(g, new T.CylinderGeometry(0.017, 0.022, 0.68, 8), m.gunBlack, 0, 0.022, 0.60, Math.PI / 2);
    addM(g, new T.CylinderGeometry(0.028, 0.028, 0.16, 8), m.shipTrim, 0, 0.022, 0.94, Math.PI / 2);
    // Perforated barrel handguard rail
    addM(g, new T.BoxGeometry(0.056, 0.054, 0.34), m.shipTrim, 0, 0.022, 0.36);
    // Adjustable tactical sniper stock + cheek riser + rubber buttpad
    addM(g, new T.BoxGeometry(0.052, 0.072, 0.30), m.gunBlack, 0, -0.01, -0.32);
    addM(g, new T.BoxGeometry(0.048, 0.036, 0.16), m.cargoBlk, 0, 0.038, -0.30);
    addM(g, new T.BoxGeometry(0.056, 0.12, 0.03), m.cargoBlk, 0, -0.01, -0.47);
    // Pistol grip + large sniper detachable box magazine
    addM(g, new T.BoxGeometry(0.036, 0.12, 0.055), m.gunBlack, 0, -0.085, -0.10, 0.25);
    addM(g, new T.BoxGeometry(0.042, 0.13, 0.095), m.shipTrim, 0, -0.09, 0.08, 0.10);
    // High-power telescopic optic scope + mounts + glowing blue objective lens!
    addM(g, new T.BoxGeometry(0.026, 0.045, 0.026), m.gunBlack, 0, 0.062, -0.04);
    addM(g, new T.BoxGeometry(0.026, 0.045, 0.026), m.gunBlack, 0, 0.062, 0.12);
    addM(g, new T.CylinderGeometry(0.028, 0.024, 0.28, 10), m.gunBlack, 0, 0.095, 0.04, Math.PI / 2);
    addM(g, new T.CylinderGeometry(0.034, 0.028, 0.06, 10), m.gunBlack, 0, 0.095, 0.19, Math.PI / 2);
    addM(g, new T.CircleGeometry(0.029, 10), m.scopeGlass, 0, 0.095, 0.222, 0, 0, 0, false);
    // Folded front bipod legs
    for (const sx of [-1, 1]) {
      addM(g, new T.CylinderGeometry(0.008, 0.008, 0.24, 6), m.gunBlack, sx * 0.045, -0.055, 0.44, 0.85, 0, sx * 0.18);
    }
    return g;
  }

  // --- 12. GLOWING BLUE ENERGY KATANA ---
  function buildEnergyKatana(scale = 1.0, glowing = true) {
    const m = M3();
    const g = new T.Group();
    g.scale.setScalar(scale);
    // Wrapped dark tsuka hilt + guard tsuba
    addM(g, new T.CylinderGeometry(0.020, 0.022, 0.24, 8), m.gunBlack, 0, 0, 0);
    addM(g, new T.BoxGeometry(0.095, 0.016, 0.068), glowing ? m.cyberMetal : m.gold, 0, 0.12, 0);
    // Slightly curved sleek blade (+Y upward!)
    addM(g, new T.BoxGeometry(0.016, 0.78, 0.036), glowing ? m.gunBlack : m.silver, 0, 0.51, -0.008, 0.02);
    if (glowing) {
      addM(g, new T.BoxGeometry(0.020, 0.82, 0.024), m.cyberCyan, 0, 0.53, 0.014, 0.02, 0, 0, false);
      addM(g, new T.ConeGeometry(0.018, 0.12, 4), m.cyberCyan, 0, 0.99, 0.022, 0.02, 0, 0, false);
      // Curved electric blue energy trail arc attached to katana!
      const tr = addM(g, new T.PlaneGeometry(0.42, 0.86), m.cyberTrail, 0, 0.58, 0.14, 0, Math.PI / 2, 0.12, false);
      tr.name = 'bladeTrail';
    }
    return g;
  }

  // --- 13. ALPHA 2: WOMAN IN BLACK TACTICAL GEAR + SNIPER RIFLE (Playable Skin!) ---
  function buildTacticalSniperRig() {
    const m = M3();
    const g = new T.Group();
    const torso = new T.Group();
    torso.position.y = 0.98;
    g.add(torso);

    // Toned athletic female torso: bare midriff + black tactical sports bra crop top!
    addM(torso, new T.CylinderGeometry(0.145, 0.155, 0.24, 12), m.alphaSkin, 0, 0.12, 0).scale.set(1.08, 1, 0.76);
    addM(torso, new T.CylinderGeometry(0.188, 0.142, 0.24, 12), m.cargoBlk, 0, 0.34, 0).scale.set(1.10, 1, 0.80);
    // Sports bra shoulder straps + chest tactical harness strap
    for (const sx of [-1, 1]) {
      addM(torso, new T.BoxGeometry(0.042, 0.16, 0.18), m.cargoBlk, sx * 0.115, 0.48, 0);
      addM(torso, new T.BoxGeometry(0.030, 0.48, 0.026), m.gunBlack, sx * 0.055, 0.26, 0.126, 0, 0, sx * 0.42);
    }
    addM(torso, new T.BoxGeometry(0.08, 0.06, 0.04), m.shipTrim, 0, 0.32, 0.135);
    // Bare neck & upper collarbone/shoulders
    addM(torso, new T.CylinderGeometry(0.062, 0.078, 0.14, 10), m.alphaSkin, 0, 0.52, 0);

    // Tactical Waist Belt + Pouches + Right-Thigh Holster
    addM(torso, new T.BoxGeometry(0.35, 0.075, 0.24), m.gunBlack, 0, 0.00, 0);
    addM(torso, new T.BoxGeometry(0.08, 0.065, 0.04), m.cyberMetal, 0, 0.00, 0.13);
    for (const sx of [-1, 1]) {
      addM(torso, new T.BoxGeometry(0.075, 0.11, 0.095), m.shipTrim, sx * 0.185, -0.02, 0.03);
    }

    // Head: sculpted female face + patterned tactical camo headband + ponytail!
    const head = new T.Group();
    head.position.set(0, 0.56, 0.01);
    torso.add(head);
    addM(head, new T.SphereGeometry(0.116, 12, 10), m.alphaSkin, 0, 0.17, 0.01).scale.set(0.90, 1.05, 0.96);
    // Eyes, subtle brows & lips
    for (const sx of [-1, 1]) {
      addM(head, new T.BoxGeometry(0.028, 0.010, 0.014), m.hairDark, sx * 0.040, 0.195, 0.106);
      addM(head, new T.SphereGeometry(0.012, 6, 6), m.hairDark, sx * 0.040, 0.175, 0.110);
    }
    addM(head, new T.BoxGeometry(0.038, 0.012, 0.014), m.claretArm, 0, 0.116, 0.112);
    // Dark brunette hair cap + tied back ponytail!
    addM(head, new T.SphereGeometry(0.122, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), m.hairDark, 0, 0.19, -0.01);
    const pony = addM(head, new T.CylinderGeometry(0.042, 0.022, 0.24, 8), m.hairDark, 0, 0.13, -0.15, -0.45);
    pony.position.y = 0.12;
    // Signature PATTERNED OLIVE/CAMO TACTICAL HEADBAND + rear knot tails!
    addM(head, new T.TorusGeometry(0.118, 0.024, 6, 16), m.camoBand, 0, 0.225, 0.005, Math.PI / 2 - 0.12);
    for (const sx of [-1, 1]) {
      addM(head, new T.BoxGeometry(0.028, 0.14, 0.014), m.camoBand, sx * 0.035, 0.18, -0.14, -0.35, 0, -sx * 0.28);
    }

    // Toned bare arms + black tactical fingerless gloves & wrist watch
    const arms = [], forearms = [];
    for (const sx of [-1, 1]) {
      const aP = new T.Group();
      aP.position.set(sx * 0.24, 0.42, 0);
      torso.add(aP);
      addM(aP, new T.CylinderGeometry(0.056, 0.048, 0.27, 8), m.alphaSkin, 0, -0.135, 0);
      const fP = new T.Group();
      fP.position.set(0, -0.27, 0);
      aP.add(fP);
      addM(fP, new T.CylinderGeometry(0.047, 0.038, 0.26, 8), m.alphaSkin, 0, -0.13, 0);
      addM(fP, new T.CylinderGeometry(0.044, 0.044, 0.045, 8), m.gunBlack, 0, -0.22, 0);
      addM(fP, new T.BoxGeometry(0.070, 0.074, 0.070), m.cargoBlk, 0, -0.27, 0);
      arms.push(aP); forearms.push(fP);
    }

    // Baggy Black Tactical Cargo Pants + Side Pockets + Kneepads + Combat Boots!
    const legs = [], knees = [];
    for (const sx of [-1, 1]) {
      const lP = new T.Group();
      lP.position.set(sx * 0.115, 0.96, 0);
      g.add(lP);
      addM(lP, new T.CylinderGeometry(0.098, 0.088, 0.46, 10), m.cargoBlk, 0, -0.23, 0);
      // Side pleated cargo pocket
      addM(lP, new T.BoxGeometry(0.048, 0.18, 0.12), m.shipTrim, sx * 0.092, -0.25, 0.01);
      if (sx === 1) {
        // Right thigh pistol holster strap
        addM(lP, new T.BoxGeometry(0.052, 0.14, 0.085), m.gunBlack, 0.11, -0.14, 0.03);
      }
      const kP = new T.Group();
      kP.position.set(0, -0.46, 0);
      lP.add(kP);
      addM(kP, new T.BoxGeometry(0.095, 0.095, 0.055), m.gunBlack, 0, -0.02, 0.075); // tactical knee pad
      addM(kP, new T.CylinderGeometry(0.086, 0.070, 0.30, 10), m.cargoBlk, 0, -0.15, 0);
      // Laced black combat boot + chunky sole
      addM(kP, new T.CylinderGeometry(0.068, 0.064, 0.18, 8), m.gunBlack, 0, -0.35, 0);
      addM(kP, new T.BoxGeometry(0.108, 0.095, 0.24), m.gunBlack, 0, -0.44, 0.055);
      legs.push(lP); knees.push(kP);
    }

    // Mount Large Scoped Sniper Rifle across torso / right hand ready stance!
    const rifle = buildSniperRifle(1.02);
    rifle.position.set(0.05, -0.25, 0.10);
    rifle.rotation.set(0.16, -0.58, 0.12);
    forearms[1].add(rifle);

    return { g, torso, head, arms, forearms, legs, knees, weaponSlot: forearms[1], sigWeapon: rifle, phase: 0, kind: 'sniper' };
  }

  // --- 14. CYBERNETIC NINJA: HOODED CYBORG WITH DUAL ENERGY KATANAS (Playable Skin!) ---
  function buildCyberNinjaRig() {
    const m = M3();
    const g = new T.Group();
    const torso = new T.Group();
    torso.position.y = 0.96;
    g.add(torso);

    // Black tactical armored ninja chestplate & tattered flowing coat skirts!
    addM(torso, new T.CylinderGeometry(0.22, 0.16, 0.56, 10), m.ninjaCloth, 0, 0.24, 0).scale.set(1.18, 1, 0.78);
    addM(torso, new T.BoxGeometry(0.42, 0.28, 0.25), m.gunBlack, 0, 0.34, 0.03);
    // Glowing blue cyber core seam lines across chest harness
    addM(torso, new T.BoxGeometry(0.024, 0.34, 0.03), m.cyberCyan, 0, 0.32, 0.158, 0, 0, 0, false);
    for (const sx of [-1, 1]) {
      addM(torso, new T.BoxGeometry(0.032, 0.42, 0.025), m.cyberCyan, sx * 0.12, 0.30, 0.152, 0, 0, sx * 0.42, false);
    }
    // Tactical belt & layered tattered ninja skirt panels
    addM(torso, new T.BoxGeometry(0.40, 0.08, 0.27), m.gunBlack, 0, -0.02, 0);
    addM(torso, new T.PlaneGeometry(0.22, 0.44), m.ninjaCloth, 0, -0.24, 0.14, -0.08, 0, 0, false);
    addM(torso, new T.PlaneGeometry(0.18, 0.46), m.ninjaCloth, -0.18, -0.24, 0.04, 0, 0.5, 0.12, false);
    addM(torso, new T.PlaneGeometry(0.18, 0.46), m.ninjaCloth, 0.18, -0.24, 0.04, 0, -0.5, -0.12, false);

    // Crossed Twin Back Katana Scabbards (signature silhouette!)
    for (const sx of [-1, 1]) {
      const scb = addM(torso, new T.CylinderGeometry(0.022, 0.018, 0.96, 6), m.gunBlack, sx * 0.06, 0.34, -0.19, 0, 0, sx * 0.72);
      addM(scb, new T.CylinderGeometry(0.020, 0.020, 0.20, 6), m.cyberMetal, 0, 0.56, 0);
      addM(scb, new T.TorusGeometry(0.024, 0.008, 4, 8), m.cyberCyan, 0, 0.46, 0, Math.PI / 2, 0, 0, false);
    }

    // Hooded Dark Head + Glowing Electric Blue Cyber Visor Slit!
    const head = new T.Group();
    head.position.set(0, 0.56, 0.01);
    torso.add(head);
    addM(head, new T.SphereGeometry(0.165, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.68), m.ninjaCloth, 0, 0.19, -0.02);
    addM(head, new T.ConeGeometry(0.145, 0.26, 6), m.ninjaCloth, 0, 0.24, -0.12, -0.82);
    // Deep shadowed cyber mask + glowing cyan visor!
    addM(head, new T.SphereGeometry(0.118, 10, 8), m.shipTrim, 0, 0.165, 0.025).scale.set(0.92, 1.04, 0.94);
    addM(head, new T.BoxGeometry(0.132, 0.030, 0.032), m.cyberCyan, 0, 0.185, 0.122, 0, 0, 0, false);

    // Flowing tattered scarf + glowing blue energy trail ribbons from shoulders!
    const capePivots = createCapeStrips(torso, m.ninjaCloth, 0.36, 1.02, 0.48, -0.16);
    const trails = [];
    for (const sx of [-1, 1]) {
      const tr = addM(torso, new T.PlaneGeometry(0.32, 0.92), m.cyberTrail, sx * 0.36, 0.28, -0.22, 0.32, sx * 0.45, sx * 0.25, false);
      trails.push(tr);
    }

    // Mechanical Augmented Cybernetic Arms + Dual Glowing Blue Energy Katanas!
    const arms = [], forearms = [];
    const dualKatanas = [];
    for (const sx of [-1, 1]) {
      const aP = new T.Group();
      aP.position.set(sx * 0.31, 0.41, 0);
      torso.add(aP);
      // Segmented mechanical shoulder pauldron + glowing joint ring
      addM(aP, new T.SphereGeometry(0.095, 8, 8), m.gunBlack, 0, 0.02, 0);
      addM(aP, new T.CylinderGeometry(0.068, 0.058, 0.28, 8), m.cyberMetal, 0, -0.14, 0);
      addM(aP, new T.TorusGeometry(0.062, 0.012, 5, 10), m.cyberCyan, 0, -0.22, 0, Math.PI / 2, 0, 0, false);
      const fP = new T.Group();
      fP.position.set(0, -0.28, 0);
      aP.add(fP);
      addM(fP, new T.CylinderGeometry(0.058, 0.048, 0.28, 8), m.gunBlack, 0, -0.14, 0);
      addM(fP, new T.BoxGeometry(0.026, 0.22, 0.026), m.cyberCyan, sx * 0.052, -0.14, 0, 0, 0, 0, false);
      addM(fP, new T.BoxGeometry(0.085, 0.085, 0.085), m.cyberMetal, 0, -0.30, 0);
      // Mount glowing blue energy katana in BOTH hands!
      const kat = buildEnergyKatana(0.96, true);
      kat.position.set(0, -0.30, 0.05);
      kat.rotation.x = Math.PI * (sx === 1 ? 0.36 : 0.62);
      kat.rotation.z = sx * -0.18;
      fP.add(kat);
      dualKatanas.push(kat);
      arms.push(aP); forearms.push(fP);
    }

    // Mechanical Cybernetic Legs + glowing cyan knee hydraulics
    const legs = [], knees = [];
    for (const sx of [-1, 1]) {
      const lP = new T.Group();
      lP.position.set(sx * 0.135, 0.94, 0);
      g.add(lP);
      addM(lP, new T.CylinderGeometry(0.095, 0.075, 0.45, 8), m.ninjaCloth, 0, -0.22, 0);
      const kP = new T.Group();
      kP.position.set(0, -0.44, 0);
      lP.add(kP);
      addM(kP, new T.SphereGeometry(0.072, 8, 8), m.cyberMetal, 0, 0, 0.04);
      addM(kP, new T.CylinderGeometry(0.074, 0.058, 0.40, 8), m.cyberMetal, 0, -0.20, 0);
      addM(kP, new T.BoxGeometry(0.024, 0.24, 0.024), m.cyberCyan, 0, -0.20, 0.068, 0, 0, 0, false);
      addM(kP, new T.BoxGeometry(0.115, 0.095, 0.25), m.gunBlack, 0, -0.44, 0.055);
      legs.push(lP); knees.push(kP);
    }

    return { g, torso, head, arms, forearms, legs, knees, capePivots, trails, dualKatanas, weaponSlot: forearms[1], sigWeapon: dualKatanas[1], phase: 0, kind: 'ninja' };
  }

  // --- 15. GLOWING FANTASY TREE (Crystal Prisms, Luminous Roots & Tiered Canopy!) ---
  function buildFantasyTree(scene, x, z, y = 0, scale = 1.0) {
    const m = M3();
    const root = new T.Group();
    root.position.set(x, y, z);
    root.scale.setScalar(scale);

    // Mossy stone mound base + LUMINOUS GLOWING ROOTS snaking down!
    addM(root, new T.CylinderGeometry(2.6, 3.8, 1.0, 9), m.rockBase, 0, 0.45, 0, 0, 0, 0, false);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.2;
      const rGrp = new T.Group();
      rGrp.rotation.y = a;
      addM(rGrp, new T.CylinderGeometry(0.28, 0.56, 2.2, 6), m.mossBarkMat, 0, 1.1, 1.1, -0.58, 0, 0, false);
      addM(rGrp, new T.CylinderGeometry(0.10, 0.20, 2.4, 5), m.rootGlow, 0, 0.65, 1.95, -0.96, 0, 0, false);
      root.add(rGrp);
    }

    // Thick gnarled ancient mossy bark trunk
    addM(root, new T.CylinderGeometry(0.85, 1.42, 4.4, 9), m.mossBarkMat, 0, 2.5, 0, 0, 0, 0, false);
    addM(root, new T.TorusGeometry(0.45, 0.12, 6, 12), m.rootGlow, 0, 2.6, 0.92, 0, 0, 0, false); // glowing heart knot!

    // Spreading wide horizontal fantasy boughs + tiered teal-jade foliage canopy
    const crystals = [];
    const branchAngles = [0, 1.26, 2.52, 3.78, 5.04];
    branchAngles.forEach((a, i) => {
      const bGrp = new T.Group();
      bGrp.rotation.y = a;
      bGrp.position.y = 4.2 + (i % 2) * 0.65;
      addM(bGrp, new T.CylinderGeometry(0.22, 0.48, 4.4, 6), m.mossBarkMat, 0, 1.1, 1.85, 1.12, 0, 0, false);

      // Wide flat horizontal cloud-like canopy clusters (layered double-sided alpha planes!)
      const cx = 0, cy = 2.0 + (i % 2) * 0.35, cz = 3.2;
      for (let k = 0; k < 3; k++) {
        const pl = addM(bGrp, new T.PlaneGeometry(4.4 - k * 0.4, 3.6 - k * 0.3), m.fantLeafMat, cx + (k - 1) * 0.65, cy + k * 0.25, cz + (k - 1) * 0.25, -Math.PI * 0.46 + (k - 1) * 0.14, k * 0.85, 0, false);
        pl.receiveShadow = false;
      }

      // Hanging glowing CRYSTAL PRISMS suspended on luminous cyan tendrils!
      for (const hOff of [2.4, 3.8]) {
        const len = 1.2 + hash(i * 7 + hOff) * 1.1;
        const cPivot = new T.Group();
        cPivot.position.set((hOff - 3.1) * 0.8, cy - 0.15, hOff);
        addM(cPivot, new T.CylinderGeometry(0.025, 0.025, len, 4), m.rootGlow, 0, -len * 0.5, 0, 0, 0, 0, false);
        addM(cPivot, new T.OctahedronGeometry(0.24, 0), m.crystalGlow, 0, -len - 0.22, 0, 0, 0, 0, false).scale.set(0.75, 1.75, 0.75);
        bGrp.add(cPivot);
        crystals.push({ pivot: cPivot, phase: i * 1.3 + hOff });
      }
      // Curved luminous ribbon wisp floating softly under bough
      addM(bGrp, new T.PlaneGeometry(0.65, 2.6), m.cyberTrail, 0.5, 0.9, 2.5, 0, 0.6, 0.25, false);
      root.add(bGrp);
    });

    // Central upper crown canopy
    for (let k = 0; k < 4; k++) {
      addM(root, new T.PlaneGeometry(5.6, 4.8), m.fantLeafMat, (k % 2 ? 0.5 : -0.5), 6.9 + k * 0.35, 0, -Math.PI * 0.44, k * 1.15, 0, false);
    }

    scene.add(root);
    return { root, crystals };
  }

  // --- 16. LUSH DECIDUOUS GREEN LEAFY TREE (Thick Bark Trunk + Dense Canopy!) ---
  function buildLushTree(scene, x, z, y = 0, scale = 1.0) {
    const m = M3();
    const root = new T.Group();
    root.position.set(x, y, z);
    root.scale.setScalar(scale);

    // Thick flared brown bark trunk with exposed grounding roots
    addM(root, new T.CylinderGeometry(0.54, 0.92, 3.6, 9), m.oakBarkMat, 0, 1.8, 0, 0, 0, 0, false);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      addM(root, new T.CylinderGeometry(0.20, 0.42, 1.4, 5), m.oakBarkMat, Math.sin(a) * 0.72, 0.35, Math.cos(a) * 0.72, Math.cos(a) * 0.7, 0, -Math.sin(a) * 0.7, false);
    }

    // Spreading primary branches visible beneath the dense leafy canopy
    const bAngles = [0.2, 1.25, 2.35, 3.45, 4.5, 5.6];
    bAngles.forEach((a, i) => {
      const br = new T.Group();
      br.position.y = 3.0 + (i % 2) * 0.5;
      br.rotation.y = a;
      addM(br, new T.CylinderGeometry(0.14, 0.30, 2.9, 6), m.oakBarkMat, 0, 1.05, 0.95, 0.85, 0, 0, false);
      // Dense multi-angle alpha-cutout broadleaf foliage cluster cards!
      for (let c = 0; c < 4; c++) {
        addM(br, new T.PlaneGeometry(3.4, 3.0), m.lushLeafMat, (c - 1.5) * 0.48, 2.0 + (c % 2) * 0.55, 1.9 + (c % 2) * 0.45, -0.45 + c * 0.32, c * 0.85, 0, false);
      }
      root.add(br);
    });

    // Full sunlit upper deciduous crown
    for (let k = 0; k < 5; k++) {
      addM(root, new T.PlaneGeometry(4.2, 3.8), m.lushLeafMat, (hash(k * 7) - 0.5) * 1.4, 5.8 + (k % 3) * 0.55, (hash(k * 13) - 0.5) * 1.4, -0.3 + (k % 2) * 0.6, k * 0.65, 0, false);
    }

    scene.add(root);
    return { root };
  }

  // --- 17. FUTURISTIC TACTICAL SWAT POLICE SOLDIER (Replaces ALL Cops + Optional Playable Outfit!) ---
  function tanTacticalTex() {
    return getTex('tanTact', () => makeCanvasTex(128, (ctx, S) => {
      ctx.fillStyle = '#6c624e';
      ctx.fillRect(0, 0, S, S);
      // Subtle multicam-inspired tan/olive/dark tactical weave
      for (let i = 0; i < 42; i++) {
        ctx.fillStyle = i % 3 === 0 ? '#4e4839' : (i % 3 === 1 ? '#877a62' : '#3a362c');
        const x = hash(i * 4.7) * S, y = hash(i * 8.3) * S;
        ctx.beginPath(); ctx.ellipse(x, y, 8 + hash(i) * 16, 4 + hash(i * 3) * 10, hash(i * 2) * 3.14, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(20,18,14,0.16)';
      ctx.lineWidth = 1;
      for (let p = 0; p < S; p += 16) {
        ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, S); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(S, p); ctx.stroke();
      }
    }));
  }

  function buildTacticalPoliceRig() {
    const m = M3();
    const tanTrousers = getMat('tanTrousers', () => new T.MeshStandardMaterial({ map: tanTacticalTex(), roughness: 0.84, metalness: 0.06 }));
    const tanSuppress = getMat('tanSuppress', () => new T.MeshStandardMaterial({ color: 0xb9a37c, roughness: 0.62, metalness: 0.25 }));
    const armorBlk    = getMat('armorBlk',    () => new T.MeshStandardMaterial({ color: 0x181b20, roughness: 0.42, metalness: 0.48 }));
    const visorGloss  = getMat('visorGloss',  () => new T.MeshStandardMaterial({ color: 0x090c12, roughness: 0.08, metalness: 0.92 }));
    const nvgOptic    = getMat('nvgOptic',    () => new T.MeshStandardMaterial({ color: 0x6dd690, emissive: 0x16803d, emissiveIntensity: 0.85, roughness: 0.22 }));
    const copBlueMat  = getMat('copBlueMat',  () => new T.MeshStandardMaterial({ color: 0x4e8ee6, emissive: 0x1d4ed8, emissiveIntensity: 0.9, roughness: 0.26 }));
    const copRedMat   = getMat('copRedMat',   () => new T.MeshStandardMaterial({ color: 0xd96868, emissive: 0xb91c1c, emissiveIntensity: 0.9, roughness: 0.26 }));

    const g = new T.Group();
    const torso = new T.Group();
    torso.position.y = 0.98;
    g.add(torso);

    // Heavy Black Combat Armor Chestplate & Padded Tactical Vest
    addM(torso, new T.CylinderGeometry(0.24, 0.19, 0.56, 10), armorBlk, 0, 0.24, 0).scale.set(1.22, 1, 0.82);
    addM(torso, new T.BoxGeometry(0.46, 0.36, 0.29), armorBlk, 0, 0.30, 0.02);
    // Neck collar & tan tactical scarf/shemagh ring inside armor!
    addM(torso, new T.TorusGeometry(0.115, 0.036, 6, 12), tanTrousers, 0, 0.54, 0.01, Math.PI / 2);
    addM(torso, new T.CylinderGeometry(0.135, 0.155, 0.09, 10), armorBlk, 0, 0.50, 0);

    // Utility Vest Front MOLLE Grid — 4 Heavy Ammo/Gear Pouches!
    for (let i = 0; i < 4; i++) {
      const px = -0.14 + i * 0.094;
      addM(torso, new T.BoxGeometry(0.080, 0.125, 0.068), m.gunBlack, px, 0.16, 0.175);
      addM(torso, new T.BoxGeometry(0.064, 0.028, 0.072), m.cyberMetal, px, 0.20, 0.176); // pouch flap clasp
    }
    // Chest comms radio + tan badge plate + subtle blue/red police patch!
    addM(torso, new T.BoxGeometry(0.06, 0.11, 0.05), m.gunBlack, -0.15, 0.38, 0.165);
    addM(torso, new T.CylinderGeometry(0.008, 0.008, 0.18, 4), m.gunBlack, -0.17, 0.49, 0.15);
    addM(torso, new T.BoxGeometry(0.11, 0.05, 0.02), copBlueMat, 0.09, 0.38, 0.170, 0, 0, 0, false); // SWAT/POLICE chest strip

    // Heavy Armored Utility Belt + Side Pouches + Thigh Holster Harness
    addM(torso, new T.BoxGeometry(0.45, 0.095, 0.30), m.gunBlack, 0, -0.02, 0);
    addM(torso, new T.BoxGeometry(0.095, 0.08, 0.045), m.cyberMetal, 0, -0.02, 0.158);
    for (const sx of [-1, 1]) {
      addM(torso, new T.BoxGeometry(0.09, 0.13, 0.11), m.cargoBlk, sx * 0.23, -0.02, 0.02);
    }

    // Heavy Black Shoulder Pauldrons with Police Red/Blue Strobe Micro-Badges!
    const copStrobe = [];
    for (const sx of [-1, 1]) {
      const pGrp = new T.Group();
      pGrp.position.set(sx * 0.31, 0.45, 0);
      pGrp.rotation.z = -sx * 0.26;
      addM(pGrp, new T.SphereGeometry(0.135, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.60), armorBlk, 0, 0, 0);
      const st = addM(pGrp, new T.BoxGeometry(0.06, 0.022, 0.095), sx < 0 ? copRedMat : copBlueMat, sx * 0.085, 0.04, 0, 0, 0, 0, false);
      copStrobe.push(st);
      torso.add(pGrp);
    }

    // High-Tech Ballistic Helmet + Glossy Visor + RAISED DUAL OPTICAL NVG SENSORS!
    const head = new T.Group();
    head.position.set(0, 0.56, 0.01);
    torso.add(head);
    addM(head, new T.SphereGeometry(0.148, 12, 10), armorBlk, 0, 0.19, 0).scale.set(0.95, 1.04, 1.02);
    addM(head, new T.BoxGeometry(0.24, 0.06, 0.22), m.gunBlack, 0, 0.11, 0.02); // lower jaw ballistic guard
    // Wide curved glossy black full-face visor
    addM(head, new T.SphereGeometry(0.132, 12, 8, -Math.PI * 0.42, Math.PI * 0.84, Math.PI * 0.28, Math.PI * 0.38), visorGloss, 0, 0.185, 0.032, 0, -Math.PI / 2);
    // Side accessory rails & comms headset
    for (const sx of [-1, 1]) {
      addM(head, new T.BoxGeometry(0.026, 0.045, 0.14), m.cyberMetal, sx * 0.145, 0.19, 0.01);
      addM(head, new T.CylinderGeometry(0.032, 0.032, 0.03, 8), m.gunBlack, sx * 0.135, 0.13, 0.02, 0, 0, Math.PI / 2);
    }
    // Signature RAISED DUAL-TUBE OPTICAL SENSOR / NVG MOUNT on helmet forehead!
    const nvgMount = new T.Group();
    nvgMount.position.set(0, 0.32, 0.12);
    nvgMount.rotation.x = -0.35;
    addM(nvgMount, new T.BoxGeometry(0.075, 0.06, 0.075), m.cyberMetal, 0, 0, 0);
    for (const sx of [-1, 1]) {
      addM(nvgMount, new T.CylinderGeometry(0.034, 0.030, 0.14, 8), m.gunBlack, sx * 0.048, 0.07, 0.01, -0.18, 0, sx * -0.18);
      addM(nvgMount, new T.CircleGeometry(0.024, 8), nvgOptic, sx * 0.056, 0.142, 0.024, -Math.PI / 2 + 0.18, 0, 0, false);
    }
    head.add(nvgMount);

    // LARGE TACTICAL RIFLE SLUNG OVER THE BACK (with distinctive TAN suppressor sticking over shoulder!)
    const backRifle = buildSniperRifle(0.88);
    backRifle.position.set(0.18, 0.24, -0.20);
    backRifle.rotation.set(-Math.PI * 0.48, 0.18, 0.14);
    // Tan suppressor cover on muzzle tip (faithful to reference image!)
    addM(backRifle, new T.CylinderGeometry(0.032, 0.032, 0.24, 8), tanSuppress, 0, 0.022, 0.88, Math.PI / 2);
    torso.add(backRifle);

    // Heavy Black Armored Sleeves + Gloves (ready sidearm in right hand!)
    const arms = [], forearms = [];
    for (const sx of [-1, 1]) {
      const aP = new T.Group();
      aP.position.set(sx * 0.33, 0.40, 0);
      torso.add(aP);
      addM(aP, new T.CylinderGeometry(0.082, 0.070, 0.28, 8), armorBlk, 0, -0.14, 0);
      const fP = new T.Group();
      fP.position.set(0, -0.28, 0);
      aP.add(fP);
      addM(fP, new T.CylinderGeometry(0.070, 0.056, 0.28, 8), m.cargoBlk, 0, -0.14, 0);
      addM(fP, new T.BoxGeometry(0.068, 0.08, 0.06), armorBlk, sx * 0.04, -0.02, 0); // elbow guard
      addM(fP, new T.BoxGeometry(0.088, 0.088, 0.088), m.gunBlack, 0, -0.30, 0);
      arms.push(aP); forearms.push(fP);
    }
    // Compact black tactical duty sidearm held in right hand for police firefights!
    const pistol = new T.Group();
    addM(pistol, new T.BoxGeometry(0.038, 0.058, 0.22), m.gunBlack, 0, 0.01, 0.08);
    addM(pistol, new T.BoxGeometry(0.034, 0.10, 0.046), m.gunBlack, 0, -0.05, 0.01, 0.22);
    pistol.position.set(0, -0.29, 0.07);
    pistol.rotation.x = Math.PI * 0.48;
    forearms[1].add(pistol);

    // TAN TACTICAL CARGO TROUSERS + Black Armored Knee Pads + Heavy Combat Boots!
    const legs = [], knees = [];
    for (const sx of [-1, 1]) {
      const lP = new T.Group();
      lP.position.set(sx * 0.14, 0.94, 0);
      g.add(lP);
      addM(lP, new T.CylinderGeometry(0.106, 0.090, 0.45, 9), tanTrousers, 0, -0.22, 0);
      addM(lP, new T.BoxGeometry(0.052, 0.16, 0.11), armorBlk, sx * 0.105, -0.22, 0.01); // thigh pouch/holster
      const kP = new T.Group();
      kP.position.set(0, -0.44, 0);
      lP.add(kP);
      addM(kP, new T.BoxGeometry(0.105, 0.105, 0.06), armorBlk, 0, -0.02, 0.082); // hard black kneepad
      addM(kP, new T.CylinderGeometry(0.088, 0.070, 0.28, 9), tanTrousers, 0, -0.14, 0);
      // Heavy laced black tactical boot
      addM(kP, new T.CylinderGeometry(0.074, 0.068, 0.18, 8), armorBlk, 0, -0.35, 0);
      addM(kP, new T.BoxGeometry(0.125, 0.105, 0.26), armorBlk, 0, -0.44, 0.06);
      legs.push(lP); knees.push(kP);
    }

    return { g, torso, head, arms, forearms, legs, knees, copStrobe, weaponSlot: forearms[1], sigWeapon: backRifle, phase: 0, kind: 'police' };
  }

  // Extend animateEpicRig cleanly to flicker Ghost Rider flames & pulse Cyber Ninja energy trails!
  const _origAnimateEpic = animateEpicRig;
  function animateEpicRigV2(rig, speed, dt, now, moving, airborne, swingT = 0) {
    _origAnimateEpic(rig, speed, dt, now, moving, airborne, swingT);
    if (rig && rig.flames) {
      rig.flames.forEach((fp, i) => {
        const s = 0.88 + Math.sin(now * 14 + i * 1.9) * 0.18;
        fp.scale.set(0.92 + Math.cos(now * 11 + i) * 0.12, s, 1);
        fp.position.y = 0.34 + (s - 0.88) * 0.16;
      });
    }
    if (rig && rig.trails) {
      rig.trails.forEach((tr, i) => {
        tr.rotation.x = 0.28 + Math.sin(now * 6.5 + i * 2.1) * 0.22;
        tr.rotation.y = (i === 0 ? -0.45 : 0.45) + Math.cos(now * 4.2 + i) * 0.16;
      });
    }
    if (rig && rig.copStrobe) {
      const blink = Math.floor(now * 8) % 2 === 0;
      rig.copStrobe[0].visible = blink;
      rig.copStrobe[1].visible = !blink;
    }
    if (rig && rig.kind === 'sniper' && rig.sigWeapon && swingT <= 0.01) {
      // Keep sniper rifle held comfortably across chest while running/idle!
      rig.forearms[1].rotation.x = -0.82;
      rig.forearms[0].rotation.x = -0.68;
      rig.arms[1].rotation.x = -0.32;
      rig.arms[0].rotation.x = -0.25;
    }
  }

  global.GaonEpic = {
    buildOrnateLongsword,
    buildJaggedBlade,
    buildSniperRifle,
    buildEnergyKatana,
    buildWarriorRig,
    buildCyborgRig,
    buildSkeletonAssassinRig,
    buildClaretAssassinRig,
    buildGhostRiderRig,
    buildTacticalSniperRig,
    buildCyberNinjaRig,
    buildTacticalPoliceRig,
    animateEpicRig: animateEpicRigV2,
    createGargoyleShrine,
    buildTankerTruck,
    buildMonsterMuscle,
    buildInterstellarShip,
    buildCrimsonDragon,
    buildFantasyTree,
    buildLushTree,
    fabricPBR,
    metalPBR,
    leatherPBR
  };
})(window);
