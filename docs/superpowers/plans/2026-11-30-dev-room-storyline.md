# Dev room storyline: plan

The room scene (before the bike ride) becomes a short story that runs on scroll: the guide greets you,
the three screens tell who he is, the laptop runs a real-looking command, and that command opens the city.

## 1. Storyline (scroll order)

The room currently has 7 beats before the dive into the laptop (`PORTAL_AT = 7` in `animation/timeline.ts`).
This sequence needs **12 beats**. Everything after the portal moves with it automatically (`beatAtZone` is
derived from `PORTAL_AT`). The laptop drives the story: each command he runs there wakes the next screen.

| # | Beats | Camera / guide | What the screens show |
|---|---|---|---|
| 1 | Click (boot) | Wide 3/4 shot of the dark room | Room powers on: RGB strips, lamp. **Phone** shows the live clock (bigger, lock-screen look) |
| 2 | 0 – 1.5 | Guide swivels to you, waves, says hello | Screens idle (dim wallpaper) |
| 3 | 1.5 – 3 | Guide turns back to the laptop and types; camera over his shoulder | **Laptop** lid opens: `cd ~/frontier`, `npm run dev` gives Vite-style output (`VITE v5 ready in 412 ms`, `➜ Local: http://localhost:5173/`). The left screen wakes |
| 4 | 3 – 4.5 | Camera drifts to the left vertical screen | **Left screen** green terminal log: `$ whoami`, then name, role, location |
| 5 | 4.5 – 6.5 | Holds on the left screen, slow push in | Log continues: `$ cat skills.json`, skills stream in group by group (frontend, backend, database, cloud, AI, payments) from `src/data/skills.ts`; then `$ git log --oneline` lists milestones from `story.ts` |
| 6 | 6.5 – 7.5 | Back over his shoulder to the laptop | **Laptop**: `npm run build`, Vite build output (modules transformed, `dist/` file sizes, `✓ built in 3.2s`), then `git push origin main` |
| 7 | 7.5 – 9.5 | Camera moves to the middle monitor | **Middle screen**: GitHub Actions-style run of `deploy-frontier.yml`, triggered by the push: checkout → install → lint → test → build → deploy. Each job goes from spinner to green check in turn, with a log pane; ends on a green **Deployment successful** banner |
| 8 | 9.5 – 10.5 | Camera returns to the laptop | **Laptop**: `✓ BUILD SUCCESS`, then the screen opens a live view of the city with the bike waiting on the road (the world rendered into the laptop screen) |
| 9 | 10.5 – 12 | Camera zooms into the laptop screen, flash | You go through the screen into the city, and the bike ride (your journey) starts |

All text types on as you scroll and un-types when you scroll back, like the laptop code today, so it always
stays in sync with the scroll. The guide's caption bar line changes per step (new lines in `story.ts`).

The city preview in step 8 is the real world scene rendered into a small texture on the laptop screen, only
during beats 9.5–12 and at low resolution, so it costs nothing the rest of the time. At the dive, the camera
cuts to the same shot full screen, so the hand-off is seamless.

## 2. Screens (code)

- **`Screens.ts`**: replace `summaryScreen` and `clockScreen` with:
  - `logScreen` (left, portrait): monospace green on black, scanline tint, blinking cursor, auto-scrolls up.
  - `ciScreen` (middle, 16:9): workflow name, job list with status icons, live log pane, run timer.
  - `phoneScreen`: keep, bigger clock, a lock-screen look.
- **`LaptopScene.tsx`**: replace the static `CODE` string with a scripted terminal session (prompt, command,
  output lines, each with its own scroll window), drawn by the same canvas texture.
- One shared helper: `typedScript(lines, progress)` that returns what is visible at a progress value. Used by
  all three screens and covered by a small unit test.
- Redraw only when the visible text changes (today the screens redraw every second whether they changed or not).

## 3. Guide's wave (the bug in the screenshot)

The arm goes straight up with the forearm in line, so it reads as "raising a hand", not a wave. The pose
numbers I set should give an elbow at about shoulder height, so the pose maths or the seated base pose is
off somewhere. Fix: measure the shoulder, elbow and hand bone positions in the running scene, correct the
`wave` pose until the elbow sits at shoulder height with the forearm bent up about 90°, and add a test in
`poseEngine.test.ts` that checks the elbow and hand heights for the wave pose.

## 4. 360° room view

Drag (or swipe) orbits the camera around the room; letting go eases back to the story shot, and scrolling
always wins. It's layered on the scroll camera in `CameraRig.tsx`, with no OrbitControls, so the story path
stays in charge. The room only has a back wall and a right wall today, so 360° needs:
- left and front walls, a ceiling, a door and a window with a night city glow outside
- a floor rug, and props so no direction looks empty

## 5. Developer room props

Guitar on a wall stand, cricket bat and ball leaning in a corner, headphones on a hook by the desk, bookshelf
with programming books, poster/whiteboard with a system diagram, plant, keyboard and mouse already there,
server/NAS box with blinking LEDs under the desk, bean bag, sticky notes on the monitor bezel.

Two ways to get them (see question below):
- **CC0 models** (Poly Pizza / Quaternius / Kenney): better looking, about 1–3 MB more to download.
- **Built from simple shapes in code**: zero downloads, stylised low-poly look.

## 6. Smoothness

- Guide and screens skip work while hidden (guide done earlier this session).
- Screen canvases redraw only on change.
- New props merged by material (`utils/mergeByMaterial.ts` already exists) so the room stays a few draw calls.

## Decisions (2026-11-30)

- Props: free CC0 models; each file is shown to you (name, source, size) before it's downloaded.
- 360°: drag to look around at any time in the room; letting go or scrolling eases back to the story shot.
- Room length: 11 beats, then 12 after the laptop-first resequence.

## Order of work

1. Fix the wave (section 3), check it in the browser.
2. Typed-script helper + laptop terminal (dev, build, push, success) + timeline stretch to 12 beats.
3. Left log screen, middle CI/CD screen, phone clock.
4. Camera path: laptop, left screen, laptop, middle screen, laptop, dive.
5. City preview on the laptop screen and the seamless hand-off into the ride.
6. Walls, ceiling, props.
7. Drag-to-orbit 360°.
8. Browser check of the whole room sequence into the bike ride, then tests and type check.
