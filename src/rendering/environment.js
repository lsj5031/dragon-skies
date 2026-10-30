import * as THREE from 'three';
import { PAL, toLinearVec3, SUN_DIR } from '../palette.js';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';

/**
 * Physical Environment & CC0 Asset Pipeline (`src/rendering/environment.js`)
 *
 * Official CC0 Assets bundled in `src/rendering/assets/` (see `PROVENANCE.json`):
 * 1. `evening_road_01_puresky_1k.hdr` — PolyHaven CC0 1.0 (Sergej Majboroda & Jarod Guest)
 * 2. `rock_face_03_diff_1k.jpg`       — PolyHaven CC0 1.0 (Dario Barresi & Rico Cilliers)
 * 3. `rock_face_03_nor_gl_1k.jpg`     — PolyHaven CC0 1.0 (Dario Barresi & Rico Cilliers)
 * 4. `rock_face_03_arm_1k.jpg`        — PolyHaven CC0 1.0 (Dario Barresi & Rico Cilliers)
 *
 * Implementation uses the installed Three.js facilities end to end:
 * `HDRLoader` decodes the Radiance HDR (the current standard facility in
 * r180 — `RGBELoader` is a deprecated alias) and `PMREMGenerator` produces the
 * prefiltered CubeUV environment (both the real HDRI and the deterministic
 * procedural fallback equirect are pushed through the same standard path).
 * Transport goes through a bounded `fetch` so every failure mode (HTTP status,
 * network error, corrupt RGBE payload) is caught once, diagnosed once, and
 * settles deterministically — three r180's `DataTextureLoader` continues
 * executing after a caught parse error when an `onError` callback is supplied
 * (it dereferences the undefined `texData` afterwards), so `.load()` is
 * deliberately not used. Internal PMREM plane geometries are released via
 * `pmrem.dispose()` once generation completes, so the settled
 * `renderer.info` geometry/texture counts stay scene-owned and stable
 * (preserving the worldstate gates).
 *
 * Transfer-function audit (parent request): `THREE.Color(cssHex)` already
 * converts to the working (linear) color space in r180, so no duplicate
 * `convertSRGBToLinear` remains here. The procedural fallback equirect stores
 * pre-linearized bytes and is tagged `LinearSRGBColorSpace`; the RGBELoader
 * HDRI is linear half-float. Both sky-dome samples are therefore linear data
 * and `src/world/sky.js` performs no sRGB decode on them.
 */

const HDRI_URL = new URL('./assets/evening_road_01_puresky_1k.hdr', import.meta.url).href;
const ROCK_DIFF_URL = new URL('./assets/rock_face_03_diff_1k.jpg', import.meta.url).href;
const ROCK_NOR_URL = new URL('./assets/rock_face_03_nor_gl_1k.jpg', import.meta.url).href;
const ROCK_ARM_URL = new URL('./assets/rock_face_03_arm_1k.jpg', import.meta.url).href;

export const CC0_ASSET_PROVENANCE = Object.freeze({
  hdri: {
    id: 'evening_road_01_puresky',
    url: 'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/evening_road_01_puresky_1k.hdr',
    license: 'CC0 1.0',
    authors: 'Sergej Majboroda, Jarod Guest',
    sha256: 'f5523ccff787d3811eb88b1eba0b6aad12444a4af743710777c9c68ae2e3b81e',
  },
  rockPbr: {
    id: 'rock_face_03',
    url: 'https://polyhaven.com/a/rock_face_03',
    license: 'CC0 1.0',
    authors: 'Dario Barresi, Rico Cilliers',
    sha256: {
      diff: 'ea48e0e47ad42c8bd312476178b1248ec66f0eb19156a26a1c222f2a40caaf2d',
      nor_gl: 'c6423169583f31715cf0636954bad524e806848a5f2861fcea6794275f726ff0',
      arm: 'a1f8e60eaf4f119071840e36e165d3a9185be62bd3ac7068ab6d886aa639d29f',
    },
  },
});

