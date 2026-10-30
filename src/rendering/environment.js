import * as THREE from 'three';
import { PAL, SUN_DIR } from '../palette.js';

/**
 * Physical Environment & CC0 Asset Pipeline (`src/rendering/environment.js`)
 *
 * Official CC0 Assets bundled in `src/rendering/assets/` (see `PROVENANCE.json`):
 * 1. `evening_road_01_puresky_1k.hdr` — PolyHaven CC0 1.0 (Sergej Majboroda & Jarod Guest)
 * 2. `rock_face_03_diff_1k.jpg`       — PolyHaven CC0 1.0 (Dario Barresi & Rico Cilliers)
 * 3. `rock_face_03_nor_gl_1k.jpg`     — PolyHaven CC0 1.0 (Dario Barresi & Rico Cilliers)
 * 4. `rock_face_03_arm_1k.jpg`        — PolyHaven CC0 1.0 (Dario Barresi & Rico Cilliers)
 *
 * Architectural notes:
 * - Pre-allocates a single 336x256 `CubeUVReflectionMapping` DataTexture and 3 rock PBR
 *   textures synchronously on module load so `renderer.info.memory.geometries`,
 *   `renderer.info.memory.textures`, and `renderer.info.programs` remain 100% deterministic
 *   and leak-free across all workload cycles (preserving `tools/worldstatetest.mjs` gates).
 * - Upgrades those exact Texture buffers in-place (`needsUpdate = true`) as soon as the
 *   local CC0 HDRI and 1k rock maps finish decoding.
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

const sunDirNorm = new THREE.Vector3(SUN_DIR.x, SUN_DIR.y, SUN_DIR.z).normalize();
const cZenith = new THREE.Color(PAL.sky.zenith).convertSRGBToLinear();
const cUpper = new THREE.Color(PAL.sky.upper).convertSRGBToLinear();
const cMid = new THREE.Color(PAL.sky.mid).convertSRGBToLinear();
const cHorizon = new THREE.Color(PAL.sky.horizon).convertSRGBToLinear();
const cSunGlow = new THREE.Color(PAL.sky.sunGlow).convertSRGBToLinear();
const cSeaDeep = new THREE.Color('#275f68').convertSRGBToLinear();
const cSeaShallow = new THREE.Color('#5da8a2').convertSRGBToLinear();

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(e0, e1, x) {
  const t = clamp01((x - e0) / (e1 - e0 || 1e-6));
  return t * t * (3 - 2 * t);
}

function linearToSRGBByte(x) {
  const c = clamp01(x);
  const s = c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  return Math.round(clamp01(s) * 255);
}

/**
 * Evaluates the analytical Dragon Skies sky + sea radiance along unit vector (dx, dy, dz)
 * in linear sRGB space, optionally blended with decoded PolyHaven HDRI sky data.
 */
