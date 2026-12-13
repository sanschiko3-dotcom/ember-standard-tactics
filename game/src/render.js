// render.js — one job: draw the battlefield. Terrain, range overlays and unit silhouettes.
// Everything is code-drawn shapes; each class reads by silhouette alone at small size.
import { BOARD_X, BOARD_Y, TILE, COLS, ROWS, PALETTE, TERRAIN } from './config.js';
import { key } from './engine.js';

export const tileCenter = (x, y) => [BOARD_X + x * TILE + TILE / 2, BOARD_Y + y * TILE + TILE / 2];

function seeded(n) { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }

function drawTerrainTile(ctx, ch, x, y, t) {
  const px = BOARD_X + x * TILE, py = BOARD_Y + y * TILE;
  const terr = TERRAIN[ch];
  ctx.fillStyle = (x + y) % 2 ? terr.color : terr.color2;
  ctx.fillRect(px, py, TILE, TILE);
  const r1 = seeded(x * 31 + y * 57), r2 = seeded(x * 17 + y * 91);
  if (ch === '.' || ch === 'R') {
    ctx.strokeStyle = 'rgba(60,80,30,0.35)'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) {
      const gx = px + 8 + seeded(x * 7 + y * 13 + i) * 44, gy = py + 34 + seeded(x * 3 + y * 29 + i) * 18;
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx - 3, gy - 8); ctx.moveTo(gx + 4, gy); ctx.lineTo(gx + 6, gy - 9); ctx.stroke();
    }
    if (ch === 'R') {
      ctx.fillStyle = 'rgba(120,90,50,0.5)';
      ctx.beginPath(); ctx.ellipse(px + 16 + r1 * 28, py + 14 + r2 * 32, 7, 3.5, 0, 0, 7); ctx.fill();
    }
  } else if (ch === 'F') {
    for (const [ox, oy, s] of [[16, 38, 1], [38, 30, 1.25], [27, 46, 0.85]]) {
      ctx.fillStyle = '#5a4028'; ctx.fillRect(px + ox - 2, py + oy, 4, 9);
      ctx.fillStyle = '#2e5426';
      ctx.beginPath();
      ctx.moveTo(px + ox, py + oy - 26 * s); ctx.lineTo(px + ox - 13 * s, py + oy + 2); ctx.lineTo(px + ox + 13 * s, py + oy + 2);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#3c6b32';
      ctx.beginPath();
      ctx.moveTo(px + ox, py + oy - 26 * s); ctx.lineTo(px + ox - 8 * s, py + oy - 6 * s); ctx.lineTo(px + ox + 8 * s, py + oy - 6 * s);
      ctx.closePath(); ctx.fill();
    }
  } else if (ch === 'H') {
    ctx.fillStyle = '#8a6f47';
    ctx.beginPath(); ctx.moveTo(px + 4, py + 50); ctx.lineTo(px + 30, py + 14); ctx.lineTo(px + 56, py + 50); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c9b183';
    ctx.beginPath(); ctx.moveTo(px + 30, py + 14); ctx.lineTo(px + 40, py + 28); ctx.lineTo(px + 30, py + 34); ctx.lineTo(px + 21, py + 27); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(90,66,36,0.6)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px + 12, py + 52); ctx.quadraticCurveTo(px + 30, py + 42, px + 48, py + 52); ctx.stroke();
  } else if (ch === 'W') {
    ctx.strokeStyle = 'rgba(220,240,255,0.55)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const wy = py + 14 + i * 16 + Math.sin(t * 1.6 + x + i) * 2;
      ctx.beginPath();
      ctx.moveTo(px + 6, wy); ctx.quadraticCurveTo(px + 18, wy - 5, px + 30, wy);
      ctx.quadraticCurveTo(px + 42, wy + 5, px + 54, wy); ctx.stroke();
    }
  } else if (ch === 'B') {
    ctx.fillStyle = '#3d6f96'; ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = '#a97c50'; ctx.fillRect(px, py + 8, TILE, TILE - 16);
    ctx.strokeStyle = '#7d5836'; ctx.lineWidth = 2;
    for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(px + i * 12, py + 8); ctx.lineTo(px + i * 12, py + TILE - 8); ctx.stroke(); }
    ctx.fillStyle = '#6e4c2c'; ctx.fillRect(px, py + 4, TILE, 5); ctx.fillRect(px, py + TILE - 9, TILE, 5);
  } else if (ch === 'M') {
    ctx.fillStyle = '#554a40';
    ctx.beginPath(); ctx.moveTo(px + 2, py + 54); ctx.lineTo(px + 22, py + 12); ctx.lineTo(px + 38, py + 34); ctx.lineTo(px + 47, py + 20); ctx.lineTo(px + 58, py + 54); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8e2d4';
    ctx.beginPath(); ctx.moveTo(px + 22, py + 12); ctx.lineTo(px + 28, py + 22); ctx.lineTo(px + 22, py + 27); ctx.lineTo(px + 16, py + 21); ctx.closePath(); ctx.fill();
  } else if (ch === 'T') {
    ctx.fillStyle = '#8f887d'; ctx.fillRect(px + 6, py + 16, 48, 38);
    ctx.fillStyle = '#6e6860';
    for (let i = 0; i < 4; i++) ctx.fillRect(px + 6 + i * 13, py + 8, 8, 10);
    ctx.fillStyle = '#3a332a'; ctx.fillRect(px + 24, py + 34, 12, 20);
    ctx.fillStyle = '#e2603a';
    ctx.beginPath(); ctx.moveTo(px + 30, py + 8); ctx.lineTo(px + 44, py + 12); ctx.lineTo(px + 30, py + 17); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#4a4238'; ctx.lineWidth = 2; ctx.strokeRect(px + 6, py + 16, 48, 38);
  } else if (ch === 'V') {
    ctx.fillStyle = '#e8dcc0'; ctx.fillRect(px + 12, py + 28, 36, 24);
    ctx.fillStyle = '#a34a32';
    ctx.beginPath(); ctx.moveTo(px + 8, py + 30); ctx.lineTo(px + 30, py + 12); ctx.lineTo(px + 52, py + 30); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5a4028'; ctx.fillRect(px + 25, py + 38, 10, 14);
    ctx.fillStyle = '#ffd76a'; ctx.fillRect(px + 15, py + 34, 7, 7); ctx.fillRect(px + 39, py + 34, 7, 7);
  }
  ctx.strokeStyle = 'rgba(28,23,18,0.28)'; ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
}

