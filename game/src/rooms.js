// Room layouts: where the exits and hotspots sit, what they are called, and
// what the game should do when Nadia uses them. Pure data — the logic that
// answers a click lives in main.js, so this file reads like a floor plan.
export const ROOMS = {
  foyer: {
    name: 'Foyer',
    tagline: 'The great hall of Blackwood Manor',
    exits: [
      { id: 'toLibrary', x: 80, y: 300, w: 110, h: 240, to: 'library', label: 'Library' },
      { id: 'toStudy', x: 1090, y: 300, w: 110, h: 240, to: 'study', label: 'Study', locked: true },
      { id: 'toCellar', x: 560, y: 470, w: 160, h: 130, to: 'cellar', label: 'Cellar', dark: true },
    ],
    hotspots: [
      { id: 'bramwell', x: 880, y: 330, w: 110, h: 220, label: 'Mrs. Bramwell', kind: 'npc' },
      { id: 'portrait', x: 560, y: 180, w: 160, h: 170, label: 'Crooked Portrait', kind: 'prop' },
      { id: 'chandelier', x: 600, y: 60, w: 80, h: 90, label: 'Chandelier', kind: 'prop' },
      { id: 'staircase', x: 300, y: 250, w: 180, h: 300, label: 'Grand Staircase', kind: 'prop' },
    ],
  },
  library: {
    name: 'Library',
    tagline: 'Dust, leather, and thirty years of silence',
    exits: [
      { id: 'toFoyer', x: 80, y: 300, w: 110, h: 240, to: 'foyer', label: 'Foyer' },
    ],
    hotspots: [
      { id: 'desk', x: 520, y: 380, w: 240, h: 170, label: 'Writing Desk', kind: 'prop' },
      { id: 'bookshelf', x: 900, y: 180, w: 260, h: 300, label: 'Bookshelf', kind: 'prop' },
      { id: 'fireplace', x: 240, y: 380, w: 200, h: 170, label: 'Fireplace', kind: 'prop' },
    ],
  },
  study: {
    name: 'Study',
    tagline: 'Grandfather’s private room',
    exits: [
      { id: 'toFoyer', x: 80, y: 300, w: 110, h: 240, to: 'foyer', label: 'Foyer' },
    ],
    hotspots: [
      { id: 'plaque', x: 540, y: 150, w: 200, h: 90, label: 'Brass Plaque', kind: 'prop' },
      { id: 'painting', x: 820, y: 170, w: 180, h: 210, label: 'Grandfather’s Portrait', kind: 'prop' },
      { id: 'globe', x: 250, y: 400, w: 130, h: 150, label: 'Globe', kind: 'prop' },
    ],
  },
  cellar: {
    name: 'Cellar',
    tagline: 'Cold stone, old wine, and one iron safe',
    exits: [
      { id: 'toFoyer', x: 80, y: 300, w: 110, h: 240, to: 'foyer', label: 'Foyer' },
    ],
    hotspots: [
      { id: 'safe', x: 560, y: 330, w: 180, h: 210, label: 'Iron Safe', kind: 'prop' },
      { id: 'barrels', x: 900, y: 400, w: 240, h: 150, label: 'Wine Barrels', kind: 'prop' },
      { id: 'cobweb', x: 260, y: 170, w: 180, h: 130, label: 'Cobwebbed Corner', kind: 'prop' },
    ],
  },
};

export function roomOf(state) {
  return ROOMS[state.room];
}

// Hotspots the player can see right now (the cellar hides its own until lit).
export function visibleHotspots(state) {
  const room = ROOMS[state.room];
  if (state.room === 'cellar' && !state.flags.lanternLit) return [];
  return room.hotspots;
}

export function visibleExits(state) {
  const room = ROOMS[state.room];
  if (state.room === 'cellar' && !state.flags.lanternLit) {
    return room.exits; // the way back up is always visible
  }
  return room.exits;
}
