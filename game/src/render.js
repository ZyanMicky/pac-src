// Every pixel of the game is painted here with canvas paths — no image files.
// One painter per room, plus the character, the HUD, the dialogue bar, the
// inventory strip, the safe keypad and the ending screens.
import { VIEW_W, VIEW_H, FLOOR_Y, PALETTE, OBJECTIVE_STAGES } from './config.js';
import { roomOf, visibleHotspots, visibleExits } from './rooms.js';
import { objectiveStage } from './state.js';
import { mulberry32 } from './rng.js';

const GOLD = PALETTE.gold;
const CREAM = PALETTE.cream;

// The safe keypad's buttons, shared with input.js so clicks land on them.
export function safePadButtons() {
  const buttons = [];
  const labels = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'OK'];
  const ox = 490;
  const oy = 330;
  labels.forEach((label, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    buttons.push({ label, x: ox + col * 100, y: oy + row * 62, w: 88, h: 50 });
  });
  return buttons;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wallGradient(ctx, top, bottom) {
  const g = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  return g;
}

function floorBoards(ctx, base, line) {
  ctx.fillStyle = base;
  ctx.fillRect(0, FLOOR_Y, VIEW_W, VIEW_H - FLOOR_Y);
  ctx.strokeStyle = line;
  ctx.lineWidth = 2;
  for (let x = 0; x < VIEW_W; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, FLOOR_Y);
    ctx.lineTo(x - 40, VIEW_H);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, FLOOR_Y + 46);
  ctx.lineTo(VIEW_W, FLOOR_Y + 46);
  ctx.stroke();
}

