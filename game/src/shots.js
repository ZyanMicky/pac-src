// Screenshot staging: each ?shot= name sets up one composed game state so
// the four screenshots show the game at its best — exploration, a puzzle, the
// cellar and the ending. Every preset is built only from the game's own state
// and code, never from another image.
import { DIALOGUE } from './dialogue.js';
import { addItem, setFlag } from './state.js';

export function applyShot(state, name) {
  // A clean slate, then the preset for this shot.
  state.inventory = [];
  state.selected = null;
  state.dialogue = null;
  state.safeOpen = false;
  state.safeEntry = '';
  state.won = false;
  state.lost = false;
  state.log = [];
  state.hover = null;

  if (name === 'cover') {
    // Foyer: painted scene, character, hotspots, a dialogue line, and two
    // objects in the inventory strip — everything the first criterion asks.
    state.room = 'foyer';
    state.player.x = 400;
    state.player.targetX = 400;
    state.player.dir = 1;
    state.moves = 3;
    setFlag(state, 'portraitMoved');
    addItem(state, 'brassKey');
    addItem(state, 'lantern');
    state.selected = 'brassKey';
    state.hover = 'portrait';
    state.dialogue = { speaker: 'Mrs. Bramwell', text: 'Miss Voss. Welcome home to Blackwood. The study door is locked, and the deed is lost — unless you are cleverer than your grandfather was.' };
    state.log.push('Picked up Brass Key.');
  } else if (name === 'library') {
    // The desk puzzle: drawer open, oil and the torn note revealed.
    state.room = 'library';
    state.player.x = 470;
    state.player.targetX = 470;
    state.player.dir = 1;
    state.moves = 11;
    state.puzzlesSolved = 1;
    setFlag(state, 'portraitMoved');
    setFlag(state, 'studyOpen');
    setFlag(state, 'deskUnlocked');
    addItem(state, 'oilCan');
    addItem(state, 'lantern');
    addItem(state, 'tornNote');
    state.selected = 'tornNote';
    state.hover = 'desk';
    state.dialogue = { speaker: 'Nadia Voss', text: DIALOGUE.deskOpen.text };
    state.log.push('Opened the desk drawer.');
  } else if (name === 'cellar') {
    // The cellar, lit: the iron safe and its keypad, code half-entered.
    state.room = 'cellar';
    state.player.x = 620;
    state.player.targetX = 620;
    state.player.dir = 1;
    setFlag(state, 'portraitMoved');
    setFlag(state, 'deskUnlocked');
    setFlag(state, 'lanternLit');
    setFlag(state, 'noteRead');
    setFlag(state, 'plaqueRead');
    addItem(state, 'litLantern');
    addItem(state, 'tornNote');
    state.selected = 'litLantern';
    state.safeOpen = true;
    state.safeEntry = '189';
    state.hover = 'safe-7';
    state.moves = 18;
    state.puzzlesSolved = 2;
    state.log.push('Lit the lantern.');
  } else if (name === 'ending') {
    // The win screen: deed found, the manor saved.
    state.room = 'cellar';
    state.player.x = 620;
    state.player.targetX = 620;
    state.player.dir = 1;
    setFlag(state, 'portraitMoved');
    setFlag(state, 'deskUnlocked');
    setFlag(state, 'lanternLit');
    setFlag(state, 'safeOpen');
    addItem(state, 'litLantern');
    addItem(state, 'deed');
    state.puzzlesSolved = 3;
    state.moves = 24;
    state.won = true;
    state.log.push('Opened the safe — found the Starlight Deed!');
  }
}
