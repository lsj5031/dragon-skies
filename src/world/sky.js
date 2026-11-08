import * as THREE from 'three';
import { PAL, toLinearVec3 } from '../palette.js';
import { attachEnvironmentToSky, getSkyHdriTexture } from '../rendering/environment.js';

/**
 * Physically-grounded painterly sky dome backed by PolyHaven CC0
 * `evening_road_01_puresky_1k.hdr` radiance detail, Rayleigh/Mie horizon
 * optical depth, and soft solar highlight compression while preserving the
 * warm Dragon Skies horizon/blush palette.
 */
export function createSky({ sunDir = new THREE.Vector3(-0.45, 0.16, -0.85) } = {}) {
  const skyEnvTex = getSkyHdriTexture();
  const uniforms = {
    uZenith: { value: new THREE.Vector3(...toLinearVec3(PAL.sky.zenith)) },
    uUpper: { value: new THREE.Vector3(...toLinearVec3(PAL.sky.upper)) },
    uMid: { value: new THREE.Vector3(...toLinearVec3(PAL.sky.mid)) },
    uLow: { value: new THREE.Vector3(...toLinearVec3(PAL.sky.low)) },
    uHorizon: { value: new THREE.Vector3(...toLinearVec3(PAL.sky.horizon)) },
    uSea: { value: new THREE.Vector3(...toLinearVec3(PAL.sky.sea)) },
    uSunCol: { value: new THREE.Vector3(...toLinearVec3(PAL.sky.sunGlow)) },
    uSunDir: { value: sunDir.clone().normalize() },
    uSkyEnvMap: { value: skyEnvTex },
    uTime: { value: 0 },
    uMist: { value: 0.6 },
    uMistCol: { value: new THREE.Vector3(0.62, 0.73, 0.80) },
    uMistTime: { value: 0 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec3 vDir;
      uniform vec3 uZenith, uUpper, uMid, uLow, uHorizon, uSea, uSunCol, uSunDir;
      uniform sampler2D uSkyEnvMap;
      uniform float uTime;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float valueNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        vec3 d = normalize(vDir);
        vec3 sDir = normalize(uSunDir);
        float h = d.y;

        // Vertical atmospheric gradient (warm rose-cream horizon to soft lilac zenith)
        vec3 col = mix(uSea, uHorizon, smoothstep(-0.12, 0.012, h));
        col = mix(col, uLow,     smoothstep(0.00, 0.17, h));
        col = mix(col, uMid,     smoothstep(0.11, 0.44, h));
        col = mix(col, uUpper,   smoothstep(0.36, 0.74, h));
        col = mix(col, uZenith,  smoothstep(0.66, 1.0,  h));

        // Sample PolyHaven CC0 evening_road_01_puresky equirectangular sky detail.
        // uSkyEnvMap is linear data (RGBELoader half-float HDRI or the linear
        // procedural fallback), so no sRGB decode happens here.
        float az = atan(d.z, d.x);
        float u = fract(az * 0.15915494 + 0.5);
        float v = clamp(0.5 - asin(clamp(h, -1.0, 1.0)) * 0.31830988, 0.02, 0.98);
        vec3 skySample = texture2D(uSkyEnvMap, vec2(u, v)).rgb;
        float hdriLum = dot(skySample, vec3(0.2126, 0.7152, 0.0722));
        // Soft HDR range compression so bright cloud detail varies, not clips.
        float lumN = clamp(hdriLum / (hdriLum + 0.35), 0.0, 1.0);
        // Modulate upper/mid sky with real HDRI cloud-veil luminance variation
        float veilMask = smoothstep(-0.02, 0.18, h) * (1.0 - smoothstep(0.68, 0.96, h));
        col = mix(col, col * (0.86 + 0.30 * clamp(lumN * 2.0, 0.5, 1.45)), veilMask * 0.48);

        // High-altitude cirrus streaks projected onto the upper sky dome
        if (h > 0.03) {
          vec2 skyPlane = d.xz / (h + 0.22) * 2.4 + vec2(uTime * 0.0025, -uTime * 0.0012);
          float c1 = valueNoise(skyPlane * vec2(1.8, 3.6));
          float c2 = valueNoise(skyPlane * vec2(4.2, 7.5) + vec2(c1 * 1.4, -c1 * 0.9));
          float cirrus = smoothstep(0.54, 0.86, c1 * 0.62 + c2 * 0.38) * smoothstep(0.04, 0.26, h) * (1.0 - smoothstep(0.58, 0.92, h));
          float sdCirrus = max(dot(d, sDir), 0.0);
          vec3 cirrusCol = mix(uHorizon * 1.06, uSunCol * 1.12, pow(sdCirrus, 2.2));
          col = mix(col, cirrusCol, cirrus * 0.22);
        }

        // Physical Mie / Rayleigh solar phase function with controlled highlight roll-off
        float sd = max(dot(d, sDir), 0.0);
        float horizonOptical = exp(-abs(h - 0.03) * 7.5);
        vec3 warmScatter = mix(uHorizon, uSunCol, 0.65);
        col += warmScatter * (pow(sd, 2.2) * 0.14 + horizonOptical * pow(sd, 1.4) * 0.12);
        col += uSunCol * pow(sd, 8.0) * 0.38;
        col += uSunCol * pow(sd, 36.0) * 0.48;
        col += vec3(1.0, 0.96, 0.88) * smoothstep(0.9965, 0.9996, sd) * 0.42;

        // Soft filmic shoulder compression on extreme solar peak to avoid hard RGB clipping
        col = col / (vec3(1.0) + max(col - vec3(0.78), vec3(0.0)) * 0.52);

        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), mat);
  mesh.scale.setScalar(6000);
  mesh.frustumCulled = false;
  mesh.renderOrder = -100;
  mesh.name = 'sky';
  attachEnvironmentToSky(mesh);

  // Distant mist bank: a 2.6 km camera-following cylinder, so the far sea and
  // the sky part at the horizon instead of meeting cream on cream (passes 134
  // and 135 both bound but had no visible band to paint). A soft vertical band
  // with two noise octaves; inert at uMist 0 so the A/B baseline is clean.
  const mistMat = new THREE.ShaderMaterial({
    uniforms: {
      uMist: uniforms.uMist,
      uMistCol: uniforms.uMistCol,
      uMistTime: uniforms.uMistTime,
    },
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */ `
      varying float vH;
      varying float vAng;
      void main() {
        vH = position.y / 340.0 + 0.5;
        vAng = atan(position.z, position.x);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying float vH;
      varying float vAng;
      uniform vec3 uMistCol;
      uniform float uMist;
      uniform float uMistTime;
      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }
      void main() {
        float band = smoothstep(0.0, 0.22, vH) * (1.0 - smoothstep(0.45, 1.0, vH));
        float n = vnoise(vec2(vAng * 7.0 + uMistTime, vH * 3.0)) * 0.65
                + vnoise(vec2(vAng * 17.0 - uMistTime * 1.7, vH * 7.0)) * 0.35;
        gl_FragColor = vec4(uMistCol, band * (0.55 + 0.45 * n) * uMist);
        #include <colorspace_fragment>
      }
    `,
  });
  const mist = new THREE.Mesh(new THREE.CylinderGeometry(2600, 2600, 340, 96, 1, true), mistMat);
  mist.name = 'mist';
  mist.frustumCulled = false;

  return {
    mesh,
    mist,
    uniforms,
    update(dt, camera) {
      // Swap in the settled CC0 HDRI sky sample once async loading resolves
      // (initial value is the deterministic procedural fallback).
      const settled = getSkyHdriTexture();
      if (settled && uniforms.uSkyEnvMap.value !== settled) {
        uniforms.uSkyEnvMap.value = settled;
      }
      uniforms.uTime.value += dt;
      mesh.position.copy(camera.position);
      mist.position.set(camera.position.x, 0, camera.position.z);
      uniforms.uMistTime.value += dt * 0.015;
    },
    setSunDir(v) {
      uniforms.uSunDir.value.copy(v).normalize();
    },
  };
}
