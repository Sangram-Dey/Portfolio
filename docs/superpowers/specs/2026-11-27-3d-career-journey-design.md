# The Commute: 3D career-journey portfolio

Status: approved by owner · 2026-11-27 · branch `feat/3d-career-journey`

## Intent

Sangram's portfolio is a standard 2D React page today. He wants a 3D, scroll-driven site that recruiters remember, in the spirit of two references:

- **sebastien-lempens.com**: an avatar rides through a 3D world as you scroll, with words placed in the scene and sound.
- **igloo.inc**: frosted-glass and ice materials, text that scrambles into place, objects that dissolve into particles and re-form, and a calm, premium palette.

The site tells one story: his career, as a single ride. It shows his work, not his hobbies. The café racer is simply how the visitor travels through the story; no section is about bikes, mountains, travel or dogs.

## Goals

- A visitor understands who he is, where he worked, what he built and what he knows, in one scroll.
- A memorable signature moment in every chapter.
- Content stays in `src/data/*`, so updating the resume never means touching 3D code.
- It runs smoothly on a mid-range laptop and is still usable on phones.

## Non-goals

- Photorealism. The style is **stylized premium** (decided 2026-11-27).
- Free-roam or joystick driving. Scroll is the only control.
- A CMS or backend.

## Anti-goals (a failure even if it works)

- Content a recruiter can't find within 30 seconds, or can't read.
- Mixed art styles, such as realistic models next to flat shapes. The realism test showed that this looks wrong.
- A long blank loading screen, or a page that stutters on scroll.
- Hobby keyword sections.

## Constraints

- Keep the existing stack: React 19, Vite 8, TypeScript, deployed to GitHub Pages under `/Portfolio` (see `.github/workflows/deploy.yml`, `BrowserRouter basename`).
- Models must be free with clear licences (CC0 or CC-BY). Credits go on a credits panel, as Sébastien does.
- Total first load ≤ 8 MB before the Start button. Each chapter's assets load as you approach it.
- Asset downloads need the owner's approval, file by file.

## Approaches considered

| Approach | Trade-off | Verdict |
|---|---|---|
| Mountain trail ride | Memorable, but says little about engineering | Dropped |
| Dev studio diorama with a robot guide | Clear, but a static room; felt cartoonish built from basic shapes | Dropped |
| Photoreal object morphs (laptop → particles) | Real textures, but mixed styles and heavy assets | Dropped after the realism test |
| **The Commute: avatar rides through career districts, stylized premium, with igloo-style transitions** | Most work up front (avatar, path, districts), but the strongest story and closest to both references | **Chosen** |

## Experience design

### Entry

1. **Loader**: "SANGRAM DEY" scrambles out of `-=+` characters while chapter 1 assets load. A progress line shows below it.
2. **Start gate**: a Start button with a "sound on / off" choice, and a "classic view" link to the 2D fallback.

### The ride

Scroll moves a progress value from 0 to 1 along one spline road. The camera chases the rider, with authored camera moves per chapter. The palette is pale, frosted and calm (igloo-like), with one warm accent colour for the road and the call to action. Lighting shifts gradually from dawn (Origin) through day to night (The lab) and back to warm (Arrival).

| # | Chapter | Progress | Signature moment | Content (from `src/data`) |
|---|---|---|---|---|
| 1 | Origin, 2019–23 | 0.00–0.12 | Rider pulls out past a frosted-glass university; the title scrambles in | Degree, university, CGPA |
| 2 | Bitcanny, 2022–25 | 0.12–0.32 | Marketplace district. Howzy and Activity Time are glass buildings with live product screens; Stripe and OpenPix are glowing gates the rider passes through | Role, dates, bullets, the 2 products |
| 3 | Skills bridge | 0.32–0.45 | The road ahead assembles itself from keycaps, one group at a time (frontend, backend, AI, payments) | Skill categories |
| 4 | Viacon, 2025–now | 0.45–0.65 | AI district. Corda and Semgrades are towers, with data streaming between them | Role, dates, the 3 products |
| 5 | The lab | 0.65–0.85 | Night. Following Sourcework's real flow: a PDF drops into the "shredder", splits into passages that become a point cloud, a question pulls the matching points into an answer with citations, fields are extracted to a sheet, and the same chat appears as a widget on another site | Sourcework, Job Tracker AI |
| 6 | Arrival | 0.85–1.00 | Rider parks and waves; contact links scramble in | Email, GitHub, LinkedIn, resume PDF |

Between chapters, the district dissolves into particles that re-form as the next one, using surface-sampled points.

### Text

Each chapter has a title and 2–3 lines in 3D text placed in the world, plus an accessible HTML layer carrying the same content (for screen readers, search and copying). Text scrambles in when its chapter becomes active.

### Sound (when enabled)

A soft engine loop whose pitch follows scroll speed, a different ambient bed for each chapter, and small UI ticks when text scrambles. Muted by default until the Start gate.

## Architecture

