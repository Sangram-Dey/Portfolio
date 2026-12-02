# /portfolio Combined Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A new route `/portfolio`. The `/launch` coding room plays an intro and breaks apart; the laptop glow wipes into the `/story` house; then Descent → Bookshelf → Workshop → Hallway → Front Door, with directional camera moves, chunk assembly, large readable text and strict text-to-visual sync. Every existing route stays unchanged.

**Architecture:** One pure-maths module `src/portfolio/film.ts` owns the page's beat timeline. It covers the beat-to-story mapping, assembly progress per region, text windows, and the room and house camera keys. The 3D, the HUD and the wipe all read it, and Vitest pins it. One canvas holds the room (at the origin) and the house (at `HOUSE_AT`), showing only the active world. A reusable `Chunks` wrapper scatters and reassembles meshes by region as a pure function of progress. GSAP ScrollTrigger scrubs one number, `film.beat`, and everything derives from it.

**Tech Stack:** React 19, three r187, @react-three/fiber + drei + postprocessing, GSAP ScrollTrigger, Lenis (via `useSmoothScroll`), Vitest, CSS modules.

**Spec:** `docs/superpowers/specs/2026-11-30-portfolio-combined-design.md`

## Global Constraints

- No visual or behavioural change to `/`, `/launch`, `/story`, `/showcase`, `/cinematic`, `/journey` or `/classic`. Shared files may only get opt-in parameters whose defaults reproduce today's behaviour exactly.
- No new npm dependencies. No gold SD monogram on `/portfolio`. The brand is the text wordmark `SANGRAM DEY`.
- Type scale: titles `clamp(2.5rem, 5vw, 4.5rem)`; headings `clamp(1.5rem, 2.8vw, 2.5rem)`; body `1.0625rem`–`1.125rem`, line-height 1.55, `max-width: 52ch`; tags 13–14px JetBrains Mono pills.
- Text windows never overlap. A window fades in over 0.6 beat and out over 0.5 beat (reuse `fade` from `src/story/script.ts`). The next window starts ≥ 0.3 beat after the previous one has fully faded.
- Mobile ≤ 820px: 3D in the top half, text in a scrimmed bottom panel.
- Keep `Pacer`, `weakGpu`, `PerformanceMonitor` and the DPR caps (1.25 mobile, 1.75 desktop).
- Reduced motion: chunks snap to their end state, the wipe becomes a fade, and the scrub is `true` instead of `1.4`.
- Nothing is committed unless the user asks. These folders also hold the user's earlier uncommitted work. In place of commits, append to the ledger.

## Review Focus

1. **Fast scroll or nav jump across the wipe** (e.g. Contact → Intro): exactly one world is visible, the camera lands in that world (no frame from the other one), and chunks sit in the state for that beat. Pinned by the `film` tests (pure functions of beat) and checked in Task 7.
2. **Scrolling backwards through every chunk region**: positions are identical to forward scrolling at the same beat, and meshes are exactly at rest at progress 1. Pinned by the `chunkOffset` tests in Task 2.
3. **Clicking a book or monitor right after it assembles**: it opens normally (assembled meshes are untouched). Checked in Task 7.
4. **Assets that load after first paint** (GLTF props inside `Safe`): they still join their chunk region. Pinned by collecting chunks lazily the first time a region's progress drops below 1 (Task 2), and checked in Task 7.
5. **Old routes after the shared-file opt-ins**: `/launch`, `/story` and `/showcase` match their baseline screenshots. Baseline in Task 0, comparison in Task 7. `script.test.ts` stays green.

---

### Task 0: Baseline screenshots of the old routes

- [ ] **Step 1:** `preview_start` with `{ name: "dev" }`. At 1366×768, capture `/Portfolio/launch` at scroll 0, 30% and 60% of the room track, plus the showcase About midpoint. Capture `/Portfolio/story` at story beats 4, 17, 25, 33 and 44 (`scrollToBeat` equivalent: `beat × 55vh`). Capture `/Portfolio/showcase` at the About, Stack and Work midpoints.
- [ ] **Step 2:** Save the PNGs to `<scratchpad>/baseline/` with the route and position in each name. Record the list in the ledger.

---

### Task 1: The film maths

