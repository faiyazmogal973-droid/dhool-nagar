'use strict';
(function (global) {
  const T = THREE;
  const cache = {};
  let defaultAniso = 4;

  // Deterministic tileable periodic hash for seamless fBM textures
  function pHash(ix, iy, p, seed) {
    const x = ((ix % p) + p) % p;
    const y = ((iy % p) + p) % p;
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }

  function tileNoise(u, v, period, seed) {
    const x = u * period;
    const y = v * period;
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x - ix, fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const a = pHash(ix, iy, period, seed);
    const b = pHash(ix + 1, iy, period, seed);
    const c = pHash(ix, iy + 1, period, seed);
    const d = pHash(ix + 1, iy + 1, period, seed);
    return (a + (b - a) * sx) + ((c - a) + (a - b - c + d) * sx) * sy;
  }

  function tileFBM(u, v, basePeriod, octaves, seed) {
    let val = 0, amp = 0.5, norm = 0, p = basePeriod;
    for (let o = 0; o < octaves; o++) {
      val += tileNoise(u, v, p, seed + o * 31) * amp;
      norm += amp;
      amp *= 0.5;
      p *= 2;
    }
    return val / norm;
  }

  // Sobel heightfield -> Tangent-Space Normal Map (linear color space!)
  function normalFromHeight(hArr, w, h, strength = 2.5, rx = 1, ry = 1) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(w, h);
    const d = img.data;
    const at = (x, y) => hArr[(((y % h) + h) % h) * w + (((x % w) + w) % w)];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const tl = at(x - 1, y - 1), tc = at(x, y - 1), tr = at(x + 1, y - 1);
        const ml = at(x - 1, y),                        mr = at(x + 1, y);
        const bl = at(x - 1, y + 1), bc = at(x, y + 1), br = at(x + 1, y + 1);
        const dx = (tr + 2 * mr + br - (tl + 2 * ml + bl)) * strength;
        const dy = (bl + 2 * bc + br - (tl + 2 * tc + tr)) * strength;
        const dz = 1.0;
        const inv = 1 / Math.hypot(dx, dy, dz);
        const idx = (y * w + x) * 4;
        d[idx]     = Math.round((-dx * inv * 0.5 + 0.5) * 255);
        d[idx + 1] = Math.round((dy * inv * 0.5 + 0.5) * 255);
        d[idx + 2] = Math.round((dz * inv * 0.5 + 0.5) * 255);
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new T.CanvasTexture(c);
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(rx, ry);
    tex.anisotropy = defaultAniso;
    return tex;
  }

  function makeCanvas(w, h, draw, repeatX = 1, repeatY = 1, isColor = true) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    draw(ctx, w, h);
    const tex = new T.CanvasTexture(c);
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    if (isColor) tex.encoding = T.sRGBEncoding;
    tex.anisotropy = defaultAniso;
    return tex;
  }

  function prng(seed) {
    let s = seed | 0 || 1337;
    return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  }

  function hexToRgb(hex) {
    const c = new T.Color(hex);
    return [Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255)];
  }

  function rgba(r, g, b, a = 1) {
    return `rgba(${Math.max(0, Math.min(255, r | 0))},${Math.max(0, Math.min(255, g | 0))},${Math.max(0, Math.min(255, b | 0))},${a})`;
  }

  const Textures = {
    setAnisotropy(val) {
      defaultAniso = Math.max(1, Math.min(8, val | 0));
      for (const k of Object.keys(cache)) {
        const item = cache[k];
        if (!item) continue;
        if (item.isTexture) { item.anisotropy = defaultAniso; item.needsUpdate = true; }
        else if (typeof item === 'object') {
          for (const sub of Object.values(item)) {
            if (sub && sub.isTexture) { sub.anisotropy = defaultAniso; sub.needsUpdate = true; }
          }
        }
      }
    },

    // High-contrast realistic PMREM sky/skyline/asphalt environment map (1024x512)
    // (gives chrome, clearcoat car paint, glass skyscrapers & wet roads photographic GTA V reflections!)
    createEnvMap(renderer) {
      if (cache.envMap) return cache.envMap;
      const pmrem = new T.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();
      const c = document.createElement('canvas');
      c.width = 1024; c.height = 512;
      const ctx = c.getContext('2d');

      const g = ctx.createLinearGradient(0, 0, 0, c.height);
      g.addColorStop(0.0, '#102138');
      g.addColorStop(0.22, '#35608c');
      g.addColorStop(0.40, '#8ba2b8');
      g.addColorStop(0.47, '#d8b796');
      g.addColorStop(0.498, '#fff0d2');
      g.addColorStop(0.512, '#1e2024'); // razor-sharp horizon band for crisp clearcoat reflection!
      g.addColorStop(0.68, '#17191d');
      g.addColorStop(1.0, '#0a0b0e');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, c.width, c.height);

      // Primary golden-hour sun specular disc + wide Mie halo
      const sg = ctx.createRadialGradient(320, 210, 8, 320, 210, 140);
      sg.addColorStop(0, 'rgba(255,255,248,1)');
      sg.addColorStop(0.16, 'rgba(255,232,190,0.92)');
      sg.addColorStop(0.48, 'rgba(245,186,128,0.34)');
      sg.addColorStop(1, 'rgba(240,180,120,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(160, 60, 320, 300);

      // Overhead studio-like sky softboxes (high-contrast reflections across curved car hoods!)
      ctx.fillStyle = 'rgba(250,245,235,0.42)';
      for (let i = 0; i < 24; i++) {
        const cx = (i * 53) % 980;
        const cy = 88 + (i % 5) * 26;
        const cw = 64 + (i % 4) * 44;
        const ch = 10 + (i % 3) * 6;
        ctx.fillRect(cx, cy, cw, ch);
      }
      // Subtle cyan zenith bounce strip
      ctx.fillStyle = 'rgba(130,190,240,0.22)';
      ctx.fillRect(0, 22, c.width, 32);

      // Crisp urban skyscraper skyline silhouette + warm lit window glints at horizon
      ctx.fillStyle = 'rgba(16,18,22,0.96)';
      for (let i = 0; i < 64; i++) {
        const bh = 16 + ((i * 37) % 62);
        const bx = i * 16;
        ctx.fillRect(bx, 260 - bh, 14, bh);
        if (i % 3 === 0) {
          ctx.fillStyle = 'rgba(255,214,132,0.55)';
          for (let wy = 260 - bh + 8; wy < 252; wy += 9) ctx.fillRect(bx + 3, wy, 4, 3);
          ctx.fillStyle = 'rgba(16,18,22,0.96)';
        }
      }
      // Soft reflected asphalt lane streaks below horizon
      ctx.fillStyle = 'rgba(190,185,175,0.08)';
      ctx.fillRect(0, 290, c.width, 4);
      ctx.fillRect(0, 332, c.width, 3);

      const eq = new T.CanvasTexture(c);
      eq.mapping = T.EquirectangularReflectionMapping;
      eq.encoding = T.sRGBEncoding;
      const env = pmrem.fromEquirectangular(eq).texture;
      eq.dispose();
      pmrem.dispose();
      return (cache.envMap = env);
    },

    contactShadow() {
      if (cache.contactShadow) return cache.contactShadow;
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
      g.addColorStop(0.0, 'rgba(0,0,0,0.88)');
      g.addColorStop(0.45, 'rgba(0,0,0,0.58)');
      g.addColorStop(0.76, 'rgba(0,0,0,0.22)');
      g.addColorStop(1.0, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      return (cache.contactShadow = new T.CanvasTexture(c));
    },

    wallAO() {
      if (cache.wallAO) return cache.wallAO;
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 0, 64);
      g.addColorStop(0, 'rgba(0,0,0,0.62)');
      g.addColorStop(0.35, 'rgba(0,0,0,0.28)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
      return (cache.wallAO = new T.CanvasTexture(c));
    },

    // FIXED Headlight ground cone UV orientation:
    // PlaneGeometry rotated -PI/2 around X => canvas y=0 maps to -Z (bumper), y=128 maps to +Z (road ahead!)
    headlightCone() {
      if (cache.headlightCone) return cache.headlightCone;
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(64, 6, 4, 64, 58, 92);
      g.addColorStop(0.0, 'rgba(255,248,220,0.82)');
      g.addColorStop(0.38, 'rgba(255,238,185,0.34)');
      g.addColorStop(0.76, 'rgba(255,225,160,0.08)');
      g.addColorStop(1.0, 'rgba(255,220,150,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(46, 0); ctx.lineTo(82, 0); ctx.lineTo(124, 128); ctx.lineTo(4, 128);
      ctx.closePath(); ctx.fill();
      return (cache.headlightCone = new T.CanvasTexture(c));
    },

    // Subtle ground light pool underneath streetlights at night
    lampPool() {
      if (cache.lampPool) return cache.lampPool;
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
      g.addColorStop(0.0, 'rgba(255,212,135,0.52)');
      g.addColorStop(0.45, 'rgba(255,190,105,0.18)');
      g.addColorStop(1.0, 'rgba(255,180,95,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      return (cache.lampPool = new T.CanvasTexture(c));
    },

    // TRUE PBR GTA SAN ANDREAS ASPHALT (512px sun-baked aggregate + tar snakes + sandy shoulders + tire tracks!)
    asphaltPBR(repeatX = 1, repeatY = 1, vertical = false) {
      const k = `apbr_${repeatX}_${repeatY}_${vertical ? 1 : 0}`;
      if (cache[k]) return cache[k];
      const w = 512, h = 512;
      const hArr = new Float32Array(w * h);

      const mapC = document.createElement('canvas'); mapC.width = w; mapC.height = h;
      const mctx = mapC.getContext('2d');
      const mImg = mctx.createImageData(w, h);

      const rghC = document.createElement('canvas'); rghC.width = w; rghC.height = h;
      const rctx = rghC.getContext('2d');
      const rImg = rctx.createImageData(w, h);

      for (let y = 0; y < h; y++) {
        const v = y / h;
        for (let x = 0; x < w; x++) {
          const u = x / w;
          const across = vertical ? u : v;
          const macro = tileFBM(u, v, 4, 3, 17);
          const grit  = tileFBM(u, v, 36, 2, 91);
          const speck = pHash(x, y, w, 303);
          const hv = macro * 0.34 + grit * 0.42 + speck * 0.24;
          hArr[y * w + x] = hv;

          // Authentic warm sun-baked Los Santos grey-charcoal aggregate (not flat pitch-black!)
          let rC = 50 + hv * 36;
          let gC = 49 + hv * 34;
          let bC = 47 + hv * 32;

          // Mineral aggregate sparkle/pebble contrast
          if (speck > 0.86) { rC += 16; gC += 15; bC += 14; }
          else if (speck < 0.12) { rC -= 12; gC -= 12; bC -= 12; }

          // Subtle worn darker longitudinal tire-track polish along both lanes
          const t1 = Math.exp(-Math.pow((across - 0.20) / 0.055, 2));
          const t2 = Math.exp(-Math.pow((across - 0.36) / 0.055, 2));
          const t3 = Math.exp(-Math.pow((across - 0.64) / 0.055, 2));
          const t4 = Math.exp(-Math.pow((across - 0.80) / 0.055, 2));
          const tireWear = Math.min(1, t1 + t2 + t3 + t4);
          rC *= (1 - tireWear * 0.18);
          gC *= (1 - tireWear * 0.18);
          bC *= (1 - tireWear * 0.17);

          // Dusty warm sandy gutter grime accumulation right along the curbs!
          const edgeDist = Math.min(across, 1 - across);
          const dustMask = edgeDist < 0.085 ? Math.pow(1 - edgeDist / 0.085, 1.5) * (0.45 + macro * 0.55) : 0;
          rC = rC * (1 - dustMask) + 122 * dustMask;
          gC = gC * (1 - dustMask) + 109 * dustMask;
          bC = bC * (1 - dustMask) + 86 * dustMask;

          // Rainwater puddle patches (mirror-smooth low roughness, slightly darker wet tarmac)
          const puddleN = tileFBM(u + 0.37, v + 0.19, 3, 2, 619);
          const isPuddle = puddleN > 0.71 ? Math.min(1, (puddleN - 0.71) * 7.5) : 0;
          const wetDim = 1 - isPuddle * 0.22;

          const idx = (y * w + x) * 4;
          mImg.data[idx]     = Math.max(12, Math.min(255, rC * wetDim));
          mImg.data[idx + 1] = Math.max(12, Math.min(255, gC * wetDim));
          mImg.data[idx + 2] = Math.max(12, Math.min(255, bC * wetDim));
          mImg.data[idx + 3] = 255;

          const baseRv = 166 + grit * 58 - tireWear * 46 + dustMask * 44;
          const rv = Math.round(baseRv * (1 - isPuddle) + 24 * isPuddle);
          rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = Math.max(20, Math.min(248, rv));
          rImg.data[idx + 3] = 255;
        }
      }
      mctx.putImageData(mImg, 0, 0);
      rctx.putImageData(rImg, 0, 0);

      // Asphalt patch repairs (classic GTA SA weathered rectangles!)
      const rnd = prng(vertical ? 811 : 409);
      for (let i = 0; i < 4; i++) {
        const px = rnd() * (w - 110), py = rnd() * (h - 110);
        const pw = 54 + rnd() * 78, ph = 38 + rnd() * 64;
        mctx.fillStyle = i % 2 ? 'rgba(32,33,36,0.34)' : 'rgba(66,64,60,0.28)';
        mctx.fillRect(px, py, pw, ph);
        mctx.strokeStyle = 'rgba(20,20,22,0.45)';
        mctx.lineWidth = 2;
        mctx.strokeRect(px, py, pw, ph);
      }

      // Oil drip dark streaks down lane centers
      for (let i = 0; i < 2; i++) {
        const lanePos = i === 0 ? 0.28 : 0.72;
        mctx.fillStyle = 'rgba(18,18,20,0.26)';
        if (vertical) mctx.fillRect(w * lanePos - 7, 0, 14, h);
        else mctx.fillRect(0, h * lanePos - 7, w, 14);
      }

      // Glossy black meandering tar-snake crack sealants (reflected in roughness map too!)
      mctx.lineCap = 'round'; mctx.lineJoin = 'round';
      rctx.lineCap = 'round'; rctx.lineJoin = 'round';
      for (let i = 0; i < 7; i++) {
        let cx = rnd() * w, cy = rnd() * h;
        const pts = [[cx, cy]];
        for (let s = 0; s < 7; s++) {
          cx += (rnd() - 0.5) * 66; cy += (rnd() - 0.5) * 66;
          pts.push([cx, cy]);
        }
        mctx.strokeStyle = 'rgba(16,17,19,0.72)';
        mctx.lineWidth = 2.6 + rnd() * 1.6;
        mctx.beginPath(); mctx.moveTo(pts[0][0], pts[0][1]);
        for (let s = 1; s < pts.length; s++) mctx.lineTo(pts[s][0], pts[s][1]);
        mctx.stroke();

        rctx.strokeStyle = 'rgba(58,58,58,0.62)';
        rctx.lineWidth = 3.2;
        rctx.beginPath(); rctx.moveTo(pts[0][0], pts[0][1]);
        for (let s = 1; s < pts.length; s++) rctx.lineTo(pts[s][0], pts[s][1]);
        rctx.stroke();
      }

      // Cast-iron manhole cover with subtle ring & grime
      const mhx = vertical ? w * 0.62 : w * 0.34;
      const mhy = vertical ? h * 0.34 : h * 0.62;
      mctx.fillStyle = '#3b3c3f'; mctx.strokeStyle = '#1b1c1f'; mctx.lineWidth = 3;
      mctx.beginPath(); mctx.arc(mhx, mhy, 13, 0, Math.PI * 2); mctx.fill(); mctx.stroke();
      mctx.strokeStyle = '#525458'; mctx.lineWidth = 1.5;
      mctx.beginPath(); mctx.arc(mhx, mhy, 9, 0, Math.PI * 2); mctx.stroke();

      // Helper: worn/chipped painted road stripe (authentic GTA SA look!)
      const drawWornStripe = (x, y, sw, sh, col) => {
        mctx.fillStyle = col;
        mctx.fillRect(x, y, sw, sh);
        // Micro aggregate chips showing asphalt poking through paint
        for (let c = 0; c < Math.max(8, Math.floor((sw * sh) / 140)); c++) {
          mctx.fillStyle = 'rgba(54,52,48,0.46)';
          mctx.fillRect(x + rnd() * sw, y + rnd() * sh, 2 + rnd() * 5, 2 + rnd() * 5);
        }
      };

      const yelCol = 'rgba(226,174,48,0.92)';
      const whtCol = 'rgba(228,224,214,0.88)';
      if (vertical) {
        // Double yellow centerlines
        drawWornStripe(w / 2 - 12, 0, 7.5, h, yelCol);
        drawWornStripe(w / 2 + 4.5, 0, 7.5, h, yelCol);
        // Crisp gutter shoulder white stripes
        drawWornStripe(16, 0, 7, h, whtCol);
        drawWornStripe(w - 23, 0, 7, h, whtCol);
        // Subtle dashed white lane markers
        for (let y = 16; y < h; y += 96) {
          drawWornStripe(w * 0.255, y, 5.5, 44, 'rgba(226,222,212,0.72)');
          drawWornStripe(w * 0.735, y, 5.5, 44, 'rgba(226,222,212,0.72)');
        }
      } else {
        drawWornStripe(0, h / 2 - 12, w, 7.5, yelCol);
        drawWornStripe(0, h / 2 + 4.5, w, 7.5, yelCol);
        drawWornStripe(0, 16, w, 7, whtCol);
        drawWornStripe(0, h - 23, w, 7, whtCol);
        for (let x = 16; x < w; x += 96) {
          drawWornStripe(x, h * 0.255, 44, 5.5, 'rgba(226,222,212,0.72)');
          drawWornStripe(x, h * 0.735, 44, 5.5, 'rgba(226,222,212,0.72)');
        }
      }

      const map = new T.CanvasTexture(mapC);
      map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.set(repeatX, repeatY);
      map.encoding = T.sRGBEncoding; map.anisotropy = defaultAniso;

      const roughnessMap = new T.CanvasTexture(rghC);
      roughnessMap.wrapS = roughnessMap.wrapT = T.RepeatWrapping; roughnessMap.repeat.set(repeatX, repeatY);
      roughnessMap.anisotropy = defaultAniso;

      const normalMap = normalFromHeight(hArr, w, h, 2.3, repeatX, repeatY);
      return (cache[k] = { map, roughnessMap, normalMap });
    },

    // Dedicated GTA San Andreas 4-Lane Express Freeway / Highway Texture (512px)
    highwayPBR(repeatX = 1, repeatY = 1, vertical = false) {
      const k = `hpbr_${repeatX}_${repeatY}_${vertical ? 1 : 0}`;
      if (cache[k]) return cache[k];
      const base = Textures.asphaltPBR(1, 1, vertical);
      const w = 512, h = 512;
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      ctx.drawImage(base.map.image, 0, 0, w, h);

      // Subtle concrete bridge/freeway expansion joint lines & bold expressway lane markings
      const rnd = prng(vertical ? 1409 : 1213);
      ctx.fillStyle = 'rgba(24,24,26,0.52)';
      if (vertical) ctx.fillRect(0, h * 0.5 - 2, w, 4);
      else ctx.fillRect(w * 0.5 - 2, 0, 4, h);

      // Wider sun-bleached sandy shoulder margins
      const drawEdge = (isStart) => {
        const g = vertical
          ? ctx.createLinearGradient(isStart ? 0 : w, 0, isStart ? 38 : w - 38, 0)
          : ctx.createLinearGradient(0, isStart ? 0 : h, 0, isStart ? 38 : h - 38);
        g.addColorStop(0, 'rgba(138,122,94,0.68)');
        g.addColorStop(1, 'rgba(138,122,94,0)');
        ctx.fillStyle = g;
        if (vertical) ctx.fillRect(isStart ? 0 : w - 38, 0, 38, h);
        else ctx.fillRect(0, isStart ? 0 : h - 38, w, 38);
      };
      drawEdge(true); drawEdge(false);

      // Bold freeway solid-yellow median lines + rumble stipple blocks
      ctx.fillStyle = 'rgba(236,184,42,0.95)';
      if (vertical) {
        ctx.fillRect(w / 2 - 15, 0, 8, h);
        ctx.fillRect(w / 2 + 7, 0, 8, h);
        for (let y = 0; y < h; y += 22) {
          ctx.fillStyle = 'rgba(26,24,22,0.45)';
          ctx.fillRect(28, y, 10, 6);
          ctx.fillRect(w - 38, y, 10, 6);
          if (y % 44 === 0) {
            ctx.fillStyle = 'rgba(255,204,64,0.92)';
            ctx.fillRect(w / 2 - 2, y + 6, 4, 5); // reflective median botts dot
          }
        }
      } else {
        ctx.fillRect(0, h / 2 - 15, w, 8);
        ctx.fillRect(0, h / 2 + 7, w, 8);
        for (let x = 0; x < w; x += 22) {
          ctx.fillStyle = 'rgba(26,24,22,0.45)';
          ctx.fillRect(x, 28, 6, 10);
          ctx.fillRect(x, h - 38, 6, 10);
          if (x % 44 === 0) {
            ctx.fillStyle = 'rgba(255,204,64,0.92)';
            ctx.fillRect(x + 6, h / 2 - 2, 5, 4);
          }
        }
      }
      // Subtle high-speed rubber streaks
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = 'rgba(20,21,24,0.18)';
        if (vertical) ctx.fillRect(72 + rnd() * (w - 144), 0, 8 + rnd() * 14, h);
        else ctx.fillRect(0, 72 + rnd() * (h - 144), w, 8 + rnd() * 14);
      }

      const map = new T.CanvasTexture(c);
      map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.set(repeatX, repeatY);
      map.encoding = T.sRGBEncoding; map.anisotropy = defaultAniso;

      const normalMap = base.normalMap.clone();
      normalMap.wrapS = normalMap.wrapT = T.RepeatWrapping; normalMap.repeat.set(repeatX, repeatY);
      normalMap.needsUpdate = true;
      const roughnessMap = base.roughnessMap.clone();
      roughnessMap.wrapS = roughnessMap.wrapT = T.RepeatWrapping; roughnessMap.repeat.set(repeatX, repeatY);
      roughnessMap.needsUpdate = true;
      return (cache[k] = { map, normalMap, roughnessMap });
    },

    intersectionPBR() {
      if (cache.intpbr) return cache.intpbr;
      const base = Textures.asphaltPBR(1, 1, false);
      const w = 512, h = 512;
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      ctx.drawImage(base.map.image, 0, 0, w, h);
      // Clean textured weathered asphalt center covering center stripes
      const rnd = prng(4421);
      ctx.fillStyle = '#42403d';
      ctx.fillRect(58, 58, w - 116, h - 116);
      for (let i = 0; i < 9500; i++) {
        const v = 54 + Math.floor(rnd() * 34);
        ctx.fillStyle = rgba(v + 2, v, v - 2, 0.88);
        ctx.fillRect(56 + rnd() * (w - 112), 56 + rnd() * (h - 112), 4 + rnd() * 4, 4 + rnd() * 4);
      }
      // Subtle worn turning-tire skid arcs + oil stains
      ctx.strokeStyle = 'rgba(24,24,26,0.34)';
      ctx.lineWidth = 22;
      ctx.beginPath(); ctx.arc(w / 2, h / 2, 134, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(18,18,20,0.22)';
      ctx.lineWidth = 16;
      for (const [cx, cy] of [[0,0],[w,0],[0,h],[w,h]]) {
        ctx.beginPath(); ctx.arc(cx, cy, 185, 0, Math.PI * 2); ctx.stroke();
      }
      // Center manhole cover
      ctx.fillStyle = '#36373b'; ctx.strokeStyle = '#1b1c1f'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(w / 2, h / 2, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Crisp worn GTA SA stop bars & zebra crosswalks on all 4 approaches!
      const stripe = (x, y, sw, sh) => {
        ctx.fillStyle = 'rgba(236,232,222,0.88)';
        ctx.fillRect(x, y, sw, sh);
        for (let k = 0; k < 10; k++) {
          ctx.fillStyle = 'rgba(58,56,52,0.42)';
          ctx.fillRect(x + rnd() * sw, y + rnd() * sh, 3 + rnd() * 5, 3 + rnd() * 5);
        }
      };
      // Stop bars
      stripe(26, 70, w - 52, 9);
      stripe(26, h - 79, w - 52, 9);
      stripe(70, 26, 9, h - 52);
      stripe(w - 79, 26, 9, h - 52);
      // Crosswalk bars
      for (let i = 58; i < w - 58; i += 44) {
        stripe(i, 10, 24, 52);
        stripe(i, h - 62, 24, 52);
        stripe(10, i, 52, 24);
        stripe(w - 62, i, 52, 24);
      }
      const map = new T.CanvasTexture(c);
      map.encoding = T.sRGBEncoding; map.anisotropy = defaultAniso;
      return (cache.intpbr = { map, normalMap: base.normalMap, roughnessMap: base.roughnessMap });
    },

    // Concrete Sidewalk PBR (expansion joints baked in BOTH diffuse & normalMap!)
    sidewalkPBR(rx = 4, ry = 4) {
      const k = `swpbr_${rx}_${ry}`;
      if (cache[k]) return cache[k];
      const w = 256, h = 256;
      const hArr = new Float32Array(w * h);
      const mapC = document.createElement('canvas'); mapC.width = w; mapC.height = h;
      const mctx = mapC.getContext('2d');
      const img = mctx.createImageData(w, h);
      const grid = 4, step = w / grid;

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const u = x / w, v = y / h;
          const n = tileFBM(u, v, 8, 3, 211);
          const seamX = Math.min(x % step, step - (x % step));
          const seamY = Math.min(y % step, step - (y % step));
          const isSeam = seamX < 2.2 || seamY < 2.2;
          const cellVar = (pHash(Math.floor(x / step), Math.floor(y / step), 16, 44) - 0.5) * 18;
          const hv = isSeam ? 0.12 : 0.45 + n * 0.45;
          hArr[y * w + x] = hv;

          const base = isSeam ? 78 : 136 + cellVar + (n - 0.5) * 26;
          const idx = (y * w + x) * 4;
          img.data[idx]     = Math.min(255, base + 3);
          img.data[idx + 1] = Math.min(255, base);
          img.data[idx + 2] = Math.min(255, base - 7);
          img.data[idx + 3] = 255;
        }
      }
      mctx.putImageData(img, 0, 0);
      const map = new T.CanvasTexture(mapC);
      map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.set(rx, ry);
      map.encoding = T.sRGBEncoding; map.anisotropy = defaultAniso;
      const normalMap = normalFromHeight(hArr, w, h, 3.0, rx, ry);
      return (cache[k] = { map, normalMap });
    },

    // Realistic weathered Los Santos concrete curb with gutter grime & bevel highlight
    curbConcrete(rx = 6) {
      const k = `curbc_${rx}`;
      if (cache[k]) return cache[k];
      return (cache[k] = makeCanvas(128, 32, (ctx, w, h) => {
        ctx.fillStyle = '#9a9386'; ctx.fillRect(0, 0, w, h);
        const rnd = prng(808);
        for (let i = 0; i < 550; i++) {
          const d = (rnd() - 0.5) * 34;
          ctx.fillStyle = rgba(146 + d, 140 + d, 128 + d, 0.52);
          ctx.fillRect(rnd() * w, rnd() * h, 3, 2);
        }
        // Subtle sunlit top bevel highlight
        ctx.fillStyle = 'rgba(222,216,204,0.48)';
        ctx.fillRect(0, 0, w, 3);
        // Weathered ochre curb edge accent (GTA SA style!)
        ctx.fillStyle = 'rgba(196,154,58,0.52)';
        ctx.fillRect(0, 3, w, 6);
        // Dark concrete seam & street gutter grime at base
        ctx.fillStyle = 'rgba(28,25,21,0.58)';
        ctx.fillRect(0, h - 8, w, 8);
        ctx.fillStyle = 'rgba(42,38,34,0.55)';
        ctx.fillRect(62, 0, 2, h);
        ctx.fillRect(0, 0, 1, h);
      }, rx, 1));
    },

    // Sun-baked realistic urban grass/soil PBR (muted olive, NOT cartoon green!)
    grassPBR(rx = 28, ry = 28) {
      const k = `grpbr_${rx}_${ry}`;
      if (cache[k]) return cache[k];
      const w = 256, h = 256;
      const hArr = new Float32Array(w * h);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      const img = ctx.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const u = x / w, v = y / h;
          const m = tileFBM(u, v, 4, 3, 701);
          const f = tileFBM(u, v, 24, 2, 733);
          const dry = Math.max(0, Math.min(1, (m - 0.42) * 2.4));
          hArr[y * w + x] = f * 0.65 + m * 0.35;
          const r = 68 + dry * 48 + (f - 0.5) * 22;
          const g = 79 + dry * 22 + (f - 0.5) * 26;
          const b = 46 + dry * 16 + (f - 0.5) * 14;
          const idx = (y * w + x) * 4;
          img.data[idx] = r; img.data[idx + 1] = g; img.data[idx + 2] = b; img.data[idx + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      const map = new T.CanvasTexture(c);
      map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.set(rx, ry);
      map.encoding = T.sRGBEncoding; map.anisotropy = defaultAniso;
      const normalMap = normalFromHeight(hArr, w, h, 2.0, rx, ry);
      return (cache[k] = { map, normalMap });
    },

    // Full Architectural Facade PBR Set: diffuse + Sobel normalMap + roughnessMap + emissiveMap!
    buildingFacadePBR(baseHex = 0xbfb2a0, winCols = 4, winRows = 4, style = 'stucco') {
      const k = `bfpbr_${baseHex}_${winCols}_${winRows}_${style}`;
      if (cache[k]) return cache[k];
      const [r, g, b] = hexToRgb(baseHex);
      const rnd = prng(baseHex ^ (winCols * 97 + winRows * 31));
      const w = 512, h = 512;

      const difC = document.createElement('canvas'); difC.width = w; difC.height = h;
      const ctx = difC.getContext('2d');
      const emiC = document.createElement('canvas'); emiC.width = w; emiC.height = h;
      const ectx = emiC.getContext('2d'); ectx.fillStyle = '#000'; ectx.fillRect(0, 0, w, h);
      const rghC = document.createElement('canvas'); rghC.width = w; rghC.height = h;
      const rctx = rghC.getContext('2d'); rctx.fillStyle = '#d4d4d4'; rctx.fillRect(0, 0, w, h);
      const hArr = new Float32Array(w * h); hArr.fill(0.55);

      ctx.fillStyle = rgba(r, g, b);
      ctx.fillRect(0, 0, w, h);

      // Base stucco/brick/heritage/concrete micro-texture
      if (style === 'heritage') {
        const rows = 24, cols = 8, rh = h / rows, cw = w / cols;
        for (let row = 0; row < rows; row++) {
          for (let col = 0; col < cols; col++) {
            const d = (rnd() - 0.5) * 24;
            ctx.fillStyle = rgba(r + d + 6, g + d, b + d - 6);
            ctx.fillRect(col * cw + 2, row * rh + 2, cw - 4, rh - 4);
          }
        }
        // Subtle Victorian stone belt moldings
        ctx.fillStyle = rgba(r - 36, g - 34, b - 28);
        for (let py = 0; py < h; py += 128) ctx.fillRect(0, py, w, 8);
      } else if (style === 'brick') {
        const rows = 36, cols = 12, rh = h / rows, cw = w / cols;
        for (let row = 0; row < rows; row++) {
          const off = (row % 2) * cw * 0.5;
          for (let col = -1; col <= cols; col++) {
            const d = (rnd() - 0.5) * 34;
            ctx.fillStyle = rgba(r + d, g + d * 0.75, b + d * 0.65);
            ctx.fillRect(col * cw + off + 1.5, row * rh + 1.5, cw - 3, rh - 3);
          }
        }
        ctx.fillStyle = 'rgba(28,24,22,0.35)';
        for (let row = 0; row < rows; row++) ctx.fillRect(0, row * rh, w, 1.5);
      } else {
        for (let i = 0; i < 4800; i++) {
          const d = (rnd() - 0.5) * 28;
          ctx.fillStyle = rgba(r + d, g + d, b + d, 0.28);
          ctx.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 6, 2 + rnd() * 3);
        }
        if (style === 'modern') {
          ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 2;
          for (let px = 64; px < w; px += 64) { ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, h); ctx.stroke(); }
        }
      }

      // Weathering rainwater drip streaks from cornice
      for (let i = 0; i < 36; i++) {
        const dx = rnd() * w;
        const dg = ctx.createLinearGradient(dx, 0, dx, h * 0.68);
        dg.addColorStop(0, 'rgba(20,16,14,0.24)'); dg.addColorStop(1, 'rgba(20,16,14,0)');
        ctx.fillStyle = dg; ctx.fillRect(dx, 0, 5 + rnd() * 14, h * 0.68);
      }

      const topPad = 24, groundH = h * 0.22;
      const fh = (h - groundH - topPad) / winRows;
      for (let row = 0; row < winRows; row++) {
        const y = topPad + row * fh;
        // Ledge shadow & highlight
        ctx.fillStyle = 'rgba(0,0,0,0.36)'; ctx.fillRect(0, y + fh - 11, w, 6);
        ctx.fillStyle = 'rgba(255,250,242,0.14)'; ctx.fillRect(0, y + fh - 15, w, 4);

        const padX = w / (winCols + 0.65);
        for (let col = 0; col < winCols; col++) {
          const wx = padX * (col + 0.32);
          const ww = Math.min(72, padX * 0.62);
          const wh = Math.min(74, fh * 0.64);
          // Carve recessed window opening in heightfield for realistic normalMap bevel!
          const ix0 = Math.max(0, Math.floor(wx)), ix1 = Math.min(w, Math.floor(wx + ww));
          const iy0 = Math.max(0, Math.floor(y + 10)), iy1 = Math.min(h, Math.floor(y + 10 + wh));
          for (let yy = iy0; yy < iy1; yy++) for (let xx = ix0; xx < ix1; xx++) hArr[yy * w + xx] = 0.08;

          // Deep recessed shadow frame
          ctx.fillStyle = 'rgba(14,14,18,0.94)';
          if (style === 'heritage') {
            ctx.beginPath();
            ctx.moveTo(wx - 4, y + wh + 14);
            ctx.lineTo(wx - 4, y + 26);
            ctx.quadraticCurveTo(wx + ww / 2, y - 6, wx + ww + 4, y + 26);
            ctx.lineTo(wx + ww + 4, y + wh + 14);
            ctx.closePath(); ctx.fill();
            ctx.strokeStyle = rgba(r + 30, g + 24, b + 16); ctx.lineWidth = 4; ctx.stroke();
          } else {
            ctx.fillRect(wx - 4, y + 6, ww + 8, wh + 8);
          }
          // Glossy low roughness on glass panes!
          rctx.fillStyle = '#242424';
          rctx.fillRect(wx, y + 10, ww, wh);

          const lit = rnd() > 0.56;
          const wg = ctx.createLinearGradient(wx, y + 10, wx + ww, y + 10 + wh);
          if (lit) {
            wg.addColorStop(0, '#c7a46d'); wg.addColorStop(0.55, '#6e522d'); wg.addColorStop(1, '#241a10');
            ectx.fillStyle = rnd() > 0.3 ? '#ffcb74' : '#b7d7f0';
            ectx.fillRect(wx + 2, y + 12, ww - 4, wh - 4);
            ectx.fillStyle = 'rgba(0,0,0,0.8)';
            ectx.fillRect(wx + ww * 0.48, y + 10, 3, wh);
            ectx.fillRect(wx, y + 10 + wh * 0.54, ww, 3);
          } else {
            // Subtle sky/dark-room realistic reflection (no bright cyan toy glass!)
            wg.addColorStop(0, '#5a6f82'); wg.addColorStop(0.32, '#222d38'); wg.addColorStop(1, '#0e1318');
          }
          ctx.fillStyle = wg; ctx.fillRect(wx, y + 10, ww, wh);
          // Interior venetian blinds / drapery
          if (rnd() > 0.35) {
            ctx.fillStyle = 'rgba(210,204,192,0.18)';
            ctx.fillRect(wx, y + 10, ww, wh * (0.18 + rnd() * 0.3));
          }
          // Crisp mullions + exterior AC bracket box
          ctx.fillStyle = 'rgba(20,22,26,0.9)';
          ctx.fillRect(wx + ww * 0.48, y + 10, 3, wh);
          ctx.fillRect(wx, y + 10 + wh * 0.54, ww, 3);
          if (rnd() > 0.72) {
            ctx.fillStyle = '#a4a7aa'; ctx.fillRect(wx + ww * 0.55, y + wh - 8, 18, 14);
            ctx.fillStyle = '#25272b'; ctx.beginPath(); ctx.arc(wx + ww * 0.55 + 7, y + wh - 1, 5, 0, Math.PI * 2); ctx.fill();
          }
          // Concrete sill
          ctx.fillStyle = rgba(r - 40, g - 40, b - 34);
          ctx.fillRect(wx - 6, y + 10 + wh, ww + 12, 8);
        }
      }

      // Commercial ground floor storefronts & corrugated shutters
      const gy = h - groundH;
      ctx.fillStyle = 'rgba(18,16,15,0.9)'; ctx.fillRect(0, gy, w, 10);
      const bays = Math.max(2, winCols - 1), bw = w / bays;
      for (let i = 0; i < bays; i++) {
        const bx = i * bw + 14, bww = bw - 28;
        ctx.fillStyle = i % 2 === 0 ? '#40444a' : '#181d24';
        ctx.fillRect(bx, gy + 16, bww, groundH - 16);
        if (i % 2 === 0) {
          ctx.fillStyle = 'rgba(0,0,0,0.36)';
          for (let sy = gy + 22; sy < h; sy += 8) ctx.fillRect(bx, sy, bww, 3);
        } else {
          rctx.fillStyle = '#1e1e1e'; rctx.fillRect(bx + 6, gy + 22, bww - 12, groundH - 30);
          const sg = ctx.createLinearGradient(bx, gy + 16, bx, h);
          sg.addColorStop(0, '#30414d'); sg.addColorStop(0.55, '#a8844c'); sg.addColorStop(1, '#261b12');
          ctx.fillStyle = sg; ctx.fillRect(bx + 6, gy + 22, bww - 12, groundH - 30);
          ectx.fillStyle = '#ffd080'; ectx.fillRect(bx + 8, gy + 24, bww - 16, groundH - 36);
        }
      }
      // Sidewalk splash & dust grime gradient at base
      const dg = ctx.createLinearGradient(0, h - 78, 0, h);
      dg.addColorStop(0, 'rgba(16,14,12,0)'); dg.addColorStop(1, 'rgba(12,10,9,0.68)');
      ctx.fillStyle = dg; ctx.fillRect(0, h - 78, w, 78);

      const map = new T.CanvasTexture(difC); map.encoding = T.sRGBEncoding; map.anisotropy = defaultAniso;
      const emissiveMap = new T.CanvasTexture(emiC); emissiveMap.encoding = T.sRGBEncoding;
      const roughnessMap = new T.CanvasTexture(rghC); roughnessMap.anisotropy = defaultAniso;
      const normalMap = normalFromHeight(hArr, w, h, 3.2, 1, 1);
      return (cache[k] = { map, emissiveMap, roughnessMap, normalMap });
    },

    // TRUE alpha-cutout palm frond branch texture (replaces flat box strips!)
    palmFrondAlpha() {
      if (cache.palmFrond) return cache.palmFrond;
      const c = document.createElement('canvas'); c.width = 256; c.height = 512;
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, 256, 512);
      // Central woody rachis spine
      ctx.strokeStyle = '#4c572b'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(128, 512); ctx.lineTo(128, 12); ctx.stroke();
      // 26 individual tapered leaflets per side
      const rnd = prng(552);
      for (let i = 0; i < 26; i++) {
        const t = i / 25;
        const y = 490 - t * 465;
        const len = Math.sin(Math.pow(t, 0.72) * Math.PI) * 116 + 18;
        for (const s of [-1, 1]) {
          const g = 74 + Math.floor((rnd() - 0.3) * 32 + t * 20);
          ctx.fillStyle = rgba(g * 0.65, g, g * 0.42, 0.98);
          ctx.beginPath();
          ctx.moveTo(128, y + 6);
          ctx.quadraticCurveTo(128 + s * len * 0.55, y - 16, 128 + s * len, y - 42 - t * 14);
          ctx.quadraticCurveTo(128 + s * len * 0.55, y - 2, 128, y - 5);
          ctx.closePath(); ctx.fill();
        }
      }
      const tex = new T.CanvasTexture(c);
      tex.encoding = T.sRGBEncoding; tex.anisotropy = defaultAniso;
      return (cache.palmFrond = tex);
    },

    // TRUE alpha-cutout banyan/neem leafy twig cluster (replaces cartoon sphere blobs!)
    leafClusterAlpha() {
      if (cache.leafCluster) return cache.leafCluster;
      const c = document.createElement('canvas'); c.width = 256; c.height = 256;
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, 256, 256);
      const rnd = prng(9912);
      // Small woody twigs
      ctx.strokeStyle = '#3b2e20'; ctx.lineWidth = 4;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        ctx.beginPath(); ctx.moveTo(128, 128);
        ctx.lineTo(128 + Math.cos(a) * 84, 128 + Math.sin(a) * 84);
        ctx.stroke();
      }
      // 75 overlapping pointed organic leaves
      for (let i = 0; i < 75; i++) {
        const rad = Math.sqrt(rnd()) * 98;
        const a = rnd() * Math.PI * 2;
        const lx = 128 + Math.cos(a) * rad, ly = 128 + Math.sin(a) * rad;
        const rot = rnd() * Math.PI * 2;
        const lw = 16 + rnd() * 14, lh = 9 + rnd() * 7;
        const shade = 52 + Math.floor(rnd() * 44) - (rad < 38 ? 14 : 0);
        ctx.save(); ctx.translate(lx, ly); ctx.rotate(rot);
        ctx.fillStyle = rgba(shade * 0.72, shade * 1.05, shade * 0.46, 0.99);
        ctx.beginPath(); ctx.ellipse(0, 0, lw, lh, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = rgba(shade * 0.45, shade * 0.7, shade * 0.3, 0.5); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(-lw * 0.7, 0); ctx.lineTo(lw * 0.7, 0); ctx.stroke();
        ctx.restore();
      }
      const tex = new T.CanvasTexture(c);
      tex.encoding = T.sRGBEncoding; tex.anisotropy = defaultAniso;
      return (cache.leafCluster = tex);
    },

    // Realistic Fibrous Tree Bark PBR
    barkPBR() {
      if (cache.barkpbr) return cache.barkpbr;
      const w = 128, h = 256;
      const hArr = new Float32Array(w * h);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      const img = ctx.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const u = x / w, v = y / h;
          const fissure = tileFBM(u, v, 8, 3, 511);
          const ring = 0.5 + 0.5 * Math.sin(v * Math.PI * 16 + fissure * 2.5);
          const hv = fissure * 0.7 + ring * 0.3;
          hArr[y * w + x] = hv;
          const idx = (y * w + x) * 4;
          img.data[idx]     = 66 + hv * 42;
          img.data[idx + 1] = 52 + hv * 32;
          img.data[idx + 2] = 39 + hv * 24;
          img.data[idx + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      const map = new T.CanvasTexture(c);
      map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.set(1, 3);
      map.encoding = T.sRGBEncoding; map.anisotropy = defaultAniso;
      const normalMap = normalFromHeight(hArr, w, h, 3.6, 1, 3);
      return (cache.barkpbr = { map, normalMap });
    },

    tireTreadPBR() {
      if (cache.tirepbr) return cache.tirepbr;
      const w = 128, h = 64;
      const hArr = new Float32Array(w * h);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#18191c'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#090a0c';
      for (let x = 0; x < w; x += 12) {
        ctx.fillRect(x, 0, 4, h * 0.4);
        ctx.fillRect(x + 6, h * 0.6, 4, h * 0.4);
      }
      ctx.fillRect(0, h * 0.47, w, 4);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const groove = ((x % 12 < 4 && y < h * 0.4) || ((x + 6) % 12 < 4 && y > h * 0.6) || Math.abs(y - h * 0.49) < 2);
        hArr[y * w + x] = groove ? 0.1 : 0.85;
      }
      const map = new T.CanvasTexture(c);
      map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.set(3, 1); map.encoding = T.sRGBEncoding;
      const normalMap = normalFromHeight(hArr, w, h, 3.2, 3, 1);
      return (cache.tirepbr = { map, normalMap });
    },

    // Realistic weathered shop sign (desaturated grounded print, NOT glowing neon cartoons)
    shopSign(title, bgHex = '#5c231c', textHex = '#efe4c8', sub = '') {
      const k = `sign_${title}_${bgHex}`;
      if (cache[k]) return cache[k];
      return (cache[k] = makeCanvas(512, 112, (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, bgHex); g.addColorStop(1, '#141211');
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(218,186,112,0.82)'; ctx.lineWidth = 5;
        ctx.strokeRect(5, 5, w - 10, h - 10);
        // Subtle weathered grime overlay
        const rnd = prng(title.length * 91);
        for (let i = 0; i < 160; i++) {
          ctx.fillStyle = 'rgba(0,0,0,0.08)';
          ctx.fillRect(rnd() * w, rnd() * h, 14, 4);
        }
        ctx.fillStyle = textHex; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = 'bold 46px Impact, Arial, sans-serif';
        ctx.fillText(title, w / 2, sub ? h * 0.41 : h * 0.53);
        if (sub) {
          ctx.font = 'bold 21px Arial, sans-serif'; ctx.fillStyle = '#ddd4c0';
          ctx.fillText(sub, w / 2, h * 0.77);
        }
      }));
    },

    roadSign(title, sub = '', bgHex = '#1a4f38') {
      const k = `rsign_${title}_${sub}`;
      if (cache[k]) return cache[k];
      return (cache[k] = makeCanvas(512, 128, (ctx, w, h) => {
        ctx.fillStyle = bgHex; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#e6e6e0'; ctx.lineWidth = 7; ctx.strokeRect(8, 8, w - 16, h - 16);
        ctx.fillStyle = '#f2f2ec'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = 'bold 42px Arial, sans-serif'; ctx.fillText(title, w / 2, sub ? h * 0.38 : h * 0.5);
        if (sub) { ctx.font = 'bold 24px Arial, sans-serif'; ctx.fillStyle = '#e5cf8e'; ctx.fillText(sub, w / 2, h * 0.72); }
      }));
    },

    licensePlate(code = 'DN 01 AG 26') {
      const k = `plate_${code}`;
      if (cache[k]) return cache[k];
      return (cache[k] = makeCanvas(128, 36, (ctx, w, h) => {
        ctx.fillStyle = '#e2c058'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#181818'; ctx.lineWidth = 3; ctx.strokeRect(2, 2, w - 4, h - 4);
        ctx.fillStyle = '#1a3870'; ctx.fillRect(4, 4, 14, h - 8);
        ctx.fillStyle = '#141414'; ctx.font = 'bold 17px monospace';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(code, w / 2 + 6, h / 2 + 1);
      }));
    },

    clockFace() {
      if (cache.clockFace) return cache.clockFace;
      return (cache.clockFace = makeCanvas(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#efe5ca'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#25201a'; ctx.lineWidth = 10;
        ctx.beginPath(); ctx.arc(128, 128, 114, 0, Math.PI * 2); ctx.stroke();
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          ctx.strokeStyle = '#1e1913'; ctx.lineWidth = i % 3 === 0 ? 8 : 4;
          ctx.beginPath();
          ctx.moveTo(128 + Math.sin(a) * 86, 128 - Math.cos(a) * 86);
          ctx.lineTo(128 + Math.sin(a) * 102, 128 - Math.cos(a) * 102);
          ctx.stroke();
        }
        ctx.strokeStyle = '#141210'; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.moveTo(128, 128); ctx.lineTo(128, 66); ctx.stroke();
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(128, 128); ctx.lineTo(176, 146); ctx.stroke();
      }));
    },

    brick(hex = 0x7b4736, rx = 2, ry = 2) {
      const k = `brick_${hex}_${rx}_${ry}`;
      if (cache[k]) return cache[k];
      const [r, g, b] = hexToRgb(hex);
      const rnd = prng(hex ^ 0x412);
      return (cache[k] = makeCanvas(256, 256, (ctx, w, h) => {
        ctx.fillStyle = rgba(r - 42, g - 36, b - 32); ctx.fillRect(0, 0, w, h);
        const rows = 12, cols = 6, rh = h / rows, cw = w / cols;
        for (let row = 0; row < rows; row++) {
          const off = (row % 2) * (cw * 0.5);
          for (let col = -1; col <= cols; col++) {
            const v = (rnd() - 0.5) * 32;
            ctx.fillStyle = rgba(r + v, g + v * 0.8, b + v * 0.7);
            ctx.fillRect(col * cw + off + 1.5, row * rh + 1.5, cw - 3, rh - 3);
          }
        }
      }, rx, ry));
    },

    // High-resolution CJ-style realistic sculpted face texture (512x256, zero blocky rectangles!)
    cjFace(skinHex = 0x6b432b, beard = true) {
      const k = `cjface_${skinHex}_${beard ? 1 : 0}`;
      if (cache[k]) return cache[k];
      const [r, g, b] = hexToRgb(skinHex);
      return (cache[k] = makeCanvas(512, 256, (ctx, w, h) => {
        // Warm rich skin base with natural vertical & cheekbone light gradient
        ctx.fillStyle = rgba(r, g, b);
        ctx.fillRect(0, 0, w, h);
        const faceShade = ctx.createRadialGradient(w * 0.5, h * 0.52, 20, w * 0.5, h * 0.52, 190);
        faceShade.addColorStop(0, rgba(r + 22, g + 16, b + 12, 0.55));
        faceShade.addColorStop(0.55, rgba(r, g, b, 0));
        faceShade.addColorStop(1, rgba(r - 38, g - 28, b - 20, 0.72));
        ctx.fillStyle = faceShade;
        ctx.fillRect(0, 0, w, h);

        // Crisp close-cropped fade haircut wrap on top & back of skull (high contrast!)
        ctx.fillStyle = '#120d0a';
        ctx.fillRect(0, 0, w, 66);
        const fade = ctx.createLinearGradient(0, 62, 0, 90);
        fade.addColorStop(0, 'rgba(18,13,10,0.92)');
        fade.addColorStop(1, 'rgba(18,13,10,0)');
        ctx.fillStyle = fade;
        ctx.fillRect(0, 62, w, 28);
        // Back-of-head hairline fade (edges x=0..112, x=400..512)
        ctx.fillStyle = '#130e0b';
        ctx.fillRect(0, 0, 112, 174);
        ctx.fillRect(w - 112, 0, 112, 174);
        const sideFade = ctx.createLinearGradient(108, 0, 146, 0);
        sideFade.addColorStop(0, 'rgba(18,13,10,0.88)');
        sideFade.addColorStop(1, 'rgba(18,13,10,0)');
        ctx.fillStyle = sideFade; ctx.fillRect(108, 0, 38, 174);
        const sideFadeR = ctx.createLinearGradient(w - 108, 0, w - 146, 0);
        sideFadeR.addColorStop(0, 'rgba(18,13,10,0.88)');
        sideFadeR.addColorStop(1, 'rgba(18,13,10,0)');
        ctx.fillStyle = sideFadeR; ctx.fillRect(w - 146, 0, 38, 174);

        // Soft orbital eye-socket depth shading (pairs seamlessly with REAL 3D eyes & eyebrows!)
        for (const ex of [214, 298]) {
          const sock = ctx.createRadialGradient(ex, 118, 6, ex, 118, 32);
          sock.addColorStop(0, rgba(r - 36, g - 26, b - 20, 0.42));
          sock.addColorStop(1, rgba(r - 32, g - 24, b - 18, 0));
          ctx.fillStyle = sock; ctx.fillRect(ex - 34, 86, 68, 64);
        }

        // Subtle cheekbone & temple warm contour
        for (const cxp of [190, 322]) {
          const chGlow = ctx.createRadialGradient(cxp, 146, 4, cxp, 146, 36);
          chGlow.addColorStop(0, rgba(r + 22, g + 14, b + 10, 0.25));
          chGlow.addColorStop(1, rgba(r, g, b, 0));
          ctx.fillStyle = chGlow; ctx.fillRect(cxp - 38, 108, 76, 76);
        }

        // Forehead & nose bridge specular warmth
        const nGlow = ctx.createLinearGradient(256, 102, 256, 152);
        nGlow.addColorStop(0, rgba(r + 24, g + 18, b + 12, 0.24));
        nGlow.addColorStop(1, rgba(r + 32, g + 22, b + 16, 0.34));
        ctx.fillStyle = nGlow;
        ctx.fillRect(249, 102, 14, 48);
        const fGlow = ctx.createRadialGradient(256, 78, 8, 256, 78, 48);
        fGlow.addColorStop(0, rgba(r + 28, g + 20, b + 14, 0.26));
        fGlow.addColorStop(1, rgba(r, g, b, 0));
        ctx.fillStyle = fGlow; ctx.fillRect(200, 30, 112, 92);

        // Soft jawline stubble shadow (3D mustache & goatee sit cleanly on top!)
        if (beard) {
          const stub = ctx.createLinearGradient(0, 168, 0, 232);
          stub.addColorStop(0, 'rgba(20,14,10,0)');
          stub.addColorStop(0.55, 'rgba(20,14,10,0.22)');
          stub.addColorStop(1, 'rgba(20,14,10,0.34)');
          ctx.fillStyle = stub;
          ctx.fillRect(178, 168, 156, 64);
        }
      }));
    },

    // Iconic CJ crisp white ribbed cotton tank top / vest (with realistic vertical ribs & chest folds!)
    cjTankTop(hex = 0xf0eee8) {
      const k = `cjtank_${hex}`;
      if (cache[k]) return cache[k];
      const [r, g, b] = hexToRgb(hex);
      const rnd = prng(515);
      return (cache[k] = makeCanvas(256, 256, (ctx, w, h) => {
        ctx.fillStyle = rgba(r, g, b);
        ctx.fillRect(0, 0, w, h);
        // Fine vertical athletic ribbing
        for (let x = 0; x < w; x += 4) {
          ctx.fillStyle = x % 8 === 0 ? 'rgba(0,0,0,0.065)' : 'rgba(255,255,255,0.22)';
          ctx.fillRect(x, 0, 2, h);
        }
        // Subtle natural fabric folds & pec/abs contour shading
        const pec = ctx.createRadialGradient(w * 0.25, h * 0.42, 6, w * 0.25, h * 0.42, 64);
        pec.addColorStop(0, 'rgba(0,0,0,0.0)'); pec.addColorStop(1, 'rgba(0,0,0,0.16)');
        ctx.fillStyle = pec; ctx.fillRect(0, 0, w, h);
        const crease = ctx.createLinearGradient(0, h * 0.65, 0, h);
        crease.addColorStop(0, 'rgba(0,0,0,0)'); crease.addColorStop(1, 'rgba(0,0,0,0.22)');
        ctx.fillStyle = crease; ctx.fillRect(0, h * 0.65, w, h * 0.35);
        for (let i = 0; i < 420; i++) {
          ctx.fillStyle = 'rgba(0,0,0,0.03)';
          ctx.fillRect(rnd() * w, rnd() * h, 18, 2);
        }
        // Double-stitched lower hem
        ctx.fillStyle = 'rgba(0,0,0,0.14)'; ctx.fillRect(0, h - 10, w, 2);
      }));
    },

    // Realistic dark blue baggy denim jeans texture (woven twill, pocket stitches, knee creases!)
    denimJeans(hex = 0x243b59) {
      const k = `denim_${hex}`;
      if (cache[k]) return cache[k];
      const [r, g, b] = hexToRgb(hex);
      const rnd = prng(212);
      return (cache[k] = makeCanvas(256, 256, (ctx, w, h) => {
        ctx.fillStyle = rgba(r, g, b);
        ctx.fillRect(0, 0, w, h);
        // Diagonal twill denim grain
        ctx.strokeStyle = 'rgba(255,255,255,0.045)'; ctx.lineWidth = 1;
        for (let i = -h; i < w + h; i += 4) {
          ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + h, h); ctx.stroke();
        }
        for (let i = 0; i < 2400; i++) {
          const d = (rnd() - 0.5) * 26;
          ctx.fillStyle = rgba(r + d, g + d, b + d, 0.35);
          ctx.fillRect(rnd() * w, rnd() * h, 2, 4);
        }
        // Subtle worn stone-wash fade across front thighs/knees
        const wash = ctx.createRadialGradient(w * 0.5, h * 0.45, 16, w * 0.5, h * 0.45, 96);
        wash.addColorStop(0, 'rgba(130,165,205,0.22)'); wash.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = wash; ctx.fillRect(0, 0, w, h);
        // Classic amber double-needle outer seam stitch
        ctx.strokeStyle = 'rgba(196,154,74,0.58)'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
        ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(8, h); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(w - 8, 0); ctx.lineTo(w - 8, h); ctx.stroke();
        ctx.setLineDash([]);
      }));
    },

    face(skinHex = 0xa97654, shades = false, beard = true) {
      const k = `face_${skinHex}_${shades ? 1 : 0}_${beard ? 1 : 0}`;
      if (cache[k]) return cache[k];
      const [r, g, b] = hexToRgb(skinHex);
      return (cache[k] = makeCanvas(256, 128, (ctx, w, h) => {
        ctx.fillStyle = rgba(r, g, b); ctx.fillRect(0, 0, w, h);
        const cheek = ctx.createRadialGradient(128, 66, 14, 128, 66, 86);
        cheek.addColorStop(0, rgba(r + 16, g + 10, b + 8, 0.42));
        cheek.addColorStop(1, rgba(r - 40, g - 30, b - 24, 0.55));
        ctx.fillStyle = cheek; ctx.fillRect(0, 0, w, h);
        if (shades) {
          ctx.fillStyle = '#0e1014';
          ctx.fillRect(92, 48, 30, 15); ctx.fillRect(134, 48, 30, 15); ctx.fillRect(122, 51, 12, 4);
          ctx.fillStyle = 'rgba(140,175,205,0.34)';
          ctx.fillRect(95, 50, 10, 5); ctx.fillRect(137, 50, 10, 5);
        } else {
          ctx.fillStyle = '#e8e4dc'; ctx.fillRect(100, 50, 18, 8); ctx.fillRect(138, 50, 18, 8);
          ctx.fillStyle = '#1b1410'; ctx.fillRect(106, 51, 7, 7); ctx.fillRect(143, 51, 7, 7);
          ctx.fillStyle = '#18120e'; ctx.fillRect(98, 43, 22, 4); ctx.fillRect(136, 43, 22, 4);
        }
        ctx.fillStyle = rgba(r - 36, g - 30, b - 26, 0.62); ctx.fillRect(124, 62, 8, 16);
        if (beard) {
          ctx.fillStyle = 'rgba(20,15,12,0.72)'; ctx.fillRect(108, 82, 40, 6); ctx.fillRect(114, 94, 28, 7);
        }
        ctx.fillStyle = rgba(r - 48, g - 48, b - 38); ctx.fillRect(114, 89, 28, 4);
      }));
    },

    cloth(hex = 0x2c425e, stripes = false) {
      const k = `cloth_${hex}_${stripes ? 1 : 0}`;
      if (cache[k]) return cache[k];
      const [r, g, b] = hexToRgb(hex);
      const rnd = prng(hex ^ 77);
      return (cache[k] = makeCanvas(128, 128, (ctx, w, h) => {
        ctx.fillStyle = rgba(r, g, b); ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 1800; i++) {
          const d = (rnd() - 0.5) * 28;
          ctx.fillStyle = rgba(r + d, g + d, b + d, 0.35);
          ctx.fillRect(rnd() * w, rnd() * h, 2, 4);
        }
        if (stripes) {
          ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(0, 0, w, 10);
          ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(w * 0.48, 0, 4, h);
        }
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, 'rgba(255,255,255,0.08)');
        grad.addColorStop(0.5, 'rgba(0,0,0,0.14)');
        grad.addColorStop(1, 'rgba(0,0,0,0.28)');
        ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
      }));
    },

    waterRipple() {
      if (cache.waterRipple) return cache.waterRipple;
      const w = 256, h = 256;
      const hArr = new Float32Array(w * h);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#184459'; ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        hArr[y * w + x] = tileFBM(x / w, y / h, 6, 3, 881);
      }
      const rnd = prng(8191);
      for (let i = 0; i < 240; i++) {
        ctx.fillStyle = rnd() > 0.42 ? 'rgba(185,215,230,0.26)' : 'rgba(6,24,36,0.34)';
        ctx.fillRect(rnd() * w, rnd() * h, 14 + rnd() * 38, 2);
      }
      const map = new T.CanvasTexture(c);
      map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.set(4, 4); map.encoding = T.sRGBEncoding;
      const normalMap = normalFromHeight(hArr, w, h, 2.0, 4, 4);
      return (cache.waterRipple = { map, normalMap });
    },

    awning(hexA = 0x6b2820, hexB = 0xd9d0be) {
      const k = `awning_${hexA}_${hexB}`;
      if (cache[k]) return cache[k];
      const [r1, g1, b1] = hexToRgb(hexA);
      const [r2, g2, b2] = hexToRgb(hexB);
      return (cache[k] = makeCanvas(128, 64, (ctx, w, h) => {
        for (let i = 0; i < 8; i++) {
          ctx.fillStyle = i % 2 === 0 ? rgba(r1, g1, b1) : rgba(r2, g2, b2);
          ctx.fillRect(i * (w / 8), 0, w / 8, h);
        }
        ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(0, h - 10, w, 10);
      }));
    },

    // Realistic weathered terracotta Indian village roof tile PBR
    roofTilePBR(rx = 4, ry = 3) {
      const k = `rtile_${rx}_${ry}`;
      if (cache[k]) return cache[k];
      const w = 256, h = 256;
      const hArr = new Float32Array(w * h);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#4e2418'; ctx.fillRect(0, 0, w, h);
      const rows = 10, cols = 12, rh = h / rows, cw = w / cols;
      const rnd = prng(313);
      for (let r = 0; r < rows; r++) {
        for (let col = 0; col < cols; col++) {
          const x = col * cw, y = r * rh;
          const v = (rnd() - 0.5) * 32;
          const g = ctx.createLinearGradient(x, y, x + cw, y);
          g.addColorStop(0, rgba(102 + v, 44 + v * 0.6, 28 + v * 0.4));
          g.addColorStop(0.5, rgba(154 + v, 72 + v * 0.6, 44 + v * 0.4));
          g.addColorStop(1, rgba(92 + v, 38 + v * 0.5, 24 + v * 0.4));
          ctx.fillStyle = g;
          ctx.fillRect(x + 1, y + 1, cw - 2, rh - 2);
          for (let yy = Math.floor(y); yy < Math.min(h, Math.floor(y + rh)); yy++) {
            for (let xx = Math.floor(x); xx < Math.min(w, Math.floor(x + cw)); xx++) {
              const t = (xx - x) / cw;
              hArr[yy * w + xx] = Math.sin(t * Math.PI) * 0.72 + ((yy - y) / rh) * 0.28;
            }
          }
        }
      }
      const map = new T.CanvasTexture(c);
      map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.set(rx, ry);
      map.encoding = T.sRGBEncoding; map.anisotropy = defaultAniso;
      const normalMap = normalFromHeight(hArr, w, h, 3.0, rx, ry);
      return (cache[k] = { map, normalMap });
    },

    // Organic cobblestone PBR for Indian Village paths
    cobblestonePBR(rx = 10, ry = 2) {
      const k = `cobble_${rx}_${ry}`;
      if (cache[k]) return cache[k];
      const w = 256, h = 256;
      const hArr = new Float32Array(w * h); hArr.fill(0.1);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#5c4c38'; ctx.fillRect(0, 0, w, h);
      const rnd = prng(912);
      for (let row = 0; row < 8; row++) {
        const off = (row % 2) * 16;
        for (let col = -1; col < 9; col++) {
          const sx = col * 32 + off + 4 + rnd() * 3, sy = row * 32 + 4 + rnd() * 3;
          const sw = 24 - rnd() * 4, sh = 24 - rnd() * 4;
          const v = 132 + (rnd() - 0.5) * 38;
          ctx.fillStyle = rgba(v + 8, v, v - 16);
          ctx.beginPath(); ctx.ellipse(sx + sw / 2, sy + sh / 2, sw / 2, sh / 2, 0, 0, Math.PI * 2); ctx.fill();
          for (let yy = Math.max(0, Math.floor(sy)); yy < Math.min(h, Math.floor(sy + sh)); yy++) {
            for (let xx = Math.max(0, Math.floor(sx)); xx < Math.min(w, Math.floor(sx + sw)); xx++) {
              hArr[yy * w + xx] = 0.72 + rnd() * 0.14;
            }
          }
        }
      }
      const map = new T.CanvasTexture(c);
      map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.set(rx, ry);
      map.encoding = T.sRGBEncoding; map.anisotropy = defaultAniso;
      const normalMap = normalFromHeight(hArr, w, h, 3.2, rx, ry);
      return (cache[k] = { map, normalMap });
    },

    // Wind-rippled golden beach sand PBR
    sandPBR(rx = 18, ry = 4) {
      const k = `sand_${rx}_${ry}`;
      if (cache[k]) return cache[k];
      const w = 256, h = 256;
      const hArr = new Float32Array(w * h);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      const img = ctx.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const u = x / w, v = y / h;
          const ripple = 0.5 + 0.5 * Math.sin(v * Math.PI * 14 + tileFBM(u, v, 4, 2, 55) * 3.0);
          const grain = pHash(x, y, 256, 77);
          const hv = ripple * 0.65 + grain * 0.35;
          hArr[y * w + x] = hv;
          const idx = (y * w + x) * 4;
          img.data[idx] = 192 + hv * 32; img.data[idx + 1] = 172 + hv * 28; img.data[idx + 2] = 132 + hv * 24; img.data[idx + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      const map = new T.CanvasTexture(c);
      map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.set(rx, ry);
      map.encoding = T.sRGBEncoding; map.anisotropy = defaultAniso;
      const normalMap = normalFromHeight(hArr, w, h, 2.2, rx, ry);
      return (cache[k] = { map, normalMap });
    },

    // Weathered wooden pier & boardwalk plank PBR
    woodPlankPBR(rx = 2, ry = 14) {
      const k = `wplank_${rx}_${ry}`;
      if (cache[k]) return cache[k];
      const w = 256, h = 256;
      const hArr = new Float32Array(w * h);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#38281c'; ctx.fillRect(0, 0, w, h);
      const planks = 8, ph = h / planks;
      const rnd = prng(404);
      for (let i = 0; i < planks; i++) {
        const y = i * ph, d = (rnd() - 0.5) * 24;
        ctx.fillStyle = rgba(112 + d, 82 + d * 0.8, 56 + d * 0.6);
        ctx.fillRect(0, y + 2, w, ph - 4);
        ctx.fillStyle = 'rgba(0,0,0,0.16)';
        for (let l = 0; l < 6; l++) ctx.fillRect(0, y + 5 + rnd() * (ph - 10), w, 1.5);
        for (let yy = Math.floor(y); yy < Math.min(h, Math.floor(y + ph)); yy++) {
          const seam = (yy - y < 2 || y + ph - yy < 2);
          for (let xx = 0; xx < w; xx++) hArr[yy * w + xx] = seam ? 0.1 : 0.72;
        }
      }
      const map = new T.CanvasTexture(c);
      map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.set(rx, ry);
      map.encoding = T.sRGBEncoding; map.anisotropy = defaultAniso;
      const normalMap = normalFromHeight(hArr, w, h, 3.0, rx, ry);
      return (cache[k] = { map, normalMap });
    },

    // Crisp helipad "H" roof texture for Cyber Hub skyscraper & Resort Island
    helipad() {
      if (cache.helipad) return cache.helipad;
      return (cache.helipad = makeCanvas(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#333840'; ctx.fillRect(0, 0, w, h);
        const rnd = prng(777);
        for (let i = 0; i < 900; i++) {
          const v = 42 + rnd() * 26;
          ctx.fillStyle = rgba(v, v + 2, v + 5, 0.45);
          ctx.fillRect(rnd() * w, rnd() * h, 4, 4);
        }
        ctx.strokeStyle = '#e5b832'; ctx.lineWidth = 10;
        ctx.beginPath(); ctx.arc(128, 128, 102, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#f0f0ea'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(128, 128, 86, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#f2f2ec';
        ctx.fillRect(82, 74, 20, 108);
        ctx.fillRect(154, 74, 20, 108);
        ctx.fillRect(82, 118, 92, 20);
      }));
    },

    // Soft shoreline surf foam texture (animated on Arabian Sea beach!)
    seaFoam() {
      if (cache.seaFoam) return cache.seaFoam;
      return (cache.seaFoam = makeCanvas(256, 64, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        const rnd = prng(3141);
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0.0, 'rgba(245,250,255,0)');
        g.addColorStop(0.28, 'rgba(240,248,255,0.68)');
        g.addColorStop(0.55, 'rgba(218,238,248,0.42)');
        g.addColorStop(1.0, 'rgba(200,230,245,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 65; i++) {
          ctx.fillStyle = 'rgba(255,255,255,0.52)';
          ctx.beginPath();
          ctx.ellipse(rnd() * w, 14 + rnd() * 26, 6 + rnd() * 22, 2 + rnd() * 5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }, 18, 1));
    },

    // Soft vertical streetlamp volumetric light haze sprite
    lampCone() {
      if (cache.lampCone) return cache.lampCone;
      const c = document.createElement('canvas'); c.width = 64; c.height = 128;
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0.0, 'rgba(255,232,175,0.55)');
      g.addColorStop(0.32, 'rgba(255,212,135,0.18)');
      g.addColorStop(1.0, 'rgba(255,195,110,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(26, 0); ctx.lineTo(38, 0); ctx.lineTo(64, 128); ctx.lineTo(0, 128);
      ctx.closePath(); ctx.fill();
      return (cache.lampCone = new T.CanvasTexture(c));
    },

    // Soft sunlit air dust/pollen mote sprite
    dustMote() {
      if (cache.dustMote) return cache.dustMote;
      const c = document.createElement('canvas'); c.width = c.height = 32;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
      g.addColorStop(0.0, 'rgba(255,244,210,0.85)');
      g.addColorStop(0.45, 'rgba(255,226,165,0.28)');
      g.addColorStop(1.0, 'rgba(255,210,140,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 32, 32);
      return (cache.dustMote = new T.CanvasTexture(c));
    },

    // GTA V Storefront Interior Display Window Texture (glowing lit shelves, ceiling LED strips, counter!)
    shopInteriorTex(theme = 'mart') {
      const k = `shopint_${theme}`;
      if (cache[k]) return cache[k];
      return (cache[k] = makeCanvas(256, 128, (ctx, w, h) => {
        const pal = {
          mart:   { bg: '#232830', ceil: '#fff8dc', accent: '#38bdf8', shelf: '#e08d3c' },
          cafe:   { bg: '#2c1f16', ceil: '#ffe4a8', accent: '#d97706', shelf: '#784824' },
          gun:    { bg: '#1e1c1a', ceil: '#ffe9d2', accent: '#ef4444', shelf: '#4c4640' },
          tech:   { bg: '#141e2e', ceil: '#d6f0ff', accent: '#22d3ee', shelf: '#334155' },
          auto:   { bg: '#222428', ceil: '#f5f0e0', accent: '#facc15', shelf: '#52525b' },
          luxury: { bg: '#24201c', ceil: '#fff5d8', accent: '#eab308', shelf: '#a89f91' }
        }[theme] || { bg: '#232830', ceil: '#fff2cc', accent: '#38bdf8', shelf: '#94a3b8' };

        // Warm lit interior gradient (gives convincing 3D room depth behind glass!)
        const bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0.0, pal.bg);
        bg.addColorStop(0.28, '#383430');
        bg.addColorStop(0.75, '#1b1a18');
        bg.addColorStop(1.0, '#121110');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);

        // Glowing recessed ceiling light strips
        ctx.fillStyle = pal.ceil;
        for (let lx = 20; lx < w; lx += 76) {
          ctx.fillRect(lx, 10, 48, 8);
          const lg = ctx.createRadialGradient(lx + 24, 14, 2, lx + 24, 38, 48);
          lg.addColorStop(0, 'rgba(255,244,210,0.45)');
          lg.addColorStop(1, 'rgba(255,244,210,0)');
          ctx.fillStyle = lg; ctx.fillRect(lx - 20, 0, 88, 74);
          ctx.fillStyle = pal.ceil;
        }
        // Back wall accent brand glow bar
        ctx.fillStyle = pal.accent;
        ctx.globalAlpha = 0.85;
        ctx.fillRect(14, 28, w - 28, 6);
        ctx.globalAlpha = 1.0;

        // Display shelves & colorful merchandise silhouettes
        const rnd = prng(theme.charCodeAt(0) * 97 + theme.charCodeAt(1) * 31);
        for (let sy = 44; sy <= 82; sy += 19) {
          ctx.fillStyle = pal.shelf;
          ctx.fillRect(16, sy + 12, w - 32, 3);
          for (let px = 20; px < w - 26; px += 12) {
            const ph = 7 + rnd() * 6;
            const hues = ['#e2e8f0', '#f59e0b', '#38bdf8', '#ef4444', '#4ade80', '#f472b6'];
            ctx.fillStyle = hues[Math.floor(rnd() * hues.length)];
            ctx.fillRect(px, sy + 12 - ph, 7 + rnd() * 3, ph);
          }
        }
        // Front sales counter / glass railing
        ctx.fillStyle = '#18181b';
        ctx.fillRect(0, h - 22, w, 22);
        ctx.fillStyle = pal.accent;
        ctx.globalAlpha = 0.55;
        ctx.fillRect(0, h - 22, w, 3);
        ctx.globalAlpha = 1.0;

        // Vertical glass window mullions + subtle diagonal sky sheen reflection
        ctx.fillStyle = 'rgba(180,220,255,0.10)';
        ctx.beginPath(); ctx.moveTo(40, 0); ctx.lineTo(82, 0); ctx.lineTo(36, h); ctx.lineTo(-4, h); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(155, 0); ctx.lineTo(185, 0); ctx.lineTo(148, h); ctx.lineTo(118, h); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(10,12,16,0.92)';
        ctx.fillRect(0, 0, 6, h); ctx.fillRect(w - 6, 0, 6, h);
        ctx.fillRect(w * 0.5 - 3, 0, 6, h);
        ctx.fillRect(0, 0, w, 6);
      }));
    },

    // Projecting glowing neon blade sign for GTA V-style street shops (dukaan!)
    neonSignTex(text, colorHex = '#38bdf8', bgHex = '#0d1320') {
      const k = `neon_${text}_${colorHex}_${bgHex}`;
      if (cache[k]) return cache[k];
      return (cache[k] = makeCanvas(256, 64, (ctx, w, h) => {
        ctx.fillStyle = bgHex; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = colorHex; ctx.lineWidth = 4; ctx.strokeRect(4, 4, w - 8, h - 8);
        ctx.shadowColor = colorHex; ctx.shadowBlur = 12;
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 28px Impact, Arial Black, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(text, w * 0.5, h * 0.5 + 1);
      }));
    },

    // Giant Highway & Downtown Digital LED Billboard Texture
    billboardTex(title, sub, theme = 'gold') {
      const k = `bb_${title}_${sub}_${theme}`;
      if (cache[k]) return cache[k];
      const pal = {
        gold:   ['#14110b', '#d97706', '#fde047'],
        cyan:   ['#091422', '#0284c7', '#7dd3fc'],
        red:    ['#1d0b0d', '#dc2626', '#fecaca'],
        green:  ['#091c12', '#16a34a', '#bbf7d0'],
        purple: ['#170d24', '#9333ea', '#e9d5ff']
      }[theme] || ['#111827', '#2563eb', '#bfdbfe'];
      return (cache[k] = makeCanvas(512, 256, (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, pal[0]); g.addColorStop(0.55, pal[1]); g.addColorStop(1, pal[0]);
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        // Subtle LED scanlines
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1.5);
        // Crisp glowing border frame
        ctx.strokeStyle = pal[2]; ctx.lineWidth = 8; ctx.strokeRect(10, 10, w - 20, h - 20);
        // Main headline
        ctx.shadowColor = pal[2]; ctx.shadowBlur = 16;
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 58px Impact, Arial Black, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(title, w * 0.5, h * 0.43);
        ctx.shadowBlur = 0;
        ctx.fillStyle = pal[2];
        ctx.font = '800 26px Arial, sans-serif';
        ctx.fillText(sub, w * 0.5, h * 0.72);
      }));
    },

    // Reflective Curtain-Wall Glass Skyscraper PBR (GTA V Downtown Los Santos aesthetic!)
    glassTowerPBR(tintHex = 0x3b607f, cols = 6, rows = 10) {
      const k = `gtwr_${tintHex}_${cols}_${rows}`;
      if (cache[k]) return cache[k];
      const [r, g, b] = hexToRgb(tintHex);
      const rnd = prng(tintHex ^ (cols * 53 + rows * 19));
      const w = 512, h = 512;
      const difC = document.createElement('canvas'); difC.width = w; difC.height = h;
      const ctx = difC.getContext('2d');
      const rghC = document.createElement('canvas'); rghC.width = w; rghC.height = h;
      const rctx = rghC.getContext('2d');
      const emiC = document.createElement('canvas'); emiC.width = w; emiC.height = h;
      const ectx = emiC.getContext('2d'); ectx.fillStyle = '#000'; ectx.fillRect(0, 0, w, h);
      const hArr = new Float32Array(w * h); hArr.fill(0.42);

      // Sleek aluminum curtain frame
      ctx.fillStyle = rgba(r * 0.45, g * 0.45, b * 0.48);
      ctx.fillRect(0, 0, w, h);
      rctx.fillStyle = '#5a5a5a'; rctx.fillRect(0, 0, w, h);

      const cw = w / cols, rh = h / rows;
      for (let ry = 0; ry < rows; ry++) {
        // Horizontal architectural spandrel band
        const spY = ry * rh;
        ctx.fillStyle = rgba(r * 0.35, g * 0.38, b * 0.42);
        ctx.fillRect(0, spY, w, rh * 0.22);
        for (let cx = 0; cx < cols; cx++) {
          const px = cx * cw + 3, py = spY + rh * 0.22 + 2;
          const pw = cw - 6, ph = rh * 0.78 - 4;
          const vShift = (rnd() - 0.5) * 28;
          const pg = ctx.createLinearGradient(px, py, px, py + ph);
          pg.addColorStop(0, rgba(r + 48 + vShift, g + 56 + vShift, b + 66 + vShift));
          pg.addColorStop(0.48, rgba(r + vShift * 0.5, g + vShift * 0.5, b + 8 + vShift * 0.5));
          pg.addColorStop(1, rgba(r * 0.48, g * 0.52, b * 0.62));
          ctx.fillStyle = pg; ctx.fillRect(px, py, pw, ph);
          // Smooth mirror-like glass roughness!
          rctx.fillStyle = '#181818'; rctx.fillRect(px, py, pw, ph);
          // Subtle recessed pane height
          for (let yy = Math.floor(py); yy < Math.min(h, Math.floor(py + ph)); yy++) {
            for (let xx = Math.floor(px); xx < Math.min(w, Math.floor(px + pw)); xx++) hArr[yy * w + xx] = 0.16;
          }
          // Warm/cool office interior lights at night
          if (rnd() > 0.48) {
            const warm = rnd() > 0.35;
            ectx.fillStyle = warm ? 'rgba(255,216,138,0.88)' : 'rgba(170,220,255,0.78)';
            ectx.fillRect(px + 2, py + 2, pw - 4, ph - 4);
            // Blind stripe silhouette
            ectx.fillStyle = 'rgba(0,0,0,0.45)';
            ectx.fillRect(px + 2, py + ph * 0.56, pw - 4, ph * 0.42);
          }
        }
      }
      const map = new T.CanvasTexture(difC); map.encoding = T.sRGBEncoding; map.anisotropy = defaultAniso;
      const roughnessMap = new T.CanvasTexture(rghC); roughnessMap.anisotropy = defaultAniso;
      const emissiveMap = new T.CanvasTexture(emiC); emissiveMap.encoding = T.sRGBEncoding;
      const normalMap = normalFromHeight(hArr, w, h, 2.4, 1, 1);
      return (cache[k] = { map, roughnessMap, emissiveMap, normalMap });
    },

    // TRUE alpha-cutout wild grass blade tuft (replaces pyramid ConeGeometry spikes!)
    grassBladeAlpha() {
      if (cache.grassBlade) return cache.grassBlade;
      const c = document.createElement('canvas'); c.width = 128; c.height = 128;
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, 128, 128);
      const rnd = prng(4421);
      for (let i = 0; i < 18; i++) {
        const bx = 18 + (i / 17) * 92 + (rnd() - 0.5) * 10;
        const lean = (bx - 64) * 0.45 + (rnd() - 0.5) * 28;
        const bh = 52 + rnd() * 64;
        const bw = 3.5 + rnd() * 4.5;
        const tipX = bx + lean;
        const tipY = 126 - bh;
        const gr = ctx.createLinearGradient(bx, 126, tipX, tipY);
        const shade = Math.floor((rnd() - 0.25) * 26);
        gr.addColorStop(0, rgba(46 + shade, 58 + shade, 30 + shade * 0.5, 1.0));
        gr.addColorStop(0.55, rgba(78 + shade, 94 + shade, 48 + shade * 0.5, 1.0));
        gr.addColorStop(1, rgba(118 + shade, 126 + shade, 66 + shade * 0.5, 0.96));
        ctx.fillStyle = gr;
        ctx.beginPath();
        ctx.moveTo(bx - bw * 0.5, 128);
        ctx.quadraticCurveTo(bx + lean * 0.35 - bw * 0.25, 126 - bh * 0.55, tipX, tipY);
        ctx.quadraticCurveTo(bx + lean * 0.35 + bw * 0.25, 126 - bh * 0.55, bx + bw * 0.5, 128);
        ctx.closePath();
        ctx.fill();
      }
      const tex = new T.CanvasTexture(c);
      tex.encoding = T.sRGBEncoding;
      tex.anisotropy = defaultAniso;
      return (cache.grassBlade = tex);
    },

    // Crisp weathered pedestrian zebra crosswalk decal (higher contrast + tire wear!)
    zebraCrosswalk() {
      if (cache.zebraX) return cache.zebraX;
      const tex = makeCanvas(512, 160, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        const rnd = prng(7781);
        for (let i = 0; i < 7; i++) {
          const x = 18 + i * 70;
          ctx.fillStyle = 'rgba(234,228,214,0.82)';
          ctx.fillRect(x, 12, 40, h - 24);
          // Realistic longitudinal tire wear scuffs across paint
          for (let s = 0; s < 22; s++) {
            ctx.fillStyle = 'rgba(42,40,38,0.40)';
            ctx.fillRect(x + rnd() * 36, 12 + rnd() * (h - 26), 3 + rnd() * 8, 6 + rnd() * 18);
          }
        }
      }, 1, 1);
      return (cache.zebraX = tex);
    },

    // Loader for REAL bundled photo PBR textures in models/city/ (zero extra APK bytes!)
    realCityTex(filename, rx = 1, ry = 1, isSRGB = true) {
      const baseKey = `_rcbase_${filename}_${isSRGB ? 's' : 'l'}`;
      if (!cache[baseKey]) {
        const loader = new T.TextureLoader();
        const t = loader.load('models/city/' + filename);
        t.wrapS = t.wrapT = T.RepeatWrapping;
        t.flipY = true;
        t.anisotropy = defaultAniso;
        if (isSRGB) t.encoding = T.sRGBEncoding;
        cache[baseKey] = t;
      }
      if (rx === 1 && ry === 1) return cache[baseKey];
      const rk = `${baseKey}_${rx}_${ry}`;
      if (!cache[rk]) {
        const c = cache[baseKey].clone();
        c.repeat.set(rx, ry);
        c.wrapS = c.wrapT = T.RepeatWrapping;
        c.needsUpdate = true;
        cache[rk] = c;
      }
      return cache[rk];
    },

    realCityPBR(prefix, rx = 1, ry = 1) {
      const hasORM = (prefix !== 'T_Concrete_Asphalt');
      return {
        map: Textures.realCityTex(`${prefix}_BaseColor.jpg`, rx, ry, true),
        normalMap: hasORM ? Textures.realCityTex(`${prefix}_Normal.jpg`, rx, ry, false) : null,
        ormMap: hasORM ? Textures.realCityTex(`${prefix}_ORM.jpg`, rx, ry, false) : null
      };
    }
  };

  global.GaonTextures = Textures;
})(window);