import { canvasTex } from './ui/brand';
import { HERO } from './content';

/**
 * The laptop screen on /portfolio once the intro is told: the hero you are about to land on (the name on the
 * left, the flame burning in the middle, on warm black), so diving through the glass arrives on the same picture.
 */
export const heroScreen = () =>
  canvasTex(1024, 640, (g) => {
    g.fillStyle = '#0a0504';
    g.fillRect(0, 0, 1024, 640);
    // the flame's light: yellow-white into ember red, falling off to the dark
    const halo = g.createRadialGradient(512, 320, 10, 512, 320, 360);
    halo.addColorStop(0, 'rgba(255,220,140,0.9)');
    halo.addColorStop(0.28, 'rgba(242,140,40,0.55)');
    halo.addColorStop(0.55, 'rgba(229,69,43,0.22)');
    halo.addColorStop(1, 'rgba(10,5,4,0)');
    g.fillStyle = halo;
    g.fillRect(0, 0, 1024, 640);
    g.strokeStyle = 'rgba(255,200,120,0.6)';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(512, 320, 190, 0, Math.PI * 2);
    g.stroke();
    // the words, where the page's hero puts them
    g.textAlign = 'left';
    g.fillStyle = '#f2b33d';
    g.font = '500 20px Orbitron, "JetBrains Mono", monospace';
    g.fillText('02 · HELLO', 90, 230);
    g.fillStyle = '#f6ecdc';
    g.font = '800 74px Syne, Inter, "Segoe UI", sans-serif';
    g.fillText(HERO.name.toUpperCase(), 86, 310);
    g.fillStyle = '#f2b33d';
    g.font = '600 24px Inter, "Segoe UI", sans-serif';
    g.fillText(HERO.title, 90, 360);
    g.fillStyle = '#d3c3a8';
    g.font = '400 20px Inter, "Segoe UI", sans-serif';
    g.fillText('I build web apps, APIs and AI features, start to finish.', 90, 405);
  });

/** The laptop screen on the way out: the journey's end card, the last thing on before the room powers down. */
export const endScreen = () =>
  canvasTex(1024, 640, (g) => {
    g.fillStyle = '#0a0504';
    g.fillRect(0, 0, 1024, 640);
    const halo = g.createRadialGradient(512, 300, 10, 512, 300, 420);
    halo.addColorStop(0, 'rgba(242,140,40,0.35)');
    halo.addColorStop(0.6, 'rgba(229,69,43,0.12)');
    halo.addColorStop(1, 'rgba(10,5,4,0)');
    g.fillStyle = halo;
    g.fillRect(0, 0, 1024, 640);
    g.textAlign = 'center';
    g.fillStyle = '#f2b33d';
    g.font = '500 22px Orbitron, "JetBrains Mono", monospace';
    g.fillText('// THAT’S A WRAP', 512, 200);
    g.fillStyle = '#f6ecdc';
    g.font = '800 58px Syne, Inter, "Segoe UI", sans-serif';
    g.fillText('THANKS FOR VISITING', 512, 300);
    g.fillStyle = '#d3c3a8';
    g.font = '400 24px Inter, "Segoe UI", sans-serif';
    g.fillText(`${HERO.name} · ${HERO.title}`, 512, 360);
    g.fillStyle = '#e5452b';
    g.font = '500 20px "JetBrains Mono", monospace';
    g.fillText('$ shutdown -h now', 512, 450);
  });
