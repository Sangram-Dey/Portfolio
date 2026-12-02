import { CanvasTexture, SRGBColorSpace } from 'three';

export function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** The room laptop's screen on /launch: the SD monogram on warm black, the same SD the showcase opens on. */
export const brandScreen = () =>
  canvasTex(1024, 680, (g) => {
    const grad = g.createRadialGradient(512, 300, 40, 512, 340, 620);
    grad.addColorStop(0, '#2a1d10');
    grad.addColorStop(1, '#0a0806');
    g.fillStyle = grad;
    g.fillRect(0, 0, 1024, 680);
    g.textAlign = 'center';
    g.fillStyle = '#e9a33b';
    g.font = '600 180px Fraunces, Georgia, serif';
    g.fillText('SD', 512, 380);
    g.fillStyle = 'rgba(243,236,224,0.6)';
    g.font = '500 28px "JetBrains Mono", Consolas, monospace';
    g.fillText('full stack · ai engineering', 512, 460);
  });
