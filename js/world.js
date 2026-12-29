'use strict';
(function (global) {
  const T = THREE;
  const Tex = global.GaonTextures;

  // === PROJECT INDIA CITY v9.5 GTA V MEGA WORLD (~1.9km x 1.9km playable!) ===
  const ROAD_LINES = [-116, -68, -24, 24, 68, 116];
  const ROAD_W = 12;
  const CITY_BOUND = 940;
  const HWY_NORTH_Z = -244;
  const HWY_SOUTH_Z = 236;
  const HWY_WEST_X = -172;
  const HWY_EAST_X = 178;
  const HWY_FAR_EAST_X = 290;
  const HWY_FAR_WEST_X = -290;
  const OUTER_NORTH_Z = -440;
  const OUTER_WEST_X = -510;
  const OUTER_EAST_X = 510;
  const FREEWAY_NORTH_Z = -680;
  const FREEWAY_WEST_X = -740;
  const FREEWAY_EAST_X = 740;
  const RAIL_Z = -196;
  const BEACH_Z = 242;
  const WATER_Z = 286;
  const PIER_HALF_W = 6.2;
  const PIER_END_Z = 338;
  const BRIDGE_X = 112;
  const BRIDGE_HALF_W = 7.4;
  const ISLAND_X = 112;
  const ISLAND_Z = 528;
  const ISLAND_R = 68;
  const GROVE_CX = 146;
  const GROVE_CZ = 68;
  const RUNWAY_X = -224;
  const CHUNK_SIZE = 180;

  const GARAGES = [
    { x: -36, z: 4, label: 'Pay & Spray Mumbai' },
    { x: 142, z: 0, label: 'Pay & Spray Surat' },
    { x: -214, z: 152, label: 'Industrial Garage' },
    { x: -454, z: 152, label: 'Port Docks Garage' },
    { x: 450, z: -32, label: 'Cyber Hub Garage' },
    { x: 640, z: -300, label: 'Kaveri Suburb Customs' },
    { x: -640, z: -300, label: 'Malabar Hills Garage' }
  ];

  // Official 3-PART GTA San Andreas / V Style Map Division!
  function getMapPart(x, z) {
    if (z <= -540) return { id: 2, label: 'PART 2 · MALABAR HILLS & FREEWAY' };
    if (z <= -256 || (x >= 132 && z >= 120 && z <= 240)) return { id: 2, label: 'PART 2 · GAON, SUBURBS & HILLS' };
    if (x >= 520) return { id: 3, label: 'PART 3 · KAVERI SUBURBS & BKC' };
    if (x <= -520) return { id: 3, label: 'PART 3 · WEST FREEWAY & PORT' };
    if (x >= 132 || x <= -340) return { id: 3, label: 'PART 3 · SURAT & CYBER HUB' };
    return { id: 1, label: 'PART 1 · MUMBAI METRO' };
  }

  function getDistrict(x, z) {
    if (Math.hypot(x - ISLAND_X, z - ISLAND_Z) <= ISLAND_R + 14) return 'PALM RESORT ISLAND';
    if (z >= WATER_Z && Math.abs(x - BRIDGE_X) <= BRIDGE_HALF_W + 6) return 'SEA LINK BRIDGE';
    if (z >= WATER_Z && Math.abs(x) <= PIER_HALF_W + 6) return 'OCEAN PIER & MARINA';
    if (z >= WATER_Z && x >= -130 && x <= 10) return 'MARINA YACHT CLUB';
    if (z >= BEACH_Z) return 'MARINE BEACH';
    if (z <= -560 && x <= -220) return 'MALABAR LUXURY HILLS';
    if (z <= -560 && x >= 220) return 'NORTH HILLS ESTATES';
    if (z <= -485 && Math.abs(x) <= 130) return 'LONAVALA HILL FORT';
    if (z <= -360 && x >= 520) return 'KAVERI SUBURBS';
    if (z <= -360) return 'LONAVALA VALLEY';
    if (x >= 520 && z <= 120) return 'KAVERI SUBURBS & SHOPS';
    if (x <= -520 && z <= -120) return 'WEST HILLS BOULEVARD';
    if (z <= -256) return 'INDIA HILLS & COUNTRYSIDE';
    if (z >= -214 && z <= -170 && Math.abs(x) <= 95) return 'INDIA CITY RAILWAY STN';
    if (z >= -214 && z <= -170 && x <= -390) return 'PORT DOCKS STATION';
    if (z >= -214 && z <= -170 && x >= 390) return 'CYBER HUB STATION';
    if (z >= -214 && z <= -170) return 'RAILWAY CORRIDOR';
    if (x <= -340) return 'GRAND PORT & DOCKS';
    if (x >= 340 && z <= 120) return 'CYBER HUB IT PARK';
    if (x >= 340 && z > 120) return 'GREEN FARMS & WINDMILLS';
    if (x <= -132 && z >= 126) return 'INDUSTRIAL MANDI';
    if (x <= -132 && z >= -126 && z <= 126) return 'INDIA AIRPORT';
    if (x >= 132 && z >= 126 && z <= 230) return 'INDIAN VILLAGE (GAON)';
    if (x >= 190 && z >= -90 && z <= 40) return 'SURAT STADIUM ZONE';
    if (x >= 126 && z >= 38 && z <= 104) return 'GROVE MOHALLA';
    if (x >= 126) return 'SURAT MODERN CITY';
    if (z <= -72) return 'MUMBAI SKYLINE';
    if (x <= -72) return 'BAZAAR & MANDI';
    if (x >= 72) return 'SUNRISE COLONY';
    if (z >= 72) return 'SHOPPING PROMENADE';
    if (Math.abs(x) < 28 && Math.abs(z) < 28) return 'CENTRAL CHOWK';
    if (x < -28 && z > 28) return 'CITY PARK';
    return 'MUMBAI METRO';
  }

  function surfaceInfo(x, z, ramps) {
    let rampY = 0;
    if (ramps) {
      for (const r of ramps) {
        const dx = x - r.x, dz = z - r.z;
        const lx = dx * Math.cos(r.yaw) - dz * Math.sin(r.yaw);
        const lz = dx * Math.sin(r.yaw) + dz * Math.cos(r.yaw);
        if (Math.abs(lx) <= r.w * 0.5 && Math.abs(lz) <= r.l * 0.5) {
          rampY = Math.max(rampY, ((lz + r.l * 0.5) / r.l) * r.h);
        }
      }
    }

    // Sea Link Cable-Stayed Bridge Deck (elevated arch over the Arabian Sea!)
    if (Math.abs(x - BRIDGE_X) <= BRIDGE_HALF_W && z >= HWY_SOUTH_Z - 6 && z <= ISLAND_Z - ISLAND_R + 12) {
      const bz0 = BEACH_Z + 4, bz1 = ISLAND_Z - ISLAND_R + 12;
      const t = Math.max(0, Math.min(1, (z - bz0) / (bz1 - bz0)));
      const archY = Math.sin(t * Math.PI) * 5.6 + 1.05;
      return { y: Math.max(archY, rampY), onRoad: true, onRamp: t < 0.14 || t > 0.86 || rampY > 0.05, onBridge: true };
    }

    // Tropical Palm Resort Island
    if (Math.hypot(x - ISLAND_X, z - ISLAND_Z) <= ISLAND_R) {
      const d = Math.hypot(x - ISLAND_X, z - ISLAND_Z);
      const sandY = d < ISLAND_R - 14 ? 0.42 : 0.14;
      const ringRd = Math.abs(d - 34) < 5.2;
      return { y: Math.max(sandY, rampY), onRoad: ringRd, onRamp: rampY > 0.05 };
    }

    // Elevated Wooden Ocean Pier
    if (Math.abs(x) <= PIER_HALF_W && z >= BEACH_Z && z <= PIER_END_Z) {
      return { y: Math.max(0.68, rampY), onRoad: true, onRamp: rampY > 0.05, onPier: true };
    }

    let onRoad = false;
    // Inner 6x6 city grid roads
    for (const rl of ROAD_LINES) {
      if (Math.abs(x - rl) <= ROAD_W * 0.5 && Math.abs(z) <= 122) onRoad = true;
      if (Math.abs(z - rl) <= ROAD_W * 0.5 && Math.abs(x) <= 122) onRoad = true;
    }
    // Outer Express Highways + GTA V Grand Outer Freeway Loop (±740 EW, -680 N)
    if (Math.abs(z - FREEWAY_NORTH_Z) <= 9.5 && x >= FREEWAY_WEST_X - 10 && x <= FREEWAY_EAST_X + 10) onRoad = true;
    if (Math.abs(x - FREEWAY_WEST_X) <= 9.5 && z >= FREEWAY_NORTH_Z - 10 && z <= HWY_SOUTH_Z + 10) onRoad = true;
    if (Math.abs(x - FREEWAY_EAST_X) <= 9.5 && z >= FREEWAY_NORTH_Z - 10 && z <= HWY_SOUTH_Z + 10) onRoad = true;
    if ((Math.abs(z - OUTER_NORTH_Z) <= 8 || Math.abs(z - HWY_NORTH_Z) <= 7.5 || Math.abs(z - HWY_SOUTH_Z) <= 7.5) && x >= FREEWAY_WEST_X - 8 && x <= FREEWAY_EAST_X + 8) onRoad = true;
    if (Math.abs(x - HWY_WEST_X) <= 7.5 && z >= FREEWAY_NORTH_Z - 8 && z <= HWY_SOUTH_Z + 8) onRoad = true;
    if (Math.abs(x - HWY_EAST_X) <= 7.5 && z >= FREEWAY_NORTH_Z - 8 && z <= HWY_SOUTH_Z + 8) onRoad = true;
    if (Math.abs(x - HWY_FAR_EAST_X) <= 7.5 && z >= FREEWAY_NORTH_Z - 8 && z <= HWY_SOUTH_Z + 8) onRoad = true;
    if (Math.abs(x - HWY_FAR_WEST_X) <= 7.5 && z >= FREEWAY_NORTH_Z - 8 && z <= HWY_SOUTH_Z + 8) onRoad = true;
    if (Math.abs(x - OUTER_WEST_X) <= 8 && z >= FREEWAY_NORTH_Z - 8 && z <= HWY_SOUTH_Z + 8) onRoad = true;
    if (Math.abs(x - OUTER_EAST_X) <= 8 && z >= FREEWAY_NORTH_Z - 8 && z <= HWY_SOUTH_Z + 8) onRoad = true;
    // Kaveri Suburb & Malabar Hills interior streets
    if ((Math.abs(z + 300) <= 6.5 || Math.abs(z + 116) <= 6.5 || Math.abs(z) <= 6.5 || Math.abs(z - 116) <= 6.5) && x >= FREEWAY_WEST_X && x <= FREEWAY_EAST_X) onRoad = true;
    if (Math.abs(x - 625) <= 6.5 && z >= FREEWAY_NORTH_Z && z <= HWY_SOUTH_Z) onRoad = true;
    if (Math.abs(x + 625) <= 6.5 && z >= FREEWAY_NORTH_Z && z <= HWY_SOUTH_Z) onRoad = true;
    // Central North-South spine connecting Mumbai -> Railway Station -> North Hwy -> Lonavala Fort -> Outer Freeway
    if (Math.abs(x) <= 7.5 && z >= FREEWAY_NORTH_Z && z <= -116) onRoad = true;
    // Airport Runway & Taxiway
    if (x >= RUNWAY_X - 13 && x <= RUNWAY_X + 13 && z >= -114 && z <= 114) onRoad = true;
    if (Math.abs(z) <= 6.5 && x >= RUNWAY_X && x <= -116) onRoad = true;
    // Grove Mohalla Spur & Cul-de-Sac Circle
    if (Math.abs(z - GROVE_CZ) <= 5.5 && x >= 116 && x <= GROVE_CX) onRoad = true;
    if (Math.hypot(x - GROVE_CX, z - GROVE_CZ) <= 13.5) onRoad = true;
    // Village dirt road & Garages
    if (Math.abs(z - 180) <= 5 && x >= HWY_EAST_X && x <= OUTER_EAST_X) onRoad = true;
    if (Math.abs(x - 142) <= 8 && Math.abs(z) <= 8) onRoad = true;
    if (Math.abs(x + 214) <= 9 && Math.abs(z - 152) <= 9) onRoad = true;
    if (Math.abs(x + 454) <= 12 && Math.abs(z - 152) <= 12) onRoad = true;
    if (Math.abs(x - 450) <= 12 && Math.abs(z + 32) <= 12) onRoad = true;

    // Marine Drive boardwalk (extended full coast!)
    if (z >= BEACH_Z && z <= BEACH_Z + 10 && Math.abs(x) <= 560) {
      return { y: Math.max(0.18, rampY), onRoad: true, onRamp: rampY > 0.05 };
    }
    // Beach sand
    if (z >= BEACH_Z && z <= WATER_Z + 14) {
      return { y: Math.max(0.02, rampY), onRoad: false, onRamp: rampY > 0.05 };
    }
    // Railway platforms (5 complete stations across the 1.3km corridor!)
    if ((Math.abs(x + 460) <= 32 || Math.abs(x + 224) <= 28 || Math.abs(x) <= 44 || Math.abs(x - 234) <= 36 || Math.abs(x - 460) <= 32) && z >= RAIL_Z - 14 && z <= RAIL_Z - 4) {
      return { y: Math.max(0.45, rampY), onRoad: false, onRamp: rampY > 0.05 };
    }

    // Elevated Surat Flyover Deck
    if (Math.abs(x - 196) <= 5.5 && z >= -112 && z <= 4) {
      if (z < -88) {
        const t = (z - (-112)) / 24;
        return { y: Math.max(t * 5.2, rampY), onRoad: true, onRamp: true };
      } else if (z > -20) {
        const t = (4 - z) / 24;
        return { y: Math.max(t * 5.2, rampY), onRoad: true, onRamp: true };
      }
      return { y: Math.max(5.2, rampY), onRoad: true, onRamp: false, onFlyover: true };
    }

    const onSidewalk = !onRoad && Math.abs(x) < 123 && Math.abs(z) < 123;
    return { y: Math.max(onSidewalk ? 0.14 : 0, rampY), onRoad, onRamp: rampY > 0.05 };
  }

  function createSkyDome(scene) {
    const uniforms = {
      uTopColor:     { value: new T.Color(0x284b73) },
      uHorizonColor: { value: new T.Color(0xcfa988) },
      uSunDir:       { value: new T.Vector3(0.55, 0.25, -0.78).normalize() },
      uSunColor:     { value: new T.Color(0xfff0d0) },
      uTime:         { value: 0 },
      uOvercast:     { value: 0 },
      uNight:        { value: 0 }
    };
    const skyMat = new T.ShaderMaterial({
      uniforms,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform float uTime;
        uniform float uOvercast;
        uniform float uNight;
        varying vec3 vDir;

        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }
        float fbm(vec2 p) {
          return noise(p) * 0.52 + noise(p * 2.13 + 7.1) * 0.28 + noise(p * 4.31 - 3.7) * 0.14 + noise(p * 8.1) * 0.06;
        }

        void main() {
          vec3 d = normalize(vDir);
          float h = clamp(d.y, 0.0, 1.0);
          vec3 skyCol = mix(uHorizonColor, uTopColor, pow(h, 0.54));
          // Atmospheric Mie sunset scattering near sun + horizon haze band
          float haze = exp(-abs(d.y) * 6.4);
          vec3 horizonWarm = mix(uHorizonColor, uSunColor, pow(max(dot(normalize(vec3(d.x, 0.0, d.z)), normalize(vec3(uSunDir.x, 0.0, uSunDir.z))), 0.0), 4.0) * 0.42 * (1.0 - uNight * 0.85));
          skyCol = mix(skyCol, horizonWarm * 1.08, haze * 0.48);

          vec3 sd = normalize(uSunDir);
          float sunDot = max(dot(d, sd), 0.0);
          float vis = (1.0 - uOvercast * 0.85) * (1.0 - uNight * 0.92);
          skyCol += uSunColor * pow(sunDot, 10.0) * 0.42 * vis;
          skyCol += uSunColor * pow(sunDot, 48.0) * 0.55 * vis;
          skyCol += vec3(1.0, 0.98, 0.90) * smoothstep(0.9974, 0.9993, sunDot) * 1.35 * vis;

          if (uNight > 0.05 && d.y > 0.06) {
            vec3 moonDir = normalize(vec3(-sd.x, max(0.28, abs(sd.y) + 0.12), -sd.z));
            float moonDot = max(dot(d, moonDir), 0.0);
            skyCol += vec3(0.68, 0.78, 0.96) * pow(moonDot, 16.0) * 0.28 * uNight * (1.0 - uOvercast * 0.8);
            skyCol += vec3(0.95, 0.97, 1.0) * smoothstep(0.9978, 0.9988, moonDot) * 1.2 * uNight * (1.0 - uOvercast * 0.8);
            vec2 sp = floor(d.xz / (d.y + 0.25) * 165.0);
            float st = hash(sp);
            if (st > 0.992) {
              float tw = 0.62 + 0.38 * sin(uTime * 3.1 + st * 900.0);
              skyCol += vec3(0.88, 0.93, 1.0) * tw * uNight * smoothstep(0.08, 0.38, d.y) * (1.0 - uOvercast * 0.95);
            }
          }

          if (d.y > 0.025) {
            // Dual-layer parallax billowing sunlit clouds (cumulus + high cirrus wisps)
            vec2 uv = d.xz / (d.y + 0.16) * 0.98 + vec2(uTime * 0.0085, uTime * 0.0028);
            vec2 uv2 = d.xz / (d.y + 0.11) * 1.8 + vec2(-uTime * 0.004, uTime * 0.005);
            float c1 = fbm(uv * 2.0);
            float c2 = fbm(uv2 * 1.5);
            float thresh = mix(0.54, 0.25, uOvercast);
            float cloudMask = smoothstep(thresh, thresh + 0.26, c1) * smoothstep(0.025, 0.22, d.y);
            float wisp = smoothstep(0.60, 0.86, c2) * smoothstep(0.06, 0.32, d.y) * 0.32 * (1.0 - uNight * 0.6);
            vec3 litCloud = mix(horizonWarm * 1.06, vec3(0.99, 0.95, 0.88), 0.48 + pow(sunDot, 2.0) * 0.46);
            vec3 darkCloud = mix(vec3(0.22, 0.25, 0.30), uTopColor * 0.48, 0.38);
            vec3 cloudCol = mix(litCloud, darkCloud, uOvercast * 0.78 + uNight * 0.80);
            // Warm silver-lining rim around sun-facing clouds
            cloudCol += uSunColor * pow(sunDot, 6.0) * (1.0 - c1) * 0.38 * vis;
            skyCol = mix(skyCol, cloudCol, cloudMask * mix(0.62, 0.88, uOvercast));
            skyCol = mix(skyCol, litCloud, wisp);
          }

          vec3 stormTint = mix(vec3(0.36, 0.40, 0.46), vec3(0.08, 0.10, 0.15), uNight);
          skyCol = mix(skyCol, stormTint, uOvercast * 0.54);
          gl_FragColor = vec4(skyCol, 1.0);
        }
      `
    });
    const dome = new T.Mesh(new T.SphereGeometry(1350, 32, 20), skyMat);
    scene.add(dome);
    return { dome, uniforms };
  }

  function createRainSystem(scene) {
    const count = 900;
    const positions = new Float32Array(count * 6);
    const speeds = new Float32Array(count);
    const spread = 46, height = 28;
    for (let i = 0; i < count; i++) {
      const rx = (Math.random() - 0.5) * spread;
      const ry = Math.random() * height;
      const rz = (Math.random() - 0.5) * spread;
      speeds[i] = 24 + Math.random() * 14;
      const j = i * 6;
      positions[j] = rx; positions[j + 1] = ry; positions[j + 2] = rz;
      positions[j + 3] = rx - 0.14; positions[j + 4] = ry - 1.4; positions[j + 5] = rz - 0.06;
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(positions, 3));
    const mat = new T.LineBasicMaterial({ color: 0xc2d4e6, transparent: true, opacity: 0.4, depthWrite: false });
    const lines = new T.LineSegments(geo, mat);
    lines.frustumCulled = false; lines.visible = false; scene.add(lines);

    function update(dt, tx, ty, tz, intensity, activeCount = count) {
      if (intensity <= 0.02) { lines.visible = false; return; }
      lines.visible = true;
      mat.opacity = Math.min(0.5, intensity * 0.44);
      geo.setDrawRange(0, Math.min(count, activeCount) * 2);
      const pos = geo.attributes.position.array, half = spread * 0.5;
      for (let i = 0; i < Math.min(count, activeCount); i++) {
        const j = i * 6;
        let x = pos[j] - 3.2 * dt, y = pos[j + 1] - speeds[i] * dt, z = pos[j + 2] - 1.0 * dt;
        if (y < ty - 1.0) {
          y = ty + height * (0.78 + Math.random() * 0.25);
          x = tx + (Math.random() - 0.5) * spread;
          z = tz + (Math.random() - 0.5) * spread;
        } else {
          if (x < tx - half) x += spread; else if (x > tx + half) x -= spread;
          if (z < tz - half) z += spread; else if (z > tz + half) z -= spread;
        }
        pos[j] = x; pos[j + 1] = y; pos[j + 2] = z;
        pos[j + 3] = x - 0.14; pos[j + 4] = y - 1.45; pos[j + 5] = z - 0.05;
      }
      geo.attributes.position.needsUpdate = true;
    }
    return { lines, update };
  }

  function makeHillsSignTexture(text = 'INDIA HILLS') {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.font = '900 128px Impact, Arial Black, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#3a3b3e';
    ctx.strokeText(text, c.width / 2, c.height / 2 + 8);
    ctx.fillStyle = '#f2efe6';
    ctx.fillText(text, c.width / 2, c.height / 2);
    const t = new T.CanvasTexture(c);
    t.anisotropy = 4;
    return t;
  }

  function makeRunwayTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 1024;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#2d3034';
    ctx.fillRect(0, 0, 256, 1024);
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    for (let y = 0; y < 1024; y += 32) ctx.fillRect(0, y, 256, 12);
    ctx.fillStyle = '#d4d4cc';
    ctx.fillRect(10, 0, 6, 1024);
    ctx.fillRect(240, 0, 6, 1024);
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(28 + i * 35, 18, 22, 60);
      ctx.fillRect(28 + i * 35, 946, 22, 60);
    }
    ctx.fillStyle = '#e6e2d5';
    for (let y = 130; y < 880; y += 72) ctx.fillRect(122, y, 12, 42);
    ctx.fillStyle = '#f0ede4';
    ctx.font = 'bold 46px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('01', 128, 128);
    ctx.save(); ctx.translate(128, 896); ctx.rotate(Math.PI); ctx.fillText('19', 0, 0); ctx.restore();
    const t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding;
    return t;
  }

  function makeStationBoard(title, bg = '#d99a18', fg = '#111') {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#222'; ctx.lineWidth = 8; ctx.strokeRect(4, 4, 504, 120);
    ctx.fillStyle = fg; ctx.font = 'bold 44px Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, 66);
    const t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding;
    return t;
  }

  function buildWorld(scene) {
    const boxColliders = [];
    const circleColliders = [];
    const ramps = [];
    const streetLampLights = [];
    const lampBulbs = [];
    const lampPools = [];
    const lampCones = [];
    const swayCrowns = [];
    const windmills = [];
    const beaconLights = [];
    const nightSigns = [];
    const buildingEmissiveMats = [];
    const roadMaterials = [];
    const trafficSignals = [];
    const pickups = [];
    const lodObjects = [];
    const propDetails = [];

    // Spatial Chunk Streaming map (140m x 140m chunks for smooth Android performance!)
    const chunks = new Map();
    const chunkList = [];
    function getChunk(x, z) {
      const cx = Math.floor(x / CHUNK_SIZE);
      const cz = Math.floor(z / CHUNK_SIZE);
      const key = `${cx}_${cz}`;
      let ch = chunks.get(key);
      if (!ch) {
        const g = new T.Group();
        scene.add(g);
        ch = { key, cx, cz, centerX: (cx + 0.5) * CHUNK_SIZE, centerZ: (cz + 0.5) * CHUNK_SIZE, group: g, visible: true };
        chunks.set(key, ch);
        chunkList.push(ch);
      }
      return ch.group;
    }

    function updateChunks(camX, camZ, streamDist = 310) {
      for (let i = 0; i < chunkList.length; i++) {
        const ch = chunkList[i];
        const d = Math.hypot(ch.centerX - camX, ch.centerZ - camZ);
        const vis = d <= streamDist + CHUNK_SIZE * 0.72;
        if (ch.visible !== vis) {
          ch.visible = vis;
          ch.group.visible = vis;
        }
      }
    }

    const sky = createSkyDome(scene);
    const rain = createRainSystem(scene);

    const addBoxCollider = (cx, cz, w, d, topY, label = '') => {
      boxColliders.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2, topY, label });
    };
    const addMesh = (geo, mat, x, y, z, parent = scene, cast = true, recv = true) => {
      const m = new T.Mesh(geo, mat);
      m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = recv;
      parent.add(m); return m;
    };

    // 1. Massive Continuous Terrain (3800 x 3800m — zero horizon gaps across 1.9km GTA V Mega World!)
    const grPBR = Tex.grassPBR(260, 260);
    const groundMat = new T.MeshStandardMaterial({
      map: grPBR.map, normalMap: grPBR.normalMap, normalScale: new T.Vector2(0.85, 0.85),
      roughness: 0.94, metalness: 0.02
    });
    addMesh(new T.PlaneGeometry(3800, 3800), groundMat, 0, -0.02, -260, scene, false, true).rotation.x = -Math.PI / 2;

    // Farmland patches (Indian Village mustard/wheat/sugarcane fields!)
    const mustardMat = new T.MeshStandardMaterial({ color: 0xb99a32, roughness: 0.94 });
    const wheatMat = new T.MeshStandardMaterial({ color: 0x6b7f36, roughness: 0.94 });
    addMesh(new T.PlaneGeometry(46, 36), mustardMat, 260, 0.01, 152, getChunk(260, 152), false, true).rotation.x = -Math.PI / 2;
    addMesh(new T.PlaneGeometry(46, 36), wheatMat, 260, 0.01, 206, getChunk(260, 206), false, true).rotation.x = -Math.PI / 2;
    addMesh(new T.PlaneGeometry(60, 42), wheatMat, -120, 0.01, -296, getChunk(-120, -296), false, true).rotation.x = -Math.PI / 2;
    addMesh(new T.PlaneGeometry(60, 42), mustardMat, 120, 0.01, -296, getChunk(120, -296), false, true).rotation.x = -Math.PI / 2;

    // Perimeter Sahyadri / Vinewood Mountain Ridges (vertex-displaced rugged peaks — ZERO smooth sphere blobs!)
    const hillGeoBase = new T.ConeGeometry(1, 1, 12, 5);
    const hPos = hillGeoBase.attributes.position;
    const hCols = new Float32Array(hPos.count * 3);
    for (let vi = 0; vi < hPos.count; vi++) {
      const vx = hPos.getX(vi), vy = hPos.getY(vi), vz = hPos.getZ(vi);
      const tH = vy + 0.5; // 0 base .. 1 peak
      const ridge = 1 + Math.sin(vx * 5.2 + vz * 3.7) * 0.22 + Math.cos(vx * 9.1 - vz * 6.4) * 0.11;
      hPos.setXYZ(vi, vx * (1 + (1 - tH) * 0.48) * ridge, vy + Math.sin(vx * 4.5) * 0.08 * tH, vz * ridge);
      // Natural elevation color blend: olive-scrub foothills -> dusty warm sandstone rock ridge!
      hCols[vi * 3]     = 0.27 + tH * 0.24;
      hCols[vi * 3 + 1] = 0.30 + tH * 0.14;
      hCols[vi * 3 + 2] = 0.20 + tH * 0.14;
    }
    hillGeoBase.setAttribute('color', new T.BufferAttribute(hCols, 3));
    hillGeoBase.computeVertexNormals();
    const hillMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0.02 });
    for (let i = 0; i < 42; i++) {
      const a = Math.PI * 0.94 + (i / 41) * Math.PI * 1.12;
      const dist = 995 + (i % 3) * 85, h = 92 + (i % 4) * 34, r = 138 + (i % 3) * 46;
      const hill = addMesh(hillGeoBase, hillMat, Math.cos(a) * dist, h * 0.42 - 8, Math.sin(a) * dist - 180, scene, false, true);
      hill.scale.set(r * 1.55, h, r * 1.08);
      hill.rotation.y = a + (i % 5) * 0.35;
    }

    // 2. Concrete Sidewalk Blocks (REAL photo PBR concrete from bundled Downtown City pack!)
    const rcConc = Tex.realCityPBR('T_Concrete', 3, 3);
    const rcBrick = Tex.realCityPBR('T_RedBrick', 2, 2);
    const rcMarble = Tex.realCityPBR('T_MarbleFloor', 4, 4);
    const rcTrim = Tex.realCityPBR('T_Trim', 2, 2);
    const rcMetalConc = Tex.realCityPBR('T_MetalConcrete', 2, 2);
    const rcDirt = Tex.realCityPBR('T_Dirt', 16, 2);
    const rcLit1 = Tex.realCityTex('T_lit_interior_1.jpg', 1, 1, true);
    const rcLit2 = Tex.realCityTex('T_lit_interior_2.jpg', 1, 1, true);
    const rcDarkInt = Tex.realCityTex('T_dark_interior.jpg', 1, 1, true);

    const curbMat = new T.MeshStandardMaterial({ map: Tex.curbConcrete(8), normalMap: rcConc.normalMap, normalScale: new T.Vector2(0.5, 0.5), roughness: 0.84 });
    const sidewalkMatCache = {};
    const getSidewalkMat = (bw, bd) => {
      const k = `${bw}x${bd}`;
      if (!sidewalkMatCache[k]) {
        const sp = Tex.sidewalkPBR(Math.round(bw / 6), Math.round(bd / 6));
        sidewalkMatCache[k] = new T.MeshStandardMaterial({ map: sp.map, normalMap: rcConc.normalMap, normalScale: new T.Vector2(0.75, 0.75), roughness: 0.84 });
      }
      return sidewalkMatCache[k];
    };
    const parkGrassMat = new T.MeshStandardMaterial({ map: Tex.grassPBR(4, 4).map, normalMap: Tex.grassPBR(4, 4).normalMap, roughness: 0.92 });
    const blockCenters = [-92, -46, 0, 46, 92];
    const blockSizes = [36, 32, 36, 32, 36];
    for (let ix = 0; ix < 5; ix++) {
      for (let iz = 0; iz < 5; iz++) {
        const bx = blockCenters[ix], bz = blockCenters[iz], bw = blockSizes[ix], bd = blockSizes[iz];
        const isPark = (bx === -46 && bz === 46) || (bx === 92 && bz === 46);
        const mat = isPark ? parkGrassMat : getSidewalkMat(bw, bd);
        addMesh(new T.BoxGeometry(bw, 0.16, bd), mat, bx, 0.06, bz, scene, false, true);
        if (!isPark) {
          addMesh(new T.BoxGeometry(bw, 0.15, 0.26), curbMat, bx, 0.075, bz + bd / 2, scene, false, true);
          addMesh(new T.BoxGeometry(bw, 0.15, 0.26), curbMat, bx, 0.075, bz - bd / 2, scene, false, true);
        }
      }
    }

    // 3. Connected GTA San Andreas PBR Asphalt Road & Express Freeway Network (distinct city vs highway!)
    const aH = Tex.asphaltPBR(2, 1, false);
    const aV = Tex.asphaltPBR(1, 2, true);
    const hH = Tex.highwayPBR(12, 1, false);
    const hV = Tex.highwayPBR(1, 10, true);
    const aInt = Tex.intersectionPBR();
    const roadHMat = new T.MeshStandardMaterial({ map: aH.map, normalMap: aH.normalMap, normalScale: new T.Vector2(0.75, 0.75), roughnessMap: aH.roughnessMap, roughness: 0.92, metalness: 0.03 });
    const roadVMat = new T.MeshStandardMaterial({ map: aV.map, normalMap: aV.normalMap, normalScale: new T.Vector2(0.75, 0.75), roughnessMap: aV.roughnessMap, roughness: 0.92, metalness: 0.03 });
    const hwyHMat  = new T.MeshStandardMaterial({ map: hH.map, normalMap: hH.normalMap, normalScale: new T.Vector2(0.72, 0.72), roughnessMap: hH.roughnessMap, roughness: 0.90, metalness: 0.03 });
    const hwyVMat  = new T.MeshStandardMaterial({ map: hV.map, normalMap: hV.normalMap, normalScale: new T.Vector2(0.72, 0.72), roughnessMap: hV.roughnessMap, roughness: 0.90, metalness: 0.03 });
    const crossMat = new T.MeshStandardMaterial({ map: aInt.map, normalMap: aInt.normalMap, normalScale: new T.Vector2(0.72, 0.72), roughnessMap: aInt.roughnessMap, roughness: 0.92, metalness: 0.03 });
    roadMaterials.push(roadHMat, roadVMat, hwyHMat, hwyVMat, crossMat);

    // 6x6 Inner Mumbai Grid (staggered Y heights -> ZERO z-fighting flicker!)
    for (const rl of ROAD_LINES) {
      for (let i = 0; i < 5; i++) {
        addMesh(new T.PlaneGeometry(blockSizes[i], ROAD_W), roadHMat, blockCenters[i], 0.028, rl, scene, false, true).rotation.x = -Math.PI / 2;
        addMesh(new T.PlaneGeometry(ROAD_W, blockSizes[i]), roadVMat, rl, 0.030, blockCenters[i], scene, false, true).rotation.x = -Math.PI / 2;
      }
    }
    for (const rx of ROAD_LINES) for (const rz of ROAD_LINES) {
      addMesh(new T.PlaneGeometry(ROAD_W, ROAD_W), crossMat, rx, 0.036, rz, scene, false, true).rotation.x = -Math.PI / 2;
    }

    // Grand Outer Express Highways + 1.5km x 0.92km GTA San Andreas / V Freeway Loop (distinct EW vs NS Y -> zero z-fighting!)
    const fwLenEW = FREEWAY_EAST_X - FREEWAY_WEST_X + 20;
    const fwLenNS = HWY_SOUTH_Z - FREEWAY_NORTH_Z + 20;
    addMesh(new T.PlaneGeometry(fwLenEW, 19), hwyHMat, 0, 0.029, FREEWAY_NORTH_Z, scene, false, true).rotation.x = -Math.PI / 2;
    addMesh(new T.PlaneGeometry(fwLenEW, 16), hwyHMat, 0, 0.028, OUTER_NORTH_Z, scene, false, true).rotation.x = -Math.PI / 2;
    addMesh(new T.PlaneGeometry(fwLenEW, 15), hwyHMat, 0, 0.028, HWY_NORTH_Z, scene, false, true).rotation.x = -Math.PI / 2;
    addMesh(new T.PlaneGeometry(fwLenEW, 15), hwyHMat, 0, 0.028, HWY_SOUTH_Z, scene, false, true).rotation.x = -Math.PI / 2;
    addMesh(new T.PlaneGeometry(fwLenEW, 13), hwyHMat, 0, 0.027, -300, scene, false, true).rotation.x = -Math.PI / 2;
    for (const hx of [FREEWAY_WEST_X, FREEWAY_EAST_X]) {
      addMesh(new T.PlaneGeometry(19, fwLenNS), hwyVMat, hx, 0.034, (FREEWAY_NORTH_Z + HWY_SOUTH_Z) / 2, scene, false, true).rotation.x = -Math.PI / 2;
    }
    for (const hx of [OUTER_WEST_X, OUTER_EAST_X, HWY_FAR_WEST_X, HWY_FAR_EAST_X]) {
      addMesh(new T.PlaneGeometry(15, fwLenNS), hwyVMat, hx, 0.033, (FREEWAY_NORTH_Z + HWY_SOUTH_Z) / 2, scene, false, true).rotation.x = -Math.PI / 2;
    }
    for (const hx of [625, -625]) {
      addMesh(new T.PlaneGeometry(13, fwLenNS), hwyVMat, hx, 0.032, (FREEWAY_NORTH_Z + HWY_SOUTH_Z) / 2, scene, false, true).rotation.x = -Math.PI / 2;
    }
    for (const hx of [HWY_WEST_X, HWY_EAST_X]) {
      addMesh(new T.PlaneGeometry(15, fwLenNS), hwyVMat, hx, 0.033, (FREEWAY_NORTH_Z + HWY_SOUTH_Z) / 2, scene, false, true).rotation.x = -Math.PI / 2;
    }
    // Central North spine (Mumbai <-> Railway Station <-> North Hwy <-> Lonavala Fort <-> Grand Freeway!)
    addMesh(new T.PlaneGeometry(15, -116 - FREEWAY_NORTH_Z), hwyVMat, 0, 0.034, (-116 + FREEWAY_NORTH_Z) / 2, scene, false, true).rotation.x = -Math.PI / 2;
    // Cross-connectors between freeways, Port Docks, Cyber Hub & Kaveri Suburbs
    for (const sz of [-116, 0, 116]) {
      addMesh(new T.PlaneGeometry(fwLenEW, ROAD_W), hwyHMat, 0, 0.026, sz, scene, false, true).rotation.x = -Math.PI / 2;
    }
    // Single-draw-call InstancedMesh Glowing Highway Cat's-Eye Reflectors (GTA SA night highway atmosphere!)
    const catPts = [];
    for (const hz of [FREEWAY_NORTH_Z, OUTER_NORTH_Z, HWY_NORTH_Z, HWY_SOUTH_Z]) {
      for (let x = FREEWAY_WEST_X + 24; x <= FREEWAY_EAST_X - 24; x += 28) catPts.push([x, hz]);
    }
    for (const hx of [FREEWAY_WEST_X, OUTER_WEST_X, HWY_WEST_X, HWY_EAST_X, OUTER_EAST_X, FREEWAY_EAST_X]) {
      for (let z = FREEWAY_NORTH_Z + 24; z <= HWY_SOUTH_Z - 24; z += 28) catPts.push([hx, z]);
    }
    const catGeo = new T.BoxGeometry(0.28, 0.07, 0.28);
    const catMat = new T.MeshBasicMaterial({ color: 0xffd148 });
    const catMesh = new T.InstancedMesh(catGeo, catMat, catPts.length);
    const _catD = new T.Object3D();
    for (let i = 0; i < catPts.length; i++) {
      _catD.position.set(catPts[i][0], 0.068, catPts[i][1]);
      _catD.updateMatrix();
      catMesh.setMatrixAt(i, _catD.matrix);
    }
    catMesh.instanceMatrix.needsUpdate = true;
    scene.add(catMesh);
    // Airport Taxiway
    addMesh(new T.PlaneGeometry(RUNWAY_X < -116 ? -116 - RUNWAY_X : 60, 13), roadHMat, (-116 + RUNWAY_X) / 2, 0.031, 0, scene, false, true).rotation.x = -Math.PI / 2;
    // Village dirt/cobblestone lane (REAL photo PBR dirt + normal map!)
    const dirtMat = new T.MeshStandardMaterial({ map: rcDirt.map, normalMap: rcDirt.normalMap, normalScale: new T.Vector2(1.0, 1.0), color: 0xbba486, roughness: 0.93 });
    addMesh(new T.PlaneGeometry(OUTER_EAST_X - HWY_EAST_X, 9.5), dirtMat, (OUTER_EAST_X + HWY_EAST_X) / 2, 0.025, 180, scene, false, true).rotation.x = -Math.PI / 2;

    // Realistic Weathered Pedestrian Zebra Crosswalks around Central Chowk & Main Grid!
    const zebraMat = new T.MeshBasicMaterial({ map: Tex.zebraCrosswalk(), transparent: true, opacity: 0.86, depthWrite: false });
    const zebraGeo = new T.PlaneGeometry(10.8, 3.0);
    for (const ix of [-68, -24, 24, 68]) {
      for (const iz of [-24, 24]) {
        for (const s of [-1, 1]) {
          const zx = new T.Mesh(zebraGeo, zebraMat);
          zx.rotation.x = -Math.PI / 2;
          zx.position.set(ix, 0.044, iz + s * 7.6);
          scene.add(zx);
          const zz = new T.Mesh(zebraGeo, zebraMat);
          zz.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
          zz.position.set(ix + s * 7.6, 0.044, iz);
          scene.add(zz);
        }
      }
    }

    // Grove Mohalla Cul-de-Sac
    addMesh(new T.PlaneGeometry(GROVE_CX - 116, 10.5), roadHMat, (GROVE_CX + 116) / 2, 0.032, GROVE_CZ, scene, false, true).rotation.x = -Math.PI / 2;
    addMesh(new T.CircleGeometry(13.5, 28), crossMat, GROVE_CX, 0.036, GROVE_CZ, scene, false, true).rotation.x = -Math.PI / 2;
    addMesh(new T.CylinderGeometry(4.2, 4.4, 0.24, 20), curbMat, GROVE_CX, 0.12, GROVE_CZ, scene, false, true);
    addMesh(new T.CylinderGeometry(3.8, 3.8, 0.26, 20), parkGrassMat, GROVE_CX, 0.13, GROVE_CZ, scene, false, true);
    circleColliders.push({ x: GROVE_CX, z: GROVE_CZ, r: 4.3, topY: 0.4 });

    // Parking Lots & Garages
    const lotMat = new T.MeshStandardMaterial({ color: 0x33363b, normalMap: aH.normalMap, normalScale: new T.Vector2(0.6, 0.6), roughness: 0.86 });
    addMesh(new T.BoxGeometry(16, 0.06, 12), lotMat, 46, 0.145, -36, scene, false, true);
    addMesh(new T.PlaneGeometry(24, 22), lotMat, -214, 0.028, 152, scene, false, true).rotation.x = -Math.PI / 2;

    // 4. Shared Real Photo PBR Architecture Helpers (ZERO flat Minecraft boxes!)
    const darkTrim = new T.MeshStandardMaterial({ map: rcTrim.map, normalMap: rcTrim.normalMap, normalScale: new T.Vector2(0.7, 0.7), color: 0x3b3d42, roughness: 0.62, metalness: 0.28 });
    const plinthMat = new T.MeshStandardMaterial({ map: rcConc.map, normalMap: rcConc.normalMap, normalScale: new T.Vector2(0.9, 0.9), color: 0x767068, roughness: 0.86 });
    const pilasterMat = new T.MeshStandardMaterial({ map: rcConc.map, normalMap: rcConc.normalMap, normalScale: new T.Vector2(0.8, 0.8), color: 0xa69e92, roughness: 0.78 });
    const steelMat = new T.MeshStandardMaterial({ map: rcMetalConc.map, normalMap: rcMetalConc.normalMap, normalScale: new T.Vector2(0.6, 0.6), color: 0x626973, metalness: 0.68, roughness: 0.38 });
    const tankMat = new T.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.44, metalness: 0.32 });
    const acMat = new T.MeshStandardMaterial({ color: 0xc2c6cc, roughness: 0.48, metalness: 0.42 });
    const roofMatShared = new T.MeshStandardMaterial({ map: rcConc.map, normalMap: rcConc.normalMap, normalScale: new T.Vector2(0.6, 0.6), color: 0x524f4b, roughness: 0.92 });
    const chhajjaMat = new T.MeshStandardMaterial({ map: rcConc.map, normalMap: rcConc.normalMap, normalScale: new T.Vector2(0.55, 0.55), color: 0xbcb3a4, roughness: 0.82 });
    const winFrameMat = new T.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.46, metalness: 0.52 });
    const archShutterMat = new T.MeshStandardMaterial({ map: rcMetalConc.map, color: 0x5c636c, roughness: 0.42, metalness: 0.62 });
    const terracottaMat = new T.MeshStandardMaterial({ color: 0x9b4f34, roughness: 0.78, metalness: 0.04 });
    const archSolarMat = new T.MeshStandardMaterial({ color: 0x152742, emissive: 0x0b1a33, emissiveIntensity: 0.24, roughness: 0.16, metalness: 0.78 });
    const dishMat = new T.MeshStandardMaterial({ color: 0xd9dde2, roughness: 0.42, metalness: 0.28, side: T.DoubleSide });
    const railingGlassMat = new T.MeshStandardMaterial({ color: 0x7cb2cc, roughness: 0.12, metalness: 0.35, transparent: true, opacity: 0.52 });
    const foliageBoxMat = new T.MeshStandardMaterial({ color: 0x3b6e35, roughness: 0.88 });
    const sconceGlowMat = new T.MeshStandardMaterial({ color: 0xffe4a8, emissive: 0xffb85c, emissiveIntensity: 0.55, roughness: 0.3 });
    const roofBeaconMat = new T.MeshBasicMaterial({ color: 0xff3b30 });
    const glassBayMat1 = new T.MeshStandardMaterial({ map: rcLit1, emissiveMap: rcLit1, emissive: new T.Color(0xffd28a), emissiveIntensity: 0.22, roughness: 0.14, metalness: 0.58 });
    const glassBayMat2 = new T.MeshStandardMaterial({ map: rcLit2, emissiveMap: rcLit2, emissive: new T.Color(0xffdfa6), emissiveIntensity: 0.20, roughness: 0.14, metalness: 0.58 });
    const glassBayDark = new T.MeshStandardMaterial({ map: rcDarkInt, roughness: 0.12, metalness: 0.66 });
    buildingEmissiveMats.push(glassBayMat1, glassBayMat2);
    nightSigns.push(sconceGlowMat);
    const aoMat = new T.MeshBasicMaterial({ map: Tex.wallAO(), transparent: true, depthWrite: false, opacity: 0.82 });
    const buildingMatCache = {};

    // Shared unit geometries for crisp low-allocation architectural detailing across all buildings
    const _uBox = new T.BoxGeometry(1, 1, 1);
    const _uCyl8 = new T.CylinderGeometry(0.5, 0.5, 1, 8);
    const _uCyl12 = new T.CylinderGeometry(0.5, 0.5, 1, 12);
    const _uDish = new T.SphereGeometry(0.55, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.42);
    const _uTankRib = new T.TorusGeometry(0.66, 0.04, 6, 14);
    const _uFoliage = new T.DodecahedronGeometry(0.24, 0);
    const _uPlane = new T.PlaneGeometry(1, 1);
    const pipeMat = new T.MeshStandardMaterial({ color: 0x525861, roughness: 0.44, metalness: 0.65 });
    const elecBoxMat = new T.MeshStandardMaterial({ color: 0x6f757d, roughness: 0.52, metalness: 0.48 });
    const ventMat = new T.MeshStandardMaterial({ color: 0x454a52, roughness: 0.58, metalness: 0.55 });
    // Soft additive fake-bloom neon halo texture (ZERO PointLights, ZERO offscreen bloom!)
    const neonHaloTex = (() => {
      const c = document.createElement('canvas'); c.width = 128; c.height = 64;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(64, 32, 4, 64, 32, 62);
      g.addColorStop(0.0, 'rgba(255,255,255,0.92)');
      g.addColorStop(0.32, 'rgba(255,255,255,0.42)');
      g.addColorStop(0.7, 'rgba(255,255,255,0.08)');
      g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 64);
      const t = new T.CanvasTexture(c);
      t.encoding = T.sRGBEncoding;
      return t;
    })();
    const neonAccentMats = [];
    const neonHaloMats = [];
    const lodMidDetails = [];
    const regNeonMat = (hex) => {
      const col = new T.Color(hex);
      const m = new T.MeshBasicMaterial({ color: col.clone() });
      m.userData = { baseColor: col };
      neonAccentMats.push(m);
      return m;
    };
    const regHaloMat = (hex, op = 0.34) => {
      const col = new T.Color(hex);
      const m = new T.MeshBasicMaterial({
        map: neonHaloTex, color: col, transparent: true, opacity: 0.0,
        blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide
      });
      m.userData = { baseOp: op };
      neonHaloMats.push(m);
      return m;
    };
    const addFacadeGreebling = (parent, w, h, d, style, isTall, seed) => {
      // 1) Galvanized vertical conduit/rainwater pipes with clamp collars on building corners
      const pipeX = w * 0.5 - 0.55;
      const pipeZ = d * 0.5 + 0.14;
      for (const side of [-1, 1]) {
        const px = side * pipeX;
        const pz = side === 1 ? pipeZ : -pipeZ;
        addArch(_uCyl8, pipeMat, 0.12, h - 0.4, 0.12, px, h * 0.5 + 0.1, pz, parent, false, false);
        const step = Math.max(3.6, h / 5);
        for (let cy = 2.2; cy < h - 0.8; cy += step) {
          addBoxS(darkTrim, 0.24, 0.08, 0.22, px, cy, pz - (side === 1 ? 0.04 : -0.04), parent, false, false);
        }
      }
      // 2) Staggered wall-mounted split AC condenser boxes + steel L-brackets (classic GTA SA/Mumbai detail!)
      if (!isTall && style !== 'modern') {
        const acFloors = Math.min(3, Math.max(1, Math.floor((h - 4.2) / 3.4)));
        const slots = w >= 12 ? [-w * 0.34, w * 0.32] : [w * 0.28];
        for (let fl = 0; fl < acFloors; fl++) {
          const ay = 4.5 + fl * 3.4;
          if (ay > h - 1.6) break;
          const ax = slots[(fl + Math.abs(seed)) % slots.length];
          const fDir = (fl % 2 === 0) ? 1 : -1;
          const az = fDir * (d * 0.5 + 0.24);
          addBoxS(acMat, 0.86, 0.56, 0.38, ax, ay, az, parent, false, false);
          addBoxS(winFrameMat, 0.40, 0.40, 0.06, ax - 0.14, ay, az + fDir * 0.19, parent, false, false);
          addBoxS(steelMat, 0.06, 0.24, 0.38, ax - 0.30, ay - 0.32, az - fDir * 0.08, parent, false, false);
          addBoxS(steelMat, 0.06, 0.24, 0.38, ax + 0.30, ay - 0.32, az - fDir * 0.08, parent, false, false);
        }
      }
      // 3) Ground-floor electrical meter box & telecom junction cabinet near plinth
      const ex = -w * 0.42;
      addBoxS(elecBoxMat, 0.72, 0.96, 0.28, ex, 1.48, d * 0.5 + 0.15, parent, false, false);
      addBoxS(darkTrim, 0.78, 0.06, 0.32, ex, 1.98, d * 0.5 + 0.16, parent, false, false);
      addBoxS(ventMat, 0.46, 0.26, 0.06, ex, 1.66, d * 0.5 + 0.28, parent, false, false);
    };
    const addArch = (geo, mat, sx, sy, sz, x, y, z, parent, cast = false, recv = true) => {
      const m = new T.Mesh(geo, mat);
      m.scale.set(sx, sy, sz);
      m.position.set(x, y, z);
      m.castShadow = cast;
      m.receiveShadow = recv;
      parent.add(m);
      return m;
    };
    const addBoxS = (mat, sx, sy, sz, x, y, z, parent, cast = false, recv = true) => addArch(_uBox, mat, sx, sy, sz, x, y, z, parent, cast, recv);

    function getBuildingMat(color, cols, rows, style) {
      const k = `${color}_${cols}_${rows}_${style}`;
      if (buildingMatCache[k]) return buildingMatCache[k];
      const fSet = Tex.buildingFacadePBR(color, cols, rows, style);
      const bMat = new T.MeshStandardMaterial({
        map: fSet.map, normalMap: fSet.normalMap, normalScale: new T.Vector2(1.15, 1.15),
        roughnessMap: fSet.roughnessMap, emissiveMap: fSet.emissiveMap,
        emissive: new T.Color(0xffcf82), emissiveIntensity: 0.04,
        roughness: 0.80, metalness: style === 'modern' ? 0.30 : 0.06
      });
      buildingEmissiveMats.push(bMat);
      buildingMatCache[k] = bMat;
      return bMat;
    }

    function addWindowTrimSet(parent, faceW, faceH, cols, rows, style, ox, oz, rotY, maxRows = 4, maxCols = 5, minY = 2.2) {
      const fGrp = new T.Group();
      fGrp.position.set(ox, 0, oz);
      fGrp.rotation.y = rotY;
      const topPad = 24, groundH = 512 * 0.22;
      const fh = (512 - groundH - topPad) / rows;
      const padX = 512 / (cols + 0.65);
      const wwPx = Math.min(72, padX * 0.62);
      const whPx = Math.min(74, fh * 0.64);
      const winW = (wwPx / 512) * faceW;
      const winH = (whPx / 512) * faceH;
      const colStep = cols > maxCols ? Math.ceil(cols / maxCols) : 1;
      const rowStart = Math.max(0, rows - maxRows);
      const isHeritage = style === 'heritage';
      const isModern = style === 'modern';
      const shadeMat = isHeritage ? terracottaMat : chhajjaMat;

      for (let r = rowStart; r < rows; r++) {
        const yTopPx = topPad + r * fh + 10;
        const yCenter = faceH * (1 - (yTopPx + whPx * 0.5) / 512);
        const yTop = yCenter + winH * 0.5;
        const yBot = yCenter - winH * 0.5;
        if (yBot < minY) continue; // Keep clear of ground-floor storefronts & shop signs

        for (let c = 0; c < cols; c += colStep) {
          const wxPx = padX * (c + 0.32) + wwPx * 0.5;
          const xCenter = (wxPx / 512 - 0.5) * faceW;

          if (isModern) {
            // Sleek architectural fin frame + lower louver sill
            addBoxS(winFrameMat, winW + 0.16, 0.10, 0.22, xCenter, yTop + 0.04, 0.09, fGrp);
            addBoxS(steelMat, winW + 0.22, 0.11, 0.28, xCenter, yBot - 0.04, 0.12, fGrp);
            addBoxS(winFrameMat, 0.09, winH + 0.08, 0.18, xCenter - winW * 0.5 - 0.04, yCenter, 0.08, fGrp);
            addBoxS(winFrameMat, 0.09, winH + 0.08, 0.18, xCenter + winW * 0.5 + 0.04, yCenter, 0.08, fGrp);
          } else {
            // Classic Indian concrete chhajja sunshade + side cheek brackets + projecting sill + jambs
            addBoxS(shadeMat, winW + 0.56, 0.11, 0.54, xCenter, yTop + 0.10, 0.25, fGrp);
            addBoxS(darkTrim, winW + 0.58, 0.04, 0.56, xCenter, yTop + 0.16, 0.26, fGrp);
            addBoxS(chhajjaMat, 0.08, 0.28, 0.42, xCenter - winW * 0.46, yTop - 0.06, 0.19, fGrp);
            addBoxS(chhajjaMat, 0.08, 0.28, 0.42, xCenter + winW * 0.46, yTop - 0.06, 0.19, fGrp);
            addBoxS(chhajjaMat, winW + 0.30, 0.11, 0.28, xCenter, yBot - 0.06, 0.12, fGrp);
            addBoxS(winFrameMat, 0.09, winH + 0.04, 0.14, xCenter - winW * 0.5 - 0.02, yCenter, 0.05, fGrp);
            addBoxS(winFrameMat, 0.09, winH + 0.04, 0.14, xCenter + winW * 0.5 + 0.02, yCenter, 0.05, fGrp);
            // Center vertical window mullion bar
            addBoxS(winFrameMat, 0.06, winH, 0.10, xCenter, yCenter, 0.04, fGrp);
          }
        }
      }
      parent.add(fGrp);
    }

    function addBalconyUnit(parent, bw, bd, y, zFace, isModern, hasPlanter) {
      const g = new T.Group();
      g.position.set(0, y, zFace);
      // Cantilevered slab + stepped lip edge
      addBoxS(pilasterMat, bw, 0.18, bd, 0, 0, bd * 0.5, g, false, true);
      addBoxS(darkTrim, bw + 0.10, 0.07, bd + 0.08, 0, -0.09, bd * 0.5, g, false, true);
      // Under-slab structural corbel brackets
      const brCount = bw > 5 ? 3 : 2;
      for (let i = 0; i < brCount; i++) {
        const bx = brCount === 2 ? (i === 0 ? -bw * 0.36 : bw * 0.36) : (-bw * 0.38 + i * bw * 0.38);
        addBoxS(chhajjaMat, 0.16, 0.42, bd * 0.72, bx, -0.26, bd * 0.32, g);
      }
      // 3-sided balustrade (glass panel on modern towers, wrought-steel balusters on stucco/brick/heritage)
      addBoxS(steelMat, bw + 0.04, 0.08, 0.10, 0, 0.94, bd - 0.05, g);
      addBoxS(steelMat, 0.10, 0.08, bd, -bw * 0.5 + 0.05, 0.94, bd * 0.5, g);
      addBoxS(steelMat, 0.10, 0.08, bd, bw * 0.5 - 0.05, 0.94, bd * 0.5, g);
      if (isModern) {
        addBoxS(railingGlassMat, bw - 0.12, 0.80, 0.06, 0, 0.50, bd - 0.05, g, false, false);
        addBoxS(railingGlassMat, 0.06, 0.80, bd - 0.08, -bw * 0.5 + 0.05, 0.50, bd * 0.5, g, false, false);
        addBoxS(railingGlassMat, 0.06, 0.80, bd - 0.08, bw * 0.5 - 0.05, 0.50, bd * 0.5, g, false, false);
        for (const px of [-bw * 0.48, 0, bw * 0.48]) addBoxS(steelMat, 0.08, 0.88, 0.08, px, 0.50, bd - 0.05, g);
      } else {
        addBoxS(chhajjaMat, bw, 0.16, 0.12, 0, 0.16, bd - 0.06, g);
        const step = Math.max(0.55, bw / 10);
        for (let rx = -bw * 0.46; rx <= bw * 0.46 + 0.02; rx += step) {
          addBoxS(steelMat, 0.06, 0.82, 0.06, rx, 0.54, bd - 0.05, g);
        }
        for (let rz = 0.25; rz < bd - 0.08; rz += 0.36) {
          addBoxS(steelMat, 0.06, 0.82, 0.06, -bw * 0.5 + 0.05, 0.54, rz, g);
          addBoxS(steelMat, 0.06, 0.82, 0.06, bw * 0.5 - 0.05, 0.54, rz, g);
        }
      }
      // Balcony sliding/wood doorway backing
      addBoxS(winFrameMat, Math.min(2.0, bw * 0.34), 2.1, 0.12, 0, 1.12, 0.04, g);
      addBoxS(glassBayDark, Math.min(1.76, bw * 0.30), 1.9, 0.14, 0, 1.12, 0.05, g);
      // Optional flower planter box with green shrubs along the railing!
      if (hasPlanter) {
        const px = -bw * 0.26;
        addBoxS(terracottaMat, Math.min(1.6, bw * 0.26), 0.28, 0.30, px, 0.92, bd + 0.04, g);
        for (const fx of [-0.36, 0, 0.36]) {
          addArch(_uFoliage, foliageBoxMat, 0.92, 0.85, 0.82, px + fx * Math.min(1, bw * 0.18), 1.16, bd + 0.04, g);
        }
      }
      parent.add(g);
    }

    function addAwningDetailed(parent, awW, y, faceDir, isNS) {
      const aMat = new T.MeshStandardMaterial({ map: Tex.awning(0x6b2820, 0xd8cfbc), roughness: 0.86 });
      const g = new T.Group();
      const rot = isNS ? (faceDir > 0 ? 0 : Math.PI) : (faceDir > 0 ? Math.PI / 2 : -Math.PI / 2);
      g.rotation.y = rot;
      // Sloped striped canopy
      const canopy = addBoxS(aMat, awW, 0.10, 2.15, 0, y, 0.98, g, false, true);
      canopy.rotation.x = 0.26;
      // Front hanging scalloped valance trim
      addBoxS(terracottaMat, awW + 0.04, 0.30, 0.08, 0, y - 0.36, 2.02, g);
      // Side end-caps + steel top wall mounting bar
      addBoxS(darkTrim, awW + 0.10, 0.12, 0.14, 0, y + 0.28, 0.06, g);
      for (const sx of [-awW * 0.48, awW * 0.48]) {
        const cap = addBoxS(darkTrim, 0.07, 0.22, 2.12, sx, y - 0.06, 0.98, g);
        cap.rotation.x = 0.26;
        // Diagonal wall-mounted support strut (keeps sidewalk fully clear!)
        const strut = addBoxS(steelMat, 0.07, 0.07, 1.55, sx, y - 0.42, 0.72, g);
        strut.rotation.x = -0.52;
      }
      // Corrugated steel roller shutter housing right under the canopy
      addBoxS(archShutterMat, awW * 0.94, 0.34, 0.32, 0, y - 0.08, 0.16, g);
      parent.add(g);
      return g;
    }

    function addDetailedRoof(parent, w, h, d, style, penthouse, skipRoofProps) {
      if (skipRoofProps) return;
      const roofY = h + 0.28;
      // Stairwell / Elevator Penthouse cabin with framed metal door & vent hood
      if (penthouse || h > 10.5) {
        const pw = Math.min(w * 0.42, 6.2), pd = Math.min(d * 0.36, 5.2), ph = 2.6;
        const px = -w * 0.16, pz = -d * 0.16;
        addBoxS(pilasterMat, pw, ph, pd, px, roofY + ph * 0.5, pz, parent, false, true);
        addBoxS(darkTrim, pw + 0.38, 0.22, pd + 0.38, px, roofY + ph + 0.08, pz, parent, false, true);
        // Framed steel stairwell door facing front
        addBoxS(winFrameMat, 1.15, 2.02, 0.10, px, roofY + 1.01, pz + pd * 0.5 + 0.03, parent);
        addBoxS(steelMat, 0.95, 1.88, 0.12, px, roofY + 1.0, pz + pd * 0.5 + 0.04, parent);
        // Louvered exhaust vent box on penthouse side
        addBoxS(acMat, 0.85, 0.65, 0.32, px + pw * 0.5 + 0.12, roofY + ph * 0.62, pz, parent);
      }

      // Ribbed overhead Sintex water tank on 4-leg braced steel tripod stand
      const tx = w * 0.24, tz = -d * 0.24;
      addArch(_uCyl12, tankMat, 1.32, 1.32, 1.32, tx, roofY + 1.72, tz, parent);
      addArch(_uCyl12, darkTrim, 1.40, 0.18, 1.40, tx, roofY + 2.42, tz, parent);
      addArch(_uCyl8, tankMat, 0.42, 0.16, 0.42, tx, roofY + 2.56, tz, parent);
      for (const ry of [1.38, 1.72, 2.06]) {
        const rib = new T.Mesh(_uTankRib, darkTrim);
        rib.rotation.x = Math.PI / 2; rib.position.set(tx, roofY + ry, tz); parent.add(rib);
      }
      addBoxS(darkTrim, 1.24, 0.10, 1.24, tx, roofY + 1.02, tz, parent);
      for (const lx of [-0.46, 0.46]) for (const lz of [-0.46, 0.46]) {
        addBoxS(steelMat, 0.10, 1.02, 0.10, tx + lx, roofY + 0.51, tz + lz, parent);
      }
      // Outlet pipe drop
      addArch(_uCyl8, steelMat, 0.10, 1.35, 0.10, tx - 0.52, roofY + 0.68, tz + 0.35, parent);

      // Dual AC condenser units on concrete pad with dark circular fan grilles
      const ax = w * 0.20, az = d * 0.22;
      addBoxS(plinthMat, 2.55, 0.16, 0.96, ax, roofY + 0.08, az, parent);
      for (const off of [-0.62, 0.62]) {
        addBoxS(acMat, 1.08, 0.78, 0.64, ax + off, roofY + 0.54, az, parent);
        const fan = addArch(_uCyl8, winFrameMat, 0.52, 0.06, 0.52, ax + off - 0.12, roofY + 0.56, az + 0.32, parent);
        fan.rotation.x = Math.PI / 2;
      }

      // Angled Solar Panel Array (modern sustainable Indian rooftop!)
      if (w >= 9.5 && d >= 8.5) {
        const sx = -w * 0.22, sz = d * 0.22;
        for (const pOff of [-0.95, 0.95]) {
          addBoxS(steelMat, 0.10, 0.82, 0.10, sx + pOff, roofY + 0.41, sz - 0.45, parent);
          addBoxS(steelMat, 0.10, 0.32, 0.10, sx + pOff, roofY + 0.16, sz + 0.55, parent);
          const panel = addBoxS(archSolarMat, 1.65, 0.07, 1.35, sx + pOff, roofY + 0.62, sz + 0.05, parent);
          panel.rotation.x = 0.42;
          const pFrame = addBoxS(steelMat, 1.72, 0.05, 1.42, sx + pOff, roofY + 0.59, sz + 0.05, parent);
          pFrame.rotation.x = 0.42;
        }
      }

      // Tilted parabolic satellite dish on mount pole (non-modern or mid-rise)
      if (style !== 'modern' || h < 20) {
        const dx = -w * 0.34, dz = -d * 0.02;
        addArch(_uCyl8, steelMat, 0.10, 0.95, 0.10, dx, roofY + 0.48, dz, parent);
        const dish = new T.Mesh(_uDish, dishMat);
        dish.position.set(dx, roofY + 1.08, dz + 0.08);
        dish.rotation.set(-0.95, 0.45, 0);
        parent.add(dish);
        addBoxS(winFrameMat, 0.05, 0.05, 0.52, dx + 0.08, roofY + 1.18, dz + 0.26, parent);
      }

      // Telecom / TV Antenna Mast (taller spire with aviation red beacon on skyscrapers!)
      if (h >= 24) {
        const mh = Math.min(9.5, h * 0.24);
        const mx = w * 0.28, mz = -d * 0.05;
        addArch(_uCyl8, steelMat, 0.36, mh, 0.36, mx, roofY + mh * 0.5, mz, parent);
        addBoxS(steelMat, 1.6, 0.10, 0.10, mx, roofY + mh * 0.72, mz, parent);
        addBoxS(steelMat, 1.1, 0.10, 0.10, mx, roofY + mh * 0.86, mz, parent);
        const bc = addArch(_uFoliage, roofBeaconMat, 0.85, 0.85, 0.85, mx, roofY + mh + 0.2, mz, parent, false, false);
        beaconLights.push(bc);
      } else {
        addArch(_uCyl8, steelMat, 0.10, 2.8, 0.10, -w * 0.30, roofY + 1.4, -d * 0.28, parent);
        addBoxS(steelMat, 1.15, 0.06, 0.06, -w * 0.30, roofY + 2.45, -d * 0.28, parent);
        addBoxS(steelMat, 0.75, 0.06, 0.06, -w * 0.30, roofY + 2.75, -d * 0.28, parent);
      }

      // Large commercial HVAC duct box + skylight hatch + steel pipe vents + electrical cabinet
      if (w >= 16) {
        addBoxS(acMat, 2.8, 1.25, 1.9, 0.5, roofY + 0.62, 0.5, parent);
        addBoxS(steelMat, 1.6, 0.55, 0.85, 2.2, roofY + 0.42, 0.5, parent);
        addBoxS(ventMat, 0.12, 0.95, 0.12, 1.4, roofY + 1.55, 0.2, parent);
        // Rooftop glass skylight hatch with steel frame
        addBoxS(darkTrim, 2.2, 0.32, 1.6, -0.4, roofY + 0.16, -d * 0.24, parent);
        addBoxS(railingGlassMat, 1.9, 0.12, 1.3, -0.4, roofY + 0.34, -d * 0.24, parent, false, false);
      }
      // Small rooftop electrical junction box & twin exhaust mushroom vents
      addBoxS(elecBoxMat, 0.68, 0.78, 0.42, w * 0.32, roofY + 0.39, 0.15, parent);
      for (const vx of [-w * 0.10, w * 0.06]) {
        addArch(_uCyl8, pipeMat, 0.22, 0.68, 0.22, vx, roofY + 0.34, -d * 0.34, parent);
        addArch(_uCyl8, darkTrim, 0.42, 0.14, 0.42, vx, roofY + 0.72, -d * 0.34, parent);
      }
    }

    function addBuilding(x, z, w, h, d, opts = {}) {
      const {
        color = 0xbcb0a0, cols = 4, rows = Math.max(2, Math.round(h / 3.4)),
        style = 'stucco', sign = null, signBg = '#5c231c', signSub = '',
        signFace = 'south', awning = false, balcony = false, penthouse = false, simple = false,
        alwaysShow = false, skipRoofProps = false
      } = opts;
      const bMat = getBuildingMat(color, cols, rows, style);
      const mats = [bMat, bMat, roofMatShared, roofMatShared, bMat, bMat];
      const grp = new T.Group(); grp.position.set(x, 0.14, z);
      const isModern = style === 'modern';
      const isTall = h >= 20;

      // Stepped stone foundation plinth + water-table drip molding
      addBoxS(plinthMat, w + 0.54, 0.74, d + 0.54, 0, 0.37, 0, grp, false, true);
      addBoxS(darkTrim, w + 0.32, 0.26, d + 0.32, 0, 0.87, 0, grp, false, true);
      addBoxS(chhajjaMat, w + 0.38, 0.12, d + 0.38, 0, 1.02, 0, grp, false, true);

      // Main architectural shell
      const body = new T.Mesh(new T.BoxGeometry(w, h, d), mats);
      body.position.y = h / 2; body.castShadow = !simple; body.receiveShadow = true; grp.add(body);

      // Double-tier overhanging crown cornice + recessed parapet walls + coping cap & corner piers
      addBoxS(chhajjaMat, w + 0.52, 0.26, d + 0.52, 0, h - 0.04, 0, grp, false, true);
      addBoxS(darkTrim, w + 0.82, 0.34, d + 0.82, 0, h + 0.18, 0, grp, false, true);
      const pw = 0.42, ph = 0.84;
      addBoxS(pilasterMat, w + 0.34, ph, pw, 0, h + ph * 0.5 + 0.26, d / 2, grp, false, true);
      addBoxS(pilasterMat, w + 0.34, ph, pw, 0, h + ph * 0.5 + 0.26, -d / 2, grp, false, true);
      addBoxS(pilasterMat, pw, ph, d - 0.1, w / 2, h + ph * 0.5 + 0.26, 0, grp, false, true);
      addBoxS(pilasterMat, pw, ph, d - 0.1, -w / 2, h + ph * 0.5 + 0.26, 0, grp, false, true);
      // Parapet coping cap trim (breaks the flat roof rim with light-catching edges!)
      const capY = h + ph + 0.30;
      addBoxS(chhajjaMat, w + 0.52, 0.14, pw + 0.18, 0, capY, d / 2, grp, false, true);
      addBoxS(chhajjaMat, w + 0.52, 0.14, pw + 0.18, 0, capY, -d / 2, grp, false, true);
      addBoxS(chhajjaMat, pw + 0.18, 0.14, d + 0.12, w / 2, capY, 0, grp, false, true);
      addBoxS(chhajjaMat, pw + 0.18, 0.14, d + 0.12, -w / 2, capY, 0, grp, false, true);

      // Real 3D corner pilasters with base pedestals, top capitals & parapet finials!
      const pThick = 0.50;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const px = sx * (w / 2 + 0.05), pz = sz * (d / 2 + 0.05);
        addBoxS(pilasterMat, pThick, h + 0.2, pThick, px, h / 2, pz, grp, false, true);
        addBoxS(plinthMat, pThick + 0.20, 1.15, pThick + 0.20, px, 0.58, pz, grp, false, true);
        addBoxS(chhajjaMat, pThick + 0.22, 0.30, pThick + 0.22, px, h - 0.22, pz, grp, false, true);
        addBoxS(darkTrim, pThick + 0.18, 1.12, pThick + 0.18, px, h + 0.62, pz, grp, false, true);
        addBoxS(chhajjaMat, pThick + 0.28, 0.18, pThick + 0.28, px, h + 1.24, pz, grp, false, true);
      }

      // Ground-floor commercial fascia belt + architectural floor cornice ledges on ALL buildings!
      const bandCount = isTall ? Math.min(rows, 6) : Math.max(2, Math.min(rows, 4));
      const bandStep = h / bandCount;
      for (let fi = 1; fi < bandCount; fi++) {
        const fy = fi * bandStep;
        if (fy > 3.0 && fy < h - 1.5) {
          addBoxS(pilasterMat, w + 0.34, 0.22, d + 0.34, 0, fy, 0, grp, false, true);
          addBoxS(darkTrim, w + 0.28, 0.08, d + 0.28, 0, fy - 0.14, 0, grp, false, false);
        }
      }

      // Skyscraper vertical curtain-wall pilaster fins (kills boxy silhouette from far away!)
      if (isModern && isTall) {
        const finCountX = Math.max(2, Math.min(cols - 1, 5));
        for (let i = 1; i <= finCountX; i++) {
          const fx = -w * 0.5 + (w * i) / (finCountX + 1);
          addBoxS(steelMat, 0.28, h - 0.8, 0.34, fx, h * 0.5, d / 2 + 0.12, grp, false, true);
          addBoxS(steelMat, 0.28, h - 0.8, 0.34, fx, h * 0.5, -d / 2 - 0.12, grp, false, true);
        }
        const finCountZ = Math.max(2, Math.min(Math.round(d / 5), 4));
        for (let i = 1; i <= finCountZ; i++) {
          const fz = -d * 0.5 + (d * i) / (finCountZ + 1);
          addBoxS(steelMat, 0.34, h - 0.8, 0.28, w / 2 + 0.12, h * 0.5, fz, grp, false, true);
          addBoxS(steelMat, 0.34, h - 0.8, 0.28, -w / 2 - 0.12, h * 0.5, fz, grp, false, true);
        }
      }

      // Distance-culled close-up 3D architectural geometry (window frames, chhajjas, balconies, rooftops!)
      const detail = new T.Group();
      if (!simple) {
        const aoDepth = 1.9;
        const aoN = new T.Mesh(new T.PlaneGeometry(w + 1.6, aoDepth), aoMat); aoN.rotation.set(-Math.PI / 2, 0, Math.PI); aoN.position.set(0, 0.02, -d / 2 - aoDepth / 2); grp.add(aoN);
        const aoS = new T.Mesh(new T.PlaneGeometry(w + 1.6, aoDepth), aoMat); aoS.rotation.set(-Math.PI / 2, 0, 0); aoS.position.set(0, 0.02, d / 2 + aoDepth / 2); grp.add(aoS);
      }

      // Ground-floor recessed lit interior storefront glass bays + jamb piers + transom + mullions!
      const bayM1 = ((Math.round(x) + Math.round(z)) & 1) === 0 ? glassBayMat1 : glassBayMat2;
      addBoxS(bayM1, w * 0.72, 2.55, 0.14, 0, 1.85, d / 2 + 0.05, detail, false, false);
      addBoxS(glassBayDark, w * 0.66, 2.55, 0.14, 0, 1.85, -d / 2 - 0.05, detail, false, false);
      addBoxS(darkTrim, w * 0.76, 0.18, 0.28, 0, 3.16, d / 2 + 0.10, detail);
      addBoxS(darkTrim, w * 0.70, 0.18, 0.28, 0, 3.16, -d / 2 - 0.10, detail);
      for (const sideS of [-1, 1]) {
        addBoxS(pilasterMat, 0.34, 2.75, 0.28, sideS * (w * 0.37), 1.88, d / 2 + 0.09, detail);
        addBoxS(pilasterMat, 0.34, 2.75, 0.28, sideS * (w * 0.34), 1.88, -d / 2 - 0.09, detail);
      }
      for (const mx of [-w * 0.18, 0, w * 0.18]) {
        addBoxS(winFrameMat, 0.13, 2.65, 0.20, mx, 1.85, d / 2 + 0.07, detail, false, false);
      }

      // Pixel-aligned 3D Window Frames, Sills & Indian Chhajja Sunshades on ALL 4 facades!
      const winMaxR = isTall ? 3 : 4;
      const winMaxC = simple ? 4 : 5;
      const minSouth = (sign && signFace === 'south') ? 4.8 : 2.2;
      const minNorth = (sign && signFace === 'north') ? 4.8 : 2.2;
      const minEast = (sign && signFace === 'east') ? 4.8 : 2.2;
      const minWest = (sign && signFace === 'west') ? 4.8 : 2.2;
      addWindowTrimSet(detail, w, h, cols, rows, style, 0, d / 2, 0, winMaxR, winMaxC, minSouth);
      addWindowTrimSet(detail, w, h, cols, rows, style, 0, -d / 2, Math.PI, winMaxR, winMaxC, minNorth);
      if (!simple || isTall) {
        const sideCols = Math.max(2, Math.round(cols * (d / w)));
        addWindowTrimSet(detail, d, h, sideCols, rows, style, w / 2, 0, Math.PI / 2, winMaxR, 3, minEast);
        addWindowTrimSet(detail, d, h, sideCols, rows, style, -w / 2, 0, -Math.PI / 2, winMaxR, 3, minWest);
      }

      // Rich 3D Balconies with corbels, 3-sided railings/glass & flower planters!
      const wantBalcony = balcony || (!isModern && h >= 7.6 && h <= 24);
      if (wantBalcony && h > 7) {
        const levels = h > 16 ? [5.1, 8.6, 12.1] : (h > 11.2 ? [5.1, 8.4] : [5.1]);
        const bw = Math.min(w * 0.62, 8.8);
        for (let bi = 0; bi < levels.length; bi++) {
          const by = levels[bi];
          if (by + 2.4 >= h) continue;
          addBalconyUnit(detail, bw, 1.18, by, d / 2, isModern, bi % 2 === 0);
          if (!simple && w >= 12 && bi === 0) {
            addBalconyUnit(detail, bw * 0.85, 1.08, by, -d / 2, isModern, false);
          }
        }
      }

      // Detailed Rooftop architecture (water tank + ribs, AC condensers, solar panels, dish, stairwell cabin, antenna, skylights & vents!)
      addDetailedRoof(detail, w, h, d, style, penthouse, skipRoofProps);

      // Architectural facade greebling (conduit pipes, staggered split-AC units + brackets, utility meter cabinets!)
      addFacadeGreebling(detail, w, h, d, style, isTall, Math.round(x + z));

      grp.add(detail);
      propDetails.push({ obj: detail, x, z });

      // Sleek Emissive Neon Trim & Soft Halo Cards on Hero/Landmark Buildings (zero PointLights!)
      if (sign && (isTall || alwaysShow)) {
        const neonPalette = {
          'METRO CINEMA': 0xff4d6d,
          'TAJ GRAND': 0xfbbf24,
          'MUMBAI BANK': 0x38bdf8,
          'DIAMOND BOURSE': 0x22d3ee,
          'METRO MALL': 0x34d399,
          'SEA VIEW TOWERS': 0x60a5fa,
          'VESU HEIGHTS': 0x2dd4bf,
          'PAY & SPRAY': 0xf59e0b,
          'DHABA EXPRESS': 0xfb923c,
          'CITY HOSPITAL': 0xef4444
        };
        const nHex = neonPalette[sign] || (isModern ? 0x38bdf8 : null);
        if (nHex != null) {
          const midGrp = new T.Group();
          const nMat = regNeonMat(nHex);
          const hMat = regHaloMat(nHex, isTall ? 0.36 : 0.28);
          if (isTall) {
            // Crown perimeter neon band + twin corner vertical pinstripe tubes!
            addBoxS(nMat, w + 0.52, 0.34, d + 0.52, 0, h + 0.04, 0, midGrp, false, false);
            for (const sx of [-1, 1]) {
              addBoxS(nMat, 0.20, h - 2.6, 0.20, sx * (w * 0.5 + 0.14), h * 0.5 + 0.6, d * 0.5 + 0.14, midGrp, false, false);
            }
            const haloTop = addArch(_uPlane, hMat, w * 1.35, 3.6, 1, 0, h + 0.1, d * 0.5 + 0.55, midGrp, false, false);
            haloTop.renderOrder = 3;
          } else {
            // Storefront marquee neon accent bar + soft fake-bloom halo
            const dir = signFace === 'south' ? 1 : (signFace === 'north' ? -1 : (signFace === 'east' ? 1 : -1));
            const isNS = (signFace === 'south' || signFace === 'north');
            const nw = Math.min(w * 0.88, 9.2);
            if (isNS) {
              addBoxS(nMat, nw, 0.14, 0.14, 0, 4.74, dir * (d * 0.5 + 0.30), midGrp, false, false);
              addBoxS(nMat, nw, 0.12, 0.12, 0, 3.04, dir * (d * 0.5 + 0.30), midGrp, false, false);
              addArch(_uPlane, hMat, nw * 1.25, 2.8, 1, 0, 3.9, dir * (d * 0.5 + 0.48), midGrp, false, false);
            } else {
              addBoxS(nMat, 0.14, 0.14, nw, dir * (w * 0.5 + 0.30), 4.74, 0, midGrp, false, false);
              addBoxS(nMat, 0.12, 0.12, nw, dir * (w * 0.5 + 0.30), 3.04, 0, midGrp, false, false);
              const hp = addArch(_uPlane, hMat, nw * 1.25, 2.8, 1, dir * (w * 0.5 + 0.48), 3.9, 0, midGrp, false, false);
              hp.rotation.y = Math.PI / 2;
            }
          }
          grp.add(midGrp);
          lodMidDetails.push({ obj: midGrp, x, z });
        }
      }

      if (sign) {
        const sTex = Tex.shopSign(sign, signBg, '#f2e6ca', signSub);
        const sMat = new T.MeshStandardMaterial({ map: sTex, emissiveMap: sTex, emissive: new T.Color(0xffe8c2), emissiveIntensity: 0.14, roughness: 0.45 });
        nightSigns.push(sMat);
        const sw = Math.min(w * 0.86, 8.6);
        const sMesh = new T.Mesh(new T.BoxGeometry(sw, 1.5, 0.24), sMat);
        // Framed sign bezel trim
        const sBezel = new T.Mesh(_uBox, darkTrim);
        sBezel.scale.set(sw + 0.22, 1.68, 0.16);
        if (signFace === 'south' || signFace === 'north') {
          const dir = signFace === 'south' ? 1 : -1;
          sMesh.position.set(0, 3.85, dir * (d / 2 + 0.22)); grp.add(sMesh);
          sBezel.position.set(0, 3.85, dir * (d / 2 + 0.15)); grp.add(sBezel);
          if (awning) {
            const aw = addAwningDetailed(detail, sw * 1.04, 2.95, dir, true);
            aw.position.z = dir * (d / 2);
          }
        } else {
          const dir = signFace === 'east' ? 1 : -1;
          sMesh.rotation.y = Math.PI / 2; sMesh.position.set(dir * (w / 2 + 0.22), 3.85, 0); grp.add(sMesh);
          sBezel.rotation.y = Math.PI / 2; sBezel.position.set(dir * (w / 2 + 0.15), 3.85, 0); grp.add(sBezel);
          if (awning) {
            const aw = addAwningDetailed(detail, sw * 1.04, 2.95, dir, false);
            aw.position.x = dir * (w / 2);
          }
        }
      }
      (alwaysShow ? scene : getChunk(x, z)).add(grp);
      addBoxCollider(x, z, w, d, 0.14 + h, sign || 'building');
      return grp;
    }

    const groveRoofMat = new T.MeshStandardMaterial({ map: rcTrim.map, normalMap: rcTrim.normalMap, color: 0x35583f, roughness: 0.84 });
    const tilePBR = Tex.roofTilePBR(4, 3);
    const clayRoofMat = new T.MeshStandardMaterial({ map: tilePBR.map, normalMap: tilePBR.normalMap, normalScale: new T.Vector2(1.15, 1.15), roughness: 0.88 });
    const doorWoodMat = new T.MeshStandardMaterial({ color: 0x4d311c, roughness: 0.72 });
    const brassKnobMat = new T.MeshStandardMaterial({ color: 0xd0a848, roughness: 0.28, metalness: 0.86 });
    function addBungalow(x, z, ry, wallCol = 0xc9c2b2, roofMat = groveRoofMat) {
      const grp = new T.Group(); grp.position.set(x, 0.14, z); grp.rotation.y = ry;
      const wMat = getBuildingMat(wallCol, 3, 1, 'stucco');
      // Stepped foundation plinth + base trim + walls + corner stone quoins
      addBoxS(plinthMat, 9.8, 0.50, 8.2, 0, 0.25, 0, grp, false, true);
      addBoxS(darkTrim, 9.48, 0.14, 7.88, 0, 0.54, 0, grp, false, true);
      addMesh(new T.BoxGeometry(9.2, 4.1, 7.6), [wMat, wMat, roofMatShared, roofMatShared, wMat, wMat], 0, 2.25, 0, grp, false, true);
      for (const sx of [-4.6, 4.6]) for (const sz of [-3.8, 3.8]) {
        addBoxS(pilasterMat, 0.38, 4.25, 0.38, sx, 2.2, sz, grp, false, true);
        addBoxS(chhajjaMat, 0.48, 0.22, 0.48, sx, 4.22, sz, grp, false, true);
      }
      // Overhanging hipped tile roof + layered eaves fascia board + chimney w/ terracotta flue cap!
      addMesh(new T.ConeGeometry(7.55, 2.8, 4), roofMat, 0, 5.65, 0, grp, false, true).rotation.y = Math.PI / 4;
      addBoxS(darkTrim, 10.0, 0.24, 8.4, 0, 4.34, 0, grp, false, true);
      addBoxS(chhajjaMat, 9.65, 0.12, 8.05, 0, 4.18, 0, grp, false, true);
      addBoxS(pilasterMat, 0.86, 1.9, 0.86, 2.6, 6.25, -1.8, grp, false, false);
      addBoxS(chhajjaMat, 1.04, 0.14, 1.04, 2.6, 7.22, -1.8, grp, false, false);
      addArch(_uCyl8, terracottaMat, 0.42, 0.34, 0.42, 2.6, 7.42, -1.8, grp, false, false);

      // Detailed covered front porch deck, steps, column pedestals/capitals & 3-sided balustrade!
      addBoxS(plinthMat, 6.0, 0.44, 2.6, 0, 0.22, 4.9, grp, false, true);
      addBoxS(plinthMat, 2.8, 0.24, 0.86, 0, 0.12, 6.32, grp, false, true);
      addBoxS(chhajjaMat, 2.9, 0.08, 0.92, 0, 0.25, 6.34, grp, false, true);
      addBoxS(darkTrim, 6.1, 0.22, 2.72, 0, 3.16, 4.9, grp, false, true);
      addBoxS(chhajjaMat, 5.95, 0.10, 2.55, 0, 3.02, 4.9, grp, false, true);
      for (const px of [-2.45, 2.45]) {
        addArch(_uCyl12, pilasterMat, 0.28, 2.55, 0.28, px, 1.72, 5.85, grp, false, true);
        addBoxS(plinthMat, 0.46, 0.34, 0.46, px, 0.56, 5.85, grp, false, true);
        addBoxS(chhajjaMat, 0.46, 0.18, 0.46, px, 2.94, 5.85, grp, false, true);
      }
      // Porch railings + vertical balusters (leaves central stair opening clear!)
      for (const side of [-1, 1]) {
        addBoxS(doorWoodMat, 1.25, 0.08, 0.10, side * 1.82, 1.18, 5.85, grp);
        addBoxS(doorWoodMat, 0.10, 0.08, 2.1, side * 2.82, 1.18, 4.82, grp);
        for (let bx = 1.32; bx <= 2.28; bx += 0.32) addBoxS(doorWoodMat, 0.06, 0.72, 0.06, side * bx, 0.80, 5.85, grp);
        for (let bz = 3.98; bz <= 5.62; bz += 0.34) addBoxS(doorWoodMat, 0.06, 0.72, 0.06, side * 2.82, 0.80, bz, grp);
        // Potted terracotta planter flanking the steps
        addArch(_uCyl8, terracottaMat, 0.46, 0.42, 0.46, side * 1.72, 0.22, 6.38, grp);
        addArch(_uFoliage, foliageBoxMat, 0.95, 0.95, 0.95, side * 1.72, 0.58, 6.38, grp);
      }

      // Paneled wooden front door with outer frame, lintel, brass handle & twin glowing sconces!
      addBoxS(winFrameMat, 1.42, 2.40, 0.14, 0, 1.50, 3.81, grp, false, false);
      addBoxS(doorWoodMat, 1.18, 2.24, 0.18, 0, 1.48, 3.84, grp, false, false);
      addBoxS(chhajjaMat, 1.56, 0.18, 0.26, 0, 2.74, 3.86, grp, false, false);
      addArch(_uFoliage, brassKnobMat, 0.24, 0.24, 0.24, 0.40, 1.40, 3.96, grp, false, false);
      for (const sx of [-1.05, 1.05]) {
        addBoxS(darkTrim, 0.14, 0.26, 0.14, sx, 2.12, 3.85, grp, false, false);
        addBoxS(sconceGlowMat, 0.10, 0.16, 0.10, sx, 2.12, 3.90, grp, false, false);
      }

      // 3D Window Frames, Sills & Indian Chhajja Sunshades on front, sides & back!
      const bDet = new T.Group();
      for (const [wx, wz, rot] of [
        [-2.8, 3.81, 0], [2.8, 3.81, 0],
        [-2.6, -3.81, Math.PI], [2.6, -3.81, Math.PI],
        [4.61, 1.5, Math.PI / 2], [4.61, -1.5, Math.PI / 2],
        [-4.61, 1.5, -Math.PI / 2], [-4.61, -1.5, -Math.PI / 2]
      ]) {
        const wg = new T.Group();
        wg.position.set(wx, 2.25, wz);
        wg.rotation.y = rot;
        addBoxS(glassBayDark, 1.32, 1.24, 0.08, 0, 0, 0.02, wg, false, false);
        addBoxS(winFrameMat, 1.46, 0.09, 0.14, 0, 0.64, 0.05, wg);
        addBoxS(winFrameMat, 0.09, 1.36, 0.14, -0.70, 0, 0.05, wg);
        addBoxS(winFrameMat, 0.09, 1.36, 0.14, 0.70, 0, 0.05, wg);
        addBoxS(winFrameMat, 0.06, 1.28, 0.11, 0, 0, 0.04, wg);
        addBoxS(chhajjaMat, 1.72, 0.10, 0.48, 0, 0.78, 0.22, wg);
        addBoxS(chhajjaMat, 1.58, 0.10, 0.28, 0, -0.68, 0.12, wg);
        // Painted wooden side shutters
        addBoxS(terracottaMat, 0.28, 1.24, 0.06, -0.88, 0, 0.04, wg);
        addBoxS(terracottaMat, 0.28, 1.24, 0.06, 0.88, 0, 0.04, wg);
        bDet.add(wg);
      }
      grp.add(bDet);
      propDetails.push({ obj: bDet, x, z });

      getChunk(x, z).add(grp);
      const rot90 = Math.abs(Math.sin(ry)) > 0.7;
      addBoxCollider(x, z, rot90 ? 7.6 : 9.2, rot90 ? 9.2 : 7.6, 6.4, 'house');
    }

    // 5. MUMBAI CENTRAL CHOWK + REAL MARBLE PLAZA & SCULPTED HERITAGE GHANTA GHAR
    addMesh(new T.BoxGeometry(24, 0.24, 24), new T.MeshStandardMaterial({ map: rcMarble.map, normalMap: rcMarble.normalMap, normalScale: new T.Vector2(0.85, 0.85), color: 0xd4cbc0, roughness: 0.62 }), 0, 0.16, 0, scene, false, true);
    const towerMat = new T.MeshStandardMaterial({ map: rcBrick.map, normalMap: rcBrick.normalMap, normalScale: new T.Vector2(1.15, 1.15), color: 0xba846a, roughness: 0.84 });
    const stoneMat = new T.MeshStandardMaterial({ map: rcConc.map, normalMap: rcConc.normalMap, normalScale: new T.Vector2(0.85, 0.85), color: 0xc8beb0, roughness: 0.76 });
    const copperMat = new T.MeshStandardMaterial({ color: 0x3a645a, roughness: 0.36, metalness: 0.62 });
    const brassMat = new T.MeshStandardMaterial({ color: 0xc8a44e, roughness: 0.28, metalness: 0.82 });
    const clockMat = new T.MeshStandardMaterial({ map: Tex.clockFace(), emissiveMap: Tex.clockFace(), emissive: new T.Color(0xffdfa0), emissiveIntensity: 0.28 });
    nightSigns.push(clockMat);

    // Stepped heritage plinth, corner pilasters, triple cornices, copper dome & finial spire!
    addMesh(new T.BoxGeometry(5.6, 0.6, 5.6), stoneMat, 0, 0.45, -4);
    addMesh(new T.BoxGeometry(4.8, 1.35, 4.8), stoneMat, 0, 1.35, -4);
    addMesh(new T.BoxGeometry(5.1, 0.28, 5.1), darkTrim, 0, 2.08, -4);
    addMesh(new T.BoxGeometry(3.5, 9.8, 3.5), towerMat, 0, 6.95, -4);
    for (const sx of [-1.75, 1.75]) for (const sz of [-1.75, 1.75]) {
      addMesh(new T.CylinderGeometry(0.24, 0.28, 9.9, 10), stoneMat, sx, 6.95, -4 + sz);
    }
    addMesh(new T.BoxGeometry(4.2, 0.32, 4.2), stoneMat, 0, 6.2, -4);
    addMesh(new T.BoxGeometry(4.4, 0.36, 4.4), stoneMat, 0, 11.75, -4);
    addMesh(new T.BoxGeometry(4.2, 2.6, 4.2), stoneMat, 0, 13.15, -4);
    addMesh(new T.BoxGeometry(4.7, 0.38, 4.7), darkTrim, 0, 14.55, -4);
    addMesh(new T.CylinderGeometry(1.65, 2.25, 1.8, 8), stoneMat, 0, 15.5, -4);
    addMesh(new T.SphereGeometry(1.68, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), copperMat, 0, 16.3, -4);
    addMesh(new T.CylinderGeometry(0.06, 0.20, 2.4, 8), brassMat, 0, 18.8, -4);
    for (const [cx, cz, ry] of [[0, -1.86, 0], [0, -6.14, Math.PI], [2.14, -4, Math.PI / 2], [-2.14, -4, -Math.PI / 2]]) {
      const bezel = addMesh(new T.TorusGeometry(0.98, 0.08, 8, 22), brassMat, cx, 13.15, cz);
      bezel.rotation.y = ry;
      const dial = addMesh(new T.CylinderGeometry(0.94, 0.94, 0.1, 20), clockMat, cx, 13.15, cz);
      dial.rotation.x = Math.PI / 2; dial.rotation.z = ry;
    }
    addBoxCollider(0, -4, 5.2, 5.2, 19.5, 'Ghanta Ghar');

    // Shared PBR water material for village well, hill lake & secondary fountains (restored to prevent ReferenceError!)
    const watPBR = Tex.waterRipple();
    const waterMat = new T.MeshStandardMaterial({ map: watPBR.map, normalMap: watPBR.normalMap, normalScale: new T.Vector2(0.7, 0.7), color: 0x295f7a, roughness: 0.08, metalness: 0.78, envMapIntensity: 1.85 });

    // Shared 1x1 fallback reflection texture until first real-time planar reflection pass renders
    const _dummyReflData = new Uint8Array([140, 175, 200, 255]);
    const _dummyReflTex = new T.DataTexture(_dummyReflData, 1, 1, T.RGBAFormat);
    _dummyReflTex.needsUpdate = true;

    function createPlanarWaterMat(deepHex, shallowHex) {
      const uniforms = {
        uTime: { value: 0 },
        uPlanarTex: { value: _dummyReflTex },
        uPlanarMatrix: { value: new T.Matrix4() },
        uPlanarStrength: { value: 0.0 },
        uSunDir: { value: new T.Vector3(0.5, 0.55, -0.45).normalize() },
        uSunColor: { value: new T.Color(0xffdfa8) },
        uSkyColor: { value: new T.Color(0x9bc0dc) },
        uDeepColor: { value: new T.Color(deepHex) },
        uShallowColor: { value: new T.Color(shallowHex) },
        uFogColor: { value: new T.Color(0xc5a88b) },
        uFogDensity: { value: 0.0016 }
      };
      const mat = new T.ShaderMaterial({
        uniforms,
        vertexShader: `
          uniform mat4 uPlanarMatrix;
          varying vec3 vWorldPos;
          varying vec4 vReflUv;
          void main() {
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
          uniform vec3 uSunDir;
          uniform vec3 uSunColor;
          uniform vec3 uSkyColor;
          uniform vec3 uDeepColor;
          uniform vec3 uShallowColor;
          uniform vec3 uFogColor;
          uniform float uFogDensity;
          varying vec3 vWorldPos;
          varying vec4 vReflUv;

          void main() {
            float r1 = sin(vWorldPos.x * 1.9 + uTime * 2.2) * cos(vWorldPos.z * 1.7 - uTime * 1.8);
            float r2 = sin(vWorldPos.x * 3.1 - uTime * 2.6 + vWorldPos.z * 2.3);
            vec3 N = normalize(vec3(r1 * 0.065, 1.0, r2 * 0.065));
            vec3 V = normalize(cameraPosition - vWorldPos);
            vec3 L = normalize(uSunDir);
            float ndv = max(dot(N, V), 0.0);
            float fresnel = 0.08 + 0.92 * pow(1.0 - ndv, 3.6);

            vec3 waterCol = mix(uDeepColor, uShallowColor, 0.35 + 0.25 * r1);
            vec3 reflCol = uSkyColor;
            if (uPlanarStrength > 0.01 && vReflUv.w > 0.01) {
              vec2 rUv = vReflUv.xy / vReflUv.w;
              rUv += N.xz * 0.045;
              vec2 cUv = clamp(rUv, vec2(0.004), vec2(0.996));
              vec3 planar = texture2D(uPlanarTex, cUv).rgb;
              float edge = smoothstep(0.0, 0.05, rUv.x) * smoothstep(1.0, 0.95, rUv.x)
                         * smoothstep(0.0, 0.05, rUv.y) * smoothstep(1.0, 0.95, rUv.y);
              reflCol = mix(uSkyColor, planar, clamp(uPlanarStrength * edge, 0.0, 1.0));
            }

            vec3 col = mix(waterCol, reflCol, clamp(fresnel * 0.90, 0.16, 0.94));
            vec3 H = normalize(L + V);
            float spec = pow(max(dot(N, H), 0.0), 120.0);
            col += uSunColor * spec * 1.45;

            float dist = length(cameraPosition - vWorldPos);
            float fogF = 1.0 - exp(-pow(uFogDensity * dist, 2.0));
            col = mix(col, uFogColor, clamp(fogF, 0.0, 1.0));
            gl_FragColor = vec4(col, 1.0);
          }
        `
      });
      return { mat, uniforms };
    }

    const pondWaterRes = createPlanarWaterMat(0x143c4d, 0x2a6d80);
    const fountainWaterRes = createPlanarWaterMat(0x1b4e63, 0x3b8ea5);
    addMesh(new T.CylinderGeometry(4.25, 4.5, 0.82, 22), stoneMat, 0, 0.56, 6.5);
    const fountainWater = addMesh(new T.CylinderGeometry(3.8, 3.8, 0.58, 22), fountainWaterRes.mat, 0, 0.68, 6.5, scene, false, false);
    fountainWater.userData.planarUniforms = fountainWaterRes.uniforms;
    addMesh(new T.CylinderGeometry(0.55, 0.82, 2.35, 12), stoneMat, 0, 1.45, 6.5);
    const fountainSpray = addMesh(new T.ConeGeometry(0.65, 2.2, 10), new T.MeshBasicMaterial({ color: 0xd0e4f0, transparent: true, opacity: 0.38 }), 0, 3.2, 6.5, scene, false, false);
    fountainSpray.rotation.x = Math.PI;
    circleColliders.push({ x: 0, z: 6.5, r: 4.4, topY: 0.96 });
    // Park Reflecting Pond (live planar mirror reflection!)
    addMesh(new T.BoxGeometry(11.6, 0.36, 7.6), stoneMat, -46, 0.22, 46, scene, false, true);
    const pondWater = addMesh(new T.PlaneGeometry(10.6, 6.6), pondWaterRes.mat, -46, 0.41, 46, scene, false, false);
    pondWater.rotation.x = -Math.PI / 2;
    pondWater.userData.planarUniforms = pondWaterRes.uniforms;

    // 6. REGION 1 — MUMBAI METRO CORE (alwaysShow hero buildings)
    addBuilding(-8.5, -46, 13, 9.2, 14,  { color: 0x9aa4ad, cols: 4, rows: 3, style: 'modern', sign: 'POLICE HQ', signBg: '#1c3054', signSub: 'MUMBAI NAGAR', signFace: 'south', balcony: true, alwaysShow: true });
    addBuilding(8.5, -46, 13, 11.8, 14,  { color: 0xc8c7c2, cols: 4, rows: 3, style: 'modern', sign: 'CITY HOSPITAL', signBg: '#7a2222', signSub: '+ EMERGENCY 24x7 +', signFace: 'south', penthouse: true, alwaysShow: true });
    addBuilding(-7, 46, 15, 11.8, 14,    { color: 0xb89e7c, cols: 4, rows: 3, style: 'heritage', sign: 'METRO CINEMA', signBg: '#5a1b2c', signSub: 'HERITAGE PLAZA', signFace: 'north', awning: true, balcony: true, alwaysShow: true });
    addBuilding(9.5, 42, 10, 7.8, 9,     { color: 0x949e96, cols: 3, rows: 2, style: 'stucco', sign: 'RAJU MOBILES', signBg: '#1e4a38', signSub: 'TECH & REPAIRS', signFace: 'north', awning: true, alwaysShow: true });
    addBuilding(9.5, 53.5, 10, 6.8, 8.5, { color: 0xb09878, cols: 2, rows: 2, style: 'stucco', sign: 'SHARMA CHAI', signBg: '#6e361c', signSub: 'VADA PAV & CHAI', signFace: 'east', awning: true, alwaysShow: true });
    addBuilding(-49, -9, 13, 7.8, 11,    { color: 0x8e9398, cols: 3, rows: 2, style: 'modern', sign: 'PAY & SPRAY', signBg: '#8c5218', signSub: 'REPAIR & CLEAR ₹200', signFace: 'east', awning: true, alwaysShow: true });
    addBuilding(46, -8, 14, 8.4, 11,     { color: 0xab8e6b, cols: 4, rows: 2, style: 'brick', sign: 'DHABA EXPRESS', signBg: '#6e231e', signSub: 'TANDOORI & LASSI', signFace: 'west', awning: true, alwaysShow: true });
    addBuilding(47, 8, 13, 19.5, 12,     { color: 0x9fa8b0, cols: 4, rows: 5, style: 'modern', sign: 'SEA VIEW TOWERS', signBg: '#263c52', signFace: 'west', balcony: true, penthouse: true, alwaysShow: true });
    addBuilding(-51, -51, 12, 13.8, 12,  { color: 0x9b8e7d, cols: 3, rows: 4, style: 'brick', sign: 'GUPTA MART', signBg: '#1c4a3c', signFace: 'east', awning: true });
    addBuilding(-38, -40, 10, 10.2, 10,  { color: 0xa48063, cols: 3, rows: 3, style: 'stucco', balcony: true });
    addBuilding(51, 51, 14, 9.6, 13,     { color: 0x6f767e, cols: 4, rows: 2, style: 'modern', sign: 'GODOWN NO. 7', signBg: '#2e3338', signFace: 'west' });
    addBuilding(38, 39, 10, 13.5, 10,    { color: 0xa68d75, cols: 3, rows: 4, style: 'stucco', balcony: true, penthouse: true });

    // Mumbai North Skyline (tall iconic glass towers!)
    addBuilding(-92, -92, 18, 28, 16, { color: 0x7b8894, cols: 4, rows: 7, style: 'modern', sign: 'OLD MANDI HQ', signBg: '#2d3b46', signFace: 'south', penthouse: true, simple: true });
    addBuilding(-46, -92, 18, 38, 16, { color: 0x8f9aa3, cols: 5, rows: 9, style: 'modern', sign: 'MUMBAI BANK', signBg: '#172e4c', signSub: 'FINANCIAL TOWER', signFace: 'south', penthouse: true, simple: true, alwaysShow: true });
    addBuilding(0, -92, 22, 48, 18,   { color: 0x6c7c8c, cols: 6, rows: 11, style: 'modern', sign: 'TAJ GRAND', signBg: '#5e1f24', signSub: '★★★★★ TOWER', signFace: 'south', penthouse: true, simple: true, alwaysShow: true });
    addBuilding(46, -92, 18, 34, 16,  { color: 0x9aa4ad, cols: 5, rows: 8, style: 'modern', sign: 'METRO MALL', signBg: '#1c4a3c', signSub: 'SHOPPING PLAZA', signFace: 'south', penthouse: true, simple: true, alwaysShow: true });
    addBuilding(92, -92, 18, 26, 16,  { color: 0x9e9284, cols: 4, rows: 6, style: 'stucco', sign: 'STAR RESIDENCY', signBg: '#4c3222', signFace: 'south', simple: true });
    // West Bazaar & East Colony + South Promenade
    addBuilding(-92, -46, 18, 12, 18, { color: 0x6f767e, cols: 4, rows: 3, style: 'modern', sign: 'STEEL MILL', signBg: '#363b40', signFace: 'east', simple: true });
    addBuilding(-92, 0, 18, 11, 18,   { color: 0xc2a882, cols: 4, rows: 2, style: 'heritage', sign: 'CRAWFORD BAZAAR', signBg: '#4c3c22', signFace: 'east', simple: true });
    addBuilding(-92, 46, 18, 14, 16,  { color: 0x8e9398, cols: 4, rows: 3, style: 'modern', sign: 'TEXTILE MART', signBg: '#52341c', signFace: 'east', simple: true });
    addBuilding(-92, 92, 16, 16, 16,  { color: 0xa48063, cols: 4, rows: 4, style: 'brick', sign: 'AUTO WORKS', signBg: '#6e231e', signFace: 'east', simple: true });
    addBuilding(92, -46, 18, 18, 16,  { color: 0xb09878, cols: 4, rows: 5, style: 'stucco', sign: 'FITNESS GYM', signBg: '#1c3a5e', signFace: 'west', simple: true });
    addBuilding(92, 0, 18, 15, 16,    { color: 0xa67450, cols: 4, rows: 4, style: 'brick', sign: 'RAZA BAKERY', signBg: '#6e361c', signFace: 'west', simple: true });
    addBuilding(92, 92, 16, 12, 16,   { color: 0x949e96, cols: 4, rows: 3, style: 'stucco', sign: 'SUPER MARKET', signBg: '#263c52', signFace: 'west', simple: true });
    addBuilding(-46, 92, 16, 14, 16,  { color: 0xa19585, cols: 4, rows: 4, style: 'stucco', sign: 'SUNSET MOTEL', signBg: '#5a1b2c', signFace: 'south', simple: true });
    addBuilding(0, 92, 22, 13, 16,    { color: 0x9aa4ad, cols: 5, rows: 3, style: 'modern', sign: 'MUMBAI ARCADE', signBg: '#1c4a3c', signSub: 'SHOPPING HUB', signFace: 'south', simple: true });
    addBuilding(46, 92, 18, 12, 16,   { color: 0xb09878, cols: 4, rows: 3, style: 'brick', sign: 'SEA CLUB', signBg: '#6e231e', signFace: 'south', simple: true });

    // Basketball court in park (92, 46)
    addMesh(new T.BoxGeometry(18, 0.08, 12), new T.MeshStandardMaterial({ color: 0x3b5972, roughness: 0.78 }), 92, 0.16, 46, getChunk(92, 46), false, true);
    const courtLineMat = new T.MeshBasicMaterial({ color: 0xeeeeee });
    addMesh(new T.PlaneGeometry(0.18, 11.4), courtLineMat, 92, 0.21, 46, getChunk(92, 46), false, false).rotation.x = -Math.PI / 2;
    addMesh(new T.RingGeometry(1.6, 1.78, 22), courtLineMat, 92, 0.21, 46, getChunk(92, 46), false, false).rotation.x = -Math.PI / 2;

    // 7. REGION 2 — SURAT MODERN CITY (East: x = 132..282)
    addBuilding(142, -16, 14, 7.6, 11, { color: 0x8e9398, cols: 3, rows: 2, style: 'modern', sign: 'PAY & SPRAY', signBg: '#8c5218', signSub: 'SURAT GARAGE ₹200', signFace: 'south', simple: true });
    addBuilding(234, -90, 32, 34, 24,  { color: 0x87a2b8, cols: 7, rows: 8, style: 'modern', sign: 'DIAMOND BOURSE', signBg: '#123254', signSub: 'SURAT WORLD TRADE', signFace: 'south', penthouse: true, simple: true, alwaysShow: true });
    addBuilding(234, 48, 26, 22, 18,   { color: 0x9fa8b0, cols: 6, rows: 5, style: 'modern', sign: 'SURAT TEXTILE', signBg: '#5e1f24', signSub: 'MEGA MARKET', signFace: 'west', simple: true, skipRoofProps: true });
    addBuilding(234, 88, 24, 28, 18,   { color: 0x94a2ae, cols: 5, rows: 7, style: 'modern', sign: 'VESU HEIGHTS', signBg: '#1c4a3c', signFace: 'west', penthouse: true, simple: true, skipRoofProps: true });
    // Rooftop infinity pools on modern Surat apartments (ref Image 13!)
    const poolRoofMat = new T.MeshStandardMaterial({ color: 0x2cb4d8, emissive: 0x0e5e78, emissiveIntensity: 0.35, roughness: 0.08, metalness: 0.7 });
    addMesh(new T.BoxGeometry(12, 0.35, 6.5), poolRoofMat, 234, 28.4, 88, scene, false, false);
    addMesh(new T.BoxGeometry(12, 0.35, 7.0), poolRoofMat, 234, 22.4, 48, scene, false, false);
    addMesh(new T.BoxGeometry(10, 0.35, 5.5), poolRoofMat, 146, 24.4, -86, scene, false, false);
    addMesh(new T.BoxGeometry(10, 0.35, 5.5), poolRoofMat, 330, 18.4, 28, scene, false, false);
    addBuilding(146, -86, 22, 24, 18,  { color: 0x8a9aa8, cols: 5, rows: 6, style: 'modern', sign: 'RING ROAD PLAZA', signBg: '#263c52', signFace: 'south', simple: true });
    addBuilding(330, -80, 22, 22, 20,  { color: 0xa4927c, cols: 5, rows: 5, style: 'stucco', sign: 'SURAT HOSPITAL', signBg: '#7a2222', signFace: 'west', simple: true });
    addBuilding(330, 28, 24, 18, 20,   { color: 0x94a0a8, cols: 5, rows: 4, style: 'modern', sign: 'SURAT MALL', signBg: '#1c3a5e', signFace: 'west', simple: true });

    // Surat Cricket Stadium (234, -32)
    const stadGrp = getChunk(234, -32);
    const stadBowlMat = new T.MeshStandardMaterial({ color: 0xaeb2b5, roughness: 0.78 });
    const stadRing = addMesh(new T.CylinderGeometry(24, 20, 14, 26, 1, true), stadBowlMat, 234, 7, -32, stadGrp, false, true);
    stadRing.material.side = T.DoubleSide;
    addMesh(new T.TorusGeometry(24, 1.3, 8, 26), darkTrim, 234, 14, -32, stadGrp, false, false).rotation.x = Math.PI / 2;
    addMesh(new T.CylinderGeometry(19.5, 19.5, 0.25, 24), new T.MeshStandardMaterial({ color: 0x2e6e36, roughness: 0.92 }), 234, 0.15, -32, stadGrp, false, true);
    circleColliders.push({ x: 234, z: -32, r: 23, topY: 14 });
    for (const a of [0.6, 2.5, 3.8, 5.6]) {
      const fx = 234 + Math.cos(a) * 25, fz = -32 + Math.sin(a) * 25;
      addMesh(new T.CylinderGeometry(0.35, 0.55, 28, 6), steelMat, fx, 14, fz, stadGrp, false, false);
      addMesh(new T.BoxGeometry(3.2, 1.8, 0.6), new T.MeshBasicMaterial({ color: 0xfff5dd }), fx, 28, fz, stadGrp, false, false);
    }

    // Grove Mohalla Bungalows (GTA San Andreas Grove Street cul-de-sac!)
    addBungalow(135, 48, 0, 0xc7c2b0, groveRoofMat);
    addBungalow(154, 48, 0, 0xb8c0b0, groveRoofMat);
    addBungalow(165.5, 68, -Math.PI / 2, 0xc8c3a8, groveRoofMat); // CJ's House at head of cul-de-sac!
    addBungalow(135, 88, Math.PI, 0xc0bcb0, groveRoofMat);
    addBungalow(154, 88, Math.PI, 0xb5bfa8, groveRoofMat);

    // 8. REGION 3 — INDIAN VILLAGE / GAON (SE: x=188..286, z=132..226)
    const vGrp = getChunk(220, 180);
    addBungalow(204, 152, 0, 0xcfb084, clayRoofMat);
    addBungalow(222, 152, 0, 0xd8c29e, clayRoofMat);
    addBungalow(204, 206, Math.PI, 0xc8a47c, clayRoofMat);
    addBungalow(222, 206, Math.PI, 0xd4ba92, clayRoofMat);
    addBungalow(314, 158, -Math.PI / 2, 0xd4bc94, clayRoofMat);
    addBungalow(314, 198, -Math.PI / 2, 0xc8a882, clayRoofMat);
    // Village Stone Water Well, Cobblestone Path, Cows & Chimney Smoke!
    addMesh(new T.CylinderGeometry(2.1, 2.3, 1.0, 14), stoneMat, 212, 0.5, 166, vGrp, false, true);
    addMesh(new T.CylinderGeometry(1.6, 1.6, 0.4, 14), waterMat, 212, 0.85, 166, vGrp, false, false);
    circleColliders.push({ x: 212, z: 166, r: 2.3, topY: 1.2 });
    // Smooth Sculpted Village Cows (organic curved body & legs — zero Minecraft cubes!)
    const cowWhite = new T.MeshStandardMaterial({ color: 0xe6e0d4, roughness: 0.88 });
    const cowBrown = new T.MeshStandardMaterial({ color: 0x8a5e3c, roughness: 0.88 });
    for (const [cx, cz, ry, mat] of [[248,154,0.4,cowWhite],[254,160,-0.8,cowBrown],[248,202,1.2,cowWhite]]) {
      const cg = new T.Group(); cg.position.set(cx, 0.72, cz); cg.rotation.y = ry;
      const bodyC = addMesh(new T.SphereGeometry(0.46, 12, 10), mat, 0, 0.25, 0, cg, false, false);
      bodyC.scale.set(0.86, 0.82, 1.72);
      const neckC = addMesh(new T.CylinderGeometry(0.18, 0.24, 0.36, 10), mat, 0, 0.44, 0.62, cg, false, false);
      neckC.rotation.x = 0.62;
      const headC = addMesh(new T.SphereGeometry(0.20, 10, 8), mat, 0, 0.56, 0.84, cg, false, false);
      headC.scale.set(0.85, 0.82, 1.28);
      for (const lx of [-0.20, 0.20]) for (const lz of [-0.46, 0.46]) {
        addMesh(new T.CylinderGeometry(0.068, 0.052, 0.72, 8), mat, lx, -0.34, lz, cg, false, false);
      }
      vGrp.add(cg);
    }
    // Village chimney smoke puffs (animated in game.js!)
    const smokePuffs = [];
    const puffMat = new T.MeshBasicMaterial({ color: 0xe8e4dc, transparent: true, opacity: 0.45 });
    for (const [hx, hz] of [[204,152],[222,152],[204,206]]) {
      for (let i = 0; i < 3; i++) {
        const pf = addMesh(new T.SphereGeometry(0.65, 6, 6), puffMat, hx + 1.5, 6.2 + i * 1.6, hz, vGrp, false, false);
        smokePuffs.push({ mesh: pf, baseX: hx + 1.5, baseY: 6.2, baseZ: hz, phase: i * 0.33 + hx * 0.01 });
      }
    }
    // Elevated Surat Flyover Viaduct (x = 196, z = -112..4) with solid concrete piers!
    const flyMat = new T.MeshStandardMaterial({ color: 0x4f5359, roughness: 0.82 });
    const flyDeck = addMesh(new T.BoxGeometry(11, 0.6, 68), flyMat, 196, 4.9, -54, scene, false, true);
    const rampN = addMesh(new T.BoxGeometry(11, 0.5, 24.6), flyMat, 196, 2.55, -100, scene, false, true);
    rampN.rotation.x = -0.215;
    const rampS = addMesh(new T.BoxGeometry(11, 0.5, 24.6), flyMat, 196, 2.55, -8, scene, false, true);
    rampS.rotation.x = 0.215;
    for (const pz of [-82, -54, -26]) {
      addMesh(new T.CylinderGeometry(0.95, 1.15, 4.8, 10), stoneMat, 196, 2.4, pz, scene, false, true);
      circleColliders.push({ x: 196, z: pz, r: 1.25, topY: 4.8 });
    }
    // Skyline Construction Cranes with cab, counterweight & hook cable (ref Image 14!)
    const craneMat = new T.MeshStandardMaterial({ color: 0xd4961a, roughness: 0.55, metalness: 0.45 });
    const craneCabMat = new T.MeshStandardMaterial({ color: 0x243447, roughness: 0.32, metalness: 0.65 });
    const cableDarkMat = new T.MeshBasicMaterial({ color: 0x22262c });
    for (const [kx, kz, kh, ry] of [[46, -110, 48, 0.15], [260, -86, 46, -0.35], [405, -145, 54, 0.72]]) {
      const cGrp = new T.Group(); cGrp.position.set(kx, 0, kz); cGrp.rotation.y = ry;
      addMesh(new T.BoxGeometry(1.5, kh, 1.5), craneMat, 0, kh / 2, 0, cGrp, false, false);
      addMesh(new T.BoxGeometry(34, 1.5, 1.4), craneMat, 9, kh, 0, cGrp, false, false);
      addMesh(new T.BoxGeometry(3.2, 2.2, 2.2), stoneMat, -6.5, kh + 0.4, 0, cGrp, false, false); // counterweight
      addMesh(new T.BoxGeometry(2.0, 2.2, 2.0), craneCabMat, 1.8, kh - 1.4, 0, cGrp, false, false); // operator cab
      addMesh(new T.BoxGeometry(0.14, 14, 0.14), cableDarkMat, 22, kh - 7.5, 0, cGrp, false, false); // dangling hook cable
      scene.add(cGrp);
    }
    // Curved Cross-Flyover Connector Ramp joining Surat Viaduct (ref Image 14!)
    const crossFlyDeck = addMesh(new T.BoxGeometry(26, 0.55, 8.5), flyMat, 211, 4.85, -62, scene, false, true);
    crossFlyDeck.rotation.y = 0.32;
    addMesh(new T.CylinderGeometry(0.85, 1.0, 4.8, 10), stoneMat, 222, 2.4, -65, scene, false, true);
    circleColliders.push({ x: 222, z: -65, r: 1.15, topY: 4.8 });
    // Evening Bazaar Lane — Authentic 2-Wheel Fruit Thelas, Barber Shop & Red-White Curbs (ref Image 10!)
    const stallCols = [0xc94238, 0xd89620, 0x2c7848, 0x2a5ea8];
    const fruitCols = [0x2f8f3c, 0xf59f00, 0xe03131, 0x94d82d];
    const woodCartMat = new T.MeshStandardMaterial({ color: 0x6b4728, roughness: 0.88 });
    const crateBlueMat = new T.MeshStandardMaterial({ color: 0x1e5ca8, roughness: 0.65 });
    const clothRedMat = new T.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.84 });
    const cartBulbMat = new T.MeshBasicMaterial({ color: 0xffe49e });
    const bazaarZs = [-13, -6.5, 0, 6.5, 13];
    for (let i = 0; i < bazaarZs.length; i++) {
      const sz = bazaarZs[i];
      const sx = -79;
      addMesh(new T.BoxGeometry(2.8, 0.9, 4.2), woodCartMat, sx, 0.95, sz, scene, false, true);
      // 4 wooden spoked wheels + blue plastic crate beside cart
      for (const wz of [-1.45, 1.45]) for (const wx of [-1.15, 1.15]) {
        addMesh(new T.CylinderGeometry(0.42, 0.42, 0.14, 10), woodCartMat, sx + wx, 0.42, sz + wz, scene, false, false).rotation.z = Math.PI / 2;
      }
      addMesh(new T.BoxGeometry(0.85, 0.55, 1.1), crateBlueMat, sx + 1.85, 0.28, sz - 0.9, scene, false, false);
      if (i % 2 === 0) addMesh(new T.BoxGeometry(2.9, 0.12, 1.6), clothRedMat, sx, 1.44, sz + 1.1, scene, false, false);
      addMesh(new T.BoxGeometry(3.2, 0.14, 4.6), new T.MeshStandardMaterial({ color: stallCols[i % 4], roughness: 0.82 }), sx, 2.75, sz, scene, false, false);
      addMesh(new T.SphereGeometry(0.18, 6, 6), cartBulbMat, sx + 1.1, 2.45, sz, scene, false, false);
      // Colorful 3D fruit baskets (watermelons, mangoes, tomatoes, guavas matching ref photo!)
      for (let f = 0; f < 6; f++) {
        const fm = new T.MeshStandardMaterial({ color: fruitCols[(i + f) % 4], roughness: 0.55 });
        addMesh(new T.SphereGeometry(0.24, 8, 8), fm, sx + 0.45 - (f % 2) * 0.55, 1.56, sz - 1.2 + Math.floor(f / 2) * 1.15, scene, false, false);
      }
      addBoxCollider(sx, sz, 2.8, 4.2, 2.8, 'bazaar stall');
    }
    // Red-and-white striped Bazaar curb strip!
    const curbRedM = new T.MeshStandardMaterial({ color: 0xa82a24, roughness: 0.86 });
    const curbWhtM = new T.MeshStandardMaterial({ color: 0xe6e4dc, roughness: 0.86 });
    for (let ci = 0; ci < 16; ci++) {
      addMesh(new T.BoxGeometry(0.45, 0.24, 2.0), ci % 2 === 0 ? curbRedM : curbWhtM, -75.8, 0.12, -16 + ci * 2.0, scene, false, true);
    }
    // CST-Inspired Heritage Terracotta Dome Landmark framing central Mumbai street (ref Image 3!)
    const cstGrp = getChunk(0, -152);
    const cstStone = new T.MeshStandardMaterial({ color: 0xc8b292, roughness: 0.82 });
    const cstDomeM = new T.MeshStandardMaterial({ color: 0xb6523e, roughness: 0.65 });
    addMesh(new T.BoxGeometry(28, 12, 16), cstStone, 0, 6, -152, cstGrp, false, true);
    addMesh(new T.CylinderGeometry(7.2, 7.6, 8, 16), cstStone, 0, 15, -152, cstGrp, false, true);
    addMesh(new T.SphereGeometry(7.2, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), cstDomeM, 0, 19, -152, cstGrp, false, false);
    addMesh(new T.CylinderGeometry(0.3, 0.5, 6, 8), steelMat, 0, 28, -152, cstGrp, false, false);
    for (const tx of [-12, 12]) {
      addMesh(new T.BoxGeometry(4.5, 18, 4.5), cstStone, tx, 9, -148, cstGrp, false, true);
      addMesh(new T.ConeGeometry(3.4, 7.5, 4), cstDomeM, tx, 21.5, -148, cstGrp, false, false).rotation.y = Math.PI / 4;
    }
    addBoxCollider(0, -152, 28, 16, 18, 'CST Heritage');
    // Overhead sagging wire lines across Bazaar, Chowk & Heritage Street (ref Images 9 & 10!)
    const wireMat = new T.LineBasicMaterial({ color: 0x16181c, transparent: true, opacity: 0.65 });
    for (const wz of [-120, -46, -12, 12, 34]) {
      const curve = new T.QuadraticBezierCurve3(new T.Vector3(-82, 6.2, wz), new T.Vector3(-68, 5.1, wz), new T.Vector3(-54, 6.2, wz));
      scene.add(new T.Line(new T.BufferGeometry().setFromPoints(curve.getPoints(8)), wireMat));
    }
    for (const wz of [-128, -98, -72]) {
      const curve = new T.QuadraticBezierCurve3(new T.Vector3(-18, 7.6, wz), new T.Vector3(0, 6.4, wz), new T.Vector3(18, 7.6, wz));
      scene.add(new T.Line(new T.BufferGeometry().setFromPoints(curve.getPoints(8)), wireMat));
    }
    // Smooth Sculpted Commercial Airliners flying overhead!
    const flyingPlanes = [];
    for (let fp = 0; fp < 2; fp++) {
      const fg = new T.Group(); fg.position.set(fp === 0 ? -180 : 120, 74 + fp * 16, fp === 0 ? -80 : 60);
      const bodyM = new T.MeshStandardMaterial({ color: 0xedf0f4, roughness: 0.28, metalness: 0.45 });
      addMesh(new T.CylinderGeometry(0.95, 1.15, 14, 14), bodyM, 0, 0, 0, fg, false, false).rotation.z = Math.PI / 2;
      addMesh(new T.ConeGeometry(1.15, 3.6, 14), bodyM, 8.8, 0, 0, fg, false, false).rotation.z = -Math.PI / 2;
      addMesh(new T.ConeGeometry(0.95, 2.8, 12), bodyM, -8.4, 0.15, 0, fg, false, false).rotation.z = Math.PI / 2;
      for (const sz of [-1, 1]) {
        const wing = addMesh(new T.BoxGeometry(2.8, 0.22, 8.8), bodyM, -0.4, -0.15, sz * 4.4, fg, false, false);
        wing.rotation.y = sz * 0.28;
        addMesh(new T.CylinderGeometry(0.45, 0.42, 1.9, 10), bodyM, 0.8, -0.65, sz * 3.0, fg, false, false).rotation.z = Math.PI / 2;
      }
      addMesh(new T.BoxGeometry(2.2, 3.4, 0.24), new T.MeshStandardMaterial({ color: 0xc94224, roughness: 0.35 }), -7.2, 1.7, 0, fg, false, false).rotation.z = -0.32;
      scene.add(fg);
      flyingPlanes.push({ mesh: fg, speed: 24 + fp * 7 });
    }
    // Village Temple Shrine (mandap style)
    const saffronMat = new T.MeshStandardMaterial({ color: 0xc96a22, roughness: 0.78 });
    addMesh(new T.BoxGeometry(7, 4.2, 7), new T.MeshStandardMaterial({ color: 0xe6dac4, roughness: 0.82 }), 244, 2.1, 180, vGrp, false, true);
    addMesh(new T.ConeGeometry(4.6, 6.2, 4), saffronMat, 244, 7.2, 180, vGrp, false, true).rotation.y = Math.PI / 4;
    addBoxCollider(244, 180, 7, 7, 10, 'mandir');

    // 9. REGION 4 — RAILWAY STATIONS & SOLID INDIAN EXPRESS TRAIN! (z = -196, full 1.26km line!)
    const railMat = new T.MeshStandardMaterial({ color: 0x3b3e42, metalness: 0.75, roughness: 0.4 });
    const ballastMat = new T.MeshStandardMaterial({ color: 0x5c5852, roughness: 0.96 });
    addMesh(new T.BoxGeometry(1260, 0.16, 10), ballastMat, 0, 0.04, RAIL_Z, scene, false, true);
    for (const roff of [-1.4, 1.4]) {
      addMesh(new T.BoxGeometry(1260, 0.18, 0.22), railMat, 0, 0.18, RAIL_Z + roff, scene, false, false);
    }
    // 5 Complete Stations spanning Port Docks -> Airport -> India City Jn -> Surat -> Cyber Hub!
    const RAIL_STATIONS = [
      { name: 'PORT DOCKS STN',  stopX: -460, width: 64 },
      { name: 'AIRPORT WEST',    stopX: -224, width: 56 },
      { name: 'INDIA CITY JN.',  stopX: 0,    width: 88 },
      { name: 'SURAT CENTRAL',   stopX: 234,  width: 72 },
      { name: 'CYBER HUB STN',   stopX: 460,  width: 64 }
    ];
    for (const st of RAIL_STATIONS) {
      addMesh(new T.BoxGeometry(st.width, 0.9, 10), stoneMat, st.stopX, 0.42, RAIL_Z - 9, scene, false, true);
      addMesh(new T.BoxGeometry(st.width - 6, 0.35, 9), new T.MeshStandardMaterial({ color: 0x344a5e, roughness: 0.65 }), st.stopX, 5.2, RAIL_Z - 9, scene, false, false);
      for (let sx = -st.width * 0.4; sx <= st.width * 0.4; sx += 18) {
        addMesh(new T.CylinderGeometry(0.24, 0.24, 5.0, 6), steelMat, st.stopX + sx, 2.7, RAIL_Z - 9, scene, false, false);
      }
      const stBoard = new T.MeshStandardMaterial({ map: makeStationBoard(st.name) });
      addMesh(new T.BoxGeometry(12, 2.2, 0.3), stBoard, st.stopX, 6.2, RAIL_Z - 4.4, scene, false, false);
      // Overhead footbridge at main stations
      if (st.width >= 70) addMesh(new T.BoxGeometry(6, 0.3, 18), steelMat, st.stopX + 20, 6.2, RAIL_Z - 4, scene, false, false);
      // Yellow platform stop marker sign
      addMesh(new T.BoxGeometry(0.3, 2.2, 0.3), steelMat, st.stopX, 1.5, RAIL_Z - 4.2, scene, false, false);
      addMesh(new T.BoxGeometry(1.4, 0.9, 0.14), new T.MeshBasicMaterial({ color: 0xffc424 }), st.stopX, 2.6, RAIL_Z - 4.2, scene, false, false);
    }

    // Detailed GTA San Andreas Heavy Diesel Freight Train (Brown Streak / Freight style: locomotive + boxcar + container flatbed + oil tanker + caboose!)
    const trainGroup = new T.Group();
    trainGroup.position.set(-140, 0.28, RAIL_Z);
    const locoMat = new T.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.42, metalness: 0.58 }); // iconic dark charcoal diesel
    const locoRed = new T.MeshStandardMaterial({ color: 0x9b2220, roughness: 0.38, metalness: 0.42 }); // crimson cab trim
    const locoDark = new T.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.52, metalness: 0.68 });
    const stripeCream = new T.MeshStandardMaterial({ color: 0xe6a820, roughness: 0.46, metalness: 0.18 }); // SA amber-yellow hazard stripe
    const roofMat = new T.MeshStandardMaterial({ color: 0x454b54, roughness: 0.62, metalness: 0.48 });
    const bogieMat = new T.MeshStandardMaterial({ color: 0x16181c, roughness: 0.72, metalness: 0.78 });
    const doorMat = new T.MeshStandardMaterial({ color: 0x5c261c, roughness: 0.54, metalness: 0.34 });
    const boxcarRed = new T.MeshStandardMaterial({ color: 0x7d3228, roughness: 0.74, metalness: 0.24 });
    const contGreen = new T.MeshStandardMaterial({ color: 0x24543d, roughness: 0.62, metalness: 0.36 });
    const contNavy = new T.MeshStandardMaterial({ color: 0x1f3a5c, roughness: 0.62, metalness: 0.36 });
    const tankSteel = new T.MeshStandardMaterial({ color: 0x9da4ad, roughness: 0.36, metalness: 0.72 });
    const cabooseBlue = new T.MeshStandardMaterial({ color: 0x284366, roughness: 0.56, metalness: 0.38 });
    const coachOffsets = [0, -17.2, -34.4, -51.6, -68.8];
    const doorMeshes = [];
    const wheelMeshes = [];

    const addBogies = (cx, halfLen) => {
      for (const bx of [-halfLen + 2.4, halfLen - 2.4]) {
        addMesh(new T.BoxGeometry(3.5, 0.48, 2.55), bogieMat, cx + bx, 0.48, 0, trainGroup, false, false);
        for (const wx of [-1.05, 0, 1.05]) {
          for (const wz of [-1.28, 1.28]) {
            const wh = addMesh(new T.CylinderGeometry(0.42, 0.42, 0.22, 8), locoDark, cx + bx + wx, 0.42, wz, trainGroup, false, false);
            wh.rotation.x = Math.PI * 0.5;
            wh.rotation.order = 'YXZ';
            wheelMeshes.push(wh);
          }
        }
      }
    };

    // Iconic GTA SA Heavy Diesel Locomotive (offset 0, nose facing +X)
    addMesh(new T.BoxGeometry(15.4, 0.46, 3.40), locoDark, 0, 0.85, 0, trainGroup, false, false); // heavy chassis deck
    addMesh(new T.BoxGeometry(10.6, 2.65, 2.45), locoMat, -2.0, 2.38, 0, trainGroup, false, true); // long diesel hood
    addMesh(new T.BoxGeometry(4.4, 3.15, 3.18), locoRed, 3.8, 2.62, 0, trainGroup, false, true); // wide elevated cab
    addMesh(new T.BoxGeometry(2.6, 2.15, 2.48), locoMat, 6.4, 2.12, 0, trainGroup, false, true); // short front nose hood
    addMesh(new T.BoxGeometry(15.0, 0.34, 3.30), stripeCream, 0, 1.15, 0, trainGroup, false, false); // hazard yellow side stripe
    addMesh(new T.BoxGeometry(2.7, 0.42, 2.55), stripeCream, 6.45, 1.55, 0, trainGroup, false, false); // nose warning chevron band
    addMesh(new T.BoxGeometry(4.6, 0.30, 3.32), roofMat, 3.8, 4.26, 0, trainGroup, false, false); // cab roof cap
    // Slanted steel cowcatcher snowplow at front nose
    const plow = addMesh(new T.BoxGeometry(1.15, 0.96, 3.22), locoDark, 8.15, 0.66, 0, trainGroup, false, false);
    plow.rotation.z = -0.34;
    // Armored cab windshields & side windows
    const glassCab = new T.MeshStandardMaterial({ color: 0x0f2030, roughness: 0.08, metalness: 0.9 });
    addMesh(new T.BoxGeometry(0.18, 0.86, 2.75), glassCab, 6.02, 3.45, 0, trainGroup, false, false);
    addMesh(new T.BoxGeometry(2.1, 0.86, 3.24), glassCab, 3.8, 3.45, 0, trainGroup, false, false);
    // Yellow safety handrails along running boards + twin exhaust stacks + triple roof air horns!
    for (const sz of [-1.52, 1.52]) {
      addMesh(new T.BoxGeometry(14.4, 0.08, 0.08), stripeCream, 0, 1.82, sz, trainGroup, false, false);
      for (let px = -6.8; px <= 6.8; px += 2.25) {
        addMesh(new T.BoxGeometry(0.08, 0.80, 0.08), stripeCream, px, 1.44, sz, trainGroup, false, false);
      }
    }
    for (const ex of [-0.6, -2.6]) {
      addMesh(new T.CylinderGeometry(0.28, 0.34, 0.65, 8), locoDark, ex, 3.92, 0, trainGroup, false, false);
    }
    for (const hz of [-0.35, 0, 0.35]) {
      addMesh(new T.CylinderGeometry(0.08, 0.14, 0.55, 6), stripeCream, 4.3, 4.52, hz, trainGroup, false, false).rotation.z = Math.PI * 0.5;
    }
    // Dual upper headlight + twin amber ditch lights + forward track beam cone
    addMesh(new T.SphereGeometry(0.36, 8, 8), new T.MeshBasicMaterial({ color: 0xfff6c4 }), 7.72, 2.78, 0, trainGroup, false, false);
    addMesh(new T.SphereGeometry(0.24, 8, 8), new T.MeshBasicMaterial({ color: 0xffd060 }), 7.82, 1.38, -0.95, trainGroup, false, false);
    addMesh(new T.SphereGeometry(0.24, 8, 8), new T.MeshBasicMaterial({ color: 0xffd060 }), 7.82, 1.38,  0.95, trainGroup, false, false);
    const beamM = new T.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.14, depthWrite: false });
    const hBeam = addMesh(new T.ConeGeometry(4.2, 26, 10, 1, true), beamM, 21.0, 1.6, 0, trainGroup, false, false);
    hBeam.rotation.z = Math.PI * 0.5;
    addBogies(0, 7.2);

    // 4 Varied GTA SA Freight Cars (coupler bars, bogies, doors & tail lights!)
    for (let c = 1; c <= 4; c++) {
      const cx = coachOffsets[c];
      // Steel coupler bar joining cars
      addMesh(new T.BoxGeometry(2.6, 0.42, 0.72), bogieMat, cx + 8.6, 0.92, 0, trainGroup, false, false);
      // Heavy steel flat deck frame
      addMesh(new T.BoxGeometry(15.2, 0.44, 3.24), locoDark, cx, 0.85, 0, trainGroup, false, false);
      if (c === 1) {
        // Car 1: Red-Brown Ribbed Freight Boxcar with sliding cargo door (boardable!)
        addMesh(new T.BoxGeometry(14.8, 3.05, 3.12), boxcarRed, cx, 2.52, 0, trainGroup, false, true);
        addMesh(new T.BoxGeometry(14.9, 0.24, 3.18), stripeCream, cx, 1.25, 0, trainGroup, false, false);
        addMesh(new T.BoxGeometry(14.9, 0.26, 2.98), roofMat, cx, 4.10, 0, trainGroup, false, false);
        const door = addMesh(new T.BoxGeometry(2.2, 2.45, 0.22), doorMat, cx, 2.28, -1.62, trainGroup, false, false);
        doorMeshes.push({ mesh: door, baseX: cx });
      } else if (c === 2) {
        // Car 2: Flatbed Shipping Container Car (dual stacked industrial containers!)
        addMesh(new T.BoxGeometry(6.9, 2.35, 2.86), contGreen, cx - 3.6, 2.22, 0, trainGroup, false, true);
        addMesh(new T.BoxGeometry(6.9, 2.35, 2.86), contNavy,  cx + 3.6, 2.22, 0, trainGroup, false, true);
        addMesh(new T.BoxGeometry(6.95, 0.16, 2.92), stripeCream, cx - 3.6, 3.30, 0, trainGroup, false, false);
        const door = addMesh(new T.BoxGeometry(1.4, 1.6, 0.18), contGreen, cx - 3.6, 2.2, -1.50, trainGroup, false, false);
        doorMeshes.push({ mesh: door, baseX: cx - 3.6 });
      } else if (c === 3) {
        // Car 3: Industrial Silver Oil Tanker Car with cradle bands & top dome hatch!
        addMesh(new T.CylinderGeometry(1.38, 1.38, 13.4, 14), tankSteel, cx, 2.38, 0, trainGroup, false, true).rotation.z = Math.PI * 0.5;
        addMesh(new T.CylinderGeometry(0.55, 0.62, 0.55, 10), locoDark, cx, 3.82, 0, trainGroup, false, false);
        for (const bx of [-4.2, 0, 4.2]) {
          addMesh(new T.CylinderGeometry(1.43, 1.43, 0.24, 14), locoRed, cx + bx, 2.38, 0, trainGroup, false, false).rotation.z = Math.PI * 0.5;
        }
        const door = addMesh(new T.BoxGeometry(1.2, 1.2, 0.18), locoDark, cx, 2.1, -1.48, trainGroup, false, false);
        doorMeshes.push({ mesh: door, baseX: cx });
      } else {
        // Car 4: Blue-Yellow Rear Caboose / Freight Box with glowing red tail marker lamps!
        addMesh(new T.BoxGeometry(14.8, 3.0, 3.12), cabooseBlue, cx, 2.50, 0, trainGroup, false, true);
        addMesh(new T.BoxGeometry(14.9, 0.28, 3.18), stripeCream, cx, 2.45, 0, trainGroup, false, false);
        addMesh(new T.BoxGeometry(14.9, 0.28, 2.98), roofMat, cx, 4.06, 0, trainGroup, false, false);
        const door = addMesh(new T.BoxGeometry(1.8, 2.25, 0.20), doorMat, cx, 2.20, -1.62, trainGroup, false, false);
        doorMeshes.push({ mesh: door, baseX: cx });
        const tailM = new T.MeshBasicMaterial({ color: 0xff2b2b });
        addMesh(new T.SphereGeometry(0.28, 8, 8), tailM, cx - 7.6, 1.95, -1.0, trainGroup, false, false);
        addMesh(new T.SphereGeometry(0.28, 8, 8), tailM, cx - 7.6, 1.95,  1.0, trainGroup, false, false);
      }
      addBogies(cx, 7.1);
    }
    scene.add(trainGroup);

    const trainState = {
      stations: RAIL_STATIONS,
      coachOffsets,
      doorMeshes,
      wheelMeshes,
      playerDriving: false,
      x: -140,
      z: RAIL_Z,
      v: 20,
      maxSpeed: 28,
      state: 'APPROACHING', // IDLE | APPROACHING | BRAKING | STOPPED | DEPARTING
      targetIdx: 2,         // start heading into India City Jn. (x=0)!
      stopTimer: 0,
      doorsOpen: 0,
      hornPlayed: false,
      clackTimer: 0,
      getCoachBoxes() {
        const boxes = [];
        for (let i = 0; i < coachOffsets.length; i++) {
          const cx = this.x + coachOffsets[i];
          const hl = i === 0 ? 7.1 : 7.6;
          boxes.push({ minX: cx - hl, maxX: cx + hl, minZ: RAIL_Z - 1.7, maxZ: RAIL_Z + 1.7, topY: 3.9, label: 'train' });
        }
        return boxes;
      }
    };

    // 10. REGION 5 — INDUSTRIAL AREA & MANDI (SW: x=-330..-130, z=128..224)
    const indGrp = getChunk(-240, 180);
    addBuilding(-248, 152, 24, 14, 22, { color: 0x6c7278, cols: 5, rows: 3, style: 'modern', sign: 'BHARAT STEEL', signBg: '#2e3338', signFace: 'east', simple: true });
    addBuilding(-214, 136, 16, 8, 12,  { color: 0x8e9398, cols: 3, rows: 2, style: 'modern', sign: 'PAY & SPRAY', signBg: '#8c5218', signSub: 'TRUCK GARAGE ₹200', signFace: 'south', simple: true });
    addBuilding(-248, 200, 26, 12, 22, { color: 0x8a7e72, cols: 5, rows: 3, style: 'brick', sign: 'KISAN DEPOT', signBg: '#4c3222', signFace: 'east', simple: true });
    // Industrial Smokestacks & Storage Tanks
    for (const sx of [-266, -256]) {
      addMesh(new T.CylinderGeometry(1.4, 2.1, 30, 10), stoneMat, sx, 15, 168, indGrp, false, false);
    }
    for (const [ox, oz] of [[-316, 154], [-316, 178]]) {
      addMesh(new T.CylinderGeometry(6.5, 6.5, 11, 14), acMat, ox, 5.5, oz, indGrp, false, true);
      circleColliders.push({ x: ox, z: oz, r: 6.7, topY: 11 });
    }
    // Colorful Shipping Containers
    const contCols = [0x9e2b24, 0x1e4d7a, 0x26633e, 0xb8761c];
    for (let i = 0; i < 6; i++) {
      const cx = -320 + (i % 2) * 10, cz = 198 + Math.floor(i / 2) * 10;
      addMesh(new T.BoxGeometry(6.5, 2.8, 2.8), new T.MeshStandardMaterial({ color: contCols[i % 4], roughness: 0.72 }), cx, 1.4, cz, indGrp, false, true);
      addBoxCollider(cx, cz, 6.5, 2.8, 3.0, 'container');
    }

    // 11. REGION 6 — INDIA INTERNATIONAL AIRPORT (West: x=-340..-180)
    const rwyTex = makeRunwayTexture();
    const rwyMat = new T.MeshStandardMaterial({ map: rwyTex, roughness: 0.84, metalness: 0.08 });
    roadMaterials.push(rwyMat);
    addMesh(new T.PlaneGeometry(24, 228), rwyMat, RUNWAY_X, 0.036, 0, scene, false, true).rotation.x = -Math.PI / 2;
    const rwyLightBlue = new T.MeshBasicMaterial({ color: 0x6cb8ff });
    for (let rz = -104; rz <= 104; rz += 26) {
      addMesh(new T.SphereGeometry(0.28, 6, 6), rwyLightBlue, RUNWAY_X - 12.5, 0.25, rz, scene, false, false);
      addMesh(new T.SphereGeometry(0.28, 6, 6), rwyLightBlue, RUNWAY_X + 12.5, 0.25, rz, scene, false, false);
    }
    addMesh(new T.PlaneGeometry(42, 160), lotMat, -196, 0.025, 0, scene, false, true).rotation.x = -Math.PI / 2;
    const hangarMat = new T.MeshStandardMaterial({ color: 0x6a727a, roughness: 0.65, metalness: 0.4 });
    for (const hz of [-56, 56]) {
      const hg = addMesh(new T.CylinderGeometry(12, 12, 24, 14, 1, false, 0, Math.PI), hangarMat, -264, 0.1, hz, getChunk(-264, hz), false, true);
      hg.rotation.z = Math.PI / 2;
      addBoxCollider(-264, hz, 24, 24, 12.2, 'hangar');
    }
    addBuilding(-262, -16, 18, 12, 22, { color: 0xaab4be, cols: 4, rows: 3, style: 'modern', sign: 'INDIA AIRPORT', signBg: '#1c3a5e', signSub: 'TERMINAL 1', signFace: 'east', simple: true, alwaysShow: true });
    addMesh(new T.CylinderGeometry(2.8, 3.8, 24, 10), plinthMat, -262, 12, 22, scene, false, true);
    addMesh(new T.CylinderGeometry(5.2, 3.2, 4.5, 10), new T.MeshStandardMaterial({ color: 0x6e90aa, roughness: 0.15, metalness: 0.8 }), -262, 25.5, 22, scene, false, false);
    const radarBeacon = addMesh(new T.SphereGeometry(0.6, 8, 8), new T.MeshBasicMaterial({ color: 0xff3b30 }), -262, 29, 22, scene, false, false);
    circleColliders.push({ x: -262, z: 22, r: 4.0, topY: 28 });

    // 2 Parked Airliners
    const planeMat = new T.MeshStandardMaterial({ color: 0xd8dce0, roughness: 0.35, metalness: 0.5 });
    const planeAccent = new T.MeshStandardMaterial({ color: 0xd96224, roughness: 0.4, metalness: 0.4 });
    function addPlane(x, z, ry) {
      const pg = new T.Group(); pg.position.set(x, 2.2, z); pg.rotation.y = ry;
      addMesh(new T.CylinderGeometry(1.2, 1.05, 16, 12), planeMat, 0, 0, 0, pg, false, true).rotation.x = Math.PI / 2;
      addMesh(new T.ConeGeometry(1.2, 3.4, 12), planeMat, 0, 0, 9.6, pg, false, true).rotation.x = Math.PI / 2;
      addMesh(new T.BoxGeometry(17, 0.3, 3.2), planeMat, 0, -0.2, 0.5, pg, false, true);
      addMesh(new T.BoxGeometry(6.8, 0.25, 1.9), planeMat, 0, 0.4, -7.0, pg, false, true);
      addMesh(new T.BoxGeometry(0.35, 3.8, 2.5), planeAccent, 0, 2.2, -7.1, pg, false, true);
      getChunk(x, z).add(pg);
      addBoxCollider(x, z, 12, 12, 4.5, 'aircraft');
    }
    addPlane(-246, -86, Math.PI / 2);
    addPlane(-246, 86, Math.PI / 2);

    // 12. REGION 7 — INDIA HILLS & COUNTRYSIDE (North: z=-360..-260)
    const ridge = addMesh(new T.SphereGeometry(120, 14, 10), hillMat, 0, -56, -356, scene, false, true);
    ridge.scale.set(2.1, 0.84, 0.65);
    const signTex = makeHillsSignTexture('INDIA HILLS');
    const hillsSign = new T.Mesh(new T.PlaneGeometry(108, 27), new T.MeshBasicMaterial({ map: signTex, transparent: true, alphaTest: 0.2, side: T.DoubleSide }));
    hillsSign.position.set(0, 36, -312);
    scene.add(hillsSign);
    addMesh(new T.CylinderGeometry(0.55, 2.6, 52, 6), steelMat, 96, 26, -326, scene, false, false);
    addMesh(new T.SphereGeometry(1.1, 8, 8), new T.MeshBasicMaterial({ color: 0xff2222 }), 96, 53, -326, scene, false, false);
    addBuilding(-82, -318, 24, 12, 16, { color: 0xd0cbc0, cols: 5, rows: 2, style: 'stucco', sign: 'HILLS VILLA', signBg: '#2b3e30', signFace: 'south', simple: true });

    // 13. REGION 8 — MARINE BEACH, GATEWAY ARCH, OCEAN, SURF FOAM, SEA LINK BRIDGE & RESORT ISLAND!
    const sPBR = Tex.sandPBR(64, 4);
    const beachMat = new T.MeshStandardMaterial({ map: sPBR.map, normalMap: sPBR.normalMap, normalScale: new T.Vector2(0.85, 0.85), roughness: 0.96 });
    addMesh(new T.PlaneGeometry(2400, 48), beachMat, 0, 0.015, 264, scene, false, true).rotation.x = -Math.PI / 2;
    const bwPBR = Tex.woodPlankPBR(64, 2);
    const boardwalkMat = new T.MeshStandardMaterial({ map: bwPBR.map, normalMap: bwPBR.normalMap, normalScale: new T.Vector2(0.95, 0.95), roughness: 0.88 });
    addMesh(new T.BoxGeometry(1560, 0.22, 10), boardwalkMat, 0, 0.08, BEACH_Z + 5, scene, false, true);
    // True 3D GPU Gerstner Waves Ocean Shader (4 layered swells, Fresnel sky reflection, sunlit crests & foam — 1 draw call!)
    const oceanUniforms = {
      uTime: { value: 0 },
      uSunDir: { value: new T.Vector3(0.55, 0.32, -0.78).normalize() },
      uSunColor: { value: new T.Color(0xffdfb0) },
      uSkyColor: { value: new T.Color(0xd8cbb6) },
      uDeepColor: { value: new T.Color(0x0b2e44) },
      uShallowColor: { value: new T.Color(0x1a6f7d) },
      uFogColor: { value: new T.Color(0xd8cbb6) },
      uFogDensity: { value: 0.0018 },
      uWaterZ: { value: WATER_Z },
      uStorm: { value: 0 },
      uPlanarTex: { value: _dummyReflTex },
      uPlanarMatrix: { value: new T.Matrix4() },
      uPlanarStrength: { value: 0.0 },
      uPlaneY: { value: -0.35 }
    };
    const gerstnerMat = new T.ShaderMaterial({
      uniforms: oceanUniforms,
      vertexShader: `
        uniform float uTime;
        uniform float uStorm;
        uniform mat4 uPlanarMatrix;
        uniform float uPlaneY;
        varying vec3 vWorldPos;
        varying vec3 vNormal;
        varying float vCrest;
        varying vec4 vReflUv;

        void gerstner(vec2 d, float steep, float wl, float speed, vec3 p, inout vec3 disp, inout vec3 tangent, inout vec3 binorm) {
          float k = 6.2831853 / wl;
          float c = sqrt(9.8 / k) * speed;
          vec2 dir = normalize(d);
          float f = k * (dot(dir, p.xz) - c * uTime);
          float a = steep / k;
          float sf = sin(f);
          float cf = cos(f);
          disp.x += dir.x * (a * cf);
          disp.y += a * sf;
          disp.z += dir.y * (a * cf);
          tangent += vec3(
            -dir.x * dir.x * (steep * sf),
            dir.x * (steep * cf),
            -dir.x * dir.y * (steep * sf)
          );
          binorm += vec3(
            -dir.x * dir.y * (steep * sf),
            dir.y * (steep * cf),
            -dir.y * dir.y * (steep * sf)
          );
        }

        void main() {
          vec4 wp0 = modelMatrix * vec4(position, 1.0);
          vec3 p = wp0.xyz;
          vec3 disp = vec3(0.0);
          vec3 tangent = vec3(1.0, 0.0, 0.0);
          vec3 binorm = vec3(0.0, 0.0, 1.0);
          float st = 1.0 + uStorm * 0.55;
          gerstner(vec2( 0.85,  0.52), 0.14 * st, 46.0, 0.72, p, disp, tangent, binorm);
          gerstner(vec2(-0.34,  0.94), 0.11 * st, 28.0, 0.85, p, disp, tangent, binorm);
          gerstner(vec2( 0.25, -0.96), 0.07 * st, 15.0, 0.95, p, disp, tangent, binorm);
          gerstner(vec2(-0.92, -0.38), 0.05 * st,  9.5, 1.15, p, disp, tangent, binorm);

          // Gently dampen wave height right at the sandy shoreline to avoid clipping beach
          float shore = smoothstep(0.0, 26.0, p.z - 284.0);
          vec3 finalW = p + disp * shore;
          vWorldPos = finalW;
          vReflUv = uPlanarMatrix * vec4(p.x, uPlaneY, p.z, 1.0);
          vNormal = normalize(mix(vec3(0.0, 1.0, 0.0), cross(binorm, tangent), shore));
          vCrest = clamp(disp.y * 0.75 * shore, 0.0, 1.0);
          gl_Position = projectionMatrix * viewMatrix * vec4(finalW, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uSkyColor;
        uniform vec3 uDeepColor;
        uniform vec3 uShallowColor;
        uniform vec3 uFogColor;
        uniform float uFogDensity;
        uniform float uWaterZ;
        uniform float uTime;
        uniform sampler2D uPlanarTex;
        uniform float uPlanarStrength;
        varying vec3 vWorldPos;
        varying vec3 vNormal;
        varying float vCrest;
        varying vec4 vReflUv;

        void main() {
          vec3 N = normalize(vNormal);
          // Subtle micro-ripple normal detail (zero texture fetches!)
          float r1 = sin(vWorldPos.x * 0.45 + uTime * 1.4) * cos(vWorldPos.z * 0.38 - uTime * 1.1);
          float r2 = sin(vWorldPos.x * 0.92 - uTime * 1.9 + vWorldPos.z * 0.55);
          N = normalize(N + vec3(r1 * 0.055, 0.0, r2 * 0.055));

          vec3 V = normalize(cameraPosition - vWorldPos);
          vec3 L = normalize(uSunDir);
          float ndv = max(dot(N, V), 0.0);
          float fresnel = 0.04 + 0.96 * pow(1.0 - ndv, 4.0);

          // Shallow coastal turquoise -> deep ocean navy
          float shoreFade = clamp((vWorldPos.z - uWaterZ) / 95.0, 0.0, 1.0);
          vec3 waterCol = mix(uShallowColor, uDeepColor, smoothstep(0.0, 1.0, shoreFade));

          // Warm subsurface teal scatter on backlit wave crests
          float sss = pow(max(dot(V, -L + N * 0.4), 0.0), 3.0) * vCrest;
          waterCol += vec3(0.06, 0.28, 0.28) * sss;

          // Sky + Real-Time Planar Reflection via Fresnel (wave-normal distorted!)
          vec3 reflCol = uSkyColor;
          if (uPlanarStrength > 0.01 && vReflUv.w > 0.01) {
            vec2 rUv = vReflUv.xy / vReflUv.w;
            rUv += N.xz * 0.095;
            vec2 cUv = clamp(rUv, vec2(0.004), vec2(0.996));
            vec3 planar = texture2D(uPlanarTex, cUv).rgb;
            float edge = smoothstep(0.0, 0.06, rUv.x) * smoothstep(1.0, 0.94, rUv.x)
                       * smoothstep(0.0, 0.06, rUv.y) * smoothstep(1.0, 0.94, rUv.y);
            reflCol = mix(uSkyColor, planar, clamp(uPlanarStrength * edge, 0.0, 1.0));
          }
          vec3 col = mix(waterCol, reflCol, fresnel * 0.86);

          // Crisp sunlit specular glitter across wave ridges
          vec3 H = normalize(L + V);
          float spec = pow(max(dot(N, H), 0.0), 140.0);
          float specBroad = pow(max(dot(N, H), 0.0), 22.0);
          col += uSunColor * (spec * 1.55 + specBroad * 0.16);

          // White foam on wave crests + animated surf edge hugging shoreline
          float crestFoam = smoothstep(0.56, 0.86, vCrest + r1 * 0.08);
          float shoreBand = 1.0 - smoothstep(0.0, 10.0, vWorldPos.z - uWaterZ + sin(vWorldPos.x * 0.08 + uTime * 1.5) * 1.8);
          float foam = clamp(crestFoam * 0.65 + shoreBand * 0.72, 0.0, 1.0);
          col = mix(col, vec3(0.86, 0.90, 0.92), foam * 0.75);

          // Match scene exponential squared fog seamlessly!
          float dist = length(cameraPosition - vWorldPos);
          float fogF = 1.0 - exp(-pow(uFogDensity * dist, 2.0));
          col = mix(col, uFogColor, clamp(fogF, 0.0, 1.0));
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    const oceanGeo = new T.PlaneGeometry(3800, 1100, 96, 36);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanWater = new T.Mesh(oceanGeo, gerstnerMat);
    oceanWater.position.set(0, -0.35, WATER_Z + 550);
    oceanWater.userData.gerstnerUniforms = oceanUniforms;
    scene.add(oceanWater);
    // Animated white surf foam band hugging the Arabian Sea shoreline!
    const foamTex = Tex.seaFoam();
    const foamMat = new T.MeshBasicMaterial({ map: foamTex, transparent: true, opacity: 0.72, depthWrite: false });
    const seaFoamMesh = addMesh(new T.PlaneGeometry(2200, 14), foamMat, 0, -0.26, WATER_Z + 4, scene, false, false);
    seaFoamMesh.rotation.x = -Math.PI / 2;

    // NEW: Bandra-Worli inspired SEA LINK Cable-Stayed Bridge -> Palm Resort Island!
    const brMat = new T.MeshStandardMaterial({ color: 0x3b3e44, roughness: 0.78 });
    const pylonMat = new T.MeshStandardMaterial({ color: 0xe6e4dc, roughness: 0.52, metalness: 0.14 });
    const cableMat = new T.LineBasicMaterial({ color: 0xf2f0ea, transparent: true, opacity: 0.72 });
    const brStartZ = BEACH_Z + 4, brEndZ = ISLAND_Z - ISLAND_R + 12, brSegs = 16;
    for (let i = 0; i < brSegs; i++) {
      const t0 = i / brSegs, t1 = (i + 1) / brSegs;
      const z0 = brStartZ + (brEndZ - brStartZ) * t0;
      const z1 = brStartZ + (brEndZ - brStartZ) * t1;
      const y0 = Math.sin(t0 * Math.PI) * 5.6 + 0.95;
      const y1 = Math.sin(t1 * Math.PI) * 5.6 + 0.95;
      const segLen = Math.hypot(z1 - z0, y1 - y0) + 0.6;
      const deck = addMesh(new T.BoxGeometry(BRIDGE_HALF_W * 2, 0.58, segLen), brMat, BRIDGE_X, (y0 + y1) * 0.5 - 0.12, (z0 + z1) * 0.5, scene, false, true);
      deck.rotation.x = -Math.atan2(y1 - y0, z1 - z0);
      // White steel guard rails
      addMesh(new T.BoxGeometry(0.32, 0.95, segLen), pylonMat, BRIDGE_X - BRIDGE_HALF_W + 0.25, (y0 + y1) * 0.5 + 0.5, (z0 + z1) * 0.5, scene, false, false).rotation.x = deck.rotation.x;
      addMesh(new T.BoxGeometry(0.32, 0.95, segLen), pylonMat, BRIDGE_X + BRIDGE_HALF_W - 0.25, (y0 + y1) * 0.5 + 0.5, (z0 + z1) * 0.5, scene, false, false).rotation.x = deck.rotation.x;
      // Support piers down into sea
      if (i % 3 === 0 && i > 0) {
        addMesh(new T.CylinderGeometry(0.95, 1.25, y0 + 2.5, 8), stoneMat, BRIDGE_X - 4.8, (y0 - 2.5) * 0.5, z0, scene, false, false);
        addMesh(new T.CylinderGeometry(0.95, 1.25, y0 + 2.5, 8), stoneMat, BRIDGE_X + 4.8, (y0 - 2.5) * 0.5, z0, scene, false, false);
      }
    }
    // Soaring twin A-frame cable-stayed pylons + fan of stay cables!
    const pylonZ = (brStartZ + brEndZ) * 0.5;
    for (const sx of [-1, 1]) {
      const leg = addMesh(new T.BoxGeometry(2.1, 46, 3.2), pylonMat, BRIDGE_X + sx * 6.4, 21, pylonZ, scene, false, true);
      leg.rotation.z = sx * 0.14;
      for (let c = 1; c <= 6; c++) {
        for (const dir of [-1, 1]) {
          const pts = [new T.Vector3(BRIDGE_X + sx * 4.2, 41 - c * 1.4, pylonZ), new T.Vector3(BRIDGE_X + sx * 6.8, 3.8 + (6 - c) * 0.4, pylonZ + dir * c * 15)];
          scene.add(new T.Line(new T.BufferGeometry().setFromPoints(pts), cableMat));
        }
      }
    }
    addMesh(new T.BoxGeometry(11, 2.1, 2.8), pylonMat, BRIDGE_X, 34, pylonZ, scene, false, false);
    const brBeacon = addMesh(new T.SphereGeometry(0.7, 8, 8), new T.MeshBasicMaterial({ color: 0xff3b30 }), BRIDGE_X, 45.5, pylonZ, scene, false, false);
    beaconLights.push(brBeacon);

    // Tropical PALM RESORT ISLAND (South over Sea Link Bridge!)
    const islGrp = getChunk(ISLAND_X, ISLAND_Z);
    const islSand = addMesh(new T.CylinderGeometry(ISLAND_R, ISLAND_R + 12, 1.6, 36), beachMat, ISLAND_X, -0.5, ISLAND_Z, islGrp, false, true);
    const islGrass = addMesh(new T.CylinderGeometry(ISLAND_R - 14, ISLAND_R - 10, 0.5, 32), parkGrassMat, ISLAND_X, 0.18, ISLAND_Z, islGrp, false, true);
    // Circular coastal island boulevard
    const islRing = addMesh(new T.RingGeometry(29, 39, 32), roadHMat, ISLAND_X, 0.44, ISLAND_Z, islGrp, false, true);
    islRing.rotation.x = -Math.PI / 2;
    // Island Helipad
    const heliMat = new T.MeshStandardMaterial({ map: Tex.helipad(), roughness: 0.78 });
    addMesh(new T.CylinderGeometry(9.5, 9.8, 0.3, 24), heliMat, ISLAND_X, 0.48, ISLAND_Z, islGrp, false, true);
    // Resort White Beach Villas
    addBungalow(ISLAND_X - 24, ISLAND_Z + 22, 0.6, 0xf0ece2, clayRoofMat);
    addBungalow(ISLAND_X + 26, ISLAND_Z + 18, -0.7, 0xf2e9dc, clayRoofMat);
    // Resort Island Lighthouse
    addMesh(new T.CylinderGeometry(2.2, 3.6, 22, 12), new T.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.6 }), ISLAND_X + 42, 11, ISLAND_Z + 28, islGrp, false, true);
    addMesh(new T.CylinderGeometry(2.6, 2.6, 3.2, 12), new T.MeshStandardMaterial({ color: 0xc93228, roughness: 0.55 }), ISLAND_X + 42, 23, ISLAND_Z + 28, islGrp, false, false);
    const islBeacon = addMesh(new T.SphereGeometry(1.1, 8, 8), new T.MeshBasicMaterial({ color: 0xffe896 }), ISLAND_X + 42, 26.5, ISLAND_Z + 28, islGrp, false, false);
    beaconLights.push(islBeacon);
    circleColliders.push({ x: ISLAND_X + 42, z: ISLAND_Z + 28, r: 3.8, topY: 26 });

    // NEW: REGION 9 — LONAVALA HILL STATION & HILLTOP FORT (North: z = -370..-600)
    const fortGrp = getChunk(0, -520);
    const lakeMat = new T.MeshStandardMaterial({ map: watPBR.map, normalMap: watPBR.normalMap, color: 0x1c7a96, roughness: 0.08, metalness: 0.72, envMapIntensity: 1.8 });
    const hillLake = addMesh(new T.CircleGeometry(42, 28), lakeMat, -135, 0.08, -495, fortGrp, false, true);
    hillLake.rotation.x = -Math.PI / 2;
    // Scenic waterfall sheet down rock cliff!
    const rockMat = new T.MeshStandardMaterial({ color: 0x5c5850, roughness: 0.96 });
    addMesh(new T.BoxGeometry(52, 28, 18), rockMat, -135, 13, -552, fortGrp, false, true);
    const wfall = addMesh(new T.PlaneGeometry(14, 26), new T.MeshBasicMaterial({ color: 0xd9f2ff, transparent: true, opacity: 0.62 }), -135, 13, -542.5, fortGrp, false, false);
    // Shivaji-style Stone Hilltop Fort Citadel (x = 0, z = -548)
    const fortMat = new T.MeshStandardMaterial({ color: 0x82735c, roughness: 0.92 });
    addMesh(new T.BoxGeometry(54, 9.5, 42), fortMat, 0, 4.75, -548, fortGrp, false, true);
    addMesh(new T.BoxGeometry(14, 10, 4.5), fortMat, -18, 5, -525, fortGrp, false, true);
    addMesh(new T.BoxGeometry(14, 10, 4.5), fortMat, 18, 5, -525, fortGrp, false, true);
    for (const [fx, fz] of [[-28,-526],[28,-526],[-28,-570],[28,-570]]) {
      addMesh(new T.CylinderGeometry(5.2, 5.8, 13.5, 10), fortMat, fx, 6.75, fz, fortGrp, false, true);
      circleColliders.push({ x: fx, z: fz, r: 5.8, topY: 13.5 });
    }
    addMesh(new T.BoxGeometry(20, 6.5, 14), new T.MeshStandardMaterial({ color: 0xa89272, roughness: 0.88 }), 0, 12.5, -552, fortGrp, false, true);
    // Iconic fluttering saffron fort flag!
    addMesh(new T.CylinderGeometry(0.18, 0.24, 16, 6), steelMat, 0, 22, -552, fortGrp, false, false);
    addMesh(new T.BoxGeometry(6.5, 3.2, 0.16), saffronMat, 3.2, 27.5, -552, fortGrp, false, false);
    addBoxCollider(-18, -525, 14, 4.5, 10, 'fort wall');
    addBoxCollider(18, -525, 14, 4.5, 10, 'fort wall');
    addBoxCollider(0, -558, 54, 24, 16, 'fort keep');
    addBuilding(138, -495, 22, 11, 16, { color: 0xd8cdb8, cols: 5, rows: 2, style: 'stucco', sign: 'LONAVALA VIEW', signBg: '#2b4a34', signSub: 'RESORT & CAFE', signFace: 'south', simple: true });
    // Round Thatched-Roof Village Huts beside Valley Highway AND Gaon SE Road (ref Image 11!)
    const thatchMat = new T.MeshStandardMaterial({ color: 0x9b7a4a, roughness: 0.96 });
    const mudMat = new T.MeshStandardMaterial({ color: 0xb8966b, roughness: 0.94 });
    const hutDoorMat = new T.MeshStandardMaterial({ color: 0x452d1a, roughness: 0.85 });
    for (const [hx, hz] of [
      [-26,-372],[-38,-388],[26,-376],[38,-392],[-28,-412],[28,-410],
      [196,136],[214,136],[234,142],[244,190],[266,186]
    ]) {
      const hTarget = hz > 0 ? vGrp : fortGrp;
      addMesh(new T.CylinderGeometry(3.6, 3.8, 3.0, 12), mudMat, hx, 1.5, hz, hTarget, false, true);
      addMesh(new T.ConeGeometry(4.6, 2.8, 12), thatchMat, hx, 4.2, hz, hTarget, false, true);
      addMesh(new T.BoxGeometry(1.1, 1.9, 0.25), hutDoorMat, hx, 1.0, hz + 3.65, hTarget, false, false);
      circleColliders.push({ x: hx, z: hz, r: 3.9, topY: 4.5 });
    }
    // Solar Highway Streetlamps along Lonavala Valley spine + Gaon Village Road
    const solarTopMat = new T.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.2, metalness: 0.8 });
    for (let sz = -360; sz >= -490; sz -= 28) {
      addMesh(new T.CylinderGeometry(0.10, 0.14, 5.2, 6), steelMat, 9.5, 2.6, sz, fortGrp, false, false);
      addMesh(new T.BoxGeometry(1.1, 0.08, 0.7), solarTopMat, 9.5, 5.3, sz, fortGrp, false, false);
    }
    for (let vx = 186; vx <= 276; vx += 30) {
      addMesh(new T.CylinderGeometry(0.10, 0.14, 5.0, 6), steelMat, vx, 2.5, 169, vGrp, false, false);
      addMesh(new T.BoxGeometry(1.0, 0.08, 0.65), solarTopMat, vx, 5.1, 169, vGrp, false, false);
    }

    // NEW: REGION 10 — GRAND PORT & CARGO DOCKS (Far West: x = -340..-610)
    const portGrp = getChunk(-460, 40);
    addMesh(new T.PlaneGeometry(240, 320), lotMat, -460, 0.024, 40, portGrp, false, true).rotation.x = -Math.PI / 2;
    // Port Docks Pay & Spray Garage (-454, 152)
    addBuilding(-454, 134, 18, 8.5, 14, { color: 0x8e9398, cols: 3, rows: 2, style: 'modern', sign: 'PAY & SPRAY', signBg: '#8c5218', signSub: 'PORT GARAGE ₹200', signFace: 'south', simple: true });
    addMesh(new T.CylinderGeometry(4.0, 4.0, 0.08, 24), new T.MeshStandardMaterial({ color: 0x2eb864, emissive: 0x16803c, emissiveIntensity: 0.65, transparent: true, opacity: 0.65 }), -454, 0.16, 152, scene, false, false);
    // 2 Towering Blue Shipyard Gantry Cranes
    const gantryMat = new T.MeshStandardMaterial({ color: 0x1f5f96, roughness: 0.48, metalness: 0.48 });
    for (const gz of [-68, 42]) {
      addMesh(new T.BoxGeometry(2.6, 38, 2.6), gantryMat, -545, 19, gz - 8, portGrp, false, false);
      addMesh(new T.BoxGeometry(2.6, 38, 2.6), gantryMat, -545, 19, gz + 8, portGrp, false, false);
      addMesh(new T.BoxGeometry(46, 2.8, 18), gantryMat, -552, 36, gz, portGrp, false, false);
      addBoxCollider(-545, gz - 8, 3, 3, 38, 'crane');
      addBoxCollider(-545, gz + 8, 3, 3, 38, 'crane');
    }
    // Docked Giant Cargo Ship off the West Quay!
    const shipX = -596;
    addMesh(new T.BoxGeometry(24, 9, 108), new T.MeshStandardMaterial({ color: 0x6e231e, roughness: 0.65 }), shipX, 4.2, -14, portGrp, false, true);
    addMesh(new T.BoxGeometry(20, 14, 18), new T.MeshStandardMaterial({ color: 0xe6e6e2, roughness: 0.55 }), shipX, 14, -52, portGrp, false, true);
    addMesh(new T.CylinderGeometry(3.2, 3.6, 11, 10), new T.MeshStandardMaterial({ color: 0x1d1f24, roughness: 0.6 }), shipX, 24, -54, portGrp, false, false);
    // Stacked Shipping Containers
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 3; col++) {
        const cx = -428 - row * 18, cz = -42 + col * 24;
        addMesh(new T.BoxGeometry(12, 5.2, 5.5), new T.MeshStandardMaterial({ color: contCols[(row + col) % 4], roughness: 0.72 }), cx, 2.6, cz, portGrp, false, true);
        addBoxCollider(cx, cz, 12, 5.5, 5.6, 'container');
      }
    }
    // West Harbor Lighthouse
    addMesh(new T.CylinderGeometry(2.0, 3.2, 24, 10), new T.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.62 }), -568, 12, 168, portGrp, false, true);
    const portBeacon = addMesh(new T.SphereGeometry(1.0, 8, 8), new T.MeshBasicMaterial({ color: 0xffd97d }), -568, 25.5, 168, portGrp, false, false);
    beaconLights.push(portBeacon);
    circleColliders.push({ x: -568, z: 168, r: 3.4, topY: 25 });
    addBuilding(-395, -56, 28, 15, 24, { color: 0x6f7780, cols: 6, rows: 3, style: 'modern', sign: 'BHARAT PORT HQ', signBg: '#1c3a5e', signSub: 'CUSTOMS & CARGO', signFace: 'east', simple: true });

    // NEW: REGION 11 — CYBER HUB IT PARK (Far East: x = 340..590, z = -220..120)
    const techGrp = getChunk(440, -40);
    addBuilding(450, -52, 20, 8.5, 14,  { color: 0x8e9398, cols: 3, rows: 2, style: 'modern', sign: 'PAY & SPRAY', signBg: '#8c5218', signSub: 'CYBER GARAGE ₹200', signFace: 'south', simple: true });
    addMesh(new T.CylinderGeometry(4.0, 4.0, 0.08, 24), new T.MeshStandardMaterial({ color: 0x2eb864, emissive: 0x16803c, emissiveIntensity: 0.65, transparent: true, opacity: 0.65 }), 450, 0.16, -32, scene, false, false);
    addBuilding(410, -140, 26, 42, 22,  { color: 0x7694ae, cols: 6, rows: 10, style: 'modern', sign: 'CYBER HUB', signBg: '#122c4a', signSub: 'IT PARK TOWER 1', signFace: 'south', penthouse: true, simple: true, alwaysShow: true });
    addBuilding(470, -140, 24, 52, 22,  { color: 0x62829e, cols: 6, rows: 12, style: 'modern', sign: 'SKYWAY CORP', signBg: '#163858', signSub: 'HELIPAD TOWER', signFace: 'south', simple: true, alwaysShow: true, skipRoofProps: true });
    addMesh(new T.CylinderGeometry(9, 9.2, 0.4, 24), new T.MeshStandardMaterial({ map: Tex.helipad(), roughness: 0.78 }), 470, 52.5, -140, techGrp, false, false);
    const techBeacon = addMesh(new T.SphereGeometry(0.8, 8, 8), new T.MeshBasicMaterial({ color: 0xff3b30 }), 470, 55, -140, techGrp, false, false);
    beaconLights.push(techBeacon);
    addBuilding(410, 58, 28, 36, 20,    { color: 0x849cad, cols: 6, rows: 8, style: 'modern', sign: 'METRO INFOTECH', signBg: '#1b4056', signFace: 'west', penthouse: true, simple: true });
    addBuilding(560, -68, 26, 30, 24,   { color: 0x90a4b2, cols: 5, rows: 7, style: 'modern', sign: 'GLOBAL TECH', signBg: '#233b4e', signFace: 'west', simple: true });
    addBuilding(560, 48, 26, 28, 24,    { color: 0x7e94a4, cols: 5, rows: 6, style: 'modern', sign: 'NEXUS PLAZA', signBg: '#1d4d3e', signFace: 'west', simple: true });
    // Central Cyber Hub reflecting plaza fountain
    addMesh(new T.CylinderGeometry(9, 9.4, 0.8, 22), stoneMat, 396, 0.4, -18, techGrp, false, true);
    addMesh(new T.CylinderGeometry(8.2, 8.2, 0.5, 22), waterMat, 396, 0.55, -18, techGrp, false, false);
    circleColliders.push({ x: 396, z: -18, r: 9.2, topY: 1.0 });

    // NEW: REGION 12 — EXPANDED GREEN FARMS, DHABA & ANIMATED WINDMILLS (SE: x = 340..590, z = 120..236)
    const farmGrp = getChunk(420, 175);
    addMesh(new T.PlaneGeometry(82, 54), mustardMat, 392, 0.01, 152, farmGrp, false, true).rotation.x = -Math.PI / 2;
    addMesh(new T.PlaneGeometry(82, 46), wheatMat, 392, 0.01, 206, farmGrp, false, true).rotation.x = -Math.PI / 2;
    addMesh(new T.PlaneGeometry(78, 54), wheatMat, 558, 0.01, 152, farmGrp, false, true).rotation.x = -Math.PI / 2;
    addMesh(new T.PlaneGeometry(78, 46), mustardMat, 558, 0.01, 206, farmGrp, false, true).rotation.x = -Math.PI / 2;
    addBuilding(460, 152, 20, 7.2, 12, { color: 0xc29e72, cols: 4, rows: 2, style: 'brick', sign: 'HIGHWAY DHABA', signBg: '#6e231e', signSub: 'PARATHA & CHAI 24x7', signFace: 'south', awning: true, simple: true });
    // 4 Tall Animated Spinning Wind Turbines!
    const wmMat = new T.MeshStandardMaterial({ color: 0xeaeef2, roughness: 0.42, metalness: 0.25 });
    for (const [wx, wz] of [[368, 146], [420, 210], [546, 146], [568, 212]]) {
      addMesh(new T.CylinderGeometry(0.45, 1.05, 32, 8), wmMat, wx, 16, wz, farmGrp, false, false);
      const hub = new T.Group(); hub.position.set(wx, 32, wz + 1.1);
      for (let b = 0; b < 3; b++) {
        const bg = new T.Group(); bg.rotation.z = (b / 3) * Math.PI * 2;
        addMesh(new T.BoxGeometry(0.85, 11.5, 0.24), wmMat, 0, 5.8, 0, bg, false, false);
        hub.add(bg);
      }
      farmGrp.add(hub);
      windmills.push(hub);
      circleColliders.push({ x: wx, z: wz, r: 1.2, topY: 32 });
    }

    // Green NH Highway Directional Signboards along the Grand Ring Expressway!
    const nhSigns = [
      [0, -234, 'LONAVALA FORT ↑', 'INDIA CITY JN ↓', 0],
      [-290, 224, 'PORT DOCKS ←', 'MARINE BEACH →', 0],
      [290, 224, 'SEA LINK BRIDGE', 'CYBER HUB ↑', 0],
      [296, -124, 'CYBER HUB IT PARK →', 'MUMBAI METRO ←', Math.PI / 2],
      [-298, -124, '← GRAND PORT', 'AIRPORT →', Math.PI / 2]
    ];
    for (const [sx, sz, t1, t2, ry] of nhSigns) {
      const sg = new T.Group(); sg.position.set(sx, 0, sz); sg.rotation.y = ry;
      addMesh(new T.CylinderGeometry(0.16, 0.2, 6.2, 6), steelMat, -3.5, 3.1, 0, sg, false, false);
      addMesh(new T.CylinderGeometry(0.16, 0.2, 6.2, 6), steelMat, 3.5, 3.1, 0, sg, false, false);
      const sTex = Tex.roadSign(t1, t2, '#1a543c');
      addMesh(new T.BoxGeometry(8.2, 2.2, 0.22), new T.MeshStandardMaterial({ map: sTex, roughness: 0.45 }), 0, 5.8, 0, sg, false, false);
      scene.add(sg);
    }

    // Gateway-of-India inspired Heritage Arch by Marine Drive!
    const archMat = new T.MeshStandardMaterial({ color: 0xb99a6a, roughness: 0.8 });
    addMesh(new T.BoxGeometry(5.5, 16, 6), archMat, -10.5, 8, 250, scene, false, true);
    addMesh(new T.BoxGeometry(5.5, 16, 6), archMat, 10.5, 8, 250, scene, false, true);
    addMesh(new T.BoxGeometry(27, 6.2, 6.4), archMat, 0, 17, 250, scene, false, true);
    addMesh(new T.SphereGeometry(4.4, 12, 8), archMat, 0, 21.5, 250, scene, false, false);
    addBoxCollider(-10.5, 250, 5.5, 6, 17, 'gateway pier');
    addBoxCollider(10.5, 250, 5.5, 6, 17, 'gateway pier');

    // Long Wooden Pier + Ferris Wheel (PBR wood planks!)
    const pierPBR = Tex.woodPlankPBR(2, 12);
    const pierWoodMat = new T.MeshStandardMaterial({ map: pierPBR.map, normalMap: pierPBR.normalMap, normalScale: new T.Vector2(1.0, 1.0), roughness: 0.88 });
    addMesh(new T.BoxGeometry(PIER_HALF_W * 2, 0.36, PIER_END_Z - BEACH_Z), pierWoodMat, 0, 0.5, (BEACH_Z + PIER_END_Z) / 2, scene, false, true);
    for (let pz = BEACH_Z + 8; pz <= PIER_END_Z - 4; pz += 14) {
      for (const px of [-5.4, 5.4]) {
        addMesh(new T.CylinderGeometry(0.28, 0.32, 3.2, 6), pierWoodMat, px, -0.7, pz, scene, false, false);
        addMesh(new T.CylinderGeometry(0.11, 0.11, 1.15, 6), pierWoodMat, px, 1.25, pz, scene, false, false);
        addMesh(new T.SphereGeometry(0.22, 6, 6), new T.MeshBasicMaterial({ color: 0xffe4a0 }), px, 2.0, pz, scene, false, false);
      }
    }
    const ferrisWheel = new T.Group(); ferrisWheel.position.set(16, 20, 312);
    addMesh(new T.TorusGeometry(15, 0.52, 8, 22), new T.MeshStandardMaterial({ color: 0xd93838, roughness: 0.45 }), 0, 0, 0, ferrisWheel, false, false);
    addMesh(new T.TorusGeometry(15, 0.32, 6, 22), new T.MeshStandardMaterial({ color: 0xf5d05a, emissive: 0xd4a020, emissiveIntensity: 0.45 }), 0, 0, 0.9, ferrisWheel, false, false);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      addMesh(new T.BoxGeometry(0.26, 30, 0.26), steelMat, 0, 0, 0, ferrisWheel, false, false).rotation.z = a;
      addMesh(new T.BoxGeometry(2.2, 2.1, 2.2), new T.MeshStandardMaterial({ color: i % 2 ? 0x3b82c4 : 0xe0aa38 }), Math.cos(a) * 15, Math.sin(a) * 15, 0.4, ferrisWheel, false, false);
    }
    scene.add(ferrisWheel);

    // Petrol Pump Canopy & Repair Pads (3 Garages!)
    const padMat = new T.MeshStandardMaterial({ color: 0x2eb864, emissive: 0x16803c, emissiveIntensity: 0.65, transparent: true, opacity: 0.65 });
    const repairPad = addMesh(new T.CylinderGeometry(3.4, 3.4, 0.08, 24), padMat, -36, 0.16, 4, scene, false, false);
    addMesh(new T.CylinderGeometry(3.4, 3.4, 0.08, 24), padMat, 142, 0.16, 0, scene, false, false);
    addMesh(new T.CylinderGeometry(4.0, 4.0, 0.08, 24), padMat, -214, 0.16, 152, scene, false, false);
    addMesh(new T.BoxGeometry(11, 0.62, 7), new T.MeshStandardMaterial({ color: 0x1c3a5e, roughness: 0.42 }), -46, 4.4, 9);
    addMesh(new T.BoxGeometry(11.2, 0.24, 7.2), new T.MeshStandardMaterial({ color: 0xc28a26, roughness: 0.55 }), -46, 4.82, 9);

    // Stunt Ramps across India City
    const rampMat = new T.MeshStandardMaterial({ color: 0x9e7028, roughness: 0.72, metalness: 0.28 });
    const stripeMat = new T.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.76 });
    function addRamp(x, z, w, l, h, yaw) {
      const grp = new T.Group(); grp.position.set(x, 0.14, z); grp.rotation.y = yaw;
      const hw = w / 2, hl = l / 2;
      const verts = new Float32Array([
        -hw, 0, -hl, hw, 0, -hl, hw, h, hl, -hw, 0, -hl, hw, h, hl, -hw, h, hl,
        -hw, 0, hl, hw, 0, hl, hw, h, hl, -hw, 0, hl, hw, h, hl, -hw, h, hl,
        -hw, 0, -hl, -hw, h, hl, -hw, 0, hl, hw, 0, -hl, hw, 0, hl, hw, h, hl
      ]);
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(verts, 3)); geo.computeVertexNormals();
      const mesh = new T.Mesh(geo, rampMat); mesh.castShadow = mesh.receiveShadow = true; grp.add(mesh);
      addMesh(new T.BoxGeometry(w, 0.12, 0.48), stripeMat, 0, h - 0.04, hl - 0.24, grp, false, true);
      scene.add(grp); ramps.push({ x, z, w, l, yaw, h });
    }
    addRamp(46, -42, 6.5, 11, 2.7, 0);
    addRamp(24, 82, 7.5, 12, 3.2, Math.PI);
    addRamp(RUNWAY_X, 20, 9.0, 14, 3.4, Math.PI);
    addRamp(RUNWAY_X, -36, 9.0, 14, 3.4, 0);
    addRamp(0, 326, 6.8, 10, 2.8, Math.PI);
    addRamp(178, -60, 7.5, 13, 3.0, Math.PI);
    addRamp(ISLAND_X - 18, ISLAND_Z - 34, 7.0, 12, 3.4, Math.PI / 2); // Island Stunt Jump!
    addRamp(0, -478, 7.2, 12, 3.2, Math.PI); // Lonavala Valley Jump!
    addRamp(-416, 86, 7.5, 12, 3.0, 0); // Port Docks Jump!

    // 14. LOD Trees (Palms + Broadleaf + Village Banyan!)
    const barkP = Tex.barkPBR();
    const barkMat = new T.MeshStandardMaterial({ map: barkP.map, normalMap: barkP.normalMap, normalScale: new T.Vector2(1.2, 1.2), roughness: 0.94 });
    const palmCardMat = new T.MeshStandardMaterial({ map: Tex.palmFrondAlpha(), alphaTest: 0.42, side: T.DoubleSide, roughness: 0.78 });
    const leafCardMat = new T.MeshStandardMaterial({ map: Tex.leafClusterAlpha(), alphaTest: 0.42, side: T.DoubleSide, roughness: 0.84 });
    const shadowMat = new T.MeshBasicMaterial({ map: Tex.contactShadow(), transparent: true, depthWrite: false, opacity: 0.56 });
    const frondGeo = new T.PlaneGeometry(1.55, 3.8, 1, 4);
    const fPos = frondGeo.attributes.position;
    for (let i = 0; i < fPos.count; i++) fPos.setZ(i, -Math.pow((fPos.getY(i) + 1.9) / 3.8, 1.9) * 1.15);
    frondGeo.translate(0, 1.9, 0); frondGeo.computeVertexNormals();

    function addPalmTree(x, z, seedAng = 0) {
      const lod = new T.LOD(); lod.position.set(x, 0.12, z);
      const hi = new T.Group();
      const sh = new T.Mesh(new T.PlaneGeometry(4.8, 4.8), shadowMat); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.03; hi.add(sh);
      // Single smooth curved tapered trunk (ZERO stacked cylinder blocks!)
      const leanX = Math.sin(seedAng) * 1.45, leanZ = Math.cos(seedAng) * 1.45;
      const height = 8.4 + ((Math.abs(Math.sin(seedAng * 3.1))) * 1.6);
      const curve = new T.CatmullRomCurve3([
        new T.Vector3(0, 0, 0),
        new T.Vector3(leanX * 0.28, height * 0.34, leanZ * 0.28),
        new T.Vector3(leanX * 0.72, height * 0.70, leanZ * 0.72),
        new T.Vector3(leanX, height, leanZ)
      ]);
      const trunkGeo = new T.TubeGeometry(curve, 12, 0.22, 8, false);
      const tp = trunkGeo.attributes.position;
      for (let i = 0; i < tp.count; i++) {
        const t = Math.max(0, Math.min(1, tp.getY(i) / height));
        const cp = curve.getPoint(t);
        const radScale = 1.38 - t * 0.56;
        tp.setX(i, cp.x + (tp.getX(i) - cp.x) * radScale);
        tp.setZ(i, cp.z + (tp.getZ(i) - cp.z) * radScale);
      }
      trunkGeo.computeVertexNormals();
      addMesh(trunkGeo, barkMat, 0, 0, 0, hi, false, true);

      const crown = new T.Group(); crown.position.set(leanX, height, leanZ); hi.add(crown);
      // Coconut cluster beneath crown
      const nutMat = new T.MeshStandardMaterial({ color: 0x4d3a1f, roughness: 0.85 });
      for (let c = 0; c < 4; c++) {
        const ca = (c / 4) * Math.PI * 2 + seedAng;
        addMesh(new T.SphereGeometry(0.18, 7, 6), nutMat, Math.cos(ca) * 0.24, -0.22, Math.sin(ca) * 0.24, crown, false, false);
      }
      // 12 lush drooping alpha-cutout fronds
      for (let i = 0; i < 12; i++) {
        const fg = new T.Group(); fg.rotation.y = (i / 12) * Math.PI * 2 + seedAng;
        const m = new T.Mesh(frondGeo, palmCardMat); m.rotation.x = Math.PI * (0.24 + (i % 3) * 0.14); fg.add(m); crown.add(fg);
      }
      swayCrowns.push({ obj: crown, phase: seedAng * 1.7 + x * 0.03 });
      const lo = new T.Group();
      addMesh(new T.CylinderGeometry(0.16, 0.30, height, 6), barkMat, leanX * 0.5, height * 0.5, leanZ * 0.5, lo, false, false);
      lod.addLevel(hi, 0); lod.addLevel(lo, 105);
      getChunk(x, z).add(lod); lodObjects.push(lod);
      circleColliders.push({ x, z, r: 0.42, topY: 7.5 });
    }
    const coreLeafMat = leafCardMat.clone(); coreLeafMat.color = new T.Color(0x526b40);
    function addBroadTree(x, z, scale = 1.0) {
      const lod = new T.LOD(); lod.position.set(x, 0.12, z); lod.scale.setScalar(scale);
      const hi = new T.Group();
      const sh = new T.Mesh(new T.PlaneGeometry(6.0, 6.0), shadowMat); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.03; hi.add(sh);
      // Tapered trunk + 3 forked wooden branches!
      addMesh(new T.CylinderGeometry(0.22, 0.48, 3.6, 8), barkMat, 0, 1.8, 0, hi, false, true);
      for (let bi = 0; bi < 3; bi++) {
        const ba = (bi / 3) * Math.PI * 2 + x * 0.1;
        const br = addMesh(new T.CylinderGeometry(0.10, 0.20, 2.3, 6), barkMat, Math.cos(ba) * 0.72, 3.45, Math.sin(ba) * 0.72, hi, false, false);
        br.rotation.z = -Math.cos(ba) * 0.58; br.rotation.x = Math.sin(ba) * 0.58;
      }
      // Layered volumetric canopy (darker core + sunlit outer crown)
      const cardGeo = new T.PlaneGeometry(3.5, 3.5);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2, inner = i % 3 === 0;
        const r = inner ? 0.55 : 1.55;
        const m = new T.Mesh(cardGeo, inner ? coreLeafMat : leafCardMat);
        m.position.set(Math.cos(a) * r, 4.15 + (i % 4) * 0.58, Math.sin(a) * r);
        m.rotation.set(0.25 + (i % 2) * 0.35, a + 0.7, 0.18); hi.add(m);
      }
      const lo = new T.Group(); addMesh(new T.CylinderGeometry(0.24, 0.42, 3.4, 6), barkMat, 0, 1.7, 0, lo, false, false);
      lod.addLevel(hi, 0); lod.addLevel(lo, 95);
      getChunk(x, z).add(lod); lodObjects.push(lod);
      circleColliders.push({ x, z, r: 0.52 * scale, topY: 6.5 * scale });
    }

    const palmSpots = [
      [-14,-14],[14,-14],[-14,14],[14,14],[-34,-14],[34,-14],[34,14],[-34,14],[146,68],
      [-160,248],[-120,248],[-80,248],[-40,248],[40,248],[80,248],[120,248],[160,248],[220,248],
      [-280,248],[320,248],[420,248],[500,248],
      // Palm Resort Island lush palms!
      [ISLAND_X-44,ISLAND_Z],[ISLAND_X+44,ISLAND_Z],[ISLAND_X,ISLAND_Z+44],
      [ISLAND_X-32,ISLAND_Z-28],[ISLAND_X+32,ISLAND_Z-28],[ISLAND_X-30,ISLAND_Z+34],[ISLAND_X+26,ISLAND_Z+36],
      // Cyber Hub boulevard palms
      [364,-18],[364,18],[428,-18],[428,18]
    ];
    palmSpots.forEach(([tx, tz], i) => addPalmTree(tx, tz, i * 1.1));
    for (const [tx, tz] of [
      [-56,36],[-36,36],[-56,56],[-36,56],[82,34],[102,58],[-40,-278],[40,-278],[140,-278],
      [-70,-410],[70,-410],[-180,-420],[180,-420],[-68,-480],[68,-480],[122,-470],[-195,-495]
    ]) addBroadTree(tx, tz);
    addBroadTree(228, 180, 1.8); // Giant Indian Village Banyan Tree (Chaupal)!

    // 15. Instanced Alpha-Cutout Crossed Wild Grass Tufts (replaces Minecraft pyramid ConeGeometry spikes!)
    const grassCount = 520;
    const tuftGeo = new T.BufferGeometry();
    const gw = 0.48, gh = 0.72;
    const gVerts = new Float32Array([
      -gw, 0, 0,   gw, 0, 0,   gw, gh, 0,   -gw, 0, 0,   gw, gh, 0,  -gw, gh, 0,
       0, 0, -gw,  0, 0, gw,   0, gh, gw,    0, 0, -gw,  0, gh, gw,   0, gh, -gw
    ]);
    const gUVs = new Float32Array([
      0, 0,  1, 0,  1, 1,  0, 0,  1, 1,  0, 1,
      0, 0,  1, 0,  1, 1,  0, 0,  1, 1,  0, 1
    ]);
    tuftGeo.setAttribute('position', new T.BufferAttribute(gVerts, 3));
    tuftGeo.setAttribute('uv', new T.BufferAttribute(gUVs, 2));
    tuftGeo.computeVertexNormals();
    const tuftMat = new T.MeshStandardMaterial({
      map: Tex.grassBladeAlpha(), alphaTest: 0.42, side: T.DoubleSide,
      roughness: 0.90, metalness: 0.0
    });
    const grassMesh = new T.InstancedMesh(tuftGeo, tuftMat, grassCount);
    const dummy = new T.Object3D();
    for (let i = 0; i < grassCount; i++) {
      let gx, gz;
      if (i < 160) { gx = -46 + (Math.random() - 0.5) * 28; gz = 46 + (Math.random() - 0.5) * 28; }
      else if (i < 340) { gx = (Math.random() - 0.5) * 480; gz = -260 - Math.random() * 50; }
      else { gx = 190 + Math.random() * 90; gz = 132 + Math.random() * 90; }
      dummy.position.set(gx, 0.09, gz); dummy.rotation.y = Math.random() * Math.PI * 2;
      const sc = 0.72 + Math.random() * 1.15; dummy.scale.set(sc, sc * (0.85 + Math.random() * 0.35), sc);
      dummy.updateMatrix(); grassMesh.setMatrixAt(i, dummy.matrix);
    }
    grassMesh.instanceMatrix.needsUpdate = true; scene.add(grassMesh);

    // 16. Streetlamps (pedestal + curved gooseneck arm + cobra LED head + volumetric haze cones!), Traffic Signals & Street Furniture
    const poleMat = new T.MeshStandardMaterial({ color: 0x262b30, metalness: 0.72, roughness: 0.36 });
    const poolMatBase = Tex.lampPool();
    const coneTexBase = Tex.lampCone();
    function addLamp(x, z, armX) {
      const grp = new T.Group(); grp.position.set(x, 0.14, z);
      // Flared cast-iron pedestal base + tapered mast + gooseneck arm pipe!
      addMesh(new T.CylinderGeometry(0.16, 0.24, 0.72, 8), poleMat, 0, 0.36, 0, grp, false, false);
      addMesh(new T.CylinderGeometry(0.075, 0.13, 5.4, 8), poleMat, 0, 3.35, 0, grp, false, false);
      if (armX !== 0) {
        const arm = addMesh(new T.CylinderGeometry(0.042, 0.055, 1.35, 6), poleMat, armX * 0.58, 5.95, 0, grp, false, false);
        arm.rotation.z = -armX * 1.42;
      }
      const bMat = new T.MeshStandardMaterial({ color: 0xfff0cc, emissive: 0xffc866, emissiveIntensity: 0.25 });
      addMesh(new T.BoxGeometry(0.62, 0.14, 0.34), poleMat, armX * 1.18, 5.88, 0, grp, false, false);
      addMesh(new T.BoxGeometry(0.50, 0.08, 0.26), bMat, armX * 1.18, 5.79, 0, grp, false, false);
      lampBulbs.push(bMat);
      const pMat = new T.MeshBasicMaterial({ map: poolMatBase, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending });
      const pool = new T.Mesh(new T.PlaneGeometry(12, 12), pMat);
      pool.rotation.x = -Math.PI / 2; pool.position.set(armX * 1.18, 0.05, 0); grp.add(pool); lampPools.push(pMat);
      // Soft crossed volumetric haze cone beneath each streetlamp at night (0 PointLights -> silky 60 FPS!)
      const cMat = new T.MeshBasicMaterial({ map: coneTexBase, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending });
      const c1 = new T.Mesh(new T.PlaneGeometry(4.4, 5.8), cMat); c1.position.set(armX * 1.18, 2.9, 0); grp.add(c1);
      const c2 = new T.Mesh(new T.PlaneGeometry(4.4, 5.8), cMat); c2.position.set(armX * 1.18, 2.9, 0); c2.rotation.y = Math.PI / 2; grp.add(c2);
      lampCones.push(cMat);
      getChunk(x, z).add(grp); circleColliders.push({ x, z, r: 0.24, topY: 6.0 });
    }
    for (const lz of [-92, -46, -12, 12, 46, 92]) { addLamp(-17.3, lz, -1); addLamp(17.3, lz, 1); }
    for (const mx of [-240, -160, -80, 80, 160, 240, 340, 440]) { addLamp(mx, BEACH_Z + 1.2, 0); }

    // Realistic Central Chowk Park Benches & Trash Bins (distance-culled via propDetails!)
    const chowkBenchMat = new T.MeshStandardMaterial({ color: 0x6b4426, roughness: 0.80 });
    for (const [bx, bz, ry] of [[-6.5, 6.5, Math.PI / 2], [6.5, 6.5, -Math.PI / 2], [-5.2, 11.4, 0], [5.2, 11.4, 0]]) {
      const bg = new T.Group(); bg.position.set(bx, 0.26, bz); bg.rotation.y = ry;
      addMesh(new T.BoxGeometry(1.9, 0.08, 0.56), chowkBenchMat, 0, 0.44, 0, bg, false, true);
      addMesh(new T.BoxGeometry(1.9, 0.42, 0.08), chowkBenchMat, 0, 0.72, -0.24, bg, false, true);
      for (const lx of [-0.78, 0.78]) addMesh(new T.BoxGeometry(0.10, 0.46, 0.52), poleMat, lx, 0.23, 0, bg, false, true);
      scene.add(bg); propDetails.push({ obj: bg, x: bx, z: bz });
    }
    for (const [tx, tz] of [[-11.2, 11.2], [11.2, 11.2], [-11.2, -11.2], [11.2, -11.2]]) {
      const tg = new T.Group(); tg.position.set(tx, 0.26, tz);
      addMesh(new T.CylinderGeometry(0.26, 0.22, 0.78, 10), poleMat, 0, 0.39, 0, tg, false, true);
      addMesh(new T.CylinderGeometry(0.28, 0.28, 0.08, 10), steelMat, 0, 0.80, 0, tg, false, false);
      scene.add(tg); propDetails.push({ obj: tg, x: tx, z: tz });
    }

    // Ambient sunlit atmospheric dust/pollen motes drifting near camera!
    const moteCount = 90;
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePos[i * 3]     = (Math.random() - 0.5) * 44;
      motePos[i * 3 + 1] = 0.6 + Math.random() * 8.5;
      motePos[i * 3 + 2] = (Math.random() - 0.5) * 44;
    }
    const moteGeo = new T.BufferGeometry();
    moteGeo.setAttribute('position', new T.BufferAttribute(motePos, 3));
    const moteMat = new T.PointsMaterial({ map: Tex.dustMote(), size: 0.36, transparent: true, opacity: 0.45, depthWrite: false, blending: T.AdditiveBlending });
    const dustMotes = new T.Points(moteGeo, moteMat);
    dustMotes.frustumCulled = false;
    scene.add(dustMotes);

    for (const [sx, sz, arm, axis] of [[-17.2,-17.2,1,'ns'],[17.2,-17.2,-1,'ew'],[-17.2,17.2,1,'ew'],[17.2,17.2,-1,'ns']]) {
      const g = new T.Group(); g.position.set(sx, 0.14, sz);
      addMesh(new T.CylinderGeometry(0.09, 0.12, 5.0, 6), poleMat, 0, 2.5, 0, g, false, false);
      addMesh(new T.BoxGeometry(2.6, 0.12, 0.12), poleMat, arm * 1.25, 4.9, 0, g, false, false);
      const rM = new T.MeshBasicMaterial({ color: 0x441111 }), aM = new T.MeshBasicMaterial({ color: 0x443300 }), gM = new T.MeshBasicMaterial({ color: 0x114422 });
      addMesh(new T.SphereGeometry(0.085, 6, 6), rM, arm * 2.2, 4.7, 0.15, g, false, false);
      addMesh(new T.SphereGeometry(0.085, 6, 6), aM, arm * 2.2, 4.45, 0.15, g, false, false);
      addMesh(new T.SphereGeometry(0.085, 6, 6), gM, arm * 2.2, 4.2, 0.15, g, false, false);
      scene.add(g); trafficSignals.push({ axis, rM, aM, gM });
    }

    // 17. Pickups across all Indian City regions!
    function createPickup(x, z, kind) {
      const grp = new T.Group(); grp.position.set(x, 0.95, z);
      let mesh;
      if (kind === 'cash') mesh = addMesh(new T.BoxGeometry(0.75, 0.34, 0.44), new T.MeshStandardMaterial({ color: 0x2f9e44, emissive: 0x1a7431, emissiveIntensity: 0.55 }), 0, 0, 0, grp, false, false);
      else if (kind === 'hp') mesh = addMesh(new T.BoxGeometry(0.75, 0.55, 0.35), new T.MeshStandardMaterial({ color: 0xefefef, emissive: 0xd93025, emissiveIntensity: 0.4 }), 0, 0, 0, grp, false, false);
      else if (kind === 'ammo') mesh = addMesh(new T.BoxGeometry(0.68, 0.48, 0.52), new T.MeshStandardMaterial({ color: 0xc98a18, emissive: 0x7c4a00, emissiveIntensity: 0.5 }), 0, 0, 0, grp, false, false);
      else mesh = addMesh(new T.OctahedronGeometry(0.46, 0), new T.MeshStandardMaterial({ color: 0xf5c538, emissive: 0xd49600, emissiveIntensity: 0.7 }), 0, 0, 0, grp, false, false);
      const ring = addMesh(new T.RingGeometry(0.55, 0.74, 20), new T.MeshBasicMaterial({ color: kind === 'hp' ? 0xe05252 : kind === 'cash' ? 0x51b866 : 0xe8c448, side: T.DoubleSide, transparent: true, opacity: 0.7 }), 0, -0.78, 0, grp, false, false);
      ring.rotation.x = -Math.PI / 2; scene.add(grp);
      pickups.push({ x, z, kind, g: grp, cooldown: 0, mesh });
    }
    createPickup(0, 15, 'cash'); createPickup(-30, 15, 'ammo'); createPickup(14, -36, 'hp');
    createPickup(146, 78, 'ammo'); createPickup(212, 178, 'cash'); createPickup(0, -182, 'hp');
    createPickup(RUNWAY_X, 6, 'hp'); createPickup(0, 290, 'cash'); createPickup(204, -32, 'star');
    createPickup(-214, 160, 'ammo'); createPickup(234, -64, 'cash');
    // Outer Expansion Pickups!
    createPickup(ISLAND_X, ISLAND_Z, 'cash'); createPickup(ISLAND_X + 20, ISLAND_Z + 12, 'star');
    createPickup(0, -512, 'cash'); createPickup(-135, -456, 'hp');
    createPickup(-454, 160, 'ammo'); createPickup(450, -24, 'hp'); createPickup(460, 166, 'cash');

    // =========================================================================
    // 18. DHOOL NAGAR v9.5 — GTA V MEGA WORLD ARCHITECTURAL KIT & EXPANSION!
    // (Glass Skyscrapers, Real Street Shops/Dukaan, Gated Houses/Ghar,
    //  Malabar/Vinewood Luxury Hills, Kaveri Suburbs, LED Billboards,
    //  Marina Yacht Club & Instanced Highway Barriers/Lamps for MAX FPS!)
    // =========================================================================
    const yachts = [];
    const glassTowerMatCache = {};
    function getGlassTowerMat(tintHex, cols, rows) {
      const k = `${tintHex}_${cols}_${rows}`;
      if (glassTowerMatCache[k]) return glassTowerMatCache[k];
      const pbr = Tex.glassTowerPBR(tintHex, cols, rows);
      const m = new T.MeshStandardMaterial({
        map: pbr.map, normalMap: pbr.normalMap, normalScale: new T.Vector2(0.85, 0.85),
        roughnessMap: pbr.roughnessMap, emissiveMap: pbr.emissiveMap,
        emissive: new T.Color(0xffdfa0), emissiveIntensity: 0.08,
        roughness: 0.14, metalness: 0.86,
        envMapIntensity: 1.75
      });
      buildingEmissiveMats.push(m);
      glassTowerMatCache[k] = m;
      return m;
    }

    // Stepped GTA V / Los Santos Glass Skyscraper with Podium Lobby, Neon Band, Helipad & Spire!
    function addTower(x, z, w, h, d, opts = {}) {
      const { tint = 0x3b607f, accent = 0x38bdf8, sign = null, signSub = 'TOWER', signBg = '#0f2744', helipad = false, spire = false, alwaysShow = false } = opts;
      const gMat = getGlassTowerMat(tint, Math.max(4, Math.round(w / 4)), Math.max(6, Math.round(h / 4.2)));
      const podMat = new T.MeshStandardMaterial({ color: 0x262b33, roughness: 0.55, metalness: 0.35 });
      const grp = new T.Group(); grp.position.set(x, 0.12, z);

      // Podium lobby base with recessed glowing glass storefront!
      const podH = 6.2;
      addMesh(new T.BoxGeometry(w + 2.4, podH, d + 2.4), podMat, 0, podH * 0.5, 0, grp, false, true);
      const lobbyMat = new T.MeshStandardMaterial({
        map: Tex.shopInteriorTex('luxury'), emissiveMap: Tex.shopInteriorTex('luxury'),
        emissive: new T.Color(0xffe4ad), emissiveIntensity: 0.35, roughness: 0.12, metalness: 0.65
      });
      nightSigns.push(lobbyMat);
      addMesh(new T.BoxGeometry(w + 2.6, 3.6, d * 0.72), lobbyMat, 0, 2.3, 0, grp, false, false);
      addMesh(new T.BoxGeometry(w * 0.72, 3.6, d + 2.6), lobbyMat, 0, 2.3, 0, grp, false, false);

      // Main curtain-wall glass shaft
      const shaftH = h * 0.76;
      const shaft = new T.Mesh(new T.BoxGeometry(w, shaftH, d), [gMat, gMat, roofMatShared, roofMatShared, gMat, gMat]);
      shaft.position.y = podH + shaftH * 0.5; shaft.castShadow = true; shaft.receiveShadow = true;
      grp.add(shaft);

      // Setback upper tier crown
      const topH = h * 0.24;
      const topW = w * 0.76, topD = d * 0.76;
      const topMesh = new T.Mesh(new T.BoxGeometry(topW, topH, topD), [gMat, gMat, roofMatShared, roofMatShared, gMat, gMat]);
      topMesh.position.y = podH + shaftH + topH * 0.5; topMesh.castShadow = false; topMesh.receiveShadow = true;
      grp.add(topMesh);

      // Glowing architectural neon crown rim + vertical facade pinstripes + fake-bloom halo!
      const nMat = regNeonMat(accent);
      const hMat = regHaloMat(accent, 0.40);
      const crownY = podH + shaftH + topH;
      addMesh(new T.BoxGeometry(topW + 0.5, 0.55, topD + 0.5), nMat, 0, crownY - 0.1, 0, grp, false, false);
      addMesh(new T.BoxGeometry(w + 0.4, 0.42, d + 0.4), nMat, 0, podH + shaftH, 0, grp, false, false);
      // Mid-tier LOD group: skyscraper vertical mullions, neon strips, setback louvers, cooling towers & halos!
      const towerMid = new T.Group();
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          addBoxS(nMat, 0.24, shaftH - 1.2, 0.24, sx * (w * 0.5 + 0.14), podH + shaftH * 0.5, sz * (d * 0.5 + 0.14), towerMid, false, false);
        }
        // Vertical structural steel fin ribs along main shaft (sharp silhouette!)
        addBoxS(steelMat, 0.36, shaftH, 0.52, sx * (w * 0.26), podH + shaftH * 0.5, d * 0.5 + 0.16, towerMid, false, false);
        addBoxS(steelMat, 0.36, shaftH, 0.52, sx * (w * 0.26), podH + shaftH * 0.5, -d * 0.5 - 0.16, towerMid, false, false);
      }
      // Mechanical louver bands breaking flat curtain wall every third height
      addBoxS(darkTrim, w + 0.65, 1.35, d + 0.65, 0, podH + shaftH * 0.52, 0, towerMid, false, false);
      addBoxS(steelMat, w + 0.72, 0.22, d + 0.72, 0, podH + shaftH * 0.52 + 0.70, 0, towerMid, false, false);
      // Additive soft neon crown glow planes (visible dusk/night, culled past lodMid!)
      const hS = addArch(_uPlane, hMat, topW * 1.45, 4.8, 1, 0, crownY - 0.1, topD * 0.5 + 0.65, towerMid, false, false);
      const hN = addArch(_uPlane, hMat, topW * 1.45, 4.8, 1, 0, crownY - 0.1, -topD * 0.5 - 0.65, towerMid, false, false);
      const hE = addArch(_uPlane, hMat, topD * 1.45, 4.8, 1, topW * 0.5 + 0.65, crownY - 0.1, 0, towerMid, false, false); hE.rotation.y = Math.PI / 2;
      const hW = addArch(_uPlane, hMat, topD * 1.45, 4.8, 1, -topW * 0.5 - 0.65, crownY - 0.1, 0, towerMid, false, false); hW.rotation.y = Math.PI / 2;
      hS.renderOrder = hN.renderOrder = hE.renderOrder = hW.renderOrder = 3;
      grp.add(towerMid);
      lodMidDetails.push({ obj: towerMid, x, z });

      // Close-up LOD group: rooftop cooling towers, davit crane, comms dish, helipad beacons!
      const towerNear = new T.Group();
      addBoxS(acMat, 2.6, 1.6, 2.0, -topW * 0.26, crownY + 0.8, -topD * 0.24, towerNear, false, false);
      addArch(_uCyl8, winFrameMat, 1.2, 0.22, 1.2, -topW * 0.26, crownY + 1.68, -topD * 0.24, towerNear, false, false);
      // Window-washer davit crane arm
      addBoxS(steelMat, 0.32, 2.4, 0.32, topW * 0.34, crownY + 1.2, topD * 0.30, towerNear, false, false);
      addBoxS(steelMat, 2.6, 0.22, 0.22, topW * 0.34 + 1.2, crownY + 2.35, topD * 0.30, towerNear, false, false);
      if (helipad) {
        const hpR = Math.min(topW, topD) * 0.43;
        const hpGreen = regNeonMat(0x22c55e);
        for (let hi = 0; hi < 8; hi++) {
          const ha = (hi / 8) * Math.PI * 2;
          addArch(_uFoliage, hpGreen, 0.85, 0.5, 0.85, Math.cos(ha) * hpR, crownY + 0.52, Math.sin(ha) * hpR, towerNear, false, false);
        }
      }
      grp.add(towerNear);
      propDetails.push({ obj: towerNear, x, z });

      // Optional Helipad or Rooftop Spire with blinking red aviation beacon
      if (helipad) {
        addMesh(new T.CylinderGeometry(Math.min(topW, topD) * 0.42, Math.min(topW, topD) * 0.44, 0.5, 20), new T.MeshStandardMaterial({ map: Tex.helipad(), roughness: 0.78 }), 0, crownY + 0.25, 0, grp, false, false);
      } else {
        addMesh(new T.BoxGeometry(topW * 0.45, 2.8, topD * 0.42), acMat, 0, crownY + 1.4, 0, grp, false, false);
      }
      if (spire) {
        addMesh(new T.CylinderGeometry(0.18, 0.55, 16, 6), steelMat, 0, crownY + 8, 0, grp, false, false);
        const bc = addMesh(new T.SphereGeometry(0.7, 8, 8), new T.MeshBasicMaterial({ color: 0xff2b2b }), 0, crownY + 16.5, 0, grp, false, false);
        beaconLights.push(bc);
      }
      if (sign) {
        const sTex = Tex.shopSign(sign, signBg, '#f8fafc', signSub);
        const sMat = new T.MeshStandardMaterial({ map: sTex, emissiveMap: sTex, emissive: new T.Color(0xffffff), emissiveIntensity: 0.35, roughness: 0.35 });
        nightSigns.push(sMat);
        addMesh(new T.BoxGeometry(Math.min(w * 0.92, 16), 2.4, 0.35), sMat, 0, podH + 1.8, d * 0.5 + 0.45, grp, false, false);
        addMesh(new T.BoxGeometry(Math.min(w * 0.92, 16), 2.4, 0.35), sMat, 0, podH + 1.8, -d * 0.5 - 0.45, grp, false, false);
      }
      (alwaysShow ? scene : getChunk(x, z)).add(grp);
      addBoxCollider(x, z, w + 2.2, d + 2.2, crownY + 1, sign || 'skyscraper');
      return grp;
    }

    // GTA V-Style Commercial Shopfront / Dukaan (glowing interior display window, awning, neon blade sign, shutter bay!)
    const shutterMat = new T.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.62, metalness: 0.52 });
    function addShopfront(x, z, w, h, d, opts = {}) {
      const {
        color = 0xd4cbc0, ry = 0, name = '24x7 MART', sub = 'OPEN NOW',
        theme = 'mart', awningCol = 0x1e6091, neonCol = '#38bdf8', signBg = '#112236'
      } = opts;
      const grp = new T.Group(); grp.position.set(x, 0.12, z); grp.rotation.y = ry;
      const wallM = getBuildingMat(color, Math.max(2, Math.round(w / 4)), Math.max(1, Math.round(h / 4)), 'stucco');
      // Main building shell + parapet roof
      addMesh(new T.BoxGeometry(w, h, d), [wallM, wallM, roofMatShared, roofMatShared, wallM, wallM], 0, h * 0.5, 0, grp, true, true);
      addMesh(new T.BoxGeometry(w + 0.4, 0.55, d + 0.4), darkTrim, 0, h + 0.2, 0, grp, false, true);
      // Recessed lit interior display storefront on +Z front!
      const intTex = Tex.shopInteriorTex(theme);
      const intMat = new T.MeshStandardMaterial({
        map: intTex, emissiveMap: intTex, emissive: new T.Color(0xfff0cc),
        emissiveIntensity: 0.32, roughness: 0.12, metalness: 0.55
      });
      nightSigns.push(intMat);
      addMesh(new T.BoxGeometry(w * 0.62, 3.0, 0.18), intMat, -w * 0.14, 1.75, d * 0.5 + 0.08, grp, false, false);
      // Rolled metal side shutter / service door
      addMesh(new T.BoxGeometry(w * 0.24, 3.0, 0.16), shutterMat, w * 0.32, 1.7, d * 0.5 + 0.06, grp, false, false);
      // Striped 3D sloped fabric awning over storefront
      const awM = new T.MeshStandardMaterial({ map: Tex.awning(awningCol, 0xf4f0e8), roughness: 0.8 });
      const aw = addMesh(new T.BoxGeometry(w * 0.94, 0.14, 2.3), awM, 0, 3.45, d * 0.5 + 1.05, grp, false, true);
      aw.rotation.x = 0.24;
      // Glowing Main Fascia Signboard above awning
      const sTex = Tex.shopSign(name, signBg, '#ffffff', sub);
      const sMat = new T.MeshStandardMaterial({ map: sTex, emissiveMap: sTex, emissive: new T.Color(0xffffff), emissiveIntensity: 0.34, roughness: 0.32 });
      nightSigns.push(sMat);
      addMesh(new T.BoxGeometry(w * 0.92, 1.35, 0.26), sMat, 0, 4.35, d * 0.5 + 0.22, grp, false, false);
      // Projecting side Neon Blade Sign + fascia neon under-glow tube + soft halo card!
      const nTex = Tex.neonSignTex(name.split(' ')[0], neonCol, '#0a0f1a');
      const nMat = new T.MeshStandardMaterial({ map: nTex, emissiveMap: nTex, emissive: new T.Color(neonCol), emissiveIntensity: 0.85, roughness: 0.25 });
      nightSigns.push(nMat);
      addMesh(new T.BoxGeometry(0.18, 0.95, 2.2), nMat, -w * 0.5 - 0.1, 4.6, d * 0.5 + 0.9, grp, false, false);
      const sNeonMat = regNeonMat(neonCol);
      const sHaloMat = regHaloMat(neonCol, 0.32);
      addBoxS(sNeonMat, w * 0.90, 0.12, 0.12, 0, 3.64, d * 0.5 + 0.30, grp, false, false);
      // Shopfront close-up greebling & neon halo (culled past lodNear/lodMid!)
      const shopNear = new T.Group();
      addBoxS(archShutterMat, w * 0.27, 0.36, 0.34, w * 0.32, 3.26, d * 0.5 + 0.16, shopNear, false, false); // roller shutter hood
      addBoxS(acMat, 0.90, 0.58, 0.42, w * 0.34, 4.10, -d * 0.5 - 0.24, shopNear, false, false); // rear split AC
      addArch(_uCyl8, pipeMat, 0.10, h - 0.5, 0.10, w * 0.5 - 0.3, h * 0.5, d * 0.5 + 0.12, shopNear, false, false); // corner conduit pipe
      addBoxS(elecBoxMat, 0.56, 0.72, 0.24, w * 0.44, 1.4, -d * 0.5 - 0.12, shopNear, false, false); // rear meter box
      // Side security camera bracket on storefront corner
      addBoxS(darkTrim, 0.12, 0.12, 0.38, -w * 0.46, 3.28, d * 0.5 + 0.22, shopNear, false, false);
      addBoxS(steelMat, 0.14, 0.14, 0.24, -w * 0.46, 3.24, d * 0.5 + 0.42, shopNear, false, false);
      // Awning steel tension rods
      for (const rx of [-w * 0.40, w * 0.40]) {
        const rod = addBoxS(steelMat, 0.06, 0.06, 1.7, rx, 3.12, d * 0.5 + 0.76, shopNear, false, false);
        rod.rotation.x = -0.35;
      }
      grp.add(shopNear);
      propDetails.push({ obj: shopNear, x, z });
      const shopMid = new T.Group();
      const sHalo = addArch(_uPlane, sHaloMat, 2.8, 1.9, 1, -w * 0.5 - 0.32, 4.6, d * 0.5 + 0.9, shopMid, false, false);
      sHalo.rotation.y = Math.PI / 2; sHalo.renderOrder = 3;
      const fHalo = addArch(_uPlane, sHaloMat, w * 1.12, 2.0, 1, 0, 4.2, d * 0.5 + 0.52, shopMid, false, false);
      fHalo.renderOrder = 3;
      grp.add(shopMid);
      lodMidDetails.push({ obj: shopMid, x, z });
      // Rooftop AC unit + water tank
      addMesh(new T.BoxGeometry(1.5, 0.85, 0.9), acMat, w * 0.22, h + 0.85, -d * 0.18, grp, false, false);
      addMesh(new T.CylinderGeometry(0.62, 0.62, 1.25, 10), tankMat, -w * 0.26, h + 0.95, -d * 0.2, grp, false, false);

      getChunk(x, z).add(grp);
      const rot90 = Math.abs(Math.sin(ry)) > 0.7;
      addBoxCollider(x, z, rot90 ? d : w, rot90 ? w : d, h + 0.5, name);
      return grp;
    }

    // GTA V-Style Realistic House / Ghar (modern duplex villa OR classic pitched-roof house with compound wall, carport, balcony & lawn!)
    const solarMat = new T.MeshStandardMaterial({ color: 0x152c4a, roughness: 0.16, metalness: 0.86, envMapIntensity: 1.6 });
    const railGlassMat = new T.MeshStandardMaterial({ color: 0x8cc2e0, roughness: 0.10, metalness: 0.65, transparent: true, opacity: 0.45 });
    function addHouse(x, z, ry = 0, opts = {}) {
      const { style = 'modern', wall = 0xe6dfd3, accent = 0x3b424c, pool = false, roofMat = clayRoofMat } = opts;
      const grp = new T.Group(); grp.position.set(x, 0.10, z); grp.rotation.y = ry;
      const wMat = getBuildingMat(wall, 3, style === 'modern' ? 2 : 1, style === 'modern' ? 'stucco' : 'brick');
      const aMat = new T.MeshStandardMaterial({ color: accent, roughness: 0.62, metalness: 0.18 });

      // Front lawn plot & compound boundary walls with open driveway gate!
      addMesh(new T.BoxGeometry(15.2, 0.08, 16.0), parkGrassMat, 0, 0.04, 0, grp, false, true);
      addMesh(new T.BoxGeometry(5.6, 0.12, 7.2), curbMat, -3.6, 0.06, 4.4, grp, false, true); // driveway apron
      const wallM = new T.MeshStandardMaterial({ color: 0xc2b9aa, roughness: 0.86 });
      addMesh(new T.BoxGeometry(15.2, 1.35, 0.35), wallM, 0, 0.68, -7.8, grp, false, true);
      addMesh(new T.BoxGeometry(0.35, 1.35, 15.8), wallM, -7.45, 0.68, 0, grp, false, true);
      addMesh(new T.BoxGeometry(0.35, 1.35, 15.8), wallM, 7.45, 0.68, 0, grp, false, true);
      addMesh(new T.BoxGeometry(7.2, 1.35, 0.35), wallM, 3.8, 0.68, 7.8, grp, false, true); // right front wall (gate open left!)

      if (style === 'modern') {
        // 2-story sleek GTA V Vinewood/Modern Duplex!
        addMesh(new T.BoxGeometry(11.6, 3.6, 8.2), [wMat, wMat, roofMatShared, roofMatShared, wMat, wMat], 0.4, 1.85, -1.6, grp, true, true);
        addMesh(new T.BoxGeometry(10.6, 3.4, 7.0), [wMat, wMat, roofMatShared, roofMatShared, wMat, wMat], 1.2, 5.25, -2.1, grp, false, true);
        // Cantilevered dark accent fascia roof + upper balcony with glass railing!
        addMesh(new T.BoxGeometry(12.2, 0.42, 9.2), aMat, 0.6, 7.05, -1.5, grp, false, true);
        addMesh(new T.BoxGeometry(6.8, 0.22, 2.5), aMat, -1.0, 3.65, 2.9, grp, false, true);
        addMesh(new T.BoxGeometry(6.8, 0.95, 0.12), railGlassMat, -1.0, 4.22, 4.05, grp, false, false);
        // Ground carport pillars + rolled garage shutter
        addMesh(new T.BoxGeometry(4.4, 2.8, 0.2), shutterMat, -2.8, 1.5, 2.52, grp, false, false);
        addMesh(new T.BoxGeometry(0.26, 3.5, 0.26), aMat, -5.0, 1.8, 3.6, grp, false, true);
        // Rooftop solar panel array + water tank
        addMesh(new T.BoxGeometry(3.4, 0.12, 2.0), solarMat, 2.4, 7.38, -2.0, grp, false, false).rotation.x = 0.24;
        addMesh(new T.CylinderGeometry(0.56, 0.56, 1.05, 10), tankMat, -2.0, 7.68, -2.8, grp, false, false);
        if (pool) {
          addMesh(new T.BoxGeometry(5.6, 0.26, 3.4), new T.MeshStandardMaterial({ color: 0x26b8dc, emissive: 0x0d5c78, emissiveIntensity: 0.42, roughness: 0.08, metalness: 0.68 }), 2.8, 0.16, 4.6, grp, false, false);
        }
      } else {
        // Classic Indian/Mediterranean Pitched Terracotta Roof House!
        addMesh(new T.BoxGeometry(10.8, 4.0, 8.2), [wMat, wMat, roofMatShared, roofMatShared, wMat, wMat], 0, 2.05, -1.4, grp, true, true);
        addMesh(new T.ConeGeometry(7.9, 2.7, 4), roofMat, 0, 5.4, -1.4, grp, false, true).rotation.y = Math.PI / 4;
        // Covered front veranda porch + pillars
        addMesh(new T.BoxGeometry(6.8, 0.22, 2.6), aMat, 0.6, 3.05, 3.8, grp, false, true);
        addMesh(new T.CylinderGeometry(0.16, 0.18, 3.0, 8), plinthMat, -2.4, 1.5, 4.8, grp, false, true);
        addMesh(new T.CylinderGeometry(0.16, 0.18, 3.0, 8), plinthMat, 3.6, 1.5, 4.8, grp, false, true);
      }

      getChunk(x, z).add(grp);
      const rot90 = Math.abs(Math.sin(ry)) > 0.7;
      addBoxCollider(x, z, rot90 ? 8.8 : 11.4, rot90 ? 11.4 : 8.8, style === 'modern' ? 7.2 : 6.6, 'house');
      return grp;
    }

    // Giant Illuminated Digital LED Highway & Downtown Billboard!
    function addBillboard(x, z, ry, title, sub, theme = 'gold', h = 11.5) {
      const grp = new T.Group(); grp.position.set(x, 0, z); grp.rotation.y = ry;
      addMesh(new T.CylinderGeometry(0.45, 0.62, h, 8), steelMat, 0, h * 0.5, 0, grp, false, false);
      const bTex = Tex.billboardTex(title, sub, theme);
      const bMat = new T.MeshStandardMaterial({ map: bTex, emissiveMap: bTex, emissive: new T.Color(0xffffff), emissiveIntensity: 0.42, roughness: 0.3 });
      nightSigns.push(bMat);
      addMesh(new T.BoxGeometry(15.2, 7.6, 0.65), darkTrim, 0, h + 3.0, 0, grp, false, false);
      addMesh(new T.BoxGeometry(14.6, 7.0, 0.72), bMat, 0, h + 3.0, 0, grp, false, false);
      getChunk(x, z).add(grp);
      circleColliders.push({ x, z, r: 0.8, topY: h });
    }

    // Sleek Bobbing Luxury Yachts (Marina Yacht Club & Palm Resort Island!)
    function addYacht(x, z, ry = 0) {
      const yg = new T.Group(); yg.position.set(x, 0.05, z); yg.rotation.y = ry;
      const whiteHull = new T.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.22, metalness: 0.18 });
      const teakDeck  = new T.MeshStandardMaterial({ color: 0x8d633d, roughness: 0.78 });
      const yachtGlass = new T.MeshStandardMaterial({ color: 0x102234, roughness: 0.08, metalness: 0.9, envMapIntensity: 1.6 });
      addMesh(new T.BoxGeometry(4.4, 1.5, 13.5), whiteHull, 0, 0.55, 0, yg, false, true);
      const bow = addMesh(new T.ConeGeometry(3.1, 5.2, 4), whiteHull, 0, 0.55, 9.2, yg, false, false);
      bow.rotation.set(Math.PI * 0.5, Math.PI * 0.25, 0); bow.scale.set(1.0, 1.0, 0.48);
      addMesh(new T.BoxGeometry(3.9, 0.18, 12.2), teakDeck, 0, 1.32, 0.2, yg, false, false);
      addMesh(new T.BoxGeometry(3.2, 1.55, 6.2), whiteHull, 0, 2.15, -0.4, yg, false, false);
      addMesh(new T.BoxGeometry(3.3, 0.65, 4.8), yachtGlass, 0, 2.35, 0.2, yg, false, false);
      addMesh(new T.BoxGeometry(2.4, 0.9, 3.2), whiteHull, 0, 3.35, -0.9, yg, false, false);
      scene.add(yg);
      yachts.push({ mesh: yg, baseY: 0.05, phase: x * 0.07 + z * 0.03 });
    }

    // --- POPULATE NEW DISTRICTS ---
    // A) GTA V Downtown Glass Financial District (flanking North/East boulevards!)
    addTower(146, -152, 22, 56, 18, { tint: 0x3b607f, accent: 0x38bdf8, sign: 'MAZE BKC', signSub: 'FINANCIAL TOWER', helipad: true, spire: true, alwaysShow: true });
    addTower(-142, -152, 22, 48, 18, { tint: 0x455a6e, accent: 0xfacc15, sign: 'UNITY CORP', signSub: 'WORLD PLAZA', spire: true, alwaysShow: true });
    addTower(326, -152, 24, 62, 20, { tint: 0x2f5475, accent: 0x22d3ee, sign: 'APEX TOWER', signSub: 'SKYSCRAPER HQ', helipad: true, spire: true, alwaysShow: true });
    addTower(548, -152, 22, 50, 20, { tint: 0x4e667a, accent: 0x4ade80, sign: 'NEXUS GLOBAL', signSub: 'TECH CENTRE', spire: true });
    addTower(548, -32, 22, 44, 18, { tint: 0x3a5266, accent: 0xf472b6, sign: 'PRIME HOTEL', signSub: 'LUXURY SUITES', helipad: true });
    addTower(332, -24, 22, 38, 18, { tint: 0x526575, accent: 0xf59e0b, sign: 'STAR PLAZA', signSub: 'OFFICE HUB' });
    addTower(-388, -148, 22, 36, 18, { tint: 0x465a6b, accent: 0x38bdf8, sign: 'HARBOR TOWER', signSub: 'TRADE CENTER' });
    addTower(-580, -34, 20, 32, 18, { tint: 0x3d5466, accent: 0xfacc15, sign: 'WESTLINE HQ', signSub: 'LOGISTICS' });

    // B) GTA V Commercial Shopfront Strips (Dukaan: 24x7 Marts, Cafes, Ammu-Nation, Auto Customs, Boutique, Gym!)
    const shops = [
      // Surat & Cyber Hub Shop Strip
      [148, 18, 14, 7.2, 10, Math.PI, '24x7 MART', 'GROCERY & SNACKS', 'mart', 0x16a34a, '#4ade80', '#0b2919'],
      [148, -38, 14, 6.8, 10, 0, 'AMMU-NATION', 'GUNS & AMMO', 'gun', 0x991b1b, '#f87171', '#290d0d'],
      [338, 72, 16, 7.6, 11, -Math.PI / 2, 'AUTO CUSTOMS', 'MODS & NITRO', 'auto', 0xd97706, '#facc15', '#2a1c06'],
      [454, 48, 14, 7.2, 10, -Math.PI / 2, 'CAFE MOCHA', 'COFFEE & BAKERY', 'cafe', 0x78350f, '#fbbf24', '#261408'],
      [454, 72, 14, 6.8, 10, -Math.PI / 2, 'MOBILE ZONE', '5G & PHONES', 'tech', 0x0369a1, '#38bdf8', '#081e30'],
      [564, 148, 16, 7.0, 10, 0, 'DESI BURGER', 'FAST FOOD 24x7', 'cafe', 0xb91c1c, '#fde047', '#2b0b0b'],
      // Kaveri Suburb Main Street Shops
      [564, -274, 15, 7.2, 10, Math.PI, 'KAVERI MART', 'SUPERMARKET', 'mart', 0x0d9488, '#5eead4', '#082422'],
      [592, -274, 15, 7.0, 10, Math.PI, 'GYM PRO', 'FITNESS CLUB', 'auto', 0x1d4ed8, '#60a5fa', '#0b1838'],
      [660, -274, 15, 6.8, 10, Math.PI, 'CHAI ADDA', 'TEA & SNACKS', 'cafe', 0x9a3412, '#fdba74', '#2b1208'],
      [690, -274, 15, 7.4, 10, Math.PI, 'BOUTIQUE', 'FASHION & GEAR', 'luxury', 0x7e22ce, '#e879f9', '#220b38'],
      // West Freeway & Marine Strip Shops
      [-374, 210, 16, 7.0, 10, Math.PI, 'TRUCK STOP', 'FUEL & DHABA', 'auto', 0xb45309, '#fbbf24', '#2a1604'],
      [-142, 186, 15, 7.2, 10, Math.PI / 2, 'AUTO PARTS', 'TYRES & REPAIRS', 'auto', 0x475569, '#facc15', '#171c24'],
      [152, 210, 15, 6.8, 10, Math.PI, 'BEACH CAFE', 'JUICE & SHAKES', 'cafe', 0x0284c7, '#38bdf8', '#081d2b'],
      [64, 210, 14, 7.0, 10, Math.PI, 'MEDICAL 24x7', 'PHARMACY', 'mart', 0x15803d, '#86efac', '#0a2414']
    ];
    for (const [sx, sz, sw, sh, sd, ry, nm, sub, th, aw, nc, bg] of shops) {
      addShopfront(sx, sz, sw, sh, sd, { ry, name: nm, sub, theme: th, awningCol: aw, neonCol: nc, signBg: bg });
    }

    // C) Kaveri Suburbs — Dense Realistic Gated GTA V Houses (Ghar)! (East: x=540..710, z=-340..-590)
    const housePal = [0xe8e1d5, 0xd9cbb8, 0xcad6d2, 0xe5d4c2, 0xd6d9e0, 0xdfc8a6];
    const houseAcc = [0x334155, 0x4c3a2d, 0x1e3a5f, 0x2f4f38, 0x5c2b29];
    let hi = 0;
    for (const hx of [564, 592, 660, 690]) {
      for (const hz of [-342, -384, -490, -540, -592]) {
        addHouse(hx, hz, hz === -342 || hz === -490 ? 0 : Math.PI, {
          style: hi % 2 === 0 ? 'modern' : 'classic',
          wall: housePal[hi % housePal.length],
          accent: houseAcc[hi % houseAcc.length],
          pool: hi % 3 === 0
        });
        hi++;
      }
    }
    // Kaveri Suburb Customs Garage Pad (640, -300)
    addMesh(new T.CylinderGeometry(4.2, 4.2, 0.08, 24), padMat, 640, 0.16, -300, scene, false, false);
    addShopfront(640, -322, 16, 7.6, 11, { ry: 0, name: 'KAVERI CUSTOMS', sub: 'PAY & SPRAY ₹200', theme: 'auto', awningCol: 0x16a34a, neonCol: '#4ade80', signBg: '#12291c' });

    // D) Malabar / Vinewood Luxury Hills (NW: x=-680..-320, z=-600..-480) + North Estates!
    addMesh(new T.BoxGeometry(350, 0.22, 148), parkGrassMat, -500, 0.01, -552, getChunk(-500, -552), false, true);
    addHouse(-600, -552, 0, { style: 'modern', wall: 0xf4f0e8, accent: 0x1e293b, pool: true });
    addHouse(-546, -552, 0, { style: 'modern', wall: 0xeae4da, accent: 0x334155, pool: true });
    addHouse(-442, -552, 0, { style: 'modern', wall: 0xf0ece2, accent: 0x1c3a5e, pool: true });
    addHouse(-388, -552, 0, { style: 'modern', wall: 0xe6dfd2, accent: 0x4c3a2c, pool: true });
    addHouse(388, -552, 0,  { style: 'modern', wall: 0xf4f0e8, accent: 0x263c52, pool: true });
    addHouse(442, -552, 0,  { style: 'modern', wall: 0xeadfcc, accent: 0x3b483d, pool: true });
    // Malabar Hills Garage Pad (-640, -300)
    addMesh(new T.CylinderGeometry(4.2, 4.2, 0.08, 24), padMat, -640, 0.16, -300, scene, false, false);
    addShopfront(-640, -322, 16, 7.6, 11, { ry: 0, name: 'MALABAR GARAGE', sub: 'PAY & SPRAY ₹200', theme: 'auto', awningCol: 0x2563eb, neonCol: '#60a5fa', signBg: '#0c1c38' });

    // West Boulevard Suburb Houses (-680..-550)
    for (const hz of [-210, -162, -62, 62]) {
      addHouse(-674, hz, Math.PI * 0.5, { style: (hz + 300) % 2 === 0 ? 'classic' : 'modern', wall: housePal[Math.abs(hz) % housePal.length], accent: houseAcc[Math.abs(hz) % houseAcc.length], pool: hz > 0 });
    }

    // E) Giant Illuminated LED Billboards along Downtown & Grand Freeway!
    addBillboard(128, -226, 0, 'DHOOL NAGAR', 'GRAND CITY · EST. 2026', 'gold', 12);
    addBillboard(-128, -226, 0, 'AUTO CUSTOMS', 'MAX SPEED · NITRO · RIMS', 'cyan', 12);
    addBillboard(298, 214, Math.PI, 'PALM ISLAND', 'SEA LINK BRIDGE AHEAD', 'green', 11);
    addBillboard(-302, -418, 0, 'MALABAR HILLS', 'LUXURY VILLAS & ESTATES', 'purple', 12);
    addBillboard(520, -418, 0, 'KAVERI SUBURBS', 'HOMES · SHOPS · GARAGE', 'red', 12);
    addBillboard(0, -654, 0, 'FREEWAY LOOP', 'HIGH SPEED EXPRESSWAY', 'gold', 12);

    // F) Marina Yacht Club (4 animated bobbing luxury yachts off Marine Beach & Palm Island!)
    addYacht(-34, WATER_Z + 28, Math.PI * 0.12);
    addYacht(-72, WATER_Z + 38, -Math.PI * 0.08);
    addYacht(ISLAND_X - 78, ISLAND_Z - 14, Math.PI * 0.55);
    addYacht(ISLAND_X + 76, ISLAND_Z + 12, -Math.PI * 0.42);

    // G) High-Performance InstancedMesh Highway Median Barriers & Outer Freeway Light Poles (1 draw call each!)
    const barGeo = new T.BoxGeometry(8.5, 0.95, 0.72);
    const barMat = new T.MeshStandardMaterial({ color: 0xa4a8ae, roughness: 0.84 });
    const barCoords = [];
    for (let bx = FREEWAY_WEST_X + 40; bx <= FREEWAY_EAST_X - 40; bx += 28) {
      if (Math.abs(bx) < 28 || Math.abs(bx - 178) < 24 || Math.abs(bx + 172) < 24 || Math.abs(bx - 290) < 24 || Math.abs(bx + 290) < 24 || Math.abs(bx - 510) < 24 || Math.abs(bx + 510) < 24) continue;
      barCoords.push([bx, FREEWAY_NORTH_Z, 0]);
      barCoords.push([bx, OUTER_NORTH_Z, 0]);
    }
    const barrierIM = new T.InstancedMesh(barGeo, barMat, barCoords.length);
    barCoords.forEach(([bx, bz, ry], i) => {
      dummy.position.set(bx, 0.48, bz); dummy.rotation.set(0, ry, 0); dummy.scale.set(1, 1, 1);
      dummy.updateMatrix(); barrierIM.setMatrixAt(i, dummy.matrix);
    });
    barrierIM.instanceMatrix.needsUpdate = true;
    scene.add(barrierIM);

    // Instanced outer freeway tall lamp poles (1 draw call for 70+ poles!)
    const fpGeo = new T.CylinderGeometry(0.11, 0.16, 7.6, 5);
    const fpCoords = [];
    for (let lx = FREEWAY_WEST_X + 30; lx <= FREEWAY_EAST_X - 30; lx += 68) {
      fpCoords.push([lx, FREEWAY_NORTH_Z + 11]);
      fpCoords.push([lx, OUTER_NORTH_Z + 10]);
      fpCoords.push([lx, HWY_SOUTH_Z - 10]);
    }
    for (let lz = FREEWAY_NORTH_Z + 40; lz <= HWY_SOUTH_Z - 40; lz += 68) {
      fpCoords.push([FREEWAY_WEST_X + 11, lz]);
      fpCoords.push([FREEWAY_EAST_X - 11, lz]);
    }
    const fPoleIM = new T.InstancedMesh(fpGeo, poleMat, fpCoords.length);
    const fbGeo = new T.BoxGeometry(1.1, 0.22, 0.45);
    const fBulbIM = new T.InstancedMesh(fbGeo, new T.MeshBasicMaterial({ color: 0xffefc2 }), fpCoords.length);
    fpCoords.forEach(([lx, lz], i) => {
      dummy.position.set(lx, 3.8, lz); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1);
      dummy.updateMatrix(); fPoleIM.setMatrixAt(i, dummy.matrix);
      dummy.position.set(lx, 7.6, lz); dummy.updateMatrix(); fBulbIM.setMatrixAt(i, dummy.matrix);
    });
    fPoleIM.instanceMatrix.needsUpdate = true;
    fBulbIM.instanceMatrix.needsUpdate = true;
    scene.add(fPoleIM, fBulbIM);

    // Extra lush palm & broadleaf trees along new Kaveri Suburbs & Malabar Hills!
    for (const [tx, tz] of [
      [540,-300],[615,-300],[705,-300],[564,-430],[660,-430],[564,-635],[660,-635],
      [-540,-300],[-615,-300],[-705,-300],[-480,-510],[-580,-510],[-410,-510],
      [350,-510],[470,-510],[146,-262],[-142,-262]
    ]) addPalmTree(tx, tz, tx * 0.13);

    // =========================================================================
    // GROVE STREET CUL-DE-SAC (GTA San Andreas Iconic Start Point!)
    // =========================================================================
    {
      const gGrp = new T.Group();
      const gsConcrete = new T.MeshStandardMaterial({ color: 0xbcb8ae, roughness: 0.90 });
      const gsGreenTrim = new T.MeshStandardMaterial({ color: 0x1e5c34, roughness: 0.65 });
      const gsGarageDoor = new T.MeshStandardMaterial({ color: 0xd8d6cf, roughness: 0.58, metalness: 0.12 });
      const gsFenceWood = new T.MeshStandardMaterial({ color: 0x6b4e31, roughness: 0.88 });
      const gsHoopRed = new T.MeshStandardMaterial({ color: 0xc23026, roughness: 0.52, metalness: 0.25 });
      const gsBoardWhite = new T.MeshStandardMaterial({ color: 0xe6e6e0, roughness: 0.45 });
      const gsCourtMat = new T.MeshStandardMaterial({ color: 0x5c6870, roughness: 0.86 });
      const gsSignTex = Tex.neonSignTex('GROVE ST', '#f8fafc', '#14532d');
      const gsSignMat = new T.MeshStandardMaterial({ map: gsSignTex, roughness: 0.55, metalness: 0.08 });
      const gsCjTex = Tex.neonSignTex('CJ HOUSE', '#fde047', '#14532d');
      const gsCjMat = new T.MeshStandardMaterial({ map: gsCjTex, roughness: 0.52, metalness: 0.08 });

      // Wide concrete sidewalk halo wrapping the cul-de-sac + CJ driveway apron
      addMesh(new T.RingGeometry(13.3, 15.8, 30), gsConcrete, GROVE_CX, 0.055, GROVE_CZ, gGrp, false, true).rotation.x = -Math.PI / 2;
      addMesh(new T.BoxGeometry(8.5, 0.10, 5.4), gsConcrete, 159.8, 0.05, 76.2, gGrp, false, true);

      // CJ's Attached Side Garage Bay (south of CJ House at 165.5, 68)
      addBoxS(getBuildingMat(0xc8c3a8, 2, 1, 'stucco'), 6.6, 3.6, 5.2, 165.4, 1.9, 76.2, gGrp, false, true);
      addBoxS(groveRoofMat, 7.2, 0.42, 5.8, 165.4, 3.85, 76.2, gGrp, false, true);
      addBoxS(gsGreenTrim, 7.3, 0.16, 5.9, 165.4, 3.62, 76.2, gGrp, false, false);
      // Roll-up paneled white garage door facing west onto driveway
      addBoxS(gsGarageDoor, 0.18, 2.55, 3.8, 162.08, 1.35, 76.2, gGrp, false, false);
      for (const gy of [0.65, 1.25, 1.85, 2.40]) {
        addBoxS(darkTrim, 0.22, 0.04, 3.72, 162.06, gy, 76.2, gGrp, false, false);
      }
      addBoxCollider(165.4, 76.2, 6.6, 5.2, 4.1, 'CJ Garage');

      // Subtle "CJ HOUSE" green plaque near front walkway
      const cjSign = addMesh(new T.BoxGeometry(2.6, 0.72, 0.10), gsCjMat, 159.4, 2.35, 64.4, gGrp, false, false);
      cjSign.rotation.y = -Math.PI / 2;
      addBoxS(steelMat, 0.10, 2.35, 0.10, 159.4, 1.18, 64.4, gGrp, false, false);

      // Iconic Street Half-Court Basketball Pad & Hoop between north houses (144.5, 51.8)
      addMesh(new T.BoxGeometry(8.8, 0.08, 9.6), gsCourtMat, 144.5, 0.06, 51.2, gGrp, false, true);
      const lineM = new T.MeshBasicMaterial({ color: 0xe6e6e0 });
      addMesh(new T.PlaneGeometry(8.2, 0.12), lineM, 144.5, 0.11, 55.6, gGrp, false, false).rotation.x = -Math.PI / 2;
      addMesh(new T.PlaneGeometry(0.12, 9.0), lineM, 140.4, 0.11, 51.2, gGrp, false, false).rotation.x = -Math.PI / 2;
      addMesh(new T.PlaneGeometry(0.12, 9.0), lineM, 148.6, 0.11, 51.2, gGrp, false, false).rotation.x = -Math.PI / 2;
      addMesh(new T.RingGeometry(1.15, 1.28, 18), lineM, 144.5, 0.11, 50.8, gGrp, false, false).rotation.x = -Math.PI / 2;
      // Basketball Hoop Pole, Backboard & Orange Rim facing south (+Z) into cul-de-sac
      addBoxS(steelMat, 0.18, 3.65, 0.18, 144.5, 1.85, 46.8, gGrp, false, true);
      addBoxS(steelMat, 0.14, 0.14, 0.95, 144.5, 3.35, 47.25, gGrp, false, false);
      addBoxS(gsBoardWhite, 1.65, 1.08, 0.08, 144.5, 3.45, 47.72, gGrp, false, false);
      addBoxS(gsHoopRed, 0.62, 0.42, 0.09, 144.5, 3.25, 47.73, gGrp, false, false);
      const rim = addMesh(new T.TorusGeometry(0.28, 0.032, 6, 14), gsHoopRed, 144.5, 3.04, 48.06, gGrp, false, false);
      rim.rotation.x = Math.PI / 2;
      addBoxCollider(144.5, 46.8, 0.5, 0.5, 3.7, 'hoop');

      // Classic wooden backyard fences flanking the cul-de-sac yards
      for (const [fx, fz, fw, fd] of [
        [144.5, 45.6, 10.6, 0.18],
        [128.4, 54.5, 0.18, 12.0],
        [128.4, 81.5, 0.18, 12.0],
        [169.8, 68.0, 0.18, 22.0],
        [144.5, 92.2, 10.6, 0.18]
      ]) {
        addBoxS(gsFenceWood, fw, 1.55, fd, fx, 0.85, fz, gGrp, false, true);
      }

      // Cul-de-sac Center Island Props: GROVE ST Sign + Wooden Bench + Lush Shrubs
      addBoxS(steelMat, 0.12, 3.05, 0.12, GROVE_CX, 1.55, GROVE_CZ + 2.4, gGrp, false, false);
      addMesh(new T.BoxGeometry(2.85, 0.72, 0.12), gsSignMat, GROVE_CX, 2.95, GROVE_CZ + 2.4, gGrp, false, false);
      // Entrance corner GROVE ST street sign facing west toward main road
      addBoxS(steelMat, 0.12, 3.3, 0.12, 131.5, 1.68, 61.5, gGrp, false, false);
      addMesh(new T.BoxGeometry(2.6, 0.65, 0.10), gsSignMat, 131.5, 3.25, 61.5, gGrp, false, false).rotation.y = Math.PI / 2;

      // Wooden park bench on center island facing north
      addBoxS(gsFenceWood, 1.9, 0.12, 0.55, GROVE_CX, 0.56, GROVE_CZ - 1.8, gGrp, false, false);
      addBoxS(gsFenceWood, 1.9, 0.45, 0.08, GROVE_CX, 0.82, GROVE_CZ - 2.04, gGrp, false, false);
      for (const lx of [-0.78, 0.78]) addBoxS(darkTrim, 0.10, 0.50, 0.48, GROVE_CX + lx, 0.30, GROVE_CZ - 1.8, gGrp, false, false);

      // Curb-side sculpted low hedges & mailboxes
      for (const [hx, hz, hs] of [
        [GROVE_CX - 2.1, GROVE_CZ + 0.9, 0.95], [GROVE_CX + 2.1, GROVE_CZ + 0.9, 0.9],
        [GROVE_CX - 2.2, GROVE_CZ - 0.8, 0.85], [GROVE_CX + 2.2, GROVE_CZ - 0.8, 0.85],
        [159.4, 62.6, 0.85], [159.4, 72.8, 0.85], [139.2, 54.4, 0.8], [149.8, 54.4, 0.8]
      ]) {
        addArch(_uFoliage, foliageBoxMat, hs * 1.35, hs * 0.88, hs * 1.35, hx, 0.42, hz, gGrp, false, false);
      }
      for (const [mx, mz, ry] of [
        [139.8, 55.2, 0], [149.2, 55.2, 0], [159.2, 65.8, -Math.PI / 2],
        [139.8, 80.8, Math.PI], [149.2, 80.8, Math.PI]
      ]) {
        addBoxS(gsFenceWood, 0.10, 1.05, 0.10, mx, 0.55, mz, gGrp, false, false);
        const mb = addBoxS(gsGreenTrim, 0.24, 0.22, 0.42, mx, 1.12, mz, gGrp, false, false);
        mb.rotation.y = ry;
      }

      // California swaying palm trees framing the cul-de-sac skyline (zero clutter in driving lane!)
      const grovePalms = [
        [GROVE_CX, GROVE_CZ],       // Iconic center island palm
        [129.5, 44.0], [144.5, 42.5], [161.0, 44.5],
        [171.5, 58.0], [171.5, 79.0],
        [161.0, 92.5], [144.5, 94.0], [129.5, 92.0]
      ];
      grovePalms.forEach(([px, pz], i) => addPalmTree(px, pz, i * 0.85));

      // Warm California streetlamps around the cul-de-sac rim
      addLamp(131.5, 60.5, 1);
      addLamp(131.5, 75.5, 1);
      addLamp(158.6, 57.5, -1);
      addLamp(158.6, 79.0, -1);

      scene.add(gGrp);
    }

    // =========================================================================
    // 19. DHOOL NAGAR v9.7 — GTA V ROADS, HIGHWAYS, STREET FURNITURE & FUEL HUB
    // (W-Beam Steel Guardrails, Overhead Green Freeway Gantries, Road Medians,
    //  Glass Bus Stop Shelters, Fire Hydrants, Trash Bins, Cafe Umbrellas,
    //  Illuminated Bharat Fuel Station & Strip-Mall Corridors — Instanced!)
    // =========================================================================
    const guardMat = new T.MeshStandardMaterial({ color: 0xb4bac2, roughness: 0.42, metalness: 0.72 });
    const guardPostGeo = new T.BoxGeometry(0.16, 0.92, 0.16);
    const guardRailGeo = new T.BoxGeometry(10.0, 0.28, 0.14);
    const guardSegs = [];
    // Grand North Freeway & Outer North highway steel W-beam guardrails
    for (let gx = FREEWAY_WEST_X + 36; gx <= FREEWAY_EAST_X - 36; gx += 11) {
      if (Math.abs(gx) < 22 || Math.abs(gx - 178) < 20 || Math.abs(gx + 172) < 20 || Math.abs(gx - 290) < 20 || Math.abs(gx + 290) < 20 || Math.abs(gx - 510) < 20 || Math.abs(gx + 510) < 20 || Math.abs(gx - 625) < 18 || Math.abs(gx + 625) < 18) continue;
      guardSegs.push([gx, FREEWAY_NORTH_Z - 10.2, 0]);
      guardSegs.push([gx, FREEWAY_NORTH_Z + 10.2, 0]);
      guardSegs.push([gx, OUTER_NORTH_Z - 8.6, 0]);
    }
    // Marine Drive coastal steel guardrail (leave open pier & bridge approaches!)
    for (let gx = -520; gx <= 520; gx += 11) {
      if (Math.abs(gx) < 18 || Math.abs(gx - BRIDGE_X) < 18 || Math.abs(gx + 172) < 16 || Math.abs(gx - 178) < 16) continue;
      guardSegs.push([gx, BEACH_Z + 10.3, 0]);
    }
    const guardIM = new T.InstancedMesh(guardRailGeo, guardMat, guardSegs.length);
    const guardPostIM = new T.InstancedMesh(guardPostGeo, darkTrim, guardSegs.length * 2);
    guardSegs.forEach(([gx, gz, ry], i) => {
      dummy.position.set(gx, 0.66, gz); dummy.rotation.set(0, ry, 0); dummy.scale.set(1, 1, 1);
      dummy.updateMatrix(); guardIM.setMatrixAt(i, dummy.matrix);
      dummy.position.set(gx - 4.0, 0.46, gz); dummy.updateMatrix(); guardPostIM.setMatrixAt(i * 2, dummy.matrix);
      dummy.position.set(gx + 4.0, 0.46, gz); dummy.updateMatrix(); guardPostIM.setMatrixAt(i * 2 + 1, dummy.matrix);
    });
    guardIM.instanceMatrix.needsUpdate = true;
    guardPostIM.instanceMatrix.needsUpdate = true;
    scene.add(guardIM, guardPostIM);

    // Overhead GTA V Green Highway Gantry Bridges spanning major expressways!
    function addGantry(x, z, ry, width, lTxt, rTxt) {
      const gg = new T.Group(); gg.position.set(x, 0, z); gg.rotation.y = ry;
      const hw = width * 0.5;
      addMesh(new T.CylinderGeometry(0.32, 0.42, 8.6, 8), steelMat, -hw, 4.3, 0, gg, false, true);
      addMesh(new T.CylinderGeometry(0.32, 0.42, 8.6, 8), steelMat,  hw, 4.3, 0, gg, false, true);
      addMesh(new T.BoxGeometry(width + 0.8, 0.65, 0.65), steelMat, 0, 8.4, 0, gg, false, false);
      const sTex1 = Tex.roadSign(lTxt, 'EXIT AHEAD', '#135c3e');
      const sTex2 = Tex.roadSign(rTxt, 'KEEP LANE', '#135c3e');
      const sm1 = new T.MeshStandardMaterial({ map: sTex1, emissiveMap: sTex1, emissive: new T.Color(0xffffff), emissiveIntensity: 0.28, roughness: 0.38 });
      const sm2 = new T.MeshStandardMaterial({ map: sTex2, emissiveMap: sTex2, emissive: new T.Color(0xffffff), emissiveIntensity: 0.28, roughness: 0.38 });
      nightSigns.push(sm1, sm2);
      addMesh(new T.BoxGeometry(6.8, 2.3, 0.24), sm1, -width * 0.24, 7.6, 0.36, gg, false, false);
      addMesh(new T.BoxGeometry(6.8, 2.3, 0.24), sm2,  width * 0.24, 7.6, 0.36, gg, false, false);
      addMesh(new T.BoxGeometry(6.8, 2.3, 0.24), sm1, -width * 0.24, 7.6, -0.36, gg, false, false);
      addMesh(new T.BoxGeometry(6.8, 2.3, 0.24), sm2,  width * 0.24, 7.6, -0.36, gg, false, false);
      scene.add(gg);
      circleColliders.push({ x: x + Math.cos(ry) * (-hw), z: z - Math.sin(ry) * (-hw), r: 0.55, topY: 8.6 });
      circleColliders.push({ x: x + Math.cos(ry) * hw, z: z - Math.sin(ry) * hw, r: 0.55, topY: 8.6 });
    }
    addGantry(0, -148, 0, 18, 'BKC DOWNTOWN ↑', 'RAILWAY JN →');
    addGantry(0, HWY_NORTH_Z + 12, 0, 18, 'LONAVALA FORT ↑', 'MUMBAI METRO ↓');
    addGantry(210, HWY_NORTH_Z, Math.PI / 2, 18, 'CYBER HUB →', 'KAVERI SUBURBS ↑');
    addGantry(-210, HWY_NORTH_Z, Math.PI / 2, 18, 'MALABAR HILLS ←', 'PORT DOCKS ↓');
    addGantry(196, HWY_SOUTH_Z, Math.PI / 2, 18, 'SEA LINK BRIDGE', 'MARINE BEACH');
    addGantry(0, OUTER_NORTH_Z, Math.PI / 2, 19, 'FREEWAY LOOP', 'KAVERI / MALABAR');

    // Raised Yellow/Black Safety Medians along main 4-lane boulevards (Instanced!)
    const medCoords = [];
    for (let mz = -102; mz <= 102; mz += 24) {
      if (Math.abs(mz) < 16 || Math.abs(mz - 24) < 14 || Math.abs(mz + 24) < 14 || Math.abs(mz - 68) < 14 || Math.abs(mz + 68) < 14) continue;
      medCoords.push([0, mz, 0]);
    }
    const medIM = new T.InstancedMesh(new T.BoxGeometry(0.45, 0.28, 7.2), curbMat, medCoords.length);
    const medStripeIM = new T.InstancedMesh(new T.BoxGeometry(0.48, 0.08, 2.2), new T.MeshBasicMaterial({ color: 0xfacc15 }), medCoords.length);
    medCoords.forEach(([mx, mz], i) => {
      dummy.position.set(mx, 0.16, mz); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1);
      dummy.updateMatrix(); medIM.setMatrixAt(i, dummy.matrix);
      dummy.position.set(mx, 0.30, mz); dummy.updateMatrix(); medStripeIM.setMatrixAt(i, dummy.matrix);
    });
    medIM.instanceMatrix.needsUpdate = true;
    medStripeIM.instanceMatrix.needsUpdate = true;
    scene.add(medIM, medStripeIM);

    // Modern Glass Bus Stop Shelters (8 stops across city!)
    const shelterGlassMat = new T.MeshStandardMaterial({ color: 0x9cd0eb, roughness: 0.10, metalness: 0.55, transparent: true, opacity: 0.42 });
    const benchWoodMat = new T.MeshStandardMaterial({ color: 0x8a5e34, roughness: 0.84 });
    function addBusStop(x, z, ry, label = 'BUS STOP') {
      const bs = new T.Group(); bs.position.set(x, 0.14, z); bs.rotation.y = ry;
      addMesh(new T.BoxGeometry(4.4, 0.16, 2.0), darkTrim, 0, 2.65, 0, bs, false, true);
      addMesh(new T.BoxGeometry(4.2, 2.55, 0.08), shelterGlassMat, 0, 1.32, -0.88, bs, false, false);
      addMesh(new T.BoxGeometry(0.10, 2.6, 0.10), steelMat, -2.0, 1.3, -0.88, bs, false, false);
      addMesh(new T.BoxGeometry(0.10, 2.6, 0.10), steelMat,  2.0, 1.3, -0.88, bs, false, false);
      addMesh(new T.BoxGeometry(0.10, 2.6, 0.10), steelMat, -2.0, 1.3,  0.80, bs, false, false);
      addMesh(new T.BoxGeometry(0.10, 2.6, 0.10), steelMat,  2.0, 1.3,  0.80, bs, false, false);
      addMesh(new T.BoxGeometry(2.6, 0.10, 0.46), benchWoodMat, 0, 0.56, -0.38, bs, false, true);
      const adTex = Tex.neonSignTex(label, '#facc15', '#101827');
      const adMat = new T.MeshStandardMaterial({ map: adTex, emissiveMap: adTex, emissive: new T.Color(0xffffff), emissiveIntensity: 0.35 });
      nightSigns.push(adMat);
      addMesh(new T.BoxGeometry(1.05, 1.75, 0.12), adMat, 2.0, 1.38, 0.0, bs, false, false);
      getChunk(x, z).add(bs);
    }
    for (const [bx, bz, ry, lbl] of [
      [-15.5, 42, Math.PI / 2, 'CHOWK'], [15.5, -42, -Math.PI / 2, 'METRO'],
      [15.5, 84, -Math.PI / 2, 'PROMENADE'], [-84, -15.5, 0, 'BAZAAR'],
      [162, 12, -Math.PI / 2, 'SURAT'], [348, 22, -Math.PI / 2, 'CYBER HUB'],
      [564, -292, 0, 'KAVERI'], [62, 238, 0, 'BEACH']
    ]) addBusStop(bx, bz, ry, lbl);

    // Sidewalk Red Fire Hydrants & Green Trash Bins (InstancedMesh -> 2 draw calls!)
    const hydCoords = [];
    const binCoords = [];
    for (const rl of [-68, -24, 24, 68]) {
      for (const s of [-96, -48, 48, 96]) {
        hydCoords.push([rl + 7.2, s + 10]);
        binCoords.push([rl - 7.2, s - 10]);
      }
    }
    const hydIM = new T.InstancedMesh(new T.CylinderGeometry(0.18, 0.22, 0.78, 8), new T.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.42, metalness: 0.35 }), hydCoords.length);
    hydCoords.forEach(([hx, hz], i) => {
      dummy.position.set(hx, 0.52, hz); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1);
      dummy.updateMatrix(); hydIM.setMatrixAt(i, dummy.matrix);
    });
    hydIM.instanceMatrix.needsUpdate = true; scene.add(hydIM);

    const binIM = new T.InstancedMesh(new T.CylinderGeometry(0.28, 0.24, 0.88, 8), new T.MeshStandardMaterial({ color: 0x1e4a2d, roughness: 0.72 }), binCoords.length);
    binCoords.forEach(([bx, bz], i) => {
      dummy.position.set(bx, 0.56, bz); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1);
      dummy.updateMatrix(); binIM.setMatrixAt(i, dummy.matrix);
    });
    binIM.instanceMatrix.needsUpdate = true; scene.add(binIM);

    // v11.0 GPU INSTANCING EXPANSION (ONLY 5 draw calls for 170+ trees, bollards, cones & port crates!)
    // 1. 60+ Lush Highway & Boulevard Trees (2 InstancedMesh draw calls: bark trunk + organic canopy!)
    const treePts = [];
    for (let x = -380; x <= 380; x += 48) {
      if (Math.abs(x) < 28) continue;
      treePts.push([x, HWY_NORTH_Z - 13, 0.90 + ((Math.abs(x) * 7) % 5) * 0.08]);
      treePts.push([x + 16, HWY_SOUTH_Z - 13, 0.88 + ((Math.abs(x) * 11) % 5) * 0.09]);
    }
    for (let z = -380; z <= 180; z += 48) {
      if (Math.abs(z) < 28) continue;
      treePts.push([HWY_WEST_X - 13, z, 0.92 + ((Math.abs(z) * 5) % 4) * 0.09]);
      treePts.push([HWY_EAST_X + 13, z + 14, 0.90 + ((Math.abs(z) * 3) % 4) * 0.09]);
    }
    const trkGeo = new T.CylinderGeometry(0.36, 0.58, 3.8, 7);
    const trkMat = new T.MeshStandardMaterial({ color: 0x4d3826, roughness: 0.94, metalness: 0.02 });
    const canGeo = new T.DodecahedronGeometry(2.65, 1);
    const canMat = new T.MeshStandardMaterial({ color: 0x3c5d27, roughness: 0.88, metalness: 0.02 });
    const trkIM = new T.InstancedMesh(trkGeo, trkMat, treePts.length);
    const canIM = new T.InstancedMesh(canGeo, canMat, treePts.length);
    for (let i = 0; i < treePts.length; i++) {
      const [tx, tz, ts] = treePts[i];
      dummy.position.set(tx, 1.85 * ts, tz); dummy.rotation.set(0, i * 1.1, 0); dummy.scale.set(ts, ts, ts); dummy.updateMatrix();
      trkIM.setMatrixAt(i, dummy.matrix);
      dummy.position.set(tx, 4.9 * ts, tz); dummy.rotation.set(0.1, i * 1.7, 0.08); dummy.scale.set(ts * 1.18, ts * 0.88, ts * 1.12); dummy.updateMatrix();
      canIM.setMatrixAt(i, dummy.matrix);
    }
    trkIM.instanceMatrix.needsUpdate = true;
    canIM.instanceMatrix.needsUpdate = true;
    scene.add(trkIM, canIM);

    // 2. 32 Sidewalk Steel Bollards around Central Chowk & Intersections (1 draw call!)
    const bolPts = [];
    for (const bx of [-68, -24, 24, 68]) {
      for (const bz of [-24, 24]) {
        for (const [ox, oz] of [[-7.2,-7.2],[7.2,-7.2],[-7.2,7.2],[7.2,7.2]]) bolPts.push([bx + ox, bz + oz]);
      }
    }
    const bolIM = new T.InstancedMesh(new T.CylinderGeometry(0.11, 0.13, 0.92, 6), new T.MeshStandardMaterial({ color: 0x2c3036, roughness: 0.40, metalness: 0.82 }), bolPts.length);
    for (let i = 0; i < bolPts.length; i++) {
      dummy.position.set(bolPts[i][0], 0.52, bolPts[i][1]); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
      bolIM.setMatrixAt(i, dummy.matrix);
    }
    bolIM.instanceMatrix.needsUpdate = true;
    scene.add(bolIM);

    // 3. 24 Highway Traffic Cones around Airport Runway & Garages (1 draw call!)
    const conePts = [];
    for (let i = 0; i < 8; i++) conePts.push([RUNWAY_X - 14, -90 + i * 26], [RUNWAY_X + 14, -90 + i * 26]);
    for (let i = 0; i < 4; i++) conePts.push([-32 - i * 3, 10], [136 + i * 3, 6]);
    const coneIM = new T.InstancedMesh(new T.ConeGeometry(0.24, 0.68, 7), new T.MeshStandardMaterial({ color: 0xd9531e, roughness: 0.68 }), conePts.length);
    for (let i = 0; i < conePts.length; i++) {
      dummy.position.set(conePts[i][0], 0.36, conePts[i][1]); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
      coneIM.setMatrixAt(i, dummy.matrix);
    }
    coneIM.instanceMatrix.needsUpdate = true;
    scene.add(coneIM);

    // 4. 36 Stacked Industrial Wooden Cargo Crates at Port Docks & Mandi (1 draw call!)
    const cratePts = [];
    for (let i = 0; i < 18; i++) {
      cratePts.push([-438 + (i % 6) * 2.8, 134 + Math.floor(i / 6) * 2.8, 0.9]);
      cratePts.push([-236 + (i % 6) * 2.8, 134 + Math.floor(i / 6) * 2.8, 0.9]);
    }
    const crateMat = new T.MeshStandardMaterial({ map: bwPBR.map, normalMap: bwPBR.normalMap, normalScale: new T.Vector2(0.55, 0.55), color: 0x9b7a52, roughness: 0.88 });
    const crateIM = new T.InstancedMesh(new T.BoxGeometry(1.85, 1.8, 1.85), crateMat, cratePts.length);
    for (let i = 0; i < cratePts.length; i++) {
      const [cx, cz, cy] = cratePts[i];
      dummy.position.set(cx, cy + (i % 3 === 0 ? 1.8 : 0), cz); dummy.rotation.set(0, (i % 4) * 0.12, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
      crateIM.setMatrixAt(i, dummy.matrix);
    }
    crateIM.instanceMatrix.needsUpdate = true;
    scene.add(crateIM);

    // Beach & Cyber Hub Cafe Umbrellas (colorful seaside vibe!)
    const umbCols = [0xef4444, 0x0ea5e9, 0xf59e0b, 0x10b981];
    const umbSpots = [[-64, 258], [-54, 258], [-22, 258], [28, 258], [38, 258], [52, 258], [382, -2], [412, -2]];
    umbSpots.forEach(([ux, uz], i) => {
      const ug = new T.Group(); ug.position.set(ux, 0.14, uz);
      addMesh(new T.CylinderGeometry(0.06, 0.06, 2.5, 6), steelMat, 0, 1.25, 0, ug, false, false);
      addMesh(new T.ConeGeometry(1.75, 0.58, 8), new T.MeshStandardMaterial({ color: umbCols[i % 4], roughness: 0.72 }), 0, 2.55, 0, ug, false, true);
      addMesh(new T.CylinderGeometry(0.72, 0.72, 0.08, 10), new T.MeshStandardMaterial({ color: 0xe6e2d8, roughness: 0.6 }), 0, 0.78, 0, ug, false, true);
      getChunk(ux, uz).add(ug);
    });

    // Illuminated GTA V-Style Fuel Station Forecourt ("BHARAT FUEL 24x7") on North Approach (-52, -214 -> clear of rail!)
    {
      const fx = -52, fz = -270;
      const fg = new T.Group(); fg.position.set(fx, 0.06, fz);
      addMesh(new T.BoxGeometry(28, 0.12, 22), lotMat, 0, 0.04, 0, fg, false, true);
      const canopyMat = new T.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35, metalness: 0.25 });
      const brandStripe = new T.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.62 });
      nightSigns.push(brandStripe);
      addMesh(new T.BoxGeometry(22, 0.9, 12), canopyMat, 0, 5.4, 2, fg, true, true);
      addMesh(new T.BoxGeometry(22.2, 0.38, 12.2), brandStripe, 0, 5.2, 2, fg, false, false);
      for (const [px, pz] of [[-7, -2], [7, -2], [-7, 6], [7, 6]]) {
        addMesh(new T.CylinderGeometry(0.28, 0.32, 5.2, 8), steelMat, px, 2.6, pz, fg, false, true);
      }
      // 4 Fuel Pump Dispenser Islands
      const pumpMat = new T.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.38, metalness: 0.3 });
      for (const px of [-5.2, -1.7, 1.7, 5.2]) {
        addMesh(new T.BoxGeometry(1.1, 1.75, 0.65), pumpMat, px, 0.95, 2, fg, false, true);
        addMesh(new T.BoxGeometry(0.75, 0.42, 0.70), new T.MeshBasicMaterial({ color: 0xfef08a }), px, 1.48, 2, fg, false, false);
      }
      // Glowing highway Price Pylon sign
      addMesh(new T.CylinderGeometry(0.28, 0.34, 8.2, 8), steelMat, -12, 4.1, 9, fg, false, false);
      const pyTex = Tex.neonSignTex('FUEL ₹96', '#4ade80', '#0b1a24');
      const pyMat = new T.MeshStandardMaterial({ map: pyTex, emissiveMap: pyTex, emissive: new T.Color(0xffffff), emissiveIntensity: 0.7 });
      nightSigns.push(pyMat);
      addMesh(new T.BoxGeometry(3.4, 2.8, 0.42), pyMat, -12, 8.4, 9, fg, false, false);
      scene.add(fg);
      addShopfront(fx, fz - 10, 18, 6.2, 8.5, { ry: 0, name: 'BHARAT FUEL', sub: '24x7 MART & GAS', theme: 'mart', awningCol: 0x0284c7, neonCol: '#38bdf8', signBg: '#0b2238' });
    }

    // Extra GTA V Glass Towers & Strip Mall Shops filling empty highway stretches!
    addTower(-220, -274, 22, 42, 18, { tint: 0x3b607f, accent: 0x38bdf8, sign: 'WESTGATE', signSub: 'BUSINESS PLAZA', spire: true });
    addTower(220, -274, 22, 46, 18, { tint: 0x2f5475, accent: 0xfacc15, sign: 'PACIFIC HQ', signSub: 'BANK TOWER', helipad: true });
    addTower(490, -274, 20, 38, 18, { tint: 0x455a6e, accent: 0x4ade80, sign: 'SUNRISE IT', signSub: 'TECH TOWER' });
    addTower(-475, -168, 20, 36, 18, { tint: 0x3f5468, accent: 0xf472b6, sign: 'METRO BANK', signSub: 'WEST BRANCH' });

    const extraShops = [
      [58, -278, 15, 6.8, 10, 0, 'BURGER SHOT', 'FAST FOOD 24x7', 'cafe', 0xdc2626, '#fde047', '#2c0b0b'],
      [82, -278, 15, 6.8, 10, 0, 'BINCO STYLE', 'CLOTHING & CAPS', 'luxury', 0x4f46e5, '#a5b4fc', '#141236'],
      [106, -278, 15, 7.0, 10, 0, 'DHOOL CUSTOMS', 'TURBO & RIMS', 'auto', 0xd97706, '#facc15', '#2a1804'],
      [-82, -278, 15, 6.8, 10, 0, 'SUB URBAN', 'STREETWEAR', 'luxury', 0x0f766e, '#5eead4', '#082422'],
      [252, -278, 15, 6.8, 10, 0, 'EXPRESS MART', 'SNACKS & DRINK', 'mart', 0x16a34a, '#4ade80', '#0a2414'],
      [350, -278, 15, 7.2, 10, 0, 'FITNESS CLUB', 'GYM & PROTEIN', 'auto', 0x1d4ed8, '#60a5fa', '#0b1838'],
      [-328, -278, 15, 6.8, 10, 0, 'CAFE ROYAL', 'COFFEE & CHAI', 'cafe', 0x92400e, '#fdba74', '#261206'],
      [-430, 210, 15, 6.8, 10, Math.PI, 'PORT MART', 'TOOLS & GEAR', 'tech', 0x334155, '#38bdf8', '#0e1726'],
      [-46, 12, 10, 6.2, 8, Math.PI / 2, 'RAJA SALON', 'HAIR CUT & SHAVE', 'cafe', 0x0f766e, '#fde047', '#1c2b2e']
    ];
    for (const [sx, sz, sw, sh, sd, ry, nm, sub, th, aw, nc, bg] of extraShops) {
      addShopfront(sx, sz, sw, sh, sd, { ry, name: nm, sub, theme: th, awningCol: aw, neonCol: nc, signBg: bg });
    }

    // GTA San Andreas Gang Turf War Zones metadata (displayed on radar & driven by v9_sa_pack.js!)
    const turfZones = [
      { id: 'surat_yard', name: 'EAST SURAT YARD', x: 196, z: 48, r: 34, captured: false },
      { id: 'ind_docks', name: 'INDUSTRIAL DOCKS', x: -214, z: 190, r: 34, captured: false },
      { id: 'promenade', name: 'SOUTH PROMENADE', x: 76, z: 198, r: 32, captured: false }
    ];

    const missionGrp = new T.Group();
    const mRing = addMesh(new T.CylinderGeometry(2.5, 2.5, 0.16, 24, 1, true), new T.MeshBasicMaterial({ color: 0xf0c248, side: T.DoubleSide, transparent: true, opacity: 0.78 }), 0, 0.35, 0, missionGrp, false, false);
    const mBeam = addMesh(new T.CylinderGeometry(0.45, 1.35, 26, 16, 1, true), new T.MeshBasicMaterial({ color: 0xf2d272, side: T.DoubleSide, transparent: true, opacity: 0.18 }), 0, 13.2, 0, missionGrp, false, false);
    scene.add(missionGrp);

    // World-Space Drifting Volumetric Fog & Low Height-Mist Layers (custom GLSL FBM ribbons!)
    const volFogMeshes = [];
    const volFogZones = [
      { x: 0,    y: 4.5,  z: 270, w: 680, d: 210, baseOp: 0.24 }, // Arabian Sea coastal surf mist
      { x: 0,    y: 7.5,  z: -20, w: 320, d: 280, baseOp: 0.14 }, // Mumbai Metro low skyline haze
      { x: 240,  y: 8.5,  z: 10,  w: 320, d: 280, baseOp: 0.13 }, // Surat & park valley mist
      { x: -120, y: 12.0, z: -290, w: 520, d: 240, baseOp: 0.18 }, // Northern Hills cloud bank
      { x: 430,  y: 9.0,  z: -70, w: 300, d: 260, baseOp: 0.15 }  // Cyber Hub twilight haze
    ];
    for (let vi = 0; vi < volFogZones.length; vi++) {
      const fz = volFogZones[vi];
      const fUni = {
        uTime: { value: 0 },
        uColor: { value: new T.Color(0xcab69e) },
        uOpacity: { value: 0.0 },
        uSeed: { value: vi * 3.17 }
      };
      const fMat = new T.ShaderMaterial({
        uniforms: fUni,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        vertexShader: `
          varying vec2 vUv;
          void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform vec3 uColor;
          uniform float uOpacity;
          uniform float uSeed;
          varying vec2 vUv;
          float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
          float vnoise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                       mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
          }
          void main() {
            vec2 d = (vUv - 0.5) * 2.0;
            float edge = clamp(1.0 - dot(d, d), 0.0, 1.0);
            edge = smoothstep(0.0, 0.72, edge);
            vec2 nUv = vUv * vec2(4.2, 3.0) + vec2(uTime * 0.032 + uSeed, -uTime * 0.018);
            float n = vnoise(nUv) * 0.62 + vnoise(nUv * 2.1 - vec2(uTime * 0.025)) * 0.38;
            float a = edge * smoothstep(0.24, 0.86, n) * uOpacity;
            if (a < 0.004) discard;
            gl_FragColor = vec4(uColor, a);
          }
        `
      });
      const fm = addMesh(new T.PlaneGeometry(fz.w, fz.d), fMat, fz.x, fz.y, fz.z, scene, false, false);
      fm.rotation.x = -Math.PI / 2;
      fm.userData = { fogUniforms: fUni, baseOp: fz.baseOp };
      volFogMeshes.push(fm);
    }

    // 2-Draw-Call Instanced Street Greebling: Sidewalk Steel Bollards + Reflective Safety Collars
    // (placed strictly on safe sidewalk edges outside roads, rails & building colliders!)
    {
      const bSpotsRaw = [];
      for (const rl of [-24, 24, -68, 68]) {
        for (const side of [-6.2, 6.2]) {
          for (const along of [-14, -8, 8, 14, -56, -42, 42, 56]) {
            bSpotsRaw.push([rl + side, along]);
          }
        }
      }
      const bSpots = bSpotsRaw.filter(([bx, bz]) => {
        if (Math.abs(bz - RAIL_Z) < 10) return false;
        for (const rl of ROAD_LINES) {
          if (Math.abs(bx - rl) < 5.6 || Math.abs(bz - rl) < 5.6) return false;
        }
        for (let i = 0; i < boxColliders.length; i++) {
          const c = boxColliders[i];
          if (bx > c.minX - 0.6 && bx < c.maxX + 0.6 && bz > c.minZ - 0.6 && bz < c.maxZ + 0.6) return false;
        }
        for (let i = 0; i < circleColliders.length; i++) {
          const c = circleColliders[i];
          if (Math.hypot(bx - c.x, bz - c.z) < c.r + 0.6) return false;
        }
        return true;
      });
      if (bSpots.length > 0) {
        const bGeo = new T.CylinderGeometry(0.11, 0.13, 0.88, 7);
        const bMat = new T.MeshStandardMaterial({ color: 0x2f343c, roughness: 0.48, metalness: 0.65 });
        const bRingGeo = new T.CylinderGeometry(0.118, 0.118, 0.12, 7);
        const bRingMat = new T.MeshBasicMaterial({ color: 0xfacc15 });
        const bInst = new T.InstancedMesh(bGeo, bMat, bSpots.length);
        const rInst = new T.InstancedMesh(bRingGeo, bRingMat, bSpots.length);
        const dm = new T.Matrix4();
        for (let i = 0; i < bSpots.length; i++) {
          const [bx, bz] = bSpots[i];
          dm.makeTranslation(bx, 0.58, bz);
          bInst.setMatrixAt(i, dm);
          dm.makeTranslation(bx, 0.86, bz);
          rInst.setMatrixAt(i, dm);
        }
        bInst.instanceMatrix.needsUpdate = true;
        rInst.instanceMatrix.needsUpdate = true;
        scene.add(bInst, rInst);
        lodMidDetails.push({ obj: bInst, x: 0, z: 0, alwaysNearCheck: true });
        lodMidDetails.push({ obj: rInst, x: 0, z: 0, alwaysNearCheck: true });
      }
    }

    return {
      sky, rain, ROAD_LINES, CITY_BOUND, GARAGES, getDistrict, getMapPart, updateChunks, chunkCount: chunkList.length,
      HWY_NORTH_Z, HWY_SOUTH_Z, HWY_WEST_X, HWY_EAST_X, HWY_FAR_EAST_X, HWY_FAR_WEST_X,
      OUTER_NORTH_Z, OUTER_WEST_X, OUTER_EAST_X, FREEWAY_NORTH_Z, FREEWAY_WEST_X, FREEWAY_EAST_X, RAIL_Z,
      BEACH_Z, WATER_Z, PIER_HALF_W, PIER_END_Z, BRIDGE_X, BRIDGE_HALF_W, ISLAND_X, ISLAND_Z, ISLAND_R,
      GROVE_CX, GROVE_CZ, RUNWAY_X,
      boxColliders, circleColliders, ramps,
      streetLampLights, lampBulbs, lampPools, lampCones, nightSigns, neonAccentMats, neonHaloMats, buildingEmissiveMats, roadMaterials,
      trafficSignals, pickups, lodObjects, propDetails, lodMidDetails, grassMesh, swayCrowns, windmills, beaconLights, dustMotes, yachts,
      fountainWater, pondWater, fountainSpray, oceanWater, seaFoamMesh, volFogMeshes, ferrisWheel, radarBeacon, trainGroup, trainState,
      flyingPlanes, smokePuffs, turfZones,
      repairPad, missionGrp, mRing, mBeam
    };
  }

  // Async loader for REAL Downtown City MegaKit glTF buildings & street props!
  // Optimized for locked mobile FPS: high-poly meshes NEVER cast shadows; 12-tri core box casts crisp identical shadow!
  async function loadRealCityPack(scene, W) {
    if (!global.GaonAssets || !global.GaonAssets.loadGLTF) return;
    const loadOpts = { nightEmissives: W.buildingEmissiveMats, castShadow: false, receiveShadow: true };
    const shadowProxyMat = new T.MeshBasicMaterial({ color: 0x2a2826 });
    const placeBuilding = (proto, x, z, ry, scale = 1.0, bw = 18, bd = 14, h = 24, label = 'Downtown Tower') => {
      const inst = proto.root.clone(true);
      inst.position.set(x, 0.14, z);
      inst.rotation.y = ry;
      inst.scale.setScalar(scale);
      scene.add(inst);
      // 12-triangle hidden inner box shadow proxy replaces 45,122-triangle shadow pass!
      const rot90 = Math.abs(Math.sin(ry)) > 0.7;
      const cw = (rot90 ? bd : bw) * scale;
      const cd = (rot90 ? bw : bd) * scale;
      const ch = h * scale;
      const proxy = new T.Mesh(new T.BoxGeometry(cw * 0.70, ch * 0.84, cd * 0.70), shadowProxyMat);
      proxy.position.set(x, 0.14 + ch * 0.42, z);
      proxy.castShadow = true;
      proxy.receiveShadow = false;
      scene.add(proxy);
      if (!W.gltfBuildings) W.gltfBuildings = [];
      W.gltfBuildings.push({ obj: inst, x, z, meshes: [proxy], shadowOn: true });
      W.boxColliders.push({ minX: x - cw * 0.5, maxX: x + cw * 0.5, minZ: z - cd * 0.5, maxZ: z + cd * 0.5, topY: ch, label });
    };

    try {
      const [large, med, small, bollard, planter, acUnit] = await Promise.all([
        global.GaonAssets.loadGLTF('models/city/Building_Large_2.gltf', loadOpts),
        global.GaonAssets.loadGLTF('models/city/Building_Medium_2_001.gltf', loadOpts),
        global.GaonAssets.loadGLTF('models/city/Building_Small_1.gltf', loadOpts),
        global.GaonAssets.loadGLTF('models/city/Prop_Bollard.gltf', { castShadow: false, receiveShadow: true }),
        global.GaonAssets.loadGLTF('models/city/Prop_Planter_Single.gltf', { castShadow: false, receiveShadow: true }),
        global.GaonAssets.loadGLTF('models/city/Prop_ACUnit.gltf', { castShadow: false, receiveShadow: true })
      ]);

      // Center bounding offset cleanly so each real glTF skyscraper sits flush on its plot
      for (const a of [large, med, small]) {
        const box = new T.Box3().setFromObject(a.root);
        const cx = (box.min.x + box.max.x) * 0.5;
        const cz = (box.min.z + box.max.z) * 0.5;
        a.root.children.forEach((ch) => { ch.position.x -= cx; ch.position.z -= cz; ch.position.y -= box.min.y; });
      }

      // Prime Hero Downtown City MegaKit skyline framing Mumbai Metro & Marine Promenade!
      placeBuilding(large, -46, -152, 0,            1.05, 20.6, 16.6, 28, 'Downtown Brick Tower W');
      placeBuilding(large,  46, -152, 0,            1.05, 20.6, 16.6, 28, 'Downtown Brick Tower E');
      placeBuilding(med,   -46,  146, Math.PI,      1.05, 15.1, 13.1, 25, 'Marine Heritage Tower W');
      placeBuilding(med,    46,  146, Math.PI,      1.05, 15.1, 13.1, 25, 'Marine Heritage Tower E');
      placeBuilding(small, -142, -52, Math.PI / 2,  1.08, 12.5, 14.5, 17, 'West Plaza Corner N');
      placeBuilding(small, -142,  52, Math.PI / 2,  1.08, 12.5, 14.5, 17, 'West Plaza Corner S');
      // Add extra Downtown towers in Cyber Hub, Surat, Promenade & Harbor!
      placeBuilding(large,  372, -142, 0,           1.12, 20.6, 16.6, 28, 'Cyber Downtown Tower');
      placeBuilding(med,    234,  124, Math.PI,     1.0,  15.1, 13.1, 25, 'Surat Classic Tower');
      placeBuilding(large,  592, -152, 0,           1.10, 20.6, 16.6, 28, 'Kaveri Plaza Tower');
      placeBuilding(med,   -388,  -52, Math.PI / 2, 1.04, 15.1, 13.1, 25, 'Harbor District Tower');
      placeBuilding(small,  -92,  146, Math.PI,     1.08, 12.5, 14.5, 17, 'Promenade Corner W');
      placeBuilding(med,     92,  146, Math.PI,     1.04, 15.1, 13.1, 25, 'Promenade Classic E');
      placeBuilding(med,   -142, -152, 0,           1.06, 15.1, 13.1, 25, 'NW Downtown Plaza');
      placeBuilding(small,  142, -152, 0,           1.08, 12.5, 14.5, 17, 'NE Downtown Plaza');
      placeBuilding(small,  372,  146, Math.PI,     1.06, 12.5, 14.5, 17, 'East Suburb Gateway');
      placeBuilding(med,   -388,   52, Math.PI / 2, 1.04, 15.1, 13.1, 25, 'West Harbor Plaza');

      // Real 3D Street Bollards along Central Chowk plaza edges (distance-culled for 30+ FPS!)
      for (const bz of [-8, -2, 4, 10]) {
        for (const bx of [-11.8, 11.8]) {
          const bInst = bollard.root.clone(true);
          bInst.position.set(bx, 0.27, bz);
          scene.add(bInst);
          W.propDetails.push({ obj: bInst, x: bx, z: bz });
        }
      }
      // Real 3D Sidewalk Planters flanking Ghanta Ghar & Metro Cinema (distance-culled!)
      for (const [px, pz] of [[-7.5, -10.5], [7.5, -10.5], [-7.5, 10.5], [7.5, 10.5], [-16, 36], [16, 36], [-6.5, 22], [6.5, 22]]) {
        const pInst = planter.root.clone(true);
        pInst.position.set(px, 0.27, pz);
        pInst.scale.setScalar(1.25);
        scene.add(pInst);
        W.propDetails.push({ obj: pInst, x: px, z: pz });
      }
      // Real 3D AC Units tucked neatly beside Central Chowk shop walls (distance-culled!)
      for (const [ax, az, ry] of [[9.5, 37.3, 0], [-14.8, 46, Math.PI / 2], [41, -13.8, 0]]) {
        const aInst = acUnit.root.clone(true);
        aInst.position.set(ax, 2.2, az);
        aInst.rotation.y = ry;
        scene.add(aInst);
        W.propDetails.push({ obj: aInst, x: ax, z: az });
      }
      console.log('Downtown City MegaKit loaded!');
      return true;
    } catch (err) {
      console.warn('Downtown City MegaKit load skipped:', err);
      return false;
    }
  }

  global.GaonWorld = {
    buildWorld, loadRealCityPack, surfaceInfo, getDistrict, getMapPart, ROAD_LINES, CITY_BOUND, GARAGES,
    HWY_NORTH_Z, HWY_SOUTH_Z, HWY_WEST_X, HWY_EAST_X, HWY_FAR_EAST_X, HWY_FAR_WEST_X,
    OUTER_NORTH_Z, OUTER_WEST_X, OUTER_EAST_X, FREEWAY_NORTH_Z, FREEWAY_WEST_X, FREEWAY_EAST_X,
    RAIL_Z, BEACH_Z, WATER_Z, PIER_HALF_W, PIER_END_Z,
    BRIDGE_X, BRIDGE_HALF_W, ISLAND_X, ISLAND_Z, ISLAND_R,
    GROVE_CX, GROVE_CZ, RUNWAY_X
  };
})(window);
