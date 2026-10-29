import * as THREE from 'three';
import { PAL, toLinearVec3 } from '../palette.js';

/**
 * Painterly sky dome.
 * A vertical ramp (mint at the sea, cream at the horizon, pink and lilac above)
 * plus a broad warm sun bloom and a soft haze band that the ocean fades into.
 */
export function createSky({ sunDir = new THREE.Vector3(-0.45, 0.16, -0.85) } = {}) {
  const uniforms = {
    uZenith: { value: new THREE.Vector3(...toLinearVec3(PAL.sky.zenith)) },
    uUpper: { value: new THREE.Vector3(...toLinearVec3(PAL.sky.upper)) },
    uMid: { value: new THREE.Vector3(...toLinearVec3(PAL.sky.mid)) },
    uLow: { value: new THREE.Vector3(...toLinearVec3(PAL.sky.low)) },
    uHorizon: { value: new THREE.Vector3(...toLinearVec3(PAL.sky.horizon)) },
    uSea: { value: new THREE.Vector3(...toLinearVec3(PAL.sky.sea)) },
    uSunCol: { value: new THREE.Vector3(...toLinearVec3(PAL.sky.sunGlow)) },
    uSunDir: { value: sunDir.clone().normalize() },
    uTime: { value: 0 },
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
      uniform float uTime;

      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;

        // vertical ramp --------------------------------------------------
        vec3 col = mix(uSea, uHorizon, smoothstep(-0.10, 0.015, h));
        col = mix(col, uLow,     smoothstep(0.00, 0.16, h));
        col = mix(col, uMid,     smoothstep(0.10, 0.42, h));
        col = mix(col, uUpper,   smoothstep(0.34, 0.72, h));
        col = mix(col, uZenith,  smoothstep(0.65, 1.0,  h));

        // warm sun bloom low on the horizon, behind the dragon
        float sd = max(dot(d, normalize(uSunDir)), 0.0);
        col += uSunCol * pow(sd, 6.0) * 0.55;
        col += uSunCol * pow(sd, 1.6) * 0.10;
        col += uSunCol * pow(sd, 24.0) * 0.9;

        // gentle horizontal banding so the ramp never looks like a gradient tool
        float bands = sin(h * 26.0 + sin(d.x * 3.0) * 1.2) * 0.5 + 0.5;
        col *= 1.0 + (bands - 0.5) * 0.014;

        // a hint of atmosphere shimmer
        col += uMid * 0.02 * sin(d.x * 8.0 + uTime * 0.05);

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

  return {
    mesh,
    uniforms,
    update(dt, camera) {
      uniforms.uTime.value += dt;
      mesh.position.copy(camera.position);
    },
    setSunDir(v) {
      uniforms.uSunDir.value.copy(v).normalize();
    },
  };
}
