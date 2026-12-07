// The game itself: the loop, walking, and every puzzle rule. Hotspot clicks
// walk Nadia over first and act on arrival — walking and using answer at
// once, the way a point-and-click should feel.
import { VIEW_W, VIEW_H, FLOOR_Y, WALK_SPEED, SAFE_CODE, MAX_WRONG_CODES } from './config.js';
import { createInitialState, hasItem, addItem, removeItem, setFlag, bramwellLine } from './state.js';
import { DIALOGUE } from './dialogue.js';
import { ROOMS, roomOf, visibleHotspots } from './rooms.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { SoundBank } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

export const game = {
  state: createInitialState(),
  sound: new SoundBank(),
  stepClock: 0,
};

function say(key) {
  const line = DIALOGUE[key];
  if (!line) return;
  game.state.dialogue = { speaker: line.speaker, text: line.text };
  game.sound.page();
}

function arriveAt(x) {
  const p = game.state.player;
  p.targetX = Math.max(60, Math.min(VIEW_W - 60, x));
  p.dir = p.targetX >= p.x ? 1 : -1;
  p.walking = true;
}

function runHotspot(id) {
  const s = game.state;
  const room = s.room;
  if (room === 'foyer' && id === 'bramwell') {
    say('bramwellFirst');
    if (!s.flags.metBramwell) {
      setFlag(s, 'metBramwell');
      s.dialogue = { speaker: 'Mrs. Bramwell', text: bramwellLine(s) };
    } else {
      s.dialogue = { speaker: 'Mrs. Bramwell', text: bramwellLine(s) };
    }
    setFlag(s, 'bramwellHintStage', s.flags.bramwellHintStage + 1);
    return;
  }
  if (room === 'foyer' && id === 'portrait') {
    if (!s.flags.portraitMoved) {
      setFlag(s, 'portraitMoved');
      addItem(s, 'brassKey');
      game.sound.pickup();
      say('portrait');
    } else {
      say('portraitAgain');
    }
    return;
  }
  if (room === 'foyer' && id === 'chandelier') { say('chandelier'); return; }
  if (room === 'foyer' && id === 'staircase') { say('staircase'); return; }
  if (room === 'library' && id === 'desk') {
    if (!s.flags.deskUnlocked) {
      if (hasItem(s, 'brassKey')) {
        setFlag(s, 'deskUnlocked');
        addItem(s, 'oilCan');
        addItem(s, 'lantern');
        addItem(s, 'tornNote');
        game.sound.unlock();
        say('deskOpen');
      } else {
        say('deskLocked');
      }
    } else {
      say('noteRead');
      setFlag(s, 'noteRead');
    }
    return;
  }
  if (room === 'library' && id === 'bookshelf') { say('bookshelf'); return; }
  if (room === 'library' && id === 'fireplace') { say('fireplace'); return; }
  if (room === 'study' && id === 'plaque') {
    setFlag(s, 'plaqueRead');
    say('plaque');
    return;
  }
  if (room === 'study' && id === 'painting') { say('painting'); return; }
  if (room === 'study' && id === 'globe') { say('globe'); return; }
  if (room === 'cellar' && id === 'safe') {
    // No dialogue line here: the keypad overlay itself carries the clue
    // ("The year the east wing rose"), and a line would sit dimmed behind it.
    s.safeOpen = true;
    game.sound.click();
    return;
  }
  if (room === 'cellar' && id === 'barrels') { say('barrels'); return; }
  if (room === 'cellar' && id === 'cobweb') {
    say('cobweb');
    return;
  }
}

function runExit(id) {
  const s = game.state;
  const room = roomOf(s);
  const exit = room.exits.find((e) => e.id === id);
  if (!exit) return;
  if (exit.to === 'study' && !s.flags.studyOpen) {
    if (hasItem(s, 'brassKey')) {
      setFlag(s, 'studyOpen');
      s.puzzlesSolved += 1;
      game.sound.unlock();
      s.room = 'study';
      s.player.x = 200;
      s.player.targetX = 200;
      s.log.push('Unlocked the study door.');
      say('studyDoorOpen');
    } else {
      say('studyDoorLocked');
    }
    return;
  }
  if (exit.to === 'cellar' && !s.flags.lanternLit) {
    say('cellarDark');
    return;
  }
  if (exit.to === 'cellar' && !s.flags.cellarEntered) {
    setFlag(s, 'cellarEntered');
    s.room = 'cellar';
    s.player.x = 200;
    s.player.targetX = 200;
    say('cellarLit');
    return;
  }
  s.room = exit.to;
  s.player.x = exit.to === 'foyer' ? 1080 : 200;
  s.player.targetX = s.player.x;
  s.log.push(`Went to ${ROOMS[exit.to].name}.`);
}

game.clickHotspot = function clickHotspot(id) {
  const s = game.state;
  const hs = visibleHotspots(s).find((h) => h.id === id);
  if (!hs) return;
  arriveAt(hs.x + hs.w / 2);
  s.pendingAction = { kind: 'hotspot', id };
  s.moves += 1;
};

game.clickExit = function clickExit(id) {
  const s = game.state;
  const ex = roomOf(s).exits.find((e) => e.id === id);
  if (!ex) return;
  arriveAt(ex.x + ex.w / 2);
  s.pendingAction = { kind: 'exit', id };
  s.moves += 1;
};