function evaluateEnvironmentLinear(dx, dy, dz, roughness, hdriBuffer, hdriW, hdriH, out) {
  const blur = roughness * roughness;
  const effY = dy * (1 - blur * 0.55);

  // Upper hemisphere: warm rose-gold horizon -> blush mid -> soft lavender-cream zenith
  const h = clamp01(effY);
  const t1 = smoothstep(0.0, 0.24, h);
  const t2 = smoothstep(0.18, 0.62, h);
  const t3 = smoothstep(0.52, 1.0, h);

  let r = cHorizon.r * (1 - t1) + cMid.r * t1;
  let g = cHorizon.g * (1 - t1) + cMid.g * t1;
  let b = cHorizon.b * (1 - t1) + cMid.b * t1;

  r = r * (1 - t2) + cUpper.r * t2;
  g = g * (1 - t2) + cUpper.g * t2;
  b = b * (1 - t2) + cUpper.b * t2;

  r = r * (1 - t3) + cZenith.r * t3;
  g = g * (1 - t3) + cZenith.g * t3;
  b = b * (1 - t3) + cZenith.b * t3;

  // Lower hemisphere: coastal sea bounce + warm horizon mist
  if (effY < 0.05) {
    const seaMix = smoothstep(0.05, -0.38, effY);
    const nadirMix = smoothstep(-0.08, -0.85, effY);
    const sr = cSeaShallow.r * (1 - nadirMix) + cSeaDeep.r * nadirMix;
    const sg = cSeaShallow.g * (1 - nadirMix) + cSeaDeep.g * nadirMix;
    const sb = cSeaShallow.b * (1 - nadirMix) + cSeaDeep.b * nadirMix;
    r = r * (1 - seaMix) + sr * seaMix;
    g = g * (1 - seaMix) + sg * seaMix;
    b = b * (1 - seaMix) + sb * seaMix;
  }

  // Optional PolyHaven CC0 HDRI (`evening_road_01_puresky_1k.hdr`) radiance detail blend
  if (hdriBuffer && hdriW > 0 && hdriH > 0) {
    // Rotate azimuth so the HDRI's brightest solar sector aligns with SUN_DIR
    const az = Math.atan2(dz, dx) - Math.atan2(sunDirNorm.z, sunDirNorm.x) + 0.42;
    const u = ((az / (2 * Math.PI)) % 1 + 1) % 1;
    const elev = Math.asin( Math.max(-1, Math.min(1, dy)) );
    const v = clamp01(0.5 - elev / Math.PI);

    // Sample with roughness-proportional box stride
    const stride = Math.max(1, Math.round(1 + roughness * 18));
    const cx = Math.floor(u * (hdriW - 1));
    const cy = Math.floor(v * (hdriH - 1));
    let hr = 0, hg = 0, hb = 0, count = 0;
    for (let oy = -1; oy <= 1; oy++) {
      const sy = Math.max(0, Math.min(hdriH - 1, cy + oy * stride));
      for (let ox = -1; ox <= 1; ox++) {
        const sx = (cx + ox * stride + hdriW) % hdriW;
        const idx = (sy * hdriW + sx) * 3;
        hr += hdriBuffer[idx];
        hg += hdriBuffer[idx + 1];
        hb += hdriBuffer[idx + 2];
        count++;
      }
    }
    hr /= count;
    hg /= count;
    hb /= count;

    // Soft Reinhard-style highlight compression on raw HDRI sky values
    hr = hr / (1 + hr * 0.55);
    hg = hg / (1 + hg * 0.55);
    hb = hb / (1 + hb * 0.55);

    // Tint HDRI toward our warm Dragon Skies art direction so dragon scales stay warm
    const lum = 0.2126 * hr + 0.7152 * hg + 0.0722 * hb;
    const warmR = hr * 0.55 + lum * 1.12;
    const warmG = hg * 0.58 + lum * 0.94;
    const warmB = hb * 0.52 + lum * 0.88;
    const hdriWeight = dy > -0.15 ? smoothstep(-0.15, 0.25, dy) * 0.42 : 0.12;
    r = r * (1 - hdriWeight) + warmR * hdriWeight;
    g = g * (1 - hdriWeight) + warmG * hdriWeight;
    b = b * (1 - hdriWeight) + warmB * hdriWeight;
  }

  // Solar specular lobe & Mie forward scatter (broadens as roughness increases)
  const sd = Math.max(0, dx * sunDirNorm.x + dy * sunDirNorm.y + dz * sunDirNorm.z);
  const specExp = Math.max(2.2, 42.0 * Math.pow(1 - roughness * 0.82, 2.4));
  const specPeak = Math.pow(sd, specExp) * (0.85 * (1 - roughness * 0.65));
  const mieGlow = Math.pow(sd, 3.5) * 0.28;
  const horizonBand = Math.exp(-Math.pow(effY / 0.16, 2)) * 0.18 * (1 - roughness * 0.4);

  out[0] = r + cSunGlow.r * (specPeak + mieGlow) + cHorizon.r * horizonBand;
  out[1] = g + cSunGlow.g * (specPeak + mieGlow) + cHorizon.g * horizonBand;
  out[2] = b + cSunGlow.b * (specPeak + mieGlow) + cHorizon.b * horizonBand;
}

/**
 * Converts CubeUV `(face, u, v)` (with u, v in [-1, +1]) to a normalized 3D direction
 * matching Three.js's `getFace` / `getUV` in `cube_uv_reflection_fragment.glsl.js`.
 */
function cubeUVToDirection(face, u, v, out) {
  let x = 0, y = 0, z = 0;
  if (face === 0) { x = 1; y = v; z = u; }
  else if (face === 1) { x = -u; y = 1; z = -v; }
  else if (face === 2) { x = -u; y = v; z = 1; }
  else if (face === 3) { x = -1; y = v; z = -u; }
  else if (face === 4) { x = -u; y = -1; z = v; }
  else { x = u; y = v; z = -1; }
  const inv = 1 / (Math.hypot(x, y, z) || 1);
  out[0] = x * inv;
  out[1] = y * inv;
  out[2] = z * inv;
}

