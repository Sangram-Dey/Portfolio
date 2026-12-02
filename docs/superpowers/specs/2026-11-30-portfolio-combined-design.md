# /portfolio: the coding room, a glow wipe, then the house journey

Date: 2026-11-30 · New route `/portfolio`. `/launch`, `/story`, `/showcase` and every other route stay exactly as they are.

## Why

The user wants one portfolio experience that combines the best of two existing pages: the detailed coding room
from `/launch` (intro) and the six-scene house journey from `/story` (About → Skills → Projects → Experience →
Contact). The current pages have three problems the user named. A gold "SD" emblem floats over the name. The
text is small and easy to miss. Scene changes all feel the same. The old pages stay untouched so the user can
compare all the versions side by side.

## Goals

- One scroll page at `/portfolio`: coding room → glow wipe → house descent → bookshelf → workshop → hallway → front door.
- No gold SD anywhere. The brand is a small text wordmark `SANGRAM DEY` in the top-left HUD.
- The laptop screen's glow grows into a clean light wipe that carries the visitor from the room into the house.
- Each scene change has its own camera direction and a chunk effect: things break apart or snap together, scrubbed by scroll, smooth both ways.
- Big, high-contrast text in safe zones that never overlap the 3D focal point.
- Each text beat shows only while its matching visual is on screen; two scenes' text never stack.

## Non-goals

- No change to how `/launch`, `/story`, `/showcase`, `/`, `/cinematic`, `/journey` or `/classic` look or behave.
- No new content: data comes from `portfolioData` and `projects.ts` as it is today.
- No new npm dependencies.

## Anti-goals (failure even if it "works")

- Any old route looks different after this work (checked by before/after screenshots).
- Text overlapping the character, monitors, books, frames or door at any scroll position.
- Chunks that pop, snap or jitter when scrolling backwards.
- Two scenes' text visible at the same time.

## Approaches considered

- **A. Glow wipe (chosen):** the `/launch` room plays its intro. The laptop glow expands to fill the screen and
  clears onto the `/story` house at the top of the stairs. The `/story` bedroom is skipped, so the page has one
  bedroom. The two 3D worlds stay separate, and the cut is hidden inside the light.
- **B. One continuous house:** rebuild the coding room inside the house's upstairs bedroom. This gives the most
  seamless camera, but the two scenes differ in scale, lighting and character. It costs far more before any chunk
  work starts.

User picked A.

## How old pages stay untouched

- New files live under `src/portfolio/` plus `src/pages/Portfolio.tsx` and one route in `App.tsx`.
- Shared 3D pieces are reused as they are: the room (`LaptopScene`, `DeskSetup`), the house (`House`, `Bookshelf`,
  `Workshop`, `Character`) and the story state (`story.beat`, `setUI`).
- Effects (chunks, lighting, the wipe) are added from outside, by wrapping or adding to the new canvas, not by editing those files.
- The only allowed edits to shared files are **opt-in parameters whose defaults reproduce today's behaviour
  exactly**. Example: `cameraAt(b, char, pos, look, keys = CAMERA)`. Each one is listed in the plan.
- Before/after screenshots of `/launch`, `/story` and `/showcase` at the same scroll positions must match.

## The film (one scroll timeline, in beats)

Beats are the page's own. The house part maps onto the story script: `storyBeat = 8.8 + (b − WIPE_END)`, so the house
keeps its tested character walk, door and monitor timings.

