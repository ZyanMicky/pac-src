// Mouse and keyboard input: hover tracking, click-to-walk, click-to-use,
// inventory selection and combining, the safe keypad, and shortcuts.
// Input never mutates the game directly — it calls the handlers main.js gives
// it, so the rules live in one place.
import { roomOf, visibleHotspots, visibleExits } from './rooms.js';
import { inventorySlots, safePadButtons } from './render.js';

function pointInRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  };
}

// What is under the cursor right now: a safe key, an inventory slot, a
// hotspot, an exit, or the floor.
export function hitTest(state, x, y) {
  if (state.safeOpen) {
    for (const b of safePadButtons()) {
      if (pointInRect(x, y, b)) return { kind: 'safe', id: b.label };
    }
    return { kind: 'none' };
  }
  for (const slot of inventorySlots(state)) {
    if (pointInRect(x, y, slot)) return { kind: 'inventory', id: `inv-${slot.index}`, index: slot.index };
  }
  for (const hs of visibleHotspots(state)) {
    if (pointInRect(x, y, hs)) return { kind: 'hotspot', id: hs.id };
  }
  for (const ex of visibleExits(state)) {
    if (pointInRect(x, y, ex)) return { kind: 'exit', id: ex.id };
  }
  if (y > 60 && y < 620) return { kind: 'floor', x, y };
  return { kind: 'none' };
}

export function attachInput(canvas, game) {
  const state = game.state;

  function updateHover(event) {
    const { x, y } = canvasPoint(canvas, event);
    const hit = hitTest(state, x, y);
    state.hover = hit.kind === 'none' ? null : hit.id;
    canvas.style.cursor =
      hit.kind === 'hotspot' || hit.kind === 'exit' || hit.kind === 'inventory' || hit.kind === 'safe'
        ? 'pointer'
        : 'default';
  }

  canvas.addEventListener('mousemove', updateHover);

  canvas.addEventListener('click', (event) => {
    game.sound.ensure();
    if (state.won || state.lost) return;
    const { x, y } = canvasPoint(canvas, event);
    // A dialogue line eats the click and closes itself.
    if (state.dialogue) {
      game.closeDialogue();
      return;
    }
    const hit = hitTest(state, x, y);
    if (hit.kind === 'safe') {
      game.pressSafeKey(hit.id);
      return;
    }
    if (hit.kind === 'inventory') {
      game.clickInventory(hit.index);
      return;
    }
    if (hit.kind === 'hotspot') {
      game.clickHotspot(hit.id);
      return;
    }
    if (hit.kind === 'exit') {
      game.clickExit(hit.id);
      return;
    }
    if (hit.kind === 'floor') {
      game.walkTo(Math.max(60, Math.min(1220, hit.x)));
    }
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'm' || event.key === 'M') {
      game.toggleMute();
      return;
    }
    if (state.won || state.lost) {
      if (event.key === 'r' || event.key === 'R') game.restart();
      return;
    }
    if (event.key === 'Escape') {
      if (state.safeOpen) game.closeSafe();
      else if (state.dialogue) game.closeDialogue();
      else if (state.selected) game.clearSelection();
      return;
    }
    if (state.safeOpen) {
      if (/^[0-9]$/.test(event.key)) game.pressSafeKey(event.key);
      else if (event.key === 'Enter') game.pressSafeKey('OK');
      else if (event.key === 'Backspace') game.pressSafeKey('C');
      return;
    }
    if (event.key >= '1' && event.key <= '6') {
      game.clickInventory(Number(event.key) - 1);
      return;
    }
    if (event.key === 'Tab') {
      event.preventDefault();
      game.cycleHotspot();
      return;
    }
    if (event.key === 'ArrowLeft' || event.key === 'a') game.nudge(-60);
    if (event.key === 'ArrowRight' || event.key === 'd') game.nudge(60);
  });
}
