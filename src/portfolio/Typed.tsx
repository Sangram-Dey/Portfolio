import { memo, type CSSProperties } from 'react';
import p from './portfolio.module.css';

/**
 * Text that types itself out, a character at a time, with a caret riding the newest character. The panel it sits
 * in sets `--tp` (characters typed so far, counted from when it came on screen); `at` is where this run starts in
 * that count, so several runs in one panel type one after another. Layout never moves: every character is
 * there from the start, only unseen. Screen readers get the whole text once.
 */
// memo: the page re-renders when its polled section or chapter changes; thousands of letters must not re-render with it
export const Typed = memo(function Typed({ text, at }: { text: string; at: number }) {
  return (
    <>
      <span className={p.srOnly}>{text}</span>
      <span className={p.typed} style={{ '--o': at } as CSSProperties} aria-hidden="true">
        {[...text].map((ch, i) => (
          <i key={i} style={{ '--c': i } as CSSProperties}>{ch}</i>
        ))}
      </span>
    </>
  );
});

/** Lays several runs end to end in one panel: each call returns where its run starts, with a short pause between runs. */
export function typingOrder(pause = 8) {
  let at = 0;
  return (text: string) => {
    const start = at;
    at += text.length + pause;
    return start;
  };
}
