# /portfolio polish: loop, screen dive, character sync, smooth pacing, richer reveals

Date: 2026-11-30 · Route `/portfolio` only (`/launch`, `/showcase`, `/story` untouched; shared files get opt-ins whose defaults change nothing).
Builds on: `docs/superpowers/specs/2026-11-30-portfolio-combined-design.md` (revisions 2–3).

## What I found (evidence from the running page, headless Chromium, 1366×768)

| # | Problem you saw | Root cause (verified) |
|---|---|---|
| 1 | The end never loops back to the laptop screen | The loop check runs only when the scroll position changes, plus once 0.9 s later. The scrubbed timeline lags behind the scroll (it was at beat 13.7 of 91.2 then), so the check gives up and nothing ever re-checks. Logged with a temporary probe. |
| 2 | The zoom through the laptop screen isn't clean | The dive path is hard-coded, not aimed along the screen. At beat 9.3 the camera goes **through the chair back and the character's head** (the chair fills the frame). It reaches the laptop at an angle, and a flat orange glow hides the cut instead of a real match. |
| 3 | The first screen and character aren't in sync | (a) The opening shot crops him at the right edge mid-wave. (b) The lid opens at page beat 2.5 (room beat 2.1), while he's still turned round waving: in the room's own story the lid opens when he turns back (room beat 2.5). (c) Between page beats 6.0 and 6.4 the room story is fast-forwarded through whoami → skills → build → CI. The monitors flash through all of it, and his typing pose flickers on and off. |
| 4 | The room "break into chunks" barely shows | At beat 7.5 (should be half-scattered) the monitors and desk haven't moved. Which meshes actually join the chunk region needs checking (likely merged or oversized meshes, or the laptop-exclusion radius catching too much). |
| 5 | Too fast to read | Native scroll + 1.4 s scrub feels jumpy, and reading windows are short: a skill branch's text is up for 1.8 beats ≈ 0.8 screen of scrolling. |
| 6 | Reveals feel samey | Text only fades and slides. Project tiles have 7 travel directions but no flips, masks, folds or spirals. Skill nodes just scale. |

## The plan

### 1. Loop that always fires (fix #1)
- A frame-driven check (GSAP ticker) on `film.beat` itself: once the beat has sat at the end (≥ TOTAL − 0.02) for 0.8 s, jump to the top. The jump is immediate through Lenis, the scrub tween is finished, and the beat is set to 0.
- Pure helper `loopReady(beat, heldMs)` + unit test; browser check: scroll to the bottom → back at the top within 2 s, same picture.

### 2. A real dive through the laptop screen (fix #2)
- Aim the dive at the screen using the laptop's measured `screenAnchor` (centre + normal), like `/launch`'s camera rig. Over-the-shoulder → square on the screen → along the normal to 2 cm from the glass, looking straight through. The path is checked to stay clear of the chair and head.
- The character dissolves as the camera passes him. This reuses the room's own guide dissolve, through a new opt-in `roomLaunch.guideFade` (default off).
- **Match cut instead of a glow wipe:** the laptop screen shows a pixel-matched copy of the hero layout (name + title centred, same type). When the screen fills the viewport, the 3D swaps to the stage and the DOM hero appears in exactly the same place. A short soft bloom pulse (not a flat orange sheet) covers the swap. The way home is the same in reverse.
- Test: the dive path's distance to the seat/head stays > 0.25 m; the last dive frame's screen rect covers the viewport.

### 3. First screen and character in sync (fix #3)
- One source of truth: the room's own story steps. The page drives the **room beat**, and lid, glow, his greeting and typing all follow it exactly as on `/launch`: hello and wave → turns back → lid opens → types `npm run dev`.
- No fast-forward: a new opt-in `roomLaunch.forceScreen` (default off) lets the laptop show the hero without advancing the room story. The monitors keep `npm run dev`'s output, and his typing finishes naturally.
- Opening framing derived from the laptop's anchor (not hard-coded): his whole upper body and face in the right third during the wave, the hook text in the left third.
- Tests: lid opens only after his greeting has ended; the room beat never moves faster than 1.5 room beats per page beat.

### 4. A visible room break-up (fix #4)
- Log which meshes the room region collects. Then fix the cause (region box, exclusion radius, or chunking merged meshes by their sub-parts) so the monitor, shelf, lamp, mug and props visibly peel away left → right as the camera glides.

### 5. Smooth scroll and slower pacing (fix #5)
- Lenis smooth scrolling (already installed; same settings feel as `/showcase`), with the scrub shortened to 0.6 s so text doesn't lag twice.
- Slower beats: 60vh per beat (was 45). Reading windows of at least 3 beats for hero, about, each skill branch and each project.
- Gentle snap: when you stop scrolling, it eases to the nearest reading hold (centre of a text window), so you land on readable frames.

### 6. Richer reveals, in sync with scroll (fix #6)
All driven by the page beat (so they play backwards too), not by time:
- **Text:** headings rise line by line through masks with a slight 3D tilt (rotateX), and kickers type on. Lists stagger in, and tags pop with a small overshoot.
- **Skill nodes:** spin in with scale overshoot. A ring shockwave pulses from the hub when a branch lights, and labels wipe in behind a mask.
- **Projects:** 4 new 3D motions added to the existing 7:
  - **flip:** tiles flip in like cards
  - **helix:** tiles spiral in around the window's axis
  - **fold:** the window unfolds like an accordion
  - **mask:** a scan line sweeps and reveals the screen, using a clipping plane

  Seven different entrances are picked from the 11, no two alike in a row. Exits vary too (scatter, flip-out, fold-up, dissolve) instead of always scattering.
- Tests: every new motion is exactly at rest when assembled, deterministic, and differs from its neighbours.

### 7. Checks
- `tsc`, lint, build, full test suite.
- Headless-browser pass at 1366×768 and 390×844 with screenshots at:
  - the wave
  - each step of the dive
  - the hero match cut
  - each skill branch
  - each project entrance
  - contact
  - the way home
  - the loop
- Compare `/launch` against its earlier shots (shared opt-ins off).

## Order
1 → 3 → 2 (the dive builds on the synced room) → 4 → 5 → 6 → 7.
