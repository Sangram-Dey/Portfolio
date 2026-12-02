import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { beatOf, fade, WINDOWS, cameraAt, CHARACTER, characterAt, doorOpen, frameLight, SCENES, sceneAt, STAIRS, TOTAL, type CharState } from './script';

const fresh = (): CharState => ({ pos: new Vector3(), yaw: 0, pose: 'sit', walk: 0, stride: 0, wave: false, climbing: false });

describe('story script', () => {
  it('scenes tile the timeline in order and quick-nav lands inside each', () => {
    expect(SCENES[0].from).toBe(0);
    SCENES.forEach((s, i) => i && expect(s.from).toBe(SCENES[i - 1].to));
    expect(TOTAL).toBe(48);
    for (const s of SCENES) expect(sceneAt(beatOf(s.id))).toBe(s.id);
    expect(CHARACTER.every((k, i) => !i || k.b > CHARACTER[i - 1].b)).toBe(true);
  });

  it('sits at the desk, then walks down the stairs to the ground floor', () => {
    const c = fresh();
    characterAt(2, c);
    expect(c.pose).toBe('sit');
    expect(c.walk).toBe(0);
    characterAt(10.3, c); // halfway down the stairs
    expect(c.climbing).toBe(true);
    expect(c.walk).toBeGreaterThan(0.9);
    expect(c.pos.y).toBeGreaterThan(STAIRS.bottom.y);
    expect(c.pos.y).toBeLessThan(STAIRS.top.y);
    expect(Math.sin(c.yaw)).toBeGreaterThan(0.9); // facing +X, the way he walks
    characterAt(17, c);
    expect(c.pos.y).toBe(0);
    expect(c.walk).toBe(0);
  });

  it('strides further the further he walks, and the same beat always gives the same stride (scroll back reverses it)', () => {
    const a = fresh();
    const b = fresh();
    characterAt(9.5, a);
    characterAt(10.5, b);
    expect(b.stride).toBeGreaterThan(a.stride);
    const again = fresh();
    characterAt(9.5, again);
    expect(again.stride).toBe(a.stride);
  });

  it('waves only at the very end, facing the camera', () => {
    const c = fresh();
    characterAt(41, c);
    expect(c.wave).toBe(false);
    characterAt(46, c);
    expect(c.wave).toBe(true);
    expect(Math.cos(c.yaw)).toBeGreaterThan(0.99);
  });

  it('keeps the camera in front of the house, looking in', () => {
    const c = fresh();
    const pos = new Vector3();
    const look = new Vector3();
    for (let b = 0; b <= TOTAL; b += 0.5) {
      characterAt(b, c);
      cameraAt(b, c.pos, pos, look);
      expect(pos.z).toBeGreaterThan(look.z);
      expect(Number.isFinite(pos.x + pos.y + look.x)).toBe(true);
    }
  });

  it('lights frames as he passes and opens the door at the end', () => {
    expect(frameLight(10, 10)).toBe(1);
    expect(frameLight(5, 10)).toBe(0);
    expect(doorOpen(38)).toBe(0);
    expect(doorOpen(48)).toBe(1);
  });

  it('shows each HUD panel only inside its window, the same way in both scroll directions', () => {
    expect(fade(10, WINDOWS.about).alpha).toBe(1);
    for (const id of ['skills', 'projects', 'experience', 'contact'] as const) expect(fade(10, WINDOWS[id]).alpha).toBe(0);
    expect(fade(47, WINDOWS.contact).alpha).toBe(1);
    expect(fade(WINDOWS.about[1] + 1, WINDOWS.about).alpha).toBe(0);
  });
});
