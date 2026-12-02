import { Vector3 } from 'three';
import { projects } from '../data/projects';

/**
 * The project ring, in the flame's own frame (metres at its distance; x right, y up, facing the camera): one point
 * per project on a ring just outside the flame, the current one on top. The flame grows a little while it is out.
 */
export const BURST = { grow: 0.1, ringRim: 1.08 };

/** The flame's current radius, written by the flame every frame for the ring and the skills dial to size to. */
export const flameRim = { r: 0.62 };

/** Project j on the ring, turned so project `at` (fractional while the ring turns) sits at the top. */
export const projectAt = (j: number, at: number, r: number, out = new Vector3()) =>
  out.set(Math.cos(Math.PI / 2 + ((j - at) * Math.PI * 2) / projects.length) * r * BURST.ringRim, Math.sin(Math.PI / 2 + ((j - at) * Math.PI * 2) / projects.length) * r * BURST.ringRim, 0);
