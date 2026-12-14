// render.js — all drawing for Emberfall Tactics: the board, terrain,
// unit figures with distinct silhouettes, range overlays that never hide
// the grid, the initiative strip, unit cards and the damage preview.
// main.js owns state and input; this file only paints what it is given.

import { COLS, ROWS, TERRAIN, CLASSES } from './data.js';
import { key, terrainAt } from './engine.js';

export const TILE = 64;
export const BOARD_X = 24;
export const BOARD_Y = 92;
export const PANEL_X = 744;
export const W = 1280;
export const H = 800;

export const tileCenter = (x, y) => ({
  x: BOARD_X + x * TILE + TILE / 2,
  y: BOARD_Y + y * TILE + TILE / 2,
});

const INK = '#f0e4c3';
const DIM = '#b9ac8d';
const GOLD = '#e8a33d';
const PANEL = 'rgba(24,32,50,0.92)';
const PANEL_EDGE = 'rgba(232,163,61,0.45)';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function text(ctx, str, x, y, size = 15, color = INK, align = 'left', weight = '') {
  ctx.font = `${weight} ${size}px Georgia, serif`.trim();
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

// Deterministic speckle so terrain texture never shimmers between frames.
function hash(x, y, n) {
  let h = (x * 374761393 + y * 668265263 + n * 2246822519) >>> 0;
  h = (h ^ (h >> 13)) * 1274126177 >>> 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

const TILE_FILL = {
  '.': ['#5d6b45', '#55663f'],
  R: ['#8a7350', '#7d6847'],
  F: ['#3d5a3a', '#365234'],
  H: ['#7a7a52', '#6f6f4a'],
  T: ['#6b6f7d', '#606473'],
  W: ['#2e5f7a', '#2a5670'],
  M: ['#4a4038', '#423931'],
};

function drawTerrainTile(ctx, battle, x, y, time) {
  const ch = battle.map[y][x];
  const px = BOARD_X + x * TILE, py = BOARD_Y + y * TILE;
  const [a, b] = TILE_FILL[ch];
  ctx.fillStyle = (x + y) % 2 ? a : b;
  ctx.fillRect(px, py, TILE, TILE);

  if (ch === '.' || ch === 'R') {
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    for (let i = 0; i < 5; i++) {
      ctx.fillRect(px + 6 + hash(x, y, i) * 50, py + 6 + hash(y, x, i) * 50, 3, 2);
    }
    if (ch === 'R') {
      ctx.strokeStyle = 'rgba(60,45,25,0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px, py + TILE / 2 - 8); ctx.lineTo(px + TILE, py + TILE / 2 - 8);
      ctx.moveTo(px, py + TILE / 2 + 8); ctx.lineTo(px + TILE, py + TILE / 2 + 8);
      ctx.stroke();
    }
  }
  if (ch === 'F') {
    for (const [ox, oy, s] of [[18, 40, 15], [40, 30, 18], [28, 50, 12]]) {
      ctx.fillStyle = '#4a3520';
      ctx.fillRect(px + ox - 2, py + oy, 4, 9);
      ctx.fillStyle = '#274d2c';
      ctx.beginPath();
      ctx.moveTo(px + ox, py + oy - s - 8);
      ctx.lineTo(px + ox - s * 0.62, py + oy + 2);
      ctx.lineTo(px + ox + s * 0.62, py + oy + 2);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#33663a';
      ctx.beginPath();
      ctx.moveTo(px + ox, py + oy - s - 14);
      ctx.lineTo(px + ox - s * 0.45, py + oy - 4);
      ctx.lineTo(px + ox + s * 0.45, py + oy - 4);
      ctx.closePath(); ctx.fill();
    }
  }
  if (ch === 'H') {
    ctx.fillStyle = '#8f8f63';
    ctx.beginPath();
    ctx.moveTo(px + 8, py + 52); ctx.lineTo(px + 32, py + 16); ctx.lineTo(px + 56, py + 52);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a8a878';
    ctx.beginPath();
    ctx.moveTo(px + 32, py + 16); ctx.lineTo(px + 56, py + 52); ctx.lineTo(px + 32, py + 52);
    ctx.closePath(); ctx.fill();
    text(ctx, '▲', px + 32, py + 12, 11, '#e8ddae', 'center');
  }
  if (ch === 'M') {
    ctx.fillStyle = '#5d5049';
    ctx.beginPath();
    ctx.moveTo(px + 4, py + 58); ctx.lineTo(px + 32, py + 8); ctx.lineTo(px + 60, py + 58);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8e2d4';
    ctx.beginPath();
    ctx.moveTo(px + 32, py + 8); ctx.lineTo(px + 40, py + 24); ctx.lineTo(px + 24, py + 24);
    ctx.closePath(); ctx.fill();
  }
  if (ch === 'W') {
    ctx.strokeStyle = 'rgba(180,220,240,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const wy = py + 16 + i * 16 + Math.sin(time / 700 + x + i) * 2;
      ctx.beginPath();
      ctx.moveTo(px + 8, wy);
      ctx.quadraticCurveTo(px + 22, wy - 5, px + 36, wy);
      ctx.quadraticCurveTo(px + 48, wy + 5, px + 58, wy);
      ctx.stroke();
    }
  }
  if (ch === 'T') {
    ctx.fillStyle = '#7d8194';
    ctx.fillRect(px + 10, py + 22, 44, 34);
    ctx.fillStyle = '#5c6070';
    for (let i = 0; i < 4; i++) ctx.fillRect(px + 10 + i * 12, py + 14, 8, 10);
    ctx.fillStyle = '#3c3f4c';
    ctx.fillRect(px + 26, py + 38, 12, 18);
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.moveTo(px + 32, py + 4); ctx.lineTo(px + 44, py + 9); ctx.lineTo(px + 32, py + 14);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#3c3f4c'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px + 32, py + 4); ctx.lineTo(px + 32, py + 16); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(20,26,18,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
}

// ---- unit figures: one silhouette per class, team colours on the cloth --
const TEAM = {
  hero: { cloth: '#2e5fa3', trim: '#e8a33d', ring: '#7db4ff' },
  foe: { cloth: '#8c2f39', trim: '#3a3a44', ring: '#ff8a7d' },
};

export function drawUnitFigure(ctx, unit, cx, cy, scale = 1, time = 0) {
  const team = TEAM[unit.side];
  const bob = Math.sin(time / 480 + unit.id * 1.7) * 1.6;
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.scale(scale, scale);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath(); ctx.ellipse(0, 22, 17, 6, 0, 0, Math.PI * 2); ctx.fill();

  const skin = unit.side === 'hero' ? '#e8b98a' : '#c99a72';
  const steel = '#c8ccd6', darkSteel = '#8b90a0';

  const body = (w, h, color) => {
    ctx.fillStyle = color;
    rr(ctx, -w / 2, -h / 2 + 2, w, h, 7); ctx.fill();
  };
  const head = (r = 8, y = -17) => {
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(0, y, r, 0, Math.PI * 2); ctx.fill();
  };
  const blade = (x, y, ang, len, color = steel) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(3, -len * 0.8); ctx.lineTo(0, -len); ctx.lineTo(-3, -len * 0.8);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5a4632'; ctx.fillRect(-1.5, 0, 3, 7);
    ctx.restore();
  };

  switch (unit.cls) {
    case 'knight': {
      body(24, 30, darkSteel);
      ctx.fillStyle = team.cloth; ctx.fillRect(-12, -4, 24, 7);
      head(8.5);
      ctx.fillStyle = steel;
      ctx.beginPath(); ctx.arc(0, -19, 9.5, Math.PI, 0); ctx.fill();
      ctx.fillRect(-9.5, -19, 19, 4);
      ctx.fillStyle = team.trim;
      ctx.beginPath(); ctx.moveTo(0, -30); ctx.quadraticCurveTo(10, -26, 8, -16);
      ctx.quadraticCurveTo(3, -22, 0, -22); ctx.closePath(); ctx.fill();
      // shield
      ctx.fillStyle = team.cloth;
      ctx.beginPath();
      ctx.moveTo(-20, -8); ctx.lineTo(-8, -8); ctx.lineTo(-8, 8); ctx.lineTo(-14, 16); ctx.lineTo(-20, 8);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = team.trim; ctx.lineWidth = 2; ctx.stroke();
      blade(15, 2, 0.5, 26);
      break;
    }
    case 'archer': {
      body(20, 30, '#3f6b3a');
      ctx.fillStyle = team.cloth; ctx.fillRect(-10, 2, 20, 5);
      head(8);
      ctx.fillStyle = '#2e5230';
      ctx.beginPath(); ctx.arc(0, -19, 9.5, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-9, -18); ctx.lineTo(0, -30); ctx.lineTo(9, -18); ctx.closePath(); ctx.fill();
      // bow
      ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(14, -4, 17, -1.25, 1.25); ctx.stroke();
      ctx.strokeStyle = '#e8e2d4'; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(14 + Math.cos(-1.25) * 17, -4 + Math.sin(-1.25) * 17);
      ctx.lineTo(14 + Math.cos(1.25) * 17, -4 + Math.sin(1.25) * 17);
      ctx.stroke();
      break;
    }
    case 'mage': {
      ctx.fillStyle = '#5b3a8c';
      ctx.beginPath();
      ctx.moveTo(-13, 20); ctx.lineTo(-8, -10); ctx.lineTo(8, -10); ctx.lineTo(13, 20);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = GOLD; ctx.fillRect(-9, 4, 18, 4);
      head(8);
      ctx.fillStyle = '#4a2e73';
      ctx.beginPath();
      ctx.moveTo(-13, -20); ctx.lineTo(13, -20); ctx.lineTo(2, -38); ctx.closePath(); ctx.fill();
      ctx.fillRect(-14, -22, 28, 4);
      // staff with ember orb
      ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(16, 18); ctx.lineTo(16, -20); ctx.stroke();
      const glow = 0.75 + Math.sin(time / 300 + unit.id) * 0.25;
      ctx.fillStyle = `rgba(255,140,40,${glow})`;
      ctx.beginPath(); ctx.arc(16, -25, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd98a';
      ctx.beginPath(); ctx.arc(16, -25, 2.6, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'cleric': {
      ctx.fillStyle = '#e6ddc8';
      ctx.beginPath();
      ctx.moveTo(-13, 20); ctx.lineTo(-8, -10); ctx.lineTo(8, -10); ctx.lineTo(13, 20);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = team.cloth; ctx.fillRect(-3, -10, 6, 30);
      head(8);
      ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(0, -29, 8, 3, 0, 0, Math.PI * 2); ctx.stroke();
      // mace
      ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(14, 8); ctx.lineTo(18, -10); ctx.stroke();
      ctx.fillStyle = steel;
      ctx.beginPath(); ctx.arc(19, -14, 6, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'cavalry': {
      // horse
      ctx.fillStyle = '#7a5238';
      ctx.beginPath(); ctx.ellipse(-2, 10, 20, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(12, 6); ctx.lineTo(24, -8); ctx.lineTo(30, -4); ctx.lineTo(20, 10);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#4a3520';
      ctx.beginPath(); ctx.moveTo(14, 2); ctx.lineTo(24, -10); ctx.lineTo(18, 4); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#6b4630'; ctx.lineWidth = 4;
      for (const lx of [-16, -8, 8, 15]) {
        ctx.beginPath(); ctx.moveTo(lx, 16); ctx.lineTo(lx + (lx < 0 ? -2 : 2), 26); ctx.stroke();
      }
      ctx.fillStyle = team.cloth; ctx.fillRect(-12, 2, 18, 9);
      // rider
      body(18, 22, darkSteel);
      ctx.save(); ctx.translate(0, -8); head(7.5, -12);
      ctx.fillStyle = steel;
      ctx.beginPath(); ctx.arc(0, -14, 8.5, Math.PI, 0); ctx.fill();
      ctx.fillStyle = team.trim; ctx.fillRect(-2, -26, 4, 8);
      ctx.restore();
      // lance
      ctx.strokeStyle = '#a8845a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(8, -6); ctx.lineTo(34, -16); ctx.stroke();
      ctx.fillStyle = steel;
      ctx.beginPath(); ctx.moveTo(34, -16); ctx.lineTo(42, -19); ctx.lineTo(35, -12); ctx.closePath(); ctx.fill();
      break;
    }
    case 'wolf': {
      ctx.fillStyle = '#5a4a42';
      ctx.beginPath(); ctx.ellipse(0, 8, 20, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(14, 2); ctx.lineTo(30, 6); ctx.lineTo(30, 12); ctx.lineTo(16, 14);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#463830';
      ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(19, -9); ctx.lineTo(23, 0); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-18, 4); ctx.quadraticCurveTo(-30, -4, -26, 8);
      ctx.quadraticCurveTo(-22, 12, -16, 10); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#4c3e36'; ctx.lineWidth = 4;
      for (const lx of [-14, -6, 8, 15]) {
        ctx.beginPath(); ctx.moveTo(lx, 14); ctx.lineTo(lx, 26); ctx.stroke();
      }
      ctx.fillStyle = '#ffb03a';
      ctx.beginPath(); ctx.arc(24, 6, 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.moveTo(27, 11); ctx.lineTo(29, 11); ctx.lineTo(28, 15); ctx.closePath(); ctx.fill();
      // ember cracks
      ctx.strokeStyle = 'rgba(255,120,40,0.8)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-10, 4); ctx.lineTo(-2, 9); ctx.lineTo(4, 5); ctx.stroke();
      break;
    }
    case 'brute': {
      body(30, 34, '#6e3b2e');
      ctx.fillStyle = darkSteel; ctx.fillRect(-15, -2, 30, 8);
      head(9.5, -20);
      ctx.fillStyle = '#e8ddc8';
      ctx.beginPath(); ctx.moveTo(-9, -26); ctx.quadraticCurveTo(-18, -30, -17, -20);
      ctx.quadraticCurveTo(-12, -22, -8, -20); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(9, -26); ctx.quadraticCurveTo(18, -30, 17, -20);
      ctx.quadraticCurveTo(12, -22, 8, -20); ctx.closePath(); ctx.fill();
      // axe
      ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(17, 12); ctx.lineTo(24, -16); ctx.stroke();
      ctx.fillStyle = steel;
      ctx.beginPath();
      ctx.moveTo(24, -20); ctx.quadraticCurveTo(38, -14, 34, 0);
      ctx.quadraticCurveTo(28, -6, 23, -6); ctx.closePath(); ctx.fill();
      break;
    }
    case 'cultist': {
      ctx.fillStyle = '#3c2a4a';
      ctx.beginPath();
      ctx.moveTo(-13, 20); ctx.lineTo(-8, -12); ctx.lineTo(8, -12); ctx.lineTo(13, 20);
      ctx.closePath(); ctx.fill();
      head(7.5, -16);
      ctx.fillStyle = '#2c1e38';
      ctx.beginPath(); ctx.moveTo(-10, -14); ctx.lineTo(0, -30); ctx.lineTo(10, -14);
      ctx.quadraticCurveTo(0, -20, -10, -14); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff5a4a';
      ctx.beginPath(); ctx.arc(-3, -16, 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(3, -16, 1.6, 0, Math.PI * 2); ctx.fill();
      blade(14, 4, 0.9, 18, '#d8c8ff');
      break;
    }
    case 'shaman': {
      body(22, 32, '#5a4632');
      ctx.fillStyle = '#8c2f39'; ctx.fillRect(-11, 0, 22, 6);
      head(8.5);
      // mask
      ctx.fillStyle = '#e8ddc8';
      ctx.beginPath(); ctx.ellipse(0, -17, 7.5, 9.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8c2f39';
      ctx.beginPath(); ctx.arc(-3, -19, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(3, -19, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(-1, -14, 2, 6);
      ctx.fillStyle = GOLD;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 5 - 2, -26); ctx.lineTo(i * 5, -34 - (2 - Math.abs(i)) * 2); ctx.lineTo(i * 5 + 2, -26);
        ctx.closePath(); ctx.fill();
      }
      // totem staff
      ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(16, 18); ctx.lineTo(16, -18); ctx.stroke();
      ctx.fillStyle = '#e8ddc8'; ctx.fillRect(11, -28, 10, 12);
      ctx.fillStyle = '#8c2f39';
      ctx.beginPath(); ctx.arc(13.5, -23, 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(18.5, -23, 1.6, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'warlord': {
      // cape
      ctx.fillStyle = '#5e1f28';
      ctx.beginPath();
      ctx.moveTo(-12, -14); ctx.lineTo(-20, 22); ctx.lineTo(20, 22); ctx.lineTo(12, -14);
      ctx.closePath(); ctx.fill();
      body(28, 34, '#3a3a44');
      ctx.fillStyle = GOLD; ctx.fillRect(-14, -4, 28, 6);
      head(9, -20);
      ctx.fillStyle = GOLD;
      ctx.fillRect(-9, -32, 18, 6);
      for (let i = 0; i < 4; i++) ctx.fillRect(-9 + i * 5, -38, 3.4, 7);
      blade(18, 4, 0.45, 34);
      break;
    }
    default:
      body(22, 30, team.cloth); head();
  }
  ctx.restore();
}

function drawHpBar(ctx, unit, cx, cy) {
  const w = 46, frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = 'rgba(10,12,18,0.78)';
  rr(ctx, cx - w / 2, cy, w, 9, 4); ctx.fill();
  ctx.fillStyle = frac > 0.5 ? '#6fce62' : frac > 0.25 ? '#e8c33d' : '#e85a3d';
  if (frac > 0) { rr(ctx, cx - w / 2 + 1, cy + 1, (w - 2) * frac, 7, 3); ctx.fill(); }
  text(ctx, `${unit.hp}`, cx, cy + 4.5, 9, '#fff', 'center', 'bold');
}

export function drawBoard(ctx, state, ui, time) {
  const { battle, units } = state;
  // board frame
  rr(ctx, BOARD_X - 8, BOARD_Y - 8, COLS * TILE + 16, ROWS * TILE + 16, 12);
  ctx.fillStyle = '#141a28'; ctx.fill();
  ctx.strokeStyle = PANEL_EDGE; ctx.lineWidth = 2; ctx.stroke();

  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    drawTerrainTile(ctx, battle, x, y, time);
  }

  // movement overlay: soft blue wash + cost pips, grid stays readable
  if (ui.reach) {
    for (const node of ui.reach.values()) {
      if (node.cost === 0) continue;
      const px = BOARD_X + node.x * TILE, py = BOARD_Y + node.y * TILE;
      ctx.fillStyle = 'rgba(90,160,255,0.30)';
      ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = 'rgba(160,205,255,0.75)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px + 2.5, py + 2.5, TILE - 5, TILE - 5);
    }
  }
  // attack-range overlay
  if (ui.rangeTiles) {
    for (const t of ui.rangeTiles) {
      const px = BOARD_X + t.x * TILE, py = BOARD_Y + t.y * TILE;
      ctx.fillStyle = ui.rangeKind === 'heal' ? 'rgba(110,230,140,0.26)' : 'rgba(255,90,70,0.24)';
      ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = ui.rangeKind === 'heal' ? 'rgba(150,255,180,0.8)' : 'rgba(255,140,120,0.8)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px + 2.5, py + 2.5, TILE - 5, TILE - 5);
    }
  }
  // AoE footprint
  if (ui.aoe) {
    for (const t of ui.aoe) {
      const px = BOARD_X + t.x * TILE, py = BOARD_Y + t.y * TILE;
      ctx.fillStyle = 'rgba(255,150,40,0.42)';
      ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = '#ffb03a'; ctx.lineWidth = 2.5;
      ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
    }
  }
  // path preview dots
  if (ui.path && ui.path.length) {
    ctx.fillStyle = '#ffe9b0';
    for (const step of ui.path) {
      const c = tileCenter(step.x, step.y);
      ctx.beginPath(); ctx.arc(c.x, c.y, 5, 0, Math.PI * 2); ctx.fill();
    }
  }
  // hover / keyboard cursor
  if (ui.cursor) {
    const px = BOARD_X + ui.cursor.x * TILE, py = BOARD_Y + ui.cursor.y * TILE;
    ctx.strokeStyle = '#fff3cf'; ctx.lineWidth = 3;
    const L = 14;
    for (const [cx, cy, sx, sy] of [[px, py, 1, 1], [px + TILE, py, -1, 1], [px, py + TILE, 1, -1], [px + TILE, py + TILE, -1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(cx + sx * L, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + sy * L);
      ctx.stroke();
    }
  }

  // units, back row first so fronts overlap naturally
  const sorted = [...units].filter(u => u.hp > 0).sort((a, b) => a.y - b.y);
  for (const unit of sorted) {
    const c = tileCenter(unit.x, unit.y);
    const dx = unit.animX != null ? unit.animX : c.x;
    const dy = unit.animY != null ? unit.animY : c.y;
    // team ring
    ctx.strokeStyle = TEAM[unit.side].ring;
    ctx.lineWidth = unit === state.active ? 3.5 : 2;
    ctx.beginPath(); ctx.ellipse(dx, dy + 23, 21, 8, 0, 0, Math.PI * 2); ctx.stroke();
    if (unit === state.active) {
      const pulse = 1 + Math.sin(time / 260) * 0.08;
      ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(dx, dy + 23, 26 * pulse, 10 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
      text(ctx, '▼', dx, dy - 52 + Math.sin(time / 300) * 3, 16, GOLD, 'center', 'bold');
    }
    if (ui.target === unit) {
      ctx.strokeStyle = '#ff5a4a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(dx, dy - 4, 30, 0, Math.PI * 2); ctx.stroke();
    }
    const flash = unit.flashUntil && time < unit.flashUntil;
    ctx.save();
    if (flash) ctx.globalAlpha = 0.55;
    drawUnitFigure(ctx, unit, dx, dy - 2, unit.cls === 'warlord' || unit.cls === 'brute' ? 1.08 : 1, time);
    ctx.restore();
    if (unit.stunned) text(ctx, '✦ STUN', dx, dy - 44, 11, '#ffe27d', 'center', 'bold');
    if (unit.burn > 0) text(ctx, '🔥', dx + 20, dy - 30, 13, '#ffb03a', 'center');
    drawHpBar(ctx, unit, dx, dy + 27);
  }

  // projectiles and particles
  for (const p of state.projectiles) {
    ctx.strokeStyle = p.color; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03); ctx.lineTo(p.x, p.y); ctx.stroke();
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
  }
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // floating combat text
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life / 500));
    text(ctx, f.str, f.x, f.y, f.size, f.color, 'center', 'bold');
  }
  ctx.globalAlpha = 1;
}

export function drawTopBar(ctx, state) {
  panel(ctx, 16, 12, W - 32, 64);
  text(ctx, '⚔  EMBERFALL TACTICS', 36, 36, 26, GOLD, 'left', 'bold');
  text(ctx, state.battle.name, 36, 62, 14, DIM);
  const heroes = state.units.filter(u => u.side === 'hero' && u.hp > 0).length;
  const foes = state.units.filter(u => u.side === 'foe' && u.hp > 0).length;
  text(ctx, `Round ${state.round}`, 700, 32, 20, INK, 'center', 'bold');
  text(ctx, state.battle.objective, 700, 58, 13.5, DIM, 'center');
  text(ctx, `Heroes ${heroes}  ·  Foes ${foes}`, 1150, 32, 19, INK, 'center', 'bold');
  text(ctx, state.phaseLabel, W - 36, 58, 12.5, GOLD, 'right');
}

export function drawInitiative(ctx, state, time) {
  const x = PANEL_X, y = BOARD_Y;
  panel(ctx, x, y, W - x - 16, 74);
  text(ctx, 'TURN ORDER', x + 16, y + 18, 13, GOLD, 'left', 'bold');
  const order = state.order;
  const step = Math.min(44, (W - x - 16 - 56) / Math.max(1, order.length - 1));
  const radius = Math.min(17, step / 2 - 2);
  order.forEach((unit, i) => {
    const cx = x + 34 + i * step, cy = y + 48;
    const dead = unit.hp <= 0;
    ctx.globalAlpha = dead ? 0.3 : 1;
    ctx.fillStyle = unit.side === 'hero' ? '#2e5fa3' : '#8c2f39';
    ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.fill();
    if (unit === state.active) {
      ctx.strokeStyle = GOLD; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cy, radius + 3 + Math.sin(time / 260) * 1.5, 0, Math.PI * 2); ctx.stroke();
    } else if (i < state.orderIndex) {
      ctx.strokeStyle = 'rgba(240,228,195,0.35)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.stroke();
    }
    text(ctx, unit.name[0], cx, cy + 1, Math.min(16, radius), '#fff', 'center', 'bold');
    ctx.globalAlpha = 1;
  });
}

function statLine(ctx, label, value, x, y) {
  text(ctx, label, x, y, 13.5, DIM);
  text(ctx, String(value), x + 108, y, 14.5, INK, 'right', 'bold');
}

export function drawUnitCard(ctx, state, unit, title) {
  const x = PANEL_X, y = 178, w = W - x - 16;
  panel(ctx, x, y, w, 196);
  if (!unit) {
    text(ctx, 'Select a unit', x + 18, y + 34, 18, INK, 'left', 'bold');
    text(ctx, 'Blue tiles are where the active hero can move.', x + 18, y + 66, 14, DIM);
    text(ctx, 'Red tiles are weapon range. Click a foe to preview.', x + 18, y + 90, 14, DIM);
    return;
  }
  const cls = CLASSES[unit.cls];
  drawUnitFigure(ctx, unit, x + 52, y + 62, 1.15, performance.now());
  text(ctx, title || (unit.side === 'hero' ? 'ACTIVE HERO' : 'ENEMY'), x + 104, y + 24, 12, GOLD, 'left', 'bold');
  text(ctx, unit.name, x + 104, y + 48, 22, INK, 'left', 'bold');
  text(ctx, cls.title, x + 104, y + 72, 14.5, DIM);
  // hp bar wide
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  rr(ctx, x + 104, y + 84, w - 126, 13, 6); ctx.fill();
  ctx.fillStyle = frac > 0.5 ? '#6fce62' : frac > 0.25 ? '#e8c33d' : '#e85a3d';
  if (frac > 0) { rr(ctx, x + 105, y + 85, (w - 128) * frac, 11, 5); ctx.fill(); }
  text(ctx, `HP ${unit.hp} / ${unit.maxHp}`, x + 104 + (w - 126) / 2, y + 90.5, 12, '#10141f', 'center', 'bold');
  const sx = x + 22, sy = y + 122;
  statLine(ctx, 'Attack', unit.atk, sx, sy);
  statLine(ctx, 'Defence', unit.def, sx, sy + 24);
  statLine(ctx, 'Move', unit.move, sx + 140, sy);
  statLine(ctx, 'Range', `${cls.range[0]}–${cls.range[1]}`, sx + 140, sy + 24);
  statLine(ctx, 'Accuracy', `${cls.hit}%`, sx + 270, sy);
  const terr = terrainAt(state.battle, unit.x, unit.y);
  statLine(ctx, 'Terrain', terr.name.split(' ')[1] || terr.name, sx + 270, sy + 24);
  const ability = cls.ability;
  text(ctx, `✦ ${ability.name}${unit.cd > 0 ? `  (ready in ${unit.cd})` : '  (READY)'}`,
    x + 22, y + 178, 14.5, unit.cd > 0 ? DIM : GOLD, 'left', 'bold');
}

export function drawPreview(ctx, preview) {
  const x = PANEL_X, y = 386, w = W - x - 16;
  panel(ctx, x, y, w, 128);
  if (!preview) {
    text(ctx, 'COMBAT PREVIEW', x + 18, y + 24, 13, GOLD, 'left', 'bold');
    text(ctx, 'Hover or click a foe in range to see exact damage,', x + 18, y + 54, 14, DIM);
    text(ctx, 'hit chance, flanking and the counter-attack —', x + 18, y + 76, 14, DIM);
    text(ctx, 'before you commit. Click again to strike.', x + 18, y + 98, 14, DIM);
    return;
  }
  const { attacker, defender, prev, counter, label } = preview;
  text(ctx, `⚔ ${label || 'ATTACK'} — ${attacker.name} → ${defender.name}`, x + 18, y + 24, 15.5, GOLD, 'left', 'bold');
  text(ctx, `${prev.dmg}`, x + 52, y + 66, 40, '#fff', 'center', 'bold');
  text(ctx, 'damage', x + 52, y + 96, 12.5, DIM, 'center');
  const notes = [];
  if (prev.flank) notes.push(`flank +${prev.flank}`);
  if (prev.heightEdge) notes.push('high ground +1');
  if (prev.charge) notes.push('charge +4');
  text(ctx, `Hit ${prev.hit}%   ·   Crit ${prev.crit}% for ${prev.critDmg}`, x + 104, y + 52, 16, INK, 'left', 'bold');
  text(ctx, notes.length ? notes.join('  ·  ') : 'no positional bonus', x + 104, y + 76, 13.5, DIM);
  if (prev.kills) text(ctx, '☠ This blow kills.', x + 104, y + 100, 15, '#ff8a7d', 'left', 'bold');
  else if (counter) {
    text(ctx, `Counter: ${counter.dmg} dmg at ${counter.hit}% hit`, x + 104, y + 100, 14.5, '#ffb03a');
  } else {
    text(ctx, 'No counter-attack possible.', x + 104, y + 100, 14.5, '#8fe388');
  }
}

export function drawButtons(ctx, buttons) {
  for (const b of buttons) {
    rr(ctx, b.x, b.y, b.w, b.h, 9);
    ctx.fillStyle = b.disabled ? 'rgba(70,76,92,0.55)'
      : b.primary ? '#b97a24' : 'rgba(46,63,99,0.95)';
    ctx.fill();
    ctx.strokeStyle = b.disabled ? 'rgba(255,255,255,0.15)' : PANEL_EDGE;
    ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 15.5,
      b.disabled ? '#8b90a0' : '#fff6e0', 'center', 'bold');
    if (b.hint) text(ctx, b.hint, b.x + b.w / 2, b.y + b.h + 13, 11.5, DIM, 'center');
  }
}

export function drawLog(ctx, state) {
  const x = 24, y = 628, w = COLS * TILE;
  panel(ctx, x, y, w, 156);
  text(ctx, 'BATTLE LOG', x + 16, y + 20, 12.5, GOLD, 'left', 'bold');
  const lines = state.log.slice(-5);
  lines.forEach((line, i) => {
    text(ctx, line, x + 16, y + 48 + i * 22, 14.5, i === lines.length - 1 ? INK : DIM);
  });
}

export function drawTerrainCard(ctx, state, tile) {
  const x = PANEL_X, y = 526, w = W - x - 16;
  panel(ctx, x, y, w, 96);
  if (!tile) {
    text(ctx, 'Terrain matters: forest and forts soak damage,', x + 18, y + 30, 14, DIM);
    text(ctx, 'hills extend ranged weapons, rivers block the way.', x + 18, y + 54, 14, DIM);
    return;
  }
  const terr = terrainAt(state.battle, tile.x, tile.y);
  text(ctx, terr.name, x + 18, y + 26, 17, INK, 'left', 'bold');
  const bits = [];
  bits.push(terr.move >= 99 ? 'impassable' : `move cost ${terr.move}`);
  if (terr.def) bits.push(`+${terr.def} defence`);
  if (terr.avoid) bits.push(`+${terr.avoid}% avoid`);
  if (terr.heal) bits.push(`heals ${terr.heal}/turn`);
  if (terr.height) bits.push('high ground: +1 range');
  text(ctx, bits.join('  ·  '), x + 18, y + 56, 14.5, DIM);
  text(ctx, 'Flanking: each ally beside your target adds +1 damage, +5% hit.',
    x + 18, y + 80, 13.5, DIM);
}

export function drawOverlay(ctx, title, lines, accent = GOLD) {
  ctx.fillStyle = 'rgba(8,11,18,0.72)';
  ctx.fillRect(0, 0, W, H);
  const w = 640, h = 92 + lines.length * 30;
  const x = (W - w) / 2, y = (H - h) / 2 - 30;
  panel(ctx, x, y, w, h);
  text(ctx, title, W / 2, y + 48, 34, accent, 'center', 'bold');
  lines.forEach((line, i) => {
    text(ctx, line, W / 2, y + 92 + i * 30, 16.5, INK, 'center');
  });
  return { x, y, w, h };
}

export { text, panel, rr, INK, DIM, GOLD };
