import { ScrambleText } from '../fx/ScrambleText';
import { useJourney } from '../store';
import type { ChapterId } from '../chapters';
import { ACCENT } from '../fx/materials';

/** A chapter's in-world title block; scrambles in while its chapter is active. */
export function Caption({ id, eyebrow, title, lines = [], color = '#14202e', size = 0.75 }: {
  id: ChapterId; eyebrow: string; title: string; lines?: string[]; color?: string; size?: number;
}) {
  const active = useJourney((s) => s.chapter === id);
  return (
    <group>
      <ScrambleText text={eyebrow.toUpperCase()} position={[0, size * 1.3, 0]} size={size * 0.32} color={ACCENT} active={active} />
      <ScrambleText text={title} position={[0, 0, 0]} size={size} color={color} active={active} />
      {lines.map((l, i) => (
        <ScrambleText key={l} text={l} position={[0, -size * (1.1 + i * 0.62), 0]} size={size * 0.36} color={color} active={active} />
      ))}
    </group>
  );
}