**Files:**
- Create: `src/portfolio/film.ts`
- Create: `src/portfolio/film.test.ts`
- Modify: `src/story/script.ts` (opt-in only: `cameraAt(b, char, pos, look, keys: CamKey[] = CAMERA)`, and export `type CamKey`)

**Interfaces:**
- Produces (all page beats `b`; `smooth = x²(3−2x)`, clamped):
  - `film = { beat: 0 }`: written by the timeline, read every frame.
  - `WIPE = { start: 8.6, peak: 9.5, end: 10.4 }`, `ROOM_END = WIPE.peak`, `TOTAL = 49.2`, `VH_PER_BEAT = 55`.
  - `inHouse(b) = b >= WIPE.peak`; `toStory(b) = Math.max(8.3, b - 1.2)` (story beat for the house).
  - `roomBeat(b)`: page 0–6 → room 0–5 linearly; 6–6.4 → 5–18.1 linearly; ≥ 6.4 → 18.1 (past `PREVIEW_AT`, so the screen shows the glow texture; below `STEPS.dive[0]` = 18.5).
  - `roomLid(b) = smooth((b − 2.5) / 0.6)`, `roomGlow(b) = smooth((b − 2.8) / 0.5)`.
  - `wipeAmount(b)`: 0 before `WIPE.start`, rising to 1 at `WIPE.peak`, falling to 0 at `WIPE.end` (smooth on both sides).
  - `ASSEMBLY`: `Record<'room' | 'shelf' | 'workshop' | 'frame0' | 'frame1' | 'frame2' | 'hallway', (b: number) => number>` (1 = assembled):
    - `room: 1 − smooth((b − 6.2) / 2.6)`
    - `shelf: smooth((b − 13.0) / 2.0)`
    - `workshop: smooth((b − 21.9) / 0.9)`
    - `frame{i}`: k = 2 − i, `smooth((b − (30.8 + 0.8k)) / 0.8)` (rightmost frame first)
    - `hallway: 1 − smooth((b − 41.0) / 1.8)`
  - `TEXT: Record<'intro' | 'about' | 'skills' | 'projects' | 'experience' | 'contact', [number, number]>` = `{ intro: [1, 5.6], about: [6.6, 14.6], skills: [15.8, 21.4], projects: [24.0, 29.8], experience: [33.4, 38.0], contact: [43.8, Infinity] }`.
  - `MOVES: { id: 'glide' | 'descent' | 'pan' | 'track' | 'push'; from: number; to: number; dir: 'right' | 'left' | 'in' }[]` = glide [6.2, 9.5] right · descent [10, 15.0] left · pan [21.8, 23.8] right · track [30.4, 38.6] left · push [38.6, 44.2] in.
  - `ROOM_CAM: { b: number; pos: Vector3; look: Vector3 }[]` (room coordinates; laptop near (0, 0.94, 0.13)). Starting values: b 0 pos (−0.95, 1.5, 1.75) look (−0.5, 1.05, 0); b 6.2 same; b 9.5 pos (0.55, 1.35, 1.0) look (0.05, 1.05, 0.1). Tune in Task 7, keeping the tests green.
  - `HOUSE_CAM: CamKey[]` in **story beats** (same format as `CAMERA` in `script.ts`), designed to the `MOVES` directions: an overshoot to the right of the shelf during the descent, a pan into the workshop from the left, the hallway entered from its right end tracking left, and a push-in centred on `DOOR.x + DOOR.width / 2`.
  - `cameraFor(b, char: Vector3, pos: Vector3, look: Vector3): 'room' | 'house'`. Uses `ROOM_CAM` (eased like `cameraAt`) before `WIPE.peak`, and `cameraAt(toStory(b), char, pos, look, HOUSE_CAM)` after.
  - `HOUSE_AT = new Vector3(0, 0, -400)`: where the house sits in the shared canvas. `cameraFor` returns house-local coordinates, and the canvas adds `HOUSE_AT`.

- [ ] **Step 1: Write the failing tests** (`film.test.ts`):

