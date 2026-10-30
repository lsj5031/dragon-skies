/**
 * Deterministic in-repo glTF (.glb) exporter for the procedural dragon head (T3.1 Tier B).
 * Works in pure Node without local Blender using Three.js's GLTFExporter.
 *
 * Usage: node tools/export-head.mjs [out.glb]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { createHeadAsset, JAW_PIVOT_Y } from '../src/dragon/dragon.js';

globalThis.FileReader ??= class FileReader {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buf) => {
      this.result = buf;
      this.onloadend?.();
      this.onload?.({ target: this });
    });
  }
  readAsDataURL(blob) {
    blob.arrayBuffer().then((buf) => {
      this.result = `data:${blob.type || 'application/octet-stream'};base64,${Buffer.from(buf).toString('base64')}`;
      this.onloadend?.();
      this.onload?.({ target: this });
    });
  }
};

export async function exportHeadGlb(outPath = 'shots/dragon-head-export.glb') {
  const resolved = resolve(outPath);
  mkdirSync(dirname(resolved), { recursive: true });

  const head = createHeadAsset();
  head.group.updateMatrixWorld(true);

  const meshes = [];
  let totalVertices = 0;
  let totalTriangles = 0;
  head.group.traverse((obj) => {
    if (!obj.isMesh) return;
    const norm = obj.geometry?.attributes?.normal;
    if (norm) {
      for (let i = 0; i < norm.count; i++) {
        const nx = norm.getX(i), ny = norm.getY(i), nz = norm.getZ(i);
        const len = Math.hypot(nx, ny, nz);
        if (len > 1e-6) norm.setXYZ(i, nx / len, ny / len, nz / len);
        else norm.setXYZ(i, 0, 1, 0);
      }
    }
    const pos = obj.geometry?.attributes?.position;
    const idx = obj.geometry?.index;
    const vCount = pos ? pos.count : 0;
    const tCount = idx ? idx.count / 3 : Math.floor(vCount / 3);
    totalVertices += vCount;
    totalTriangles += tCount;
    meshes.push({
      name: obj.name || 'unnamed',
      parent: obj.parent?.name || null,
      vertices: vCount,
      triangles: tCount,
    });
  });

  const exporter = new GLTFExporter();
  const glbBuffer = await exporter.parseAsync(head.group, { binary: true });
  const bytes = Buffer.from(glbBuffer);
  writeFileSync(resolved, bytes);

  const magic = bytes.subarray(0, 4).toString('ascii');
  const version = bytes.readUInt32LE(4);
  return {
    outPath: resolved,
    byteLength: bytes.byteLength,
    magic,
    version,
    jawPivotPos: head.jawPivot.position.toArray(),
    expectedJawPivotPos: [0, JAW_PIVOT_Y, 0.140],
    meshCount: meshes.length,
    totalVertices,
    totalTriangles,
    meshes,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const outArg = process.argv[2] ?? 'shots/dragon-head-export.glb';
  const summary = await exportHeadGlb(outArg);
  console.log(JSON.stringify(summary));
}
