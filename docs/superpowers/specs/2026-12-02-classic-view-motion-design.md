# Classic view: layout fixes and per-section motion

**Why:** the classic view (Skip to classic, and the no-WebGL fallback) looked flat and gappy. The user wants
it simple and professional, with every section animated differently and nothing that tires the eyes.

**Approved ideas (user: "Build all of them", 2026-12-02)**

- Sticky top bar: name, section links, "Back to 3D" (only when 3D is available); gold underline slides to the
  current section.
- Consistent section rhythm; `01 — ABOUT` style labels above headings; equal card heights; project cards with
  no screenshot get a gold gradient with the project's initials.
- Intro: name rises letter by letter, title types with a gold caret, a soft glow eases into place, buttons pop in.
- About: sentences reveal one by one; highlight chips start stacked and spread into place.
- Skills: cards flip up from a 3D tilt in a wave; the hovered card tilts toward the pointer and its top edge glows.
- Projects: on wide screens cards stack (each slides over the last, which shrinks and dims); slow screenshot zoom
  on hover. Narrow screens: plain list that fades up.
- Experience: a gold line draws down with scroll; each entry lights its dot and slides in when reached.
- Contact: big heading fades up; magnetic email button copies the address and says "Copied".

**Constraints:** gold/ember palette and current fonts; GSAP + ScrollTrigger (already installed), no new
packages; every animation plays once, under ~1 s, soft easing, no loops or flashes; `prefers-reduced-motion`
shows everything still. No "journey" wording.

**Approach:** one `ClassicView.tsx` with its own `classic.module.css`; animations set up in one
`gsap.matchMedia` block so reduced motion simply skips them and the content is visible without JS motion.