```ts
it('text windows never overlap: each starts ≥0.3 beat after the previous fully fades', () => {
  const w = Object.values(TEXT);
  w.forEach((cur, i) => i && expect(cur[0]).toBeGreaterThanOrEqual(w[i - 1][1] + 0.5 + 0.3));
});
it('text appears only once its visual is complete', () => {
  expect(ASSEMBLY.shelf(TEXT.skills[0])).toBeGreaterThanOrEqual(0.95);
  expect(monitorsOn(toStory(TEXT.projects[0]))).toBeGreaterThanOrEqual(0.95);
  for (const f of ['frame0', 'frame1', 'frame2'] as const) expect(ASSEMBLY[f](TEXT.experience[0])).toBeGreaterThanOrEqual(0.95);
  expect(doorOpen(toStory(TEXT.contact[0]))).toBeGreaterThanOrEqual(0.95);
  expect(TEXT.intro[1] + 0.5).toBeLessThanOrEqual(MOVES[0].from); // intro gone before the room breaks up
});
it('each camera move travels in its direction', () => {
  const c = charState(); const p = new Vector3(); const l = new Vector3();
  const xAt = (b: number) => { characterAt(toStory(b), c); cameraFor(b, c.pos, p, l); return p.clone(); };
  for (const m of MOVES) {
    const a = xAt(m.from + 0.05); const z = xAt(m.to - 0.05);
    if (m.dir === 'right') expect(z.x - a.x).toBeGreaterThan(0.4);
    if (m.dir === 'left') expect(a.x - z.x).toBeGreaterThan(0.4);
    if (m.dir === 'in') {
      const door = DOOR.x + DOOR.width / 2;
      expect(Math.abs(z.x - door)).toBeLessThan(Math.abs(a.x - door) + 0.05);
      expect(z.z).toBeLessThan(a.z);
    }
  }
});
it('the wipe covers the world swap, and one world at a time', () => {
  expect(wipeAmount(WIPE.peak)).toBe(1);
  expect(wipeAmount(WIPE.start - 0.01)).toBe(0);
  expect(wipeAmount(WIPE.end + 0.01)).toBe(0);
  expect(inHouse(WIPE.peak - 0.01)).toBe(false);
  expect(inHouse(WIPE.peak)).toBe(true);
});
it('the room is whole for the intro and scattered by the wipe', () => {
  expect(ASSEMBLY.room(5)).toBe(1);
  expect(ASSEMBLY.room(WIPE.start)).toBeLessThan(0.05);
  expect(roomBeat(5.9)).toBeLessThan(STEPS.whoami[0]);
  expect(roomBeat(WIPE.peak)).toBeLessThan(STEPS.dive[0]);
});
it('cameraAt with explicit CAMERA keys equals the default (story page unchanged)', () => {
  const a = [new Vector3(), new Vector3()]; const b = [new Vector3(), new Vector3()];
  for (const t of [0, 9, 17, 33, 47]) {
    cameraAt(t, new Vector3(1, 0, 0), a[0], a[1]);
    cameraAt(t, new Vector3(1, 0, 0), b[0], b[1], CAMERA);
    expect(b).toEqual(a);
  }
});
```

- [ ] **Step 2: Run** `npx vitest run src/portfolio/film.test.ts`. Expected: FAIL (module missing).
- [ ] **Step 3: Implement** `film.ts` with the interfaces above, and add the opt-in `keys` parameter to `cameraAt` in `script.ts`.
- [ ] **Step 4: Run** `npx vitest run src/portfolio/film.test.ts src/story/script.test.ts`. Expected: all PASS. If the direction test fails, adjust `HOUSE_CAM` / `ROOM_CAM` values, not the test.
- [ ] **Step 5: Ledger** `Task 1: complete`.

---

### Task 2: Chunks (scatter and reassemble by region)

**Files:**
- Create: `src/portfolio/chunks.ts` (pure)
- Create: `src/portfolio/chunks.test.ts`
- Create: `src/portfolio/Chunks.tsx`

