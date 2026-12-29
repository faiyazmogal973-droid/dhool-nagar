'use strict';
(function (global) {
  const T = THREE;

  // Filmic post-processor + Mobile-Safe Half-Res Screen-Space Reflection (SSR) for Three.js r128+
  // (100% GLSL ES 1.00 / WebGL1 & WebGL2 safe).
  // Fast paths:
  //  - low / medium: direct forward render (zero offscreen overhead)
  //  - high (SSR ON, bloom OFF): sceneRT -> half-res ssrRT -> lean 2-tap composite (zero bloom cost!)
  //  - ultra (SSR ON, bloom ON): sceneRT -> half-res ssrRT -> dual-mip bloom -> god-rays -> ACES grade
  function createPostProcessor(renderer, scene, camera) {
    const size = new T.Vector2();
    renderer.getSize(size);
    const w = Math.max(2, Math.floor(size.x));
    const h = Math.max(2, Math.floor(size.y));

    const gl = renderer.getContext();
    const isWebGL2 = renderer.capabilities && renderer.capabilities.isWebGL2;
    const maxTex = gl ? gl.getParameter(gl.MAX_TEXTURE_SIZE) : 2048;
    const supportsUltra = !!isWebGL2 && maxTex >= 4096;
    const supportsDepthTex = !!(isWebGL2 || (gl && gl.getExtension && gl.getExtension('WEBGL_depth_texture')));
    const supportsSSR = true; // Uses DepthTexture ray-march when available, crisp fallback otherwise

    const rtOpts = {
      minFilter: T.LinearFilter,
      magFilter: T.LinearFilter,
      format: T.RGBAFormat,
      depthBuffer: false,
      stencilBuffer: false
    };

    const sceneRTOpts = {
      minFilter: T.LinearFilter,
      magFilter: T.LinearFilter,
      format: T.RGBAFormat,
      depthBuffer: true,
      stencilBuffer: false
    };
    if (supportsDepthTex && T.DepthTexture) {
      const dt = new T.DepthTexture(w, h);
      dt.format = T.DepthFormat;
      dt.type = isWebGL2 ? T.UnsignedIntType : T.UnsignedShortType;
      dt.minFilter = T.NearestFilter;
      dt.magFilter = T.NearestFilter;
      sceneRTOpts.depthTexture = dt;
    }

    const sceneRT = new T.WebGLRenderTarget(w, h, sceneRTOpts);
    const ssrRT = new T.WebGLRenderTarget(Math.max(2, w >> 1), Math.max(2, h >> 1), rtOpts);
    const bloomRT = new T.WebGLRenderTarget(Math.max(2, w >> 2), Math.max(2, h >> 2), rtOpts);
    const bloomRT2 = new T.WebGLRenderTarget(Math.max(2, w >> 2), Math.max(2, h >> 2), rtOpts);
    const bloomWideRT = new T.WebGLRenderTarget(Math.max(2, w >> 3), Math.max(2, h >> 3), rtOpts);
    const bloomWideRT2 = new T.WebGLRenderTarget(Math.max(2, w >> 3), Math.max(2, h >> 3), rtOpts);

    const fsGeo = new T.PlaneGeometry(2, 2);
    const fsCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const _invProj = new T.Matrix4();
    const _viewUp = new T.Vector3(0, 1, 0);
    const _up4 = new T.Vector4(0, 1, 0, 0);

    function invertMat4(out, m) {
      out.copy(m);
      if (typeof out.invert === 'function') out.invert();
      else if (typeof out.getInverse === 'function') out.getInverse(m);
    }

    // 0. Half-Res Mobile-Safe Screen-Space Reflection (SSR) Ray-March Pass
    const ssrMat = new T.ShaderMaterial({
      uniforms: {
        tScene: { value: sceneRT.texture },
        tDepth: { value: sceneRT.depthTexture || sceneRT.texture },
        uHasDepth: { value: sceneRT.depthTexture ? 1.0 : 0.0 },
        uTexel: { value: new T.Vector2(1 / w, 1 / h) },
        uProj: { value: new T.Matrix4() },
        uInvProj: { value: new T.Matrix4() },
        uViewUp: { value: new T.Vector3(0, 1, 0) },
        uSteps: { value: 10 },
        uRainWet: { value: 0.0 },
        uStrength: { value: 0.45 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
      `,
      fragmentShader: `
        uniform sampler2D tScene;
        uniform sampler2D tDepth;
        uniform float uHasDepth;
        uniform vec2 uTexel;
        uniform mat4 uProj;
        uniform mat4 uInvProj;
        uniform vec3 uViewUp;
        uniform int uSteps;
        uniform float uRainWet;
        uniform float uStrength;
        varying vec2 vUv;

        vec3 getViewPos(vec2 uv, float d) {
          vec4 clip = vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
          vec4 view = uInvProj * clip;
          return view.xyz / max(0.0001, view.w);
        }

        void main() {
          if (uHasDepth < 0.5) {
            // Legacy fallback when DepthTexture extension is unavailable
            float floorBand = smoothstep(0.54, 0.14, vUv.y);
            vec2 mirUv = vec2(vUv.x, clamp(1.0 - vUv.y, 0.02, 0.98));
            vec3 mc = texture2D(tScene, mirUv).rgb;
            float a = floorBand * (0.16 + 0.24 * uRainWet) * uStrength;
            gl_FragColor = vec4(mc, a);
            return;
          }

          float depth = texture2D(tDepth, vUv).r;
          // Skip skybox / far clip plane
          if (depth >= 0.9992) {
            gl_FragColor = vec4(0.0);
            return;
          }

          vec3 p = getViewPos(vUv, depth);
          float viewDist = -p.z;
          // Distance cull SSR beyond 95m for crispness & speed
          if (viewDist > 95.0 || viewDist < 0.8) {
            gl_FragColor = vec4(0.0);
            return;
          }

          // 3-tap finite-difference view-space normal reconstruction (no G-buffer pass!)
          vec2 stepUv = uTexel * 1.5;
          float dR = texture2D(tDepth, clamp(vUv + vec2(stepUv.x, 0.0), vec2(0.002), vec2(0.998))).r;
          float dU = texture2D(tDepth, clamp(vUv + vec2(0.0, stepUv.y), vec2(0.002), vec2(0.998))).r;
          vec3 pR = getViewPos(vUv + vec2(stepUv.x, 0.0), dR);
          vec3 pU = getViewPos(vUv + vec2(0.0, stepUv.y), dU);
          vec3 dpx = pR - p;
          vec3 dpy = pU - p;
          if (abs(dpx.z) > 2.2 || abs(dpy.z) > 2.2) {
            gl_FragColor = vec4(0.0);
            return;
          }
          vec3 n = normalize(cross(dpx, dpy));
          vec3 viewDir = normalize(p);
          if (dot(n, -viewDir) < 0.0) n = -n;

          // Restrict SSR cleanly to upward-facing smooth surfaces (roads, plazas, water, car hoods)
          float upDot = dot(n, uViewUp);
          float floorMask = smoothstep(0.56, 0.88, upDot);
          if (floorMask < 0.01) {
            gl_FragColor = vec4(0.0);
            return;
          }

          // Wetness / glossy Fresnel term
          float ndv = clamp(dot(-viewDir, n), 0.0, 1.0);
          float fresnel = mix(0.18, 0.96, pow(max(0.001, 1.0 - ndv), 3.0));
          vec3 reflDir = reflect(viewDir, n);
          if (reflDir.z > 0.25) {
            // Ray heading behind camera near-plane won't exist in screen space
            gl_FragColor = vec4(0.0);
            return;
          }

          vec3 rayPos = p + n * 0.09;
          vec3 prevPos = rayPos;
          float stepLen = 0.72 + viewDist * 0.025;
          bool hit = false;
          vec2 hitUv = vec2(0.0);
          float hitFade = 0.0;

          for (int i = 0; i < 14; i++) {
            if (i >= uSteps) break;
            prevPos = rayPos;
            rayPos += reflDir * stepLen;
            stepLen *= 1.18;

            vec4 proj = uProj * vec4(rayPos, 1.0);
            if (proj.w <= 0.001) break;
            vec2 suv = (proj.xy / proj.w) * 0.5 + 0.5;
            if (suv.x < 0.004 || suv.x > 0.996 || suv.y < 0.004 || suv.y > 0.996) break;

            float sd = texture2D(tDepth, suv).r;
            if (sd >= 0.999) continue;
            float sceneZ = -getViewPos(suv, sd).z;
            float rayZ = -rayPos.z;
            float diff = rayZ - sceneZ;
            float maxThick = 1.6 + stepLen * 0.85;

            if (diff > 0.04 && diff < maxThick) {
              // 3-step binary refinement for tight crisp building/car reflections
              vec3 lo = prevPos;
              vec3 hi = rayPos;
              vec2 bestUv = suv;
              for (int b = 0; b < 3; b++) {
                vec3 mid = (lo + hi) * 0.5;
                vec4 mp = uProj * vec4(mid, 1.0);
                vec2 muv = (mp.xy / max(0.001, mp.w)) * 0.5 + 0.5;
                float md = texture2D(tDepth, clamp(muv, vec2(0.002), vec2(0.998))).r;
                float mz = -getViewPos(muv, md).z;
                if (-mid.z > mz) { hi = mid; bestUv = muv; }
                else lo = mid;
              }
              hit = true;
              hitUv = bestUv;
              hitFade = 1.0 - float(i) / max(1.0, float(uSteps));
              break;
            }
          }

          if (!hit) {
            gl_FragColor = vec4(0.0);
            return;
          }

          // Smooth screen-edge fade + distance fade
          vec2 eFade = smoothstep(vec2(0.0), vec2(0.10), hitUv) * smoothstep(vec2(0.0), vec2(0.10), vec2(1.0) - hitUv);
          float edge = eFade.x * eFade.y;
          float distFade = 1.0 - smoothstep(45.0, 95.0, viewDist);
          float wetBoost = mix(0.62, 1.25, uRainWet);
          float alpha = clamp(floorMask * fresnel * edge * distFade * (0.45 + 0.55 * hitFade) * uStrength * wetBoost, 0.0, 0.72);
          vec3 reflCol = texture2D(tScene, hitUv).rgb;
          gl_FragColor = vec4(reflCol, alpha);
        }
      `,
      depthTest: false, depthWrite: false
    });
    const ssrScene = new T.Scene();
    ssrScene.add(new T.Mesh(fsGeo, ssrMat));

    // 0b. Ultra-lean 2-tap SSR composite shader for HIGH preset (no bloom/god-rays/CA cost!)
    const ssrBlendMat = new T.ShaderMaterial({
      uniforms: {
        tScene: { value: sceneRT.texture },
        tSSR: { value: ssrRT.texture }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
      `,
      fragmentShader: `
        uniform sampler2D tScene;
        uniform sampler2D tSSR;
        varying vec2 vUv;
        void main() {
          vec3 base = texture2D(tScene, vUv).rgb;
          vec4 ssr = texture2D(tSSR, vUv);
          gl_FragColor = vec4(mix(base, ssr.rgb, ssr.a), 1.0);
        }
      `,
      depthTest: false, depthWrite: false
    });
    const ssrBlendScene = new T.Scene();
    ssrBlendScene.add(new T.Mesh(fsGeo, ssrBlendMat));

    // 1. Selective Emissive Bright-Pass (luminance + vivid chroma boost so colored emissives pop!)
    const extractMat = new T.ShaderMaterial({
      uniforms: {
        tInput: { value: sceneRT.texture },
        uThresh: { value: 0.60 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
      `,
      fragmentShader: `
        uniform sampler2D tInput;
        uniform float uThresh;
        varying vec2 vUv;
        void main() {
          vec3 c = texture2D(tInput, vUv).rgb;
          float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
          float mx = max(c.r, max(c.g, c.b));
          float mn = min(c.r, min(c.g, c.b));
          float sat = (mx - mn) / max(0.001, mx);
          float emiScore = max(lum, mx * (0.72 + sat * 0.44));
          float soft = smoothstep(uThresh, uThresh + 0.30, emiScore);
          float peak = max(0.0, emiScore - uThresh);
          vec3 boost = c * (soft * 0.85 + peak * 0.65);
          boost *= mix(1.0, 1.28, sat);
          gl_FragColor = vec4(min(boost, vec3(3.0)), 1.0);
        }
      `,
      depthTest: false, depthWrite: false
    });
    const extractScene = new T.Scene();
    extractScene.add(new T.Mesh(fsGeo, extractMat));

    // 2. Separable wide Gaussian blur pass (shared across both bloom mips)
    const blurMat = new T.ShaderMaterial({
      uniforms: {
        tInput: { value: bloomRT.texture },
        uDir: { value: new T.Vector2(1 / Math.max(2, w >> 2), 0) }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
      `,
      fragmentShader: `
        uniform sampler2D tInput;
        uniform vec2 uDir;
        varying vec2 vUv;
        void main() {
          vec3 s = texture2D(tInput, vUv).rgb * 0.227027;
          s += texture2D(tInput, vUv + uDir * 1.45).rgb * 0.1945946;
          s += texture2D(tInput, vUv - uDir * 1.45).rgb * 0.1945946;
          s += texture2D(tInput, vUv + uDir * 3.3).rgb * 0.1216216;
          s += texture2D(tInput, vUv - uDir * 3.3).rgb * 0.1216216;
          s += texture2D(tInput, vUv + uDir * 5.3).rgb * 0.0702703;
          s += texture2D(tInput, vUv - uDir * 5.3).rgb * 0.0702703;
          gl_FragColor = vec4(s, 1.0);
        }
      `,
      depthTest: false, depthWrite: false
    });
    const blurScene = new T.Scene();
    blurScene.add(new T.Mesh(fsGeo, blurMat));

    // 3. Final composite: CA + SSR + sharpen + dual-mip emissive bloom + radial god-rays + horizon fog + ACES grade
    const gradeMat = new T.ShaderMaterial({
      uniforms: {
        tScene: { value: sceneRT.texture },
        tSSR: { value: ssrRT.texture },
        uSSROn: { value: 0.0 },
        tBloom: { value: bloomRT.texture },
        tBloomWide: { value: bloomWideRT.texture },
        uTexel: { value: new T.Vector2(1 / w, 1 / h) },
        uBloomStrength: { value: 0.34 },
        uSharpen: { value: 0.20 },
        uSaturation: { value: 1.02 },
        uContrast: { value: 1.08 },
        uVignette: { value: 0.22 },
        uWarmth: { value: 0.045 },
        uRainTint: { value: 0.0 },
        uVolFog: { value: 0.12 },
        uFogTint: { value: new T.Color(0xd2b798) },
        uSunScreenPos: { value: new T.Vector2(0.5, 0.72) },
        uSunColor: { value: new T.Color(0xffdfa8) },
        uGodRayStrength: { value: 0.22 },
        uTime: { value: 0.0 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
      `,
      fragmentShader: `
        uniform sampler2D tScene;
        uniform sampler2D tSSR;
        uniform float uSSROn;
        uniform sampler2D tBloom;
        uniform sampler2D tBloomWide;
        uniform vec2 uTexel;
        uniform float uBloomStrength;
        uniform float uSharpen;
        uniform float uSaturation;
        uniform float uContrast;
        uniform float uVignette;
        uniform float uWarmth;
        uniform float uRainTint;
        uniform float uVolFog;
        uniform vec3 uFogTint;
        uniform vec2 uSunScreenPos;
        uniform vec3 uSunColor;
        uniform float uGodRayStrength;
        uniform float uTime;
        varying vec2 vUv;

        vec3 filmicCurve(vec3 x) {
          vec3 a = max(vec3(0.0), x - 0.004);
          vec3 mapped = (a * (6.2 * a + 0.5)) / (a * (6.2 * a + 1.7) + 0.06);
          return mix(x, mapped, 0.44);
        }

        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }

        void main() {
          vec2 centered = vUv - 0.5;
          float r2 = dot(centered, centered);

          // Micro chromatic aberration on outer corners only
          vec2 caOff = centered * (0.0020 * r2);
          float rC = texture2D(tScene, vUv + caOff).r;
          vec3 base = texture2D(tScene, vUv).rgb;
          float bC = texture2D(tScene, vUv - caOff).b;
          vec3 col = vec3(rC, base.g, bC);

          // Composite half-res Screen-Space Reflection cleanly before bloom/tone-map!
          if (uSSROn > 0.5) {
            vec4 ssr = texture2D(tSSR, vUv);
            col = mix(col, ssr.rgb, ssr.a);
          }

          // Subtle rain droplet shimmer along outer edges during heavy monsoon
          if (uRainTint > 0.25) {
            vec2 gUv = vec2(vUv.x * 16.0, vUv.y * 9.0 + uTime * 0.42);
            vec2 id = floor(gUv);
            vec2 f = fract(gUv) - 0.5;
            float n = hash(id);
            float drop = smoothstep(0.18, 0.05, length(f * vec2(1.0, 0.65))) * step(0.84, n);
            col += vec3(0.08, 0.11, 0.15) * drop * uRainTint * smoothstep(0.06, 0.28, r2);
          }

          // Adaptive micro-sharpening
          if (uSharpen > 0.01) {
            vec3 n = texture2D(tScene, vUv + vec2(0.0, uTexel.y)).rgb;
            vec3 s = texture2D(tScene, vUv - vec2(0.0, uTexel.y)).rgb;
            vec3 e = texture2D(tScene, vUv + vec2(uTexel.x, 0.0)).rgb;
            vec3 w = texture2D(tScene, vUv - vec2(uTexel.x, 0.0)).rgb;
            vec3 blur = (n + s + e + w) * 0.25;
            vec3 sharp = col + (col - blur) * uSharpen;
            vec3 mn = min(col, min(min(n, s), min(e, w)));
            vec3 mx = max(col, max(max(n, s), max(e, w)));
            col = clamp(sharp, mn * 0.92, mx * 1.06);
          }

          // Dual-mip selective emissive bloom
          if (uBloomStrength > 0.005) {
            vec3 blCore = texture2D(tBloom, vUv).rgb;
            vec3 blWide = texture2D(tBloomWide, vUv).rgb;
            vec3 blTint = mix(vec3(1.0), vec3(1.06, 1.01, 0.95), uWarmth * 6.5);
            col += (blCore * 0.68 + blWide * 0.62) * blTint * uBloomStrength;
          }

          // Screen-space radial Volumetric God-Rays
          if (uGodRayStrength > 0.008) {
            vec2 delta = (uSunScreenPos - vUv) * (0.76 / 8.0);
            vec2 rayUv = vUv;
            float decay = 1.0;
            vec3 rays = vec3(0.0);
            for (int i = 0; i < 8; i++) {
              rayUv += delta;
              vec2 cUv = clamp(rayUv, vec2(0.002), vec2(0.998));
              rays += texture2D(tBloomWide, cUv).rgb * decay;
              decay *= 0.86;
            }
            float distSun = length(vUv - uSunScreenPos);
            float halo = exp(-distSun * 2.4) * 0.28;
            col += (rays * 0.145 + vec3(halo)) * uSunColor * uGodRayStrength;
          }

          // Soft atmospheric volumetric horizon mist veil
          if (uVolFog > 0.008) {
            float band = smoothstep(0.05, 0.56, vUv.y) * (1.0 - smoothstep(0.56, 0.95, vUv.y));
            float drift = 0.88 + 0.12 * sin(vUv.x * 7.5 + uTime * 0.24) * cos(vUv.y * 5.0 - uTime * 0.18);
            col = mix(col, uFogTint, clamp(band * drift * uVolFog, 0.0, 0.34));
          }

          col = filmicCurve(col);
          float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
          col = mix(vec3(luma), col, uSaturation);
          col = clamp((col - 0.5) * uContrast + 0.5, 0.0, 1.0);

          vec3 shadowTint = vec3(0.94, 0.97, 1.05);
          vec3 highTint   = vec3(1.0 + uWarmth * 1.15, 1.0 + uWarmth * 0.42, 1.0 - uWarmth * 0.68);
          col *= mix(shadowTint, highTint, smoothstep(0.16, 0.80, luma));

          if (uRainTint > 0.01) {
            col = mix(col, col * vec3(0.87, 0.93, 1.02), uRainTint * 0.50);
          }

          float vig = 1.0 - r2 * (uVignette * 2.0);
          col *= clamp(vig, 0.58, 1.0);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      depthTest: false, depthWrite: false
    });
    const gradeScene = new T.Scene();
    gradeScene.add(new T.Mesh(fsGeo, gradeMat));

    const opts = {
      enabled: false,
      bloom: false,
      ssr: false,
      ssrSteps: 10,
      ssrStrength: 0.44
    };

    function resize(width, height) {
      const pr = renderer.getPixelRatio();
      const rw = Math.max(2, Math.floor(width * pr));
      const rh = Math.max(2, Math.floor(height * pr));
      sceneRT.setSize(rw, rh);
      ssrRT.setSize(Math.max(2, rw >> 1), Math.max(2, rh >> 1));
      bloomRT.setSize(Math.max(2, rw >> 2), Math.max(2, rh >> 2));
      bloomRT2.setSize(Math.max(2, rw >> 2), Math.max(2, rh >> 2));
      bloomWideRT.setSize(Math.max(2, rw >> 3), Math.max(2, rh >> 3));
      bloomWideRT2.setSize(Math.max(2, rw >> 3), Math.max(2, rh >> 3));
      gradeMat.uniforms.uTexel.value.set(1 / rw, 1 / rh);
      ssrMat.uniforms.uTexel.value.set(1 / rw, 1 / rh);
    }

    function runSSRPass(rainTint) {
      invertMat4(_invProj, camera.projectionMatrix);
      _up4.set(0, 1, 0, 0).applyMatrix4(camera.matrixWorldInverse);
      _viewUp.set(_up4.x, _up4.y, _up4.z).normalize();

      const su = ssrMat.uniforms;
      su.tScene.value = sceneRT.texture;
      su.uProj.value.copy(camera.projectionMatrix);
      su.uInvProj.value.copy(_invProj);
      su.uViewUp.value.copy(_viewUp);
      su.uSteps.value = opts.ssrSteps;
      su.uRainWet.value = rainTint || 0.0;
      su.uStrength.value = opts.ssrStrength;

      renderer.setRenderTarget(ssrRT);
      renderer.render(ssrScene, fsCam);
    }

    function render(params) {
      const doPost = opts.enabled;
      const doSSR = opts.ssr && supportsSSR;

      // Fast direct path for LOW / MEDIUM (zero offscreen passes!)
      if (!doPost && !doSSR) {
        renderer.setRenderTarget(null);
        renderer.render(scene, camera);
        return;
      }

      const rainTint = params ? (params.rainTint ?? 0.0) : 0.0;

      renderer.setRenderTarget(sceneRT);
      renderer.render(scene, camera);

      if (doSSR) runSSRPass(rainTint);

      // Lean SSR-only composite for HIGH preset (no bloom/god-rays/CA cost!)
      if (!doPost && doSSR) {
        renderer.setRenderTarget(null);
        renderer.render(ssrBlendScene, fsCam);
        return;
      }

      // Full filmic grade + optional SSR + optional dual-mip bloom (ULTRA!)
      if (params) {
        const gu = gradeMat.uniforms;
        gu.uSSROn.value = doSSR ? 1.0 : 0.0;
        gu.uWarmth.value = params.warmth ?? 0.045;
        gu.uRainTint.value = rainTint;
        gu.uBloomStrength.value = opts.bloom ? (params.bloomStrength ?? 0.34) : 0.0;
        gu.uSaturation.value = params.saturation ?? 1.02;
        gu.uContrast.value = params.contrast ?? 1.08;
        gu.uVolFog.value = params.volFog ?? 0.08;
        if (params.fogTint) gu.uFogTint.value.copy(params.fogTint);
        if (params.sunScreenPos) gu.uSunScreenPos.value.copy(params.sunScreenPos);
        if (params.sunColor) gu.uSunColor.value.copy(params.sunColor);
        gu.uGodRayStrength.value = opts.bloom ? (params.godRayStrength ?? 0.0) : 0.0;
        if (params.bloomThresh !== undefined) extractMat.uniforms.uThresh.value = params.bloomThresh;
        gu.uTime.value = params.time ?? 0.0;
      }

      if (opts.bloom) {
        const bw = bloomRT.width, bh = bloomRT.height;
        extractMat.uniforms.tInput.value = sceneRT.texture;
        renderer.setRenderTarget(bloomRT);
        renderer.render(extractScene, fsCam);

        blurMat.uniforms.tInput.value = bloomRT.texture;
        blurMat.uniforms.uDir.value.set(1 / bw, 0);
        renderer.setRenderTarget(bloomRT2);
        renderer.render(blurScene, fsCam);

        blurMat.uniforms.tInput.value = bloomRT2.texture;
        blurMat.uniforms.uDir.value.set(0, 1 / bh);
        renderer.setRenderTarget(bloomRT);
        renderer.render(blurScene, fsCam);

        const ww = bloomWideRT.width, wh = bloomWideRT.height;
        blurMat.uniforms.tInput.value = bloomRT.texture;
        blurMat.uniforms.uDir.value.set(1.35 / ww, 0);
        renderer.setRenderTarget(bloomWideRT2);
        renderer.render(blurScene, fsCam);

        blurMat.uniforms.tInput.value = bloomWideRT2.texture;
        blurMat.uniforms.uDir.value.set(0, 1.35 / wh);
        renderer.setRenderTarget(bloomWideRT);
        renderer.render(blurScene, fsCam);
      }

      renderer.setRenderTarget(null);
      renderer.render(gradeScene, fsCam);
    }

    return {
      supportsUltra,
      supportsSSR,
      hasDepthTex: supportsDepthTex,
      setMode(enabled, bloom, sharpen = 0.20) {
        opts.enabled = !!enabled;
        opts.bloom = !!bloom;
        gradeMat.uniforms.uSharpen.value = sharpen;
      },
      setSSR(enabled, steps = 10, strength = 0.44) {
        opts.ssr = !!enabled;
        opts.ssrSteps = Math.max(4, Math.min(14, steps | 0));
        opts.ssrStrength = strength;
      },
      resize,
      render
    };
  }

  global.GaonPostProcess = { createPostProcessor };
})(window);