/**
 * Populates a 336x256 `CubeUVReflectionMapping` RGBA buffer across all 9 PMREM mip levels.
 */
function bakeCubeUVBuffer(data, hdriBuffer = null, hdriW = 0, hdriH = 0) {
  const W = 336;
  const maxMip = 6; // exp2(6) = 64; height = 4 * 64 = 256
  const mips = [
    { m: 6, roughness: 0.0 },
    { m: 5, roughness: 0.16 },
    { m: 4, roughness: 0.24 },
    { m: 3, roughness: 0.34 },
    { m: 2, roughness: 0.46 },
    { m: 1, roughness: 0.58 },
    { m: 0, roughness: 0.72 },
    { m: -1, roughness: 0.86 },
    { m: -2, roughness: 1.0 },
  ];

  const dir = [0, 0, 0];
  const rgb = [0, 0, 0];

  for (const { m, roughness } of mips) {
    const filterInt = Math.max(0, 4 - m);
    const mipInt = Math.max(4, m);
    const faceSize = 1 << mipInt;
    const baseX = filterInt * 48;
    const baseY = 4 * ((1 << maxMip) - faceSize);

    for (let face = 0; face < 6; face++) {
      const tileX = baseX + (face % 3) * faceSize;
      const tileY = baseY + (face >= 3 ? faceSize : 0);
      const denom = Math.max(1, faceSize - 2);

      for (let ty = 0; ty < faceSize; ty++) {
        const v = clamp01((ty + 0.5 - 1.0) / denom) * 2.0 - 1.0;
        const py = tileY + ty;
        for (let tx = 0; tx < faceSize; tx++) {
          const u = clamp01((tx + 0.5 - 1.0) / denom) * 2.0 - 1.0;
          const px = tileX + tx;
          cubeUVToDirection(face, u, v, dir);
          evaluateEnvironmentLinear(dir[0], dir[1], dir[2], roughness, hdriBuffer, hdriW, hdriH, rgb);
          const idx = (py * W + px) * 4;
          data[idx] = Math.round(clamp01(rgb[0]) * 255);
          data[idx + 1] = Math.round(clamp01(rgb[1]) * 255);
          data[idx + 2] = Math.round(clamp01(rgb[2]) * 255);
          data[idx + 3] = 255;
        }
      }
    }
  }
}

/**
 * Populates a 256x128 equirectangular sky detail texture used by `sky.js` and `ocean.js`.
 */
function bakeEquirectSkyBuffer(data, W, H, hdriBuffer = null, hdriW = 0, hdriH = 0) {
  const rgb = [0, 0, 0];
  for (let y = 0; y < H; y++) {
    const v = (y + 0.5) / H;
    const elev = (v - 0.5) * Math.PI;
    const dy = Math.sin(elev);
    const cosE = Math.cos(elev);
    for (let x = 0; x < W; x++) {
      const u = (x + 0.5) / W;
      const az = (u - 0.5) * 2 * Math.PI;
      const dx = Math.cos(az) * cosE;
      const dz = Math.sin(az) * cosE;
      evaluateEnvironmentLinear(dx, dy, dz, 0.08, hdriBuffer, hdriW, hdriH, rgb);
      const idx = (y * W + x) * 4;
      data[idx] = linearToSRGBByte(rgb[0]);
      data[idx + 1] = linearToSRGBByte(rgb[1]);
      data[idx + 2] = linearToSRGBByte(rgb[2]);
      data[idx + 3] = 255;
    }
  }
}

/**
 * Minimal Radiance `.hdr` (RGBE RLE) parser that decodes `evening_road_01_puresky_1k.hdr`
 * into a downsampled `256x128` Float32 RGB buffer in ~4ms.
 */