function dustMotes(ctx, seed, count, t) {
  const rng = mulberry32(seed);
  ctx.save();
  for (let i = 0; i < count; i++) {
    const x = rng() * VIEW_W;
    const y = 80 + rng() * 420;
    const drift = Math.sin(t / 1600 + i * 1.7) * 8;
    const alpha = 0.12 + 0.1 * Math.sin(t / 900 + i);
    ctx.fillStyle = `rgba(242, 227, 198, ${Math.max(0.03, alpha)})`;
    ctx.beginPath();
    ctx.arc(x + drift, y, 1.6 + rng() * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function pictureFrame(ctx, x, y, w, h, inner) {
  ctx.fillStyle = '#8a6a2f';
  ctx.fillRect(x - 8, y - 8, w + 16, h + 16);
  ctx.fillStyle = '#5d4520';
  ctx.fillRect(x - 4, y - 4, w + 8, h + 8);
  ctx.fillStyle = inner;
  ctx.fillRect(x, y, w, h);
}

function paintFoyer(ctx, state, t) {
  ctx.fillStyle = wallGradient(ctx, '#6b4536', '#3a241c');
  ctx.fillRect(0, 0, VIEW_W, FLOOR_Y);
  floorBoards(ctx, '#4a2f22', '#33200f');
  // Wainscoting band.
  ctx.fillStyle = '#2c1a12';
  ctx.fillRect(0, 470, VIEW_W, 130);
  ctx.fillStyle = '#7a5a34';
  ctx.fillRect(0, 466, VIEW_W, 4);
  // Grand staircase (left).
  ctx.fillStyle = '#3d2718';
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(300 + i * 8, 540 - i * 42, 190 - i * 8, 42);
  }
  ctx.strokeStyle = '#c98f2e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(300, 540);
  ctx.lineTo(300, 250);
  ctx.stroke();
  // Chandelier with a warm flicker.
  const flicker = 0.85 + 0.15 * Math.sin(t / 300);
  const glow = ctx.createRadialGradient(640, 105, 8, 640, 105, 150);
  glow.addColorStop(0, `rgba(255, 214, 130, ${0.5 * flicker})`);
  glow.addColorStop(1, 'rgba(255, 214, 130, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(480, 0, 320, 260);
  ctx.strokeStyle = '#8a6a2f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(640, 0);
  ctx.lineTo(640, 80);
  ctx.stroke();
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.ellipse(640, 105, 46, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const dx of [-30, 0, 30]) {
    ctx.fillStyle = `rgba(255, 236, 170, ${flicker})`;
    ctx.beginPath();
    ctx.arc(640 + dx, 88, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Crooked portrait (the brass key hides behind it).
  ctx.save();
  ctx.translate(640, 265);
  ctx.rotate(state.flags.portraitMoved ? -0.02 : 0.07);
  pictureFrame(ctx, -80, -85, 160, 170, '#2b4a4a');
  ctx.fillStyle = '#1c1410';
  ctx.beginPath();
  ctx.arc(0, -18, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3d2f23';
  ctx.fillRect(-42, 18, 84, 62);
  ctx.fillStyle = '#d9a441';
  ctx.font = '11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('E. BLACKWOOD', 0, 68);
  ctx.restore();
  if (state.flags.portraitMoved) {
    ctx.fillStyle = '#f2e3c6';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('✦ something glints behind the frame', 640, 380);
  }
  // Mrs. Bramwell, the housekeeper (right).
  drawBramwell(ctx, 935, 550, t);
  // Cellar door in the floor.
  ctx.fillStyle = '#241608';
  ctx.fillRect(560, 470, 160, 130);
  ctx.strokeStyle = '#8a6a2f';
  ctx.lineWidth = 4;
  ctx.strokeRect(560, 470, 160, 130);
  ctx.fillStyle = '#c98f2e';
  ctx.beginPath();
  ctx.arc(700, 535, 7, 0, Math.PI * 2);
  ctx.fill();
  dustMotes(ctx, 11, 26, t);
}

function drawBramwell(ctx, x, y, t) {
  const sway = Math.sin(t / 1200) * 2;
  ctx.save();
  ctx.translate(x + sway, y);
  // Long grey dress.
  ctx.fillStyle = '#4a4450';
  ctx.beginPath();
  ctx.moveTo(-34, 0);
  ctx.quadraticCurveTo(-40, -90, -16, -128);
  ctx.lineTo(16, -128);
  ctx.quadraticCurveTo(40, -90, 34, 0);
  ctx.closePath();
  ctx.fill();
  // Apron and shawl.
  ctx.fillStyle = '#e8d9b0';
  ctx.beginPath();
  ctx.moveTo(-22, -118);
  ctx.lineTo(22, -118);
  ctx.lineTo(28, -40);
  ctx.lineTo(-28, -40);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6b5a6e';
  ctx.beginPath();
  ctx.moveTo(-20, -128);
  ctx.quadraticCurveTo(0, -146, 20, -128);
  ctx.lineTo(14, -116);
  ctx.quadraticCurveTo(0, -128, -14, -116);
  ctx.closePath();
  ctx.fill();
  // Head with grey bun.
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath();
  ctx.arc(0, -158, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#cfc4b0';
  ctx.beginPath();
  ctx.arc(0, -170, 15, Math.PI, 0);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -176, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function paintLibrary(ctx, state, t) {
  ctx.fillStyle = wallGradient(ctx, '#4a3826', '#241a10');
  ctx.fillRect(0, 0, VIEW_W, FLOOR_Y);
  floorBoards(ctx, '#3a2a18', '#241a08');
  // Bookshelves: one tall case on the right, and a shorter case on the left
  // wall above the fireplace, with coloured spines.
  const rng = mulberry32(77);
  const spineColors = ['#7a2e2e', '#2e5a3a', '#2e4a7a', '#8a6a2f', '#5a3a6e', '#a4552e'];
  const cases = [
    { sx: 880, sy: 120, h: 420, shelves: 4 },
    { sx: 240, sy: 120, h: 230, shelves: 2 },
  ];
  for (const c of cases) {
    ctx.fillStyle = '#2c1e10';
    ctx.fillRect(c.sx, c.sy, 300, c.h);
    for (let shelf = 0; shelf < c.shelves; shelf++) {
      const sy = c.sy + 20 + shelf * 100;
      for (let b = 0; b < 12; b++) {
        ctx.fillStyle = spineColors[Math.floor(rng() * spineColors.length)];
        const bw = 18 + rng() * 8;
        ctx.fillRect(c.sx + 12 + b * 24, sy, bw, 78);
      }
      ctx.fillStyle = '#4a3a22';
      ctx.fillRect(c.sx + 8, sy + 78, 284, 8);
    }
  }
  // Fireplace (left, cold).
  ctx.fillStyle = '#5a5a5a';
  ctx.fillRect(250, 380, 190, 160);
  ctx.fillStyle = '#1c1410';
  ctx.fillRect(290, 430, 110, 110);
  ctx.fillStyle = '#8a8a8a';
  ctx.fillRect(235, 360, 220, 24);
  ctx.fillStyle = '#777';
  ctx.font = '12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('cold ash', 345, 470);
  // Writing desk (centre) with a lamp.
  ctx.fillStyle = '#4a2f18';
  ctx.fillRect(520, 430, 240, 18);
  ctx.fillRect(530, 448, 14, 92);
  ctx.fillRect(736, 448, 14, 92);
  ctx.fillStyle = '#5d3a1e';
  ctx.fillRect(560, 448, 160, 60);
  if (state.flags.deskUnlocked) {
    ctx.fillStyle = '#e8d9b0';
    ctx.fillRect(575, 452, 60, 44);
    ctx.fillStyle = '#1c1410';
    ctx.font = '10px Georgia, serif';
    ctx.fillText('torn note', 605, 478);
    ctx.fillStyle = '#c98f2e';
    ctx.fillRect(660, 460, 44, 26);
    ctx.fillStyle = '#8a6a2f';
    ctx.fillText('oil', 682, 478);
  } else {
    ctx.fillStyle = '#c98f2e';
    ctx.beginPath();
    ctx.arc(640, 478, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Desk lamp glow.
  const flicker = 0.85 + 0.15 * Math.sin(t / 260 + 2);
  const glow = ctx.createRadialGradient(740, 400, 6, 740, 400, 130);
  glow.addColorStop(0, `rgba(255, 214, 130, ${0.45 * flicker})`);
  glow.addColorStop(1, 'rgba(255, 214, 130, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(600, 280, 280, 260);
  ctx.fillStyle = '#2e5a3a';
  ctx.beginPath();
  ctx.moveTo(720, 380);
  ctx.lineTo(760, 380);
  ctx.lineTo(750, 410);
  ctx.lineTo(730, 410);
  ctx.closePath();
  ctx.fill();
  dustMotes(ctx, 23, 22, t);
}

function paintStudy(ctx, state, t) {
  ctx.fillStyle = wallGradient(ctx, '#37452f', '#1c241a');
  ctx.fillRect(0, 0, VIEW_W, FLOOR_Y);
  floorBoards(ctx, '#33302a', '#1c1a14');
  // Brass plaque (the year clue).
  ctx.fillStyle = '#8a6a2f';
  ctx.fillRect(540, 150, 200, 90);
  ctx.fillStyle = '#d9a441';
  ctx.fillRect(548, 158, 184, 74);
  ctx.fillStyle = '#3a2a10';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('EAST WING', 640, 188);
  ctx.font = '13px Georgia, serif';
  ctx.fillText('ERECTED MDCCCXCVII', 640, 212);
  // Grandfather's portrait.
  pictureFrame(ctx, 820, 170, 180, 210, '#2b3a4a');
  ctx.fillStyle = '#1c1410';
  ctx.beginPath();
  ctx.arc(910, 250, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8e0d0';
  ctx.beginPath();
  ctx.moveTo(872, 320);
  ctx.quadraticCurveTo(910, 270, 948, 320);
  ctx.lineTo(948, 380);
  ctx.lineTo(872, 380);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d9a441';
  ctx.font = '11px Georgia, serif';
  ctx.fillText('E. BLACKWOOD, 1897', 910, 368);
  // Globe on a stand.
  ctx.fillStyle = '#5d4520';
  ctx.fillRect(300, 520, 10, 40);
  ctx.fillRect(270, 556, 70, 10);
  ctx.fillStyle = '#2e5a7a';
  ctx.beginPath();
  ctx.arc(305, 470, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a7a4a';
  ctx.beginPath();
  ctx.ellipse(290, 455, 20, 12, 0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(322, 490, 16, 10, -0.4, 0, Math.PI * 2);
  ctx.fill();
  // Desk with papers.
  ctx.fillStyle = '#4a2f18';
  ctx.fillRect(560, 430, 260, 18);
  ctx.fillRect(575, 448, 14, 92);
  ctx.fillRect(790, 448, 14, 92);
  ctx.fillStyle = '#e8d9b0';
  ctx.save();
  ctx.translate(640, 428);
  ctx.rotate(-0.06);
  ctx.fillRect(-50, -14, 100, 28);
  ctx.restore();
  ctx.fillStyle = '#1c1410';
  ctx.font = '10px Georgia, serif';
  ctx.fillText('papers', 640, 432);
  dustMotes(ctx, 41, 18, t);
}

function paintCellar(ctx, state, t) {
  const lit = state.flags.lanternLit;
  ctx.fillStyle = wallGradient(ctx, lit ? '#4a4258' : '#16121e', lit ? '#2a2438' : '#0a0810');
  ctx.fillRect(0, 0, VIEW_W, FLOOR_Y);
  ctx.fillStyle = lit ? '#3a3444' : '#121016';
  ctx.fillRect(0, FLOOR_Y, VIEW_W, VIEW_H - FLOOR_Y);
  // Stone blocks.
  ctx.strokeStyle = lit ? '#4a4450' : '#241f2e';
  ctx.lineWidth = 2;
  for (let y = 60; y < FLOOR_Y; y += 70) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW_W, y);
    ctx.stroke();
    for (let x = (y % 140 === 0 ? 0 : 90); x < VIEW_W; x += 180) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 70);
      ctx.stroke();
    }
  }
  if (!lit) {
    // In the dark the cellar is a black mouth; only the stairs back are drawn.
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, VIEW_W, FLOOR_Y);
    ctx.fillStyle = '#f2e3c6';
    ctx.font = 'italic 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('It is pitch black down here. I need a light.', 640, 300);
    return;
  }
  // Wine barrels (right).
  for (const [bx, by, bw] of [[900, 430, 110], [1010, 450, 90]]) {
    ctx.fillStyle = '#4a2f18';
    ctx.beginPath();
    ctx.ellipse(bx + bw / 2, by + 55, bw / 2, 55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a6a2f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(bx + bw / 2, by + 55, bw / 2, 55, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#d9a441';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('★', bx + bw / 2, by + 62);
  }
  // Cobwebbed corner.
  ctx.strokeStyle = 'rgba(220, 220, 220, 0.5)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(260, 170);
    ctx.lineTo(260 + i * 30, 300);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(260, 170);
    ctx.lineTo(440, 170 + i * 22);
    ctx.stroke();
  }
  // The iron safe (centre).
  ctx.fillStyle = '#2e2e33';
  ctx.fillRect(560, 330, 180, 210);
  ctx.fillStyle = '#3d3d44';
  ctx.fillRect(572, 342, 156, 186);
  ctx.strokeStyle = '#8a8a8a';
  ctx.lineWidth = 3;
  ctx.strokeRect(572, 342, 156, 186);
  ctx.fillStyle = '#c8c8c8';
  ctx.beginPath();
  ctx.arc(650, 420, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1410';
  ctx.beginPath();
  ctx.arc(650, 420, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.arc(650, 420, 6, 0, Math.PI * 2);
  ctx.fill();
  for (const [hx, hy] of [[592, 362], [708, 362], [592, 508], [708, 508]]) {
    ctx.fillStyle = '#8a8a8a';
    ctx.beginPath();
    ctx.arc(hx, hy, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  if (state.flags.safeOpen) {
    ctx.fillStyle = '#e8d9b0';
    ctx.fillRect(600, 470, 100, 50);
    ctx.fillStyle = '#1c1410';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('★ THE DEED ★', 650, 500);
  }
  dustMotes(ctx, 57, 14, t);
}

function drawPlayer(ctx, state, t) {
  const p = state.player;
  const bob = p.walking ? Math.abs(Math.sin(t / 90)) * 5 : Math.sin(t / 1200) * 1.5;
  const x = p.x;
  const y = p.y - bob;
  ctx.save();
  ctx.translate(x, y);
  // Lantern light halo when lit.
  if (state.flags.lanternLit) {
    const glow = ctx.createRadialGradient(20 * p.dir, -90, 6, 20 * p.dir, -90, 170);
    glow.addColorStop(0, 'rgba(255, 214, 130, 0.4)');
    glow.addColorStop(1, 'rgba(255, 214, 130, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-180, -280, 400, 340);
  }
  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak.
  ctx.fillStyle = '#3a2e4a';
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  ctx.quadraticCurveTo(-24, -70, -10, -96);
  ctx.lineTo(10, -96);
  ctx.quadraticCurveTo(24, -70, 20, 0);
  ctx.closePath();
  ctx.fill();
  // Cream scarf.
  ctx.fillStyle = '#e8d9b0';
  ctx.beginPath();
  ctx.moveTo(-12, -92);
  ctx.lineTo(12, -92);
  ctx.lineTo(16, -78);
  ctx.lineTo(-16, -78);
  ctx.closePath();
  ctx.fill();
  // Head with auburn hair.
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath();
  ctx.arc(0, -112, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a3a1e';
  ctx.beginPath();
  ctx.arc(0, -116, 14, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(-14, -118, 6, 26);
  ctx.fillRect(8, -118, 6, 26);
  // Lantern in hand when lit.
  if (state.flags.lanternLit) {
    const hx = 26 * p.dir;
    ctx.strokeStyle = '#8a6a2f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(14 * p.dir, -70);
    ctx.lineTo(hx, -58);
    ctx.stroke();
    ctx.fillStyle = '#2e2e33';
    ctx.fillRect(hx - 8, -58, 16, 22);
    ctx.fillStyle = 'rgba(255, 220, 140, 0.95)';
    ctx.fillRect(hx - 5, -54, 10, 14);
  }
  ctx.restore();
}

function hotspotMarker(ctx, hs, hovered, t) {
  const cx = hs.x + hs.w / 2;
  const cy = hs.y + hs.h / 2;
  const pulse = 0.55 + 0.3 * Math.sin(t / 400);
  ctx.save();
  ctx.strokeStyle = hovered ? `rgba(255, 220, 130, 1)` : `rgba(217, 164, 65, ${pulse})`;
  ctx.lineWidth = hovered ? 3 : 2;
  ctx.setLineDash([8, 6]);
  roundRect(ctx, hs.x, hs.y, hs.w, hs.h, 10);
  ctx.stroke();
  ctx.setLineDash([]);
  // Small diamond marker so the hotspot reads as usable at a glance.
  ctx.fillStyle = hovered ? '#ffe082' : '#d9a441';
  ctx.beginPath();
  ctx.moveTo(cx, hs.y - 14);
  ctx.lineTo(cx + 7, hs.y - 7);
  ctx.lineTo(cx, hs.y);
  ctx.lineTo(cx - 7, hs.y - 7);
  ctx.closePath();
  ctx.fill();
  if (hovered) {
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    const label = hs.label;
    const tw = ctx.measureText(label).width + 20;
    ctx.fillStyle = 'rgba(20, 16, 12, 0.9)';
    roundRect(ctx, cx - tw / 2, hs.y - 44, tw, 26, 6);
    ctx.fill();
    ctx.fillStyle = '#f2e3c6';
    ctx.fillText(label, cx, hs.y - 26);
  }
  ctx.restore();
}

function drawExits(ctx, state) {
  for (const ex of visibleExits(state)) {
    ctx.save();
    const locked = ex.locked && !state.flags.deskUnlocked && ex.to === 'study';
    ctx.fillStyle = 'rgba(20, 16, 12, 0.55)';
    ctx.fillRect(ex.x, ex.y, ex.w, ex.h);
    ctx.strokeStyle = state.hover === ex.id ? '#ffe082' : '#8a6a2f';
    ctx.lineWidth = 3;
    ctx.strokeRect(ex.x, ex.y, ex.w, ex.h);
    ctx.fillStyle = state.hover === ex.id ? '#ffe082' : '#f2e3c6';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(locked ? '🔒 ' + ex.label : '➤ ' + ex.label, ex.x + ex.w / 2, ex.y + ex.h / 2 + 6);
    ctx.restore();
  }
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawDialogueBar(ctx, state) {
  if (!state.dialogue) return;
  const d = state.dialogue;
  ctx.save();
  ctx.fillStyle = 'rgba(20, 16, 12, 0.92)';
  roundRect(ctx, 90, 512, 1100, 84, 10);
  ctx.fill();
  ctx.strokeStyle = '#8a6a2f';
  ctx.lineWidth = 2;
  roundRect(ctx, 90, 512, 1100, 84, 10);
  ctx.stroke();
  ctx.fillStyle = '#d9a441';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(d.speaker, 116, 540);
  ctx.fillStyle = '#f2e3c6';
  ctx.font = '16px Georgia, serif';
  const lines = wrapText(ctx, d.text, 1040);
  lines.slice(0, 2).forEach((line, i) => ctx.fillText(line, 116, 564 + i * 22));
  ctx.fillStyle = '#a89878';
  ctx.font = '12px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText('click to continue', 1164, 586);
  ctx.restore();
}

function drawItemIcon(ctx, id, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  const s = size / 56;
  ctx.scale(s, s);
  ctx.lineWidth = 3;
  if (id === 'brassKey') {
    ctx.strokeStyle = '#d9a441';
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.arc(-12, -6, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-4, -2);
    ctx.lineTo(18, 12);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(10, 6);
    ctx.lineTo(16, 12);
    ctx.lineTo(12, 18);
    ctx.stroke();
  } else if (id === 'oilCan') {
    ctx.fillStyle = '#8a8a8a';
    ctx.beginPath();
    ctx.moveTo(-16, 14);
    ctx.lineTo(-16, -8);
    ctx.lineTo(6, -8);
    ctx.lineTo(6, 14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8a8a8a';
    ctx.beginPath();
    ctx.moveTo(6, -4);
    ctx.lineTo(20, -16);
    ctx.stroke();
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.arc(-4, -12, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'lantern' || id === 'litLantern') {
    ctx.strokeStyle = '#8a6a2f';
    ctx.beginPath();
    ctx.arc(0, -14, 8, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#2e2e33';
    ctx.fillRect(-12, -10, 24, 26);
    ctx.fillStyle = id === 'litLantern' ? 'rgba(255, 220, 140, 0.95)' : '#5a5a5a';
    ctx.fillRect(-8, -6, 16, 18);
  } else if (id === 'tornNote') {
    ctx.fillStyle = '#e8d9b0';
    ctx.save();
    ctx.rotate(-0.08);
    ctx.fillRect(-14, -16, 28, 34);
    ctx.strokeStyle = '#1c1410';
    ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(-10, -8 + i * 7);
      ctx.lineTo(10, -8 + i * 7);
      ctx.stroke();
    }
    ctx.restore();
  } else if (id === 'deed') {
    ctx.fillStyle = '#e8d9b0';
    ctx.fillRect(-14, -18, 28, 36);
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.arc(0, -4, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a2e2e';
    ctx.fillRect(-10, 12, 20, 6);
  }
  ctx.restore();
}

export function inventorySlots(state) {
  const slots = [];
  const startX = 470;
  for (let i = 0; i < 6; i++) {
    slots.push({ index: i, x: startX + i * 66, y: 636, w: 56, h: 56 });
  }
  return slots;
}

function drawInventory(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 16, 12, 0.92)';
  ctx.fillRect(0, 620, VIEW_W, 100);
  ctx.fillStyle = '#8a6a2f';
  ctx.fillRect(0, 620, VIEW_W, 3);
  ctx.fillStyle = '#d9a441';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('INVENTORY', 40, 656);
  ctx.fillStyle = '#a89878';
  ctx.font = '12px Georgia, serif';
  ctx.fillText('click an item to use it · keys 1–6 select', 40, 676);
  const slots = inventorySlots(state);
  slots.forEach((slot, i) => {
    const item = state.inventory[i];
    const selected = item && state.selected === item.id;
    const hovered = state.hover === `inv-${i}`;
    ctx.fillStyle = selected ? '#5d4520' : '#2c241c';
    roundRect(ctx, slot.x, slot.y, slot.w, slot.h, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffe082' : hovered ? '#d9a441' : '#5d4520';
    ctx.lineWidth = selected ? 3 : 2;
    roundRect(ctx, slot.x, slot.y, slot.w, slot.h, 8);
    ctx.stroke();
    if (item) {
      drawItemIcon(ctx, item.id, slot.x + 28, slot.y + 28, 44);
      if (selected || hovered) {
        ctx.fillStyle = '#f2e3c6';
        ctx.font = '12px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText(item.name, slot.x + 28, slot.y + 70);
      }
    } else {
      ctx.fillStyle = '#5d4a32';
      ctx.font = '20px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('·', slot.x + 28, slot.y + 36);
    }
  });
  // Journal: the last event, right side.
  ctx.fillStyle = '#a89878';
  ctx.font = 'italic 13px Georgia, serif';
  ctx.textAlign = 'right';
  const last = state.log[state.log.length - 1];
  if (last) ctx.fillText(last, 1240, 656);
  ctx.restore();
}

function drawHud(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 16, 12, 0.88)';
  ctx.fillRect(0, 0, VIEW_W, 46);
  ctx.fillStyle = '#8a6a2f';
  ctx.fillRect(0, 46, VIEW_W, 2);
  const room = roomOf(state);
  ctx.fillStyle = '#d9a441';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('THE LANTERN OF BLACKWOOD MANOR', 20, 29);
  ctx.fillStyle = '#f2e3c6';
  ctx.font = '15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${room.name} — ${room.tagline}`, 640, 29);
  ctx.fillStyle = '#a89878';
  ctx.font = '13px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(`Objective: ${OBJECTIVE_STAGES[objectiveStage(state)]}`, 1260, 20);
  ctx.fillText(`Moves: ${state.moves} · Puzzles: ${state.puzzlesSolved}/3`, 1260, 38);
  ctx.restore();
}

function drawSafeOverlay(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 8, 6, 0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#241a10';
  roundRect(ctx, 430, 180, 420, 420, 14);
  ctx.fill();
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 3;
  roundRect(ctx, 430, 180, 420, 420, 14);
  ctx.stroke();
  ctx.fillStyle = '#d9a441';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('THE IRON SAFE', 640, 222);
  ctx.fillStyle = '#a89878';
  ctx.font = 'italic 14px Georgia, serif';
  ctx.fillText('“The year the east wing rose.”', 640, 246);
  // Entry display.
  ctx.fillStyle = '#14100c';
  roundRect(ctx, 490, 262, 300, 48, 8);
  ctx.fill();
  ctx.fillStyle = '#ffe082';
  ctx.font = 'bold 30px Georgia, serif';
  const shown = state.safeEntry.padEnd(4, '–');
  ctx.fillText(shown.split('').join('  '), 640, 296);
  // Keypad.
  for (const b of safePadButtons()) {
    const hovered = state.hover === `safe-${b.label}`;
    ctx.fillStyle = hovered ? '#5d4520' : '#2c241c';
    roundRect(ctx, b.x, b.y, b.w, b.h, 8);
    ctx.fill();
    ctx.strokeStyle = hovered ? '#ffe082' : '#8a6a2f';
    ctx.lineWidth = 2;
    roundRect(ctx, b.x, b.y, b.w, b.h, 8);
    ctx.stroke();
    ctx.fillStyle = '#f2e3c6';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + 33);
  }
  ctx.fillStyle = '#a89878';
  ctx.font = '13px Georgia, serif';
  ctx.fillText(`Wrong attempts: ${state.flags.wrongCodes} / 3 — Esc to step back`, 640, 584);
  ctx.restore();
}

function drawEndOverlay(ctx, state) {
  ctx.save();
  ctx.fillStyle = state.won ? 'rgba(20, 26, 16, 0.82)' : 'rgba(16, 10, 10, 0.85)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = state.won ? '#2e4a2e' : '#3a1e1e';
  roundRect(ctx, 340, 190, 600, 340, 16);
  ctx.fill();
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 3;
  roundRect(ctx, 340, 190, 600, 340, 16);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe082';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(state.won ? '★ THE MANOR IS SAVED ★' : 'THE SAFE SEALS ITSELF', 640, 268);
  ctx.fillStyle = '#f2e3c6';
  ctx.font = '17px Georgia, serif';
  const text = state.won
    ? 'The Starlight Deed is yours. Blackwood Manor will stand'
    : 'Three wrong years. The iron safe seals itself for another';
  const text2 = state.won
    ? 'for another hundred years — and Mrs. Bramwell is smiling.'
    : 'hundred years. The deed stays lost in the dark.';
  ctx.fillText(text, 640, 316);
  ctx.fillText(text2, 640, 342);
  ctx.fillStyle = '#a89878';
  ctx.font = '15px Georgia, serif';
  ctx.fillText(`Moves: ${state.moves} · Puzzles solved: ${state.puzzlesSolved}/3`, 640, 392);
  ctx.fillStyle = '#d9a441';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('Press R to play again', 640, 470);
  ctx.restore();
}

export function render(ctx, state, t) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  const painters = { foyer: paintFoyer, library: paintLibrary, study: paintStudy, cellar: paintCellar };
  painters[state.room](ctx, state, t);
  drawExits(ctx, state);
  for (const hs of visibleHotspots(state)) {
    hotspotMarker(ctx, hs, state.hover === hs.id, t);
  }
  drawPlayer(ctx, state, t);
  drawHud(ctx, state);
  drawDialogueBar(ctx, state);
  drawInventory(ctx, state);
  if (state.safeOpen) drawSafeOverlay(ctx, state);
  if (state.won || state.lost) drawEndOverlay(ctx, state);
}