```
src/
  experience/                 new: everything 3D
    Experience.tsx            <Canvas>, lights, environment, postprocessing
    store.ts                  Zustand: progress, activeChapter, soundOn, quality
    path.ts                   CatmullRom road spline + per-chapter camera keys
    Rider.tsx                 avatar + café racer, Mixamo clips: ride, park, wave
    chapters/                 one component per chapter, lazy-loaded
      Origin.tsx Bitcanny.tsx SkillsBridge.tsx Viacon.tsx Lab.tsx Arrival.tsx
    fx/
      ParticleMorph.tsx       surface-sampled morph shader between chapters
      ScrambleText.tsx        3D + HTML scramble text
      materials.ts            shared frosted glass (MeshTransmissionMaterial), road, accent
    audio.ts                  Howler sprites + engine pitch
  components/sections/*       existing 2D sections, reused as the "classic" fallback
  data/*                      single source of content (updated to the 2026 resume)
public/models, public/audio, public/hdr   compressed assets (glTF + Draco/KTX2)
```

- **Scroll**: drei `ScrollControls`, with GSAP easing on camera handoffs. Lenis and Framer Motion stay only in the classic view.
- **Routing**: `/` is the 3D experience. `/classic` renders the current `Home` sections. Phones and reduced-motion users are offered `/classic` at the Start gate.
- **Quality tiers**: `high` (postprocessing, 60k particles), `low` (no depth-of-field, 20k particles, 1k textures). Picked from a quick GPU benchmark (drei `PerformanceMonitor`).

## Assets

| Asset | Source | Licence | Status |
|---|---|---|---|
| Rider avatar | Avatar creator or Blender base mesh; helmet stays on | Must allow commercial use | To choose |
| Rider animations | Mixamo: riding idle, dismount, wave | Free with an Adobe account | Owner downloads |
| Café racer | Sketchfab, stylized | CC-BY | Owner downloads, after a shortlist |
| District buildings, gates, keycaps | Built in Blender from simple shapes, with shared glass materials | Own | Build |
| Environment lighting | Poly Haven HDRI | CC0 | Pick |
| Music and sound effects | Pixabay | Pixabay licence | Pick |

## Content updates (part of this work)

Update `src/data/*` to match `Sangram_Dey_Resume.pdf` (2026):

- Email `sangrambktpc17@gmail.com`; title "Full Stack Engineer (MERN)"; Viacon role "MERN Stack Developer".
- Products: Corda, Semgrades, Vision Compass (Viacon); Howzy, Activity Time (Bitcanny); personal projects Job Tracker AI and Sourcework.
- Skills as on the resume, including TanStack Query, Tailwind, shadcn/ui, Zod, Clerk, Gemini, LangChain, RAG and Pinecone.
- Replace the placeholder project links (`github.com/sangramdey/...` and invented live URLs) with real ones, or remove them.
- Replace `public/resume.pdf` with the new resume.
- Howzy description (the product is offline; its shots are mock UI like the rest): a community marketplace for affordable pet and home care. Members join free as a Homeowner (find a sitter while travelling), a Sitter (care for pets and stay in homes) or a Flight Buddy (accompany pets on flights). Subscribers message each other directly. Built with bookings, in-app messaging and reviews.
- Activity Time description: booking and admin software for children's activity providers (camps, classes, workshops outside school), covering bookings, part payments, reminders and sign-in sheets.
- Job Tracker description, in the owner's words: "AI job search desk. A full-stack MERN app that finds jobs that fit you, scores them with AI, tailors your resume to each job, emails HR and fills application forms, with every step approved by you before anything goes out."

## Performance and accessibility budget

- First load ≤ 8 MB; each chapter ≤ 6 MB, prefetched one chapter ahead.
- ≥ 50 fps on the high tier on an integrated-GPU laptop.
- `prefers-reduced-motion`: offer the classic view; inside 3D, replace morphs with fades.
- All chapter content exists as real HTML text.

## Calls made by Claude (the owner can change any of these)

- The rider keeps the helmet on throughout, so no face likeness is needed.
- Hobbies don't appear as sections; the bike is only the way the visitor travels.
- The current 2D site is kept as `/classic` rather than deleted.
- Services and Achievements are dropped from the 3D story; Achievements' numbers can appear as small labels in the world.
- Sound is off until the visitor chooses it.

## Left to the builder

- Exact camera curves and timings within each chapter's range.
- Particle counts per tier, and shader details.
- Blender modelling of the districts within the shared material set.

## Decided by the owner

- **Product visuals** (2026-11-27, revised the same day): no real screenshots are shown. Each product's screens are recreated as clean mock UIs with **dummy data** (Alex Morgan, northwind.io, made-up domains and figures), following the real apps' layouts and brand colours. They're all **1600×1000 (16:10)**, the same "floating app window" framing, generated by `design/shots/shots.html` and `design/shots/render.sh` (headless Chrome) into `public/shots/<product>-<n>.png`. That makes 14 shots: corda ×3 (incl. admin), semgrades ×2, sourcework ×2, jobTracker ×2, activityTime ×2, howzy ×2, visionCompass ×1.
- The real screenshots the owner shared are kept in `design/reference/` for layout reference only. That folder is git-ignored and never deployed, because it contains real emails, client domains and figures.
