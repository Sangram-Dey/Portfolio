import { useEffect, useState } from 'react';
import { HERO } from '../data/profile';
import { roomBeat } from '../animation/timeline';
import { ROOM_LINES, stepAt } from '../story/room';
import s from '../room.module.css';

const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The room step on screen, polled a few times a second. */
function useRoomLine() {
  const [line, setLine] = useState(ROOM_LINES.greet);
  useEffect(() => {
    const t = setInterval(() => setLine(ROOM_LINES[stepAt(roomBeat())]), 150);
    return () => clearInterval(t);
  }, []);
  return line;
}

/** The guide's voice: his line for the current room step types on along the bottom of the screen. */
export function GuideBar() {
  const line = useRoomLine();
  const [shown, setShown] = useState(0);

  useEffect(() => {
    setShown(reduced ? line.length : 0);
    if (reduced) return;
    const t = setInterval(() => setShown((n) => (n >= line.length ? (clearInterval(t), n) : n + 1)), 22);
    return () => clearInterval(t);
  }, [line]);

  return (
    <div className={s.guide} role="status" aria-live="polite">
      <span className={s.guideName}>{HERO.name.split(' ')[0].toUpperCase()}</span>
      <p aria-label={line}>
        {line.slice(0, shown)}
        <span className={s.caret} aria-hidden="true" />
      </p>
    </div>
  );
}
