# The Commute (3D career journey) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the 2D home page with a scroll-driven 3D ride through Sangram's career, and keep the current page as `/classic`.

**Architecture:** One R3F `<Canvas>` under drei `ScrollControls`. Scroll progress (0–1) is the single source of truth: it lives in a Zustand store and is mapped to a chapter, a point on a road spline, and camera keys. Each chapter is a lazy-loaded component that reads its local progress. All text comes from `src/data/*`.

**Tech Stack:** React 19, Vite 8, TypeScript, three, @react-three/fiber 9, @react-three/drei 10, @react-three/postprocessing 3, zustand 5, howler, vitest + @testing-library/react.

**Spec:** `docs/superpowers/specs/2026-11-27-3d-career-journey-design.md`

## Global Constraints

- Deployed to GitHub Pages with Vite `base: '/Portfolio/'` and `BrowserRouter basename="/Portfolio"`. Every public asset URL goes through `asset(path)` (Task 2), never a hard-coded leading `/`.
- Style: stylized premium. Pale frosted palette, one warm accent colour `#ff8a3d`, and frosted glass via drei `MeshTransmissionMaterial`. No photoreal assets mixed in.
- First load ≤ 8 MB before Start; each chapter ≤ 6 MB, prefetched one chapter ahead.
- ≥ 50 fps on the high tier on an integrated-GPU laptop.
- Chapter ranges are fixed: origin 0.00–0.12, bitcanny 0.12–0.32, skills 0.32–0.45, viacon 0.45–0.65, lab 0.65–0.85, arrival 0.85–1.00.
- Every chapter's content also exists as real HTML text (screen readers, search, copy).
- Sound is off until the visitor chooses it at the Start gate.
- Models must be CC0 or CC-BY, and each one is credited in `src/experience/credits.ts`. Every download needs the owner's approval first (name, source, size).
- New dependencies are vetted with the supermatt:dependency-vetting skill before install.

## Review Focus

1. **Base path:** assets and deep links under `/Portfolio/`. `/Portfolio/classic` loaded directly must work (404.html fallback) and every texture must resolve. Owned by Tasks 2 and 3.
2. **No WebGL or a weak GPU:** the visitor should land on `/classic`, not a blank page. Owned by Task 3.
3. **`prefers-reduced-motion`:** offer classic; inside 3D, replace morphs with fades. Owned by Tasks 3 and 13.
4. **A 0×0 canvas at load** (seen in the realism test, when the pane is hidden): the scene must size itself once the window has a size. Owned by Task 5.
5. **Real data leaking into the build:** only `public/shots/*` (dummy data) may ship. Nothing under `design/reference/` may be imported or copied into `public/`. Owned by Task 2's test.

---

### Task 1: Tooling and dependencies

**Files:**
- Modify: `package.json` (deps and `"test": "vitest run"`)
- Create: `vitest.config.ts`, `src/test/setup.ts`

- [ ] **Step 1:** Vet each package (supermatt:dependency-vetting), then install: `three @react-three/fiber @react-three/drei @react-three/postprocessing zustand howler` and dev `vitest jsdom @testing-library/react @types/three @types/howler`.
- [ ] **Step 2:** Configure `vitest.config.ts`: environment `jsdom`, setup file `src/test/setup.ts`, include `src/**/*.test.ts?(x)`.
- [ ] **Step 3:** Run `npm run build && npm test -- --passWithNoTests`. Expected: build OK, 0 tests, exit 0.
- [ ] **Step 4:** Commit `chore: add 3D and test tooling`.

### Task 2: Content to the 2026 resume, plus the asset helper

