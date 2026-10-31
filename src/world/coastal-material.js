// Keep the scan's acquired fracture maps and neutral grading. Projecting a
// different mineral texture onto its lower 2.8 m made a vertical gray skirt;
// projecting its silhouette outward made an unsupported broad ground apron.
// Neither treatment represents the actual scan/terrain intersection.
export function createCoastalMaterial() {
  function rockMaterial(material) {
    // The acquired packed map contains AO in R; glTF only wired G roughness.
    material.aoMap = material.roughnessMap;
    material.aoMapIntensity = 0.65;
    material.color.set('#ffffff');
    material.customProgramCacheKey = () => 'coast-scan-neutral-v2';
    material.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', /* glsl */ `
        float stoneValue = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(stoneValue) * vec3(0.94, 1.0, 1.04), 0.68);
        diffuseColor.rgb += vec3(0.018, 0.020, 0.021);
        #include <roughnessmap_fragment>
      `);
    };
    material.needsUpdate = true;
  }
  return { rockMaterial };
}
