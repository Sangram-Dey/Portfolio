import { create } from 'zustand';

/**
 * What the visitor is pointing at on the stage, shared by the 3D and the page text: the skill node under the
 * pointer (a circuit node index, -1 for none) and the project whose screenshots are open in the viewer (-1 shut).
 * The 3D reads it with getState() every frame; the page subscribes.
 */
export const useInteract = create<{ skill: number; viewer: number; setSkill: (k: number) => void; openViewer: (j: number) => void; closeViewer: () => void }>((set) => ({
  skill: -1,
  viewer: -1,
  setSkill: (skill) => set({ skill }),
  openViewer: (viewer) => set({ viewer }),
  closeViewer: () => set({ viewer: -1 }),
}));

/** Real pointers only: on touch a drag is the page scroll, so tilting and dragging the 3D stay off there. */
export const finePointer = () => typeof matchMedia !== 'undefined' && matchMedia('(pointer: fine)').matches;
