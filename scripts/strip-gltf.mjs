// Usage: node scripts/strip-gltf.mjs <in.glb> <out.glb> <node name to drop>...
// Removes whole subtrees by node name, then prunes what nothing references (meshes, textures).
import { NodeIO } from '@gltf-transform/core';
import { prune } from '@gltf-transform/functions';

const [input, output, ...drop] = process.argv.slice(2);
const io = new NodeIO();
const doc = await io.read(input);
for (const node of doc.getRoot().listNodes()) if (drop.includes(node.getName())) node.dispose();
await doc.transform(prune());
await io.write(output, doc);
console.log(`dropped ${drop.join(', ')} -> ${output}`);
