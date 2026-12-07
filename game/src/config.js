// Blackwood Manor — shared constants for the whole game.
// One place for every magic number so rooms, render and input agree.
export const VIEW_W = 1280;
export const VIEW_H = 720;

export const FLOOR_Y = 600; // y of the floor line the character walks on
export const WALK_SPEED = 260; // px per second

export const SAFE_CODE = '1897'; // year the east wing was built (plaque in the study)
export const MAX_WRONG_CODES = 3; // three wrong codes and the manor seals itself

export const ROOM_IDS = ['foyer', 'library', 'study', 'cellar'];

export const ITEMS = {
  brassKey: { id: 'brassKey', name: 'Brass Key', blurb: 'Heavy, cold, and recently oiled.' },
  oilCan: { id: 'oilCan', name: 'Oil Can', blurb: 'Half full of lamp oil.' },
  lantern: { id: 'lantern', name: 'Lantern', blurb: 'Unlit. Its glass is smudged but sound.' },
  litLantern: { id: 'litLantern', name: 'Lit Lantern', blurb: 'A warm circle of light.' },
  tornNote: { id: 'tornNote', name: 'Torn Note', blurb: '"The year the east wing rose — that is the key."' },
  deed: { id: 'deed', name: 'Starlight Deed', blurb: 'The manor is saved.' },
};

// Warm manor palette: amber lamplight against deep teal shadow.
export const PALETTE = {
  ink: '#1c1410',
  wallFoyer: '#5d3a2e',
  wallLibrary: '#3d2f23',
  wallStudy: '#2e3a2f',
  wallCellar: '#23202a',
  gold: '#d9a441',
  brass: '#c98f2e',
  cream: '#f2e3c6',
  parchment: '#e8d9b0',
  shadow: '#14100c',
  teal: '#2b4a4a',
};

export const OBJECTIVE_STAGES = [
  'Find a way into the locked study.',
  'Search the library desk for clues.',
  'Brave the cellar and find the old safe.',
  'Open the old safe before midnight.',
  'The Starlight Deed is yours — the manor is saved.',
];
