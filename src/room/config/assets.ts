import { asset } from '../../lib/asset';

/** Every model the room loads. Swap a file here to replace it; sources and licences are in ASSET_CREDITS.md. */
export const ASSETS = {
  laptop: asset('models/laptop/laptop.glb'),
  workspace: asset('models/desk/workspace.glb'),
  chair: asset('models/desk/chair.glb'),
  mug: asset('models/sci-fi/mug.glb'),
  // "cool-man" (a Ready Player Me avatar on a Mixamo skeleton), supplied by the user: glasses mesh and baked animations
  // removed, textures 2K WebP.
  character: asset('models/character/cool-man.glb'),
  // room props (Kenney Furniture Kit, CC0)
  bookcase: asset('models/furniture/bookcaseOpen.glb'),
  books: asset('models/furniture/books.glb'),
  plant: asset('models/furniture/pottedPlant.glb'),
  plantSmall: asset('models/furniture/plantSmall1.glb'),
  loungeChair: asset('models/furniture/loungeChairRelax.glb'),
  speaker: asset('models/furniture/speaker.glb'),
  floorLamp: asset('models/furniture/lampRoundFloor.glb'),
} as const;

/** Workspace pack placement: 1:1 metres, shifted so its monitor sits behind our laptop; parts our laptop replaces are hidden. */
export const WORKSPACE = {
  offset: [0.32, 0, 0.12] as [number, number, number],
  monitor: 'Monitor_4',
  // node names (the optimiser renames most nodes) or material names; the pack's own keyboard sits under our laptop
  hide: ['Tastatura Podloga.001_8', 'Mouse_0', 'Mouse Pad_5', 'Keyboard_Final'],
};

/** Node / material names inside the laptop GLB that the lid animation depends on. */
export const LAPTOP_PARTS = { lid: 'ScreenNotebok1', screenMaterial: 'Screen1Notebook1', deckMaterial: 'Keyboard1Notebook1' } as const;
