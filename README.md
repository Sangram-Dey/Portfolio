# Sangram Dey — portfolio

A scroll-driven 3D portfolio: a room powers on at a desk, the guide introduces himself, the camera dives through
the laptop screen into a gold flame stage (hero, about, skills dial, project holograms, contact).

```powershell
npm install
npm run dev        # http://localhost:5173/Portfolio
npm test
npm run build      # production build in dist/
```

## Hosting

**Vercel (recommended, free Hobby plan).** Sign in at vercel.com with GitHub → Add New → Project → pick this repo → Deploy.
`vercel.json` already sets the build (`npm run build` → `dist`), sends unknown paths to the app's 404 page,
adds security headers (CSP, no framing, nosniff, referrer and permissions policy) and long cache times for hashed assets.
On Vercel the site is served at `/`, and the canonical/OG URLs, `robots.txt` and `sitemap.xml` use the Vercel domain automatically.
Every push to `main` redeploys; every branch/PR gets a preview link.

While the new site is being finished, Vercel deploys the `feat/3d-career-journey` branch and `vercel.json` sends
`X-Robots-Tag: noindex` so search engines keep showing the GitHub Pages site. Remove that header on launch.

**GitHub Pages (alternative).** `.github/workflows/deploy.yml` builds and publishes `main` to `https://sangram-dey.github.io/Portfolio/`.
Keep only one of the two hosts live.

`npm run build && npm run preview` serves the production build locally with the same security headers as Vercel.

## What a visitor downloads

The classic page loads first (about 115 KB of compressed JS plus self-hosted fonts). three.js, the 3D page and the room
models (about 1.8 MB) download only after "Switch to 3D". GLB models are meshopt-compressed (`@gltf-transform`).

## Folder layout

| Folder | What lives there |
|---|---|
| `src/pages/` | `Portfolio.tsx` (the site, route `/`), `NotFound.tsx` |
| `src/portfolio/` | The stage after the dive: film timeline, flame, skills dial, project holograms, sound, voice |
| `src/portfolio/ui/` | Page text sections, classic (no-WebGL) view, shared page styles |
| `src/room/` | The first room: laptop scene, desk, guide character and poses, camera, room story |
| `src/data/` | Profile, projects, skills, social links |
| `src/lib/` | Small helpers (`asset()`, device capability checks) |
| `public/models/` | 3D models (see `ASSET_CREDITS.md`) |
| `public/shots/` | Project screenshots (`hd/` is made by `scripts/enhance-shots.mjs`) |

## Where to change things

| What | File |
|---|---|
| Page copy (hero, skills, project stories) | `src/portfolio/content.ts` |
| Name, role, email, links | `src/data/profile.ts`, `src/data/navigation.ts`, `src/data/portfolioData.ts` |
| Projects | `src/data/projects.ts` |
| Room captions and screens | `src/room/story/room.ts`, `src/room/data/story.ts` |
| 3D models | `src/room/config/assets.ts` |

## Asset scripts

- `node scripts/inspect-gltf.mjs <files>` — triangles, materials, textures, animations, bounds
- `node scripts/strip-gltf.mjs <in> <out> <node names>` — remove parts of a model
- `node scripts/pack-glb.mjs` — compress a model (2K WebP textures, quantized)
- `node scripts/enhance-shots.mjs` — build `public/shots/hd` from the real screenshots