/** Deterministic procedural fallback equirect (linear bytes, PAL gradient). */
function createProceduralEquirect() {
  const W = 128, H = 64;
  const data = new Uint8Array(W * H * 4);
  const zen = toLinearVec3(PAL.sky.zenith);
  const mid = toLinearVec3(PAL.sky.mid);
  const hor = toLinearVec3(PAL.sky.horizon);
  const glow = toLinearVec3(PAL.sky.sunGlow);
  const sea = toLinearVec3(PAL.sky.sea);
  const sx = SUN_DIR.x, sy = SUN_DIR.y, sz = SUN_DIR.z;
  const sl = Math.hypot(sx, sy, sz) || 1;

  for (let y = 0; y < H; y++) {
    const theta = (y / (H - 1)) * Math.PI;
    const dy = Math.cos(theta);
    for (let x = 0; x < W; x++) {
      const phi = (x / W) * Math.PI * 2;
      const dx = Math.sin(theta) * Math.cos(phi);
      const dz = Math.sin(theta) * Math.sin(phi);
      let r, g, b;
      if (dy >= 0) {
        const t1 = Math.min(1, Math.max(0, dy / 0.45));
        const t2 = Math.min(1, Math.max(0, (dy - 0.28) / 0.72));
        r = hor[0] + (mid[0] - hor[0]) * t1 + (zen[0] - mid[0]) * t2;
        g = hor[1] + (mid[1] - hor[1]) * t1 + (zen[1] - mid[1]) * t2;
        b = hor[2] + (mid[2] - hor[2]) * t1 + (zen[2] - mid[2]) * t2;
      } else {
        const t = Math.min(1, -dy / 0.35);
        r = hor[0] + (sea[0] - hor[0]) * t;
        g = hor[1] + (sea[1] - hor[1]) * t;
        b = hor[2] + (sea[2] - hor[2]) * t;
      }
      const sun = Math.max(0, (dx * sx + dy * sy + dz * sz) / sl);
      const s = Math.pow(sun, 24) * 0.9 + Math.pow(sun, 6) * 0.18;
      r += glow[0] * s; g += glow[1] * s; b += glow[2] * s;
      const idx = (y * W + x) * 4;
      data[idx] = Math.min(255, Math.round(r * 255));
      data[idx + 1] = Math.min(255, Math.round(g * 255));
      data[idx + 2] = Math.min(255, Math.round(b * 255));
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.LinearSRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Deterministic seed PBR data for PolyHaven `rock_face_03`, valid from Frame 0
 * before the 1k JPGs resolve; upgraded in-place once they decode. Seeds are
 * generated at the exact final 512x512 size so the in-place update never
 * resizes a live GPU texture (which would emit GL_INVALID_VALUE and corrupt
 * the upload).
 */
function createSeedRockData(kind, size = 512) {
  const data = new Uint8Array(size * size * 4);
  const hash = (x, y) => {
    const xi = ((x % 16) + 16) % 16;
    const yi = ((y % 16) + 16) % 16;
    const n = Math.sin(xi * 127.1 + yi * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const noise = (x, y) => {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x - ix, fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const a = hash(ix, iy), b = hash(ix + 1, iy);
    const c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
    return (a * (1 - ux) + b * ux) * (1 - uy) + (c * (1 - ux) + d * ux) * uy;
  };
  // Sample the seed pattern at a fixed logical density regardless of size.
  const l = 64 / size;
  const fbm = (x, y) => (
    0.55 * noise(x * l * 0.12, y * l * 0.12) +
    0.30 * noise(x * l * 0.25 + 11.3, y * l * 0.25 + 7.1) +
    0.15 * noise(x * l * 0.5 + 23.7, y * l * 0.5 + 19.4)
  );

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const h = fbm(x, y);
      if (kind === 'normal') {
        const hx = fbm(x + 1, y) - fbm(x - 1, y);
        const hy = fbm(x, y + 1) - fbm(x, y - 1);
        const nx = -hx * 2.2;
        const ny = -hy * 2.2;
        const nz = 1.0;
        const inv = 1 / Math.hypot(nx, ny, nz);
        data[idx] = Math.round((0.5 + 0.5 * nx * inv) * 255);
        data[idx + 1] = Math.round((0.5 + 0.5 * ny * inv) * 255);
        data[idx + 2] = Math.round((0.5 + 0.5 * nz * inv) * 255);
        data[idx + 3] = 255;
      } else if (kind === 'arm') {
        const ao = Math.round((0.68 + 0.32 * h) * 255);
        const rough = Math.round((0.92 - 0.28 * h) * 255);
        data[idx] = ao;
        data[idx + 1] = rough;
        data[idx + 2] = 12;
        data[idx + 3] = 255;
      } else {
        const v = Math.round((0.42 + 0.36 * h) * 255);
        data[idx] = Math.min(255, Math.round(v * 1.06));
        data[idx + 1] = v;
        data[idx + 2] = Math.round(v * 0.90);
        data[idx + 3] = 255;
      }
    }
  }
  return { data, width: size, height: size };
}

// ---------------------------------------------------------------------------
// Settled-lifecycle environment state (single writer: initEnvironment)
// ---------------------------------------------------------------------------

const state = {
  renderer: null,
  envTexture: null,   // settled PMREM CubeUV environment texture
  skyTexture: null,   // settled equirect sky sample (HDRI or fallback), linear
  procedural: null,   // fallback equirect input, disposed after HDRI settle
  fallbackRT: null,    // fallback PMREM render target, disposed after settle
  scenes: new Set(),  // configured scenes, re-bound when envTexture swaps
  status: { hdri: 'pending', rocks: { diff: 'pending', nor_gl: 'pending', arm: 'pending' } },
};

let initScheduled = false;
let settlePromises = [];

function trackSettle(promise) {
  settlePromises.push(promise.then(() => true, () => false));
  return promise;
}

/** Standard PMREM path shared by the real HDRI and the procedural fallback. */
function pmremFromEquirect(renderer, equirect) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromEquirectangular(equirect);
  // Release the 9 internal PMREM plane geometries, blur material and
  // ping-pong target so settled GPU counts stay scene-owned.
  pmrem.dispose();
  return rt;
}

function initEnvironment(renderer) {
  if (state.renderer) return state.renderer;
  state.renderer = renderer;

  // Deterministic fallback: procedural equirect -> standard PMREM prefilter.
  state.procedural = createProceduralEquirect();
  state.skyTexture = state.procedural;

  // Defer GPU work off the in-flight render pass (onBeforeRender contract).
  queueMicrotask(() => {
    try {
      state.fallbackRT = pmremFromEquirect(renderer, state.procedural);
      state.envTexture = state.fallbackRT.texture;
      for (const scene of state.scenes) scene.environment = state.envTexture;
    } catch (err) {
      state.status.hdri = 'error';
      console.warn('[environment] PMREM fallback generation failed:', err?.message ?? err);
    }
  });

  // Real CC0 HDRI: bounded `fetch` transport + standard `HDRLoader` decode.
  // `?envfail=1` exercises the documented failure path (bounded diagnostics,
  // deterministic fallback) without touching any other asset.
  const forceFail = typeof location !== 'undefined' &&
    new URLSearchParams(location.search).has('envfail');
  const url = forceFail ? `${HDRI_URL}.missing` : HDRI_URL;

  trackSettle((async () => {
    let buffer;
    try {
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      buffer = await resp.arrayBuffer();
    } catch (err) {
      state.status.hdri = 'failed';
      console.warn('[environment] CC0 HDRI load failed (using deterministic fallback):',
        url, err?.message ?? err);
      return;
    }
    try {
      const texData = new HDRLoader().parse(buffer);
      const hdrTexture = new THREE.DataTexture(texData.data, texData.width, texData.height,
        THREE.RGBAFormat, texData.type);
      hdrTexture.mapping = THREE.EquirectangularReflectionMapping;
      hdrTexture.colorSpace = THREE.LinearSRGBColorSpace;
      hdrTexture.minFilter = THREE.LinearFilter;
      hdrTexture.magFilter = THREE.LinearFilter;
      hdrTexture.generateMipmaps = false;
      hdrTexture.needsUpdate = true;

      const rt = pmremFromEquirect(renderer, hdrTexture);
      if (state.fallbackRT) state.fallbackRT.dispose();  // frees fallback GPU textures
      if (state.procedural) state.procedural.dispose();   // fallback sky sample no longer used
      state.envTexture = rt.texture;
      state.skyTexture = hdrTexture;
      for (const scene of state.scenes) scene.environment = state.envTexture;
      state.status.hdri = 'loaded';
    } catch (err) {
      state.status.hdri = 'failed';
      console.warn('[environment] CC0 HDRI decode failed (using deterministic fallback):',
        err?.message ?? err);
    }
  })());

  initRockTextures();
  if (import.meta.env?.DEV) {
    window.__renderingReadyPromise = Promise.allSettled(settlePromises);
    window.__cc0EnvStatus = state.status;
    window.__cc0Provenance = CC0_ASSET_PROVENANCE;
  }
  return renderer;
}

let rockTextures = null;

function initRockTextures() {
  if (rockTextures) return;
  const makeSeedTex = (kind, colorSpace) => {
    const seed = createSeedRockData(kind);
    const tex = new THREE.DataTexture(seed.data, seed.width, seed.height, THREE.RGBAFormat, THREE.UnsignedByteType);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = colorSpace;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  };
  rockTextures = {
    diffuse: makeSeedTex('diffuse', THREE.SRGBColorSpace),
    normalGL: makeSeedTex('normal', THREE.NoColorSpace),
    arm: makeSeedTex('arm', THREE.NoColorSpace),
  };

  if (typeof window === 'undefined' || typeof Image === 'undefined') return;
  const loadImgInPlace = (tex, url, key) => trackSettle(new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 512; canvas.height = 512;
        canvas.getContext('2d').drawImage(img, 0, 0, 512, 512);
        const pixels = canvas.getContext('2d').getImageData(0, 0, 512, 512).data;
        tex.image = { data: new Uint8Array(pixels.buffer), width: 512, height: 512 };
        tex.needsUpdate = true;
        state.status.rocks[key] = 'loaded';
      } catch {
        state.status.rocks[key] = 'decode-failed';
        console.warn('[environment] rock PBR canvas readback failed (seed retained):', url);
      }
      resolve();
    };
    img.onerror = () => {
      state.status.rocks[key] = 'failed';
      console.warn('[environment] rock PBR map load failed (seed retained):', url);
      resolve();
    };
    img.src = url;
  }));

  loadImgInPlace(rockTextures.diffuse, ROCK_DIFF_URL, 'diff');
  loadImgInPlace(rockTextures.normalGL, ROCK_NOR_URL, 'nor_gl');
  loadImgInPlace(rockTextures.arm, ROCK_ARM_URL, 'arm');
}