// Distinct silhouette per class; side colour + a bright standard pip for players.
export function drawUnitFigure(ctx, unit, cx, cy, scale = 1, t = 0) {
  const player = unit.side === 'player';
  const main = unit.side === 'caravan' ? '#a97c50' : player ? PALETTE.player : PALETTE.enemy;
  const dark = unit.side === 'caravan' ? '#7d5836' : player ? PALETTE.playerDark : PALETTE.enemyDark;
  const bob = Math.sin(t * 2.4 + unit.id * 1.7) * 1.2 * scale;
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.scale(scale, scale);
  // ground shadow + side ring
  ctx.fillStyle = 'rgba(20,14,8,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 22, 17, 5.5, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = player ? '#bfe0ff' : unit.side === 'caravan' ? '#ffd76a' : '#ffb3a0';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(0, 22, 17, 5.5, 0, 0, 7); ctx.stroke();

  if (unit.kind === 'wagon') {
    ctx.fillStyle = '#8a6238'; ctx.fillRect(-19, -4, 38, 16);
    ctx.fillStyle = '#e8dcc0';
    ctx.beginPath(); ctx.moveTo(-19, -4); ctx.quadraticCurveTo(0, -24, 19, -4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#b8a888'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-12, -13); ctx.lineTo(-12, -4); ctx.moveTo(0, -17); ctx.lineTo(0, -4); ctx.moveTo(12, -13); ctx.lineTo(12, -4); ctx.stroke();
    ctx.fillStyle = '#4a3320';
    for (const wx of [-12, 12]) { ctx.beginPath(); ctx.arc(wx, 15, 7, 0, 7); ctx.fill(); ctx.fillStyle = '#c9a86a'; ctx.beginPath(); ctx.arc(wx, 15, 2.5, 0, 7); ctx.fill(); ctx.fillStyle = '#4a3320'; }
    ctx.restore(); return;
  }

  const skin = '#e8c39a';
  const body = (w, h, y) => { ctx.fillStyle = main; ctx.beginPath(); ctx.moveTo(-w, y + h); ctx.lineTo(-w * 0.7, y); ctx.lineTo(w * 0.7, y); ctx.lineTo(w, y + h); ctx.closePath(); ctx.fill(); };
  const head = (y, r = 7) => { ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(0, y, r, 0, 7); ctx.fill(); };

  if (unit.cls === 'knight') {
    body(11, 26, -6); head(-13);
    ctx.fillStyle = '#cfd6dd'; ctx.beginPath(); ctx.arc(0, -15, 8, Math.PI, 0); ctx.fill(); ctx.fillRect(-8, -15, 16, 3);
    ctx.fillStyle = player ? '#ffd76a' : '#3a332a'; ctx.fillRect(-2, -27, 4, 7); // plume
    // shield
    ctx.fillStyle = dark; ctx.beginPath();
    ctx.moveTo(-17, -8); ctx.lineTo(-5, -8); ctx.lineTo(-5, 8); ctx.quadraticCurveTo(-11, 16, -17, 8); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffd76a'; ctx.fillRect(-12.5, -5, 3, 12); ctx.fillRect(-15, -1, 8, 3);
    // sword raised
    ctx.strokeStyle = '#e8edf2'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(10, -2); ctx.lineTo(20, -20); ctx.stroke();
    ctx.strokeStyle = '#8a6b3d'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(7, 1); ctx.lineTo(12, -5); ctx.stroke();
  } else if (unit.cls === 'archer') {
    body(9, 26, -6); head(-13);
    ctx.fillStyle = dark; ctx.beginPath(); ctx.moveTo(-8, -16); ctx.quadraticCurveTo(0, -26, 9, -16); ctx.lineTo(11, -13); ctx.lineTo(-10, -13); ctx.closePath(); ctx.fill();
    // bow
    ctx.strokeStyle = '#7d5836'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(13, -4, 17, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = '#f0dfba'; ctx.lineWidth = 1.5;
    const bx = 13 + Math.cos(1.25) * 17, by = Math.sin(1.25) * 17;
    ctx.beginPath(); ctx.moveTo(bx, -4 - by); ctx.lineTo(6, -4); ctx.lineTo(bx, -4 + by); ctx.stroke();
    ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(2, -4); ctx.lineTo(24, -4); ctx.stroke();
    ctx.fillStyle = '#e2603a'; ctx.beginPath(); ctx.moveTo(24, -4); ctx.lineTo(18, -7); ctx.lineTo(18, -1); ctx.closePath(); ctx.fill();
    // quiver
    ctx.fillStyle = '#5a4028'; ctx.save(); ctx.rotate(0.5); ctx.fillRect(-14, -14, 6, 18); ctx.restore();
  } else if (unit.cls === 'mage') {
    // robe flare + pointed hat + staff orb
    ctx.fillStyle = main; ctx.beginPath();
    ctx.moveTo(-13, 21); ctx.lineTo(-6, -8); ctx.lineTo(6, -8); ctx.lineTo(13, 21); ctx.closePath(); ctx.fill();
    ctx.fillStyle = dark; ctx.fillRect(-9, 12, 18, 3);
    head(-13, 6.5);
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.moveTo(-11, -16); ctx.lineTo(2, -34); ctx.lineTo(9, -16); ctx.closePath(); ctx.fill();
    ctx.fillRect(-13, -18, 24, 3.5);
    ctx.strokeStyle = '#7d5836'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(13, 18); ctx.lineTo(16, -18); ctx.stroke();
    const glow = 0.75 + Math.sin(t * 4 + unit.id) * 0.25;
    ctx.fillStyle = `rgba(255,150,60,${glow})`;
    ctx.beginPath(); ctx.arc(16.5, -22, 6, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffe6b0'; ctx.beginPath(); ctx.arc(16.5, -22, 2.8, 0, 7); ctx.fill();
  } else if (unit.cls === 'cleric') {
    body(10, 27, -6); head(-13);
    ctx.fillStyle = '#f0dfba'; ctx.beginPath(); ctx.arc(0, -15, 8.5, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#ffd76a'; ctx.fillRect(-1.5, -24, 3, 8);
    // dawn mace with sun head
    ctx.strokeStyle = '#8a6b3d'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(11, 12); ctx.lineTo(15, -10); ctx.stroke();
    ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.arc(15.5, -15, 6, 0, 7); ctx.fill();
    ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 2.5;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + t * 0.6;
      ctx.beginPath(); ctx.moveTo(15.5 + Math.cos(a) * 7, -15 + Math.sin(a) * 7);
      ctx.lineTo(15.5 + Math.cos(a) * 10.5, -15 + Math.sin(a) * 10.5); ctx.stroke();
    }
    ctx.fillStyle = '#f0dfba'; ctx.fillRect(-8, -2, 5, 13); ctx.fillRect(-11.5, 1.5, 12, 4.5);
  } else if (unit.cls === 'cavalier') {
    // horse
    ctx.fillStyle = player ? '#7a5a3d' : '#4a3a30';
    ctx.beginPath(); ctx.ellipse(-1, 8, 19, 9, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(12, 4); ctx.lineTo(22, -10); ctx.lineTo(27, -7); ctx.lineTo(19, 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2e2118';
    ctx.beginPath(); ctx.moveTo(13, 2); ctx.lineTo(21, -13); ctx.lineTo(24, -11); ctx.lineTo(18, 4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = player ? '#7a5a3d' : '#4a3a30'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
    for (const [lx, bend] of [[-14, -3], [-8, 3], [9, 4], [15, -2]]) {
      ctx.beginPath(); ctx.moveTo(lx, 14); ctx.lineTo(lx + bend, 23); ctx.stroke();
    }
    ctx.strokeStyle = '#2e2118'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-19, 4); ctx.quadraticCurveTo(-26, 12, -23, 20); ctx.stroke();
    // rider + lance + pennant
    ctx.fillStyle = main; ctx.beginPath();
    ctx.moveTo(-7, 4); ctx.lineTo(-4, -12); ctx.lineTo(5, -12); ctx.lineTo(7, 4); ctx.closePath(); ctx.fill();
    head(-18, 6.5);
    ctx.fillStyle = '#cfd6dd'; ctx.beginPath(); ctx.arc(0, -20, 7.5, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(4, -6); ctx.lineTo(30, -16); ctx.stroke();
    ctx.fillStyle = '#e8edf2'; ctx.beginPath(); ctx.moveTo(30, -16); ctx.lineTo(23, -18); ctx.lineTo(24, -13); ctx.closePath(); ctx.fill();
    ctx.fillStyle = player ? '#e2603a' : '#3a332a';
    ctx.beginPath(); ctx.moveTo(24, -15); ctx.lineTo(14, -11 + Math.sin(t * 5) * 1.5); ctx.lineTo(23, -9); ctx.closePath(); ctx.fill();
  } else if (unit.cls === 'rogue') {
    ctx.fillStyle = dark; ctx.beginPath();
    ctx.moveTo(-11, 21); ctx.quadraticCurveTo(-12, -8, 0, -12); ctx.quadraticCurveTo(12, -8, 11, 21); ctx.closePath(); ctx.fill();
    ctx.fillStyle = main; ctx.beginPath();
    ctx.moveTo(-8, 21); ctx.lineTo(-4, -6); ctx.lineTo(5, -6); ctx.lineTo(8, 21); ctx.closePath(); ctx.fill();
    // hood + shadowed face, eyes only
    ctx.fillStyle = dark; ctx.beginPath();
    ctx.moveTo(-9, -8); ctx.quadraticCurveTo(-8, -24, 1, -25); ctx.quadraticCurveTo(11, -23, 9, -8); ctx.quadraticCurveTo(0, -13, -9, -8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#241a12'; ctx.beginPath(); ctx.ellipse(0, -14, 6, 6.5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.fillRect(-4.5, -15.5, 3, 1.8); ctx.fillRect(1.8, -15.5, 3, 1.8);
    // twin daggers
    ctx.strokeStyle = '#e8edf2'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-9, 2); ctx.lineTo(-19, 12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(9, 2); ctx.lineTo(19, 12); ctx.stroke();
  }

  if (unit.boss) {
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.moveTo(-10, -30); ctx.lineTo(-10, -38); ctx.lineTo(-4, -33); ctx.lineTo(0, -40);
    ctx.lineTo(4, -33); ctx.lineTo(10, -38); ctx.lineTo(10, -30); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,120,60,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 22, 21, 7, 0, 0, 7); ctx.stroke();
  }
  if (unit.shieldWall) {
    ctx.strokeStyle = 'rgba(160,210,255,0.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -2, 24, Math.PI * 0.9, Math.PI * 2.1); ctx.stroke();
  }
  if (unit.smoked) {
    ctx.fillStyle = 'rgba(200,200,210,0.35)';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(-14 + i * 7, 8 - (i % 2) * 12, 8, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
}

export function drawBattleBoard(ctx, battle, t, ui) {
  const { map } = battle;
  // board frame
  ctx.fillStyle = '#241b12';
  ctx.fillRect(BOARD_X - 6, BOARD_Y - 6, COLS * TILE + 12, ROWS * TILE + 12);
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2;
  ctx.strokeRect(BOARD_X - 6, BOARD_Y - 6, COLS * TILE + 12, ROWS * TILE + 12);
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTerrainTile(ctx, map.rows[y][x], x, y, t);

  const shakeX = battle.shake > 0 ? Math.sin(t * 70) * battle.shake * 0.5 : 0;
  ctx.save(); ctx.translate(shakeX, 0);

  if (ui.showDanger) {
    ctx.fillStyle = PALETTE.danger;
    for (const k of battle.danger) {
      const [x, y] = k.split(',').map(Number);
      ctx.fillRect(BOARD_X + x * TILE + 2, BOARD_Y + y * TILE + 2, TILE - 4, TILE - 4);
    }
  }
  // movement overlay
  if (battle.mode === 'move' || battle.mode === 'action' || battle.mode === 'target' || battle.mode === 'abilityTarget') {
    for (const s of battle.moveTiles.values()) {
      ctx.fillStyle = PALETTE.move;
      ctx.fillRect(BOARD_X + s.x * TILE + 2, BOARD_Y + s.y * TILE + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = 'rgba(180,220,255,0.8)'; ctx.lineWidth = 1.5;
      ctx.strokeRect(BOARD_X + s.x * TILE + 3, BOARD_Y + s.y * TILE + 3, TILE - 6, TILE - 6);
    }
  }
  // ability area preview
  if (ui.abilityTiles) {
    ctx.fillStyle = 'rgba(255,170,60,0.5)';
    for (const [x, y] of ui.abilityTiles) ctx.fillRect(BOARD_X + x * TILE + 2, BOARD_Y + y * TILE + 2, TILE - 4, TILE - 4);
  }
  // attackable targets
  if (battle.mode === 'target' || battle.mode === 'abilityTarget') {
    for (const target of battle.targets) {
      const px = BOARD_X + target.x * TILE, py = BOARD_Y + target.y * TILE;
      ctx.fillStyle = 'rgba(226,60,44,0.4)'; ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = '#ff6a4d'; ctx.lineWidth = 3;
      const c = 12;
      for (const [cx, cy, dx, dy] of [[px + 3, py + 3, 1, 1], [px + TILE - 3, py + 3, -1, 1], [px + 3, py + TILE - 3, 1, -1], [px + TILE - 3, py + TILE - 3, -1, -1]]) {
        ctx.beginPath(); ctx.moveTo(cx + dx * c, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy * c); ctx.stroke();
      }
    }
  }
  // path preview to cursor tile
  if (battle.mode === 'move' && battle.moveTiles.has(key(battle.cursor.x, battle.cursor.y))) {
    const [cx, cy] = tileCenter(battle.cursor.x, battle.cursor.y);
    ctx.strokeStyle = '#ffe6b0'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]);
    ctx.strokeRect(BOARD_X + battle.cursor.x * TILE + 5, BOARD_Y + battle.cursor.y * TILE + 5, TILE - 10, TILE - 10);
    ctx.setLineDash([]);
    void cx; void cy;
  }
  // cursor
  {
    const px = BOARD_X + battle.cursor.x * TILE, py = BOARD_Y + battle.cursor.y * TILE;
    ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 3;
    const p = 3 + Math.sin(t * 5) * 1.2;
    ctx.strokeRect(px + p, py + p, TILE - p * 2, TILE - p * 2);
  }

  const sorted = [...battle.units].filter((u) => !u.fallen && u.hp > 0).sort((a, b) => a.y - b.y);
  for (const unit of sorted) {
    const [cx, cy] = tileCenter(unit.x, unit.y);
    const dim = unit.side === 'player' && unit.acted && battle.phase === 'player';
    ctx.save();
    if (dim) ctx.globalAlpha = 0.55;
    drawUnitFigure(ctx, unit, cx, cy + 4, unit.boss ? 1.18 : 1, t);
    ctx.restore();
    if (battle.selectedId === unit.id) {
      ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(cx, cy + 26, 21, 7, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = '#ffd76a';
      const ay = cy - 44 + Math.sin(t * 5) * 3;
      ctx.beginPath(); ctx.moveTo(cx - 7, ay); ctx.lineTo(cx + 7, ay); ctx.lineTo(cx, ay + 9); ctx.closePath(); ctx.fill();
    }
    // HP bar + name initial for players, boss bar wider
    const bw = unit.boss ? 52 : 42;
    const bx = cx - bw / 2, by = cy + 27;
    ctx.fillStyle = 'rgba(20,14,8,0.8)'; ctx.fillRect(bx - 1, by - 1, bw + 2, 8);
    const frac = Math.max(0, unit.hp / unit.maxHp);
    ctx.fillStyle = frac > 0.5 ? PALETTE.good : frac > 0.25 ? '#e8b13a' : PALETTE.bad;
    ctx.fillRect(bx, by, bw * frac, 6);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 10px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(String(unit.hp), cx, by + 6);
    if (unit.cd > 0 && unit.side === 'player') {
      ctx.fillStyle = 'rgba(20,14,8,0.85)';
      ctx.beginPath(); ctx.arc(cx + 20, cy - 22, 8, 0, 7); ctx.fill();
      ctx.fillStyle = '#b8a888'; ctx.font = 'bold 10px Georgia, serif';
      ctx.fillText(String(unit.cd), cx + 20, cy - 18.5);
    }
  }
  // hit flash
  if (battle.lastHit && battle.lastHit.t < 0.25) {
    const [cx, cy] = tileCenter(battle.lastHit.x, battle.lastHit.y);
    ctx.strokeStyle = `rgba(255,220,150,${1 - battle.lastHit.t * 4})`; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, cy, 10 + battle.lastHit.t * 90, 0, 7); ctx.stroke();
  }
  // floaters
  ctx.textAlign = 'center';
  for (const f of battle.floaters) {
    const [cx, cy] = tileCenter(f.x, f.y);
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.4);
    ctx.font = 'bold 21px Georgia, serif';
    ctx.strokeStyle = 'rgba(20,14,8,0.9)'; ctx.lineWidth = 4;
    const fy = cy - 34 - f.t * 34;
    ctx.strokeText(f.text, cx, fy);
    ctx.fillStyle = f.color; ctx.fillText(f.text, cx, fy);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
