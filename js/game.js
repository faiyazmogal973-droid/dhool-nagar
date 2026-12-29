'use strict';
(function () {
  const T = THREE;
  const $ = (id) => document.getElementById(id);
  const Tex = window.GaonTextures;
  const World = window.GaonWorld;
  const Ent = window.GaonEntities;
  const Aud = window.GaonAudio;
  const PostMod = window.GaonPostProcess;
  const CamMod = window.GaonCamera;
  const {
    surfaceInfo, getDistrict, getMapPart, ROAD_LINES, CITY_BOUND, GARAGES,
    HWY_NORTH_Z, HWY_SOUTH_Z, HWY_WEST_X, HWY_EAST_X, HWY_FAR_EAST_X, HWY_FAR_WEST_X,
    OUTER_NORTH_Z, OUTER_WEST_X, OUTER_EAST_X, FREEWAY_NORTH_Z, FREEWAY_WEST_X, FREEWAY_EAST_X,
    RAIL_Z, BEACH_Z, WATER_Z, PIER_HALF_W, PIER_END_Z,
    BRIDGE_X, BRIDGE_HALF_W, ISLAND_X, ISLAND_Z, ISLAND_R,
    GROVE_CX, GROVE_CZ, RUNWAY_X
  } = World;

  // --- Renderer & Real-time Reflections (No MSAA + Throttled Shadows + ACES Filmic = Silky Smooth Android!) ---
  const renderer = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', stencil: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 0.85));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  document.body.prepend(renderer.domElement);

  const scene = new T.Scene();
  const envMap = Tex.createEnvMap(renderer);
  scene.environment = envMap;
  scene.background = new T.Color(0xc5a88b);
  scene.fog = new T.FogExp2(0xc5a88b, 0.0014);

  const cam = new T.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.2, 1550);
  const CamCtrl = CamMod.createCameraController(cam);
  const Post = PostMod.createPostProcessor(renderer, scene, cam);

  window.addEventListener('resize', () => {
    cam.aspect = window.innerWidth / window.innerHeight;
    cam.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    Post.resize(window.innerWidth, window.innerHeight);
  });

  // --- Realistic GTA San Andreas Contrast Lighting (strong warm sun + deep cool shadow fill, ZERO PointLights!) ---
  const hemi = new T.HemisphereLight(0xa4bed6, 0x3b3128, 0.28);
  const sun = new T.DirectionalLight(0xffdfb0, 2.35);
  sun.castShadow = true;
  sun.shadow.mapSize.set(512, 512);
  sun.shadow.bias = -0.00042;
  sun.shadow.normalBias = 0.028;
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 8, far: 160 });
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(hemi, sun, sun.target);

  const W = World.buildWorld(scene);
  const FX = Ent.createFX(scene);

  // --- Weapons & Crisp GTA SA SVG Icons ---
  const WEAPONS = [
    { id: 'fist',    name: 'MUKKA',   dmg: 38, range: 2.6,  rate: 0.36, spread: 0,     pellets: 1, auto: false, inf: true,
      svg: '<path d="M12 10h12v10a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V10zm-2 3h2v6h-2v-6zm14-3h2v7h-2v-7z"/>' },
    { id: 'pistol',  name: 'PISTOL',  dmg: 44, range: 60,   rate: 0.28, spread: 0.02,  pellets: 1, auto: false, inf: false,
      svg: '<path d="M6 8h22v6h-9l-3 10h-5l2-10H6V8z"/>' },
    { id: 'shotgun', name: 'SHOTGUN', dmg: 28, range: 32,   rate: 0.75, spread: 0.085, pellets: 5, auto: false, inf: false,
      svg: '<path d="M3 12h30v4H18l-2 4h-5l1-4H3v-4z"/>' },
    { id: 'rifle',   name: 'AK-47',   dmg: 26, range: 66,   rate: 0.105,spread: 0.028, pellets: 1, auto: true,  inf: false,
      svg: '<path d="M3 11h24v3h6v2h-6l-2 2h-4l-1 6h-3l1-6h-5l-4 4H3v-4l4-3H3v-4z"/>' },
    { id: 'longsword', name: 'LONGSWORD', dmg: 68, range: 3.9, rate: 0.44, spread: 0, pellets: 1, auto: false, inf: true,
      svg: '<path d="M6 22l4-4 13-13 5-2-2 5-13 13-4 4-3-3zm5-6l4 4m-9 1l3 3" stroke="currentColor" stroke-width="2" fill="currentColor"/>' },
    { id: 'dualblades', name: 'DUAL BLADES', dmg: 52, range: 3.4, rate: 0.28, spread: 0, pellets: 1, auto: true, inf: true,
      svg: '<path d="M5 23l6-6 9-12 3-1-1 3-10 11-5 5zM31 23l-6-6-9-12-3-1 1 3 10 11 5 5z" fill="currentColor"/>' },
    { id: 'sniper', name: 'SNIPER', dmg: 145, range: 120, rate: 0.88, spread: 0.004, pellets: 1, auto: false, inf: false,
      svg: '<path d="M2 13h22v2h10v2H24v1h-4l-1 4h-3l1-4H9l-3 3H2v-8zm9-4h8v3h-8V9z"/>' }
  ];

  // --- Graphics Presets (v13.9 Smooth Android + Planar on Med/High/Ultra + Half-Res SSR on High/Ultra!) ---
  const GFX_PRESETS = {
    low:    { pixelRatio: 0.65, shadows: false, shadowSize: 512,  far: 560,  fogBase: 0.00240, streamDist: 130, vehDist: 95,  vehShadowDist: 0,  npcDist: 50,  env: false, clearcoat: false, grass: false, rainCount: 60,  propDist: 26, lodMid: 95,  aniso: 1, post: false, bloom: false, planar: false, reflSize: 0,   reflEvery: 0, ssr: false, ssrSteps: 0,  ssrStrength: 0.0,  volFog: false, sharpen: 0.0,  minimapEvery: 8, shadowEvery: 4 },
    medium: { pixelRatio: 0.78, shadows: true,  shadowSize: 512,  far: 700,  fogBase: 0.00190, streamDist: 175, vehDist: 130, vehShadowDist: 24, npcDist: 65,  env: true,  clearcoat: false, grass: false, rainCount: 120, propDist: 42, lodMid: 135, aniso: 1, post: false, bloom: false, planar: true,  reflSize: 160, reflEvery: 4, ssr: false, ssrSteps: 0,  ssrStrength: 0.0,  volFog: false, sharpen: 0.0,  minimapEvery: 6, shadowEvery: 4 },
    high:   { pixelRatio: 0.92, shadows: true,  shadowSize: 1024, far: 920,  fogBase: 0.00140, streamDist: 235, vehDist: 170, vehShadowDist: 38, npcDist: 85,  env: true,  clearcoat: true,  grass: true,  rainCount: 220, propDist: 62, lodMid: 190, aniso: 2, post: false, bloom: false, planar: true,  reflSize: 192, reflEvery: 3, ssr: true,  ssrSteps: 10, ssrStrength: 0.44, volFog: false, sharpen: 0.0,  minimapEvery: 4, shadowEvery: 3 },
    ultra:  { pixelRatio: 1.15, shadows: true,  shadowSize: 1024, far: 1120, fogBase: 0.00110, streamDist: 320, vehDist: 220, vehShadowDist: 56, npcDist: 110, env: true,  clearcoat: true,  grass: true,  rainCount: 340, propDist: 88, lodMid: 260, aniso: 4, post: true,  bloom: true,  planar: true,  reflSize: 256, reflEvery: 2, ssr: true,  ssrSteps: 14, ssrStrength: 0.56, volFog: true,  sharpen: 0.16, minimapEvery: 4, shadowEvery: 2 }
  };
  let adaptiveScale = 1.0, adaptFrames = 0, adaptTimer = 0;

  // --- Real-Time Planar Reflection Pipeline (shared single-pass virtual mirror camera!) ---
  const reflCam = new T.PerspectiveCamera(60, 1, 0.5, 900);
  let reflRT = new T.WebGLRenderTarget(256, 256, {
    minFilter: T.LinearFilter, magFilter: T.LinearFilter,
    format: T.RGBAFormat, depthBuffer: true, stencilBuffer: false
  });
  let reflSizeCur = 256;
  const _reflBias = new T.Matrix4().set(
    0.5, 0, 0, 0.5,
    0, 0.5, 0, 0.5,
    0, 0, 0.5, 0.5,
    0, 0, 0, 1
  );
  const _reflMatrix = new T.Matrix4();
  const _camDir = new T.Vector3();
  const _sunWorld = new T.Vector3();
  const _sunScreen = new T.Vector2(0.5, 0.72);
  const _fogTintTmp = new T.Color();

  function setPlanarReflSize(sz) {
    if (sz > 0 && sz !== reflSizeCur) {
      reflSizeCur = sz;
      reflRT.setSize(sz, sz);
    }
  }

  let procWorld = null;
  function updatePlanarReflection(pGfx, frameCount) {
    const ou = W.oceanWater && W.oceanWater.userData && W.oceanWater.userData.gerstnerUniforms;
    const pu = W.pondWater && W.pondWater.userData && W.pondWater.userData.planarUniforms;
    const fu = W.fountainWater && W.fountainWater.userData && W.fountainWater.userData.planarUniforms;
    const gu = procWorld && procWorld.groveMirror && procWorld.groveMirror.userData && procWorld.groveMirror.userData.planarUniforms;
    const mu = procWorld && procWorld.plazaMirror && procWorld.plazaMirror.userData && procWorld.plazaMirror.userData.planarUniforms;
    const reflEnabled = (S.planarMode === 'on') || (S.planarMode !== 'off' && pGfx.planar);
    const activeSize = pGfx.reflSize > 0 ? pGfx.reflSize : (S.planarMode === 'on' ? 160 : 0);
    const activeEvery = pGfx.reflEvery > 0 ? pGfx.reflEvery : 4;
    if (!reflEnabled || !activeSize) {
      if (ou) ou.uPlanarStrength.value = 0;
      if (pu) pu.uPlanarStrength.value = 0;
      if (fu) fu.uPlanarStrength.value = 0;
      if (gu) gu.uPlanarStrength.value = 0;
      if (mu) mu.uPlanarStrength.value = 0;
      return;
    }
    if (reflSizeCur !== activeSize) setPlanarReflSize(activeSize);

    // Choose single most prominent visible planar surface (5-surface mirror selector!)
    const cx = cam.position.x, cy = cam.position.y, cz = cam.position.z;
    const dGrove = Math.hypot(cx - 132.5, cz - 68.0);
    const dPlaza = Math.hypot(cx, cz - 16.5);
    const dPond = Math.hypot(cx + 46, cz - 46);
    const dFount = Math.hypot(cx, cz - 6.5);
    let target = 'ocean', planeY = -0.35;
    if (dGrove < 62) { target = 'grove'; planeY = 0.056; }
    else if (dFount < 16 && dFount < dPlaza) { target = 'fountain'; planeY = 0.97; }
    else if (dPlaza < 58) { target = 'plaza'; planeY = 0.062; }
    else if (dPond < 72 && cz < 155) { target = 'pond'; planeY = 0.41; }
    else if (dFount < 68 && cz < 155) { target = 'fountain'; planeY = 0.97; }
    else { target = 'ocean'; planeY = -0.35; }

    if (cy <= planeY + 0.12) {
      if (ou) ou.uPlanarStrength.value = 0;
      if (pu) pu.uPlanarStrength.value = 0;
      if (fu) fu.uPlanarStrength.value = 0;
      if (gu) gu.uPlanarStrength.value = 0;
      if (mu) mu.uPlanarStrength.value = 0;
      return;
    }

    // Throttle reflection re-render for silky mobile FPS; always update shader matrix
    const shouldRender = (activeEvery <= 1) || (frameCount % activeEvery === 0);
    cam.getWorldDirection(_camDir);
    reflCam.fov = cam.fov;
    reflCam.aspect = cam.aspect;
    reflCam.near = Math.max(0.5, cam.near);
    reflCam.far = cam.far;
    reflCam.position.set(cx, 2 * planeY - cy, cz);
    reflCam.up.set(0, 1, 0);
    reflCam.lookAt(cx + _camDir.x * 24, 2 * planeY - (cy + _camDir.y * 24), cz + _camDir.z * 24);
    reflCam.updateProjectionMatrix();
    reflCam.updateMatrixWorld(true);
    _reflMatrix.copy(_reflBias).multiply(reflCam.projectionMatrix).multiply(reflCam.matrixWorldInverse);

    if (shouldRender) {
      const prevOcean = W.oceanWater ? W.oceanWater.visible : false;
      const prevPond = W.pondWater ? W.pondWater.visible : false;
      const prevFount = W.fountainWater ? W.fountainWater.visible : false;
      const prevGrove = procWorld && procWorld.groveMirror ? procWorld.groveMirror.visible : false;
      const prevPlaza = procWorld && procWorld.plazaMirror ? procWorld.plazaMirror.visible : false;
      const prevFoam = W.seaFoamMesh ? W.seaFoamMesh.visible : false;
      const prevSh = renderer.shadowMap.autoUpdate;
      try {
        if (W.oceanWater) W.oceanWater.visible = false;
        if (W.pondWater) W.pondWater.visible = false;
        if (W.fountainWater) W.fountainWater.visible = false;
        if (procWorld && procWorld.groveMirror) procWorld.groveMirror.visible = false;
        if (procWorld && procWorld.plazaMirror) procWorld.plazaMirror.visible = false;
        if (W.seaFoamMesh) W.seaFoamMesh.visible = false;
        if (W.volFogMeshes) for (let i = 0; i < W.volFogMeshes.length; i++) W.volFogMeshes[i].visible = false;
        renderer.shadowMap.autoUpdate = false;

        renderer.setRenderTarget(reflRT);
        renderer.clear();
        renderer.render(scene, reflCam);
        renderer.setRenderTarget(null);
      } catch (reflErr) {
        console.warn('Planar reflection disabled after error:', reflErr);
        pGfx.planar = false;
        S.planarMode = 'off';
        renderer.setRenderTarget(null);
      } finally {
        renderer.shadowMap.autoUpdate = prevSh;
        if (W.oceanWater) W.oceanWater.visible = prevOcean;
        if (W.pondWater) W.pondWater.visible = prevPond;
        if (W.fountainWater) W.fountainWater.visible = prevFount;
        if (procWorld && procWorld.groveMirror) procWorld.groveMirror.visible = prevGrove;
        if (procWorld && procWorld.plazaMirror) procWorld.plazaMirror.visible = prevPlaza;
        if (W.seaFoamMesh) W.seaFoamMesh.visible = prevFoam;
        if (W.volFogMeshes) for (let i = 0; i < W.volFogMeshes.length; i++) W.volFogMeshes[i].visible = true;
      }
    }

    if (ou) {
      ou.uPlanarTex.value = reflRT.texture;
      ou.uPlanarMatrix.value.copy(_reflMatrix);
      ou.uPlanarStrength.value = target === 'ocean' ? 0.85 : 0.0;
    }
    if (pu) {
      pu.uPlanarTex.value = reflRT.texture;
      pu.uPlanarMatrix.value.copy(_reflMatrix);
      pu.uPlanarStrength.value = target === 'pond' ? 0.92 : 0.0;
    }
    if (fu) {
      fu.uPlanarTex.value = reflRT.texture;
      fu.uPlanarMatrix.value.copy(_reflMatrix);
      fu.uPlanarStrength.value = target === 'fountain' ? 0.90 : 0.0;
    }
    if (gu) {
      gu.uPlanarTex.value = reflRT.texture;
      gu.uPlanarMatrix.value.copy(_reflMatrix);
      gu.uPlanarStrength.value = target === 'grove' ? 0.88 : 0.0;
      gu.uFogColor.value.copy(scene.fog.color);
      gu.uFogDensity.value = scene.fog.density;
    }
    if (mu) {
      mu.uPlanarTex.value = reflRT.texture;
      mu.uPlanarMatrix.value.copy(_reflMatrix);
      mu.uPlanarStrength.value = target === 'plaza' ? 0.86 : 0.0;
      mu.uFogColor.value.copy(scene.fog.color);
      mu.uFogDensity.value = scene.fog.density;
    }
  }

  // --- Game State (preserves existing save key & progress! Starts in Grove St Cul-de-Sac!) ---
  const SAVE_KEY = 'dhool-nagar-sa-v2';
  const S = {
    x: 146, z: 77.2, y: 0.08, vy: 0,
    face: Math.PI, speed: 0,
    hp: 100, maxHp: 100,
    armor: 60, maxArmor: 100,
    stamina: 100, maxStamina: 100, exhausted: false,
    respect: 5, driveSkill: 10, flySkill: 0,
    radioStation: 0, parachuting: false,
    coyoteT: 0, jumpBufT: 0, landSquash: 0,
    turnLean: 0,
    money: 250,
    wanted: 0, wantedTimer: 0,
    weaponIdx: 4, ammo: [999, 36, 14, 60, 999, 999, 24],
    drivingCar: null,
    time: 16.4,
    timeMode: 'auto',      // auto | dawn | day | sunset | night
    weatherMode: 'auto',   // auto | clear | fog | rain
    weatherTimer: 65,
    rainIntensity: 0,
    fogIntensity: 0,
    lightningFlash: 0,
    thunderTimer: 12,
    lightsOn: true,
    muted: false,
    missionIdx: 0, missionKills: 0,
    camMode: 0,
    camSens: 1.0,
    graphics: 'medium',
    planarMode: 'auto',
    ssrMode: 'auto',
    gfx139On: true,
    procWorldOn: true,
    showSkeletons: false
  };

  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (saved) {
      if (typeof saved.money === 'number') S.money = saved.money;
      if (Array.isArray(saved.ammo)) {
        for (let i = 0; i < Math.min(saved.ammo.length, S.ammo.length); i++) S.ammo[i] = saved.ammo[i];
      }
      if (typeof saved.missionIdx === 'number') S.missionIdx = saved.missionIdx;
      S.muted = !!saved.muted;
      // One-time v13.2 migration -> silky-smooth zero-stutter 'medium'!
      if (saved.perfVer >= 5 && saved.graphics && GFX_PRESETS[saved.graphics]) S.graphics = saved.graphics;
      else S.graphics = 'medium';
      if (typeof saved.camSens === 'number') S.camSens = Math.max(0.4, Math.min(2.2, saved.camSens));
      if (saved.weatherMode) S.weatherMode = saved.weatherMode;
      if (saved.timeMode) S.timeMode = saved.timeMode;
      if (typeof saved.respect === 'number') S.respect = Math.min(100, Math.max(0, saved.respect));
      if (typeof saved.driveSkill === 'number') S.driveSkill = Math.min(100, Math.max(0, saved.driveSkill));
      if (typeof saved.flySkill === 'number') S.flySkill = Math.min(100, Math.max(0, saved.flySkill));
      if (typeof saved.radioStation === 'number') S.radioStation = saved.radioStation % 4;
      if (typeof saved.camMode === 'number') CamCtrl.state.mode = S.camMode = saved.camMode % 5;
      if (typeof saved.outfit === 'string') S.savedOutfit = saved.outfit;
      if (saved.planarMode === 'auto' || saved.planarMode === 'on' || saved.planarMode === 'off') S.planarMode = saved.planarMode;
      if (saved.ssrMode === 'auto' || saved.ssrMode === 'on' || saved.ssrMode === 'off') S.ssrMode = saved.ssrMode;
      if (typeof saved.gfx139On === 'boolean') S.gfx139On = saved.gfx139On;
      if (typeof saved.procWorldOn === 'boolean') S.procWorldOn = saved.procWorldOn;
    }
  } catch (_) {}
  Aud.setMuted(S.muted);
  CamCtrl.setSensitivity(S.camSens);

  function saveGame() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        money: S.money, ammo: S.ammo, missionIdx: S.missionIdx, muted: S.muted,
        graphics: S.graphics, perfVer: 5, camSens: S.camSens, weatherMode: S.weatherMode,
        timeMode: S.timeMode, camMode: CamCtrl.state.mode,
        respect: S.respect, driveSkill: S.driveSkill, flySkill: S.flySkill,
        radioStation: S.radioStation, outfit: (typeof activeOutfit === 'string' ? activeOutfit : 'warrior'),
        planarMode: S.planarMode, ssrMode: S.ssrMode, gfx139On: S.gfx139On, procWorldOn: S.procWorldOn
      }));
    } catch (_) {}
  }

  function applyGraphics(level) {
    if (level === 'ultra' && !Post.supportsUltra) {
      level = 'high';
      if (started) showMsg('Ultra GPU support nahi mila — HIGH enabled', 2.0);
    }
    if (!GFX_PRESETS[level]) level = 'medium';
    S.graphics = level;
    adaptiveScale = 1.0;
    const p = GFX_PRESETS[level];
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, p.pixelRatio));
    renderer.shadowMap.enabled = p.shadows;
    sun.castShadow = p.shadows;
    if (p.shadows && sun.shadow.mapSize.x !== p.shadowSize) {
      sun.shadow.mapSize.set(p.shadowSize, p.shadowSize);
      if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    }
    renderer.shadowMap.needsUpdate = true;
    cam.far = p.far;
    cam.updateProjectionMatrix();
    scene.environment = p.env ? envMap : null;
    Ent.setVehicleClearcoat(p.clearcoat);
    W.grassMesh.visible = p.grass;
    if (W.volFogMeshes) {
      for (let i = 0; i < W.volFogMeshes.length; i++) W.volFogMeshes[i].visible = !!p.volFog;
    }
    if (!(S.planarMode === 'on' || (S.planarMode !== 'off' && p.planar))) updatePlanarReflection(p, 0);
    Tex.setAnisotropy(p.aniso);
    if (window.GaonAssets && window.GaonAssets.setAnisotropy) window.GaonAssets.setAnisotropy(p.aniso);
    Post.setMode(p.post, p.bloom, p.sharpen);
    const ssrOn = (S.ssrMode === 'on') || (S.ssrMode !== 'off' && p.ssr);
    if (Post.setSSR) Post.setSSR(ssrOn, p.ssrSteps || 10, p.ssrStrength || 0.44);
    Post.resize(window.innerWidth, window.innerHeight);
    updateSettingsUI();
    saveGame();
  }

  // Hero: iconic GTA San Andreas CJ-style character (white ribbed tank top, baggy blue denim, fade, sneakers, chain!)
  const hero = Ent.createPerson(scene, { isCJ: true, beard: true, showWeapons: true });
  Ent.setPersonWeapon(hero, WEAPONS[S.weaponIdx].id);

  // v13.8 Procedural Geometry Engine + Wet-Asphalt / Marble Plaza Planar Mirrors
  if (window.GaonProcWorld && window.GaonProcWorld.buildProceduralCity) {
    procWorld = window.GaonProcWorld.buildProceduralCity(scene, surfaceInfo, W.ramps);
    procWorld.setEnabled(S.procWorldOn !== false);
  }

  // v13.9 PBR Displacement Maps + Reynolds Boids Flock/Koi + GPU THREE.Points Particle System
  let gfx139 = null;
  if (window.GaonGfx139 && window.GaonGfx139.buildGfx139) {
    gfx139 = window.GaonGfx139.buildGfx139(scene, surfaceInfo, W.ramps, { BEACH_Z, WATER_Z });
    gfx139.setEnabled(S.gfx139On !== false);
  }

  // Load REAL Downtown City MegaKit 3D skyscrapers + street props asynchronously!
  if (World.loadRealCityPack) {
    World.loadRealCityPack(scene, W).then((ok) => {
      if (ok && started) showMsg('Downtown 3D City Loaded!', 2.0);
    });
  }

  // Soft grounded contact shadow under hero (1 draw call — GTA SA crisp look, zero shadow acne!)
  const _charBlobGeo = new T.PlaneGeometry(1.15, 1.15);
  _charBlobGeo.rotateX(-Math.PI / 2);
  const _charBlobMat = new T.MeshBasicMaterial({ map: Tex.contactShadow(), transparent: true, depthWrite: false, opacity: 0.72 });
  const heroBlob = new T.Mesh(_charBlobGeo, _charBlobMat);
  heroBlob.position.y = 0.04;
  hero.g.add(heroBlob);

  // Real 65-Bone Rigged Modular Character Outfits + v13.1 Full 12-Hero Avengers Squad!
  const HERO_PACK_KEYS = ['scarlet', 'mystic', 'emerald', 'titan', 'webhero', 'thunder', 'techfly', 'shieldcap', 'panther', 'archer', 'widow', 'vision'];
  const outfits = {
    rigged: null,
    warrior: null, cyborg: null, skeleton: null, claret: null, rider: null, sniper: null, ninja: null, police: null,
    scarlet: null, mystic: null, emerald: null, titan: null, webhero: null, thunder: null, techfly: null, shieldcap: null,
    panther: null, archer: null, widow: null, vision: null,
    cj: null, peasant: null, ranger: null
  };
  let activeOutfit = 'cj';
  let swordSwingT = 0;
  const _qTmp = new T.Quaternion();
  const _eTmp = new T.Euler();

  if (window.GaonEpic) {
    outfits.warrior = window.GaonEpic.buildWarriorRig();
    outfits.cyborg = window.GaonEpic.buildCyborgRig();
    outfits.skeleton = window.GaonEpic.buildSkeletonAssassinRig();
    outfits.claret = window.GaonEpic.buildClaretAssassinRig();
    outfits.rider = window.GaonEpic.buildGhostRiderRig();
    outfits.sniper = window.GaonEpic.buildTacticalSniperRig();
    outfits.ninja = window.GaonEpic.buildCyberNinjaRig();
    outfits.police = window.GaonEpic.buildTacticalPoliceRig();
    for (const ek of ['warrior', 'cyborg', 'skeleton', 'claret', 'rider', 'sniper', 'ninja', 'police']) {
      outfits[ek].root = outfits[ek].g;
      outfits[ek].root.visible = false;
      hero.g.add(outfits[ek].root);
    }
    activeOutfit = 'warrior';
    hero.torso.visible = false;
    outfits.warrior.root.visible = true;
  }
  if (window.GaonHeroes) {
    const H = window.GaonHeroes;
    outfits.scarlet   = H.buildScarletRig();
    outfits.mystic    = H.buildMysticRig();
    outfits.emerald   = H.buildEmeraldRig();
    outfits.titan     = H.buildTitanRig();
    outfits.webhero   = H.buildWebHeroRig();
    outfits.thunder   = H.buildThunderRig();
    outfits.techfly   = H.buildTechFlyRig();
    outfits.shieldcap = H.buildShieldCapRig();
    outfits.panther   = H.buildPantherRig();
    outfits.archer    = H.buildArcherRig();
    outfits.widow     = H.buildWidowRig();
    outfits.vision    = H.buildVisionRig();
    for (const hk of HERO_PACK_KEYS) {
      outfits[hk].root = outfits[hk].g;
      outfits[hk].root.visible = false;
      hero.g.add(outfits[hk].root);
    }
  }

  // v13.8 True 13-Bone THREE.SkinnedMesh Rigged Hero + Live Patrolling Skinned Squad!
  let riggedSquad = [];
  if (window.GaonRigged) {
    const rHero = window.GaonRigged.createSkinnedCharacter('hero', { castShadow: true });
    rHero.root.visible = false;
    hero.g.add(rHero.root);
    scene.add(rHero.helper);
    outfits.rigged = rHero;
    riggedSquad = window.GaonRigged.spawnRiggedSquad(scene, surfaceInfo, W.ramps);
  }

  // Live Avengers-inspired Hero Squad guarding Central Chowk Plaza right at start!
  const avengerSquad = [];
  if (window.GaonHeroes) {
    const H = window.GaonHeroes;
    const squadSpecs = [
      { key: 'techfly',   fn: H.buildTechFlyRig,   x: -6.4, z:  9.6, ry:  0.42 },
      { key: 'shieldcap', fn: H.buildShieldCapRig, x:  6.4, z:  9.6, ry: -0.42 },
      { key: 'panther',   fn: H.buildPantherRig,   x: -8.6, z:  5.2, ry:  0.95 },
      { key: 'widow',     fn: H.buildWidowRig,     x:  8.6, z:  5.2, ry: -0.95 },
      { key: 'thunder',   fn: H.buildThunderRig,   x: -7.8, z:  0.2, ry:  1.15 },
      { key: 'titan',     fn: H.buildTitanRig,     x:  7.8, z:  0.2, ry: -1.15 },
      { key: 'archer',    fn: H.buildArcherRig,    x: -6.8, z: -5.2, ry:  0.60 },
      { key: 'vision',    fn: H.buildVisionRig,    x:  6.8, z: -5.2, ry: -0.60 }
    ];
    for (const sp of squadSpecs) {
      const rig = sp.fn();
      rig.g.position.set(sp.x, 0.28, sp.z);
      rig.g.rotation.y = sp.ry;
      scene.add(rig.g);
      avengerSquad.push({ rig, x: sp.x, z: sp.z, baseRy: sp.ry });
    }
  }

  function attachCJHeadToRig(rig, key) {
    // Only attach custom sculpted CJ head on Male_Peasant (no built-in head)!
    // Male_Ranger already ships with its own sculpted hooded head/cowl.
    if (key === 'ranger') return;
    const headBone = rig.bonesByName && rig.bonesByName.Head;
    if (!headBone) return;
    const hGrp = new T.Group();
    const skinM = new T.MeshStandardMaterial({ color: 0x6b432b, roughness: 0.48, emissive: new T.Color(0x523420), emissiveIntensity: 0.14 });
    const faceM = new T.MeshStandardMaterial({ map: Tex.cjFace(0x6b432b, true), roughness: 0.46, emissive: new T.Color(0x523420), emissiveIntensity: 0.15 });
    const hairM = new T.MeshStandardMaterial({ color: 0x130e0b, roughness: 0.84 });
    if (Ent.buildDetailedHead) {
      const lids = Ent.buildDetailedHead(hGrp, skinM, faceM, hairM, true, true);
      hGrp.scale.setScalar(0.95);
      if (hero.eyelids) hero.eyelids = hero.eyelids.concat(lids);
    }
    rig.root.updateMatrixWorld(true);
    const restWorldQ = new T.Quaternion();
    headBone.getWorldQuaternion(restWorldQ);
    hGrp.quaternion.copy(restWorldQ).invert();
    hGrp.position.set(0, 0.088, 0.015);
    headBone.add(hGrp);
  }

  const ALL_OUTFIT_KEYS = ['rigged', 'warrior', 'cyborg', 'skeleton', 'claret', 'rider', 'sniper', 'ninja', 'police', 'scarlet', 'mystic', 'emerald', 'titan', 'webhero', 'thunder', 'techfly', 'shieldcap', 'panther', 'archer', 'widow', 'vision', 'peasant', 'ranger'];
  function syncActiveOutfitVisibility() {
    const isCJ = activeOutfit === 'cj';
    if (hero && hero.torso) hero.torso.visible = isCJ;
    for (let i = 0; i < ALL_OUTFIT_KEYS.length; i++) {
      const k = ALL_OUTFIT_KEYS[i];
      if (outfits[k] && outfits[k].root) outfits[k].root.visible = (k === activeOutfit);
    }
    if (outfits.rigged && outfits.rigged.helper) {
      outfits.rigged.helper.visible = !!(S.showSkeletons && activeOutfit === 'rigged');
    }
    // Keep weapon prop synced to the active outfit immediately!
    if (typeof updateWeaponHUD === 'function' && WEAPONS && WEAPONS[S.weaponIdx]) {
      const wid = WEAPONS[S.weaponIdx].id;
      if (outfits.warrior && outfits.warrior.sigWeapon) outfits.warrior.sigWeapon.visible = (wid === 'longsword' || wid === 'fist');
      if (outfits.claret && outfits.claret.sigWeapon) outfits.claret.sigWeapon.visible = (wid === 'longsword' || wid === 'fist');
      if (outfits.cyborg && outfits.cyborg.sigWeapon) outfits.cyborg.sigWeapon.visible = (wid === 'longsword');
      if (outfits.sniper && outfits.sniper.sigWeapon) outfits.sniper.sigWeapon.visible = (wid === 'sniper' || wid === 'rifle' || wid === 'fist');
    }
  }

  function applyOutfit(name) {
    if (!outfits[name] && name !== 'cj') {
      if (started) showMsg(`Loading ${name.toUpperCase()} 3D...`, 1.4);
      loadOutfitModel(name).then((ok) => { if (ok) applyOutfit(name); });
      return;
    }
    activeOutfit = name;
    if (name === 'sniper' && WEAPONS[6]) S.weaponIdx = 6;
    else if ((name === 'ninja' || name === 'skeleton') && WEAPONS[5]) S.weaponIdx = 5;
    else if ((name === 'warrior' || name === 'claret') && WEAPONS[4]) S.weaponIdx = 4;
    if (typeof updateWeaponHUD === 'function' && WEAPONS && WEAPONS[S.weaponIdx]) updateWeaponHUD();
    syncActiveOutfitVisibility();
    if (S.drivingCar && Ent.setDriverOutfit) Ent.setDriverOutfit(S.drivingCar, activeOutfit);
    document.querySelectorAll('[data-outfit]').forEach((b) => b.classList.toggle('sel', b.dataset.outfit === activeOutfit));
    saveGame();
    if (started) showMsg(`Hero: ${name.toUpperCase()}`, 1.4);
  }
  if (S.savedOutfit && (S.savedOutfit === 'cj' || outfits[S.savedOutfit])) {
    activeOutfit = S.savedOutfit;
    syncActiveOutfitVisibility();
  }

  // Sleek floating HERO quick-swap button so player can switch all Epic Heroes anytime!
  (function addHeroCycleBtn() {
    const order = ['rigged', 'techfly', 'shieldcap', 'thunder', 'titan', 'panther', 'widow', 'archer', 'vision', 'webhero', 'scarlet', 'mystic', 'emerald', 'warrior', 'sniper', 'ninja', 'police', 'rider', 'claret', 'cyborg', 'skeleton', 'cj'];
    const btn = document.createElement('button');
    btn.id = 'heroSwapBtn';
    btn.type = 'button';
    btn.textContent = '⚔ HERO';
    btn.style.cssText = 'position:fixed;right:calc(14px + env(safe-area-inset-right));top:calc(132px + env(safe-area-inset-top));padding:6px 12px;border-radius:99px;background:rgba(15,23,42,0.88);border:1.5px solid #e2b64b;color:#fde68a;font:800 11px/1 system-ui,sans-serif;letter-spacing:0.6px;z-index:16;cursor:pointer;box-shadow:0 3px 12px rgba(0,0,0,0.5);';
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = Math.max(0, order.indexOf(activeOutfit));
      const next = order[(idx + 1) % order.length];
      applyOutfit(next);
      if (next === 'warrior' || next === 'claret') { S.weaponIdx = 4; updateWeaponHUD(); }
      else if (next === 'skeleton' || next === 'ninja') { S.weaponIdx = 5; updateWeaponHUD(); }
      else if (next === 'sniper') { S.weaponIdx = 6; updateWeaponHUD(); }
    });
    document.body.appendChild(btn);
  })();

  async function loadOutfitModel(key) {
    if (outfits[key] || !window.GaonAssets) return !!outfits[key];
    const url = key === 'peasant' ? 'models/char/Male_Peasant.gltf' : 'models/char/Male_Ranger.gltf';
    try {
      const rig = await window.GaonAssets.loadGLTF(url, { castShadow: true, receiveShadow: true });
      rig.root.visible = false;
      rig.phase = 0;
      // Attach crisp CJ head only on Peasant (bare neck) — Ranger already ships with hooded head!
      attachCJHeadToRig(rig, key);
      hero.g.add(rig.root);
      outfits[key] = rig;
      console.log('Loaded 3D outfit:', key, 'bones:', Object.keys(rig.bonesByName).length);
      return true;
    } catch (e) {
      console.warn('Outfit load failed:', key, e);
      return false;
    }
  }

  function animateRiggedOutfit(rig, speed, dt, now, moving, airborne) {
    if (!rig || !rig.bonesByName) return;
    const b = rig.bonesByName, rq = rig.restQuats;
    const blend = 1 - Math.exp(-14 * dt);
    const targetQ = (name, rx, ry, rz) => {
      if (!b[name] || !rq[name]) return;
      _eTmp.set(rx, ry, rz);
      _qTmp.copy(rq[name]).multiply(new T.Quaternion().setFromEuler(_eTmp));
      b[name].quaternion.slerp(_qTmp, blend);
    };
    if (moving && speed > 0.2 && !airborne) {
      const sprint = speed > 6.0;
      rig.phase += speed * dt * (sprint ? 2.3 : 2.0);
      const amp = Math.min(sprint ? 0.85 : 0.62, 0.22 + speed * 0.075);
      const s = Math.sin(rig.phase) * amp;
      targetQ('thigh_l', s, 0, 0);
      targetQ('thigh_r', -s, 0, 0);
      targetQ('calf_l', Math.max(0.05, Math.sin(rig.phase + 0.85) * amp * 0.85), 0, 0);
      targetQ('calf_r', Math.max(0.05, Math.sin(rig.phase + Math.PI + 0.85) * amp * 0.85), 0, 0);
      targetQ('upperarm_l', -s * 0.72, 0, 0);
      targetQ('upperarm_r', s * 0.72, 0, 0);
      targetQ('lowerarm_l', -(sprint ? 0.85 : 0.35), 0, 0);
      targetQ('lowerarm_r', -(sprint ? 0.85 : 0.35), 0, 0);
      targetQ('spine_02', 0.08, Math.sin(rig.phase) * 0.09, 0);
      rig.root.position.y += (Math.abs(Math.sin(rig.phase)) * 0.05 - rig.root.position.y) * blend;
    } else if (airborne) {
      targetQ('thigh_l', -0.45, 0, 0); targetQ('thigh_r', 0.3, 0, 0);
      targetQ('calf_l', 0.45, 0, 0); targetQ('calf_r', 0.18, 0, 0);
      targetQ('upperarm_l', -0.5, 0, 0); targetQ('upperarm_r', -0.4, 0, 0);
    } else {
      targetQ('thigh_l', 0, 0, 0); targetQ('thigh_r', 0, 0, 0);
      targetQ('calf_l', 0, 0, 0); targetQ('calf_r', 0, 0, 0);
      targetQ('upperarm_l', 0, 0, -0.05); targetQ('upperarm_r', 0, 0, 0.05);
      targetQ('lowerarm_l', -0.15, 0, 0); targetQ('lowerarm_r', -0.15, 0, 0);
      targetQ('spine_02', 0, Math.sin(now * 0.7) * 0.04, 0);
      rig.root.position.y += (Math.sin(now * 2.1) * 0.01 - rig.root.position.y) * blend;
    }
  }

  // --- Vehicles ---
  const vehicles = [];
  function spawnVehicle(type, x, z, a, opts = {}) {
    const mesh = Ent.createVehicle(scene, type, opts.colorHex ?? null);
    const car = {
      id: vehicles.length, type, mesh, spec: mesh.spec,
      x, z, a, targetA: a, turning: false, y: surfaceInfo(x, z, W.ramps).y,
      v: 0, latV: 0, vy: 0, dx: 0, dz: 0,
      suspY: 0, suspVy: 0,
      hp: mesh.spec.maxHp, maxHp: mesh.spec.maxHp,
      steerAngle: 0,
      ai: !!opts.ai, isPolice: !!mesh.spec.isPolice, hasDriver: !!opts.ai,
      destroyed: false, respawnT: 0, smokeT: 0,
      homeX: x, homeZ: z, homeA: a, isParked: !opts.ai,
      lastTurnX: -999, lastTurnZ: -999
    };
    mesh.root.position.set(x, car.y, z);
    mesh.root.rotation.y = a;
    if (mesh.driverHead) mesh.driverHead.visible = car.hasDriver;
    vehicles.push(car);
    return car;
  }

  // Parked iconic Indian fleet right near spawn & across all 3 Map Parts!
  // v10.0 EPIC HERO VEHICLES parked right in front of spawn plaza!
  spawnVehicle('monster',  5.8, 12.2, -Math.PI * 0.72);                     // Lifted Rusty Monster Muscle Car!
  spawnVehicle('tanker',  -7.5, 11.4,  Math.PI * 0.78);                     // Rusty 6x6 Spiked War Tanker Truck!
  spawnVehicle('monster', 214,  182,  -Math.PI / 2);                        // Village Monster Muscle!
  spawnVehicle('tanker', -208,  172,   Math.PI / 2);                        // Industrial War Tanker!
  spawnVehicle('monster', RUNWAY_X + 28, 2, -Math.PI * 0.5);                // Airport Beast Monster!
  spawnVehicle('taxi',    -4.5, 20.5, 0);                                   // Classic Kaali-Peeli Premier Taxi!
  spawnVehicle('taxi',    12.5, 19.8, Math.PI);                             // 2nd Kaali-Peeli Taxi!
  spawnVehicle('sports',   8,   20.5, -Math.PI / 2, { colorHex: 0x8a1e20 });
  spawnVehicle('auto',    -9,   20.5,  Math.PI / 2);
  spawnVehicle('bike',     2.0, 17.5,  Math.PI * 0.48, { colorHex: 0xa62020 }); // Chowk Red Bullet!
  spawnVehicle('bus',    -12,   28.2,  Math.PI / 2,  { colorHex: 0xb8382c });
  spawnVehicle('jeep',   -30,   10,    0,            { colorHex: 0x3b483d });
  spawnVehicle('sedan',   19,  -32,    Math.PI,      { colorHex: 0x9c958c });
  spawnVehicle('police', -13,  -34,    0);
  // Extra parked cars in NE Parking Lot + ALL India City districts!
  spawnVehicle('sedan',   42.4, -36,  0,            { colorHex: 0x344354 });
  spawnVehicle('jeep',    49.6, -36,  Math.PI,      { colorHex: 0x5c4c40 });
  spawnVehicle('truck', -214,  160,  Math.PI / 2,   { colorHex: 0xd48e24 }); // Industrial Mandi Truck!
  spawnVehicle('bike',   210,  178,  Math.PI / 2,   { colorHex: 0x2a4d34 }); // Village Bike!
  spawnVehicle('bus',      8, -180,  Math.PI / 2,   { colorHex: 0xb8382c }); // Railway Station Bus!
  // Grove Street Cul-de-Sac iconic GTA San Andreas start rides!
  spawnVehicle('sports',  139.0, 74.2, -0.78,           { colorHex: 0x266634 }); // Grove Green GT Muscle!
  spawnVehicle('sedan',   153.2, 61.8, -Math.PI * 0.65, { colorHex: 0x317042 }); // Grove Green Greenwood Sedan!
  spawnVehicle('bike',    148.2, 76.8,  Math.PI * 0.48, { colorHex: 0xa62020 }); // Iconic Red Bullet right beside CJ!
  spawnVehicle('jeep',    155.8, 74.2,  Math.PI * 0.55, { colorHex: 0x2c5234 }); // CJ Driveway Green SUV!
  // India Airport hangars & runway — REAL FLYABLE AIRPLANES!
  spawnVehicle('plane',  RUNWAY_X, -20, 0, { colorHex: 0xf2ede2 }); // Ready on Runway 01 for takeoff!
  spawnVehicle('plane',  ISLAND_X - 4, ISLAND_Z - 48, Math.PI, { colorHex: 0xe6f0fa }); // Palm Island flyable plane!
  spawnVehicle('sports', RUNWAY_X + 20,  -14,  Math.PI, { colorHex: 0x1e4a7c });
  spawnVehicle('jeep',   RUNWAY_X + 20,   14,  0,       { colorHex: 0xc49c36 });
  // Marine Beach boardwalk & pier entry
  spawnVehicle('jeep',     24,  BEACH_Z + 5,  Math.PI / 2,  { colorHex: 0xc9a038 });
  spawnVehicle('bike',    -16,  BEACH_Z + 5, -Math.PI / 2,  { colorHex: 0x8f2222 });
  // Surat Diamond Bourse & Stadium
  spawnVehicle('sports',  196,  -12,  0,            { colorHex: 0x8f2222 });
  spawnVehicle('police',  -46,  -78,  Math.PI / 2);
  spawnVehicle('sedan',   142,    6,  Math.PI / 2,  { colorHex: 0x4b5563 });
  // NEW Expansion Vehicles: Resort Island, Lonavala Fort, Port Docks, Cyber Hub & Dhaba!
  spawnVehicle('sports', ISLAND_X + 18, ISLAND_Z - 32, Math.PI / 2, { colorHex: 0xe6e6e2 });
  spawnVehicle('jeep',   ISLAND_X - 18, ISLAND_Z + 18, 0,           { colorHex: 0xc99c28 });
  spawnVehicle('jeep',     0, -504,  0,             { colorHex: 0x266634 }); // Fort Jeep!
  spawnVehicle('truck', -454,  164,  Math.PI / 2,   { colorHex: 0x1f5f96 }); // Port Truck!
  spawnVehicle('sports', 450,  -20, -Math.PI / 2,   { colorHex: 0x16191e }); // Cyber Hub GT!
  spawnVehicle('bike',   460,  168,  Math.PI / 2,   { colorHex: 0x8f2222 }); // Dhaba Bullet!
  // v9.5 Kaveri Suburbs, Malabar Luxury Hills, Downtown BKC & Marina Fleet!
  spawnVehicle('sports', 640, -296,  0,             { colorHex: 0x0f766e }); // Kaveri Customs GT!
  spawnVehicle('jeep',   590, -330,  Math.PI / 2,   { colorHex: 0xe2e8f0 }); // Kaveri Suburb SUV!
  spawnVehicle('sedan',  660, -330, -Math.PI / 2,   { colorHex: 0x1e293b }); // Kaveri Sedan!
  spawnVehicle('sports',-596, -540,  0,             { colorHex: 0xf4f0e8 }); // Malabar Mansion Supercar!
  spawnVehicle('jeep',  -440, -540,  Math.PI,       { colorHex: 0x111827 }); // Malabar Black SUV!
  spawnVehicle('sports',-640, -296,  0,             { colorHex: 0xb91c1c }); // Malabar Garage GT!
  spawnVehicle('sedan',  146, -138,  Math.PI / 2,   { colorHex: 0x475569 }); // Maze BKC Executive!
  spawnVehicle('bike',   -34,  256,  Math.PI / 2,   { colorHex: 0x0284c7 }); // Marina Yacht Club Bullet!

  // 20 AI Traffic Vehicles across Mumbai, Surat & highways (including Buses, Trucks & Bikes!)
  const trafficSpawns = [
    ['taxi',   -24, -18,  0,            null],
    ['taxi',    24, -12,  Math.PI,      null],
    ['bus',      0,-168,  Math.PI / 2,  0xdba81c], // Yellow mini/school bus like ref photo!
    ['sedan',  -68, -42,  0,            0x8e9296],
    ['auto',    24,  48,  Math.PI,      null],
    ['jeep',   -42,  24,  Math.PI / 2,  0x2c3c4c],
    ['sedan',   42, -24, -Math.PI / 2,  0x5e2824],
    ['auto',    68, -10,  Math.PI,      null],
    ['sports', -10, -68,  Math.PI / 2,  0x9e7122],
    ['police',  68,  34,  0,            null],
    ['bike',   -24,  52,  0,            0x1d2633],
    ['bus',    -68,  72,  0,            0xb8382c],
    ['truck',   68, -74,  Math.PI,      0xd48e24],
    ['sedan', -116, -50,  0,            0x3c5266],
    ['auto',   116,  42,  Math.PI,      null],
    ['jeep',   -48, 116,  Math.PI / 2,  0x4f5a44],
    ['sedan',   52, 116, -Math.PI / 2,  0x7a3832],
    ['sports',  12,-116,  Math.PI / 2,  0x1f5f7a],
    ['police',-116,  60,  0,            null],
    ['bike',   116, -80,  Math.PI,      0x6b2820],
    ['truck',  -84, 116, -Math.PI / 2,  0x2e6e48],
    ['bus',     84,-116,  Math.PI / 2,  0x1c4a7e],
    ['auto',    24, -52,  0,            null]
  ];
  // v9.6 Extra AI Traffic cruising Grand Freeway, Downtown BKC, Kaveri Suburbs & Malabar Hills!
  const freewayTraffic = [
    ['sports', 146, -244,  Math.PI / 2, 0x0ea5e9],
    ['jeep',  -142, -244, -Math.PI / 2, 0x334155],
    ['sedan',  410, -244, -Math.PI / 2, 0xe2e8f0],
    ['truck', -320, -244,  Math.PI / 2, 0xb45309],
    ['bus',      0, -440,  Math.PI / 2, 0xdc2626],
    ['sports', 625, -380,  0,           0x10b981],
    ['sedan',  625, -120,  Math.PI,     0x475569],
    ['jeep',  -625, -240,  0,           0x1e293b],
    ['sports',-480, -440,  Math.PI / 2, 0xf8fafc],
    ['taxi',   320,  236, -Math.PI / 2, null],
    ['truck',  510,  -40,  Math.PI,     0x1d4ed8],
    ['police', 290, -180,  0,           null]
  ];
  for (const [tp, tx, tz, ta, col] of freewayTraffic) {
    spawnVehicle(tp, tx, tz, ta, { ai: true, colorHex: col });
  }
  for (const [tp, tx, tz, ta, col] of trafficSpawns) {
    spawnVehicle(tp, tx, tz, ta, { ai: true, colorHex: col });
  }

  // Persistent Rubber Tire Skid Marks Ring-Buffer (180 pooled decals — 0 GC alloc!)
  const SKID_MAX = 180;
  const skidGeo = new T.PlaneGeometry(0.32, 1.35);
  skidGeo.rotateX(-Math.PI / 2);
  const skidMat = new T.MeshBasicMaterial({ color: 0x101114, transparent: true, opacity: 0.56, depthWrite: false });
  const skidMeshes = [];
  for (let i = 0; i < SKID_MAX; i++) {
    const sm = new T.Mesh(skidGeo, skidMat);
    sm.visible = false;
    scene.add(sm);
    skidMeshes.push(sm);
  }
  let skidCur = 0;
  let skidTimer = 0;
  function spawnSkid(x, y, z, yaw) {
    const m = skidMeshes[skidCur];
    skidCur = (skidCur + 1) % SKID_MAX;
    m.position.set(x, y + 0.042, z);
    m.rotation.set(0, yaw, 0);
    m.visible = true;
  }

  // v10.1 Interstellar Armored Battleship & Crimson Dragons soaring/perched over Dhool Nagar!
  const skyShips = [];
  const dragons = [];
  if (window.GaonEpic) {
    skyShips.push(window.GaonEpic.buildInterstellarShip(scene, 0, 74, -145, 2.2));
    dragons.push(window.GaonEpic.buildCrimsonDragon(scene, 0, 34, -40, 2.0, true));     // Soaring Crimson Dragon!
    dragons.push(window.GaonEpic.buildCrimsonDragon(scene, -13.5, 0, 6.0, 1.35, false)); // Perched Dragon beside plaza!
  }

  // v10.3 Glowing Fantasy Crystal Trees & Lush Deciduous Green Trees!
  const fantasyTrees = [];
  const lushTrees = [];
  if (window.GaonEpic) {
    const fantSpots = [
      [-15.5, 11.5, 1.15],
      [-46,   46,   1.38],
      [  0, -496,   1.45],
      [112,  528,   1.42]
    ];
    for (const [fx, fz, fs] of fantSpots) {
      const ft = window.GaonEpic.buildFantasyTree(scene, fx, fz, surfaceInfo(fx, fz, W.ramps).y, fs);
      ft.x = fx; ft.z = fz;
      fantasyTrees.push(ft);
    }
    const lushSpots = [
      [15.8,  10.8, 1.15],
      [17.5,  -4.0, 1.05],
      [-16.5, -5.5, 1.12],
      [-38,   54,   1.22],
      [-56,   38,   1.28],
      [130.5, 58.0, 1.18],
      [161.2, 57.0, 1.12],
      [ 88,   48,   1.20]
    ];
    for (const [lx, lz, ls] of lushSpots) {
      const lt = window.GaonEpic.buildLushTree(scene, lx, lz, surfaceInfo(lx, lz, W.ramps).y, ls);
      lt.x = lx; lt.z = lz;
      lushTrees.push(lt);
    }
  }

  // v10.0 Winged Demon Gargoyle Skull Shrines flanking spawn plaza & iconic landmarks!
  const gargoyleShrines = [];
  if (window.GaonEpic) {
    const shrineSpots = [
      [-5.6,  6.2, 1.05,  0.35],
      [ 5.8,  6.2, 1.05, -0.35],
      [ 0.0, -172, 1.28,  0.0],
      [ 0.0, -492, 1.35,  0.0]
    ];
    for (const [gx, gz, gs, gyaw] of shrineSpots) {
      const gy = surfaceInfo(gx, gz, W.ramps).y;
      gargoyleShrines.push(window.GaonEpic.createGargoyleShrine(scene, gx, gz, gy, gs, gyaw));
    }
  }

  // --- Diverse Indian NPCs (Civilian M/F, Shopkeepers, Railway Passengers, Cops & Gundas!) ---
  const npcs = [];
  const SHIRTS = [0x2c6e91, 0xb8662a, 0x6c3d82, 0x24784d, 0xc98a22, 0xdfd8cc, 0x993026, 0xb82e68, 0xd87a1c, 0x1e7d74, 0x7c348c];
  const JACKETS = [null, 0x1e293b, 0x5c3424, 0x2a4538, 0x3b2c4e, null, 0x4b5563];
  const SKINS = [0x8c5c3e, 0xa4714f, 0xb8825e, 0x70452b, 0x966343];
  function spawnNPC(x, z, role = 'ped') {
    const isCop = role === 'cop', isGunda = role === 'gunda';
    const isWoman = role === 'ped' && (npcs.length % 3 === 1);
    const skin = SKINS[npcs.length % SKINS.length];
    let mesh, isEpicCop = false;
    if (isCop && window.GaonEpic && window.GaonEpic.buildTacticalPoliceRig) {
      // v10.4 ALL Police Officers are Futuristic SWAT Tactical Soldiers!
      mesh = window.GaonEpic.buildTacticalPoliceRig();
      const copBlob = new T.Mesh(_charBlobGeo, _charBlobMat);
      copBlob.position.y = 0.04;
      mesh.g.add(copBlob);
      scene.add(mesh.g);
      isEpicCop = true;
    } else {
      const opts = isCop
        ? { shirt: 0xa68f60, pants: 0x6e5b3a, skin, policeCap: true, showWeapons: true, shades: true, jacket: 0x8f794d }
        : isGunda
        ? { shirt: 0x1b1c22, pants: 0x272a33, skin, turban: 0xa81f1f, bandana: 0xa81f1f, showWeapons: true, shades: true, jacket: 0x22252e }
        : isWoman
        ? { shirt: SHIRTS[npcs.length % SHIRTS.length], pants: SHIRTS[(npcs.length + 3) % SHIRTS.length], skin, beard: false, turban: null }
        : { shirt: SHIRTS[npcs.length % SHIRTS.length], skin, jacket: JACKETS[npcs.length % JACKETS.length], turban: npcs.length % 5 === 0 ? 0xc25e22 : null, beard: npcs.length % 2 === 0, shades: npcs.length % 7 === 0 };
      mesh = Ent.createPerson(scene, opts);
      if (isCop) Ent.setPersonWeapon(mesh, 'pistol');
      if (isGunda) Ent.setPersonWeapon(mesh, 'rifle');
    }
    const y = surfaceInfo(x, z, W.ramps).y;
    mesh.g.position.set(x, y, z);
    const npc = {
      mesh, role, isEpic: isEpicCop, x, z, y, a: Math.random() * Math.PI * 2,
      hp: isCop ? 125 : isGunda ? 115 : 55,
      maxHp: isCop ? 125 : isGunda ? 115 : 55,
      speed: isCop ? 4.9 : 2.1,
      dead: false, respawnT: 0, fireCd: 0.9 + Math.random(),
      wanderT: 0, fleeT: 0, homeX: x, homeZ: z
    };
    npcs.push(npc);
    return npc;
  }

  // v10.0 Spawn Epic Legends NPCs (Frozen Wastes Skeleton Assassins & Brave Cyborg Hero ally!)
  function spawnEpicNPC(kind, x, z, yaw = 0) {
    if (!window.GaonEpic) return null;
    const mesh = kind === 'cyborg'
      ? window.GaonEpic.buildCyborgRig()
      : kind === 'rider'
      ? window.GaonEpic.buildGhostRiderRig()
      : kind === 'claret'
      ? window.GaonEpic.buildClaretAssassinRig()
      : kind === 'sniper'
      ? window.GaonEpic.buildTacticalSniperRig()
      : kind === 'ninja'
      ? window.GaonEpic.buildCyberNinjaRig()
      : window.GaonEpic.buildSkeletonAssassinRig();
    const y = surfaceInfo(x, z, W.ramps).y;
    mesh.g.position.set(x, y, z);
    mesh.g.rotation.y = yaw;
    const npcBlob = new T.Mesh(_charBlobGeo, _charBlobMat);
    npcBlob.position.y = 0.04;
    mesh.g.add(npcBlob);
    scene.add(mesh.g);
    const isFriendly = (kind === 'cyborg' || kind === 'rider' || kind === 'claret' || kind === 'sniper' || kind === 'ninja');
    const npc = {
      mesh, role: isFriendly ? 'cyborg' : 'skeleton', isEpic: true,
      x, z, y, a: yaw, swingT: 0,
      hp: isFriendly ? 400 : 150,
      maxHp: isFriendly ? 400 : 150,
      speed: isFriendly ? 0 : 3.8,
      dead: false, respawnT: 0, fireCd: 1.0,
      wanderT: 0, fleeT: 0, homeX: x, homeZ: z
    };
    npcs.push(npc);
    return npc;
  }
  // Clean, realistic Spawn Plaza showcase (zero cluttered draw-call pileup! All outfits remain playable via HERO button!)
  spawnEpicNPC('sniper',   -4.6, 15.2, Math.PI * 0.88); // Alpha 2 Tactical Sniper Woman showcase!
  spawnEpicNPC('ninja',     4.8, 15.4, -Math.PI * 0.85);// Cybernetic Ninja Dual-Katana showcase!
  spawnEpicNPC('skeleton',  0.0, -166, 0.0);            // Skeleton Assassin guarding Railway Shrine!
  for (const [px, pz] of [
    [-14,15],[14,-15],[-34,-34],[34,34],[-34,34],[14,34],[-14,-34],[34,-14],[-34,14],[58,-12],[-58,12],[12,58],
    [138,62],[152,74],[0,256],[-42,258],[42,258],[-196,-6],[-196,24],[204,-32],[-20,-80],[28,-80],[86,40],[86,52],
    [214,174],[228,164],[204,194],[-214,148],[226,-70],[214,48],
    // Bazaar shopkeepers & Railway passengers waiting on ALL 3 station platforms!
    [-76,-12],[-76,12],[-76,34],
    [-16,-205],[4,-205],[18,-205],[-224,-205],[228,-205],[240,-205]
  ]) {
    spawnNPC(px, pz, 'ped');
  }
  // Grove Street homies chilling right inside the cul-de-sac (green shirts!)
  for (const [gx, gz, ga] of [[142.4, 72.6, 0.3], [150.2, 73.2, -0.5], [157.8, 67.2, -Math.PI / 2]]) {
    const hMesh = Ent.createPerson(scene, { shirt: 0x1e6b34, pants: 0x2d3238, skin: SKINS[npcs.length % SKINS.length], bandana: 0x1f803c, shades: npcs.length % 2 === 0 });
    const hy = surfaceInfo(gx, gz, W.ramps).y;
    hMesh.g.position.set(gx, hy, gz);
    hMesh.g.rotation.y = ga;
    npcs.push({ mesh: hMesh, role: 'ped', isEpic: false, x: gx, z: gz, y: hy, a: ga, hp: 70, maxHp: 70, speed: 1.8, dead: false, respawnT: 0, fireCd: 1.5, wanderT: 2.0, fleeT: 0, homeX: gx, homeZ: gz });
  }
  spawnNPC(-14, -38, 'cop');
  spawnNPC(16, 14, 'cop');
  spawnNPC(-9.5, 14.5, 'cop');
  spawnNPC(-134, -4, 'cop');
  spawnNPC(0, -190, 'cop');
  spawnNPC(146, -130, 'cop');
  const gundas = [spawnNPC(40, -40, 'gunda'), spawnNPC(52, -44, 'gunda'), spawnNPC(45, -52, 'gunda')];
  for (const g of gundas) { g.dead = true; g.mesh.g.visible = false; }

  // --- 15-MISSION ORIGINAL STORY & SIDE CAMPAIGN (Checkpoints, Racing, Taxi, Train, Action!) ---
  const MISSIONS = [
    { title: '1/15: Grove Se Garage — Pay & Spray (142, 0) jao', dlg: 'Sweet: "Grove Street se nikal kar sidha Garage jao!"', x: 142, z: 0, reward: 250, type: 'reach_car' },
    { title: '2/15: Bazaar Parcel — Crawford Bazaar (-74, 0) delivery', dlg: 'Seth ji: "Jaldi parcel Bazaar tak pahunchao!"', x: -74, z: 0, reward: 300, type: 'reach' },
    { title: '3/15: NE Yard Raid — 3 Gundon ko hatao', dlg: 'Inspector: "Yard me gang active hai, saaf kar do!"', x: 46, z: -46, reward: 450, type: 'gundas' },
    { title: '4/15: City Checkpoint Sprint (45s)', dlg: 'Racer: "3 checkpoints time se pehle paar karo!"', x: 24, z: -68, reward: 500, type: 'race', timeLimit: 45, points: [[24,-68],[-68,-68],[-68,24]] },
    { title: '5/15: Highway Stunt Jump (24, 82)', dlg: 'Stuntman: "Full speed se ramp par jump maaro!"', x: 24, z: 82, reward: 400, type: 'stunt' },
    { title: '6/15: Local Taxi Fare — Hospital se Cinema', dlg: 'Passenger: "Mujhe Metro Cinema chhod do!"', x: 8, z: -36, reward: 450, type: 'race', timeLimit: 55, points: [[8,-36],[-7,32]] },
    { title: '7/15: Catch India Express! (Junction Stn)', dlg: 'Ticket Master: "Train station par rukti hai — platform par jao!"', x: 0, z: -204, reward: 500, type: 'train' },
    { title: '8/15: Grove Mohalla Meet (146, 80)', dlg: 'Veer: "Grove Circle par bhai log wait kar rahe hain!"', x: 146, z: 80, reward: 500, type: 'reach_car' },
    { title: '9/15: Gaon ki Sawaari (212, 180)', dlg: 'Chacha: "Gaon khet me dawai le jao!"', x: 212, z: 180, reward: 550, type: 'reach_car' },
    { title: '10/15: Industrial Truck Run (60s)', dlg: 'Foreman: "Cargo yard se Surat Depot tak bhaago!"', x: -214, z: 160, reward: 650, type: 'race', timeLimit: 60, points: [[-214,160],[0,116],[142,0]] },
    { title: '11/15: Airport Runway Stunt!', dlg: 'Pilot: "Runway 01 se aasmaan choo lo!"', x: RUNWAY_X, z: 20, reward: 600, type: 'stunt' },
    { title: '12/15: Surat Flyover Express Race (55s)', dlg: 'Racer: "Surat elevated flyover se stadium tak!"', x: 196, z: 0, reward: 700, type: 'race', timeLimit: 55, points: [[196,0],[196,-106],[234,-68]] },
    { title: '13/18: Marine Drive Pier Walk', dlg: 'Guide: "Gateway Arch se seedha Ocean Pier ke end tak!"', x: 0, z: 318, reward: 600, type: 'reach' },
    { title: '14/18: Hills Radio Signal Check', dlg: 'Tech: "North Highway se India Hills villa pahuncho!"', x: -68, z: -272, reward: 750, type: 'reach_car' },
    { title: '15/18: Diamond Bourse Drop!', dlg: 'Boss: "Surat Diamond Bourse par maal chhod do!"', x: 234, z: -68, reward: 950, type: 'reach_car' },
    { title: '16/18: Sea Link to Palm Island!', dlg: 'Guide: "Bandra Sea Link bridge paar karke Resort Island jao!"', x: ISLAND_X, z: ISLAND_Z, reward: 1000, type: 'reach_car' },
    { title: '17/20: Lonavala Hill Fort Expedition!', dlg: 'Explorer: "North Highway se Seedha Shivaji Fort tak!"', x: 0, z: -512, reward: 1200, type: 'reach_car' },
    { title: '18/20: Cyber Hub IT Park Boss!', dlg: 'Boss: "Cyber Hub tak full speed se pahuncho!"', x: 450, z: -20, reward: 1800, type: 'reach_car' },
    { title: '19/20: Sky Run — Runway se Airplane udaao!', dlg: 'Pilot: "Airport Runway se Dhool Wing X1 udaao (ALT > 14m)!"', x: RUNWAY_X, z: 40, reward: 1500, type: 'fly_alt', minAlt: 14 },
    { title: '20/20: FINALE — Island Air Drop!', dlg: 'Captain: "Airplane se Palm Resort Island ke upar fly karo!"', x: ISLAND_X, z: ISLAND_Z, reward: 2500, type: 'fly_reach', minAlt: 10 }
  ];
  let mPointIdx = 0;
  let mTimerLeft = 0;

  function setupMission(idx) {
    S.missionIdx = idx % MISSIONS.length;
    S.missionKills = 0;
    mPointIdx = 0;
    const m = MISSIONS[S.missionIdx];
    mTimerLeft = m.timeLimit || 0;
    if (m.points && m.points.length) {
      W.missionGrp.position.set(m.points[0][0], 0.12, m.points[0][1]);
    } else {
      W.missionGrp.position.set(m.x, 0.12, m.z);
    }
    if (m.type === 'gundas') {
      const spots = [[40, -40], [52, -44], [45, -52]];
      gundas.forEach((g, i) => {
        g.dead = false; g.hp = g.maxHp; g.x = spots[i][0]; g.z = spots[i][1];
        g.mesh.g.visible = true; g.mesh.g.rotation.set(0, 0, 0);
      });
    } else {
      for (const g of gundas) { g.dead = true; g.mesh.g.visible = false; }
    }
    updateMissionHUD();
    if (started && m.dlg) showMsg(m.dlg, 3.0);
  }
  function failMission(reason = 'Time Up! Mission Failed') {
    Aud.missionFail();
    showMsg(reason + ' — Restarting', 2.6);
    setupMission(S.missionIdx);
  }

  // --- Controls & UI State ---
  let started = false;
  let msgTimer = 0;
  let hurtFlash = 0;
  let fireCooldown = 0;
  let lastStepPhase = 0;
  let exitCooldown = 0;
  let settingsOpen = false;
  let frameCount = 0;
  let lastDistrict = '';
  let lastPartId = 0;
  let physicsAcc = 0;
  const FIXED_DT = 1 / 60;

  const keys = {};
  const pressed = {};
  const touchBtns = { gas: false, brake: false, drift: false, fire: false, sprint: false, steerL: false, steerR: false, flyUp: false, flyDown: false };
  const joy = { active: false, id: null, sx: 0, sy: 0, x: 0, y: 0 };
  const camDrag = { active: false, id: null, lx: 0, ly: 0, moved: false };
  const isTouch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;

  function showMsg(txt, dur = 2.4) {
    $('msg').textContent = txt;
    $('msg').style.opacity = '1';
    msgTimer = dur;
  }

  function updateMissionHUD() {
    const m = MISSIONS[S.missionIdx];
    if (m.type === 'gundas') $('mission').textContent = `${m.title} (${S.missionKills}/3)`;
    else if (m.type === 'race' && m.points) $('mission').textContent = `${m.title} (${mPointIdx}/${m.points.length})`;
    else $('mission').textContent = m.title;
  }

  function updateWeaponHUD() {
    const w = WEAPONS[S.weaponIdx];
    $('wname').textContent = w.name;
    $('ammo').textContent = w.inf ? '∞' : S.ammo[S.weaponIdx];
    $('wIcon').innerHTML = w.svg;
    Ent.setPersonWeapon(hero, w.id);
    if (outfits.warrior && outfits.warrior.sigWeapon) outfits.warrior.sigWeapon.visible = (w.id === 'longsword' || w.id === 'fist');
    if (outfits.claret && outfits.claret.sigWeapon) outfits.claret.sigWeapon.visible = (w.id === 'longsword' || w.id === 'fist');
    if (outfits.cyborg && outfits.cyborg.sigWeapon) outfits.cyborg.sigWeapon.visible = (w.id === 'longsword');
    if (outfits.sniper && outfits.sniper.sigWeapon) outfits.sniper.sigWeapon.visible = (w.id === 'sniper' || w.id === 'rifle' || w.id === 'fist');
  }
  updateWeaponHUD();

  function cycleWeapon(nextIdx = null) {
    S.weaponIdx = nextIdx !== null ? nextIdx : (S.weaponIdx + 1) % WEAPONS.length;
    updateWeaponHUD();
    showMsg(`Weapon: ${WEAPONS[S.weaponIdx].name}`, 1.1);
  }

  function cycleCam() {
    const label = CamCtrl.cycleMode();
    S.camMode = CamCtrl.state.mode;
    saveGame();
    showMsg(label, 1.1);
    updateSettingsUI();
  }

  const GFX_BARS = {
    low:    { fps: 98, shd: 10, dst: 42, fx: 20 },
    medium: { fps: 88, shd: 50, dst: 65, fx: 42 },
    high:   { fps: 72, shd: 82, dst: 86, fx: 68 },
    ultra:  { fps: 52, shd: 96, dst: 100, fx: 98 }
  };
  function updateSettingsUI() {
    document.querySelectorAll('[data-gfx]').forEach((b) => {
      b.classList.toggle('sel', b.dataset.gfx === S.graphics);
      if (b.dataset.gfx === 'ultra') {
        b.disabled = !Post.supportsUltra;
        b.style.opacity = Post.supportsUltra ? '1' : '0.4';
      }
    });
    if ($('ultraTag')) $('ultraTag').textContent = Post.supportsUltra ? 'ULTRA READY' : 'ULTRA N/A';
    const bars = GFX_BARS[S.graphics] || GFX_BARS.medium;
    for (const [id, lbl, val] of [['barFps','barFpsLbl',bars.fps], ['barShd','barShdLbl',bars.shd], ['barDst','barDstLbl',bars.dst], ['barFx','barFxLbl',bars.fx]]) {
      if ($(id)) $(id).style.width = val + '%';
      if ($(lbl)) $(lbl).textContent = val + '%';
    }
    if ($('setBtnMute')) $('setBtnMute').textContent = S.muted ? '🔇 AUDIO: OFF' : '🔊 AUDIO: ON';
    if ($('setBtnLights')) $('setBtnLights').textContent = S.lightsOn ? '💡 LIGHTS: ON' : '💡 LIGHTS: OFF';
    if ($('setBtnRefl')) $('setBtnRefl').textContent = '🪞 REFLECTION: ' + String(S.planarMode || 'auto').toUpperCase();
    if ($('setBtnSSR')) $('setBtnSSR').textContent = '💧 SSR: ' + String(S.ssrMode || 'auto').toUpperCase();
    if ($('setBtnGfx139')) $('setBtnGfx139').textContent = '🐦 BOIDS/FX/DISP: ' + (S.gfx139On !== false ? 'ON' : 'OFF');
    if ($('setBtnProc')) $('setBtnProc').textContent = '🏛 PROC CITY: ' + (S.procWorldOn !== false ? 'ON' : 'OFF');
    if ($('setBtnSkel')) $('setBtnSkel').textContent = '🦴 SKELETON RIG VIEW: ' + (S.showSkeletons ? 'ON' : 'OFF');
    if ($('gtaZoneFoot')) $('gtaZoneFoot').textContent = getDistrict(S.x, S.z);
    document.querySelectorAll('[data-weather]').forEach((b) => b.classList.toggle('sel', b.dataset.weather === S.weatherMode));
    document.querySelectorAll('[data-time]').forEach((b) => b.classList.toggle('sel', b.dataset.time === S.timeMode));
    document.querySelectorAll('[data-outfit]').forEach((b) => b.classList.toggle('sel', b.dataset.outfit === activeOutfit));
    if ($('sensSlider')) {
      $('sensSlider').value = String(S.camSens);
      $('sensVal').textContent = S.camSens.toFixed(1) + '×';
    }
  }

  function toggleSettings(forceState = null) {
    settingsOpen = forceState !== null ? forceState : !settingsOpen;
    $('settingsPanel').style.display = settingsOpen ? 'flex' : 'none';
    if (settingsOpen) updateSettingsUI();
  }

  $('weapon').addEventListener('click', (e) => {
    e.stopPropagation(); Aud.unlock();
    if (!window.__DN_GTAV) cycleWeapon();
  });
  $('btnMute').addEventListener('click', () => {
    S.muted = !S.muted; Aud.setMuted(S.muted);
    $('btnMute').textContent = S.muted ? '🔇' : '🔊'; saveGame();
  });
  $('btnMute').textContent = S.muted ? '🔇' : '🔊';
  $('btnLights').addEventListener('click', () => {
    S.lightsOn = !S.lightsOn; showMsg(S.lightsOn ? 'Headlights ON' : 'Headlights OFF', 1.1);
  });
  $('btnSettings').addEventListener('click', (e) => { e.stopPropagation(); Aud.unlock(); toggleSettings(); });
  $('closeSettings').addEventListener('click', () => toggleSettings(false));

  // GTA Pause Menu Tabs & Quick Action Buttons
  document.querySelectorAll('[data-gtab]').forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.gtab;
      document.querySelectorAll('[data-gtab]').forEach((t) => t.classList.toggle('active', t === tab));
      document.querySelectorAll('[data-gpane]').forEach((p) => p.classList.toggle('active', p.dataset.gpane === target));
    });
  });
  document.querySelectorAll('[data-stp]').forEach((b) => {
    b.addEventListener('click', () => {
      const [tx, tz] = b.dataset.stp.split(',').map(Number);
      if (S.drivingCar) exitVehicle(false);
      S.x = tx; S.z = tz; S.y = surfaceInfo(tx, tz, W.ramps).y + 0.14; S.vy = 0; S.parachuting = false;
      CamCtrl.snapToTarget(S.x, S.y, S.z, S.face + Math.PI, 0.24);
      toggleSettings(false);
      showMsg(`Teleported: ${b.textContent.trim()}`, 1.8);
    });
  });
  if ($('setBtnCam')) $('setBtnCam').addEventListener('click', () => cycleCam());
  if ($('setBtnLights')) $('setBtnLights').addEventListener('click', () => { S.lightsOn = !S.lightsOn; updateSettingsUI(); showMsg(S.lightsOn ? 'Headlights ON' : 'Headlights OFF', 1.1); });
  if ($('setBtnRefl')) $('setBtnRefl').addEventListener('click', () => {
    const modes = ['auto', 'on', 'off'];
    S.planarMode = modes[(modes.indexOf(S.planarMode || 'auto') + 1) % modes.length];
    updatePlanarReflection(GFX_PRESETS[S.graphics] || GFX_PRESETS.medium, 0);
    updateSettingsUI(); saveGame();
    showMsg('Planar Reflection: ' + S.planarMode.toUpperCase(), 1.3);
  });
  if ($('setBtnSSR')) $('setBtnSSR').addEventListener('click', () => {
    const modes = ['auto', 'on', 'off'];
    S.ssrMode = modes[(modes.indexOf(S.ssrMode || 'auto') + 1) % modes.length];
    const p = GFX_PRESETS[S.graphics] || GFX_PRESETS.medium;
    const ssrOn = (S.ssrMode === 'on') || (S.ssrMode !== 'off' && p.ssr);
    if (Post.setSSR) Post.setSSR(ssrOn, p.ssrSteps || 10, p.ssrStrength || 0.44);
    updateSettingsUI(); saveGame();
    showMsg('Screen-Space Reflection (SSR): ' + S.ssrMode.toUpperCase(), 1.4);
  });
  if ($('setBtnGfx139')) $('setBtnGfx139').addEventListener('click', () => {
    S.gfx139On = !(S.gfx139On !== false);
    if (gfx139) gfx139.setEnabled(S.gfx139On);
    updateSettingsUI(); saveGame();
    showMsg('Boids / GPU Particles / Displacement: ' + (S.gfx139On ? 'ON' : 'OFF'), 1.4);
  });
  if ($('setBtnProc')) $('setBtnProc').addEventListener('click', () => {
    S.procWorldOn = !(S.procWorldOn !== false);
    if (procWorld) procWorld.setEnabled(S.procWorldOn);
    updateSettingsUI(); saveGame();
    showMsg('Procedural City: ' + (S.procWorldOn ? 'ON' : 'OFF'), 1.3);
  });
  if ($('setBtnSkel')) $('setBtnSkel').addEventListener('click', () => {
    S.showSkeletons = !S.showSkeletons;
    if (window.GaonRigged) window.GaonRigged.setSkeletonHelpersVisible(scene, S.showSkeletons);
    syncActiveOutfitVisibility();
    updateSettingsUI();
    showMsg('13-Bone Skeleton View: ' + (S.showSkeletons ? 'ON' : 'OFF'), 1.3);
  });
  if ($('setBtnMute')) $('setBtnMute').addEventListener('click', () => { S.muted = !S.muted; Aud.setMuted(S.muted); $('btnMute').textContent = S.muted ? '🔇' : '🔊'; saveGame(); updateSettingsUI(); });
  if ($('setBtnRadio')) $('setBtnRadio').addEventListener('click', () => cycleRadio());
  if ($('setBtnSave')) $('setBtnSave').addEventListener('click', () => { saveGame(); showMsg('Game Saved!', 1.5); });
  if ($('setBtnClearWanted')) $('setBtnClearWanted').addEventListener('click', () => { S.wanted = 0; S.wantedTimer = 0; showMsg('Wanted Stars Cleared!', 1.4); });
  if ($('setBtnSmoothReset')) $('setBtnSmoothReset').addEventListener('click', () => { applyGraphics('medium'); showMsg('Reset to Smooth MEDIUM', 1.6); });

  document.querySelectorAll('[data-gfx]').forEach((b) => {
    b.addEventListener('click', () => { applyGraphics(b.dataset.gfx); showMsg(`Graphics: ${b.dataset.gfx.toUpperCase()}`, 1.2); });
  });
  document.querySelectorAll('[data-weather]').forEach((b) => {
    b.addEventListener('click', () => { S.weatherMode = b.dataset.weather; updateSettingsUI(); saveGame(); showMsg(`Weather: ${S.weatherMode.toUpperCase()}`, 1.2); });
  });
  document.querySelectorAll('[data-time]').forEach((b) => {
    b.addEventListener('click', () => { S.timeMode = b.dataset.time; updateSettingsUI(); saveGame(); showMsg(`Time: ${S.timeMode.toUpperCase()}`, 1.2); });
  });
  document.querySelectorAll('[data-outfit]').forEach((b) => {
    b.addEventListener('click', () => { applyOutfit(b.dataset.outfit); });
  });
  $('sensSlider').addEventListener('input', (e) => {
    S.camSens = parseFloat(e.target.value) || 1.0;
    CamCtrl.setSensitivity(S.camSens);
    $('sensVal').textContent = S.camSens.toFixed(1) + '×';
    saveGame();
  });

  let garageOpen = false;
  function toggleGarage(forceState = null) {
    garageOpen = forceState !== null ? forceState : !garageOpen;
    $('garagePanel').style.display = garageOpen ? 'flex' : 'none';
  }
  $('garageBtn').addEventListener('click', (e) => { e.stopPropagation(); Aud.unlock(); toggleGarage(true); });
  $('closeGarage').addEventListener('click', () => toggleGarage(false));
  document.querySelectorAll('[data-paint]').forEach((b) => {
    b.addEventListener('click', () => {
      if (!S.drivingCar) { showMsg('Pehle gaadi me baitho!', 1.5); return; }
      Ent.applyVehicleMods(S.drivingCar, { colorHex: parseInt(b.dataset.paint, 16) });
      Aud.wrench(); showMsg('Paint Applied!', 1.1);
    });
  });
  document.querySelectorAll('[data-finish]').forEach((b) => {
    b.addEventListener('click', () => {
      if (!S.drivingCar) return;
      Ent.applyVehicleMods(S.drivingCar, { finish: b.dataset.finish });
      Aud.wrench(); showMsg(`Finish: ${b.dataset.finish.toUpperCase()}`, 1.1);
    });
  });
  document.querySelectorAll('[data-rim]').forEach((b) => {
    b.addEventListener('click', () => {
      if (!S.drivingCar) return;
      Ent.applyVehicleMods(S.drivingCar, { rimHex: parseInt(b.dataset.rim, 16) });
      Aud.wrench(); showMsg('Rims Updated!', 1.1);
    });
  });
  document.querySelectorAll('[data-mod]').forEach((b) => {
    b.addEventListener('click', () => {
      if (!S.drivingCar) return;
      Ent.applyVehicleMods(S.drivingCar, { bodyMod: b.dataset.mod });
      Aud.wrench(); showMsg(`Body Mod: ${b.dataset.mod.toUpperCase()}`, 1.1);
    });
  });
  document.querySelectorAll('[data-light]').forEach((b) => {
    b.addEventListener('click', () => {
      if (!S.drivingCar) return;
      Ent.applyVehicleMods(S.drivingCar, { lightHex: parseInt(b.dataset.light, 16) });
      Aud.wrench(); showMsg('Headlights Updated!', 1.1);
    });
  });
  document.querySelectorAll('[data-spawn]').forEach((b) => {
    b.addEventListener('click', () => {
      const tp = b.dataset.spawn;
      if (S.drivingCar) exitVehicle(false);
      const sx = S.x + 4, sz = S.z + 2;
      const newCar = spawnVehicle(tp, sx, sz, S.face);
      enterVehicle(newCar);
      toggleGarage(false);
      Aud.wrench();
      showMsg(`Spawned ${newCar.spec.name}!`, 1.6);
    });
  });
  $('btnRepairGarage').addEventListener('click', () => {
    if (!S.drivingCar) { showMsg('Pehle gaadi me baitho!', 1.4); return; }
    if (S.money >= 200) {
      S.money -= 200; S.drivingCar.hp = S.drivingCar.maxHp; S.wanted = 0; Aud.repair();
      if (S.drivingCar.mesh.paint) S.drivingCar.mesh.paint.color.copy(S.drivingCar.mesh.baseHexColor);
      showMsg('Repaired + Stars Cleared! (-₹200)', 2.0); saveGame();
    } else {
      S.drivingCar.hp = S.drivingCar.maxHp; Aud.repair();
      showMsg('Free Emergency Repair!', 1.6);
    }
  });

  $('start').addEventListener('click', () => {
    Aud.unlock();
    started = true;
    $('intro').style.display = 'none';
    setupMission(S.missionIdx);
    CamCtrl.snapToTarget(S.x, S.y, S.z, S.face + Math.PI, 0.24);
    showMsg('Welcome to GROVE ST, India City!', 2.6);
    updateControlVisibility(false);
  });

  // Pause Web Audio cleanly when app backgrounds on Android
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) Aud.suspend();
    else Aud.resume();
  });

  // Keyboard bindings
  window.addEventListener('keydown', (e) => {
    if (!started) return;
    Aud.unlock();
    if (!keys[e.code]) pressed[e.code] = true;
    keys[e.code] = true;
    if (e.code === 'Digit1') cycleWeapon(0);
    if (e.code === 'Digit2') cycleWeapon(1);
    if (e.code === 'Digit3') cycleWeapon(2);
    if (e.code === 'Digit4') cycleWeapon(3);
    if (e.code === 'Tab') { e.preventDefault(); cycleWeapon(); }
    if (e.code === 'KeyC') cycleCam();
    if (e.code === 'KeyL') { S.lightsOn = !S.lightsOn; showMsg(S.lightsOn ? 'Headlights ON' : 'Headlights OFF', 1.1); }
    if (e.code === 'KeyM') $('btnMute').click();
    if (e.code === 'KeyH' && S.drivingCar) Aud.horn();
    if (e.code === 'Escape' && settingsOpen) toggleSettings(false);
    if (e.code === 'Escape' && garageOpen) toggleGarage(false);
    if (e.code === 'Escape' && fullMapOpen) toggleFullMap(false);
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });

  // Desktop mouse drag camera & click-fire (guarded against ALL modals!)
  renderer.domElement.addEventListener('pointerdown', (e) => {
    if (!started || settingsOpen || garageOpen || fullMapOpen || e.pointerType === 'touch') return;
    Aud.unlock();
    camDrag.active = true; camDrag.id = e.pointerId;
    camDrag.lx = e.clientX; camDrag.ly = e.clientY; camDrag.moved = false;
  });
  window.addEventListener('pointermove', (e) => {
    if (!camDrag.active || e.pointerId !== camDrag.id || e.pointerType === 'touch') return;
    const dx = e.clientX - camDrag.lx, dy = e.clientY - camDrag.ly;
    if (Math.abs(dx) + Math.abs(dy) > 3) camDrag.moved = true;
    CamCtrl.onOrbitInput(dx, dy, false);
    camDrag.lx = e.clientX; camDrag.ly = e.clientY;
  });
  window.addEventListener('pointerup', (e) => {
    if (camDrag.active && e.pointerId === camDrag.id && e.pointerType !== 'touch') {
      if (!camDrag.moved && !S.drivingCar) pressed.Fire = true;
      camDrag.active = false;
    }
  });

  // Mobile Touch Controls (guarded against ALL modals so dragging menu never steers!)
  window.addEventListener('touchstart', (e) => {
    if (!started || settingsOpen || garageOpen || fullMapOpen) return;
    if (e.target.closest('button') || e.target.closest('#weapon') || e.target.closest('#radarWrap') || e.target.closest('#settingsPanel') || e.target.closest('#garagePanel') || e.target.closest('#fullMapPanel')) return;
    Aud.unlock();
    for (const t of e.changedTouches) {
      if (!S.drivingCar && t.clientX < window.innerWidth * 0.45 && !joy.active) {
        joy.active = true; joy.id = t.identifier;
        joy.sx = t.clientX; joy.sy = t.clientY; joy.x = 0; joy.y = 0;
        $('base').style.display = 'block';
        $('base').style.left = t.clientX + 'px';
        $('base').style.top = t.clientY + 'px';
        $('knob').style.transform = 'translate(0,0)';
      } else if (!camDrag.active) {
        camDrag.active = true; camDrag.id = t.identifier;
        camDrag.lx = t.clientX; camDrag.ly = t.clientY;
      }
    }
  }, { passive: false });

  window.addEventListener('touchmove', (e) => {
    if (!started || settingsOpen || garageOpen || fullMapOpen) return;
    for (const t of e.changedTouches) {
      if (joy.active && t.identifier === joy.id) {
        const dx = t.clientX - joy.sx, dy = t.clientY - joy.sy;
        const maxR = 44, d = Math.hypot(dx, dy) || 1, c = Math.min(d, maxR);
        joy.x = (dx / d) * c / maxR; joy.y = (dy / d) * c / maxR;
        $('knob').style.transform = `translate(${(dx/d)*c}px,${(dy/d)*c}px)`;
      } else if (camDrag.active && t.identifier === camDrag.id) {
        CamCtrl.onOrbitInput(t.clientX - camDrag.lx, t.clientY - camDrag.ly, true);
        camDrag.lx = t.clientX; camDrag.ly = t.clientY;
      }
    }
  }, { passive: false });

  function endTouch(e) {
    for (const t of e.changedTouches) {
      if (joy.active && t.identifier === joy.id) {
        joy.active = false; joy.x = joy.y = 0; $('base').style.display = 'none';
      }
      if (camDrag.active && t.identifier === camDrag.id) camDrag.active = false;
    }
  }
  window.addEventListener('touchend', endTouch);
  window.addEventListener('touchcancel', endTouch);

  // Pointer-captured hold buttons so thumbs sliding slightly on Android 16 never drop gas/steer!
  function bindHold(id, field) {
    const el = $(id);
    let activePtr = null;
    const on = (e) => {
      e.stopPropagation();
      Aud.unlock();
      activePtr = e.pointerId;
      if (el.setPointerCapture) { try { el.setPointerCapture(e.pointerId); } catch (_) {} }
      touchBtns[field] = true;
      el.classList.add('active');
    };
    const off = (e) => {
      if (activePtr !== null && e.pointerId !== undefined && e.pointerId !== activePtr) return;
      activePtr = null;
      touchBtns[field] = false;
      el.classList.remove('active');
    };
    el.addEventListener('pointerdown', on);
    el.addEventListener('pointerup', off);
    el.addEventListener('pointercancel', off);
    el.addEventListener('lostpointercapture', off);
  }
  bindHold('gas', 'gas');
  bindHold('brake', 'brake');
  bindHold('drift', 'drift');
  bindHold('fire', 'fire');
  bindHold('sprint', 'sprint');
  bindHold('steerL', 'steerL');
  bindHold('steerR', 'steerR');
  bindHold('flyUp', 'flyUp');
  bindHold('flyDown', 'flyDown');

  // --- Parachute Canopy Visual (auto-opens when bailing out of a flying plane!) ---
  const parachuteMesh = new THREE.Group();
  const chuteGeo = new THREE.SphereGeometry(2.3, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.48);
  const chuteMat = new THREE.MeshStandardMaterial({ color: 0xe6681e, roughness: 0.72, side: THREE.DoubleSide });
  const chuteCap = new THREE.Mesh(chuteGeo, chuteMat);
  chuteCap.position.y = 3.2;
  parachuteMesh.add(chuteCap);
  const ropeMat = new THREE.LineBasicMaterial({ color: 0xdddddd });
  for (const [rx, rz] of [[-1.6, -1.0], [1.6, -1.0], [-1.6, 1.0], [1.6, 1.0]]) {
    const rGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 1.3, 0), new THREE.Vector3(rx, 3.2, rz)]);
    parachuteMesh.add(new THREE.Line(rGeo, ropeMat));
  }
  parachuteMesh.visible = false;
  hero.g.add(parachuteMesh);

  // --- Full-Screen GTA San Andreas Map + Radio Stations + Stats ---
  const RADIO_NAMES = ['RADIO OFF', 'DHOOL BEAT FM', 'MARINE SYNTH', 'NIGHT LO-FI'];
  Aud.setRadio(S.radioStation);
  let fullMapOpen = false;
  function cycleRadio() {
    S.radioStation = (S.radioStation + 1) % RADIO_NAMES.length;
    Aud.setRadio(S.radioStation);
    showMsg(`📻 ${RADIO_NAMES[S.radioStation]}`, 1.4);
    saveGame();
  }
  if ($('btnRadio')) $('btnRadio').addEventListener('click', (e) => { e.stopPropagation(); Aud.unlock(); cycleRadio(); });

  function updateStatsModal() {
    if ($('statRespect')) $('statRespect').textContent = Math.round(S.respect) + '%';
    if ($('statDrive')) $('statDrive').textContent = Math.round(S.driveSkill) + '%';
    if ($('statFly')) $('statFly').textContent = Math.round(S.flySkill) + '%';
    if ($('statMiss')) $('statMiss').textContent = `${S.missionIdx}/${MISSIONS.length}`;
  }
  function toggleFullMap(forceState = null) {
    fullMapOpen = forceState !== null ? forceState : !fullMapOpen;
    if ($('fullMapPanel')) $('fullMapPanel').style.display = fullMapOpen ? 'flex' : 'none';
    if (fullMapOpen) { updateStatsModal(); drawFullMap(); }
  }
  if ($('btnMap')) $('btnMap').addEventListener('click', (e) => { e.stopPropagation(); Aud.unlock(); toggleFullMap(); });
  if ($('closeMap')) $('closeMap').addEventListener('click', () => toggleFullMap(false));

  document.querySelectorAll('[data-tp]').forEach((b) => {
    b.addEventListener('click', () => {
      const [tx, tz] = b.dataset.tp.split(',').map(Number);
      if (S.drivingCar) exitVehicle(false);
      S.x = tx; S.z = tz; S.y = surfaceInfo(tx, tz, W.ramps).y + 0.14; S.vy = 0; S.parachuting = false;
      hero.g.position.set(S.x, S.y, S.z);
      CamCtrl.snapToTarget(S.x, S.y, S.z, 0, 0.22);
      toggleFullMap(false);
      showMsg(`Fast Travel: ${b.textContent}`, 1.6);
    });
  });
  document.querySelectorAll('[data-qspawn]').forEach((b) => {
    b.addEventListener('click', () => {
      const tp = b.dataset.qspawn;
      if (S.drivingCar) exitVehicle(false);
      const sx = tp === 'plane' ? S.x : S.x + 4;
      const sz = tp === 'plane' ? S.z : S.z + 2;
      const newCar = spawnVehicle(tp, sx, sz, S.face);
      if (tp === 'plane') { newCar.y = Math.max(surfaceInfo(sx, sz, W.ramps).y, 1.2); newCar.v = 0; newCar.pitch = 0; }
      enterVehicle(newCar);
      toggleFullMap(false);
      Aud.wrench();
      showMsg(tp === 'plane' ? '✈ Dhool Wing X1 Ready! GAS + ▲ UP se udo!' : `Spawned ${newCar.spec.name}!`, 2.2);
    });
  });
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyM' && started) toggleFullMap();
    if (e.code === 'KeyR' && started) cycleRadio();
  });

  function drawFullMap() {
    const cvs = $('fullMapCanvas');
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    const w = cvs.width, h = cvs.height, cx = w * 0.5, cy = h * 0.54, sc = 0.26;
    ctx.fillStyle = '#253d28';
    ctx.fillRect(0, 0, w, h);
    const toF = (wx, wz) => [cx + wx * sc, cy + (wz + 80) * sc];
    // Zones
    const [bx, by] = toF(-960, BEACH_Z);
    ctx.fillStyle = '#cbb382'; ctx.fillRect(bx, by, 1920 * sc, (WATER_Z - BEACH_Z) * sc);
    const [ox, oy] = toF(-960, WATER_Z);
    ctx.fillStyle = '#18506e'; ctx.fillRect(ox, oy, 1920 * sc, 560 * sc);
    const [ix, iy] = toF(ISLAND_X, ISLAND_Z);
    ctx.fillStyle = '#cbb382'; ctx.beginPath(); ctx.arc(ix, iy, ISLAND_R * sc, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#385e36'; ctx.beginPath(); ctx.arc(ix, iy, (ISLAND_R - 14) * sc, 0, Math.PI * 2); ctx.fill();
    // Grand Outer Freeway Loop + Express Highways + Inner Grid
    ctx.fillStyle = '#606670';
    for (const hzv of [FREEWAY_NORTH_Z, OUTER_NORTH_Z, -300, HWY_NORTH_Z, HWY_SOUTH_Z]) {
      const [hx, hz] = toF(FREEWAY_WEST_X, hzv - 8);
      ctx.fillRect(hx, hz, (FREEWAY_EAST_X - FREEWAY_WEST_X) * sc, Math.max(2, 16 * sc));
    }
    for (const hxv of [FREEWAY_WEST_X, -625, OUTER_WEST_X, HWY_FAR_WEST_X, HWY_WEST_X, HWY_EAST_X, HWY_FAR_EAST_X, OUTER_EAST_X, 625, FREEWAY_EAST_X]) {
      const [hx, hz] = toF(hxv - 8, FREEWAY_NORTH_Z);
      ctx.fillRect(hx, hz, Math.max(2, 16 * sc), (HWY_SOUTH_Z - FREEWAY_NORTH_Z) * sc);
    }
    for (const rl of ROAD_LINES) {
      const [rx, rz] = toF(-122, rl - 6); ctx.fillRect(rx, rz, 244 * sc, Math.max(1.5, 12 * sc));
      const [vx, vz] = toF(rl - 6, -122); ctx.fillRect(vx, vz, Math.max(1.5, 12 * sc), 244 * sc);
    }
    // Sea Link Bridge
    const [sbx, sby] = toF(BRIDGE_X - BRIDGE_HALF_W, BEACH_Z);
    ctx.fillStyle = '#d4d6dc'; ctx.fillRect(sbx, sby, Math.max(3, BRIDGE_HALF_W * 2 * sc), (ISLAND_Z - ISLAND_R + 12 - BEACH_Z) * sc);
    // Airport Runway
    const [rwx, rwy] = toF(RUNWAY_X - 12, -114);
    ctx.fillStyle = '#2d3138'; ctx.fillRect(rwx, rwy, Math.max(4, 24 * sc), 228 * sc);
    ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(rwx + 12 * sc, rwy); ctx.lineTo(rwx + 12 * sc, rwy + 228 * sc); ctx.stroke(); ctx.setLineDash([]);
    // Garages
    for (const g of GARAGES) {
      const [gx, gz] = toF(g.x, g.z);
      ctx.fillStyle = '#2ecc71'; ctx.beginPath(); ctx.arc(gx, gz, 4.2, 0, Math.PI * 2); ctx.fill();
    }
    // Planes (cyan markers)
    for (const v of vehicles) {
      if (!v.destroyed && v.spec && v.spec.isPlane) {
        const [vx, vz] = toF(v.x, v.z);
        ctx.fillStyle = '#48e5ff'; ctx.beginPath(); ctx.arc(vx, vz, 5.0, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Active Mission + GPS Route Preview Line (yellow-gold dashed GTA SA waypoint line!)
    const cm = MISSIONS[S.missionIdx];
    const [mx, mz] = toF(cm.x, cm.z);
    const [ppx, ppz] = toF(S.x, S.z);
    ctx.strokeStyle = 'rgba(255, 212, 59, 0.85)'; ctx.lineWidth = 2.6; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.moveTo(ppx, ppz); ctx.lineTo(mx, mz); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#ffd43b'; ctx.beginPath(); ctx.arc(mx, mz, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5; ctx.stroke();
    // Labels
    ctx.fillStyle = 'rgba(255,244,200,0.94)';
    ctx.font = '800 10.5px system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (const [lx, lz, nm] of [
      [0, 12, 'MUMBAI METRO'], [RUNWAY_X, -20, '✈ AIRPORT'], [0, -510, 'LONAVALA FORT'],
      [230, -40, 'SURAT'], [450, -10, 'CYBER HUB'], [-460, 40, 'PORT DOCKS'],
      [240, 180, 'GAON KHET'], [ISLAND_X, ISLAND_Z, 'PALM ISLAND'],
      [625, -440, 'KAVERI SUBURBS'], [-520, -550, 'MALABAR HILLS'], [-52, 326, 'MARINA YACHTS'],
      [146, -155, 'BKC TOWERS']
    ]) {
      const [x, y] = toF(lx, lz);
      ctx.fillText(nm, x, y);
    }
    // Player arrow
    const [px, pz] = toF(S.x, S.z);
    ctx.save(); ctx.translate(px, pz); ctx.rotate(-(S.drivingCar ? S.drivingCar.a : S.face) + Math.PI);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(7, 8); ctx.lineTo(0, 4); ctx.lineTo(-7, 8); ctx.closePath();
    ctx.fill(); ctx.stroke(); ctx.restore();
  }

  $('fire').addEventListener('pointerdown', () => { pressed.Fire = true; });
  $('jump').addEventListener('pointerdown', (e) => { e.stopPropagation(); Aud.unlock(); pressed.Space = true; });
  $('act').addEventListener('pointerdown', (e) => { e.stopPropagation(); Aud.unlock(); pressed.KeyE = true; });
  $('hornBtn').addEventListener('pointerdown', (e) => {
    e.stopPropagation(); Aud.unlock();
    if (S.drivingTrain) Aud.trainHorn();
    else if (S.drivingCar) Aud.horn();
  });
  $('camBtn').addEventListener('pointerdown', (e) => { e.stopPropagation(); Aud.unlock(); cycleCam(); });

  function isNearTrainBoard() {
    const ts = W.trainState;
    if (!ts || S.drivingCar || S.drivingTrain) return false;
    return Math.abs(S.z - ts.z) < 6.5 && S.x >= ts.x - 74 && S.x <= ts.x + 12;
  }

  // Cached control visibility (eliminates 60 FPS DOM/CSS layout thrash on Android WebView!)
  const _uiDisp = {};
  function setElDisplay(id, val) {
    if (_uiDisp[id] === val) return;
    const el = $(id);
    if (!el) return;
    _uiDisp[id] = val;
    el.style.display = val;
  }
  function setElText(id, val) {
    const k = 'txt_' + id;
    if (_uiDisp[k] === val) return;
    const el = $(id);
    if (!el) return;
    _uiDisp[k] = val;
    el.textContent = val;
  }

  function updateControlVisibility(nearCar) {
    const drv = !!S.drivingCar;
    const drvTrn = !!S.drivingTrain;
    const anyDrv = drv || drvTrn;
    const isPlane = drv && !!S.drivingCar.spec.isPlane;
    const nearTrn = !anyDrv && isNearTrainBoard();
    const showM = isTouch || joy.active || touchBtns.gas || touchBtns.steerL || touchBtns.steerR;
    setElDisplay('fire',    (!anyDrv && showM) ? 'flex' : 'none');
    setElDisplay('sprint',  (!anyDrv && showM) ? 'flex' : 'none');
    setElDisplay('jump',    (!anyDrv && showM) ? 'flex' : 'none');
    setElDisplay('steerL',  (drv && showM)     ? 'flex' : 'none');
    setElDisplay('steerR',  (drv && showM)     ? 'flex' : 'none');
    setElDisplay('gas',     (anyDrv && showM)  ? 'flex' : 'none');
    setElDisplay('brake',   (anyDrv && showM)  ? 'flex' : 'none');
    setElDisplay('drift',   (drv && !isPlane && showM) ? 'flex' : 'none');
    setElDisplay('hornBtn', (anyDrv && !isPlane && showM) ? 'flex' : 'none');
    setElDisplay('flyUp',   (isPlane && showM) ? 'flex' : 'none');
    setElDisplay('flyDown', (isPlane && showM) ? 'flex' : 'none');
    setElDisplay('camBtn',  showM ? 'flex' : 'none');
    setElDisplay('act',     (anyDrv || nearCar || nearTrn) ? 'flex' : 'none');
    setElText('actTxt',     drvTrn ? 'EXIT' : (drv ? (isPlane && S.y > 4 ? 'CHUTE' : 'EXIT') : (nearTrn ? 'TRAIN' : (nearCar && nearCar.spec.isPlane ? 'FLY' : 'CAR'))));
    setElDisplay('speed',   anyDrv ? 'block' : 'none');
    setElDisplay('cross',   (!anyDrv && started && !settingsOpen && !garageOpen && !fullMapOpen) ? 'block' : 'none');
  }

  // --- Solid Collisions (fast broadphase skip!) ---
  function resolveCircleVsWorld(obj, r) {
    const ox = obj.x, oz = obj.z, oy = obj.y;
    for (let i = 0; i < W.boxColliders.length; i++) {
      const b = W.boxColliders[i];
      if (ox + r < b.minX || ox - r > b.maxX || oz + r < b.minZ || oz - r > b.maxZ) continue;
      if (oy !== undefined && oy >= b.topY - 0.25) continue;
      const cx = Math.max(b.minX, Math.min(obj.x, b.maxX));
      const cz = Math.max(b.minZ, Math.min(obj.z, b.maxZ));
      const dx = obj.x - cx, dz = obj.z - cz;
      const d = Math.hypot(dx, dz);
      if (d < r) {
        if (d > 1e-4) {
          obj.x = cx + (dx / d) * r; obj.z = cz + (dz / d) * r;
        } else {
          const dL = obj.x - b.minX, dR = b.maxX - obj.x, dT = obj.z - b.minZ, dB = b.maxZ - obj.z;
          const m = Math.min(dL, dR, dT, dB);
          if (m === dL) obj.x = b.minX - r; else if (m === dR) obj.x = b.maxX + r;
          else if (m === dT) obj.z = b.minZ - r; else obj.z = b.maxZ + r;
        }
      }
    }
    for (const c of W.circleColliders) {
      if (obj.y !== undefined && obj.y >= c.topY - 0.25) continue;
      const dx = obj.x - c.x, dz = obj.z - c.z, d = Math.hypot(dx, dz);
      const minD = r + c.r;
      if (d < minD && d > 1e-4) { obj.x = c.x + (dx / d) * minD; obj.z = c.z + (dz / d) * minD; }
    }
    obj.x = Math.max(-CITY_BOUND, Math.min(CITY_BOUND, obj.x));
    obj.z = Math.max(-CITY_BOUND, obj.z);
    // Allow seamless driving/walking across Pier, Sea Link Bridge & Tropical Palm Resort Island!
    const onPier = Math.abs(obj.x) <= PIER_HALF_W && obj.z <= PIER_END_Z;
    const onBridge = Math.abs(obj.x - BRIDGE_X) <= BRIDGE_HALF_W - 0.5 && obj.z >= BEACH_Z - 2 && obj.z <= ISLAND_Z - ISLAND_R + 14;
    const distIsl = Math.hypot(obj.x - ISLAND_X, obj.z - ISLAND_Z);
    const onIsland = distIsl <= ISLAND_R - 1.5;

    if (onBridge && obj.z > WATER_Z - 0.5) {
      // Keep safely inside white bridge steel guard rails
      obj.x = Math.max(BRIDGE_X - BRIDGE_HALF_W + 0.9, Math.min(BRIDGE_X + BRIDGE_HALF_W - 0.9, obj.x));
    } else if (onIsland && obj.z > WATER_Z - 0.5) {
      // Keep safely on sandy Palm Resort Island beach
      if (distIsl > ISLAND_R - 2.0 && distIsl > 1e-4) {
        const s = (ISLAND_R - 2.0) / distIsl;
        obj.x = ISLAND_X + (obj.x - ISLAND_X) * s;
        obj.z = ISLAND_Z + (obj.z - ISLAND_Z) * s;
      }
    } else if (onPier) {
      obj.z = Math.min(PIER_END_Z - 1.5, obj.z);
    } else if (obj.z > WATER_Z - 0.5) {
      // Mainland shoreline clamp (unless aligned to enter Bridge or Pier!)
      obj.z = WATER_Z - 0.5;
    }
  }

  // --- COMPLETE SOLID & DRIVEABLE GTA-SA-STYLE TRAIN STATE MACHINE ---
  function updateTrain(dt) {
    const ts = W.trainState;
    if (!ts || !W.trainGroup) return;
    const st = ts.stations[ts.targetIdx];
    const dist = st.stopX - ts.x;

    if (S.drivingTrain) {
      ts.playerDriving = true;
      ts.state = 'DRIVING';
      ts.doorsOpen = Math.max(0, ts.doorsOpen - dt * 3.0);
      const thr = touchBtns.gas ? 1 : (touchBtns.brake ? -1 : (keys.KeyW || keys.ArrowUp ? 1 : (keys.KeyS || keys.ArrowDown ? -1 : 0)));
      if (thr > 0) ts.v += 11.5 * thr * dt;
      else if (thr < 0) ts.v += (ts.v > 1 ? 18.0 : 8.5) * thr * dt;
      else ts.v *= Math.pow(0.68, dt);
      ts.v = Math.max(-18, Math.min(38, ts.v)); // up to ~137 km/h express thrill!
      // Wheel sparks above ~95 km/h
      if (Math.abs(ts.v) > 26 && Math.random() < 0.45) {
        FX.spawn(ts.x + 5, 0.45, ts.z + (Math.random() < 0.5 ? -1.4 : 1.4), -ts.v * 0.25, 1.8, (Math.random() - 0.5) * 2, 'spark', 0.32, 0.8);
      }
      if (Math.abs(ts.v) > 32) CamCtrl.addShake(0.05);
      // Track player inside cab
      S.x = ts.x + 4.5; S.z = ts.z; S.y = 2.6;
      $('speed').textContent = `${Math.round(Math.abs(ts.v) * 3.6)} KM/H · TRAIN`;
    } else {
      ts.playerDriving = false;
      if (ts.state === 'DRIVING') ts.state = 'APPROACHING';
      if (ts.state === 'APPROACHING') {
        ts.v += (ts.maxSpeed - ts.v) * Math.min(1, dt * 1.4);
        if (dist > 0 && dist < 72) {
          if (!ts.hornPlayed) {
            ts.hornPlayed = true;
            if (Math.hypot(S.x - ts.x, S.z - ts.z) < 180) Aud.trainHorn();
          }
          ts.state = 'BRAKING';
        }
        if (dist < -5 && ts.x > 610) {
          ts.x = -625; ts.targetIdx = 0; ts.hornPlayed = false;
        }
      } else if (ts.state === 'BRAKING') {
        const targetV = Math.max(2.2, Math.sqrt(Math.max(0, dist) * 5.0));
        ts.v += (targetV - ts.v) * Math.min(1, dt * 3.8);
        if (dist <= 0.8) {
          ts.x = st.stopX; ts.v = 0; ts.state = 'STOPPED'; ts.stopTimer = 6.0;
        }
      } else if (ts.state === 'STOPPED') {
        ts.v = 0;
        ts.doorsOpen = Math.min(1, ts.doorsOpen + dt * 2.2);
        ts.stopTimer -= dt;
        if (ts.stopTimer <= 0) {
          ts.state = 'DEPARTING';
          if (Math.hypot(S.x - ts.x, S.z - ts.z) < 180) Aud.trainHorn();
        }
      } else if (ts.state === 'DEPARTING') {
        ts.doorsOpen = Math.max(0, ts.doorsOpen - dt * 2.6);
        ts.v += (ts.maxSpeed - ts.v) * Math.min(1, dt * 0.9);
        if (ts.v > 14) {
          ts.hornPlayed = false;
          ts.targetIdx = (ts.targetIdx + 1) % ts.stations.length;
          ts.state = 'APPROACHING';
          if (ts.targetIdx === 0 && ts.x > 400) ts.x = -625;
        }
      }
    }

    ts.x += ts.v * dt;
    if (ts.x > 635) { ts.x = -625; ts.targetIdx = 0; if (!S.drivingTrain) ts.state = 'APPROACHING'; ts.hornPlayed = false; }
    else if (ts.x < -635) { ts.x = 625; }
    W.trainGroup.position.x = ts.x;
    for (const dm of ts.doorMeshes) dm.mesh.position.x = dm.baseX + ts.doorsOpen * 1.45;
    if (ts.wheelMeshes) {
      const spin = -(ts.v * dt) / 0.42;
      for (const wh of ts.wheelMeshes) wh.rotation.y += spin;
    }

    // Train diesel exhaust smoke puffs when moving!
    if (Math.abs(ts.v) > 2 && Math.random() < 0.35 && (S.drivingTrain || Math.hypot(S.x - ts.x, S.z - ts.z) < 120)) {
      FX.spawn(ts.x - 1.2, 4.35, ts.z, -ts.v * 0.14 + (Math.random() - 0.5) * 0.8, 2.2 + Math.random() * 1.4, (Math.random() - 0.5) * 0.7, 'smoke', 0.55, 1.35);
    }
    // Audible track clack when close to moving train
    if (Math.abs(ts.v) > 4 && (S.drivingTrain || Math.hypot(S.x - ts.x, S.z - ts.z) < 55)) {
      ts.clackTimer -= dt * (Math.abs(ts.v) / 14);
      if (ts.clackTimer <= 0) { ts.clackTimer = 0.42; Aud.trainClack(S.drivingTrain ? 0.14 : 0.08); }
    }

    // Update nearby Train Status HUD pill
    const dStn = Math.min(...ts.stations.map(s => Math.hypot(S.x - s.stopX, S.z - ts.z)));
    const el = $('trainStatus');
    if (el) {
      if (S.drivingTrain) {
        el.style.display = 'block';
        el.textContent = `🚆 EXPRESS (${Math.round(Math.abs(ts.v) * 3.6)} KM/H) · GAS/BRAKE · HORN · EXIT`;
      } else if (dStn < 46 || Math.hypot(S.x - ts.x, S.z - ts.z) < 42) {
        el.style.display = 'block';
        el.textContent = ts.state === 'STOPPED'
          ? `🚆 ${st.name}: STOPPED (${Math.ceil(ts.stopTimer)}s) — Tap TRAIN to Drive!`
          : `🚆 ${st.name}: ${ts.state} (${Math.round(ts.v * 3.6)} KM/H)`;
      } else {
        el.style.display = 'none';
      }
    }
  }

  function enterTrain() {
    const ts = W.trainState; if (!ts) return;
    if (S.drivingCar) exitVehicle(false);
    S.drivingTrain = true;
    hero.g.visible = false;
    joy.active = false; joy.x = joy.y = 0; $('base').style.display = 'none';
    touchBtns.gas = touchBtns.brake = touchBtns.drift = touchBtns.steerL = touchBtns.steerR = false;
    Aud.trainHorn();
    showMsg('🚆 Driving Indian Express! GAS/BRAKE/HORN', 2.4);
    exitCooldown = 0.4;
  }

  function exitTrain() {
    const ts = W.trainState;
    S.drivingTrain = false;
    if (ts) ts.playerDriving = false;
    hero.g.visible = true;
    syncActiveOutfitVisibility();
    S.x = ts ? ts.x : S.x;
    S.z = (ts ? ts.z : RAIL_Z) - 4.4; // safely onto station platform side!
    S.y = surfaceInfo(S.x, S.z, W.ramps).y;
    S.vy = 0; S.speed = 0; S.face = Math.PI;
    hero.g.position.set(S.x, S.y, S.z);
    hero.g.rotation.y = S.face;
    touchBtns.gas = touchBtns.brake = touchBtns.drift = touchBtns.steerL = touchBtns.steerR = false;
    physicsAcc = 0;
    CamCtrl.onExitVehicle(S.face);
    exitCooldown = 0.4;
    showMsg('Exited Train', 1.2);
  }

  function resolveAgainstTrain(obj, r, isVehicle = false, car = null) {
    const ts = W.trainState;
    if (!ts) return false;
    const boxes = ts.getCoachBoxes();
    let hit = false;
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (obj.y !== undefined && obj.y >= b.topY - 0.35) continue;
      const cx = Math.max(b.minX, Math.min(obj.x, b.maxX));
      const cz = Math.max(b.minZ, Math.min(obj.z, b.maxZ));
      const dx = obj.x - cx, dz = obj.z - cz;
      const d = Math.hypot(dx, dz);
      if (d < r) {
        hit = true;
        if (d > 1e-4) {
          obj.x = cx + (dx / d) * r; obj.z = cz + (dz / d) * r;
        } else {
          // Firmly eject off track toward closest side (-Z platform or +Z clear side)
          obj.z = (obj.z <= ts.z) ? b.minZ - r - 0.25 : b.maxZ + r + 0.25;
        }
        if (ts.v > 2.5) {
          if (isVehicle && car) {
            car.v *= -0.35;
            damageCar(car, Math.min(60, ts.v * 2.2));
            FX.spawn(obj.x, (obj.y || 0) + 1.0, obj.z, 0, 3.0, 0, 'spark', 0.4, 1.1);
            if (car === S.drivingCar) { Aud.crash(1.0); CamCtrl.addShake(0.4); }
          } else if (obj === S) {
            hurtPlayer(Math.min(45, ts.v * 2.0));
            S.vy = 5.2; Aud.crash(0.8); CamCtrl.addShake(0.35);
          } else if (obj.hp !== undefined) {
            damageNPC(obj, 90, false);
          }
        }
      }
    }
    return hit;
  }

  function resolveCharacterVsVehicles(ent, r, isPlayer = false) {
    let deckY = -999, rideCar = null;
    for (const car of vehicles) {
      if (car === S.drivingCar) continue;
      const sp = car.spec, cos = Math.cos(car.a), sin = Math.sin(car.a);
      const dx = ent.x - car.x, dz = ent.z - car.z;
      let lx = dx * cos - dz * sin, lz = dx * sin + dz * cos;
      const limW = sp.halfW + r, limL = sp.halfL + r;
      if (Math.abs(lx) < limW && Math.abs(lz) < limL) {
        const localDeck = (lz >= sp.hoodZMin ? sp.hoodY : sp.roofY) + car.y;
        if (isPlayer && ent.y >= localDeck - 0.42 && ent.vy <= 3.0) {
          deckY = Math.max(deckY, localDeck);
          rideCar = car;
        } else if ((ent.y ?? 0) < car.y + sp.roofY + 0.15) {
          if (limW - Math.abs(lx) < limL - Math.abs(lz)) lx = (lx >= 0 ? 1 : -1) * limW;
          else lz = (lz >= 0 ? 1 : -1) * limL;
          ent.x = car.x + lx * cos + lz * sin;
          ent.z = car.z - lx * sin + lz * cos;
          if (isPlayer && Math.abs(car.v) > 5.5) {
            hurtPlayer(Math.min(35, Math.abs(car.v) * 1.4));
            S.vy = 4.2; Aud.crash(0.5); CamCtrl.addShake(0.24);
          }
        }
      }
    }
    return { deckY, rideCar };
  }

  function resolveCarVsWorld(car) {
    const sp = car.spec, fx = Math.sin(car.a), fz = Math.cos(car.a);
    const off = Math.max(0.2, sp.halfL - sp.halfW * 0.92);
    let hitSpeed = 0;
    for (const s of [-off, 0, off]) {
      const probe = { x: car.x + fx * s, z: car.z + fz * s, y: car.y + 0.6 };
      const ox = probe.x, oz = probe.z;
      resolveCircleVsWorld(probe, sp.halfW);
      const px = probe.x - ox, pz = probe.z - oz;
      if (Math.hypot(px, pz) > 0.002) {
        car.x += px; car.z += pz;
        hitSpeed = Math.max(hitSpeed, Math.abs(car.v));
        // GTA SA smooth wall-glancing slide: lose speed gently on scrape, harder on head-on hit!
        const pm = Math.hypot(px, pz) || 1;
        const headOn = Math.abs((px * fx + pz * fz) / pm);
        car.v *= (0.86 - headOn * 0.34);
      }
    }
    if (hitSpeed > 5.5) {
      if (car === S.drivingCar) {
        Aud.crash(Math.min(1, hitSpeed / 20));
        CamCtrl.addShake(Math.min(0.32, hitSpeed * 0.015));
      } else if (Math.hypot(car.x - S.x, car.z - S.z) < 35) {
        Aud.crash(Math.min(0.8, hitSpeed / 24));
      }
      FX.spawn(car.x, car.y + 0.9, car.z, (Math.random() - 0.5) * 4, 2, (Math.random() - 0.5) * 4, 'spark', 0.32, 0.85);
      if (hitSpeed > 12) damageCar(car, (hitSpeed - 10) * 1.5);
    }
  }

  function resolveCarsVsCars() {
    const pxRef = S.x, pzRef = S.z;
    for (let i = 0; i < vehicles.length; i++) {
      const a = vehicles[i];
      if (!a.mesh.root.visible) continue;
      if (Math.abs(a.x - pxRef) > 190 || Math.abs(a.z - pzRef) > 190) continue;
      for (let j = i + 1; j < vehicles.length; j++) {
        const b = vehicles[j];
        if (!b.mesh.root.visible) continue;
        if (Math.abs(a.v) < 0.05 && Math.abs(b.v) < 0.05) continue;
        const dxAB = b.x - a.x, dzAB = b.z - a.z;
        const maxR = a.spec.halfL + b.spec.halfL + 1.5;
        if (Math.abs(dxAB) > maxR || Math.abs(dzAB) > maxR) continue;
        if (Math.abs((a.y || 0) - (b.y || 0)) > 4.0) continue;
        const aFx = Math.sin(a.a), aFz = Math.cos(a.a), bFx = Math.sin(b.a), bFz = Math.cos(b.a);
        const aOff = a.spec.halfL * 0.52, bOff = b.spec.halfL * 0.52, minD = a.spec.halfW + b.spec.halfW;
        for (const sa of [-aOff, aOff]) {
          for (const sb of [-bOff, bOff]) {
            const ax = a.x + aFx * sa, az = a.z + aFz * sa, bx = b.x + bFx * sb, bz = b.z + bFz * sb;
            const cdx = bx - ax, cdz = bz - az, d = Math.hypot(cdx, cdz);
            if (d < minD && d > 1e-4) {
              const ov = (minD - d) * 0.55, nx = cdx / d, nz = cdz / d;
              a.x -= nx * ov; a.z -= nz * ov; b.x += nx * ov; b.z += nz * ov;
              const relV = Math.abs(a.v) + Math.abs(b.v);
              if (relV > 4.5) {
                if (a === S.drivingCar || b === S.drivingCar) {
                  Aud.crash(Math.min(1, relV / 22));
                  CamCtrl.addShake(Math.min(0.28, relV * 0.014));
                  if (a.isPolice || b.isPolice) addWanted(1);
                }
                FX.spawn((ax + bx) * 0.5, Math.max(a.y, b.y) + 0.9, (az + bz) * 0.5, 0, 2.5, 0, 'spark', 0.35, 0.95);
                a.v *= 0.58; b.v *= 0.58;
                if (relV > 12) { damageCar(a, relV * 0.75); damageCar(b, relV * 0.75); }
              }
            }
          }
        }
      }
    }
  }

  // --- Combat, Wanted, Missions & Vehicle Entry ---
  function addWanted(n = 1) {
    if (window.__DN_CHEATS && window.__DN_CHEATS.neverWanted) { S.wanted = 0; S.wantedTimer = 0; return; }
    S.wanted = Math.min(5, S.wanted + n); S.wantedTimer = 14 + S.wanted * 4;
  }
  function hurtPlayer(dmg) {
    if (S.armor > 0) {
      const absorb = Math.min(S.armor, dmg * 0.65);
      S.armor -= absorb; dmg -= absorb;
    }
    S.hp = Math.max(0, S.hp - dmg);
    hurtFlash = 0.36;
    if (S.hp <= 0) {
      if (S.drivingCar) exitVehicle(true);
      S.hp = 100; S.armor = 50; S.wanted = 0; S.money = Math.max(0, S.money - 50);
      S.x = 8.5; S.z = -35; S.y = 0.14; S.vy = 0;
      CamCtrl.snapToTarget(S.x, S.y, S.z, 0, 0.24);
      if (window.__DN_GTAV && window.__DN_GTAV.onWasted) window.__DN_GTAV.onWasted(50);
      else showMsg('WASTED! City Hospital (-₹50)', 3.0);
      saveGame();
    }
  }
  function damageCar(car, dmg) {
    if (car.destroyed) return;
    car.hp -= dmg;
    if (car.mesh.paint) {
      const ratio = Math.max(0.28, car.hp / car.maxHp);
      car.mesh.paint.color.copy(car.mesh.baseHexColor).multiplyScalar(0.55 + ratio * 0.45);
    }
    if (car.hp <= 0) {
      car.hp = 0; car.destroyed = true; car.respawnT = 18; car.v = 0; car.ai = false; car.hasDriver = false;
      if (Ent.setDriverOutfit) Ent.setDriverOutfit(car, null);
      if (car.mesh.driverHead) car.mesh.driverHead.visible = false;
      Aud.explode();
      CamCtrl.addShake(0.42);
      for (let i = 0; i < 18; i++) {
        FX.spawn(car.x + (Math.random() - 0.5) * 2, car.y + 0.9, car.z + (Math.random() - 0.5) * 2,
          (Math.random() - 0.5) * 9, 3 + Math.random() * 6, (Math.random() - 0.5) * 9, i % 2 ? 'fire' : 'smoke', 0.95, 1.7);
      }
      if (car === S.drivingCar) { exitVehicle(true); hurtPlayer(55); }
      if (Math.hypot(car.x - S.x, car.z - S.z) < 7) hurtPlayer(30);
      addWanted(1);
    }
  }
  function damageNPC(npc, dmg, fromPlayer = true) {
    if (npc.dead || npc.role === 'cyborg') return;
    npc.hp -= dmg;
    FX.spawn(npc.x, npc.y + 1.2, npc.z, (Math.random() - 0.5) * 2.5, 2.2, (Math.random() - 0.5) * 2.5, 'hit', 0.4, 0.7);
    if (npc.hp <= 0) {
      npc.dead = true; npc.respawnT = npc.role === 'gunda' ? 999 : (npc.role === 'skeleton' ? 28 : 20);
      npc.mesh.g.rotation.x = Math.PI / 2; npc.mesh.g.position.y = npc.y + 0.25;
      if (fromPlayer) {
        S.money += npc.role === 'skeleton' ? 150 : (npc.role === 'gunda' ? 80 : 35);
        if (npc.role === 'skeleton') {
          S.respect = Math.min(100, S.respect + 6);
          if (window.__DN_GTAV && window.__DN_GTAV.addFocus) window.__DN_GTAV.addFocus(28);
          showMsg('Skeleton Assassin Defeated! +₹150', 2.0);
        } else if (npc.role === 'gunda') {
          S.missionKills++; S.respect = Math.min(100, S.respect + 4); updateMissionHUD();
          if (window.__DN_GTAV && window.__DN_GTAV.addFocus) window.__DN_GTAV.addFocus(22);
          if (MISSIONS[S.missionIdx].type === 'gundas' && S.missionKills >= 3) completeMission();
        } else addWanted(npc.role === 'cop' ? 2 : 1);
        saveGame();
      }
    } else if (fromPlayer) {
      if (npc.role === 'ped') { npc.fleeT = 8; addWanted(1); }
      if (npc.role === 'cop') addWanted(1);
    }
  }
  function completeMission() {
    const m = MISSIONS[S.missionIdx];
    S.money += m.reward; S.hp = S.maxHp; S.armor = Math.min(S.maxArmor, S.armor + 35);
    S.respect = Math.min(100, S.respect + 8);
    S.ammo[1] += 18; S.ammo[2] += 6; S.ammo[3] += 30;
    Aud.mission();
    if (window.__DN_GTAV && window.__DN_GTAV.onMissionPassed) window.__DN_GTAV.onMissionPassed(m.title, m.reward);
    else showMsg(`MISSION PASSED! +₹${m.reward}`, 3.2);
    updateWeaponHUD(); saveGame(); setupMission(S.missionIdx + 1);
  }
  function findNearestCar(maxDist = 5.0) {
    let best = null, bestD = maxDist;
    for (const c of vehicles) {
      if (c.destroyed) continue;
      const d = Math.hypot(c.x - S.x, c.z - S.z);
      if (d < bestD) { bestD = d; best = c; }
    }
    return best;
  }
  let _airTimeAcc = 0;
  let _driftHoldT = 0;
  function enterVehicle(car) {
    if (!car || car.destroyed) return;
    if (car.hasDriver) { car.ai = false; car.hasDriver = false; addWanted(1); showMsg(`${car.spec.name} (+1 ★)`, 1.6); }
    else showMsg(car.spec.name, 1.3);
    S.drivingCar = car;
    _airTimeAcc = 0;
    _driftHoldT = 0;
    hero.g.visible = false;
    if (car.mesh && car.mesh.driverHead) {
      car.mesh.driverHead.visible = true;
      if (Ent.setDriverOutfit) Ent.setDriverOutfit(car, activeOutfit);
    } else if (Ent.setDriverOutfit) {
      Ent.setDriverOutfit(car, activeOutfit);
    }
    CamCtrl.onEnterVehicle(car);
    joy.active = false; joy.id = null; joy.x = joy.y = 0; $('base').style.display = 'none';
  }
  function exitVehicle(forced = false) {
    try {
      const car = S.drivingCar; if (!car) return;
      S.drivingCar = null;
      S.drivingTrain = false;
      _airTimeAcc = 0;
      _driftHoldT = 0;
      exitCooldown = 0.4;
      if (Ent.setDriverOutfit) Ent.setDriverOutfit(car, null);
      if (car.mesh && car.mesh.driverHead) car.mesh.driverHead.visible = false;
      // Restore EXACT active hero outfit across ALL 8 skins (fixes claret & rider disappearing/swapping!)
      syncActiveOutfitVisibility();
      hero.g.visible = true;

      const cx0 = Number.isFinite(car.x) ? car.x : 0;
      const cz0 = Number.isFinite(car.z) ? car.z : 17;
      const cy0 = Number.isFinite(car.y) ? car.y : 0.14;
      const ca0 = Number.isFinite(car.a) ? car.a : 0;
      const hw = (car.spec && car.spec.halfW) ? car.spec.halfW : 1.05;
      const hl = (car.spec && car.spec.halfL) ? car.spec.halfL : 2.25;
      const sd = hw + 0.92;
      const cands = [
        [cx0 + Math.cos(ca0) * sd, cz0 - Math.sin(ca0) * sd],
        [cx0 - Math.cos(ca0) * sd, cz0 + Math.sin(ca0) * sd],
        [cx0 - Math.sin(ca0) * (hl + 1.05), cz0 - Math.cos(ca0) * (hl + 1.05)],
        [cx0 + Math.sin(ca0) * (hl + 1.05), cz0 + Math.cos(ca0) * (hl + 1.05)]
      ];
      let ex = cands[0][0], ez = cands[0][1];
      for (let i = 0; i < cands.length; i++) {
        const cx = cands[i][0], cz = cands[i][1];
        const t = { x: cx, z: cz, y: cy0 };
        resolveCircleVsWorld(t, 0.46);
        if (Number.isFinite(t.x) && Number.isFinite(t.z) && Math.hypot(t.x - cx, t.z - cz) < 0.35) {
          ex = t.x; ez = t.z; break;
        }
      }
      S.x = Number.isFinite(ex) ? ex : 146;
      S.z = Number.isFinite(ez) ? ez : 77.2;
      const groundAtExit = surfaceInfo(S.x, S.z, W.ramps).y;
      if (car.spec && car.spec.isPlane && cy0 > groundAtExit + 4.0) {
        S.y = cy0; S.vy = -2.2; S.parachuting = true;
        showMsg('🪂 PARACHUTE OPEN!', 2.0);
      } else {
        S.y = Number.isFinite(groundAtExit) ? groundAtExit : 0.14;
        S.vy = forced ? 3.2 : 0;
        S.parachuting = false;
      }
      S.speed = 0; S.face = ca0; S.turnLean = 0; S.landSquash = 0;
      if (car.mesh && car.mesh.body) car.mesh.body.rotation.set(0, 0, 0);
      car.dx = 0; car.dz = 0; car.latV = 0;
      hero.g.position.set(S.x, S.y, S.z);
      hero.g.rotation.y = S.face;
      hero.aimTimer = 0;

      // Clear ALL held/pending input states & prevent physics catch-up spiral freeze!
      physicsAcc = 0;
      joy.active = false; joy.id = null; joy.x = joy.y = 0; $('base').style.display = 'none';
      camDrag.active = false; camDrag.id = null;
      pressed.KeyE = pressed.KeyF = pressed.Fire = pressed.Space = false;
      touchBtns.gas = touchBtns.brake = touchBtns.drift = touchBtns.steerL = touchBtns.steerR = touchBtns.flyUp = touchBtns.flyDown = touchBtns.fire = touchBtns.sprint = false;
      const actIds = ['gas','brake','drift','steerL','steerR','flyUp','flyDown','fire','sprint'];
      for (let i = 0; i < actIds.length; i++) {
        const el = $(actIds[i]); if (el && el.classList.contains('active')) el.classList.remove('active');
      }
      const spEl = $('speed'); if (spEl) spEl.classList.remove('lowHp');

      Aud.updateSkid(0);
      Aud.updateEngine(false, 0, false, false);
      CamCtrl.onExitVehicle(S.face);
      CamCtrl.snapToTarget(S.x, S.y, S.z, S.face + Math.PI, 0.24);
    } catch (err) {
      console.error('exitVehicle error:', err);
      S.drivingCar = null;
      S.drivingTrain = false;
      physicsAcc = 0;
      syncActiveOutfitVisibility();
      hero.g.visible = true;
      showMsg('Exit recovery: ' + (err && err.message ? err.message : 'safe reset'), 2.2);
    }
  }

  function tryFire() {
    if (S.drivingCar || fireCooldown > 0) return;
    const w = WEAPONS[S.weaponIdx];
    if (!w.inf && S.ammo[S.weaponIdx] <= 0) { cycleWeapon(0); return; }
    fireCooldown = w.rate;
    if (!w.inf) { S.ammo[S.weaponIdx]--; updateWeaponHUD(); }
    S.face = CamMod.wrapAngle(CamCtrl.state.yaw + Math.PI);
    hero.aimTimer = 0.28;
    if (w.id === 'fist' || w.id === 'longsword' || w.id === 'dualblades') {
      Aud.punch();
      const isBlade = w.id !== 'fist';
      if (isBlade) {
        swordSwingT = 1.0;
        CamCtrl.addShake(w.id === 'longsword' ? 0.09 : 0.055);
        const fxCol = w.id === 'longsword' ? 'spark' : 'dust';
        for (let a = -2; a <= 2; a++) {
          const sa = S.face + a * 0.36;
          FX.spawn(S.x + Math.sin(sa) * 1.9, S.y + 1.22, S.z + Math.cos(sa) * 1.9, Math.sin(sa) * 2.5, 0.8, Math.cos(sa) * 2.5, fxCol, 0.28, 0.72);
        }
      }
      for (const npc of npcs) {
        if (npc.dead) continue;
        const d = Math.hypot(npc.x - S.x, npc.z - S.z);
        if (d < w.range) {
          const meleeMult = (w.id === 'fist' && activeOutfit === 'titan') ? 2.4 : (w.id === 'fist' && activeOutfit === 'panther') ? 1.85 : 1.0;
          damageNPC(npc, w.dmg * meleeMult, true);
          FX.spawn(npc.x, npc.y + 1.2, npc.z, (Math.random() - 0.5) * 4, 2.2, (Math.random() - 0.5) * 4, 'spark', 0.3, 0.75);
          if (!isBlade) break;
        }
      }
      for (const car of vehicles) {
        if (car.destroyed || !isBlade) continue;
        if (Math.hypot(car.x - S.x, car.z - S.z) < w.range + car.spec.halfW) {
          damageCar(car, w.dmg * 0.45);
        }
      }
      return;
    }
    Aud.gun(w.id === 'sniper' ? 'shotgun' : w.id);
    CamCtrl.addShake(w.id === 'shotgun' ? 0.14 : (w.id === 'sniper' ? 0.12 : 0.055));
    const dir = new T.Vector3();
    cam.getWorldDirection(dir);
    // Subtle GTA SA mobile soft-lock aim assist toward nearby enemy in front cone!
    if (isTouch) {
      let bestDot = 0.90, bestDir = null;
      for (let i = 0; i < npcs.length; i++) {
        const n = npcs[i];
        if (n.dead || (n.role !== 'gunda' && n.role !== 'skeleton' && !(n.role === 'cop' && S.wanted > 0))) continue;
        const tx = n.x - S.x, ty = (n.y + 1.15) - (S.y + 1.38), tz = n.z - S.z;
        const tl = Math.hypot(tx, ty, tz);
        if (tl < 1.0 || tl > w.range) continue;
        const dtc = (tx * dir.x + ty * dir.y + tz * dir.z) / tl;
        if (dtc > bestDot) { bestDot = dtc; bestDir = [tx / tl, ty / tl, tz / tl]; }
      }
      if (bestDir) dir.set(bestDir[0], bestDir[1], bestDir[2]);
    }
    const mx = S.x + Math.sin(S.face) * 0.65, my = S.y + 1.38, mz = S.z + Math.cos(S.face) * 0.65;
    FX.spawn(mx, my, mz, 0, 0.3, 0, 'spark', 0.14, 0.85);
    if (gfx139) gfx139.spawnBurst(mx, my, mz, 0xffd166, 8);
    FX.muzzleFlash(mx, my, mz);
    for (const npc of npcs) if (!npc.dead && npc.role === 'ped' && Math.hypot(npc.x - S.x, npc.z - S.z) < 22) npc.fleeT = 6;
    for (let p = 0; p < w.pellets; p++) {
      const rx = dir.x + (Math.random() - 0.5) * w.spread;
      const ry = dir.y + (Math.random() - 0.5) * w.spread;
      const rz = dir.z + (Math.random() - 0.5) * w.spread;
      const rl = Math.hypot(rx, ry, rz) || 1;
      const dx = rx / rl, dy = ry / rl, dz = rz / rl;
      let hx = mx + dx * w.range, hy = my + dy * w.range, hz = mz + dz * w.range, hit = false;
      for (let dist = 1.0; dist <= w.range; dist += 0.72) {
        const px = mx + dx * dist, py = my + dy * dist, pz = mz + dz * dist;
        if (py <= 0.05) { hx = px; hy = 0.08; hz = pz; FX.spawn(hx, hy, hz, 0, 1.5, 0, 'dust', 0.32, 0.55); break; }
        for (const npc of npcs) {
          if (!npc.dead && Math.hypot(px - npc.x, pz - npc.z) < 0.68 && py >= npc.y && py <= npc.y + 1.95) {
            damageNPC(npc, w.dmg, true); hx = px; hy = py; hz = pz; hit = true; break;
          }
        }
        if (hit) break;
        for (const car of vehicles) {
          if (car.destroyed) continue;
          const cos = Math.cos(car.a), sin = Math.sin(car.a);
          const lx = (px - car.x) * cos - (pz - car.z) * sin, lz = (px - car.x) * sin + (pz - car.z) * cos;
          if (Math.abs(lx) < car.spec.halfW && Math.abs(lz) < car.spec.halfL && py >= car.y && py <= car.y + car.spec.roofY + 0.1) {
            damageCar(car, w.dmg * 0.65); if (car.isPolice) addWanted(1);
            FX.spawn(px, py, pz, (Math.random() - 0.5) * 3, 2, (Math.random() - 0.5) * 3, 'spark', 0.3, 0.7);
            hx = px; hy = py; hz = pz; hit = true; break;
          }
        }
        if (hit) break;
        for (const b of W.boxColliders) {
          if (px >= b.minX && px <= b.maxX && pz >= b.minZ && pz <= b.maxZ && py <= b.topY) {
            FX.spawn(px, py, pz, 0, 1.2, 0, 'spark', 0.25, 0.5); hx = px; hy = py; hz = pz; hit = true; break;
          }
        }
        if (hit) break;
      }
      FX.spawnTracer(mx, my, mz, hx, hy, hz);
    }
  }

  // --- Traffic Light Phase Helper ---
  // cycle: 0..10s NS green, 10..12s NS amber, 12..22s EW green, 22..24s EW amber
  function getTrafficState(t) {
    const ph = t % 24;
    return {
      ns: ph < 10 ? 'green' : ph < 12 ? 'amber' : 'red',
      ew: ph < 12 ? 'red' : ph < 22 ? 'green' : 'amber'
    };
  }

  // --- Fixed Physics Step (drives player, cars, collisions, NPCs) ---
  function physicsStep(dt, isNight, dusk, tState) {
    const kbSteer = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0);
    const kbX = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
    const kbY = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
    const ix = Math.abs(joy.x) > 0.08 ? joy.x : kbX;
    const iy = Math.abs(joy.y) > 0.08 ? joy.y : kbY;

    if (exitCooldown > 0) exitCooldown -= dt;
    const nearCar = (!S.drivingCar && !S.drivingTrain) ? findNearestCar(4.2) : null;
    if ((pressed.KeyE || pressed.KeyF) && exitCooldown <= 0) {
      pressed.KeyE = pressed.KeyF = false;
      if (S.drivingTrain) exitTrain();
      else if (S.drivingCar) exitVehicle(false);
      else if (isNearTrainBoard()) enterTrain();
      else if (nearCar) enterVehicle(nearCar);
    }

    fireCooldown = Math.max(0, fireCooldown - dt);
    const curW = WEAPONS[S.weaponIdx];
    if (pressed.Fire || pressed.KeyG || (curW.auto && (touchBtns.fire || keys.KeyG))) tryFire();

    // --- PLAYER UPDATE ---
    Aud.tickRadio(dt);
    if (S.drivingTrain) {
      updateTrain(dt);
    } else if (S.drivingCar && S.drivingCar.spec.isPlane) {
      // === REAL FLYABLE AIRPLANE PHYSICS ("Dhool Wing X1") ===
      const pl = S.drivingCar, sp = pl.spec;
      const throttle = touchBtns.gas ? 1 : touchBtns.brake ? -1 : -iy;
      const steerInput = touchBtns.steerL ? 1 : touchBtns.steerR ? -1 : kbSteer;
      const pitchUp = !!keys.KeyQ || !!keys.Space || touchBtns.flyUp;
      const pitchDn = !!keys.KeyZ || !!keys.ControlLeft || touchBtns.flyDown;
      if (throttle > 0.1) pl.v += sp.accel * throttle * dt;
      else if (throttle < -0.1) pl.v += 22 * throttle * dt;
      else pl.v *= Math.pow(0.72, dt);
      pl.v = Math.max(-8, Math.min(sp.maxSpeed, pl.v));

      const sInfo = surfaceInfo(pl.x, pl.z, W.ramps);
      const airborne = pl.y > sInfo.y + 0.65;
      const turnPower = airborne ? 1.0 : Math.min(1, Math.abs(pl.v) / 8);
      pl.a += steerInput * sp.turn * turnPower * dt;

      // Climb / dive / auto-takeoff when speed crosses 24 m/s!
      let climbCmd = (pitchUp ? 1 : 0) - (pitchDn ? 1 : 0);
      if (!airborne && pl.v > 24 && throttle > 0.1 && climbCmd === 0) climbCmd = 0.55;
      if (airborne || climbCmd > 0) {
        const lift = pl.v > 14 ? (climbCmd * 15.5) : -8.5;
        pl.vy += (lift - pl.vy) * Math.min(1, dt * 4.5);
        pl.y = Math.min(130, pl.y + pl.vy * dt);
      }
      if (pl.y <= sInfo.y) {
        pl.y = sInfo.y; pl.vy = 0;
      }
      pl.x += Math.sin(pl.a) * pl.v * dt;
      pl.z += Math.cos(pl.a) * pl.v * dt;
      // Soft world boundary so plane turns gracefully across the 1.9km GTA V Mega World!
      if (Math.hypot(pl.x, pl.z) > 960) {
        pl.a = CamMod.wrapAngle(Math.atan2(-pl.x, -pl.z));
      }
      pl.dx = Math.sin(pl.a) * pl.v * dt; pl.dz = Math.cos(pl.a) * pl.v * dt;

      // Spin propeller + bank roll + climb pitch!
      if (pl.mesh.propSpinner) pl.mesh.propSpinner.rotation.z += (6 + Math.abs(pl.v) * 1.4) * dt;
      const tgtRoll = airborne ? (-steerInput * 0.48) : 0;
      const tgtPitch = airborne ? (-Math.max(-0.38, Math.min(0.38, pl.vy * 0.025))) : 0;
      pl.mesh.body.rotation.z += (tgtRoll - pl.mesh.body.rotation.z) * Math.min(1, dt * 6);
      pl.mesh.body.rotation.x += (tgtPitch - pl.mesh.body.rotation.x) * Math.min(1, dt * 6);
      pl.mesh.body.position.y = 0;

      // Wingtip contrails at high altitude/speed
      if (airborne && Math.abs(pl.v) > 22 && Math.random() < 0.45) {
        FX.spawn(pl.x + Math.cos(pl.a) * 5.2, pl.y + 1.1, pl.z - Math.sin(pl.a) * 5.2, 0, 0, 0, 'smoke', 0.26, 0.7);
        FX.spawn(pl.x - Math.cos(pl.a) * 5.2, pl.y + 1.1, pl.z + Math.sin(pl.a) * 5.2, 0, 0, 0, 'smoke', 0.26, 0.7);
      }
      if (airborne) S.flySkill = Math.min(100, S.flySkill + dt * 1.6);

      S.x = pl.x; S.z = pl.z; S.y = pl.y;
      const alt = Math.max(0, Math.round(pl.y - sInfo.y));
      $('speed').textContent = `ALT ${alt}m · ${Math.round(Math.abs(pl.v) * 4.4)} KM/H`;
      Aud.updateEngine(true, pl.v * 0.75, throttle > 0.1, false);
      Aud.updateSkid(0);
      updateTrain(dt);
    } else if (S.drivingCar) {
      const car = S.drivingCar, sp = car.spec;
      if (Math.abs(car.v) > 16) S.driveSkill = Math.min(100, S.driveSkill + dt * 0.8);
      const throttle = touchBtns.gas ? 1 : touchBtns.brake ? -1 : -iy;
      const handbrake = !!keys.Space || touchBtns.drift;
      const grip = S.rainIntensity > 0.3 ? 0.72 : 1.0;

      // Realistic 5-speed torque curve, ABS braking, smooth coasting & reverse!
      const ratio = Math.min(1, Math.abs(car.v) / Math.max(1, sp.maxSpeed));
      const gearNum = car.v < -0.4 ? 'R' : (car.v < 0.4 ? 'N' : 'G' + Math.min(5, 1 + Math.floor(ratio * 4.9)));
      const torqueCurve = 1.0 - Math.pow(ratio, 1.65) * 0.68; // strong smooth launch, natural high-gear taper
      const brkPow = sp.brake || 16.0;
      const dragPow = sp.drag || 0.48;

      if (throttle > 0.1) {
        if (car.v < -0.5) car.v += brkPow * throttle * dt;
        else car.v += sp.accel * torqueCurve * throttle * dt;
      } else if (throttle < -0.1) {
        if (car.v > 0.6) car.v += brkPow * grip * throttle * dt;
        else car.v += sp.accel * 0.42 * throttle * dt; // realistic controlled reverse
      }

      if (handbrake && Math.abs(car.v) > 0.5) car.v *= Math.pow(S.rainIntensity > 0.3 ? 0.25 : 0.12, dt);
      else if (Math.abs(throttle) < 0.1) car.v *= Math.pow(dragPow, dt); // realistic rolling engine drag
      if (Math.abs(car.v) < 0.08 && Math.abs(throttle) < 0.1) car.v = 0;

      car.v = Math.max(-sp.maxSpeed * 0.32, Math.min(sp.maxSpeed, car.v));

      // Weighted progressive steering & speed-sensitive radius (extra razor-sharp grip in GTA V FOCUS mode!)
      const focusBoost = (window.__DN_GTAV && window.__DN_GTAV.focusActive) ? 1.48 : 1.0;
      const steerInput = touchBtns.steerL ? 1 : touchBtns.steerR ? -1 : kbSteer;
      const steerResp = (sp.isBike ? 8.2 : (sp.isHeavy ? 4.4 : 6.8)) * focusBoost;
      car.steerAngle += (steerInput * 0.48 - car.steerAngle) * Math.min(1, dt * steerResp);
      if (Math.abs(car.v) > 0.35) {
        const speedEase = 1 - Math.min(0.42, ratio * 0.46); // tighter at low speed, stable on highway!
        const turnScale = Math.min(1, Math.abs(car.v) / 4.8) * (car.v >= 0 ? 1 : -1) * (handbrake ? 1.48 : 1.0) * speedEase;
        car.a += (car.steerAngle / 0.48) * sp.turn * focusBoost * turnScale * dt;
      }

      // Real sideways tail-out slide (tight planted grip normally, buttery slide on DRIFT/rain!)
      const gripRate = ((handbrake || S.rainIntensity > 0.35) ? 2.4 : 10.5) * focusBoost;
      if (handbrake && Math.abs(steerInput) > 0.1 && Math.abs(car.v) > 5.0) {
        car.latV = Math.max(-11, Math.min(11, (car.latV || 0) - steerInput * Math.abs(car.v) * 0.24 * dt * 6));
      }
      car.latV = (car.latV || 0) * Math.exp(-gripRate * dt);

      // Update solid Train Physics & State Machine every fixed step!
      updateTrain(dt);

      const prevX = car.x, prevZ = car.z;
      const fwdX = Math.sin(car.a), fwdZ = Math.cos(car.a);
      const rgtX = Math.cos(car.a), rgtZ = -Math.sin(car.a);
      car.x += (fwdX * car.v + rgtX * car.latV) * dt;
      car.z += (fwdZ * car.v + rgtZ * car.latV) * dt;
      resolveCarVsWorld(car);
      resolveAgainstTrain(car, car.spec.halfW + 0.2, true, car);
      car.dx = car.x - prevX; car.dz = car.z - prevZ;

      const sInfo = surfaceInfo(car.x, car.z, W.ramps);
      const wasAir = car.y > sInfo.y + 0.35;
      if (sInfo.onRamp && Math.abs(car.v) > 8) car.vy = Math.max(car.vy, Math.abs(car.v) * 0.38);
      // Heavy realistic car gravity (snappier descent than rise -> feels truly weighty!)
      const carG = car.vy > 0 ? 24.0 : 30.0;
      car.vy -= carG * dt;
      car.y += car.vy * dt;
      if (car.y > sInfo.y + 0.45) {
        _airTimeAcc += dt;
      }
      if (car.y <= sInfo.y) {
        if (wasAir && car.vy < -3.6) {
          Aud.crash(Math.min(0.85, Math.abs(car.vy) * 0.045));
          car.suspVy -= Math.min(4.2, Math.abs(car.vy) * 0.36);
          CamCtrl.addShake(Math.min(0.34, Math.abs(car.vy) * 0.022));
          for (let dI = 0; dI < 3; dI++) {
            FX.spawn(car.x + (Math.random() - 0.5) * 1.8, sInfo.y + 0.14, car.z + (Math.random() - 0.5) * 1.8, (Math.random() - 0.5) * 2.4, 0.8 + Math.random(), (Math.random() - 0.5) * 2.4, 'dust', 0.38, 0.88);
          }
        }
        // Juicy Stunt Jump Air Time Cash & Focus Bonus!
        if (_airTimeAcc >= 0.65) {
          const bonus = Math.min(350, Math.round(_airTimeAcc * 140));
          S.money += bonus;
          S.respect = Math.min(100, S.respect + 3);
          if (window.__DN_GTAV && window.__DN_GTAV.addFocus) window.__DN_GTAV.addFocus(22);
          Aud.pickup();
          showMsg(`🔥 STUNT AIR ${_airTimeAcc.toFixed(1)}s! +₹${bonus}`, 1.9);
          for (let spI = 0; spI < 4; spI++) {
            FX.spawn(car.x + (Math.random() - 0.5) * 1.6, sInfo.y + 0.2, car.z + (Math.random() - 0.5) * 1.6, (Math.random() - 0.5) * 3, 1.4, (Math.random() - 0.5) * 3, 'spark', 0.3, 0.75);
          }
        }
        _airTimeAcc = 0;
        car.y = sInfo.y; car.vy = 0;
      }

      // Heavy spring-damper suspension bounce + physical pitch & OUTWARD centrifugal roll!
      car.suspVy += (-car.suspY * 48 - car.suspVy * 7.2) * dt;
      car.suspY = Math.max(-0.24, Math.min(0.18, car.suspY + car.suspVy * dt));
      // Realistic weight transfer: nose dive on braking, squat on launch & REAL bike counter-steer lean!
      const targetPitch = -throttle * (sp.isHeavy ? 0.025 : 0.044) + (handbrake && car.v > 4 ? 0.062 : 0);
      const rollGain = sp.isBike ? 0.40 : (sp.isHeavy ? 0.045 : 0.082);
      const targetRoll = (car.steerAngle / 0.48) * Math.min(1, Math.abs(car.v) / 11) * (rollGain + (S.rainIntensity > 0.3 ? 0.015 : 0));
      car.mesh.body.position.y += (car.suspY - car.mesh.body.position.y) * Math.min(1, dt * 12);
      car.mesh.body.rotation.x += (targetPitch - car.mesh.body.rotation.x) * Math.min(1, dt * 7);
      car.mesh.body.rotation.z += (targetRoll - car.mesh.body.rotation.z) * Math.min(1, dt * (sp.isBike ? 9 : 7));

      // Twin rear-tire drift smoke, persistent asphalt skid marks & Drift Mini-Turbo Surge!
      const skidding = (handbrake && Math.abs(car.v) > 4.5) || Math.abs(car.latV || 0) > 1.8 || (Math.abs(steerInput) > 0.5 && Math.abs(car.v) > 13.5);
      Aud.updateSkid(skidding ? Math.min(1, Math.abs(car.v) / 16) : 0);
      if (skidding && Math.abs(car.v) > 5.0) {
        _driftHoldT += dt;
      } else if (_driftHoldT > 0) {
        if (_driftHoldT >= 0.55 && !handbrake && car.v > 4.0) {
          const boost = Math.min(8.5, _driftHoldT * 5.2);
          car.v = Math.min(sp.maxSpeed * 1.18, car.v + boost);
          CamCtrl.addShake(0.06);
          Aud.pickup();
          for (let ex = -1; ex <= 1; ex += 2) {
            FX.spawn(car.x - fwdX * sp.halfL + rgtX * (ex * 0.48), car.y + 0.34, car.z - fwdZ * sp.halfL + rgtZ * (ex * 0.48), -fwdX * 3.5, 0.5, -fwdZ * 3.5, 'spark', 0.28, 0.72);
          }
          showMsg('⚡ DRIFT BOOST!', 0.9);
        }
        _driftHoldT = 0;
      }
      if (skidding) {
        skidTimer -= dt;
        if (skidTimer <= 0 && car.y <= sInfo.y + 0.12 && !sp.isBike) {
          skidTimer = 0.038;
          const skidHalfW = sp.halfW * 0.72;
          const backOff = sp.halfL * 0.62;
          spawnSkid(car.x - fwdX * backOff + rgtX * skidHalfW, sInfo.y, car.z - fwdZ * backOff + rgtZ * skidHalfW, car.a);
          spawnSkid(car.x - fwdX * backOff - rgtX * skidHalfW, sInfo.y, car.z - fwdZ * backOff - rgtZ * skidHalfW, car.a);
          if (window.__DN_GTAV && window.__DN_GTAV.addFocus) window.__DN_GTAV.addFocus(1.2);
        }
      }
      if (skidding && Math.random() < 0.55) {
        for (const wsx of [-0.72, 0.72]) {
          FX.spawn(car.x - fwdX * 1.35 + rgtX * wsx, car.y + 0.22, car.z - fwdZ * 1.35 + rgtZ * wsx, 0, 0.85, 0, S.rainIntensity > 0.3 ? 'splash' : 'dust', 0.42, 0.85);
        }
      } else if (S.rainIntensity > 0.35 && Math.abs(car.v) > 10 && Math.random() < 0.35) {
        FX.spawn(car.x - fwdX * 1.8, car.y + 0.18, car.z - fwdZ * 1.8, 0, 0.65, 0, 'splash', 0.3, 0.72);
      }
      if (car.type === 'sports' && throttle > 0.5 && car.v > 18 && Math.random() < 0.16) {
        FX.spawn(car.x - fwdX * 2.25 + rgtX * 0.48, car.y + 0.34, car.z - fwdZ * 2.25 + rgtZ * 0.48, -fwdX * 2, 0.4, -fwdZ * 2, 'spark', 0.16, 0.55);
      }

      S.x = car.x; S.z = car.z; S.y = car.y;
      setElText('speed', `${Math.round(Math.abs(car.v) * 3.6)} KM/H · ${gearNum}`);
      const spWarn = car.hp < car.maxHp * 0.35;
      if (_uiDisp._spWarn !== spWarn) {
        _uiDisp._spWarn = spWarn;
        $('speed').classList.toggle('lowHp', spWarn);
      }
      Aud.updateEngine(true, car.v * 1.15, throttle > 0.1, sp.isAuto);

      // Pay & Spray Garages (Downtown + East Highway)
      const nearGarage = GARAGES.some((g) => Math.hypot(car.x - g.x, car.z - g.z) < 4.2);
      if (nearGarage && (car.hp < car.maxHp || S.wanted > 0)) {
        if (S.money >= 200) {
          S.money -= 200; car.hp = car.maxHp; S.wanted = 0; Aud.repair();
          if (car.mesh.paint) car.mesh.paint.color.copy(car.mesh.baseHexColor);
          showMsg('Pay & Spray: Repair + Clear Stars! (-₹200)', 2.4); saveGame();
        } else if (car.hp < car.maxHp * 0.6) {
          car.hp = car.maxHp; Aud.repair();
          if (car.mesh.paint) car.mesh.paint.color.copy(car.mesh.baseHexColor);
          showMsg('Free Emergency Repair!', 1.8);
        }
      }
      const m = MISSIONS[S.missionIdx];
      if (m.type === 'stunt' && Math.hypot(car.x - m.x, car.z - m.z) < 9.5 && car.y > sInfo.y + 1.0) completeMission();
    } else {
      Aud.updateEngine(false, 0, false, false);
      Aud.updateSkid(0);
      // BEST-in-Class Third-Person Movement: crisp Walk->Jog->Sprint curve, snappy stop braking, strafe-aim, air control!
      const len = Math.min(1, Math.hypot(ix, iy));
      const wantSprint = (!!keys.ShiftLeft || !!keys.ShiftRight || touchBtns.sprint) && len > 0.15;
      const canSprint = wantSprint && !S.exhausted && S.stamina > 1 && hero.aimTimer <= 0;
      if (canSprint) {
        S.stamina = Math.max(0, S.stamina - 20 * dt);
        if (S.stamina <= 0.1) S.exhausted = true;
      } else {
        S.stamina = Math.min(S.maxStamina, S.stamina + (len > 0.15 ? 12 : 28) * dt);
        if (S.exhausted && S.stamina >= 25) S.exhausted = false;
      }
      // Smooth analog deflection: light push = strut walk (2.8), full = jog (5.4), sprint = fast run (9.4)
      const targetMax = canSprint ? 9.4 : (len < 0.52 ? 3.2 : 5.4);
      const accelRate = len > 0.06 ? 18.0 : 22.0; // instant responsive feel, zero mushy slide!
      S.speed += (len * targetMax - S.speed) * Math.min(1, dt * accelRate);

      // Camera-relative movement direction + strafe-aim lock while firing
      let yawDelta = 0, moveDirX = Math.sin(S.face), moveDirZ = Math.cos(S.face);
      if (len > 0.06) {
        const yw = CamCtrl.state.yaw;
        const vx = Math.sin(yw) * iy + Math.cos(yw) * ix;
        const vz = Math.cos(yw) * iy - Math.sin(yw) * ix;
        const vl = Math.hypot(vx, vz) || 1;
        moveDirX = vx / vl; moveDirZ = vz / vl;
        if (hero.aimTimer > 0) {
          // Strafe cleanly while keeping aim locked on camera forward!
          const aimFace = CamMod.wrapAngle(yw + Math.PI);
          S.face = CamMod.wrapAngle(S.face + CamMod.wrapAngle(aimFace - S.face) * Math.min(1, dt * 18));
        } else {
          const targetFace = Math.atan2(vx, vz);
          yawDelta = CamMod.wrapAngle(targetFace - S.face);
          S.face = CamMod.wrapAngle(S.face + yawDelta * Math.min(1, dt * 16));
        }
      }
      S.turnLean += (Math.max(-1, Math.min(1, yawDelta * 1.5)) - S.turnLean) * Math.min(1, dt * 12);

      // Sprint dust puffs at feet
      if (canSprint && S.speed > 7.5 && Math.random() < 0.22 && S.y <= surfaceInfo(S.x, S.z, W.ramps).y + 0.1) {
        FX.spawn(S.x - moveDirX * 0.25, S.y + 0.08, S.z - moveDirZ * 0.25, (Math.random() - 0.5) * 0.8, 0.35, (Math.random() - 0.5) * 0.8, 'dust', 0.22, 0.42);
      }

      const airMult = (S.vy !== 0 && S.y > surfaceInfo(S.x, S.z, W.ramps).y + 0.2) ? 0.88 : 1.0;
      S.x += moveDirX * S.speed * airMult * dt;
      S.z += moveDirZ * S.speed * airMult * dt;

      resolveCircleVsWorld(S, 0.42);
      resolveAgainstTrain(S, 0.45, false, null);
      const carHit = resolveCharacterVsVehicles(S, 0.42, true);
      if (carHit.rideCar) { S.x += carHit.rideCar.dx; S.z += carHit.rideCar.dz; }

      const groundY = Math.max(surfaceInfo(S.x, S.z, W.ramps).y, carHit.deckY);
      const onGroundRaw = S.y <= groundY + 0.08 && S.vy <= 0;
      // Coyote time (0.12s) & jump input buffer (0.14s) for crisp console-grade jump feel
      if (onGroundRaw) S.coyoteT = 0.12;
      else S.coyoteT = Math.max(0, S.coyoteT - dt);
      if (pressed.Space) S.jumpBufT = 0.14;
      else S.jumpBufT = Math.max(0, S.jumpBufT - dt);

      if (S.jumpBufT > 0 && S.coyoteT > 0) {
        const heroJumpBoost = (activeOutfit === 'titan' || activeOutfit === 'webhero' || activeOutfit === 'techfly' || activeOutfit === 'thunder' || activeOutfit === 'panther' || activeOutfit === 'widow' || activeOutfit === 'vision') ? 1.18 : 1.0;
        const sj = ((window.__DN_CHEATS && window.__DN_CHEATS.superJump) ? 1.65 : 1.0) * heroJumpBoost;
        S.vy = (canSprint ? 8.4 : 7.8) * sj;
        S.coyoteT = 0; S.jumpBufT = 0;
        Aud.jump();
        if (gfx139) gfx139.spawnBurst(S.x, S.y + 0.15, S.z, 0xe8d5a8, 7);
        FX.spawn(S.x, S.y + 0.08, S.z, (Math.random() - 0.5) * 1.4, 0.6, (Math.random() - 0.5) * 1.4, 'dust', 0.28, 0.62);
      }

      const prevVy = S.vy;
      if (S.parachuting) {
        // Gentle parachute glide & safe landing!
        S.vy = Math.max(-4.8, S.vy - 5.2 * dt);
        S.y += S.vy * dt;
        parachuteMesh.visible = true;
      } else {
        parachuteMesh.visible = false;
        // Asymmetric GTA San Andreas gravity: crisp launch (28 m/s²), heavy grounded fall (38 m/s²)!
        const pGrav = S.vy > 0 ? 28.0 : 38.0;
        S.vy = Math.max(-48, S.vy - pGrav * dt);
        S.y += S.vy * dt;
      }
      if (S.y <= groundY) {
        if (S.parachuting) {
          S.parachuting = false; parachuteMesh.visible = false;
          Aud.land(); showMsg('Safe Landing!', 1.2);
        } else if (prevVy < -5.8) {
          Aud.land();
          S.landSquash = Math.min(0.24, Math.abs(prevVy) * 0.018);
          CamCtrl.addShake(Math.min(0.26, Math.abs(prevVy) * 0.014));
          for (let dI = 0; dI < 2; dI++) {
            FX.spawn(S.x + (Math.random() - 0.5) * 0.6, groundY + 0.08, S.z + (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 2.2, 0.7, (Math.random() - 0.5) * 2.2, 'dust', 0.38, 0.85);
          }
          // Real fall damage from big drops (skipped with superJump cheat or acrobatic/phasing hero perks)
          const noFallHero = activeOutfit === 'webhero' || activeOutfit === 'vision' || activeOutfit === 'techfly';
          if (prevVy < -17.5 && !noFallHero && !(window.__DN_CHEATS && window.__DN_CHEATS.superJump)) {
            hurtPlayer(Math.min(45, Math.round((Math.abs(prevVy) - 16) * 3.0)));
          }
        }
        S.y = groundY; S.vy = 0;
      }
      S.landSquash = Math.max(0, S.landSquash - dt * 0.85);
      const onGround = S.y <= groundY + 0.08 && S.vy <= 0;

      hero.g.position.set(S.x, S.y - S.landSquash * 0.5, S.z);
      hero.g.rotation.y = S.face;
      swordSwingT = Math.max(0, swordSwingT - dt * 2.75);
      let animPhase = hero.phase;
      if (activeOutfit === 'cj') {
        Ent.animatePerson(hero, S.speed, dt, now, len > 0.06 && onGround, false, !onGround, false, S.turnLean);
        animPhase = hero.phase;
      } else if (activeOutfit === 'rigged' && outfits.rigged && window.GaonRigged) {
        window.GaonRigged.animateSkinnedChar(outfits.rigged, S.speed, dt, now, len > 0.06 && onGround, !onGround, swordSwingT);
        animPhase = outfits.rigged.phase || 0;
      } else if (HERO_PACK_KEYS.indexOf(activeOutfit) !== -1 && outfits[activeOutfit] && window.GaonHeroes) {
        const rig = outfits[activeOutfit];
        window.GaonHeroes.animateHeroPack(rig, S.speed, dt, now, len > 0.06 && onGround, !onGround, swordSwingT);
        animPhase = rig.phase || 0;
      } else if ((activeOutfit === 'warrior' || activeOutfit === 'cyborg' || activeOutfit === 'skeleton' || activeOutfit === 'claret' || activeOutfit === 'rider' || activeOutfit === 'sniper' || activeOutfit === 'ninja' || activeOutfit === 'police') && outfits[activeOutfit] && window.GaonEpic) {
        const rig = outfits[activeOutfit];
        window.GaonEpic.animateEpicRig(rig, S.speed, dt, now, len > 0.06 && onGround, !onGround, swordSwingT);
        animPhase = rig.phase || 0;
      } else if (outfits[activeOutfit]) {
        animateRiggedOutfit(outfits[activeOutfit], S.speed, dt, now, len > 0.06 && onGround, !onGround);
        animPhase = outfits[activeOutfit].phase || 0;
      }
      if (onGround && S.speed > 1.2) {
        const cs = Math.floor(animPhase / Math.PI);
        if (cs !== lastStepPhase) { lastStepPhase = cs; Aud.step(S.rainIntensity > 0.3 ? 'water' : 'pavement'); }
      }
    }

    // Also run Train update when on-foot so train ALWAYS runs & collides!
    if (!S.drivingCar && !S.drivingTrain) updateTrain(dt);

    // Toggle floating Garage Customize button when near any Pay & Spray garage
    const nearGarAny = !garageOpen && GARAGES.some((g) => Math.hypot(S.x - g.x, S.z - g.z) < 7.5);
    if ($('garageBtn')) $('garageBtn').style.display = nearGarAny ? 'block' : 'none';

    // --- AI VEHICLES (Smooth turns + red-light stops + solid train collision!) ---
    let policeNear = false;
    for (const car of vehicles) {
      if (car === S.drivingCar) continue;
      if (car.destroyed) {
        car.respawnT -= dt;
        if (car.respawnT <= 0) {
          car.destroyed = false; car.hp = car.maxHp;
          car.x = car.homeX; car.z = car.homeZ; car.a = car.targetA = car.homeA;
          car.ai = car.hasDriver = !car.isParked;
          if (car.mesh.paint) car.mesh.paint.color.copy(car.mesh.baseHexColor);
          if (car.mesh.driverHead) car.mesh.driverHead.visible = car.hasDriver;
        }
      } else {
        if (car.hp < car.maxHp * 0.45) {
          car.smokeT -= dt;
          if (car.smokeT <= 0) { car.smokeT = 0.14; FX.spawn(car.x, car.y + 1.1, car.z, 0, 1.8, 0, 'smoke', 0.65, 1.1); }
        }
        const prevX = car.x, prevZ = car.z;
        if (car.isPolice && S.wanted > 0 && car.ai) {
          policeNear = true;
          const dx = S.x - car.x, dz = S.z - car.z, dist = Math.hypot(dx, dz);
          const diff = CamMod.wrapAngle(Math.atan2(dx, dz) - car.a);
          car.a = CamMod.wrapAngle(car.a + Math.max(-2.2 * dt, Math.min(2.2 * dt, diff * 3.0 * dt)));
          car.v = dist > 9 ? Math.min(car.spec.maxSpeed * 0.78, 18) : 6;
          car.x += Math.sin(car.a) * car.v * dt; car.z += Math.cos(car.a) * car.v * dt;
          resolveCarVsWorld(car);
        } else if (car.ai) {
          const fx = Math.sin(car.a), fz = Math.cos(car.a);
          // Stop smoothly for player or another car straight ahead
          let blocked = Math.hypot(S.x - (car.x + fx * 5.0), S.z - (car.z + fz * 5.0)) < 3.0;
          if (!blocked) {
            for (const other of vehicles) {
              if (other === car || other.destroyed) continue;
              if (Math.hypot(other.x - (car.x + fx * 5.6), other.z - (car.z + fz * 5.6)) < 3.2) { blocked = true; break; }
            }
          }
          // Obey central Chowk red lights smoothly
          if (!blocked && Math.abs(car.x) < 24 && Math.abs(car.z) < 24) {
            const nsBound = Math.abs(fz) > Math.abs(fx);
            const distCenter = Math.hypot(car.x, car.z);
            if (nsBound && tState.ns === 'red' && distCenter > 15 && distCenter < 22) blocked = true;
            if (!nsBound && tState.ew === 'red' && distCenter > 15 && distCenter < 22) blocked = true;
          }

          car.v = blocked ? Math.max(0, car.v - 16 * dt) : Math.min(car.isPolice ? 10.5 : 9.0, car.v + 9 * dt);
          // Smooth steering toward intersection target heading
          const aDiff = CamMod.wrapAngle(car.targetA - car.a);
          if (Math.abs(aDiff) > 0.02) {
            const turnStep = Math.min(Math.abs(aDiff), 2.4 * dt) * Math.sign(aDiff);
            car.a = CamMod.wrapAngle(car.a + turnStep);
            car.steerAngle = Math.max(-0.35, Math.min(0.35, aDiff * 0.5));
          } else {
            car.steerAngle *= Math.pow(0.05, dt);
          }
          car.x += Math.sin(car.a) * car.v * dt;
          car.z += Math.cos(car.a) * car.v * dt;
          resolveCarVsWorld(car);
          resolveAgainstTrain(car, car.spec.halfW + 0.2, true, car);

          if (Math.abs(car.x) > 720 || Math.abs(car.z) > 660) {
            car.targetA = CamMod.wrapAngle(car.a + Math.PI);
            car.x = Math.max(-715, Math.min(715, car.x));
            car.z = Math.max(-655, Math.min(230, car.z));
          }
          // Pick smooth 90-degree turns once per intersection
          for (const rx of ROAD_LINES) for (const rz of ROAD_LINES) {
            if (Math.hypot(car.x - rx, car.z - rz) < 1.6 && Math.hypot(rx - car.lastTurnX, rz - car.lastTurnZ) > 10) {
              car.lastTurnX = rx; car.lastTurnZ = rz;
              if (Math.random() < 0.35) {
                car.targetA = CamMod.wrapAngle(car.targetA + (Math.random() < 0.5 ? 1 : -1) * (Math.PI / 2));
              }
            }
          }
        } else {
          car.v *= Math.pow(0.08, dt);
          car.x += Math.sin(car.a) * car.v * dt; car.z += Math.cos(car.a) * car.v * dt;
          resolveCarVsWorld(car);
        }
        car.dx = car.x - prevX; car.dz = car.z - prevZ;
        car.y = surfaceInfo(car.x, car.z, W.ramps).y;
      }
    }

    // Resolve car-to-car collisions BEFORE syncing root transforms & camera!
    resolveCarsVsCars();

    // Sync ONLY visible nearby vehicle transforms, wheels & lights (big CPU win!)
    for (const car of vehicles) {
      if (!car.mesh.root.visible && car !== S.drivingCar) continue;
      car.mesh.root.position.set(car.x, car.y, car.z);
      car.mesh.root.rotation.y = car.a;
      for (const sp of car.mesh.steerPivots) sp.rotation.y = car.steerAngle;
      const wheelStep = (car.v * dt) / (car.spec.wheelR || 0.38);
      for (const ws of car.mesh.wheelSpinners) ws.rotation.x += wheelStep;

      const headOn = ((isNight || S.rainIntensity > 0.3) && S.lightsOn) || car === S.drivingCar;
      const isBraking = car === S.drivingCar && (touchBtns.brake || keys.Space);
      const isReversing = car === S.drivingCar && car.v < -0.4;
      const headI = headOn ? 1.85 : 0.35;
      const beamOp = headOn && isNight ? 0.65 : headOn && (dusk > 0.22 || S.rainIntensity > 0.25) ? 0.36 : 0;
      const tailI = isBraking ? 2.4 : headOn ? 0.85 : 0.45;
      const revI = isReversing ? 1.8 : 0.0;
      if (car.mesh.headMat.emissiveIntensity !== headI) car.mesh.headMat.emissiveIntensity = headI;
      if (car.mesh.beamMat.opacity !== beamOp) car.mesh.beamMat.opacity = beamOp;
      if (car.mesh.tailMat.emissiveIntensity !== tailI) car.mesh.tailMat.emissiveIntensity = tailI;
      if (car.mesh.revMat && car.mesh.revMat.emissiveIntensity !== revI) car.mesh.revMat.emissiveIntensity = revI;
      if (car.isPolice && car.mesh.sirenRed) {
        const active = S.wanted > 0 || car.ai, blink = Math.floor(now * 9) % 2 === 0;
        car.mesh.sirenRed.emissiveIntensity = active && blink ? 2.8 : 0.2;
        car.mesh.sirenBlue.emissiveIntensity = active && !blink ? 2.8 : 0.2;
      }
    }

    // Keep player coords synced to finalized vehicle position after car-to-car pushback
    if (S.drivingCar) {
      S.x = S.drivingCar.x; S.z = S.drivingCar.z; S.y = S.drivingCar.y;
    }

    Aud.updateSiren(S.wanted > 0 && policeNear, now, 0.8);

    // --- NPCs ---
    let anyCopClose = false;
    for (const npc of npcs) {
      if (npc.dead) {
        if (npc.role !== 'gunda') {
          npc.respawnT -= dt;
          if (npc.respawnT <= 0) {
            npc.dead = false; npc.hp = npc.maxHp; npc.x = npc.homeX; npc.z = npc.homeZ;
            npc.mesh.g.rotation.set(0, 0, 0);
          }
        }
        continue;
      }
      const dToP = Math.hypot(S.x - npc.x, S.z - npc.z);
      let spd = 0;
      if (npc.role === 'cop' && S.wanted > 0) {
        if (dToP < 40) anyCopClose = true;
        npc.a = Math.atan2(S.x - npc.x, S.z - npc.z);
        if (dToP > 11 && dToP < 55) spd = npc.speed + S.wanted * 0.35;
        npc.fireCd -= dt;
        if (dToP < 26 && npc.fireCd <= 0) {
          npc.fireCd = Math.max(0.45, 1.3 - S.wanted * 0.14);
          Aud.gun('pistol'); FX.spawnTracer(npc.x, npc.y + 1.4, npc.z, S.x, S.y + 1.2, S.z);
          if (Math.random() < 0.45) hurtPlayer(6 + S.wanted * 2);
          npc.mesh.aimTimer = 0.25;
        }
      } else if (npc.role === 'skeleton' && dToP < 24) {
        npc.a = Math.atan2(S.x - npc.x, S.z - npc.z);
        if (dToP > 2.2) spd = 3.8;
        npc.fireCd -= dt;
        if (dToP <= 2.9 && npc.fireCd <= 0) {
          npc.fireCd = 1.05; npc.swingT = 1.0; Aud.punch();
          hurtPlayer(9);
        }
      } else if (npc.role === 'cyborg') {
        // Heroic showcase ally — faces toward player smoothly
        npc.a = Math.atan2(S.x - npc.x, S.z - npc.z);
        spd = 0;
      } else if (npc.role === 'gunda' && dToP < 25) {
        npc.a = Math.atan2(S.x - npc.x, S.z - npc.z);
        if (dToP > 8) spd = 3.3;
        npc.fireCd -= dt;
        if (npc.fireCd <= 0) {
          npc.fireCd = 0.95; Aud.gun('rifle'); FX.spawnTracer(npc.x, npc.y + 1.4, npc.z, S.x, S.y + 1.2, S.z);
          if (Math.random() < 0.4) hurtPlayer(7); npc.mesh.aimTimer = 0.25;
        }
      } else if (npc.fleeT > 0) {
        npc.fleeT -= dt; npc.a = Math.atan2(npc.x - S.x, npc.z - S.z); spd = 4.6;
      } else {
        npc.wanderT -= dt;
        if (npc.wanderT <= 0) { npc.wanderT = 2.5 + Math.random() * 4; npc.a += (Math.random() - 0.5) * 1.8; }
        spd = 1.8;
      }
      if (spd > 0) {
        npc.x += Math.sin(npc.a) * spd * dt; npc.z += Math.cos(npc.a) * spd * dt;
        resolveCircleVsWorld(npc, 0.38);
        resolveAgainstTrain(npc, 0.42, false, null);
      }
      for (const car of vehicles) {
        if (car.destroyed) continue;
        const cos = Math.cos(car.a), sin = Math.sin(car.a);
        const dx = npc.x - car.x, dz = npc.z - car.z;
        let lx = dx * cos - dz * sin, lz = dx * sin + dz * cos;
        const limW = car.spec.halfW + 0.38, limL = car.spec.halfL + 0.38;
        if (Math.abs(lx) < limW && Math.abs(lz) < limL) {
          if (Math.abs(car.v) > 5.5) damageNPC(npc, 80, car === S.drivingCar);
          else {
            if (limW - Math.abs(lx) < limL - Math.abs(lz)) lx = (lx >= 0 ? 1 : -1) * limW;
            else lz = (lz >= 0 ? 1 : -1) * limL;
            npc.x = car.x + lx * cos + lz * sin; npc.z = car.z - lx * sin + lz * cos;
          }
        }
      }
      npc.y = surfaceInfo(npc.x, npc.z, W.ramps).y;
      npc.mesh.g.position.set(npc.x, npc.y, npc.z);
      npc.mesh.g.rotation.y = npc.a;
      if (npc.isEpic && window.GaonEpic) {
        npc.swingT = Math.max(0, (npc.swingT || 0) - dt * 2.5);
        if (dToP < 52 && npc.mesh.g.visible) window.GaonEpic.animateEpicRig(npc.mesh, spd, dt, now, spd > 0.2, false, npc.swingT);
      } else if (dToP < 48 && npc.mesh.g.visible) {
        Ent.animatePerson(npc.mesh, spd, dt, now, spd > 0.2, false, false);
      }
    }

    // Pulse Winged Demon Gargoyle Shrines & Sway ONLY nearby Fantasy Crystal Tree Prisms!
    for (let fi = 0; fi < fantasyTrees.length; fi++) {
      const ft = fantasyTrees[fi];
      if (!ft.root.visible || !ft.crystals) continue;
      const cr = ft.crystals;
      for (let ci = 0; ci < cr.length; ci++) {
        cr[ci].pivot.rotation.z = Math.sin(now * 1.45 + cr[ci].phase) * 0.09;
      }
    }
    if (gargoyleShrines.length) {
      const bp = 1.15 + Math.sin(now * 2.6) * 0.45;
      const rp = 1.0 + Math.sin(now * 1.9 + 1.2) * 0.35;
      const g0 = gargoyleShrines[0];
      if (g0.blueGlow) g0.blueGlow.emissiveIntensity = bp;
      if (g0.pedCrack) g0.pedCrack.emissiveIntensity = rp;
      for (const sh of gargoyleShrines) {
        const w = Math.sin(now * 1.6) * 0.04;
        if (sh.wings && sh.wings.length === 2) {
          sh.wings[0].rotation.z = w;
          sh.wings[1].rotation.z = -w;
        }
      }
    }

    // Animate Hovering Interstellar Battleship (turret scan + hangar/beacon glow + gentle hover!)
    for (const sh of skyShips) {
      sh.root.position.y = sh.baseY + Math.sin(now * 0.45) * 3.2;
      sh.root.position.x = Math.sin(now * 0.045) * 95;
      sh.root.rotation.y = Math.cos(now * 0.045) * 0.14 + Math.PI * 0.35;
      if (sh.turrets) {
        sh.turrets.forEach((tp, i) => { tp.rotation.y = Math.sin(now * 0.65 + i * 1.1) * 0.7; });
      }
      if (sh.hangGlow) sh.hangGlow.emissiveIntensity = 1.45 + Math.sin(now * 3.2) * 0.4;
      if (sh.beacons) {
        const blink = Math.floor(now * 2.2) % 2 === 0;
        sh.beacons.forEach((b) => { b.visible = blink; });
      }
    }

    // Animate Crimson Dragons (soaring banking orbit + perched breathing flap!)
    for (const dr of dragons) {
      if (dr.flying) {
        const ang = now * 0.24;
        const nx = Math.cos(ang) * 92;
        const nz = -35 + Math.sin(ang * 2) * 44;
        dr.root.position.set(nx, dr.baseY + Math.sin(now * 1.1) * 4.5, nz);
        const tx = -Math.sin(ang) * 92;
        const tz = Math.cos(ang * 2) * 88;
        dr.root.rotation.y = Math.atan2(tx, tz);
        dr.root.rotation.z = Math.sin(ang * 2) * 0.22;
        const flap = Math.sin(now * 4.8) * 0.56;
        dr.wings[0].rotation.z = flap;
        dr.wings[1].rotation.z = -flap;
        dr.tail.rotation.y = Math.sin(now * 3.6) * 0.28;
      } else {
        const br = Math.sin(now * 2.1) * 0.16;
        dr.wings[0].rotation.z = br + 0.18;
        dr.wings[1].rotation.z = -br - 0.18;
        dr.head.rotation.y = Math.sin(now * 0.9) * 0.24;
        dr.tail.rotation.y = Math.sin(now * 1.8) * 0.18;
      }
    }

    if (S.wanted > 0 && !anyCopClose && !policeNear) {
      S.wantedTimer -= dt;
      if (S.wantedTimer <= 0) { S.wanted = Math.max(0, S.wanted - 1); S.wantedTimer = 14; }
    }

    // Pickups & Missions
    for (const p of W.pickups) {
      if (p.cooldown > 0) { p.cooldown -= dt; p.g.visible = p.cooldown <= 0; continue; }
      p.mesh.rotation.y += dt * 2.2;
      p.mesh.position.y = Math.sin(now * 3 + p.x) * 0.16;
      if (Math.hypot(S.x - p.x, S.z - p.z) < 2.2) {
        p.cooldown = 25; p.g.visible = false; Aud.pickup();
        if (p.kind === 'cash') { S.money += 150; showMsg('+₹150 Cash', 1.4); }
        else if (p.kind === 'hp') { S.hp = S.maxHp; S.armor = Math.min(S.maxArmor, S.armor + 30); showMsg('+Health & Armor!', 1.4); }
        else if (p.kind === 'ammo') { S.ammo[1] += 18; S.ammo[2] += 6; S.ammo[3] += 30; if (S.ammo.length > 6) S.ammo[6] += 8; updateWeaponHUD(); showMsg('+Ammo!', 1.4); }
        else { S.wanted = Math.max(0, S.wanted - 1); showMsg('Bribe Star: -1 ★', 1.5); }
        saveGame();
      }
    }
    const cm = MISSIONS[S.missionIdx];
    // Timed Race / Checkpoint Timer
    if (cm.timeLimit && mTimerLeft > 0) {
      mTimerLeft -= dt;
      if ($('missionTimer')) {
        $('missionTimer').style.display = 'block';
        $('missionTimer').textContent = `⏱ ${Math.max(0, Math.ceil(mTimerLeft))}s`;
      }
      if (mTimerLeft <= 0) { failMission('Time Up!'); }
    } else if ($('missionTimer')) {
      $('missionTimer').style.display = 'none';
    }
    if (cm.type === 'reach' && Math.hypot(S.x - cm.x, S.z - cm.z) < 5.0) completeMission();
    else if (cm.type === 'reach_car' && S.drivingCar && Math.hypot(S.x - cm.x, S.z - cm.z) < 6.0) completeMission();
    else if (cm.type === 'fly_alt' && S.drivingCar && S.drivingCar.spec.isPlane && S.y >= (cm.minAlt || 14)) completeMission();
    else if (cm.type === 'fly_reach' && S.drivingCar && S.drivingCar.spec.isPlane && Math.hypot(S.x - cm.x, S.z - cm.z) < 55) completeMission();
    else if (cm.type === 'train' && Math.hypot(S.x - cm.x, S.z - cm.z) < 8.5 && W.trainState && W.trainState.state === 'STOPPED') completeMission();
    else if (cm.type === 'race' && cm.points && cm.points[mPointIdx]) {
      const [px, pz] = cm.points[mPointIdx];
      if (Math.hypot(S.x - px, S.z - pz) < 7.5) {
        mPointIdx++;
        if (mPointIdx >= cm.points.length) {
          completeMission();
        } else {
          Aud.checkpoint();
          W.missionGrp.position.set(cm.points[mPointIdx][0], 0.12, cm.points[mPointIdx][1]);
          updateMissionHUD();
          showMsg(`CHECKPOINT ${mPointIdx}/${cm.points.length}!`, 1.4);
        }
      }
    }

    for (const k in pressed) pressed[k] = false;
  }

  // --- Main Render Loop ---
  let lastT = performance.now(), now = 0;
  const mapCtx = $('map').getContext('2d');
  // Authentic muted photoreal GTA San Andreas golden-hour & coastal haze palettes (zero cartoon saturation!)
  const SKY_TOP_DAY = new T.Color(0x3a6a98), SKY_HOR_DAY = new T.Color(0xd8cbb6);
  const SKY_TOP_DUSK = new T.Color(0x343a54), SKY_HOR_DUSK = new T.Color(0xe69f5c);
  const SKY_TOP_NIGHT = new T.Color(0x091122), SKY_HOR_NIGHT = new T.Color(0x1c273b);
  const FOG_RAIN = new T.Color(0x525c66);
  const tmpTop = new T.Color(), tmpHor = new T.Color();
  let _lastRoadRain = -1, _lastLampOp = -1, _lastWinEmi = -1;
  let _lastTimeStr = '', _lastHpW = '', _lastArmW = '', _lastStamW = '', _lastMoneyStr = '', _lastStarsStr = '';
  let _lastTrafficKey = '', _lastRadarBorder = '';

  function tick(ts) {
    requestAnimationFrame(tick);
    const rawDt = Math.min(0.05, Math.max(0.001, (ts - lastT) / 1000));
    const slowCheat = (window.__DN_CHEATS && window.__DN_CHEATS.slowMo) ? 0.42 : 1.0;
    const gtavScale = (window.__DN_GTAV && window.__DN_GTAV.timeScale) ? window.__DN_GTAV.timeScale : 1.0;
    const dt = rawDt * Math.min(slowCheat, gtavScale);
    lastT = ts;
    now += dt;
    frameCount++;

    // Time of Day
    if (started) {
      if (S.timeMode === 'auto') S.time = (S.time + dt * 0.045) % 24;
      else if (S.timeMode === 'dawn') S.time = 6.25;
      else if (S.timeMode === 'day') S.time = 12.5;
      else if (S.timeMode === 'sunset') S.time = 17.3;
      else if (S.timeMode === 'night') S.time = 22.5;
    } else {
      S.time = 16.4;
    }
    const hr = Math.floor(S.time), mn = Math.floor((S.time - hr) * 60);
    const timeStr = `${String(hr).padStart(2, '0')}:${String(mn).padStart(2, '0')}`;
    if (timeStr !== _lastTimeStr) { _lastTimeStr = timeStr; $('time').textContent = timeStr; }

    // Dynamic Weather Transitions (auto cycles clear -> fog -> rain)
    let targetRain = 0, targetFog = 0;
    if (S.weatherMode === 'rain') { targetRain = 1.0; targetFog = 0.65; }
    else if (S.weatherMode === 'fog') { targetRain = 0.0; targetFog = 1.0; }
    else if (S.weatherMode === 'clear') { targetRain = 0.0; targetFog = 0.0; }
    else if (started) {
      S.weatherTimer -= dt;
      const cycle = Math.floor(now / 75) % 3;
      if (cycle === 1) { targetFog = 0.72; }
      else if (cycle === 2) { targetRain = 0.88; targetFog = 0.52; }
    }
    S.rainIntensity += (targetRain - S.rainIntensity) * Math.min(1, dt * 0.6);
    S.fogIntensity += (targetFog - S.fogIntensity) * Math.min(1, dt * 0.6);
    const overcast = Math.max(S.rainIntensity * 0.92, S.fogIntensity * 0.65);

    // Rare subtle storm lightning during heavy rain
    if (started && S.rainIntensity > 0.65) {
      S.thunderTimer -= dt;
      if (S.thunderTimer <= 0) {
        S.thunderTimer = 14 + Math.random() * 18;
        S.lightningFlash = 1.0;
        Aud.thunder();
      }
    }
    S.lightningFlash = Math.max(0, S.lightningFlash - dt * 3.8);

    // Sky, Fog & Dynamic Lighting
    const sunAngle = ((S.time - 6) / 24) * Math.PI * 2;
    const sunElev = Math.sin(sunAngle);
    const isNight = S.time >= 19.0 || S.time < 5.6;
    const nightFac = isNight ? Math.min(1, S.time >= 19 ? (S.time - 19) / 1.5 : (5.6 - S.time) / 1.4) : 0;
    const dusk = Math.max(0, 1 - Math.abs(sunElev) * 3.2);

    if (sunElev > 0) {
      tmpTop.copy(SKY_TOP_DAY).lerp(SKY_TOP_DUSK, dusk * 0.72);
      tmpHor.copy(SKY_HOR_DAY).lerp(SKY_HOR_DUSK, dusk * 0.85);
    } else {
      tmpTop.copy(SKY_TOP_NIGHT).lerp(SKY_TOP_DUSK, dusk * 0.5);
      tmpHor.copy(SKY_HOR_NIGHT).lerp(SKY_HOR_DUSK, dusk * 0.65);
    }
    if (S.rainIntensity > 0.05) {
      tmpHor.lerp(FOG_RAIN, S.rainIntensity * (isNight ? 0.25 : 0.65));
    }

    W.sky.uniforms.uTopColor.value.copy(tmpTop);
    W.sky.uniforms.uHorizonColor.value.copy(tmpHor);
    W.sky.uniforms.uSunDir.value.set(Math.cos(sunAngle) * 0.85, Math.max(0.06, sunElev), -0.45).normalize();
    W.sky.uniforms.uTime.value = now;
    W.sky.uniforms.uOvercast.value = overcast;
    W.sky.uniforms.uNight.value = nightFac;

    const pGfx = GFX_PRESETS[S.graphics] || GFX_PRESETS.medium;
    scene.background.copy(tmpHor);
    scene.fog.color.copy(tmpHor);
    scene.fog.density = pGfx.fogBase + S.fogIntensity * 0.0085;

    const stormDim = 1 - overcast * 0.45;
    sun.intensity = Math.max(0.20, (sunElev * 2.38 + dusk * 0.72) * stormDim) + S.lightningFlash * 2.2;
    sun.color.setHex(S.lightningFlash > 0.2 ? 0xddeeff : dusk > 0.22 ? 0xffb368 : 0xffdfb0);
    hemi.intensity = (isNight ? 0.20 : 0.28) * (1 - overcast * 0.14) + S.lightningFlash * 0.45;
    hemi.color.setHex(isNight ? 0x354768 : dusk > 0.22 ? 0xf2bf8c : 0xa4bed6);
    hemi.groundColor.setHex(isNight ? 0x12141c : dusk > 0.22 ? 0x4b3624 : 0x3b3128);
    renderer.toneMappingExposure = isNight ? 0.96 : dusk > 0.22 ? 1.05 : S.rainIntensity > 0.3 ? 0.96 : 1.02;
    // Texel-snapped tight 60m shadow frustum + throttled shadow update (67% faster Android GPU!)
    const snapStep = 60 / (pGfx.shadowSize || 512);
    const sxSnap = Math.round(S.x / snapStep) * snapStep;
    const szSnap = Math.round(S.z / snapStep) * snapStep;
    sun.position.set(sxSnap + Math.cos(sunAngle) * 66, Math.max(18, sunElev * 76), szSnap - 30);
    sun.target.position.set(sxSnap, 0, szSnap);
    if (pGfx.shadows && (frameCount % (pGfx.shadowEvery || 3) === 0)) {
      renderer.shadowMap.needsUpdate = true;
    }

    // Dirty-checked wet road sheen & streetlamps (zero redundant WebGL uniform churn!)
    if (Math.abs(S.rainIntensity - _lastRoadRain) > 0.015) {
      _lastRoadRain = S.rainIntensity;
      const roadRough = 0.92 - S.rainIntensity * 0.56;
      const roadMetal = 0.03 + S.rainIntensity * 0.30;
      for (let i = 0; i < W.roadMaterials.length; i++) {
        W.roadMaterials[i].roughness = roadRough;
        W.roadMaterials[i].metalness = roadMetal;
      }
    }

    // Streetlamps volumetric haze cones, ground light pools, shop signs & emissive night windows (0 PointLights!)
    const lampOn = isNight || S.rainIntensity > 0.55;
    const lampKey = lampOn ? (isNight ? 2 : 1) : 0;
    if (lampKey !== _lastLampOp) {
      _lastLampOp = lampKey;
      for (let i = 0; i < W.lampBulbs.length; i++) W.lampBulbs[i].emissiveIntensity = lampOn ? 1.8 : 0.18;
      for (let i = 0; i < W.lampPools.length; i++) W.lampPools[i].opacity = lampOn ? (isNight ? 0.44 : 0.20) : 0;
      if (W.lampCones) {
        const fogConeBoost = 1 + S.fogIntensity * 1.15;
        const coneOp = lampOn ? Math.min(0.42, (isNight ? 0.24 : 0.14) * fogConeBoost) : (S.fogIntensity > 0.35 ? 0.08 * S.fogIntensity : 0);
        for (let i = 0; i < W.lampCones.length; i++) W.lampCones[i].opacity = coneOp;
      }
      for (let i = 0; i < W.nightSigns.length; i++) W.nightSigns[i].emissiveIntensity = lampOn ? 1.18 : 0.24;
      // Dynamic Emissive Neon strips & soft additive fake-bloom halo cards (ZERO PointLights!)
      if (W.neonAccentMats) {
        const nScale = isNight ? 1.18 : (lampOn ? 0.96 : 0.62);
        for (let i = 0; i < W.neonAccentMats.length; i++) {
          const nm = W.neonAccentMats[i];
          const bc = nm.userData && nm.userData.baseColor;
          if (bc) nm.color.copy(bc).multiplyScalar(nScale);
        }
      }
      if (W.neonHaloMats) {
        const hScale = isNight ? 1.0 : (lampOn ? 0.55 : 0.0);
        for (let i = 0; i < W.neonHaloMats.length; i++) {
          const hm = W.neonHaloMats[i];
          const baseOp = (hm.userData && hm.userData.baseOp) || 0.34;
          hm.opacity = baseOp * hScale;
        }
      }
    }
    // Dusk transition gently fades in neon halos even before full night lamp switch!
    if (!lampOn && W.neonHaloMats) {
      const duskHalo = dusk > 0.25 ? (dusk - 0.25) * 0.62 : 0.0;
      if (Math.abs(duskHalo - (window._lastDuskHalo || 0)) > 0.04) {
        window._lastDuskHalo = duskHalo;
        for (let i = 0; i < W.neonHaloMats.length; i++) {
          const hm = W.neonHaloMats[i];
          hm.opacity = ((hm.userData && hm.userData.baseOp) || 0.34) * duskHalo;
        }
      }
    }
    const winEmi = isNight ? 1.15 : dusk > 0.25 ? dusk * 0.56 : 0.05;
    if (Math.abs(winEmi - _lastWinEmi) > 0.02) {
      _lastWinEmi = winEmi;
      for (let i = 0; i < W.buildingEmissiveMats.length; i++) W.buildingEmissiveMats[i].emissiveIntensity = winEmi;
    }

    // Traffic lights update (dirty-checked!)
    const tState = getTrafficState(now);
    const tKey = tState.ns + '|' + tState.ew;
    if (tKey !== _lastTrafficKey) {
      _lastTrafficKey = tKey;
      for (const tsObj of W.trafficSignals) {
        const st = tsObj.axis === 'ns' ? tState.ns : tState.ew;
        tsObj.rM.color.setHex(st === 'red' ? 0xff3b30 : 0x331111);
        tsObj.aM.color.setHex(st === 'amber' ? 0xffcc00 : 0x332200);
        tsObj.gM.color.setHex(st === 'green' ? 0x34c759 : 0x11331a);
      }
    }

    // Project sun direction into screen coordinates for Volumetric God-Rays!
    cam.getWorldDirection(_camDir);
    _sunWorld.copy(cam.position).addScaledVector(W.sky.uniforms.uSunDir.value, 500);
    _sunWorld.project(cam);
    const sunInFront = _sunWorld.z >= -1 && _sunWorld.z <= 1;
    _sunScreen.set(_sunWorld.x * 0.5 + 0.5, _sunWorld.y * 0.5 + 0.5);
    const sunLookDot = Math.max(0, _camDir.dot(W.sky.uniforms.uSunDir.value));
    const godRayStr = sunInFront
      ? Math.pow(sunLookDot, 2.0) * (isNight ? 0.07 : dusk > 0.14 ? 0.42 : S.fogIntensity > 0.12 ? 0.36 : 0.20) * (1 - S.rainIntensity * 0.48)
      : 0.0;
    const volFogAmt = (isNight ? 0.06 : 0.04) + dusk * 0.06 + S.fogIntensity * 0.19 + S.rainIntensity * 0.09;
    _fogTintTmp.copy(scene.fog.color);

    const gradeParams = {
      warmth: dusk > 0.2 ? 0.09 : 0.038,
      rainTint: S.rainIntensity,
      bloomStrength: isNight ? 0.56 : dusk > 0.25 ? 0.42 : S.fogIntensity > 0.25 ? 0.34 : 0.26,
      bloomThresh: isNight ? 0.46 : dusk > 0.25 ? 0.58 : 0.68,
      saturation: S.rainIntensity > 0.2 ? 0.90 : 1.06,
      contrast: isNight ? 1.12 : 1.09,
      volFog: Math.min(0.32, volFogAmt),
      fogTint: _fogTintTmp,
      sunScreenPos: _sunScreen,
      sunColor: sun.color,
      godRayStrength: godRayStr,
      time: now
    };

    if (!started) {
      // Heroic live 3D showcase orbiting the ACTIVE hero outfit beside the Red Bullet!
      hero.g.visible = true;
      syncActiveOutfitVisibility();
      hero.g.position.set(S.x, S.y, S.z);
      hero.g.rotation.y = 0; // faces +Z toward camera front arc!
      if (activeOutfit === 'cj') Ent.animatePerson(hero, 0, dt, now, false, false, false);
      else if (activeOutfit === 'rigged' && outfits.rigged && window.GaonRigged) window.GaonRigged.animateSkinnedChar(outfits.rigged, 0, dt, now, false, false, 0);
      else if (HERO_PACK_KEYS.includes(activeOutfit) && outfits[activeOutfit] && window.GaonHeroes) window.GaonHeroes.animateHeroPack(outfits[activeOutfit], 0, dt, now, false, false, 0);
      else if (outfits[activeOutfit] && window.GaonEpic) window.GaonEpic.animateEpicRig(outfits[activeOutfit], 0, dt, now, false, false, 0);
      const ang = Math.sin(now * 0.38) * 0.65;
      cam.position.set(S.x + Math.sin(ang) * 3.8, S.y + 1.48, S.z + Math.cos(ang) * 3.8);
      cam.lookAt(S.x + 0.35, S.y + 1.24, S.z + 0.15);
      if (procWorld) procWorld.update(cam.position.x, cam.position.z, now);
      if (gfx139) gfx139.update(dt, now, S.x, S.y, S.z, cam.position.x, cam.position.z, isNight, S.rainIntensity, 0, renderer.getPixelRatio());
      if (riggedSquad.length && window.GaonRigged) window.GaonRigged.updateRiggedSquad(riggedSquad, cam.position.x, cam.position.z, dt, now, (x, z) => surfaceInfo(x, z, W.ramps).y);
      if (S.planarMode === 'on' || (S.planarMode !== 'off' && pGfx.planar)) updatePlanarReflection(pGfx, frameCount);
      Post.render(gradeParams);
      return;
    }

    // Fixed-timestep physics update loop (guarded against silent freeze exceptions!)
    try {
      if (window.__DN_V9_TICK && started) window.__DN_V9_TICK(dt, now);
      if (window.__DN_GTAV_TICK && started) window.__DN_GTAV_TICK(rawDt, now);
      if (window.__DN_HERO_SKILLS_TICK && started) window.__DN_HERO_SKILLS_TICK(dt, now);
      physicsAcc = Math.min(0.08, physicsAcc + dt);
      while (physicsAcc >= FIXED_DT) {
        physicsStep(FIXED_DT, isNight, dusk, tState);
        physicsAcc -= FIXED_DT;
      }
      // Post-physics dedicated camera tracking (cinematic wide side-chase while driving the Express Train!)
      if (S.drivingTrain && W.trainState) {
        const ts = W.trainState;
        const tx = ts.x - 16, ty = 9.5, tz = ts.z + 24;
        cam.position.lerp(new T.Vector3(tx, ty, tz), Math.min(1, dt * 4.5));
        cam.lookAt(ts.x + 8, 2.2, ts.z);
        if (Math.abs(cam.fov - 58) > 0.1) { cam.fov += (58 - cam.fov) * dt * 4; cam.updateProjectionMatrix(); }
      } else {
        CamCtrl.update(dt, S, S.drivingCar, W, vehicles, surfaceInfo, now);
      }
    } catch (loopErr) {
      console.error('Loop error recovered:', loopErr);
      showMsg('ERR: ' + (loopErr && loopErr.message ? loopErr.message.slice(0, 48) : 'frame recovered'), 2.2);
      physicsAcc = 0;
    }

    // Rain particles & audio
    W.rain.update(dt, S.x, S.y, S.z, S.rainIntensity, pGfx.rainCount);
    Aud.updateRain(S.rainIntensity);

    // Animated water, planar reflections, volumetric fog ribbons, Ferris wheel, ATC radar beacon & mission beacon
    for (const pw of [W.fountainWater, W.pondWater]) {
      if (pw && pw.userData && pw.userData.planarUniforms) {
        const pu = pw.userData.planarUniforms;
        pu.uTime.value = now;
        pu.uSunDir.value.copy(W.sky.uniforms.uSunDir.value);
        pu.uSunColor.value.copy(sun.color);
        pu.uSkyColor.value.copy(tmpHor);
        pu.uFogColor.value.copy(scene.fog.color);
        pu.uFogDensity.value = scene.fog.density;
      } else if (pw && pw.material && pw.material.map) {
        pw.material.map.offset.x = (now * 0.08) % 1;
        pw.material.map.offset.y = (now * 0.06) % 1;
      }
    }
    if (W.volFogMeshes && pGfx.volFog) {
      const fogScale = 0.25 + dusk * 0.45 + S.fogIntensity * 1.45 + S.rainIntensity * 0.55;
      for (let i = 0; i < W.volFogMeshes.length; i++) {
        const fm = W.volFogMeshes[i];
        fm.userData.fogUniforms.uTime.value = now;
        fm.userData.fogUniforms.uColor.value.copy(scene.fog.color);
        fm.userData.fogUniforms.uOpacity.value = Math.min(0.46, fm.userData.baseOp * fogScale);
      }
    }
    if (W.oceanWater && W.oceanWater.userData && W.oceanWater.userData.gerstnerUniforms) {
      const ou = W.oceanWater.userData.gerstnerUniforms;
      ou.uTime.value = now;
      ou.uSunDir.value.copy(W.sky.uniforms.uSunDir.value);
      ou.uSunColor.value.copy(sun.color);
      ou.uSkyColor.value.copy(tmpHor);
      ou.uFogColor.value.copy(scene.fog.color);
      ou.uFogDensity.value = scene.fog.density;
      ou.uStorm.value = S.rainIntensity;
    } else if (W.oceanWater && W.oceanWater.material.map) {
      W.oceanWater.material.map.offset.x = (now * 0.032) % 1;
      W.oceanWater.material.map.offset.y = (now * 0.024) % 1;
    }
    // Animate Marina Luxury Yachts riding the Gerstner swells!
    if (W.yachts) {
      for (const y of W.yachts) {
        const px = y.mesh.position.x, pz = y.mesh.position.z;
        const wH = Math.sin(px * 0.11 + pz * 0.07 - now * 1.15) * 0.48 + Math.sin(-px * 0.08 + pz * 0.21 - now * 1.5) * 0.26;
        y.mesh.position.y = y.baseY + wH;
        y.mesh.rotation.z = Math.cos(px * 0.11 + pz * 0.07 - now * 1.15) * 0.055;
        y.mesh.rotation.x = Math.sin(-px * 0.08 + pz * 0.21 - now * 1.5) * 0.038;
      }
    }
    // Animated shoreline surf foam breathing onto Marine Beach!
    if (W.seaFoamMesh) {
      const tide = Math.sin(now * 1.15);
      W.seaFoamMesh.position.z = WATER_Z + 3.5 + tide * 3.2;
      W.seaFoamMesh.material.opacity = 0.56 + 0.22 * (tide * 0.5 + 0.5);
    }
    // Spinning Wind Turbines in Green Farms
    if (W.windmills) {
      for (let i = 0; i < W.windmills.length; i++) W.windmills[i].rotation.z -= dt * (0.95 + (i % 2) * 0.22);
    }
    // Lighthouses & aviation tower beacons
    if (W.beaconLights) {
      const blink = Math.floor(now * 2.2) % 2 === 0;
      for (const bl of W.beaconLights) bl.visible = blink;
    }
    // Gentle breeze sway on palm tree crowns
    if (W.swayCrowns) {
      for (let i = 0; i < W.swayCrowns.length; i++) {
        const sc = W.swayCrowns[i];
        sc.obj.rotation.z = Math.sin(now * 1.25 + sc.phase) * 0.045;
      }
    }
    // Sunlit atmospheric drifting dust motes following player
    if (W.dustMotes) {
      W.dustMotes.visible = S.rainIntensity < 0.35;
      W.dustMotes.position.set(S.x + Math.sin(now * 0.14) * 2.4, Math.sin(now * 0.3) * 0.4, S.z + Math.cos(now * 0.12) * 2.4);
      W.dustMotes.material.opacity = isNight ? 0.14 : 0.42;
    }
    // Animate Flying Airliners & Village Chimney Smoke Puffs!
    if (W.flyingPlanes) {
      for (const fp of W.flyingPlanes) {
        fp.mesh.position.x += fp.speed * dt;
        if (fp.mesh.position.x > 420) fp.mesh.position.x = -420;
      }
    }
    if (W.smokePuffs) {
      for (const sp of W.smokePuffs) {
        const cyc = (now * 0.25 + sp.phase) % 1;
        sp.mesh.position.set(sp.baseX + cyc * 3.5, sp.baseY + cyc * 7.5, sp.baseZ + Math.sin(now + sp.phase * 6) * 0.6);
        sp.mesh.scale.setScalar(0.7 + cyc * 1.6);
      }
    }
    if (W.ferrisWheel) W.ferrisWheel.rotation.z += dt * 0.22;
    if (W.radarBeacon) W.radarBeacon.visible = Math.floor(now * 2.5) % 2 === 0;
    W.fountainSpray.scale.y = 0.85 + Math.sin(now * 7) * 0.16;
    W.mRing.rotation.y += dt * 1.6;
    W.mBeam.rotation.y -= dt * 0.8;

    // Show 3-Part Map & District banner when entering a new GTA-style zone!
    if (frameCount % 20 === 0) {
      const curPart = getMapPart(S.x, S.z);
      if (curPart.id !== lastPartId) {
        if (lastPartId) showMsg(`${curPart.label}`, 2.6);
        lastPartId = curPart.id;
        if ($('partBadge')) $('partBadge').textContent = curPart.label;
      }
      const curDist = getDistrict(S.x, S.z);
      if (curDist !== lastDistrict) {
        if (lastDistrict && !msgTimer) showMsg(curDist, 2.0);
        lastDistrict = curDist;
      }
    }

    // Periodic 3-Tier Spatial LOD + Chunk Streaming + Squared-Distance Culling (Zero sqrt overhead!)
    if (frameCount % 12 === 0) {
      const sDist = pGfx.streamDist || 175;
      const cxCam = cam.position.x, czCam = cam.position.z;
      if (W.updateChunks) W.updateChunks(cxCam, czCam, sDist);
      // Tier 0 (Near): Fine micro-greebling (AC condensers, pipes, balconies, rooftop ducts, shop cameras)
      const nearD = pGfx.propDist || 42;
      const nearD2 = nearD * nearD;
      for (let i = 0; i < W.propDetails.length; i++) {
        const pd = W.propDetails[i];
        const dx = pd.x - cxCam, dz = pd.z - czCam;
        pd.obj.visible = (dx * dx + dz * dz) < nearD2;
      }
      // Tier 1 (Mid): Skyscraper vertical fins/louvers, emissive neon strips & soft additive glow halos
      if (W.lodMidDetails) {
        const midD = pGfx.lodMid || 135;
        const midD2 = midD * midD;
        for (let i = 0; i < W.lodMidDetails.length; i++) {
          const md = W.lodMidDetails[i];
          if (md.alwaysNearCheck) { md.obj.visible = true; continue; }
          const dx = md.x - cxCam, dz = md.z - czCam;
          md.obj.visible = (dx * dx + dz * dz) < midD2;
        }
      }
      if (W.gltfBuildings) {
        const sD2 = sDist * sDist;
        const shD2 = pGfx.shadows ? 85 * 85 : -1;
        for (let i = 0; i < W.gltfBuildings.length; i++) {
          const gb = W.gltfBuildings[i];
          const dx = gb.x - cxCam, dz = gb.z - czCam;
          const d2 = dx * dx + dz * dz;
          gb.obj.visible = d2 < sD2;
          const wantSh = d2 < shD2;
          if (gb.shadowOn !== wantSh) {
            gb.shadowOn = wantSh;
            for (const m of gb.meshes) m.castShadow = wantSh;
          }
        }
      }
      // Vehicle distance culling & shadow LOD (keeps 79+ vehicles zero-lag!)
      const vDist = pGfx.vehDist || 130;
      const vD2 = vDist * vDist;
      const vShD2 = pGfx.shadows ? (pGfx.vehShadowDist || 24) ** 2 : -1;
      for (let i = 0; i < vehicles.length; i++) {
        const car = vehicles[i];
        if (car === S.drivingCar || (car.spec && car.spec.isPlane)) {
          car.mesh.root.visible = true;
          continue;
        }
        const dx = car.x - cxCam, dz = car.z - czCam;
        const d2 = dx * dx + dz * dz;
        const vis = !car.destroyed && d2 < vD2;
        car.mesh.root.visible = vis;
        if (vis && car.mesh.shadowMeshes) {
          const wantSh = d2 < vShD2;
          if (car.mesh.shadowOn !== wantSh) {
            car.mesh.shadowOn = wantSh;
            for (let k = 0; k < car.mesh.shadowMeshes.length; k++) car.mesh.shadowMeshes[k].castShadow = wantSh;
          }
        }
      }
      // NPC & Tree distance culling (squared distance, zero Math.hypot!)
      const nDist = pGfx.npcDist || 65;
      const nD2 = nDist * nDist;
      for (let i = 0; i < npcs.length; i++) {
        const n = npcs[i];
        if (n.dead) continue;
        const dx = n.x - cxCam, dz = n.z - czCam;
        n.mesh.g.visible = (dx * dx + dz * dz) < nD2;
      }
      const treeD2 = sDist * sDist;
      for (let i = 0; i < fantasyTrees.length; i++) {
        const ft = fantasyTrees[i];
        const dx = ft.x - cxCam, dz = ft.z - czCam;
        ft.root.visible = (dx * dx + dz * dz) < treeD2;
      }
      for (let i = 0; i < lushTrees.length; i++) {
        const lt = lushTrees[i];
        const dx = lt.x - cxCam, dz = lt.z - czCam;
        lt.root.visible = (dx * dx + dz * dz) < treeD2;
      }
      for (const lod of W.lodObjects) lod.update(cam);
    }

    // Responsive Adaptive Resolution Governor: keeps gameplay silky smooth even on budget phones!
    adaptFrames++; adaptTimer += rawDt;
    if (adaptTimer >= 2.2) {
      const avgFps = adaptFrames / adaptTimer;
      adaptFrames = 0; adaptTimer = 0;
      if (avgFps < 28 && adaptiveScale > 0.64) {
        adaptiveScale = Math.max(0.62, adaptiveScale - 0.10);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pGfx.pixelRatio) * adaptiveScale);
        if (pGfx.post) Post.resize(window.innerWidth, window.innerHeight);
      } else if (avgFps > 46 && adaptiveScale < 1.0) {
        adaptiveScale = Math.min(1.0, adaptiveScale + 0.06);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pGfx.pixelRatio) * adaptiveScale);
        if (pGfx.post) Post.resize(window.innerWidth, window.innerHeight);
      }
    }

    // FX & cached HUD DOM updates (zero per-frame style thrashing!)
    FX.update(dt);
    const nearCar = !S.drivingCar ? findNearestCar(4.2) : null;
    updateControlVisibility(!!nearCar);
    const hpW = Math.round(Math.max(0, (S.hp / S.maxHp) * 100)) + '%';
    if (hpW !== _lastHpW) { _lastHpW = hpW; $('hp').style.width = hpW; }
    const armW = Math.round(Math.max(0, (S.armor / S.maxArmor) * 100)) + '%';
    if (armW !== _lastArmW) { _lastArmW = armW; $('armor').style.width = armW; }
    if ($('stamina')) {
      const stW = Math.round(Math.max(0, (S.stamina / S.maxStamina) * 100)) + '%';
      if (stW !== _lastStamW) { _lastStamW = stW; $('stamina').style.width = stW; }
      $('stamina').style.opacity = S.exhausted ? '0.6' : '1';
    }
    const mStr = '₹' + String(S.money).padStart(4, '0');
    if (mStr !== _lastMoneyStr) { _lastMoneyStr = mStr; $('money').textContent = mStr; }
    const stStr = S.wanted > 0 ? '★'.repeat(S.wanted) : '';
    if (stStr !== _lastStarsStr) { _lastStarsStr = stStr; $('stars').textContent = stStr; }
    if (hurtFlash > 0) { hurtFlash = Math.max(0, hurtFlash - dt); $('hurt').style.opacity = String(Math.min(0.85, hurtFlash * 2.2)); }
    if (msgTimer > 0) { msgTimer -= dt; if (msgTimer <= 0) $('msg').style.opacity = '0'; }

    // Animate live Avengers Squad standing guard at Central Chowk Plaza (tight 65m cull for smooth FPS!)
    if (avengerSquad.length && window.GaonHeroes) {
      for (let i = 0; i < avengerSquad.length; i++) {
        const av = avengerSquad[i];
        const dSq = (av.x - cam.position.x) ** 2 + (av.z - cam.position.z) ** 2;
        av.rig.g.visible = dSq < 65 * 65;
        if (av.rig.g.visible) {
          window.GaonHeroes.animateHeroPack(av.rig, 0, dt, now + i * 0.7, false, false, 0);
        }
      }
    }

    if (procWorld) procWorld.update(cam.position.x, cam.position.z, now);
    if (gfx139) gfx139.update(dt, now, S.x, S.y, S.z, cam.position.x, cam.position.z, isNight, S.rainIntensity, S.drivingCar ? Math.abs(S.drivingCar.v) : S.speed, renderer.getPixelRatio());
    if (riggedSquad.length && window.GaonRigged) {
      window.GaonRigged.updateRiggedSquad(riggedSquad, cam.position.x, cam.position.z, dt, now, (x, z) => surfaceInfo(x, z, W.ramps).y);
    }

    if (frameCount % (pGfx.minimapEvery || 6) === 0) drawMinimap();
    if (S.planarMode === 'on' || (S.planarMode !== 'off' && pGfx.planar)) updatePlanarReflection(pGfx, frameCount);
    Post.render(gradeParams);
  }

  // Tap-to-Zoom Minimap / Radar: CITY (0.27) -> REGION (0.14) -> FULL 1.3km MAP (0.092)
  const MAP_ZOOMS = [
    { label: 'CITY',   scale: 0.25  },
    { label: 'REGION', scale: 0.13  },
    { label: 'FULL',   scale: 0.068 }
  ];
  let mapZoomIdx = 0;
  $('radarWrap').addEventListener('click', (e) => {
    e.stopPropagation();
    mapZoomIdx = (mapZoomIdx + 1) % MAP_ZOOMS.length;
    if ($('mapZoomBadge')) $('mapZoomBadge').textContent = MAP_ZOOMS[mapZoomIdx].label;
  });

  function drawMinimap() {
    const w = 130, c = w / 2, scale = MAP_ZOOMS[mapZoomIdx].scale;
    const isFull = mapZoomIdx === 2;
    const cxWorld = isFull ? 0 : S.x;
    const czWorld = isFull ? -20 : S.z;
    mapCtx.clearRect(0, 0, w, w);
    mapCtx.save();
    mapCtx.beginPath();
    mapCtx.arc(c, c, c - 1, 0, Math.PI * 2);
    mapCtx.clip();
    mapCtx.fillStyle = '#334d33';
    mapCtx.fillRect(0, 0, w, w);
    const toMap = (wx, wz) => [c + (wx - cxWorld) * scale, c + (wz - czWorld) * scale];

    // Subtle GTA San Andreas 3-Part color zones on Radar!
    const [p2x, p2y] = toMap(-940, -940);
    mapCtx.fillStyle = 'rgba(78, 128, 52, 0.45)'; // PART 2: North Hills & Valley
    mapCtx.fillRect(p2x, p2y, 1880 * scale, 684 * scale);
    // Expand PART 3 blue zone for Kaveri Suburbs & West Freeway
    const [p3x, p3y] = toMap(132, -256);
    mapCtx.fillStyle = 'rgba(46, 90, 118, 0.35)'; // PART 3: Surat, Cyber Hub & Kaveri
    mapCtx.fillRect(p3x, p3y, 808 * scale, 376 * scale);
    const [p3bx, p3by] = toMap(-940, -256);
    mapCtx.fillRect(p3bx, p3by, 600 * scale, 498 * scale); // PART 3 West: Port & West Freeway
    const [p2bx, p2by] = toMap(132, 120);
    mapCtx.fillStyle = 'rgba(92, 138, 48, 0.48)'; // PART 2 SE: Green Gaon & Windmills
    mapCtx.fillRect(p2bx, p2by, 508 * scale, 122 * scale);

    // Beach & Ocean
    const [bx1, bz1] = toMap(-960, BEACH_Z);
    mapCtx.fillStyle = '#cbb382'; mapCtx.fillRect(bx1, bz1, 1920 * scale, (WATER_Z - BEACH_Z) * scale);
    const [ox1, oz1] = toMap(-960, WATER_Z);
    mapCtx.fillStyle = '#1a5473'; mapCtx.fillRect(ox1, oz1, 1920 * scale, 560 * scale);
    // Lonavala Hill Lake
    const [lkx, lky] = toMap(-135, -495);
    mapCtx.fillStyle = '#1c7a96'; mapCtx.beginPath(); mapCtx.arc(lkx, lky, 42 * scale, 0, Math.PI * 2); mapCtx.fill();
    // Tropical Palm Resort Island
    const [isx, isy] = toMap(ISLAND_X, ISLAND_Z);
    mapCtx.fillStyle = '#cbb382'; mapCtx.beginPath(); mapCtx.arc(isx, isy, ISLAND_R * scale, 0, Math.PI * 2); mapCtx.fill();
    mapCtx.fillStyle = '#385e36'; mapCtx.beginPath(); mapCtx.arc(isx, isy, (ISLAND_R - 14) * scale, 0, Math.PI * 2); mapCtx.fill();
    // Village mustard fields
    mapCtx.fillStyle = '#a88c30';
    for (const [fx, fz, fw, fh] of [[237,134,46,36],[351,125,82,54],[519,183,78,46]]) {
      const [fx1, fz1] = toMap(fx, fz); mapCtx.fillRect(fx1, fz1, fw * scale, fh * scale);
    }

    // Grand Outer Ring Express Highways & 6x6 Inner Grid (dual-tone GTA SA asphalt + curb outlines!)
    const drawRd = (rx, ry, rw, rh) => {
      mapCtx.fillStyle = '#24272c';
      mapCtx.fillRect(rx - 0.8, ry - 0.8, rw + 1.6, rh + 1.6);
      mapCtx.fillStyle = '#6c727a';
      mapCtx.fillRect(rx, ry, rw, rh);
    };
    for (const rl of ROAD_LINES) {
      const [rx1, rz1] = toMap(-122, rl - 6); drawRd(rx1, rz1, 244 * scale, Math.max(1.6, 12 * scale));
      const [vx1, vz1] = toMap(rl - 6, -122); drawRd(vx1, vz1, Math.max(1.6, 12 * scale), 244 * scale);
    }
    for (const hzv of [FREEWAY_NORTH_Z, OUTER_NORTH_Z, -300, HWY_NORTH_Z, HWY_SOUTH_Z]) {
      const [hx, hz] = toMap(FREEWAY_WEST_X - 7, hzv - 7);
      drawRd(hx, hz, (FREEWAY_EAST_X - FREEWAY_WEST_X + 14) * scale, Math.max(2.0, 15 * scale));
    }
    for (const hxv of [FREEWAY_WEST_X, -625, OUTER_WEST_X, HWY_FAR_WEST_X, HWY_FAR_EAST_X, OUTER_EAST_X, 625, FREEWAY_EAST_X]) {
      const [hx, hz] = toMap(hxv - 7, FREEWAY_NORTH_Z - 7);
      drawRd(hx, hz, Math.max(2.0, 15 * scale), (HWY_SOUTH_Z - FREEWAY_NORTH_Z + 14) * scale);
    }
    for (const hxv of [HWY_WEST_X, HWY_EAST_X]) {
      const [hx, hz] = toMap(hxv - 7, HWY_NORTH_Z - 7);
      drawRd(hx, hz, Math.max(1.8, 15 * scale), (HWY_SOUTH_Z - HWY_NORTH_Z + 14) * scale);
    }
    // Crisp dashed gold highway lane centerlines on radar
    mapCtx.strokeStyle = 'rgba(255, 224, 120, 0.38)';
    mapCtx.lineWidth = 0.8;
    mapCtx.setLineDash([3, 3]);
    for (const hzv of [OUTER_NORTH_Z, HWY_NORTH_Z, HWY_SOUTH_Z]) {
      const [lx1, ly1] = toMap(OUTER_WEST_X, hzv);
      const [lx2, ly2] = toMap(OUTER_EAST_X, hzv);
      mapCtx.beginPath(); mapCtx.moveTo(lx1, ly1); mapCtx.lineTo(lx2, ly2); mapCtx.stroke();
    }
    mapCtx.setLineDash([]);
    // Central spine to Lonavala Fort
    let [hx, hz] = toMap(-7, -520);
    mapCtx.fillRect(hx, hz, Math.max(1.2, 14 * scale), 404 * scale);
    for (const sz of [-116, 0, 116]) {
      const [sx, sy] = toMap(OUTER_WEST_X, sz - 6); mapCtx.fillRect(sx, sy, (OUTER_EAST_X - OUTER_WEST_X) * scale, Math.max(1.2, 12 * scale));
    }
    // Sea Link Cable-Stayed Bridge!
    const [sbx, sby] = toMap(BRIDGE_X - BRIDGE_HALF_W, BEACH_Z);
    mapCtx.fillStyle = '#d4d6dc'; mapCtx.fillRect(sbx, sby, Math.max(2, BRIDGE_HALF_W * 2 * scale), (ISLAND_Z - ISLAND_R + 12 - BEACH_Z) * scale);
    // Village dirt road
    const [vx, vy] = toMap(HWY_EAST_X, 175);
    mapCtx.fillStyle = '#a08258'; mapCtx.fillRect(vx, vy, (OUTER_EAST_X - HWY_EAST_X) * scale, Math.max(1, 10 * scale));
    // Airport Runway & Taxiway
    const [rwx, rwy] = toMap(RUNWAY_X - 12, -114);
    mapCtx.fillStyle = '#383c42'; mapCtx.fillRect(rwx, rwy, Math.max(2, 24 * scale), 228 * scale);
    const [twx, twy] = toMap(RUNWAY_X, -6.5);
    mapCtx.fillRect(twx, twy, (-116 - RUNWAY_X) * scale, Math.max(1, 13 * scale));
    // Grove Circle Cul-de-sac
    const [grx, gry] = toMap(116, GROVE_CZ - 5.5);
    mapCtx.fillStyle = '#5c6066'; mapCtx.fillRect(grx, gry, (GROVE_CX - 116) * scale, Math.max(1, 11 * scale));
    const [gcx, gcy] = toMap(GROVE_CX, GROVE_CZ);
    mapCtx.beginPath(); mapCtx.arc(gcx, gcy, 13.5 * scale, 0, Math.PI * 2); mapCtx.fill();
    // Wooden Pier
    const [prx, pry] = toMap(-PIER_HALF_W, BEACH_Z);
    mapCtx.fillStyle = '#8b6a4b'; mapCtx.fillRect(prx, pry, Math.max(1.5, PIER_HALF_W * 2 * scale), (PIER_END_Z - BEACH_Z) * scale);

    // Railway Track (full 1.26km!) + Moving Express Train!
    const [rlx, rly] = toMap(-630, RAIL_Z - 3);
    mapCtx.fillStyle = '#9aa0a6'; mapCtx.fillRect(rlx, rly, 1260 * scale, Math.max(1, 5 * scale));
    if (W.trainGroup) {
      const [trx, tryy] = toMap(W.trainGroup.position.x, RAIL_Z);
      mapCtx.fillStyle = '#ff5252'; mapCtx.fillRect(trx - 8, tryy - 2, 12, 4);
    }

    // Buildings
    mapCtx.fillStyle = '#3b3e42';
    for (const b of W.boxColliders) {
      const [bx, bz] = toMap(b.minX, b.minZ);
      mapCtx.fillRect(bx, bz, Math.max(1.2, (b.maxX - b.minX) * scale), Math.max(1.2, (b.maxZ - b.minZ) * scale));
    }
    // Surat Stadium ring
    const [stx, sty] = toMap(234, -32);
    mapCtx.fillStyle = '#9aa0a6'; mapCtx.beginPath(); mapCtx.arc(stx, sty, Math.max(2, 22 * scale), 0, Math.PI * 2); mapCtx.fill();
    // 5 Pay & Spray Garages (green dots)
    for (const g of GARAGES) {
      const [gx, gz] = toMap(g.x, g.z);
      mapCtx.fillStyle = '#38d973'; mapCtx.beginPath(); mapCtx.arc(gx, gz, isFull ? 2.5 : 3.2, 0, Math.PI * 2); mapCtx.fill();
    }
    // GTA SA Gang Turf War Territories on Radar (purple = rival, green = captured!)
    if (W.turfZones) {
      for (const tz of W.turfZones) {
        const [tx, ty] = toMap(tz.x, tz.z);
        mapCtx.fillStyle = tz.captured ? 'rgba(34,197,94,0.28)' : 'rgba(168,85,247,0.34)';
        mapCtx.strokeStyle = tz.captured ? 'rgba(74,222,128,0.8)' : 'rgba(192,132,252,0.85)';
        mapCtx.lineWidth = 1.1;
        mapCtx.beginPath(); mapCtx.arc(tx, ty, Math.max(4, tz.r * scale), 0, Math.PI * 2); mapCtx.fill(); mapCtx.stroke();
      }
    }
    // Vehicles
    for (const car of vehicles) {
      if (car.destroyed || car === S.drivingCar) continue;
      const [cx, cz] = toMap(car.x, car.z);
      if (car.spec && car.spec.isPlane) {
        mapCtx.fillStyle = '#48e5ff';
        mapCtx.fillRect(cx - 2.6, cz - 2.6, 5.2, 5.2);
      } else {
        if (car.isPolice && S.wanted > 0) {
          // GTA V Police Radar Sweeping Searchlight Vision Cone!
          mapCtx.save();
          mapCtx.translate(cx, cz);
          mapCtx.rotate(-car.a + Math.PI);
          mapCtx.fillStyle = Math.floor(now * 6) % 2 ? 'rgba(239,68,68,0.28)' : 'rgba(59,130,246,0.28)';
          mapCtx.beginPath();
          mapCtx.moveTo(0, 0);
          mapCtx.arc(0, 0, 32 * scale * 2.2, -Math.PI * 0.68, -Math.PI * 0.32);
          mapCtx.closePath();
          mapCtx.fill();
          mapCtx.restore();
        }
        mapCtx.fillStyle = car.isPolice ? (Math.floor(now * 6) % 2 ? '#ff3b30' : '#339af0') : '#dee2e6';
        mapCtx.fillRect(cx - 1.3, cz - 1.3, 2.6, 2.6);
      }
    }
    // Mission blip + GPS route line (clamped cleanly onto ROUND radar rim!)
    const m = MISSIONS[S.missionIdx];
    const [mx, mz] = toMap(m.x, m.z);
    const [rpX, rpZ] = toMap(S.x, S.z);
    let mdx = mx - c, mdz = mz - c;
    const md = Math.hypot(mdx, mdz), maxRim = c - 10;
    let bx = mx, bz = mz;
    if (md > maxRim && md > 0.01) { bx = c + (mdx / md) * maxRim; bz = c + (mdz / md) * maxRim; }
    mapCtx.strokeStyle = 'rgba(255, 212, 59, 0.72)';
    mapCtx.lineWidth = 1.6;
    mapCtx.setLineDash([4, 3]);
    mapCtx.beginPath(); mapCtx.moveTo(rpX, rpZ); mapCtx.lineTo(bx, bz); mapCtx.stroke();
    mapCtx.setLineDash([]);
    mapCtx.fillStyle = '#ffd43b';
    mapCtx.beginPath(); mapCtx.arc(bx, bz, 4.8, 0, Math.PI * 2); mapCtx.fill();
    mapCtx.strokeStyle = '#111'; mapCtx.lineWidth = 1.3; mapCtx.stroke();
    // 3-Part Map Region Labels when zoomed out to FULL!
    if (isFull) {
      mapCtx.font = '900 8px Arial, sans-serif';
      mapCtx.textAlign = 'center';
      mapCtx.fillStyle = 'rgba(255,230,130,0.92)';
      const drawTag = (tx, tz, lbl) => { const [x, y] = toMap(tx, tz); mapCtx.fillText(lbl, x, y); };
      drawTag(-20, -420, 'P2: GAON/HILLS');
      drawTag(-20, 40, 'P1: MUMBAI');
      drawTag(620, -420, 'KAVERI');
      drawTag(-520, -540, 'MALABAR');
      drawTag(390, -40, 'P3: CYBER');
      drawTag(-470, 20, 'P3: PORT');
      drawTag(112, 528, 'ISLAND');
    }
    const [px, pz] = toMap(S.x, S.z);
    const pYaw = S.drivingCar ? S.drivingCar.a : S.face;
    mapCtx.save(); mapCtx.translate(px, pz); mapCtx.rotate(-pYaw + Math.PI);
    mapCtx.fillStyle = '#fff'; mapCtx.strokeStyle = '#000'; mapCtx.lineWidth = 1.5;
    mapCtx.beginPath(); mapCtx.moveTo(0, -6.5); mapCtx.lineTo(4.5, 5.5); mapCtx.lineTo(0, 2.5); mapCtx.lineTo(-4.5, 5.5); mapCtx.closePath();
    mapCtx.fill(); mapCtx.stroke(); mapCtx.restore();
    // Restore circular clip & flash wanted border!
    mapCtx.restore();
    const rWrap = $('radarWrap');
    if (rWrap) {
      const rCol = S.wanted > 0
        ? (Math.floor(now * 6) % 2 === 0 ? '#ef4444' : '#3b82f6')
        : 'rgba(255,255,255,0.82)';
      if (rCol !== _lastRadarBorder) { _lastRadarBorder = rCol; rWrap.style.borderColor = rCol; }
    }
  }

  // Expose clean read/write bridge for v9 GTA-SA Feature Pack & perf HUD
  window.__DN = {
    S, scene, renderer, Ent, FX, Aud, CamCtrl, MISSIONS, WEAPONS, vehicles, npcs, W, hero,
    surfaceInfo, spawnVehicle, enterVehicle, exitVehicle, enterTrain, exitTrain, showMsg, saveGame,
    setupMission, updateWeaponHUD, updateMissionHUD, applyGraphics, damageNPC, damageCar, addWanted,
    applyOutfit, getActiveOutfit: () => activeOutfit, getCam: () => cam, getOutfits: () => outfits,
    setSwordSwing: (v) => { swordSwingT = Math.max(swordSwingT, v); },
    isBlocked: () => settingsOpen || garageOpen || fullMapOpen,
    touchBtns, isStarted: () => started,
    gfx139,
    setSSRMode: (m) => { S.ssrMode = m; applyGraphics(S.graphics); },
  };

  // Apply saved quality preset on boot
  applyGraphics(S.graphics);
  requestAnimationFrame(tick);
})();