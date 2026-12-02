// Turns the real project screenshots in design/reference/screens into the /portfolio set in public/shots/hd:
// every shot on one 2:1 canvas (so a project's screens can cycle inside one 3D window), small sources upscaled
// with Lanczos and sharpened, padded with the app's own edge colour, saved as high-quality WebP.
// Run: node scripts/enhance-shots.mjs
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';

const SRC = 'design/reference/screens';
const OUT = 'public/shots/hd';
const W = 1920;
const H = 960;

/** Project id → its screenshots, in the order they show. Projects without real shots keep their mockups. */
export const SETS = {
  corda: ['corda/07-admin-dashboard.png', 'corda/02-opportunities.jpg', 'corda/03-campaigns.jpg', 'corda/05-review-content.jpg'],
  semgrades: ['semgrades/01-dashboard.png', 'semgrades/05-admin-charts.png', 'semgrades/02-history.png', 'semgrades/06-admin-users.png'],
  activityTime: ['activity-time/01-home-hero.webp', 'activity-time/02-performing-arts.webp'],
  jobTracker: ['job-tracker/01-jobs-today.png', 'job-tracker/02-job-score.png', 'job-tracker/03-email-hr.png'],
  sourcework: ['sourcework/01-ask-documents.png', 'sourcework/03-website-assistant.png', 'sourcework/04-embedded-widget.png', 'sourcework/02-export-fields.png'],
};

/** The colour near the bottom-left corner (the top often has an app bar): the app's own background, so the padding reads as part of it. */
async function edgeColour(file, height) {
  const [r, g, b] = await sharp(file).extract({ left: 2, top: height - 3, width: 1, height: 1 }).removeAlpha().raw().toBuffer();
  return { r, g, b, alpha: 1 };
}

await mkdir(OUT, { recursive: true });
for (const [id, files] of Object.entries(SETS)) {
  for (const [i, rel] of files.entries()) {
    const file = `${SRC}/${rel}`;
    const meta = await sharp(file).metadata();
    const scale = Math.min(W / meta.width, H / meta.height);
    const w = Math.round(meta.width * scale);
    const h = Math.round(meta.height * scale);
    const up = scale > 1.05;
    let img = sharp(file).resize(w, h, { kernel: 'lanczos3' });
    // upscaled sources get a stronger unsharp mask to win back edge crispness; native ones only a light touch
    img = up ? img.sharpen({ sigma: 1.1, m1: 0.6, m2: 2.2 }) : img.sharpen({ sigma: 0.5 });
    const bg = await edgeColour(file, meta.height);
    const out = `${OUT}/${id}-${i + 1}.webp`;
    await img
      .extend({ top: Math.floor((H - h) / 2), bottom: Math.ceil((H - h) / 2), left: Math.floor((W - w) / 2), right: Math.ceil((W - w) / 2), background: bg })
      .webp({ quality: 88, effort: 6, smartSubsample: true })
      .toFile(out);
    console.log(`${out}  ${meta.width}x${meta.height} → ${w}x${h}${up ? ` (upscaled ×${scale.toFixed(2)})` : ''}`);
  }
}