| # | Beats (page) | On screen | Camera | Chunk effect | Text (and when) |
|---|---|---|---|---|---|
| 1 | 0 – 6 | The coding room boots (RGB warm), the lid opens, the screen glows | Room framed on the **right** third; the left 45% is calm negative space | none | **Intro identity**: name, title, one-line tagline, in the left zone (1 → 5.5) |
| 2 | 6 – 9 | The desk, monitor, shelf and props **break into floating chunks** and drift out of frame. The laptop and its glow stay | Glides **left → right** past the desk | room props scatter outward, with spin, by scroll | **About** and career snapshot, left zone (6.6 → ends before the wipe peak) |
| 3 | 9 – 10 | The laptop glow expands into a warm light wipe that fills the screen, then clears onto the house at the top of the stairs | cut hidden at the peak (9.5) | — | **About** stays on screen: the HUD sits above the wipe, on its scrim, so the text doesn't flicker out and back in |
| 4 | 10 – ~15 | The character walks down the stairs. The bookshelf and skill books **reassemble from chunks** as he arrives | **Vertical descent** paired with a **right → left** sweep that settles on the shelf | shelf + books assemble | **About** continues from 10.4, out before assembly ends. Then **Skill Books** (interactive) once the shelf is whole |
| 5 | → Workshop | He walks to the workshop. The monitors and desk hardware **slide and snap together** from pieces, then power on one after another | Smooth **left → right** pan | workshop desk + 3 monitors assemble, then `monitorsOn` | **Projects**, once monitors are on |
| 6 | → Hallway | He walks the hallway. The milestone frames **unfold from fragments** as each enters focus | **Right → left** tracking shot | each frame assembles as it enters focus (rightmost first: latest milestone first, as on a résumé) | **Experience** (Viacon) and **Education** |
| 7 | → Front door | The hallway **parts outward into chunks**, revealing the glowing doorway. The door opens and he waves | **Centred push-in** on the door | hallway walls/frames scatter outward, away from the door's centre | **Contact** and CTA links |

The builder chooses exact beat numbers and camera keys inside these rules:
- Each transition's camera moves in the stated screen direction for the whole window. A unit test checks the sign of the camera's x-motion per window.
- Text windows never overlap: each one fully fades out at least 0.3 beat before the next fades in. Unit-tested.
- Each text window starts after its visual settles (assembly ≥ 0.95, monitors on, door open) and ends before the next transition starts. Unit-tested against the same progress functions the 3D uses.

## Chunk effect (one reusable piece)

A `Chunks` controller wraps a world group and takes a list of **regions**, each a box in world space plus a
`progress(beat) → 0..1` (0 = scattered, 1 = assembled) and an outward direction.

- Every mesh whose world-space centre falls in a region becomes a chunk, except structural meshes (any bounding-box side > 2.5 m: walls, floors, ceilings), which never move. When the region is not assembled, the mesh's
  rest transform gets an offset (outward direction × distance, deterministic per-mesh jitter, spin up to ~90°, scale toward 0.6).
- It is a pure function of the progress value, so it scrubs forward and backward identically with no state.
- When progress is 1, the mesh is restored exactly to its rest transform. Interactions (opening a book or a monitor) only happen
  when assembled, so they don't conflict with the effect.
- Reduced motion: chunks snap (no flying). The wipe becomes a short fade.
- Per-mesh chunks are enough (shortcut). Splitting single meshes into many shards is out of scope unless the per-mesh look reads as too sparse in QA.

## The room restyle (scene 1)

All of it is added inside the new canvas, so the shared room code is unchanged:
- **Lighting:** a warm amber key from the window or desk side, plus cool, deep-blue low ambient fill. RGB strips use the existing `roomLaunch.warm`.
- **Atmosphere:** light, warm-dark fog for depth. Bloom and vignette as on `/launch`.
- **Screen glow:** a warm area light at the laptop screen, so the glow reflects on the desk surface.
- **Camera:** the new page's own room camera, not the `/launch` CameraRig path. Laptop and character on the right third, text space on the left.
- The room's terminal and screen animations may run as decoration. The **GuideBar captions are not used** on this page: their skills and build lines would show
  skills content before the Skills scene and break text-to-visual sync.
- **Grading match:** the house scenes get the same grade (warm key, cool ambient, same fog colour family), so scene 1 and the house feel like one film.

## The glow wipe

- A DOM overlay: a radial gradient centred on the laptop screen's projected position (updated each frame). Its radius grows to cover the viewport by the peak, then the
  overlay fades out over the house.
- The 3D swaps from room to house at the peak, when the screen is fully covered.
- Scrubbing back reverses it exactly: the overlay is a pure function of the beat.

## Typography and HUD

