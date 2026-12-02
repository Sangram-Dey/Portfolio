// Usage: node scripts/inspect-gltf.mjs <file...>  — prints JSON summary per glTF/GLB (no deps).
import fs from 'node:fs';
import path from 'node:path';
function readJson(file) {
  const buf = fs.readFileSync(file);
  if (file.toLowerCase().endsWith('.gltf')) return JSON.parse(buf.toString('utf8'));
  if (buf.readUInt32LE(0) !== 0x46546c67) throw new Error('not glb');
  const len = buf.readUInt32LE(12);
  return JSON.parse(buf.subarray(20, 20 + len).toString('utf8'));
}
const out = [];
for (const f of process.argv.slice(2)) {
  try {
    const j = readJson(f);
    let tris = 0; const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const m of j.meshes ?? []) for (const p of m.primitives) {
      const pos = j.accessors[p.attributes.POSITION];
      tris += p.indices != null ? j.accessors[p.indices].count / 3 : pos.count / 3;
      if (pos.min) for (let i = 0; i < 3; i++) { min[i] = Math.min(min[i], pos.min[i]); max[i] = Math.max(max[i], pos.max[i]); }
    }
    out.push({
      file: path.basename(f), kb: Math.round(fs.statSync(f).size / 1024),
      nodes: (j.nodes ?? []).length, meshes: (j.meshes ?? []).length, tris: Math.round(tris),
      materials: (j.materials ?? []).map((m) => m.name).slice(0, 8), textures: (j.images ?? []).length,
      animations: (j.animations ?? []).map((a) => a.name), skins: (j.skins ?? []).length,
      meshBoundsSize: max.map((v, i) => +(v - min[i]).toFixed(2)),
      nodeNames: (j.nodes ?? []).map((n) => n.name).filter(Boolean).slice(0, 25),
      ext: j.extensionsUsed ?? [],
    });
  } catch (e) { out.push({ file: f, error: e.message }); }
}
console.log(JSON.stringify(out, null, 1));
