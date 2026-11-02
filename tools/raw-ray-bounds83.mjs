// Prepare only Three's optional broad-phase bounds. Triangle intersections
// remain the unmodified raw Raycaster, independent of the camera's octree.
export function withRawRayBounds(sources, query) {
  const saved = new Map();
  try {
    for (const source of sources) source.traverse(object => {
      const g = object.geometry;
      if (!g?.attributes.position || saved.has(g)) return;
      saved.set(g, g.boundingBox);
      g.boundingBox = null;
      g.computeBoundingBox();
      if (g.boundingBox && !g.boundingBox.isEmpty()) {
        const scale = Math.max(1, g.boundingBox.min.length(), g.boundingBox.max.length());
        g.boundingBox.expandByScalar(1e-7 + 32 * Number.EPSILON * scale);
      }
    });
    return query();
  } finally {
    for (const [g, box] of saved) g.boundingBox = box;
  }
}