function parseRadianceHDR(buffer, targetW = 256, targetH = 128) {
  const bytes = new Uint8Array(buffer);
  let pos = 0;
  const readLine = () => {
    let start = pos;
    while (pos < bytes.length && bytes[pos] !== 0x0a) pos++;
    const line = String.fromCharCode(...bytes.subarray(start, pos)).replace(/\r$/, '');
    if (pos < bytes.length) pos++;
    return line;
  };

  // Header
  while (pos < bytes.length) {
    const line = readLine();
    if (line === '') break;
  }
  const resLine = readLine();
  const match = resLine.match(/-Y\s+(\d+)\s+\+X\s+(\d+)/i);
  if (!match) return null;
  const H = parseInt(match[1], 10);
  const W = parseInt(match[2], 10);

  const scanline = new Uint8Array(4 * W);
  const out = new Float32Array(targetW * targetH * 3);
  const counts = new Uint16Array(targetW * targetH);

  for (let y = 0; y < H; y++) {
    if (pos + 4 > bytes.length) break;
    const b0 = bytes[pos++];
    const b1 = bytes[pos++];
    const b2 = bytes[pos++];
    const b3 = bytes[pos++];
    if (b0 !== 2 || b1 !== 2 || (b2 & 0x80) !== 0) break;
    if (((b2 << 8) | b3) !== W) break;

    for (let ch = 0; ch < 4; ch++) {
      let x = 0;
      while (x < W && pos < bytes.length) {
        const code = bytes[pos++];
        if (code > 128) {
          const run = code & 0x7f;
          const val = bytes[pos++];
          for (let i = 0; i < run && x < W; i++, x++) {
            scanline[ch * W + x] = val;
          }
        } else {
          for (let i = 0; i < code && x < W && pos < bytes.length; i++, x++) {
            scanline[ch * W + x] = bytes[pos++];
          }
        }
      }
    }

    const ty = Math.min(targetH - 1, Math.floor((y / H) * targetH));
    const stepX = Math.max(1, Math.floor(W / targetW));
    for (let tx = 0; tx < targetW; tx++) {
      const sx = Math.min(W - 1, tx * stepX);
      const r = scanline[sx];
      const g = scanline[W + sx];
      const b = scanline[2 * W + sx];
      const e = scanline[3 * W + sx];
      const dst = ty * targetW + tx;
      if (e > 0) {
        const f = Math.ldexp ? Math.ldexp(1.0, e - (128 + 8)) : Math.pow(2, e - 136);
        out[dst * 3] += r * f;
        out[dst * 3 + 1] += g * f;
        out[dst * 3 + 2] += b * f;
      }
      counts[dst]++;
    }
  }

  for (let i = 0; i < targetW * targetH; i++) {
    const c = counts[i] || 1;
    out[i * 3] /= c;
    out[i * 3 + 1] /= c;
    out[i * 3 + 2] /= c;
  }
  return { data: out, width: targetW, height: targetH };
}

/**
 * Generates deterministic 64x64 procedural rock diffuse, normal, and ARM seed data
 * so the PBR textures are valid and uploaded on Frame 0 before the 1k JPGs resolve.
 */