game.walkTo = function walkTo(x) {
  const s = game.state;
  arriveAt(x);
  s.pendingAction = null;
  s.moves += 1;
};

game.nudge = function nudge(dx) {
  game.walkTo(game.state.player.x + dx);
};

game.clickInventory = function clickInventory(index) {
  const s = game.state;
  const item = s.inventory[index];
  if (!item) return;
  game.sound.click();
  if (s.selected === item.id) {
    s.selected = null;
    return;
  }
  if (s.selected) {
    const other = s.inventory.find((i) => i.id === s.selected);
    tryCombine(other, item);
    return;
  }
  s.selected = item.id;
  // The blurb shows in the journal line beside the inventory strip — opening
  // a dialogue here would swallow the next click, which is the combine.
  s.log.push(`${item.name}: ${item.blurb}`);
};

function tryCombine(a, b) {
  const s = game.state;
  const ids = [a.id, b.id].sort().join('+');
  if (ids === 'lantern+oilCan') {
    removeItem(s, 'oilCan');
    removeItem(s, 'lantern');
    addItem(s, 'litLantern');
    setFlag(s, 'lanternLit');
    s.puzzlesSolved += 1;
    s.selected = 'litLantern';
    game.sound.unlock();
    say('lanternLit');
    s.log.push('Lit the lantern.');
    return;
  }
  s.selected = null;
  say('wrongCombo');
}

game.clearSelection = function clearSelection() {
  game.state.selected = null;
};

game.closeDialogue = function closeDialogue() {
  game.state.dialogue = null;
  game.sound.click();
};

game.closeSafe = function closeSafe() {
  game.state.safeOpen = false;
  game.state.safeEntry = '';
};

game.pressSafeKey = function pressSafeKey(label) {
  const s = game.state;
  if (label === 'C') {
    s.safeEntry = '';
    game.sound.click();
    return;
  }
  if (label === 'OK') {
    if (s.safeEntry === SAFE_CODE) {
      setFlag(s, 'safeOpen');
      s.puzzlesSolved += 1;
      addItem(s, 'deed');
      s.safeOpen = false;
      s.safeEntry = '';
      s.won = true;
      game.sound.win();
      s.dialogue = { speaker: 'Nadia Voss', text: DIALOGUE.safeOpen.text };
      s.log.push('Opened the safe — found the Starlight Deed!');
    } else {
      s.flags.wrongCodes += 1;
      s.safeEntry = '';
      if (s.flags.wrongCodes >= MAX_WRONG_CODES) {
        s.lost = true;
        s.safeOpen = false;
        game.sound.lose();
        s.dialogue = { speaker: 'The Manor', text: DIALOGUE.lose.text };
      } else {
        game.sound.error();
        say('safeWrong');
      }
    }
    return;
  }
  if (/^[0-9]$/.test(label) && s.safeEntry.length < 4) {
    s.safeEntry += label;
    game.sound.click();
  }
};

game.cycleHotspot = function cycleHotspot() {
  const s = game.state;
  const list = visibleHotspots(s);
  if (!list.length) return;
  const at = list.findIndex((h) => h.id === s.hover);
  const next = list[(at + 1) % list.length];
  s.hover = next.id;
};

game.toggleMute = function toggleMute() {
  game.sound.setMuted(!game.sound.muted);
  game.state.log.push(game.sound.muted ? 'Sound muted.' : 'Sound on.');
};

game.restart = function restart() {
  const fresh = createInitialState();
  Object.assign(game.state, fresh);
  game.state.dialogue = { speaker: DIALOGUE.intro.speaker, text: DIALOGUE.intro.text };
};

// ---- main loop ----
let lastTime = 0;
let shotFrozenTime = null;

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
  lastTime = now;
  const s = game.state;
  const t = shotFrozenTime !== null ? shotFrozenTime : now;
  const p = s.player;
  if (p.walking && !s.won && !s.lost) {
    const dx = p.targetX - p.x;
    const step = WALK_SPEED * dt;
    if (Math.abs(dx) <= step) {
      p.x = p.targetX;
      p.walking = false;
      if (s.pendingAction) {
        const action = s.pendingAction;
        s.pendingAction = null;
        if (action.kind === 'hotspot') runHotspot(action.id);
        else if (action.kind === 'exit') runExit(action.id);
      }
    } else {
      p.x += Math.sign(dx) * step;
      p.dir = Math.sign(dx);
      game.stepClock += dt;
      if (game.stepClock > 0.34) {
        game.stepClock = 0;
        game.sound.step();
      }
    }
  }
  render(ctx, s, t);
  requestAnimationFrame(frame);
}

function boot() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed') || '1');
  if (shot) {
    // Screenshot staging: a fixed clock so renders are deterministic.
    shotFrozenTime = 1200 + seed * 137;
    applyShot(game.state, shot);
  } else {
    game.state.dialogue = { speaker: DIALOGUE.intro.speaker, text: DIALOGUE.intro.text };
  }
  attachInput(canvas, game);
  // For automated playtests and screenshots.
  window.__game = game;
  window.__shotReady = true;
  requestAnimationFrame(frame);
}

boot();
