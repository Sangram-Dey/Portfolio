// Usage: node scripts/pack-glb.mjs <in.glb> <out.glb> [maxTextureSize=2048]
// Shrinks a GLB for the web: textures resized and re-encoded as WebP, geometry deduped, welded and quantized.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, quantize, textureCompress, weld } from '@gltf-transform/functions';
import sharp from 'sharp';

const [input, output, size = '2048'] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(input);
const max = Number(size);
await doc.transform(
  dedup(),
  weld(),
  prune(),
  quantize(),
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [max, max], quality: 82 }),
);
await io.write(output, doc);
console.log(`packed -> ${output}`);