**Interfaces:**
- Produces:
  - `chunkOffset(seed: number, dir: [number, number, number], k: number): { dx: number; dy: number; dz: number; rx: number; ry: number; rz: number; s: number }`, where `k` is scatter amount (0 = at rest → all offsets 0, s = 1). Distance = `k · (1.2 + 0.8·hash(seed))` along `normalize(dir + jitter(seed)·0.6)`, spin up to `k · π/2` per axis, `s = 1 − 0.4k`. `hash` is a deterministic 0..1 function of the integer seed.
  - `type Region = { box: Box3; progress: (b: number) => number; dir: (center: Vector3) => [number, number, number]; exclude?: (mesh: Mesh, center: Vector3) => boolean }`
  - `<Chunks regions={Region[]} beat={() => number}>{children}</Chunks>`: a group. In `useFrame`, for each region, the first time `progress < 1` it collects descendant meshes whose centre (in the wrapper's local space) is inside `box`, whose bounding-box sides are all ≤ 2.5 m, and that aren't excluded. It stores each one's rest position, rotation and scale with a seed equal to its collection index. Each frame it applies `rest + chunkOffset(seed, dir(center), 1 − progress)`. When progress is ≥ 0.999 it restores rest exactly, once, and then leaves the mesh alone. Under reduced motion it uses `progress < 0.5 ? 0 : 1`.

- [ ] **Step 1: Write the failing tests:**

```ts
it('is exactly at rest when assembled', () => expect(chunkOffset(7, [1, 0, 0], 0)).toEqual({ dx: 0, dy: 0, dz: 0, rx: 0, ry: 0, rz: 0, s: 1 }));
it('is deterministic (same beat, same pose, either scroll direction)', () => expect(chunkOffset(3, [0, 1, 0], 0.6)).toEqual(chunkOffset(3, [0, 1, 0], 0.6)));
it('moves outward along its direction, further as k grows', () => {
  const a = chunkOffset(5, [1, 0, 0], 0.3); const b = chunkOffset(5, [1, 0, 0], 0.9);
  expect(a.dx).toBeGreaterThan(0); expect(b.dx).toBeGreaterThan(a.dx); expect(b.s).toBeLessThan(a.s);
});
it('different seeds scatter differently', () => expect(chunkOffset(1, [1, 0, 0], 1)).not.toEqual(chunkOffset(2, [1, 0, 0], 1)));
```

- [ ] **Step 2: Run** `npx vitest run src/portfolio/chunks.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** `chunks.ts`, then `Chunks.tsx`.
- [ ] **Step 4: Run** the same command. Expected: PASS. `npx tsc -b` is clean.
- [ ] **Step 5: Ledger** `Task 2: complete`.

---

### Task 3: Room opt-in for the warm screen glow

**Files:**
- Modify: `src/frontier/scenes/LaptopScene/LaptopScene.tsx` (`roomLaunch` gets `glowColor: '#4cc9ff'`; the screen point light reads `roomLaunch.glowColor` each frame)

- [ ] **Step 1:** Add the field (default `'#4cc9ff'`, today's colour), and in the existing `useFrame` set `light.current.color.set(roomLaunch.glowColor)` only when it differs.
- [ ] **Step 2: Verify** with `npx tsc -b` and `npm test`: all green. `/launch` is unchanged (the default colour is identical; the screenshots are compared in Task 7).
- [ ] **Step 3: Ledger** `Task 3: complete`.

---

### Task 4: The canvas

**Files:**
- Create: `src/portfolio/PortfolioCanvas.tsx`
- Create: `src/portfolio/glow.ts` (`glowScreen(): CanvasTexture`: a warm radial gradient `#fff3dc` → `#ffb45a` → `#3a1c08` with no text, using `canvasTex` from `src/showcase/brand.ts`)

**Interfaces:**
- Consumes: `film`, `cameraFor`, `inHouse`, `toStory`, `roomBeat`, `roomLid`, `roomGlow`, `ASSEMBLY`, `HOUSE_AT` (Task 1); `Chunks`, `Region` (Task 2); `roomLaunch.glowColor`, `roomLaunch.warm`, `roomLaunch.screen`, `screenAnchor` (LaptopScene); `journey` (frontier timeline); `story`, `getUI`, `setUI` (story/state); `House`, `Bookshelf`, `Workshop`, `MONITORS`, `Character`, `charNow`; `FRAMES_X`, `DOOR`, `SHELF_X`, `WORKSHOP_X`, `BACK_Z`.
- Produces: `default export PortfolioCanvas()`.

- [ ] **Step 1: Drive the shared state from `film.beat` each frame** (in one `Driver` component that runs first). Set `journey.world = inHouse(b) ? 1 : 0`; set `journey.cam = roomBeat(b) / ROOM_BEATS`, `journey.lid = roomLid(b)` and `journey.glow = roomGlow(b)`; set `story.beat = toStory(b)`. `journey.boot` comes from `playBoot` on the page.
- [ ] **Step 2: Camera.** Call `cameraFor` and add `HOUSE_AT` in the house. Damp with `1 − exp(−dt·4)` as `StoryCamera` does, but snap when the target is more than 30 m away (the world swap). Use small pointer parallax (x 0.08, y 0.04). The open-monitor flight copies `StoryCamera`'s `MONITORS` branch, plus `HOUSE_AT`.
- [ ] **Step 3: Worlds.** The room is `<Chunks regions={[room]}><LaptopScene /></Chunks>` at the origin. The `room` region box is `x −3..3, y 0..3, z −2..2`; `dir` points away from the laptop (`center − (0, 0.94, 0.13)`, y biased +0.3); `exclude` drops meshes within 0.45 m of `screenAnchor.center`. The house is a group at `HOUSE_AT` with `visible={inHouse}` holding `<Chunks regions={[shelf, workshop, frame0..2, hallway]}>` around `House`, `Bookshelf`, `Workshop` and `Character`. Region boxes, in story coordinates:
  - shelf: x `SHELF_X ± 1.2`, y 0..3, z `BACK_Z..BACK_Z + 1`; dir up and back.
  - workshop: x `WORKSHOP_X ± 1.6`, y 0..2.5, z `BACK_Z..0`, excluding the character; dir sideways from `WORKSHOP_X`.
  - frame i: x `FRAMES_X[i] ± 0.7`, y 0.6..2.6, z `BACK_Z..BACK_Z + 0.4`; dir toward the camera (+z).
  - hallway: x `14..DOOR.x − 0.2` and `DOOR.x + DOOR.width + 0.2..26`, y 0..3.2, z `BACK_Z..1`, excluding the character; dir away from the door's centre x.
- [ ] **Step 4: Grade.** Background and fog per world, switched each frame like `LaunchCanvas`'s `Atmosphere`: room `#0b0907` with fog 3–12, house `#0d0b0a` with fog 14–40. Room lights: a warm key `spotLight` `#ffb066` at intensity 6 from the window or desk side, aimed at the desk; a cool `hemisphereLight` `#3a4a6a` / `#0a0806` at 0.35. On mount set `roomLaunch.warm = true`, `roomLaunch.glowColor = '#ffb066'` and `roomLaunch.screen = glowScreen()`; restore the defaults and dispose on unmount. House: add the same cool hemisphere at 0.25 so the grade matches. Bloom and vignette as on `StoryCanvas`, gated by `effects`.
- [ ] **Step 5: Verify** that `npx tsc -b` is clean.
- [ ] **Step 6: Ledger** `Task 4: complete`.

---

### Task 5: Scroll timeline and glow wipe

**Files:**
- Create: `src/portfolio/timeline.ts`
- Create: `src/portfolio/GlowWipe.tsx`

**Interfaces:**
- Produces: `buildFilmTimeline(track: Element, o: { cue: Element | null; progress: Element | null }, reducedMotion: boolean): () => void` (modelled on `src/story/timeline.ts`, tweening `film.beat` from 0 to `TOTAL`); `<GlowWipe />`.

- [ ] **Step 1: Implement the timeline.** Scrub `reducedMotion ? true : 1.4`, `end: 'bottom bottom'`, cue fade at 0.2, `tl.set({}, {}, TOTAL)`, `clearScrollMemory('manual')`.
- [ ] **Step 2: Implement `GlowWipe`.** A fixed full-screen div (z-index between the stage and the HUD) whose `background` is `radial-gradient(circle at X Y, #fff3dc 0, #ffb45a R·0.55, rgba(58,28,8,0) R)`. Each rAF frame, `R = wipeAmount(film.beat) · 1.6 · hypot(innerWidth, innerHeight)`. X and Y come from `screenAnchor.center` projected through the current camera; the canvas writes them to an exported `wipeOrigin = { x, y }` each frame in the room, and they stay frozen after the swap. Opacity is `min(1, wipeAmount·1.4)`. Under reduced motion it's a flat `#ffe2b8` fade with the same opacity.
- [ ] **Step 3: Verify** that `npx tsc -b` is clean.
- [ ] **Step 4: Ledger** `Task 5: complete`.

---

### Task 6: Page, HUD, typography, route

**Files:**
- Create: `src/pages/Portfolio.tsx`
- Create: `src/portfolio/portfolio.module.css`
- Modify: `src/App.tsx` (lazy route `/portfolio`, same `Suspense` fallback as the others)

**Interfaces:**
- Consumes: `film`, `TEXT`, `TOTAL`, `VH_PER_BEAT`, `toStory` (Task 1); `buildFilmTimeline`, `GlowWipe` (Task 5); `fade` (story/script); `useUI` and `setUI` (story/state); `playBoot` (frontier timeline); `portfolioData`; `useSmoothScroll` (showcase/Sections) for Lenis.

- [ ] **Step 1: Page shell.** Copy-adapt from `src/pages/Story.tsx`: WebGL check, Classic fallback, loader, the HUD fade loop (driving `TEXT` against `film.beat`), and the case-study dialog for an opened project. Don't import from `Story.tsx` and don't edit it. On load, call `playBoot` and then enable scroll. The track height is `TOTAL · VH_PER_BEAT` vh. Scene nav jumps to each `TEXT[x][0] + 0.3` beat.
- [ ] **Step 2: HUD content.** Intro: name (title size), title, tagline. About: story and stats. Skills: the five books as buttons that open the book panel through `setUI({ book })`. Projects: a list of project buttons that open the case study through `setUI({ project })`. Experience and education: milestones. Contact: email and CTA pills. The top-left wordmark is `SANGRAM DEY` (JetBrains Mono 600, 0.85rem, letter-spacing 0.2em), fixed. No SD.
- [ ] **Step 3: Typography and scrims** in `portfolio.module.css`, using the Global Constraints sizes. Load Inter, Fraunces and JetBrains Mono. Each `.panel` gets `::before` with `radial-gradient(ellipse at center, rgba(8,6,5,0.72), transparent 70%)` inset −3rem, plus `backdrop-filter: blur(2px)` at most. Each panel has a side class: intro, about and skills on the left (the room or shelf focal point is on the right); projects left; experience right; contact left. Check each against its scene's shot in Task 7 and swap if the focal point is on that side. At ≤ 820px: panels sit at the bottom with full width and a solid `rgba(11,8,6,0.82)` backing, and the 3D sits above.
- [ ] **Step 4: Route.** `App.tsx` gets `const Portfolio = lazy(...)` and `<Route path="/portfolio" ...>`. Nothing else in `App.tsx` changes.
- [ ] **Step 5: Verify** that `npx tsc -b`, `npm run build` and `npm test` are all green.
- [ ] **Step 6: Ledger** `Task 6: complete`.

---

### Task 7: Browser QA and old-route comparison

- [ ] **Step 1:** `/Portfolio/portfolio` at 1920×1080, 1366×768 and 390×844. Screenshot the midpoint of every `TEXT` window and every `MOVES` window. Pass if there's no SD, no text over the focal object, and the text is readable on its scrim.
- [ ] **Step 2:** Scrub slowly down, then back up, through the whole page, with screenshots every ~2 beats in both directions at 1366×768. Pass if the screenshots at the same beat match in both directions, with no pops at the wipe, and chunks rest exactly when assembled.
- [ ] **Step 3:** Nav-jump from Contact to Intro and from Intro to Projects: a single world, the right camera, and the right chunk state.
- [ ] **Step 4:** Click a skill book and a project monitor or list item: the panel opens, and closing it returns to the scroll shot.
- [ ] **Step 5:** Re-capture the Task 0 positions on `/launch`, `/story` and `/showcase` and compare them with the baseline. Pass if they're visually identical (allowing for idle animation timing only).
- [ ] **Step 6:** `read_console_messages` shows no errors on any route. Share the key screenshots with the user, and summarise the files changed and the visual improvements.
