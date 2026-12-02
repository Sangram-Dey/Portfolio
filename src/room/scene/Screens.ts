import { CanvasTexture, SRGBColorSpace, type BufferGeometry } from 'three';
import { HERO } from '../data/profile';
import { SUMMARY } from '../data/story';
import { roomLaunch } from './LaptopScene'; // read only inside the redraw, so the circular import is safe
import { roomBeat } from '../animation/timeline';
import { CARD_CPB, CARD_FROM, CI, ciState, LOG, stepProgress, typed, type Line } from '../story/room';

export type Screen = { texture: CanvasTexture; redraw: () => void };

/**
 * A canvas-backed screen. `state()` says what should be on it; the canvas is only redrawn (and re-uploaded
 * to the GPU) when that changes, so idle screens cost nothing per frame.
 */
function canvasScreen<S>(w: number, h: number, state: () => S, draw: (g: CanvasRenderingContext2D, s: S, w: number, h: number) => void): Screen {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  const texture = new CanvasTexture(c);
  texture.colorSpace = SRGBColorSpace;
  let last = '';
  const redraw = () => {
    const s = state();
    const key = JSON.stringify(s);
    if (key === last) return;
    last = key;
    draw(g, s, w, h);
    texture.needsUpdate = true;
  };
  redraw();
  return { texture, redraw };
}

const FONT = (weight: number, px: number) => `${weight} ${px}px Orbitron, "Segoe UI", system-ui, sans-serif`;
const MONO = (px: number, weight = 500) => `${weight} ${px}px "JetBrains Mono", "Cascadia Code", Consolas, monospace`;
const UI = (px: number, weight = 500) => `${weight} ${px}px Inter, "Segoe UI", system-ui, sans-serif`;
const pad = (n: number) => String(n).padStart(2, '0');
const blink = () => Math.floor(performance.now() / 530) % 2 === 0;

/** Splits a line into pieces that fit `max` pixels (monospace terminals wrap hard, not at words). */
function hardWrap(g: CanvasRenderingContext2D, text: string, max: number) {
  if (!text) return [''];
  const out: string[] = [];
  let rest = text;
  while (rest.length) {
    let n = rest.length;
    while (n > 1 && g.measureText(rest.slice(0, n)).width > max) n--;
    out.push(rest.slice(0, n));
    rest = rest.slice(n);
  }
  return out;
}

export type TerminalTheme = {
  bg: string;
  bar: string;
  title: string;
  prompt: string;
  colors: Record<Line['k'], string>;
  px: number;
  scanlines?: boolean;
};

/** Draws a terminal window: title bar, then the most recent lines that fit, with a blinking cursor. */
export function drawTerminal(g: CanvasRenderingContext2D, w: number, h: number, t: TerminalTheme, view: { lines: Line[]; typing: boolean; cursor: boolean }) {
  g.fillStyle = t.bg;
  g.fillRect(0, 0, w, h);
  const barH = Math.round(t.px * 1.9);
  g.fillStyle = t.bar;
  g.fillRect(0, 0, w, barH);
  ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => {
    g.fillStyle = c;
    g.beginPath();
    g.arc(barH * 0.6 + i * barH * 0.55, barH / 2, barH * 0.16, 0, Math.PI * 2);
    g.fill();
  });
  g.fillStyle = 'rgba(255,255,255,0.45)';
  g.font = MONO(t.px * 0.75);
  g.textAlign = 'center';
  g.fillText(t.title, w / 2, barH * 0.66);
  g.textAlign = 'left';

  const x0 = t.px;
  const lh = t.px * 1.42;
  const max = w - x0 * 2;
  g.font = MONO(t.px);
  const promptW = g.measureText(t.prompt).width;
  // lay out every visible row (prompt + wrapped text), then keep the newest that fit
  const rows: { text: string; color: string; prompt: boolean }[] = [];
  for (const l of view.lines) {
    const isCmd = l.k === 'cmd';
    hardWrap(g, l.t, isCmd ? max - promptW : max).forEach((text, i) => rows.push({ text, color: t.colors[l.k], prompt: isCmd && i === 0 }));
  }
  const waitingPrompt = !view.typing; // after output, a fresh prompt waits
  if (waitingPrompt) rows.push({ text: '', color: t.colors.cmd, prompt: true });
  const fit = Math.floor((h - barH - t.px) / lh);
  const visible = rows.slice(-fit);
  visible.forEach((r, i) => {
    const y = barH + t.px * 0.6 + lh * (i + 1);
    let x = x0;
    if (r.prompt) {
      g.fillStyle = t.colors.dim;
      g.fillText(t.prompt, x, y);
      x += promptW;
    }
    g.fillStyle = r.color;
    if (r.color === t.colors.head) g.font = MONO(t.px, 800);
    g.fillText(r.text, x, y);
    g.font = MONO(t.px);
    if (i === visible.length - 1 && view.cursor) {
      g.fillStyle = t.colors.cmd;
      g.fillRect(x + g.measureText(r.text).width + 2, y - t.px * 0.85, t.px * 0.55, t.px);
    }
  });
  if (t.scanlines) {
    g.fillStyle = 'rgba(0,0,0,0.18)';
    for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1.5);
  }
}

