import * as THREE from 'three';
import { PAL, toLinearVec3 } from '../palette.js';
import { getRockPbrTextures, getSkyHdriTexture } from '../rendering/environment.js';

/**
 * Stylised ocean.
 *
 * Long swells are displaced in the vertex shader (wavelengths stay well above
 * the mesh cell size, so nothing aliases). All the fine detail — glitter, chop,
 * foam — happens per pixel in the fragment shader, faded out with distance so
 * the far water melts into the sky.
 */
export function createOcean({ size = 5200, segments = 420, sunDir, center = new THREE.Vector3() } = {}) {
  const bankTextures = getRockPbrTextures();
  const uniforms = {
    uBankTexture: { value: bankTextures.diffuse },
    uRippleNormal: { value: bankTextures.normalGL },
    uSkyEnvMap: { value: getSkyHdriTexture() },
    uSkyLow: { value: new THREE.Vector3(...toLinearVec3(PAL.sky.low)) },
    uSkyMid: { value: new THREE.Vector3(...toLinearVec3(PAL.sky.mid)) },
    uTime: { value: 0 },
    uDeep: { value: new THREE.Vector3(...toLinearVec3(PAL.ocean.deep)) },
    uMid: { value: new THREE.Vector3(...toLinearVec3(PAL.ocean.mid)) },
    uShallow: { value: new THREE.Vector3(...toLinearVec3(PAL.ocean.shallow)) },
    uFoam: { value: new THREE.Vector3(...toLinearVec3(PAL.ocean.foam)) },
    uGlint: { value: new THREE.Vector3(...toLinearVec3(PAL.ocean.glint)) },
    uHaze: { value: new THREE.Vector3(...toLinearVec3(PAL.sky.horizon)) },
    uSeaHaze: { value: new THREE.Vector3(...toLinearVec3(PAL.sky.sea)) },
    uSunDir: { value: sunDir.clone().normalize() },
    uWaves: { value: 1.0 },
    uNearFade: { value: 1.0 },
    uGround: { value: null },
    uGroundBounds: { value: new THREE.Vector4() },
    uGroundSize: { value: 1 },
    uHasGround: { value: 0 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.DoubleSide,
    fog: false,
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uWaves;
      varying vec3 vWorld;
      varying vec3 vNormal;
      varying float vCrest;
      varying float vDist;

      const int NW = 6;

      float waveSum(vec2 p, float t, float dcam, out vec2 grad) {
        vec2 dirs[NW];
        dirs[0] = normalize(vec2( 0.92,  0.38));
        dirs[1] = normalize(vec2( 0.68, -0.73));
        dirs[2] = normalize(vec2( 0.10,  1.00));
        dirs[3] = normalize(vec2(-0.66,  0.75));
        dirs[4] = normalize(vec2( 0.42,  0.90));
        dirs[5] = normalize(vec2( 0.99, -0.12));
        float lens[NW]; lens[0]=610.0; lens[1]=370.0; lens[2]=228.0; lens[3]=146.0; lens[4]=92.0; lens[5]=58.0;
        float amps[NW]; amps[0]=1.75;  amps[1]=1.25;  amps[2]=0.90;  amps[3]=0.60;  amps[4]=0.38;  amps[5]=0.22;
        float spds[NW]; spds[0]=0.62;  spds[1]=0.70;  spds[2]=0.78;  spds[3]=0.88;  spds[4]=1.00;  spds[5]=1.15;

        float h = 0.0;
        grad = vec2(0.0);
        for (int i = 0; i < NW; i++) {
          // short swells fade away with distance: keeps the horizon clean
          float fade = 1.0 - smoothstep(lens[i] * 2.0, lens[i] * 9.0, dcam);
          float k = 6.2831853 / lens[i];
          float ph = dot(p, dirs[i]) * k + t * spds[i] * k * 3.0;
          float s = sin(ph);
          float c = cos(ph);
          float sharp = s * (0.88 + 0.12 * s * s);
          float ds = c * (0.88 + 0.36 * s * s);
          float a = amps[i] * fade;
          h += a * sharp;
          grad += dirs[i] * (k * a * ds);
        }
        return h;
      }

      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vec2 p = wp.xz;
        float dcam = length((viewMatrix * wp).xyz);
        vec2 grad;
        float h = waveSum(p, uTime, dcam, grad) * uWaves;

        vec3 pos = wp.xyz;
        pos.y += h;

        vWorld = pos;
        vNormal = normalize(vec3(-grad.x, 1.0, -grad.y));
        vCrest = h;
        vDist = dcam;
        gl_Position = projectionMatrix * viewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec3 vWorld;
      varying vec3 vNormal;
      varying float vCrest;
      varying float vDist;
      uniform vec3 uDeep, uMid, uShallow, uFoam, uGlint, uHaze, uSeaHaze, uSunDir;
      uniform float uTime;
      uniform sampler2D uGround;
      uniform sampler2D uBankTexture;
      uniform sampler2D uRippleNormal;
      uniform sampler2D uSkyEnvMap;
      uniform vec3 uSkyLow, uSkyMid;
      uniform vec4 uGroundBounds;
      uniform float uGroundSize, uHasGround;

      float hash(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1,0)), f.x),
                   mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
      }
      float fbm(vec2 p) {
        float a = 0.5, s = 0.0;
        for (int i = 0; i < 3; i++) { s += a * noise(p); p *= 2.07; a *= 0.5; }
        return s;
      }

      void main() {
        vec3 toCam = cameraPosition - vWorld;
        float dist = length(toCam);
        vec3 V = normalize(toCam);
        vec3 N = normalize(vNormal);
        float nearFade = 1.0 - smoothstep(300.0, 1500.0, dist);
        // The same bounded cove as the mineral bank. No global ocean flattening.
        float study = 1.0 - smoothstep(0.55, 1.0,
          length((vWorld.xz - vec2(-490.0, 350.0)) / vec2(180.0, 170.0)));

        // ---- per-pixel chop: two scrolling noise layers tilt the surface
        float chop = 0.0;
        if (nearFade > 0.001) {
          vec2 uv = vWorld.xz;
          float t = uTime;
          float n1 = noise(uv * 0.32 + vec2(t * 0.30, t * 0.18)) - 0.5;
          float n2 = noise(uv * 0.11 - vec2(t * 0.16, t * 0.10)) - 0.5;
          // Meter-scale ripples tilt water, not sub-meter white static.
          vec2 slope = vec2(n1 * 0.32, n2 * 0.30) * nearFade;
          N = normalize(N + vec3(slope.x, 0.0, slope.y));
          chop = n1 * 0.5 + n2 * 0.3;
        }
        // Advect the shared licensed normal detail along the swell direction.
        // Anisotropic projection breaks regular rows; footprint filters detail.
        vec2 p = vWorld.xz;
        float rippleFilter = 1.0 - smoothstep(0.5, 2.5,
          max(length(dFdx(p)), length(dFdy(p))));
        vec2 flowUv = vec2(dot(p, vec2(0.92, 0.38)) * 0.035,
          dot(p, vec2(-0.38, 0.92)) * 0.012) - vec2(uTime * 0.012, uTime * 0.004);
        // Rock micrograin is not water glitter. Reuse only its low-pass field.
        vec2 rippleSlope = (texture2D(uRippleNormal, flowUv, 2.0).xy * 2.0 - 1.0) * 0.18;
        rippleSlope = vec2(0.92, 0.38) * rippleSlope.x + vec2(-0.38, 0.92) * rippleSlope.y;
        vec3 waterNormal = normalize(vNormal + vec3(rippleSlope.x, 0.0, rippleSlope.y) * rippleFilter);
        N = normalize(mix(N, waterNormal, study));

        // ---- body colour: swells offshore; actual heightfield depth at shore
        float swellN = fbm(vWorld.xz * 0.0085 + vec2(uTime * 0.015, -uTime * 0.012));
        vec2 groundUv = (vWorld.xz - uGroundBounds.xy) / max(uGroundBounds.zw, vec2(1.0));
        float inMap = step(0.0, groundUv.x) * step(groundUv.x, 1.0)
          * step(0.0, groundUv.y) * step(groundUv.y, 1.0) * uHasGround;
        vec2 heightRG = texture2D(uGround, (clamp(groundUv, 0.0, 1.0)
          * (uGroundSize - 1.0) + 0.5) / uGroundSize).rg;
        float groundY = dot(heightRG, vec2(65280.0, 255.0)) / 65535.0 * 320.0 - 32.0;
        float depth = max(0.0, vWorld.y - groundY);
        float coast = (1.0 - smoothstep(1.5, 17.0, depth)) * inMap;
        float crestMod = vCrest + (swellN - 0.48) * 1.35 + chop * 0.35;
        vec3 col = mix(uDeep, uMid, smoothstep(-1.75, 0.85, crestMod));
        float shallowMix = smoothstep(0.78, 2.25, crestMod) * 0.26;
        col = mix(col, uShallow, clamp(shallowMix, 0.0, 0.72));
        // Muted green shallows and a dark wet contact, never a white skirt.
        // Modulation stays low contrast; no repeating distance/height bands.
        col = mix(col, uShallow * vec3(0.61, 0.77, 0.73), coast * 0.58);
        float contact = (1.0 - smoothstep(0.25, 2.4, depth)) * inMap;
        col *= 1.0 - contact * 0.22;
        float fres = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.2);
        col = mix(col, uSeaHaze, fres * 0.55);
        // One optical response from wet mineral toe to deeper cove water.
        // This is single-pass bottom colour/absorption, not scene refraction.
        vec2 bottomUv = vec2(p.x * 0.65 + p.y * 0.76,
          groundY * 0.90 + p.y * 0.26 - p.x * 0.30) / 12.0;
        float mineral = dot(texture2D(uBankTexture, bottomUv).rgb, vec3(0.299, 0.587, 0.114));
        vec3 bottom = vec3(0.34, 0.29, 0.22) * (0.70 + mineral * 1.40) * 0.50;
        float nv = clamp(dot(N, V), 0.0, 1.0);
        vec3 transmission = exp(-vec3(0.38, 0.16, 0.11) * depth / max(nv, 0.30));
        vec3 body = mix(uDeep, uMid, 0.32);
        vec3 absorbed = bottom * transmission + body * (vec3(1.0) - transmission);
        vec3 R = reflect(-V, N);
        vec3 reflected = mix(uHaze, uSkyLow, smoothstep(0.0, 0.17, R.y));
        reflected = mix(reflected, uSkyMid, smoothstep(0.11, 0.44, R.y));
        vec2 skyUv = vec2(fract(atan(R.z, R.x) * 0.15915494 + 0.5),
          clamp(0.5 - asin(clamp(R.y, -1.0, 1.0)) * 0.31830988, 0.02, 0.98));
        float skyLum = dot(texture2D(uSkyEnvMap, skyUv).rgb, vec3(0.2126, 0.7152, 0.0722));
        reflected *= 0.82 + 0.36 * skyLum / (skyLum + 0.35);
        float waterFresnel = 0.02 + 0.98 * pow(1.0 - nv, 5.0);
        vec3 coveColor = mix(absorbed, reflected, waterFresnel);
        col = mix(col, coveColor, study * inMap);

        // ---- sun glitter: tight specular, broken up by the chop
        vec3 H = normalize(normalize(uSunDir) + V);
        float ndh = max(dot(N, H), 0.0);
        float spec = pow(ndh, mix(260.0, 150.0, study));
        float sparkle = smoothstep(-0.10, 0.30, chop);
        col += uGlint * spec * (0.5 + 2.2 * sparkle) * (1.0 - study) * (1.0 - coast * 0.72);
        col += uGlint * pow(ndh, 22.0) * 0.05 * (1.0 - study);

        // ---- foam: only on real crests, thin and streaky
        float fn = fbm(vWorld.xz * 0.16 + vec2(uTime * 0.16, -uTime * 0.11));
        float crest = smoothstep(2.35, 3.6, vCrest + fn * 1.15 - 0.5);
        crest *= smoothstep(0.25, 0.6, fn + 0.2);
        // Elevation alone made broad white pools. In the cove require a
        // steep, elevated crest, broken along its wave front, not a foam skirt.
        float breaking = smoothstep(0.035, 0.075, length(vNormal.xz))
          * smoothstep(2.8, 3.8, vCrest) * smoothstep(0.48, 0.70, fn);
        crest = mix(crest, breaking * 0.35, study);
        // White belongs to coherent elevated wave crests, not every ripple.
        col = mix(col, uFoam, crest * 0.55 * (1.0 - coast * 0.85));

        // ---- haze into the horizon
        col = mix(col, uSeaHaze, smoothstep(900.0, 2400.0, dist) * 0.55);
        col = mix(col, uHaze, smoothstep(1500.0, 3400.0, dist) * 0.95);

        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });

  const geo = new THREE.PlaneGeometry(size, size, segments, segments);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.position.copy(center);
  mesh.name = 'ocean';
  // Map and ocean are assembled independently. Bind the scene-owned ground
  // once, on first render, rather than duplicating terrain generation.
  mesh.onBeforeRender = (_renderer, scene) => {
    uniforms.uSkyEnvMap.value = getSkyHdriTexture();
    if (uniforms.uHasGround.value) return;
    const shore = scene.getObjectByName('terrain')?.userData.shore;
    if (!shore) return;
    uniforms.uGround.value = shore.texture;
    uniforms.uGroundBounds.value.copy(shore.bounds);
    uniforms.uGroundSize.value = shore.texture.image.width;
    uniforms.uHasGround.value = 1;
  };

  const cell = size / segments;
  let sx = null, sz = null;

  return {
    mesh,
    uniforms,
    /** keeps the wave field continuous by snapping the plane to its own grid */
    update(dt, camera) {
      uniforms.uTime.value += dt;
      const x = Math.round(camera.position.x / cell) * cell;
      const z = Math.round(camera.position.z / cell) * cell;
      if (sx === null || sx !== x || sz !== z) {
        sx = x; sz = z;
        mesh.position.set(x, 0, z);
      }
    },
    setSunDir(v) {
      uniforms.uSunDir.value.copy(v).normalize();
    },
  };
}