// ---------------------------------------------------------------------------
// Public contract (unchanged names; used by src/world/* and the main.js
// integration patch documented in result.md)
// ---------------------------------------------------------------------------

export function getEnvironmentTexture() {
  return state.envTexture;
}

export function getSkyHdriTexture() {
  return state.skyTexture;
}

export function getRockPbrTextures() {
  if (!rockTextures) initRockTextures();
  return rockTextures;
}

/**
 * Attaches IBL and atmospheric tuning to a scene. Idempotent per scene; the
 * renderer is supplied by the `onBeforeRender` contract so no main.js edit is
 * needed. Async asset settle swaps `scene.environment` in place (single writer).
 */
export function setupEnvironment(scene, renderer) {
  if (!scene || !renderer) return;
  initEnvironment(renderer);
  if (state.scenes.has(scene)) return;
  state.scenes.add(scene);
  const envTex = state.envTexture;
  if (envTex) scene.environment = envTex;
  // IBL is a subtle complement (speculars + low ambient), never a second light
  // source: 0.18 keeps MeshStandardMaterial vegetation/terrain near their
  // owner-authored baseline contrast instead of washing them pale.
  if ('environmentIntensity' in scene) {
    scene.environmentIntensity = 0.18;
  }
  // Distance atmosphere (fog) stays at the owner-authored baseline values.
}

/**
 * Attaches idempotent environment initialization to the sky dome mesh so the
 * scene receives IBL on the first render pass without modifying `src/main.js`.
 * The renderer arrives as the first `onBeforeRender` argument.
 */
export function attachEnvironmentToSky(skyMesh) {
  const prevBeforeRender = skyMesh.onBeforeRender;
  skyMesh.onBeforeRender = function onSkyBeforeRender(renderer, scene) {
    setupEnvironment(scene, renderer);
    if (typeof prevBeforeRender === 'function') {
      prevBeforeRender.apply(this, arguments);
    }
  };
}