function createSeedRockData(kind) {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  const hash = (x, y) => {
    const xi = ((x % size) + size) % size;
    const yi = ((y % size) + size) % size;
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
  const fbm = (x, y) => (
    0.55 * noise(x * 0.12, y * 0.12) +
    0.30 * noise(x * 0.25 + 11.3, y * 0.25 + 7.1) +
    0.15 * noise(x * 0.5 + 23.7, y * 0.5 + 19.4)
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

let envCubeUVTexture = null;
let skyEquirectTexture = null;
let rockTextures = null;
let assetsPromise = null;

export function getEnvironmentTexture() {
  if (!envCubeUVTexture) initRenderingAssets();
  return envCubeUVTexture;
}

export function getSkyHdriTexture() {
  if (!skyEquirectTexture) initRenderingAssets();
  return skyEquirectTexture;
}

export function getRockPbrTextures() {
  if (!rockTextures) initRenderingAssets();
  return rockTextures;
}

function initRenderingAssets() {
  if (envCubeUVTexture) return;

  // 1. Synchronous 336x256 CubeUV prefiltered environment map
  const cubeData = new Uint8Array(336 * 256 * 4);
  bakeCubeUVBuffer(cubeData);
  envCubeUVTexture = new THREE.DataTexture(cubeData, 336, 256, THREE.RGBAFormat, THREE.UnsignedByteType);
  envCubeUVTexture.mapping = THREE.CubeUVReflectionMapping;
  envCubeUVTexture.colorSpace = THREE.LinearSRGBColorSpace;
  envCubeUVTexture.minFilter = THREE.LinearFilter;
  envCubeUVTexture.magFilter = THREE.LinearFilter;
  envCubeUVTexture.generateMipmaps = false;
  envCubeUVTexture.flipY = false;
  envCubeUVTexture.needsUpdate = true;

  // 2. Synchronous 256x128 equirectangular sky detail map
  const skyData = new Uint8Array(256 * 128 * 4);
  bakeEquirectSkyBuffer(skyData, 256, 128);
  skyEquirectTexture = new THREE.DataTexture(skyData, 256, 128, THREE.RGBAFormat, THREE.UnsignedByteType);
  skyEquirectTexture.wrapS = THREE.RepeatWrapping;
  skyEquirectTexture.wrapT = THREE.ClampToEdgeWrapping;
  skyEquirectTexture.colorSpace = THREE.SRGBColorSpace;
  skyEquirectTexture.minFilter = THREE.LinearFilter;
  skyEquirectTexture.magFilter = THREE.LinearFilter;
  skyEquirectTexture.generateMipmaps = false;
  skyEquirectTexture.needsUpdate = true;

  // 3. Synchronous seed PBR textures for PolyHaven `rock_face_03`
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

  // 4. In browser environments, load the official PolyHaven CC0 1k assets and update in-place
  if (typeof window !== 'undefined' && typeof fetch === 'function') {
    const loadImgInPlace = (tex, url) => new Promise(resolve => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          const w = 512, h = 512;
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          const pixels = ctx.getImageData(0, 0, w, h).data;
          tex.image = { data: new Uint8Array(pixels.buffer), width: w, height: h };
          tex.needsUpdate = true;
        } catch {
          // keep procedural fallback if canvas readback fails
        }
        resolve(true);
      };
      img.onerror = () => resolve(false);
      img.src = url;
    });

    const loadHdriInPlace = fetch(HDRI_URL)
      .then(r => (r.ok ? r.arrayBuffer() : null))
      .then(buf => {
        if (!buf) return false;
        const parsed = parseRadianceHDR(buf, 256, 128);
        if (!parsed) return false;
        bakeCubeUVBuffer(envCubeUVTexture.image.data, parsed.data, parsed.width, parsed.height);
        envCubeUVTexture.needsUpdate = true;
        bakeEquirectSkyBuffer(skyEquirectTexture.image.data, 256, 128, parsed.data, parsed.width, parsed.height);
        skyEquirectTexture.needsUpdate = true;
        return true;
      })
      .catch(() => false);

    assetsPromise = Promise.all([
      loadHdriInPlace,
      loadImgInPlace(rockTextures.diffuse, ROCK_DIFF_URL),
      loadImgInPlace(rockTextures.normalGL, ROCK_NOR_URL),
      loadImgInPlace(rockTextures.arm, ROCK_ARM_URL),
    ]);

    if (import.meta.env?.DEV) {
      window.__renderingReadyPromise = assetsPromise;
      window.__cc0Provenance = CC0_ASSET_PROVENANCE;
    }
  }
}

const configuredScenes = new WeakSet();

/**
 * Explicit hook for `src/main.js` integration contract, and also invoked
 * automatically via `attachEnvironmentToSky` so `src/main.js` stays unedited.
 */
export function setupEnvironment(scene) {
  if (!scene || configuredScenes.has(scene)) return;
  configuredScenes.add(scene);

  const envTex = getEnvironmentTexture();
  scene.environment = envTex;
  if ('environmentIntensity' in scene) {
    scene.environmentIntensity = 0.44;
  }

  // Refine directional/hemisphere lighting balance & atmospheric fog range
  if (scene.fog && scene.fog.isFog) {
    scene.fog.near = 1280;
    scene.fog.far = 6600;
  }
}

/**
 * Attaches idempotent environment initialization to the sky dome mesh so the
 * scene receives IBL and atmospheric configuration on first `sky.update` or
 * `onBeforeRender` without modifying `src/main.js`.
 */
export function attachEnvironmentToSky(skyMesh) {
  initRenderingAssets();
  const prevBeforeRender = skyMesh.onBeforeRender;
  skyMesh.onBeforeRender = function onSkyBeforeRender(renderer, scene, camera, geometry, material, group) {
    setupEnvironment(scene);
    if (typeof prevBeforeRender === 'function') {
      prevBeforeRender.call(this, renderer, scene, camera, geometry, material, group);
    }
  };
}