const GREEN: TerminalTheme = {
  bg: '#020a05',
  bar: '#06170c',
  title: 'sangram@frontier: ~/me — zsh',
  prompt: '❯ ',
  px: 21,
  scanlines: true,
  colors: { cmd: '#b6ffc6', out: '#5fe08a', ok: '#d8ffe2', dim: '#2e9a55', head: '#9dffb7' },
};

/** Left portrait screen: whoami, profile, skills and the git log, as a green terminal log. */
export const logScreen = () =>
  canvasScreen(
    450,
    800,
    () => {
      const b = roomBeat();
      const a = typed(LOG.whoami, stepProgress('whoami', b));
      const s = typed(LOG.skills, stepProgress('skills', b));
      const lines = [...a.lines, ...s.lines];
      return { lines, typing: a.typing || s.typing, cursor: blink() };
    },
    (g, v, w, h) => drawTerminal(g, w, h, GREEN, v),
  );

function githubBg(g: CanvasRenderingContext2D, w: number, h: number) {
  g.fillStyle = '#0d1117';
  g.fillRect(0, 0, w, h);
}

function statusIcon(g: CanvasRenderingContext2D, x: number, y: number, r: number, s: 'done' | 'running' | 'queued', spin: number) {
  g.lineWidth = r * 0.28;
  if (s === 'done') {
    g.fillStyle = '#2ea043';
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#fff';
    g.beginPath();
    g.moveTo(x - r * 0.45, y + r * 0.02);
    g.lineTo(x - r * 0.1, y + r * 0.38);
    g.lineTo(x + r * 0.5, y - r * 0.35);
    g.stroke();
  } else if (s === 'running') {
    g.strokeStyle = 'rgba(210,153,34,0.3)';
    g.beginPath();
    g.arc(x, y, r * 0.85, 0, Math.PI * 2);
    g.stroke();
    g.strokeStyle = '#d29922';
    g.beginPath();
    g.arc(x, y, r * 0.85, spin, spin + Math.PI * 1.2);
    g.stroke();
  } else {
    g.strokeStyle = '#6e7681';
    g.beginPath();
    g.arc(x, y, r * 0.85, 0, Math.PI * 2);
    g.stroke();
  }
}

/** Words wrapped into lines that fit `max` px in the current font (wrapped whole, so typing never reflows). */
function wrapLines(g: CanvasRenderingContext2D, text: string, max: number) {
  const out: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && g.measureText(next).width > max) {
      out.push(line);
      line = word;
    } else line = next;
  }
  if (line) out.push(line);
  return out;
}

/**
 * The about card the main monitor shows until the CI run starts. `chars` types it out a character at a time
 * (Infinity: all of it), with a blinking caret where the typing has got to.
 */
function summaryCard(g: CanvasRenderingContext2D, w: number, h: number, chars = Infinity, caret = false) {
  const grad = g.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#061226');
  grad.addColorStop(1, '#170a2c');
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  let left = chars;
  let at: [number, number, number] | null = null; // where the caret sits: x, baseline, line height
  const put = (text: string, x: number, y: number, font: string, color: string, size: number) => {
    if (left <= 0) return;
    g.font = font;
    g.fillStyle = color;
    const shown = text.slice(0, Math.max(0, Math.floor(left)));
    g.fillText(shown, x, y);
    left -= text.length;
    at = [x + g.measureText(shown).width, y, size];
  };
  put('ABOUT  /  SUMMARY', 56, 70, FONT(700, 20), '#7ff3ff', 20);
  put(HERO.name.toUpperCase(), 56, 150, FONT(900, 64), '#eafdff', 64);
  put(SUMMARY.headline, 56, 192, FONT(700, 22), '#ff9ee6', 22);
  g.font = UI(25, 400);
  let y = 250;
  for (const para of SUMMARY.lines) {
    for (const line of wrapLines(g, para, w - 112)) {
      put(line, 56, y, UI(25, 400), '#c9dcf0', 25);
      y += 34;
    }
    y += 10;
  }
  SUMMARY.stats.forEach(([big, small], i) => {
    const x = 56 + i * 300;
    put(big, x, h - 74, FONT(900, 44), '#7ff3ff', 44);
    put(small.toUpperCase(), x, h - 44, FONT(700, 16), '#8aa3bd', 16);
  });
  const c = at as [number, number, number] | null;
  if (caret && c && chars !== Infinity) {
    g.fillStyle = '#7ff3ff';
    g.fillRect(c[0] + 4, c[1] - c[2] * 0.8, Math.max(3, c[2] * 0.12), c[2] * 0.95);
  }
}


