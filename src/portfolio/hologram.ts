import { AdditiveBlending, CanvasTexture, Color, DoubleSide, ShaderMaterial, SRGBColorSpace, type Texture } from 'three';

/**
 * The projects' hologram look, in the stage's gold and ember red: a projected interface that shows the
 * screenshot solid and sharp (nothing behind it bleeds through) with only a hint of gold, with scanlines, a bright sweep line, a glowing edge, a faint flicker
 * and the odd one-frame glitch. Window-wide UVs (the tiles carry their slice of them), so the edge and sweep
 * run across the whole window. `uBuild` (0 → 1) projects it in: a bright scan line climbs from the projector
 * below (or, with `uDown`, falls from the top, for a screen change) and only what it has passed is lit.
 */
export const GOLD = new Color('#ffb347');

export const holoMat = (map: Texture) =>
  new ShaderMaterial({
    uniforms: { map: { value: map }, opacity: { value: 1 }, uTime: { value: 0 }, uTint: { value: GOLD }, uBuild: { value: 1 }, uDown: { value: 0 } },
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D map; uniform float opacity, uTime, uBuild, uDown; uniform vec3 uTint; varying vec2 vUv;
      float hash(float n){ return fract(sin(n) * 43758.5453); }
      void main(){
        vec2 uv = vUv;
        float y = mix(uv.y, 1. - uv.y, uDown);
        float ahead = y - uBuild * 1.04; // a touch past 1 so a finished build has no line left on the edge
        if (ahead > 0.) discard;
        float line = exp(-ahead * ahead * 2500.) * step(uBuild, 0.999);
        float slot = floor(uTime * 9.);
        uv.x += step(0.975, hash(slot)) * step(abs(uv.y - hash(slot + 1.)), 0.04) * 0.012; // a rare, thin glitch band
        vec3 c = texture2D(map, uv).rgb;
        float lum = dot(c, vec3(0.299, 0.587, 0.114));
        vec3 holo = mix(c, uTint * (0.3 + 1.2 * lum), 0.04) * 0.88; // a hint of gold; kept under the bloom threshold so the screenshot stays sharp
        float scan = 0.99 + 0.01 * sin(gl_FragCoord.y * 1.7 + uTime * 5.); // faint, so small UI text stays legible
        float sweep = exp(-pow((1. - uv.y - fract(uTime * 0.16) * 1.3 + 0.15) * 30., 2.));
        vec2 e = min(uv, 1. - uv);
        float edge = 1. - smoothstep(0., 0.018, min(e.x, e.y));
        float flick = 0.985 + 0.015 * sin(uTime * 37.) * sin(uTime * 13.);
        vec3 col = holo * scan * flick + uTint * (sweep * 0.08 + edge * 0.9 + line * 1.8);
        gl_FragColor = vec4(col, opacity); // opaque: the flame and a second screen scanning in never wash it out
        #include <colorspace_fragment>
      }`,
  });

/** The projector's light: a cone from the emitter up to the window, brightest at the base, with faint streaks. */
export const beamMat = () =>
  new ShaderMaterial({
    uniforms: { opacity: { value: 0 }, uTime: { value: 0 }, uTint: { value: GOLD } },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */ `
      uniform float opacity, uTime; uniform vec3 uTint; varying vec2 vUv;
      void main(){
        float fall = mix(1., 0.25, vUv.y);
        float streak = 0.7 + 0.3 * sin(vUv.x * 90. + uTime * 2.) * sin(vUv.x * 23. - uTime);
        float a = 0.16 * fall * streak * opacity;
        gl_FragColor = vec4(uTint * a, a);
      }`,
  });

/**
 * A canvas texture redrawn once the web fonts it uses have loaded (canvas text can't wait for them on its own).
 * Drawn at twice the size it is laid out in, so its small HUD text stays crisp up close.
 */
function fontTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w * 2;
  c.height = h * 2;
  const g = c.getContext('2d')!;
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  const paint = () => {
    g.save(); // each paint starts clean (a repaint once fonts load used to inherit the last textAlign)
    g.setTransform(2, 0, 0, 2, 0, 0);
    g.clearRect(0, 0, w, h);
    draw(g);
    g.restore();
    t.needsUpdate = true;
  };
  paint();
  document.fonts?.load('600 20px Orbitron').then(paint, () => {});
  return t;
}

const HUD = 'Orbitron, "JetBrains Mono", monospace';

/** The window's title bar: a thin gold HUD strip with the project's name and index. */
export const holoBar = (name: string, index: string) =>
  fontTex(1024, 64, (g) => {
    g.fillStyle = 'rgba(40,18,6,0.75)';
    g.fillRect(0, 0, 1024, 64);
    g.fillStyle = 'rgba(255,179,71,0.9)';
    g.fillRect(0, 62, 1024, 2);
    g.beginPath();
    g.moveTo(14, 18);
    g.lineTo(30, 32);
    g.lineTo(14, 46);
    g.fill();
    g.font = `600 26px ${HUD}`;
    g.textBaseline = 'middle';
    g.fillText(name.toUpperCase(), 46, 33);
    g.textAlign = 'right';
    g.fillStyle = 'rgba(229,69,43,0.95)';
    g.fillText(index, 1004, 33);
  });

/** Corner brackets round the window and a readout of the project's stack along the bottom. */
export const holoFrame = (stack: string[]) =>
  fontTex(1024, 640, (g) => {
    g.strokeStyle = 'rgba(255,179,71,0.95)';
    g.lineWidth = 5;
    const L = 70;
    for (const [x, y, dx, dy] of [[6, 6, 1, 1], [1018, 6, -1, 1], [6, 634, 1, -1], [1018, 634, -1, -1]]) {
      g.beginPath();
      g.moveTo(x + dx * L, y);
      g.lineTo(x, y);
      g.lineTo(x, y + dy * L);
      g.stroke();
    }
    g.fillStyle = 'rgba(255,179,71,0.9)';
    g.font = `500 19px ${HUD}`;
    g.fillText(stack.slice(0, 5).join('  ·  ').toUpperCase(), 92, 628);
  });

/** Two broken rings, the HUD halo behind each hologram. */
export const ringTex = () =>
  fontTex(512, 512, (g) => {
    g.translate(256, 256);
    g.strokeStyle = 'rgba(255,179,71,0.75)';
    g.lineWidth = 3;
    for (let i = 0; i < 9; i++) {
      g.beginPath();
      g.arc(0, 0, 240, (i / 9) * Math.PI * 2, (i / 9 + 0.07) * Math.PI * 2);
      g.stroke();
    }
    g.strokeStyle = 'rgba(229,69,43,0.6)';
    g.lineWidth = 2;
    g.setLineDash([4, 10]);
    g.beginPath();
    g.arc(0, 0, 214, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const r0 = i % 4 ? 226 : 220;
      g.beginPath();
      g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      g.lineTo(Math.cos(a) * 232, Math.sin(a) * 232);
      g.stroke();
    }
  });
