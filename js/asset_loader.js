'use strict';
(function (global) {
  const T = THREE;

  const COMP_TYPES = {
    5120: Int8Array,
    5121: Uint8Array,
    5122: Int16Array,
    5123: Uint16Array,
    5125: Uint32Array,
    5126: Float32Array
  };
  const TYPE_COUNTS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

  function loadXHR(url, responseType) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('GET', url, true);
      xhr.responseType = responseType;
      xhr.onload = () => {
        if (xhr.status === 0 || (xhr.status >= 200 && xhr.status < 300)) {
          resolve(xhr.response);
        } else {
          reject(new Error(`HTTP ${xhr.status} for ${url}`));
        }
      };
      xhr.onerror = () => reject(new Error(`Network error loading ${url}`));
      xhr.send();
    });
  }

  function readAccessor(gltf, bin, accIdx) {
    const acc = gltf.accessors[accIdx];
    const bv = gltf.bufferViews[acc.bufferView];
    const Ctor = COMP_TYPES[acc.componentType];
    const nComp = TYPE_COUNTS[acc.type];
    const bpe = Ctor.BYTES_PER_ELEMENT;
    const baseOff = (bv.byteOffset || 0) + (acc.byteOffset || 0);
    const stride = bv.byteStride || 0;
    const count = acc.count;

    if (!stride || stride === nComp * bpe) {
      return { array: new Ctor(bin, baseOff, count * nComp), itemSize: nComp, normalized: !!acc.normalized };
    }
    const out = new Ctor(count * nComp);
    const view = new DataView(bin);
    const getter =
      acc.componentType === 5126 ? (o) => view.getFloat32(o, true) :
      acc.componentType === 5123 ? (o) => view.getUint16(o, true) :
      acc.componentType === 5125 ? (o) => view.getUint32(o, true) :
      acc.componentType === 5121 ? (o) => view.getUint8(o) :
      acc.componentType === 5122 ? (o) => view.getInt16(o, true) :
                                   (o) => view.getInt8(o);
    for (let i = 0; i < count; i++) {
      const row = baseOff + i * stride;
      for (let k = 0; k < nComp; k++) out[i * nComp + k] = getter(row + k * bpe);
    }
    return { array: out, itemSize: nComp, normalized: !!acc.normalized };
  }

  const texCache = new Map();
  function loadTex(url, isSRGB) {
    const key = url + (isSRGB ? ':s' : ':l');
    if (texCache.has(key)) return texCache.get(key);
    const loader = new T.TextureLoader();
    const tex = loader.load(url);
    tex.flipY = false;
    tex.wrapS = T.RepeatWrapping;
    tex.wrapT = T.RepeatWrapping;
    tex.anisotropy = 4;
    if (isSRGB) tex.encoding = T.sRGBEncoding;
    texCache.set(key, tex);
    return tex;
  }

  function buildMaterial(gltf, matIdx, baseDir, nightEmissives) {
    const def = (gltf.materials && matIdx != null) ? gltf.materials[matIdx] : null;
    if (!def) return new T.MeshStandardMaterial({ color: 0xb0aca4, roughness: 0.8 });
    const pbr = def.pbrMetallicRoughness || {};
    const params = {
      color: 0xffffff,
      roughness: pbr.roughnessFactor !== undefined ? pbr.roughnessFactor : 0.82,
      metalness: pbr.metallicFactor !== undefined ? pbr.metallicFactor : 0.08
    };
    if (Array.isArray(pbr.baseColorFactor)) {
      params.color = new T.Color(pbr.baseColorFactor[0], pbr.baseColorFactor[1], pbr.baseColorFactor[2]);
      if (pbr.baseColorFactor[3] < 0.99) {
        params.transparent = true;
        params.opacity = pbr.baseColorFactor[3];
      }
    }
    let isLitInterior = false;
    if (pbr.baseColorTexture && gltf.textures && gltf.images) {
      const tDef = gltf.textures[pbr.baseColorTexture.index];
      const img = gltf.images[tDef.source];
      if (img && img.uri) {
        const t = loadTex(baseDir + img.uri, true);
        params.map = t;
        if (/lit_interior/i.test(img.uri)) {
          isLitInterior = true;
          params.emissive = new T.Color(0xffd28a);
          params.emissiveMap = t;
          params.emissiveIntensity = 0.25;
        }
      }
    }
    if (pbr.metallicRoughnessTexture && gltf.textures && gltf.images) {
      const tDef = gltf.textures[pbr.metallicRoughnessTexture.index];
      const img = gltf.images[tDef.source];
      if (img && img.uri) {
        const orm = loadTex(baseDir + img.uri, false);
        params.roughnessMap = orm;
        params.metalnessMap = orm;
      }
    }
    if (def.normalTexture && gltf.textures && gltf.images) {
      const tDef = gltf.textures[def.normalTexture.index];
      const img = gltf.images[tDef.source];
      if (img && img.uri) {
        params.normalMap = loadTex(baseDir + img.uri, false);
        params.normalScale = new T.Vector2(0.85, 0.85);
      }
    }
    if (def.doubleSided) params.side = T.DoubleSide;
    if (def.alphaMode === 'MASK') params.alphaTest = def.alphaCutoff !== undefined ? def.alphaCutoff : 0.45;
    const mat = new T.MeshStandardMaterial(params);
    if (isLitInterior && nightEmissives) nightEmissives.push(mat);
    return mat;
  }

  function buildGeometry(gltf, bin, prim) {
    const geo = new T.BufferGeometry();
    const attrs = prim.attributes;
    if (attrs.POSITION !== undefined) {
      const a = readAccessor(gltf, bin, attrs.POSITION);
      geo.setAttribute('position', new T.BufferAttribute(a.array, a.itemSize, a.normalized));
    }
    if (attrs.NORMAL !== undefined) {
      const a = readAccessor(gltf, bin, attrs.NORMAL);
      geo.setAttribute('normal', new T.BufferAttribute(a.array, a.itemSize, a.normalized));
    }
    if (attrs.TEXCOORD_0 !== undefined) {
      const a = readAccessor(gltf, bin, attrs.TEXCOORD_0);
      geo.setAttribute('uv', new T.BufferAttribute(a.array, a.itemSize, a.normalized));
    }
    if (attrs.JOINTS_0 !== undefined) {
      const a = readAccessor(gltf, bin, attrs.JOINTS_0);
      // Normalize Uint8 JOINTS_0 cleanly to Uint16Array for Three.js r128 WebGL compatibility
      const idxArr = a.array instanceof Uint16Array ? a.array : new Uint16Array(a.array);
      geo.setAttribute('skinIndex', new T.BufferAttribute(idxArr, a.itemSize));
    }
    if (attrs.WEIGHTS_0 !== undefined) {
      const a = readAccessor(gltf, bin, attrs.WEIGHTS_0);
      const wt = a.array instanceof Float32Array ? a.array : new Float32Array(a.array);
      geo.setAttribute('skinWeight', new T.BufferAttribute(wt, a.itemSize));
    }
    if (prim.indices !== undefined) {
      const idx = readAccessor(gltf, bin, prim.indices);
      geo.setIndex(new T.BufferAttribute(idx.array, 1));
    }
    if (!geo.attributes.normal) geo.computeVertexNormals();
    return geo;
  }

  async function loadGLTF(url, opts = {}) {
    const baseDir = url.substring(0, url.lastIndexOf('/') + 1);
    const jsonText = await loadXHR(url, 'text');
    const gltf = JSON.parse(jsonText);
    const binUri = (gltf.buffers && gltf.buffers[0] && gltf.buffers[0].uri) || null;
    if (!binUri) throw new Error('glTF missing external .bin: ' + url);
    const bin = await loadXHR(baseDir + binUri, 'arraybuffer');

    const root = new T.Group();
    const matCache = new Map();
    const nightEmissives = opts.nightEmissives || null;
    const getMat = (idx) => {
      const k = idx == null ? -1 : idx;
      if (!matCache.has(k)) matCache.set(k, buildMaterial(gltf, idx, baseDir, nightEmissives));
      return matCache.get(k);
    };

    const nodes = gltf.nodes || [];
    const jointSet = new Set();
    if (gltf.skins) for (const sk of gltf.skins) for (const j of sk.joints) jointSet.add(j);

    // Create Object3D / Bone per node
    const objs = nodes.map((nd, idx) => {
      const o = jointSet.has(idx) ? new T.Bone() : new T.Group();
      if (nd.name) o.name = nd.name;
      if (nd.translation) o.position.set(nd.translation[0], nd.translation[1], nd.translation[2]);
      if (nd.rotation) o.quaternion.set(nd.rotation[0], nd.rotation[1], nd.rotation[2], nd.rotation[3]);
      if (nd.scale) o.scale.set(nd.scale[0], nd.scale[1], nd.scale[2]);
      if (nd.matrix) {
        const m = new T.Matrix4().fromArray(nd.matrix);
        m.decompose(o.position, o.quaternion, o.scale);
      }
      return o;
    });

    // Link hierarchy
    for (let i = 0; i < nodes.length; i++) {
      const ch = nodes[i].children;
      if (ch) for (const c of ch) objs[i].add(objs[c]);
    }

    // Build skeletons
    const skeletons = (gltf.skins || []).map((sk) => {
      const bones = sk.joints.map((j) => objs[j]);
      let invBinds = [];
      if (sk.inverseBindMatrices !== undefined) {
        const acc = readAccessor(gltf, bin, sk.inverseBindMatrices);
        for (let i = 0; i < bones.length; i++) {
          invBinds.push(new T.Matrix4().fromArray(acc.array, i * 16));
        }
      }
      return new T.Skeleton(bones, invBinds);
    });

    const meshes = [];
    for (let i = 0; i < nodes.length; i++) {
      const nd = nodes[i];
      if (nd.mesh === undefined) continue;
      const mDef = gltf.meshes[nd.mesh];
      const skel = nd.skin !== undefined ? skeletons[nd.skin] : null;
      for (const pr of mDef.primitives) {
        const geo = buildGeometry(gltf, bin, pr);
        const mat = opts.overrideMaterial || getMat(pr.material);
        let mesh;
        if (skel && geo.attributes.skinIndex && geo.attributes.skinWeight) {
          mesh = new T.SkinnedMesh(geo, mat);
          mesh.bind(skel);
          mesh.frustumCulled = false;
        } else {
          mesh = new T.Mesh(geo, mat);
        }
        mesh.castShadow = opts.castShadow !== false;
        mesh.receiveShadow = opts.receiveShadow !== false;
        objs[i].add(mesh);
        meshes.push(mesh);
      }
    }

    // Attach top-level scene nodes to root
    const scIdx = gltf.scene || 0;
    const scNodes = (gltf.scenes && gltf.scenes[scIdx] && gltf.scenes[scIdx].nodes) || [];
    for (const ni of scNodes) root.add(objs[ni]);

    const bonesByName = {};
    const restQuats = {};
    for (const j of jointSet) {
      const nm = nodes[j].name;
      if (nm) {
        bonesByName[nm] = objs[j];
        restQuats[nm] = objs[j].quaternion.clone();
      }
    }

    return { root, meshes, bonesByName, restQuats, gltf, materials: Array.from(matCache.values()) };
  }

  function setAnisotropy(val) {
    const a = Math.max(1, val | 0);
    texCache.forEach((tex) => {
      tex.anisotropy = a;
      tex.needsUpdate = true;
    });
  }

  global.GaonAssets = { loadGLTF, setAnisotropy };
})(window);
