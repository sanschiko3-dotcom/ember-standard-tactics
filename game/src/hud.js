// hud.js — one job: every panel and screen around the board.
// Top bar, objectives, turn order, unit card, damage forecast, menus, campaign and camp.
import { VIEW_W, VIEW_H, PANEL_X, PALETTE, CLASSES, MAPS, SHOP } from './config.js';
import { alive, goalStates, tileAt, turnOrder, unitAt } from './engine.js';
import { drawUnitFigure } from './render.js';

export const buttons = [];
function button(x, y, w, h, label, action, opts = {}) {
  buttons.push({ x, y, w, h, action, disabled: !!opts.disabled });
  return { x, y, w, h, label, ...opts };
}
export function drawButton(ctx, b, hover) {
  ctx.fillStyle = b.disabled ? '#3a3128' : hover ? '#6b4d26' : b.primary ? '#8a4a26' : '#46351f';
  ctx.strokeStyle = b.disabled ? '#57493a' : PALETTE.brass;
  ctx.lineWidth = hover && !b.disabled ? 2.5 : 1.5;
  roundRect(ctx, b.x, b.y, b.w, b.h, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = b.disabled ? '#8a7a62' : PALETTE.text;
  ctx.font = `bold ${b.font || 16}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
  ctx.textBaseline = 'alphabetic';
}
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(42,33,24,0.96)';
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 9); ctx.fill(); ctx.stroke();
  if (title) {
    ctx.fillStyle = PALETTE.brass; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'left';
    ctx.fillText(title, x + 12, y + 19);
    ctx.strokeStyle = 'rgba(217,164,65,0.4)';
    ctx.beginPath(); ctx.moveTo(x + 12, y + 25); ctx.lineTo(x + w - 12, y + 25); ctx.stroke();
  }
}
function wrap(ctx, text, x, y, maxW, lineH, font, color) {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = 'left';
  const words = text.split(' '); let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) { ctx.fillText(line, x, yy); yy += lineH; line = ''; }
    line += word + ' ';
  }
  if (line) ctx.fillText(line, x, yy);
  return yy + lineH;
}

export function drawTopBar(ctx, campaign, battle, muted) {
  ctx.fillStyle = '#1c140d'; ctx.fillRect(0, 0, VIEW_W, 52);
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 52); ctx.lineTo(VIEW_W, 52); ctx.stroke();
  // standard icon
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(26, 44); ctx.lineTo(26, 8); ctx.stroke();
  ctx.fillStyle = PALETTE.ember;
  ctx.beginPath(); ctx.moveTo(26, 9); ctx.lineTo(48, 14); ctx.lineTo(26, 21); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.text; ctx.font = 'bold 24px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('EMBER STANDARD', 58, 35);
  ctx.font = '15px Georgia, serif'; ctx.fillStyle = PALETTE.muted;
  if (battle) {
    ctx.fillText(`Battle ${battle.map.numeral} of VI — ${battle.map.name}`, 330, 35);
    ctx.fillStyle = battle.phase === 'player' ? '#9fd0ff' : '#ffb3a0';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText(battle.phase === 'player' ? `TURN ${battle.turn} · YOUR MOVE` : `TURN ${battle.turn} · ENEMY PHASE`, 700, 35);
  }
  ctx.font = 'bold 18px Georgia, serif'; ctx.fillStyle = '#ffd76a'; ctx.textAlign = 'right';
  ctx.fillText(`◆ ${campaign.gold + (battle ? battle.goldEarned : 0)} gold`, 1080, 35);
  ctx.fillStyle = PALETTE.muted; ctx.font = '15px Georgia, serif';
  ctx.fillText(`Tonics ${campaign.tonics} · Morale ${campaign.morale >= 0 ? '+' : ''}${campaign.morale}${muted ? ' · MUTED' : ''}`, 1264, 35);
}

function drawTurnOrder(ctx, battle, x, y, w, t) {
  panel(ctx, x, y, w, 74, 'TURN ORDER — FASTEST FIRST, GREY = ACTED');
  const order = turnOrder(battle).slice(0, 9);
  order.forEach((u, i) => {
    const cx = x + 34 + i * 47, cy = y + 52;
    ctx.save();
    if (u.acted) ctx.globalAlpha = 0.4;
    drawUnitFigure(ctx, u, cx, cy - 4, 0.62, t);
    ctx.restore();
    if (battle.selectedId === u.id) {
      ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(cx, cy - 6, 21, 0, 7); ctx.stroke();
    }
    ctx.fillStyle = u.side === 'player' ? '#9fd0ff' : '#ffb3a0';
    ctx.font = 'bold 10.5px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(u.name.slice(0, 7), cx, y + 70);
  });
}

function statLine(ctx, x, y, label, value, color = PALETTE.text) {
  ctx.font = '14px Georgia, serif'; ctx.fillStyle = PALETTE.muted; ctx.textAlign = 'left';
  ctx.fillText(label, x, y);
  ctx.font = 'bold 16px Georgia, serif'; ctx.fillStyle = color; ctx.textAlign = 'right';
  ctx.fillText(String(value), x + 104, y);
}

function drawUnitCard(ctx, battle, unit, x, y, w, t) {
  panel(ctx, x, y, w, 168, unit.side === 'player' ? 'YOUR UNIT' : unit.side === 'caravan' ? 'PROTECT' : 'ENEMY');
  drawUnitFigure(ctx, unit, x + 52, y + 84, 1.25, t);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.text; ctx.font = 'bold 23px Georgia, serif';
  ctx.fillText(unit.name, x + 96, y + 52);
  ctx.font = '15px Georgia, serif'; ctx.fillStyle = PALETTE.muted;
  const cls = CLASSES[unit.cls];
  ctx.fillText(`${unit.boss ? 'Warlord · BOSS' : cls ? cls.label : unit.kind} · Lv ${unit.level} · ${unit.weapon}`, x + 96, y + 74);
  // HP bar
  const bw = w - 120;
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x + 96, y + 84, bw, 15);
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = frac > 0.5 ? PALETTE.good : frac > 0.25 ? '#e8b13a' : PALETTE.bad;
  ctx.fillRect(x + 96, y + 84, bw * frac, 15);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(`HP ${unit.hp} / ${unit.maxHp}`, x + 96 + bw / 2, y + 96);
  const sx = x + 96, sy = y + 122;
  statLine(ctx, sx, sy, 'ATK', unit.atk);
  statLine(ctx, sx + 122, sy, 'DEF', unit.def + (unit.shieldWall ? 6 : 0));
  statLine(ctx, sx + 244, sy, 'SPD', unit.spd);
  statLine(ctx, sx, sy + 24, 'MOVE', unit.move);
  statLine(ctx, sx + 122, sy + 24, 'RANGE', unit.range[0] + '–' + unit.range[1]);
  const terr = tileAt(battle, unit.x, unit.y);
  statLine(ctx, sx + 244, sy + 24, 'TERRAIN', terr.name, '#ffd76a');
  if (unit.ability) {
    ctx.textAlign = 'left'; ctx.font = 'bold 14.5px Georgia, serif';
    ctx.fillStyle = unit.cd > 0 ? PALETTE.muted : '#ffb36a';
    ctx.fillText(`★ ${unit.ability.name}${unit.cd > 0 ? ` (ready in ${unit.cd})` : ' — READY'}`, x + 16, y + 160);
    ctx.font = '13.5px Georgia, serif'; ctx.fillStyle = PALETTE.muted;
    ctx.fillText(unit.ability.text, x + 190, y + 160);
  }
  if (unit.side === 'player') {
    ctx.fillStyle = PALETTE.muted; ctx.font = '12.5px Georgia, serif'; ctx.textAlign = 'right';
    ctx.fillText(`XP ${unit.xp}/100`, x + w - 14, y + 52);
  }
}

function drawForecast(ctx, battle, x, y, w) {
  const f = battle.forecast;
  if (!f) return;
  panel(ctx, x, y, w, 118, 'DAMAGE FORECAST — BEFORE YOU COMMIT');
  const { attacker, defender } = f;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9fd0ff'; ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText(attacker.name, x + 105, y + 52);
  ctx.fillStyle = '#ffb3a0';
  ctx.fillText(defender.name, x + w - 105, y + 52);
  ctx.fillStyle = PALETTE.text; ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText(`${defender.hp} HP`, x + w - 105, y + 76);
  ctx.fillText(`${attacker.hp} HP`, x + 105, y + 76);
  ctx.font = 'bold 24px Georgia, serif'; ctx.fillStyle = '#ffd76a';
  ctx.fillText(`${f.dmg}${f.doubles ? ' ×2' : ''} dmg`, x + w / 2, y + 54);
  ctx.font = 'bold 16px Georgia, serif'; ctx.fillStyle = f.hit >= 75 ? PALETTE.good : f.hit >= 50 ? '#e8b13a' : PALETTE.bad;
  ctx.fillText(`${f.hit}% hit · ${f.crit}% crit`, x + w / 2, y + 78);
  ctx.font = '14.5px Georgia, serif';
  if (f.kill) { ctx.fillStyle = '#ff8a5c'; ctx.fillText('☠ LETHAL — this kills', x + w / 2, y + 102); }
  else if (f.counter) {
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`Counter: ${f.counter.dmg} dmg at ${f.counter.hit}%`, x + w / 2, y + 102);
  } else { ctx.fillStyle = PALETTE.good; ctx.fillText('No counterattack', x + w / 2, y + 102); }
  // arrows
  ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x + 170, y + 38); ctx.lineTo(x + w - 175, y + 38); ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.moveTo(x + w - 168, y + 38); ctx.lineTo(x + w - 180, y + 32); ctx.lineTo(x + w - 180, y + 44); ctx.closePath(); ctx.fill();
}

export function drawBattleHud(ctx, campaign, battle, ui, t) {
  buttons.length = 0;
  const x = PANEL_X, w = VIEW_W - PANEL_X - 16;
  // objectives
  panel(ctx, x, 64, w, 130, `OBJECTIVE — BATTLE ${battle.map.numeral}: ${battle.map.name.toUpperCase()}`);
  let yy = wrap(ctx, battle.map.brief, x + 14, 108, w - 28, 18, '14.5px Georgia, serif', PALETTE.text);
  for (const g of goalStates(battle)) {
    ctx.font = '14.5px Georgia, serif'; ctx.textAlign = 'left';
    ctx.fillStyle = g.done ? PALETTE.good : PALETTE.muted;
    ctx.fillText((g.done ? '☑ ' : '☐ ') + g.text, x + 14, yy + 4);
    yy += 19;
  }
  drawTurnOrder(ctx, battle, x, 200, w, t);

  const selected = battle.units.find((u) => u.id === battle.selectedId);
  const hovered = unitAt(battle, battle.cursor.x, battle.cursor.y);
  const cardUnit = battle.forecast ? battle.forecast.defender : selected || hovered;
  if (cardUnit) drawUnitCard(ctx, battle, cardUnit, x, 280, w, t);
  else {
    panel(ctx, x, 280, w, 168, 'COMMAND');
    wrap(ctx, 'Click one of your six units. Blue tiles are where it can move; red tiles are who it can strike. Terrain matters: forest +20 avoid, hill +1 range for bows and tomes, fort heals 4 HP a turn.',
      x + 14, 318, w - 28, 20, '15px Georgia, serif', PALETTE.text);
    const left = alive(battle, 'player').filter((u) => !u.acted).length;
    ctx.font = 'bold 17px Georgia, serif'; ctx.fillStyle = '#9fd0ff'; ctx.textAlign = 'left';
    ctx.fillText(`${left} units still to move · ${alive(battle, 'enemy').length} enemies remain`, x + 14, 428);
  }

  let by = 454;
  if (battle.forecast) { drawForecast(ctx, battle, x, by, w); by += 126; }

  // action menu / phase buttons
  const menu = ui.menu || [];
  menu.forEach((item, i) => {
    const bw = (w - 12) / 2;
    const b = button(x + (i % 2) * (bw + 12), by + Math.floor(i / 2) * 46, bw, 40, item.label, item.action,
      { disabled: item.disabled, primary: item.primary, font: 15.5 });
    drawButton(ctx, b, ui.hoverAction === item.action);
  });
  by += Math.ceil(menu.length / 2) * 46 + 4;

  // dialog + log
  const logY = Math.max(by, 578);
  panel(ctx, x, logY, w, VIEW_H - logY - 14, 'FIELD REPORT');
  ctx.font = 'italic 13.5px Georgia, serif'; ctx.fillStyle = '#ffd9a0'; ctx.textAlign = 'left';
  const dialogText = battle.dialog.length > 64 ? battle.dialog.slice(0, 63) + '…' : battle.dialog;
  ctx.fillText(dialogText, x + 14, logY + 44);
  ctx.font = '13px Georgia, serif';
  battle.log.slice(0, 1).forEach((line) => {
    ctx.fillStyle = PALETTE.text;
    const text = line.length > 62 ? line.slice(0, 61) + '…' : line;
    ctx.fillText('· ' + text, x + 14, logY + 64);
  });

  // bottom hint strip under the board
  ctx.fillStyle = 'rgba(28,20,13,0.95)'; ctx.fillRect(10, 672, 788, 40);
  ctx.strokeStyle = PALETTE.panelEdge; ctx.strokeRect(10, 672, 788, 40);
  ctx.fillStyle = PALETTE.muted; ctx.font = '14.5px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText(ui.hint || 'Click a unit · Arrows + Enter also work · Tab next unit · D danger zone · E end turn · Esc cancel · M mute',
    22, 697);

  if (battle.banner && battle.bannerT < 1.6) {
    const a = battle.bannerT < 0.2 ? battle.bannerT / 0.2 : battle.bannerT > 1.2 ? (1.6 - battle.bannerT) / 0.4 : 1;
    ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, a));
    ctx.fillStyle = 'rgba(20,14,8,0.82)'; ctx.fillRect(0, 300, 796, 92);
    ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 300); ctx.lineTo(796, 300); ctx.moveTo(0, 392); ctx.lineTo(796, 392); ctx.stroke();
    ctx.fillStyle = battle.banner === 'VICTORY' ? '#ffd76a' : battle.banner === 'DEFEAT' ? '#ff8a5c' : PALETTE.text;
    ctx.font = 'bold 44px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(battle.banner, 398, 360);
    ctx.restore();
  }
}

function backdrop(ctx, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#2b1d12'); grad.addColorStop(0.55, '#1d150e'); grad.addColorStop(1, '#120d09');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // ember motes
  for (let i = 0; i < 46; i++) {
    const ex = (i * 173 + Math.sin(t * 0.4 + i) * 30 + VIEW_W) % VIEW_W;
    const ey = VIEW_H - ((i * 97 + t * (14 + i % 5 * 4)) % VIEW_H);
    ctx.fillStyle = `rgba(255,${140 + (i % 4) * 24},60,${0.25 + (i % 3) * 0.18})`;
    ctx.beginPath(); ctx.arc(ex, ey, 1.6 + (i % 3), 0, 7); ctx.fill();
  }
  // distant hills + standard
  ctx.fillStyle = '#241910';
  ctx.beginPath(); ctx.moveTo(0, 560);
  for (let x = 0; x <= VIEW_W; x += 80) ctx.lineTo(x, 500 + Math.sin(x * 0.008) * 46);
  ctx.lineTo(VIEW_W, VIEW_H); ctx.lineTo(0, VIEW_H); ctx.closePath(); ctx.fill();
}

export function drawTitle(ctx, campaign, ui, t) {
  buttons.length = 0;
  backdrop(ctx, t);
  ctx.textAlign = 'center';
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(640, 196); ctx.lineTo(640, 62); ctx.stroke();
  ctx.fillStyle = PALETTE.ember;
  ctx.beginPath();
  ctx.moveTo(640, 66); ctx.quadraticCurveTo(700, 76 + Math.sin(t * 3) * 4, 742, 88);
  ctx.quadraticCurveTo(700, 104, 640, 112); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('✦', 682, 97);
  ctx.fillStyle = PALETTE.text; ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText('EMBER STANDARD', 640, 282);
  ctx.font = 'italic 21px Georgia, serif'; ctx.fillStyle = '#ffd9a0';
  ctx.fillText('Six soldiers. Six battles. One flag that must not fall.', 640, 322);
  ctx.font = '16.5px Georgia, serif'; ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Turn-based tactics: grid movement, terrain, abilities with cooldowns, damage forecasts,', 640, 362);
  ctx.fillText('enemy AI that hunts your wounded, a camp economy, and choices that cost something.', 640, 386);

  // squad silhouettes
  const classes = ['knight', 'archer', 'mage', 'cleric', 'cavalier', 'rogue'];
  classes.forEach((cls, i) => {
    const cx = 340 + i * 120;
    drawUnitFigure(ctx, { side: 'player', cls, kind: cls, id: i + 1, cd: 0 }, cx, 486, 1.5, t);
    ctx.fillStyle = '#9fd0ff'; ctx.font = 'bold 14px Georgia, serif';
    ctx.fillText(CLASSES[cls].label.toUpperCase(), cx, 540);
  });

  const hasSave = campaign && campaign.mapIndex > 0;
  const items = [
    { label: hasSave ? `▶  CONTINUE — BATTLE ${MAPS[campaign.mapIndex].numeral}` : '▶  BEGIN THE CAMPAIGN', action: 'start', primary: true },
    { label: 'HOW TO PLAY', action: 'help' },
  ];
  if (hasSave) items.push({ label: 'NEW CAMPAIGN (erase progress)', action: 'newgame' });
  items.forEach((item, i) => {
    const b = button(440, 566 + i * 52, 400, 44, item.label, item.action, { primary: item.primary, font: 17 });
    drawButton(ctx, b, ui.hoverAction === item.action);
  });
}

export function drawHelp(ctx, ui, t) {
  buttons.length = 0;
  backdrop(ctx, t);
  panel(ctx, 240, 70, 800, 520, 'HOW TO PLAY — EMBER STANDARD');
  const lines = [
    ['Goal', 'Win all six battles: rout, seize, protect, survive, and finally defeat Warlord Cindervane.'],
    ['Your phase', 'Click a unit: blue tiles = movement, then Attack / Ability / Tonic / Wait. Red corners = targets.'],
    ['Forecast', 'Before any attack you see damage, hit %, crit %, counterattack and whether it kills. No blind swings.'],
    ['Terrain', 'Forest +1 DEF +20 avoid · Hill +1 range for bows/tomes · Fort +2 DEF, heals 4/turn · Village +120 gold.'],
    ['Abilities', 'Shield Wall, Volley, Ember Nova, Mend, Charge, Smoke Veil — each on a cooldown, shown on the unit card.'],
    ['Enemy AI', 'Foes pick the stop and target with the best expected damage. They finish wounded units. Press D for danger.'],
    ['Camp', 'Between battles: spend gold on permanent upgrades, then make a choice — every choice costs something.'],
    ['Keys', 'Arrows/WASD cursor · Enter confirm · Tab next unit · D danger zone · E end turn · Esc cancel · M mute.'],
  ];
  let y = 140;
  for (const [head, body] of lines) {
    ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 17px Georgia, serif'; ctx.textAlign = 'left';
    ctx.fillText(head, 280, y);
    y = wrap(ctx, body, 420, y, 580, 21, '16px Georgia, serif', PALETTE.text) + 16;
  }
  const b = button(490, 612, 300, 44, '← BACK', 'back', { primary: true });
  drawButton(ctx, b, ui.hoverAction === 'back');
}

export function drawCampaign(ctx, campaign, ui, t) {
  buttons.length = 0;
  backdrop(ctx, t);
  ctx.textAlign = 'center'; ctx.fillStyle = PALETTE.text; ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('THE CAMPAIGN ROAD', 640, 92);
  ctx.font = 'italic 17px Georgia, serif'; ctx.fillStyle = '#ffd9a0';
  ctx.fillText('Six battles from Ashford Crossing to the Warlord’s Pyre', 640, 122);
  // route
  const pts = MAPS.map((m, i) => [150 + i * 196, 330 + Math.sin(i * 1.4) * 88]);
  ctx.strokeStyle = 'rgba(217,164,65,0.75)'; ctx.lineWidth = 3.5; ctx.setLineDash([9, 8]);
  ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
  ctx.setLineDash([]);
  MAPS.forEach((map, i) => {
    const [x, y] = pts[i];
    const done = campaign.cleared.includes(i);
    const current = i === campaign.mapIndex;
    const locked = i > campaign.mapIndex;
    ctx.fillStyle = done ? '#4a7038' : current ? '#8a4a26' : '#3a3128';
    ctx.strokeStyle = current ? '#ffd76a' : PALETTE.panelEdge; ctx.lineWidth = current ? 3.5 : 2;
    ctx.beginPath(); ctx.arc(x, y, 42, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = PALETTE.text; ctx.font = 'bold 30px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(done ? '✓' : map.numeral, x, y + 11);
    ctx.font = 'bold 16.5px Georgia, serif';
    ctx.fillStyle = locked ? PALETTE.muted : PALETTE.text;
    ctx.fillText(map.name, x, y + 72);
    ctx.font = '13.5px Georgia, serif'; ctx.fillStyle = PALETTE.muted;
    ctx.fillText(map.objective.toUpperCase() + (locked ? ' · LOCKED' : ''), x, y + 92);
    if (current) {
      drawUnitFigure(ctx, { side: 'player', cls: 'knight', kind: 'knight', id: 99, cd: 0 }, x, y - 78, 1.1, t);
    }
  });
  // roster strip
  panel(ctx, 90, 540, 1100, 92, 'YOUR SQUAD');
  campaign.roster.forEach((spec, i) => {
    const cx = 180 + i * 182;
    ctx.save(); if (spec.fallen) ctx.globalAlpha = 0.35;
    drawUnitFigure(ctx, { side: 'player', cls: spec.cls, kind: spec.cls, id: i + 1, cd: 0 }, cx, 584, 0.95, t);
    ctx.restore();
    ctx.fillStyle = spec.fallen ? '#ff8a5c' : PALETTE.text;
    ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(spec.fallen ? spec.name + ' — FALLEN' : `${spec.name} · Lv ${spec.level}`, cx, 626);
  });
  const b = button(440, 648, 400, 46,
    `⚔  TO BATTLE ${MAPS[campaign.mapIndex].numeral} — ${MAPS[campaign.mapIndex].name.toUpperCase()}`,
    'battle', { primary: true, font: 16.5 });
  drawButton(ctx, b, ui.hoverAction === 'battle');
}

export function drawCamp(ctx, campaign, decision, ui, t) {
  buttons.length = 0;
  backdrop(ctx, t);
  ctx.textAlign = 'center'; ctx.fillStyle = PALETTE.text; ctx.font = 'bold 42px Georgia, serif';
  ctx.fillText('THE CAMP — ARMORY & CHOICES', 640, 76);
  ctx.font = 'bold 19px Georgia, serif'; ctx.fillStyle = '#ffd76a';
  ctx.fillText(`◆ ${campaign.gold} gold · Tonics ${campaign.tonics} · Morale ${campaign.morale >= 0 ? '+' : ''}${campaign.morale}`, 640, 108);

  panel(ctx, 60, 132, 700, 392, 'ARMORY — PERMANENT UPGRADES');
  SHOP.forEach((item, i) => {
    const y = 168 + i * 58;
    const owned = campaign.shopOwned[item.id] || 0;
    const maxed = owned >= item.max;
    const afford = campaign.gold >= item.price;
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.text; ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText(item.name, 88, y + 8);
    ctx.font = '14px Georgia, serif'; ctx.fillStyle = PALETTE.muted;
    ctx.fillText(item.text, 88, y + 30);
    // owned pips
    for (let p = 0; p < Math.min(item.max, 4); p++) {
      ctx.fillStyle = p < owned ? '#ffd76a' : 'rgba(255,255,255,0.16)';
      ctx.beginPath(); ctx.arc(470 + p * 20, y + 4, 6, 0, 7); ctx.fill();
    }
    const b = button(580, y - 16, 150, 42, maxed ? 'MAXED' : `BUY ◆${item.price}`,
      'buy:' + item.id, { disabled: maxed || !afford, font: 15.5 });
    drawButton(ctx, b, ui.hoverAction === 'buy:' + item.id);
  });

  panel(ctx, 60, 540, 700, 150, 'SQUAD');
  campaign.roster.forEach((spec, i) => {
    const cx = 130 + i * 112;
    ctx.save(); if (spec.fallen) ctx.globalAlpha = 0.35;
    drawUnitFigure(ctx, { side: 'player', cls: spec.cls, kind: spec.cls, id: i + 1, cd: 0 }, cx, 604, 0.9, t);
    ctx.restore();
    ctx.fillStyle = spec.fallen ? '#ff8a5c' : PALETTE.text;
    ctx.font = 'bold 13.5px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(spec.fallen ? 'FALLEN' : `${spec.name} Lv${spec.level}`, cx, 668);
  });

  if (decision && !decision.done) {
    panel(ctx, 790, 132, 430, 392, 'A CHOICE — BOTH COST SOMETHING');
    ctx.fillStyle = PALETTE.text; ctx.font = 'bold 24px Georgia, serif'; ctx.textAlign = 'left';
    ctx.fillText(decision.title, 818, 192);
    const opts = [
      { label: 'A', data: decision.a, action: 'decision:a' },
      { label: 'B', data: decision.b, action: 'decision:b' },
    ];
    opts.forEach((opt, i) => {
      const y = 222 + i * 142;
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      roundRect(ctx, 814, y, 382, 126, 9); ctx.fill();
      ctx.strokeStyle = 'rgba(217,164,65,0.45)'; ctx.stroke();
      ctx.textAlign = 'left'; ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 19px Georgia, serif';
      ctx.fillText(opt.label + ' — ' + opt.data[0], 834, y + 36);
      wrap(ctx, opt.data[1], 834, y + 66, 344, 20, '15px Georgia, serif', PALETTE.muted);
      const b = button(1050, y + 78, 128, 36, 'CHOOSE ' + opt.label, opt.action, { font: 14.5 });
      drawButton(ctx, b, ui.hoverAction === opt.action);
    });
  } else {
    panel(ctx, 790, 132, 430, 392, 'THE ROAD AHEAD');
    const next = MAPS[campaign.mapIndex];
    ctx.fillStyle = PALETTE.text; ctx.font = 'bold 23px Georgia, serif'; ctx.textAlign = 'left';
    ctx.fillText(`Battle ${next.numeral} — ${next.name}`, 818, 192);
    wrap(ctx, next.brief, 818, 228, 378, 21, '15.5px Georgia, serif', PALETTE.muted);
    next.goals.forEach((g, i) => {
      ctx.fillStyle = PALETTE.text; ctx.font = '15px Georgia, serif';
      ctx.fillText('☐ ' + g, 818, 310 + i * 26);
    });
    if (decision && decision.done) {
      ctx.fillStyle = '#ffd9a0'; ctx.font = 'italic 15px Georgia, serif';
      ctx.fillText('Choice made: ' + decision.chosen, 818, 440);
    }
  }
  const b = button(790, 540, 430, 64,
    `⚔  MARCH TO BATTLE ${MAPS[campaign.mapIndex].numeral}`, 'battle',
    { primary: true, font: 19, disabled: !!(decision && !decision.done) });
  drawButton(ctx, b, ui.hoverAction === 'battle');
  ctx.fillStyle = PALETTE.muted; ctx.font = '14px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(decision && !decision.done ? 'Make the choice first — the road waits for no one.' : 'Progress saves automatically.', 1005, 636);
}

export function drawResult(ctx, campaign, battle, ui, t) {
  buttons.length = 0;
  backdrop(ctx, t);
  const r = battle.result;
  ctx.textAlign = 'center';
  ctx.fillStyle = r.win ? '#ffd76a' : '#ff8a5c'; ctx.font = 'bold 72px Georgia, serif';
  ctx.fillText(r.win ? 'VICTORY' : 'DEFEAT', 640, 150);
  ctx.fillStyle = PALETTE.text; ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText(r.why, 640, 192);
  panel(ctx, 340, 226, 600, 300, `BATTLE ${battle.map.numeral} — ${battle.map.name.toUpperCase()} · ${battle.turn} TURNS`);
  let y = 282;
  if (r.win) {
    for (const g of r.goals) {
      ctx.textAlign = 'left'; ctx.font = '17px Georgia, serif';
      ctx.fillStyle = g.done ? PALETTE.good : PALETTE.muted;
      ctx.fillText((g.done ? '☑ ' : '☐ ') + g.text, 390, y);
      ctx.textAlign = 'right'; ctx.fillText(g.done ? '+60 ◆' : '—', 890, y);
      y += 34;
    }
    ctx.strokeStyle = 'rgba(217,164,65,0.4)';
    ctx.beginPath(); ctx.moveTo(390, y - 8); ctx.lineTo(890, y - 8); ctx.stroke();
    ctx.font = 'bold 20px Georgia, serif'; ctx.fillStyle = '#ffd76a'; ctx.textAlign = 'left';
    ctx.fillText(`Spoils ${battle.goldEarned} + goals ${r.bonus} + victory 150`, 390, y + 24);
    ctx.textAlign = 'right'; ctx.fillText(`= ${r.gold} ◆`, 890, y + 24);
  } else {
    wrap(ctx, 'The standard is carried off the field. Regroup at camp and try the battle again — the squad keeps its levels and gold.',
      390, y, 500, 24, '17px Georgia, serif', PALETTE.text);
  }
  const fallen = battle.units.filter((u) => u.side === 'player' && u.fallen).map((u) => u.name);
  if (fallen.length) {
    ctx.fillStyle = '#ff8a5c'; ctx.font = 'bold 16px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('Fallen: ' + fallen.join(', ') + ' — a Phoenix Draught at camp can bring one back.', 640, 556);
  }
  const label = !r.win ? '↻  RETRY THE BATTLE'
    : campaign.mapIndex >= MAPS.length ? '★  THE STANDARD STANDS — PLAY AGAIN'
    : '→  TO CAMP';
  const b = button(440, 592, 400, 50, label, 'result-next', { primary: true, font: 18 });
  drawButton(ctx, b, ui.hoverAction === 'result-next');
}
