// The whole game state in one plain object, so screenshots, saves and the
// playtest can read it, and so a fresh state is one function call away.
import { ITEMS } from './config.js';

export function createInitialState() {
  return {
    room: 'foyer',
    player: { x: 640, y: 600, targetX: 640, dir: 1, walking: false, bob: 0 },
    inventory: [],
    selected: null, // id of the selected inventory item, or null
    flags: {
      portraitMoved: false, // brass key revealed behind the portrait
      studyOpen: false, // study door unlocked with the brass key
      cellarEntered: false, // first step into the lit cellar
      deskUnlocked: false, // library desk drawer opened with the brass key
      noteRead: false, // torn note examined (safe-code hint)
      plaqueRead: false, // study plaque examined (the year 1897)
      lanternLit: false, // oil + lantern combined
      safeOpen: false, // safe opened with the code
      metBramwell: false, // first talk with the housekeeper
      bramwellHintStage: 0, // how many hints she has given
      wrongCodes: 0,
    },
    dialogue: null, // { speaker, text, kind } or null
    safeOpen: false, // safe keypad overlay visible
    safeEntry: '',
    moves: 0, // clicks that moved the character
    puzzlesSolved: 0,
    won: false,
    lost: false,
    hover: null, // id of the hovered hotspot / inventory slot / exit
    pendingAction: null, // { kind, id } run when the player arrives
    log: [], // short event log, shown in the journal panel
  };
}

export function hasItem(state, id) {
  return state.inventory.some((item) => item.id === id);
}

export function addItem(state, id) {
  if (hasItem(state, id)) return false;
  const def = ITEMS[id];
  if (!def) return false;
  state.inventory.push({ ...def });
  state.log.push(`Picked up ${def.name}.`);
  return true;
}

export function removeItem(state, id) {
  const at = state.inventory.findIndex((item) => item.id === id);
  if (at === -1) return false;
  state.inventory.splice(at, 1);
  if (state.selected === id) state.selected = null;
  return true;
}

export function setFlag(state, key, value = true) {
  state.flags[key] = value;
}

export function objectiveStage(state) {
  if (state.won) return 4;
  if (state.flags.safeOpen) return 3;
  if (state.flags.lanternLit) return 2;
  if (state.flags.deskUnlocked) return 1;
  return 0;
}

// Mrs. Bramwell remembers what Nadia has done: her greeting changes with
// progress, and each talk advances her hint stage by one.
export function bramwellLine(state) {
  const f = state.flags;
  if (f.safeOpen) return 'The deed! Oh, thank the stars — Blackwood is saved, Miss Voss.';
  if (f.lanternLit) return 'That light of yours will serve you below. Mind the old safe — it bites.';
  if (f.deskUnlocked) return 'A note, was it? Your grandfather hid numbers in dates. The east wing plaque, child.';
  if (f.portraitMoved) return 'So the old key turned up. The desk in the library has waited thirty years for it.';
  if (!f.metBramwell) return 'Miss Voss. Welcome home to Blackwood. The study door is locked, and the deed is lost — unless you are cleverer than your grandfather was.';
  return 'The manor keeps its secrets close. Look behind what hangs crooked, child.';
}