- Hero name / scene titles `clamp(2.5rem, 5vw, 4.5rem)` Fraunces 600. Section headings / key statements
  `clamp(1.5rem, 2.8vw, 2.5rem)`. Body `1.0625–1.125rem`, line-height 1.55, `max-width: 52ch`. Tags and metadata
  13–14px JetBrains Mono in bordered pills. Inter is loaded for body text.
- **Scrim:** a soft radial dark gradient or low-opacity frosted backing behind each text block, not a heavy box.
  Text contrast meets WCAG AA against the brightest frame.
- **Safe zones:** text in the left or right third, opposite the shot's focal point. Each scene declares its side.
  Mobile (≤ 820px): 3D in the top half, text in a scrimmed panel at the bottom.
- The top-left wordmark `SANGRAM DEY` in small crisp type, fixed in the HUD. Scene nav as on `/story`.
- The HUD and case-study panels are new files modelled on `/story`'s. `Story.tsx` itself is not edited.

## Constraints

- three / R3F / drei / postprocessing / GSAP ScrollTrigger / Lenis, all already installed.
- Keep `Pacer`, `weakGpu`, `PerformanceMonitor`, and DPR caps as on the other pages.
- One canvas holds both worlds, separated in space like `/launch`'s stage, with only the active one visible.

## Verification

1. `npx tsc -b`, `npm run build`, `npm test` all pass.
2. No gold SD on `/portfolio`. No text over 3D focal objects at each scene's midpoint (1920×1080, 1366×768, 390×844).
3. Scrub slowly down and back up through every scene: directions, chunks, wipe and text sync all hold. No snaps.
4. `/launch`, `/story`, `/showcase` before/after screenshots match.
5. Summary of files changed and visual improvements.

## Left to the builder

- Exact beat numbers, camera keys and region boxes (within the rules and tests above).
- Light positions and intensities, the fog range, and the scrim shape.
- Chunk offset distances, spin, and per-region outward directions.

---

## Revision 2 (2026-11-30): room → laptop screen → showcase (no house)

User direction: no two-floor house on this page. The laptop screen leads into the existing showcase sections.
`/launch`, `/showcase` and `/story` stay untouched. This revision replaces the house scenes above.

| # | Page beats | On screen | Camera move | Chunk / assembly | Text (side) |
|---|---|---|---|---|---|
| 1 | 0 – 6 | Coding room boots, warm grade, laptop glows | room on the right third | — | Hook lines (left): "Every developer has a story. Mine starts at this desk." |
| 2 | 6.2 – 9.0 | Desk props break into chunks and clear. The laptop screen now shows the hero (name + title) | glide **left → right** | room props scatter | — |
| 3 | 9.0 – 10.8 | Camera pushes into the screen; its glow wipes to the stage (peak 10.0) | push **in** | — | — |
| 4 | 10.8 – 13.2 | Hero: the same name + title, full size | hold | — | Identity (centre-left, title size) |
| 5 | 13.8 – 20.6 | About | glide **left → right** | — | About + snapshot (left) |
| 6 | 21.2 – 29.8 | Skills constellation assembles from scattered points; groups light in turn | sweep **right → left** | constellation scatter → whole | Skill groups as cards (right), lit group synced |
| 7 | 30.4 – 43.2 | Project windows slide in and snap together from fragments; projects cycle | pan **left → right** | windows fragments → whole | Project card (left): name, description, features, tags, links |
| 8 | 43.8 – 49 | Windows break apart outward and clear | centred push **in** | windows whole → scattered | Contact + CTAs (centre-left) |

- No SD monogram. The wordmark is `SANGRAM DEY`. The showcase's giant section word stays behind the 3D, hidden in the room.
- Reused read-only: `Constellation`, `Windows` (driven through `show.p` / `show.section`, mapped from the page beat so the lit group and current project follow the text), and `ShowcaseWords`.
- One opt-in shared edit: `Constellation` gets `scatter?: boolean` (default off: unchanged on /launch and /showcase).
- The `/story` `cameraAt` opt-in from revision 1 is reverted (unused now).
- Tests: text windows don't overlap; text appears after its visual completes and leaves before the next move; each move goes in its direction; the wipe covers the swap.
