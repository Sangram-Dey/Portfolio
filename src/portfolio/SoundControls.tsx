import { useEffect, useSyncExternalStore } from 'react';
import { FaVolumeMute, FaVolumeUp } from 'react-icons/fa';
import { film, flameLevel, inStage } from './film';
import { sound, type Cue } from './sound';
import { cuesCrossed, isTravel } from './soundCues';
import { spokenAt, typedAt } from './narration';
import { roomBeat } from '../room/animation/timeline';
import { roomLaunch } from '../room/scene/roomLaunch';
import { useInteract } from './interact';
import p from './portfolio.module.css';

/**
 * Drives /portfolio's sound from the page: the beds follow the scroll every frame, cues fire as the beat crosses
 * them, and the interface gets quiet feedback (hover ticks, clicks, the screenshot viewer opening and closing).
 * Mouse movement on its own never makes a sound.
 */
export function useSoundDirector(root: React.RefObject<HTMLElement | null>) {
  // the beds and the beat cues
  useEffect(() => {
    let raf = 0;
    let prev = film.beat;
    let prevT = performance.now();
    let nextCrackle = performance.now() + 5000;
    let typedBefore = typedAt(roomBeat());
    let line: { id: string; text: string; since: number; said: boolean } | null = null;
    const tick = () => {
      const b = film.beat;
      const now = performance.now();
      const dt = (now - prevT) / 1000;
      for (const c of cuesCrossed(prev, b, dt)) sound.play(c.cue, c.k);
      const travelling = isTravel(prev, b, dt);
      // the room's keyboard: a key click for each command character typed, a faint tick for each printed line
      const typedNow = typedAt(roomBeat());
      if (b > prev && !travelling) {
        if (typedNow.keys > typedBefore.keys) sound.play('key');
        if (typedNow.lines > typedBefore.lines) sound.play('print');
      }
      typedBefore = typedNow;
      // his voice: once you have settled on a part for a moment, he tells it; moving on stops him mid-sentence
      const spoken = spokenAt(b);
      if (spoken?.id !== line?.id) {
        if (line?.said) sound.hush();
        line = spoken ? { ...spoken, since: now, said: false } : null;
      }
      if (line && !line.said && !travelling && now - line.since > 600) {
        sound.say(line.text);
        line.said = true;
      }
      roomLaunch.speaking = sound.speaking;
      prev = b;
      prevT = now;
      const globe = inStage(b) ? flameLevel(b) : 0;
      sound.bed(inStage(b) ? 0.7 : 1, globe, performance.now() / 4000);
      // the plasma crackles now and then while the globe is up (never on a rhythm)
      if (globe > 0.3 && performance.now() > nextCrackle) {
        sound.crackle();
        nextCrackle = performance.now() + 3500 + Math.random() * 6000;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // the interface: hover ticks on controls (once per control), clicks; links that leave the site stay silent
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let hovered: Element | null = null;
    const control = (t: EventTarget | null) => (t instanceof Element ? t.closest('button, a') : null);
    const over = (e: PointerEvent) => {
      const c = control(e.target);
      if (!c || c === hovered || e.pointerType !== 'mouse') return;
      hovered = c;
      if ((c as HTMLAnchorElement).target !== '_blank') sound.play('ui_hover', Number(c.getAttribute('data-sound-pitch') ?? 1));
    };
    const out = (e: PointerEvent) => { if (control(e.target) === hovered && !control(e.relatedTarget)) hovered = null; };
    const click = (e: MouseEvent) => {
      const c = control(e.target);
      if (!c || (c as HTMLAnchorElement).target === '_blank' || c.hasAttribute('data-sound-toggle')) return;
      // every kind of action has its own sound: the markup names it (data-sound), buttons fall back by their look
      const named = c.getAttribute('data-sound') as Cue | null;
      const k = Number(c.getAttribute('data-sound-pitch') ?? 1);
      if (named) sound.play(named, k);
      else if (c.className.includes(p.ctaMain)) sound.play('ui_confirm');
      else if (c.className.includes(p.cta)) sound.play('ui_select');
      else sound.play('ui_click');
    };
    // the first interaction anywhere wakes sound that was left on last visit (browsers need a gesture)
    const wake = () => sound.resume();
    el.addEventListener('pointerover', over);
    el.addEventListener('pointerout', out);
    el.addEventListener('click', click);
    addEventListener('pointerdown', wake, { once: true });
    addEventListener('keydown', wake, { once: true });
    return () => {
      el.removeEventListener('pointerover', over);
      el.removeEventListener('pointerout', out);
      el.removeEventListener('click', click);
      removeEventListener('pointerdown', wake);
      removeEventListener('keydown', wake);
    };
  }, [root]);

  // the screenshot viewer and the skill rows
  useEffect(() => {
    let viewer = useInteract.getState().viewer;
    let skill = useInteract.getState().skill;
    return useInteract.subscribe((st) => {
      if (st.viewer !== viewer) sound.play(st.viewer >= 0 ? 'panel_reveal' : 'panel_close');
      if (st.skill !== skill && st.skill >= 0) sound.play('skill_hover', 2 ** ((st.skill % 6) / 6)); // each skill rings its own note
      viewer = st.viewer;
      skill = st.skill;
    });
  }, []);
}

/** The sound switch for the top bar: off by default, remembered; the ambience level shows while it is on. */
export function SoundToggle() {
  const on = useSyncExternalStore(sound.subscribe, () => sound.on);
  const ambient = useSyncExternalStore(sound.subscribe, () => sound.ambient);
  return (
    <div className={p.sound}>
      <button
        type="button"
        data-sound-toggle
        aria-pressed={on}
        aria-label={on ? 'Turn sound off' : 'Turn sound on'}
        onClick={() => {
          if (on) sound.disable();
          else {
            sound.enable();
            sound.play('ui_confirm');
          }
        }}
      >
        {on ? <FaVolumeUp aria-hidden="true" /> : <FaVolumeMute aria-hidden="true" />}
        <span>{on ? 'Sound on' : 'Sound off'}</span>
      </button>
      {on && (
        <label className={p.soundLevel}>
          <span className={p.srOnly}>Ambient volume</span>
          <input type="range" min={0} max={1} step={0.05} value={ambient} onChange={(e) => sound.setAmbient(Number(e.target.value))} title="Ambient volume" />
        </label>
      )}
    </div>
  );
}
