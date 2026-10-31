import * as THREE from 'three';
import { getRockPbrTextures } from '../rendering/environment.js';

// Material-only apron: project the placed scan triangles onto the existing
// ground, then measure outward distance. No proxy geometry or collision edits.
export function createCoastalMaterial(terrain) {
  const pbr = getRockPbrTextures(), shore = terrain.userData.shore;
  const pixels = new Uint8Array(256 * 256 * 4);
  pixels.fill(255);
  const mask = new THREE.DataTexture(pixels, 256, 256);
  mask.minFilter = mask.magFilter = THREE.LinearFilter;
  mask.needsUpdate = true;
  const bounds = new THREE.Vector4();
  const uniforms = {
    uCoastMask: { value: mask }, uCoastBounds: { value: bounds },
    uCoastDiffuse: { value: pbr.diffuse }, uCoastNormal: { value: pbr.normalGL },
    uCoastArm: { value: pbr.arm }, uCoastGround: { value: shore.texture },
    uCoastGroundBounds: { value: shore.bounds },
    uCoastGroundSize: { value: shore.texture.image.width },
  };
  const declarations = /* glsl */ `
    uniform sampler2D uCoastMask, uCoastDiffuse, uCoastNormal, uCoastArm, uCoastGround;
    uniform vec4 uCoastBounds, uCoastGroundBounds;
    uniform float uCoastGroundSize;
    float coastWeight, coastContact;
    vec2 coastUv;
    vec3 coastSediment(vec2 uv) {
      vec3 scan = texture2D(uCoastDiffuse, uv).rgb;
      float mineral = dot(scan, vec3(0.2126, 0.7152, 0.0722));
      return vec3(0.055) + mineral * vec3(0.78, 0.80, 0.76);
    }
    float coastDistance(vec2 q) {
      vec2 uv = (q - uCoastBounds.xy) / max(uCoastBounds.zw, vec2(0.001));
      if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) return 16.0;
      return texture2D(uCoastMask, uv).r * 16.0;
    }
  `;
  const previous = terrain.material.onBeforeCompile;
  terrain.material.customProgramCacheKey = () => 'terrain-bank-pbr-v5-coast-contact-v1';
  terrain.material.onBeforeCompile = shader => {
    previous(shader);
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = declarations + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', /* glsl */ `
      coastUv = vWPos.xz / 8.0;
      float coastD = coastDistance(vWPos.xz);
      vec3 coastArm = texture2D(uCoastArm, coastUv).rgb;
      // Acquired mineral/AO channels break the deposit edge, not extra noise.
      coastWeight = 1.0 - smoothstep(1.0, 8.0 + coastArm.r * 2.0, coastD);
      coastContact = (1.0 - smoothstep(0.0, 1.8, coastD)) * coastWeight;
      diffuseColor.rgb = mix(diffuseColor.rgb, coastSediment(coastUv), coastWeight * 0.92);
      diffuseColor.rgb *= 1.0 - coastContact * 0.18;
      #include <roughnessmap_fragment>
      roughnessFactor = mix(roughnessFactor, 0.84 + coastArm.g * 0.15, coastWeight);
    `).replace('#include <clearcoat_normal_fragment_begin>', /* glsl */ `
      mat3 sedimentFrame = bankFrame(-vViewPosition, normal, coastUv);
      vec3 sedimentNormal = texture2D(uCoastNormal, coastUv).xyz * 2.0 - 1.0;
      sedimentNormal.xy *= 0.40;
      normal = normalize(mix(normal, sedimentFrame * normalize(sedimentNormal), coastWeight));
      #include <clearcoat_normal_fragment_begin>
    `).replace('#include <aomap_fragment>', /* glsl */ `
      #include <aomap_fragment>
      reflectedLight.indirectDiffuse *= 1.0 - coastWeight * (1.0 - coastArm.r) * 0.35;
    `);
  };

  function rockMaterial(material) {
    // The acquired packed map contains AO in R; glTF only wired G roughness.
    material.aoMap = material.roughnessMap;
    material.aoMapIntensity = 0.65;
    material.color.set('#ffffff');
    material.customProgramCacheKey = () => 'coast-scan-contact-v1';
    material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = 'varying vec3 vCoastWorld;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\nvCoastWorld = (modelMatrix * vec4(position, 1.0)).xyz;');
      shader.fragmentShader = declarations + '\nvarying vec3 vCoastWorld;\n' + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', /* glsl */ `
        vec2 groundUv = (vCoastWorld.xz - uCoastGroundBounds.xy) / uCoastGroundBounds.zw;
        vec2 groundRG = texture2D(uCoastGround, (groundUv * (uCoastGroundSize - 1.0) + 0.5) / uCoastGroundSize).rg;
        float groundY = (groundRG.r * 256.0 + groundRG.g) / 257.0 * 320.0 - 32.0;
        float basal = 1.0 - smoothstep(0.25, 2.8, vCoastWorld.y - groundY);
        float stoneValue = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(stoneValue) * vec3(0.94, 1.0, 1.04), 0.68);
        diffuseColor.rgb += vec3(0.018, 0.020, 0.021);
        diffuseColor.rgb = mix(diffuseColor.rgb, coastSediment(vCoastWorld.xz / 8.0), basal * 0.78);
        #include <roughnessmap_fragment>
      `);
    };
    material.needsUpdate = true;
  }

  function settle(group, heightAt) {
    group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(group).expandByScalar(14);
    bounds.set(box.min.x, box.min.z, box.max.x - box.min.x, box.max.z - box.min.z);
    const size = 256, stepX = bounds.z / size, stepZ = bounds.w / size;
    const ground = new Float32Array(size * size), distance = new Float32Array(size * size).fill(1e6);
    for (let z = 0; z < size; z++) for (let x = 0; x < size; x++)
      ground[z * size + x] = heightAt(bounds.x + (x + 0.5) * stepX, bounds.y + (z + 0.5) * stepZ);
    const points = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    group.traverse(o => {
      if (!o.isMesh) return;
      const { position } = o.geometry.attributes, index = o.geometry.index;
      for (let i = 0; i < (index?.count ?? position.count); i += 3) {
        points.forEach((p, j) => p.fromBufferAttribute(position, index ? index.getX(i + j) : i + j).applyMatrix4(o.matrixWorld));
        const [a, b, c] = points;
        const determinant = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
        if (Math.abs(determinant) < 1e-8) continue;
        const x0 = Math.max(0, Math.floor((Math.min(a.x, b.x, c.x) - bounds.x) / stepX));
        const x1 = Math.min(size - 1, Math.ceil((Math.max(a.x, b.x, c.x) - bounds.x) / stepX));
        const z0 = Math.max(0, Math.floor((Math.min(a.z, b.z, c.z) - bounds.y) / stepZ));
        const z1 = Math.min(size - 1, Math.ceil((Math.max(a.z, b.z, c.z) - bounds.y) / stepZ));
        for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
          const wx = bounds.x + (x + 0.5) * stepX, wz = bounds.y + (z + 0.5) * stepZ;
          const u = ((b.z - c.z) * (wx - c.x) + (c.x - b.x) * (wz - c.z)) / determinant;
          const v = ((c.z - a.z) * (wx - c.x) + (a.x - c.x) * (wz - c.z)) / determinant;
          if (u >= 0 && v >= 0 && u + v <= 1 && u * a.y + v * b.y + (1 - u - v) * c.y >= ground[z * size + x])
            distance[z * size + x] = 0;
        }
      }
    });
    const diagonal = Math.hypot(stepX, stepZ);
    for (const direction of [1, -1]) {
      for (let z = direction === 1 ? 0 : size - 1; z >= 0 && z < size; z += direction) {
        for (let x = direction === 1 ? 0 : size - 1; x >= 0 && x < size; x += direction) {
          const k = z * size + x, px = x - direction, pz = z - direction;
          if (px >= 0 && px < size) distance[k] = Math.min(distance[k], distance[z * size + px] + stepX);
          if (pz < 0 || pz >= size) continue;
          distance[k] = Math.min(distance[k], distance[pz * size + x] + stepZ);
          for (const dx of [-1, 1]) if (x + dx >= 0 && x + dx < size)
            distance[k] = Math.min(distance[k], distance[pz * size + x + dx] + diagonal);
        }
      }
    }
    for (let i = 0; i < distance.length; i++) pixels[i * 4] = Math.round(Math.min(1, distance[i] / 16) * 255);
    mask.needsUpdate = true;
    group.userData.contactTexture = mask;
  }
  return { rockMaterial, settle, dispose: () => mask.dispose() };
}