**Files:**
- Create: `src/utils/asset.ts`, `src/data/products.ts`, `src/data/data.test.ts`
- Modify: `src/data/profile.ts`, `src/data/experience.ts`, `src/data/projects.ts`, `src/data/skills.ts`, `public/resume.pdf` (owner's new PDF)

**Interfaces:**
- Produces: `asset(path: string): string` returns `import.meta.env.BASE_URL + path without its leading slash`.
- Produces: `Product { id: 'corda'|'semgrades'|'visionCompass'|'howzy'|'activityTime'|'jobTracker'|'sourcework'; name: string; tagline: string; description: string; company: 'viacon'|'bitcanny'|'personal'; screens: string[] }` and `products: Product[]`. `screens` holds paths like `shots/corda-1.png`, already generated (see `design/shots/`).

- [ ] **Step 1: Write the failing tests** in `src/data/data.test.ts`:
  - `profile.email === 'sangrambktpc17@gmail.com'`
  - `experiences[0].role === 'MERN Stack Developer'`
  - every `products[i].screens` path exists under `public/` (use `fs.existsSync`), and every product has at least 1 screen
  - `public/` contains no `screens/` folder and no file whose name matches the originals in `design/reference/` (only dummy shots ship)
  - no project/product URL contains `github.com/sangramdey/`, `howzy.app`, `activitytime.io` or `adventurely.com`
  - `asset('/resume.pdf')` ends with `Portfolio/resume.pdf` when `BASE_URL` is `/Portfolio/`
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Update the data from the resume and the spec's Content updates section. Use the spec's text for the Howzy, Activity Time and Job Tracker descriptions. Remove Adventurely (it isn't on the 2026 resume). Point `resumePath` at `asset('resume.pdf')`. Screens are `public/shots/<id>-<n>.png`.
- [ ] **Step 4:** Run `npm test && npm run build`. Expected: PASS, and the classic sections still compile.
- [ ] **Step 5:** Commit `feat: update content to 2026 resume`.

### Task 3: Routes, loader and Start gate

**Files:**
- Create: `src/pages/Journey.tsx`, `src/experience/StartGate.tsx`, `src/experience/scramble.ts`, `src/experience/scramble.test.ts`, `src/experience/capability.ts`
- Modify: `src/App.tsx` (routes `/` → `Journey`, `/classic` → current layout with `Home`)

**Interfaces:**
- Produces: `scramble(target: string, t: number, seed?: number): string`. When `t >= 1` it returns `target`. For `t < 1`, each character `i` is the target character once `t > i/len`, otherwise a glyph from `'-=+'`. Spaces are always kept.
- Produces: `canRun3D(): { ok: boolean; reason?: 'no-webgl'|'reduced-motion'|'small-screen' }`. Small screen means `innerWidth < 768`.

- [ ] **Step 1: Write the failing tests**: `scramble('SANGRAM', 1) === 'SANGRAM'`; `scramble('AB', 0)` matches `/^[-=+]{2}$/`; `scramble('A B', 0)[1] === ' '`.
- [ ] **Step 2:** Run the tests. Expected: FAIL. Then implement and run again. Expected: PASS.
- [ ] **Step 3:** In `StartGate`, the name scrambles while chapter 1 assets load (drei `useProgress`). Show a Start button with a sound on/off toggle and a "classic view" link. If `canRun3D()` is not ok, show the reason and make "classic view" the primary button.
- [ ] **Step 4:** Check the 404 fallback: run `npm run build`, copy `dist/index.html` to `dist/404.html` (as CI does), then `npx vite preview`. Open `/Portfolio/classic` directly. Expected: the classic page renders.
- [ ] **Step 5:** Commit `feat: journey route, start gate, classic fallback`.

### Task 4: Store and chapter model

**Files:**
- Create: `src/experience/store.ts`, `src/experience/chapters.ts`, `src/experience/chapters.test.ts`

**Interfaces:**
- Produces: `type ChapterId = 'origin'|'bitcanny'|'skills'|'viacon'|'lab'|'arrival'`, and `CHAPTERS: { id: ChapterId; start: number; end: number; title: string }[]` using the ranges in Global Constraints.
- Produces: `chapterAt(p: number): ChapterId` (clamps `p` to 0–1; an exact boundary belongs to the later chapter) and `localProgress(p: number, id: ChapterId): number` (0–1 within the chapter, clamped).
- Produces: `useJourney` (zustand) with `{ progress: number; chapter: ChapterId; soundOn: boolean; quality: 'high'|'low'; started: boolean; set...() }`.

- [ ] **Step 1: Write the failing tests**:
  - `chapterAt(0) === 'origin'`, `chapterAt(0.12) === 'bitcanny'`, `chapterAt(0.99) === 'arrival'`, `chapterAt(1.5) === 'arrival'`, `chapterAt(-1) === 'origin'`
  - `localProgress(0.22, 'bitcanny') ≈ 0.5`
  - ranges are contiguous and cover 0–1
- [ ] **Step 2:** Run the tests: FAIL, then implement, then PASS.
- [ ] **Step 3:** Commit `feat: chapter model and journey store`.

### Task 5: Canvas, road and camera rig

**Files:**
- Create: `src/experience/Experience.tsx`, `src/experience/path.ts`, `src/experience/path.test.ts`, `src/experience/CameraRig.tsx`, `src/experience/Road.tsx`

**Interfaces:**
- Consumes: `useJourney`, `chapterAt`.
- Produces: `road: THREE.CatmullRomCurve3` (one road; each chapter's district sits beside its stretch), `riderPose(p: number): { position: Vector3; tangent: Vector3 }` (point on `road` at `p`), and `CAMERA_KEYS: { p: number; offset: [x, y, z]; lookAhead: number }[]`. The camera sits at the rider's position plus the offset rotated to the tangent.

- Produces: `skyAt(p: number): { sun: Color; ambient: Color; intensity: number }`, a lighting preset per chapter: dawn (origin), day (bitcanny to viacon), night (lab), warm dusk (arrival). It blends over ±0.03 around each boundary.

- [ ] **Step 1: Write the failing tests**: `skyAt(0.75)` (lab) is darker than `skyAt(0.2)` (`intensity` is lower). `riderPose(0)` equals `road.getPointAt(0)`; `riderPose(1)` equals `road.getPointAt(1)`; `CAMERA_KEYS` is sorted by `p`, starts at 0 and ends at 1.
- [ ] **Step 2:** Run the tests: FAIL, then implement, then PASS.
- [ ] **Step 3:** In `Experience`, add `<Canvas dpr={[1, 2]}>` with `ScrollControls pages={12} damping={0.2}`, the road (accent-coloured emissive centre line plus a pale surface), an environment, and `CameraRig`. CameraRig writes `scroll.offset` into the store each frame and interpolates `CAMERA_KEYS` with smoothstep.
- [ ] **Step 4:** Run `npm run dev` and check in the browser pane. Expected: scrolling moves the camera along the road, and there are no console errors. Hide and re-show the pane (or load in a 0×0 iframe, then resize). Expected: the canvas gets its real size.
- [ ] **Step 5:** Commit `feat: canvas, road spline, camera rig`.

### Task 6: Rider

**Files:**
- Create: `src/experience/Rider.tsx`, `src/experience/credits.ts`, `public/models/rider.glb` (from the owner)

**Interfaces:**
- Consumes: `riderPose`, `useJourney`.
- Produces: `<Rider />`, placed at `riderPose(progress)` and facing along the tangent. It plays the animation clips `ride`, `park` and `wave`.

- [ ] **Step 1:** Shortlist 3 stylized café racer models (Sketchfab, CC-BY) and 1 avatar route (helmet on). Send the owner each one's link, licence and size. The owner downloads the chosen files.
- [ ] **Step 2:** In Blender, combine the bike and the avatar, seat the avatar on the bike, add the Mixamo clips (riding idle, dismount, wave) named `ride`/`park`/`wave`, and export one Draco-compressed GLB of 4 MB or less. Add a credits entry for each.
- [ ] **Step 3:** In `Rider`, `useGLTF` plus `useAnimations`. Play `ride` until arrival; at `localProgress(p, 'arrival') > 0.4`, cross-fade to `park`, then `wave`. Wheel speed follows scroll velocity.
- [ ] **Step 4:** Browser check: the rider follows the road and parks and waves at the end. Measure fps with drei `<Perf>` (dev only). Expected: ≥ 50.
- [ ] **Step 5:** Commit `feat: rider on the road`.

### Task 7: Shared materials and the screen panel

**Files:**
- Create: `src/experience/fx/materials.ts`, `src/experience/fx/ScreenPanel.tsx`
- Modify: `public/shots/*.png` → `.webp` (quality 85) to fit the per-chapter budget

**Interfaces:**
- Consumes: `Product`, `asset`.
- Produces: `FrostedGlass` (preset props for `MeshTransmissionMaterial`), `ACCENT = '#ff8a3d'`, and `<ScreenPanel product={Product} width={number} />`. A 16:10 plane (height = width × 0.625) inside a frosted-glass frame. It cycles through `product.screens` every 4 s with a crossfade and slightly tilts toward the camera as it passes.

- [ ] **Step 1:** If a shot needs to change, edit `design/shots/shots.html` and re-run `bash design/shots/render.sh`. Never hand-edit the PNGs. Convert to WebP and update the `screens` paths. Keep the Task 2 test passing.
- [ ] **Step 2:** Implement `ScreenPanel` (drei `useTexture`, `colorSpace = SRGBColorSpace`, anisotropy 8).
- [ ] **Step 3:** Browser check: text in the shots is readable at the closest camera pass, and every panel has the same frame and aspect.
- [ ] **Step 4:** Commit `feat: shared materials and screen panels`.

### Task 8: ScrambleText and the HTML content layer

**Files:**
- Create: `src/experience/fx/ScrambleText.tsx`, `src/experience/ContentLayer.tsx`

**Interfaces:**
- Consumes: `scramble`, `useJourney`, `CHAPTERS`, the data files.
- Produces: `<ScrambleText text position size active />`, a drei `Text` that scrambles in over 0.6 s when `active` turns on. Produces `<ContentLayer />`: a visually-hidden `<main>` with one `<section aria-labelledby>` per chapter, holding the same content, and `aria-current` on the active chapter.

- [ ] **Step 1:** Implement both components, then check with `@testing-library/react`: `ContentLayer` renders 6 sections and its text includes "Corda", "Sourcework" and the email.
- [ ] **Step 2:** Commit `feat: scramble text and accessible content layer`.

### Tasks 9–14: Chapters (one task each, same shape)

Each chapter is `src/experience/chapters/<Name>.tsx`, lazy-loaded with `React.lazy`. It mounts when its chapter is active or next, and unmounts two chapters later. It uses `localProgress` for its own timing and `ScrambleText` for its title. Each task ends with a browser check of the signature moment (screenshot) and an fps check (≥ 50), then a commit.

| Task | File | Signature moment (from spec) | Content |
|---|---|---|---|
| 9 | `Origin.tsx` | Frosted-glass university the rider passes; dawn light | Degree, Sister Nivedita University, 8.7 CGPA |
| 10 | `Bitcanny.tsx` | Glass buildings with `ScreenPanel` for Howzy and Activity Time; Stripe and OpenPix gates the rider passes through | Role, 2022–2025, bullets |
| 11 | `SkillsBridge.tsx` | The road ahead builds itself from instanced keycaps, one group per `localProgress` quarter (frontend, backend, AI, payments) | `skillCategories` |
| 12 | `Viacon.tsx` | Corda and Semgrades towers with `ScreenPanel`; data particles stream between them; Vision Compass as a smaller building | Role, 2025–now, the 3 products |
| 13 | `Lab.tsx` | Night: PDF into the shredder, passages to a point cloud, a question pulls points into a cited answer, fields to a sheet, then the widget on another site; plus the Job Tracker desk ("every step approved by you") | Sourcework, Job Tracker |
| 14 | `Arrival.tsx` | Rider parks and waves; contact links scramble in as clickable HTML (`Html` from drei); a "credits" link opens a panel listing `credits.ts` | Email, GitHub, LinkedIn, resume |

### Task 15: Particle morph between chapters

**Files:**
- Create: `src/experience/fx/ParticleMorph.tsx`, `src/experience/fx/morph.ts`, `src/experience/fx/morph.test.ts`

**Interfaces:**
- Produces: `morphT(p: number, boundary: number, width = 0.03): number`, 0 before `boundary - width`, 1 after `boundary + width`, smoothstep in between. Produces `<ParticleMorph from={Object3D} to={Object3D} t={number} count={number} />`, which samples both with `MeshSurfaceSampler`. Its shader is the same as the realism test (`Desktop/Practice/realism-test/index.html`, per-point delay `aR*0.35` plus a sine drift).

- [ ] **Step 1: Write the failing tests**: `morphT(0.10, 0.12) === 0`, `morphT(0.15, 0.12) === 1`, `morphT(0.12, 0.12) === 0.5`.
- [ ] **Step 2:** Run the tests: FAIL, then implement, then PASS.
- [ ] **Step 3:** Mount at each chapter boundary. Particle count is 60k on high and 20k on low. With reduced motion, use an opacity fade instead.
- [ ] **Step 4:** Browser check: each boundary dissolves and re-forms with no pop. Commit `feat: particle morph transitions`.

### Task 16: Sound

**Files:**
- Create: `src/experience/audio.ts`, `public/audio/*` (Pixabay, chosen with the owner)

**Interfaces:**
- Produces: `initAudio(): void`, `setChapterAmbience(id: ChapterId): void`, `setEngineSpeed(v: number): void` (pitch 0.8–1.4), and `tick(): void`. All of them do nothing while `soundOn` is false.

- [ ] **Step 1:** Implement with Howler. Ambience crossfades over 1.5 s on chapter change. The engine loop's rate follows scroll velocity. `ScrambleText` calls `tick()`.
- [ ] **Step 2:** Browser check: silent by default, and with sound on, the chapters crossfade. Keep the audio total ≤ 1.5 MB. Commit `feat: sound`.

### Task 17: Quality tiers, postprocessing and budgets

**Files:**
- Create: `src/experience/Effects.tsx`, `scripts/check-budget.mjs`
- Modify: `src/experience/Experience.tsx`, `package.json` (`"budget": "node scripts/check-budget.mjs"`)

- [ ] **Step 1:** `Effects`: Bloom, Noise and Vignette always; DepthOfField only on high. drei `PerformanceMonitor` drops the quality to `low` if fps stays under 45.
- [ ] **Step 2:** `check-budget.mjs` sums `dist/` JS and CSS plus the origin assets, and fails if the total is over 8 MB. It also fails if any chapter's assets (listed in the script) are over 6 MB. Run `npm run build && npm run budget`. Expected: exit 0 with sizes printed.
- [ ] **Step 3:** Add `npm run budget` to `.github/workflows/deploy.yml` after Build.
- [ ] **Step 4:** Do the whole-journey browser pass on desktop and on the mobile preset (which should get the classic view offer). Run `npm test && npm run lint`. Commit `feat: quality tiers, effects, size budget`.