/** Middle monitor: the about card, then the GitHub Actions run the push triggers. */
export const monitorScreen = () =>
  canvasScreen(
    1024,
    576,
    () => {
      const b = roomBeat();
      const p = stepProgress('ci', b, 0.7);
      const s = ciState(p);
      // /portfolio types the card out as the dev server wakes the monitors (elsewhere it is simply there)
      const chars = roomLaunch.typeCard ? Math.max(0, Math.floor((b - CARD_FROM) * CARD_CPB)) : -1;
      return { p: Math.round(p * 200) / 200, spin: s.done || p === 0 ? 0 : Math.floor(performance.now() / 90) % 12, chars, caret: chars >= 0 && blink() };
    },
    (g, { p, spin, chars, caret }, w, h) => {
      if (p === 0) return summaryCard(g, w, h, chars < 0 ? Infinity : chars, caret);
      const s = ciState(p);
      githubBg(g, w, h);
      // header
      g.fillStyle = '#161b22';
      g.fillRect(0, 0, w, 96);
      statusIcon(g, 46, 40, 14, s.done ? 'done' : 'running', (spin / 12) * Math.PI * 2);
      g.fillStyle = '#e6edf3';
      g.font = UI(26, 700);
      g.fillText(`${CI.workflow}`, 76, 49);
      g.fillStyle = '#7d8590';
      g.font = UI(20);
      g.fillText(`Run ${CI.run}`, 76 + g.measureText(CI.workflow).width + 60, 49);
      g.font = UI(17);
      g.fillText(`main  ·  ${CI.commit}  ·  triggered by push  ·  ${Math.floor((p * 102) / 60)}m ${pad(Math.floor(p * 102) % 60)}s`, 76, 78);
      // job list
      g.fillStyle = '#7d8590';
      g.font = UI(15, 700);
      g.fillText('JOBS', 40, 138);
      CI.jobs.forEach((j, i) => {
        const y = 178 + i * 52;
        if (i === s.active && !s.done) {
          g.fillStyle = '#1f2630';
          g.fillRect(24, y - 30, 372, 46);
        }
        statusIcon(g, 52, y - 7, 11, s.status[i], (spin / 12) * Math.PI * 2);
        g.fillStyle = s.status[i] === 'queued' ? '#6e7681' : '#e6edf3';
        g.font = UI(20, s.status[i] === 'running' ? 700 : 500);
        g.fillText(j.name, 76, y);
      });
      // log pane for the job that's running
      const job = CI.jobs[s.active];
      g.fillStyle = '#010409';
      g.fillRect(420, 116, w - 444, h - 140);
      g.fillStyle = '#e6edf3';
      g.font = UI(19, 700);
      g.fillText(job.name, 444, 150);
      g.font = MONO(18);
      const shown = s.done ? job.log.length : Math.ceil(s.jobProgress * job.log.length);
      job.log.slice(0, shown).forEach((l, i) => {
        g.fillStyle = '#6e7681';
        g.fillText(String(i + 1).padStart(2, ' '), 444, 196 + i * 30);
        g.fillStyle = /✓|passed|Live|0 problems|added/.test(l) ? '#3fb950' : '#c9d1d9';
        g.fillText(l, 484, 196 + i * 30);
      });
      // success banner
      // success banner: high on the screen, where the laptop lid never covers it
      if (s.done) {
        const by = 270;
        g.fillStyle = 'rgba(46,160,67,0.16)';
        g.fillRect(444, by, w - 492, 72);
        g.strokeStyle = '#2ea043';
        g.lineWidth = 2;
        g.strokeRect(444, by, w - 492, 72);
        statusIcon(g, 482, by + 36, 16, 'done', 0);
        g.fillStyle = '#3fb950';
        g.font = UI(24, 700);
        g.fillText('Deployment successful · frontier is live', 512, by + 44);
      }
    },
  );

/** Phone on its stand: a lock screen with a big live clock. */
export const phoneScreen = () =>
  canvasScreen(
    240,
    480,
    () => {
      const now = new Date();
      return { h: now.getHours(), m: now.getMinutes(), s: now.getSeconds(), d: now.toDateString() };
    },
    (g, n, w, h) => {
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#1a0b3a');
      grad.addColorStop(1, '#04131f');
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
      g.textAlign = 'center';
      g.fillStyle = '#8aa3bd';
      g.font = FONT(700, 14);
      g.fillText(new Date(n.d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' }).toUpperCase(), w / 2, 92);
      g.fillStyle = '#ffffff';
      g.font = FONT(900, 70);
      g.fillText(pad(n.h), w / 2, 185);
      g.fillText(pad(n.m), w / 2, 262);
      g.fillStyle = '#7ff3ff';
      g.font = FONT(700, 22);
      g.fillText(pad(n.s), w / 2, 304);
      g.fillStyle = 'rgba(255,255,255,0.5)';
      g.fillRect(w / 2 - 40, h - 24, 80, 5);
      g.textAlign = 'left';
    },
  );

/** Planar UVs across the screen quad, so a screen texture fills it (laptop, phone) whatever UVs the model shipped with. */
export function planarUV(geo: BufferGeometry, flipV = false) {
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox!;
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const v = (pos.getZ(i) - min.z) / (max.z - min.z);
    uv.setXY(i, (pos.getX(i) - min.x) / (max.x - min.x), flipV ? 1 - v : v);
  }
  uv.needsUpdate = true;
}
