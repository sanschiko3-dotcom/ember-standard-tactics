// main.js — one job: boot, screen state machine, input, and turn flow.
// Rules live in engine.js, drawing in render.js/hud.js, scenes in shots.js.
import { VIEW_W, VIEW_H, BOARD_X, BOARD_Y, TILE, COLS, ROWS, MAPS, SHOP, DECISIONS } from './config.js';
import {
  startBattle, newCampaign, movementRange, forecast, resolveCombat, targetsInRange,
  planEnemy, startPlayerPhase, checkEnd, dangerZone, unitAt, alive, dist, key, inBoard,
} from './engine.js';
import { drawBattleBoard } from './render.js';
import {
  buttons, drawTopBar, drawBattleHud, drawTitle, drawHelp, drawCampaign, drawCamp, drawResult,
} from './hud.js';
import { unlockAudio, toggleMute, isMuted, sfx } from './audio.js';
import { SHOTS } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W; canvas.height = VIEW_H;
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const shotMode = !!(shotName && SHOTS[shotName]);

let campaign = loadCampaign();
let battle = null;
let screen = 'title';
let decision = null;
let resultApplied = false;
const ui = { hoverAction: null, showDanger: false, abilityTiles: null, hint: null, menu: [] };
let preMove = null;
let pendingAbility = null;
let mouse = { x: 0, y: 0 };

function loadCampaign() {
  if (shotMode) return newCampaign(1);
  try {
    const raw = localStorage.getItem('ember-standard-save');
    if (raw) return JSON.parse(raw);
  } catch { /* fresh start */ }
  return newCampaign(Date.now() % 100000000);
}
function saveCampaign() {
  if (shotMode) return;
  try { localStorage.setItem('ember-standard-save', JSON.stringify(campaign)); } catch { /* private mode */ }
}
function announce(text) { if (statusEl) statusEl.textContent = text; }

if (shotMode) {
  const scene = SHOTS[shotName]();
  campaign = scene.campaign; battle = scene.battle; screen = scene.screen;
  decision = scene.decision || null;
  ui.showDanger = !!scene.showDanger;
  ui.abilityTiles = scene.abilityTiles || null;
  ui.hint = scene.hint || null;
}

function beginBattle() {
  battle = startBattle(campaign, campaign.mapIndex, campaign.seed + campaign.mapIndex * 7919 + campaign.turnsTotal);
  battle.danger = dangerZone(battle);
  battle.banner = `BATTLE ${battle.map.numeral} — ${battle.map.name.toUpperCase()}`;
  battle.bannerT = 0;
  resultApplied = false;
  ui.showDanger = false; ui.abilityTiles = null;
  screen = 'battle';
  sfx.horn();
  announce(`Battle ${battle.map.numeral}: ${battle.map.name}. ${battle.map.brief}`);
}

const selected = () => battle && battle.units.find((u) => u.id === battle.selectedId);
function clearSelection() {
  if (!battle) return;
  battle.selectedId = null; battle.mode = 'idle'; battle.moveTiles = new Map();
  battle.targets = []; battle.forecast = null; ui.abilityTiles = null; pendingAbility = null;
}

function selectUnit(unit) {
  battle.selectedId = unit.id;
  battle.mode = 'move';
  battle.moveTiles = movementRange(battle, unit);
  battle.targets = []; battle.forecast = null;
  preMove = { x: unit.x, y: unit.y };
  sfx.select();
}

function afterAction(unit) {
  unit.acted = true;
  clearSelection();
  checkEnd(battle, campaign);
  if (battle.result) return finishBattle();
  if (alive(battle, 'player').every((u) => u.acted)) startEnemyPhase();
}

function finishBattle() {
  if (resultApplied) return;
  resultApplied = true;
  if (battle.result.win) sfx.victory(); else sfx.defeat();
  setTimeout(() => { if (screen === 'battle') screen = 'result'; }, shotMode ? 0 : 1400);
}

function applyVictory() {
  campaign.gold += battle.result.gold;
  campaign.kills += battle.kills;
  campaign.turnsTotal += battle.turn;
  for (const u of battle.units.filter((unit) => unit.side === 'player')) {
    const spec = campaign.roster.find((s) => s.name === u.name);
    if (spec) { spec.level = u.level; spec.xp = u.xp; spec.fallen = u.fallen; spec.hpBonus = u.maxHp - ({ knight: 30, archer: 21, mage: 19, cleric: 22, cavalier: 26, rogue: 22 })[u.cls]; }
  }
  if (!campaign.cleared.includes(battle.mapIndex)) campaign.cleared.push(battle.mapIndex);
  campaign.mapIndex = Math.min(MAPS.length, battle.mapIndex + 1);
  decision = campaign.mapIndex < MAPS.length
    ? { ...DECISIONS[battle.mapIndex], done: false } : null;
  saveCampaign();
}

function startEnemyPhase() {
  battle.phase = 'enemy';
  battle.banner = 'ENEMY PHASE'; battle.bannerT = 0;
  battle.aiQueue = alive(battle, 'enemy').sort((a, b) => b.spd - a.spd);
  battle.aiTimer = 0.7;
  clearSelection();
  sfx.horn();
}

function enemyStep() {
  const enemy = battle.aiQueue.shift();
  if (!enemy || enemy.hp <= 0) return;
  // Shield Wall taunt: an adjacent taunting knight must be attacked if reachable.
  const plan = planEnemy(battle, enemy, campaign.mods);
  enemy.movedTiles = plan.stop.tiles || 0;
  enemy.x = plan.stop.x; enemy.y = plan.stop.y;
  battle.cursor = { x: enemy.x, y: enemy.y };
  if (plan.target && plan.target.hp > 0) {
    const before = plan.target.hp;
    resolveCombat(battle, campaign, enemy, plan.target, campaign.mods);
    if (plan.target.hp < before) (enemy.cls === 'archer' ? sfx.bow : enemy.cls === 'mage' ? sfx.magic : sfx.sword)();
    else sfx.miss();
    if (plan.target.hp <= 0) sfx.fallen();
  } else {
    sfx.move();
  }
  checkEnd(battle, campaign);
  if (battle.result) finishBattle();
}

function moveSelectedTo(x, y) {
  const unit = selected();
  const stop = battle.moveTiles.get(key(x, y));
  if (!unit || !stop) return;
  unit.x = x; unit.y = y; unit.movedTiles = stop.tiles;
  battle.cursor = { x, y };
  battle.mode = 'action';
  battle.forecast = null; battle.targets = [];
  sfx.move();
  const ch = battle.map.rows[y][x];
  if (ch === 'V' && !battle.villagesTaken.has(key(x, y))) {
    battle.villagesTaken.add(key(x, y));
    battle.goldEarned += 120;
    battle.log.unshift(`${unit.name} visits the village: +120 gold, and news of the road.`);
    battle.floaters.push({ x, y, text: '+120 ◆', color: '#ffd76a', t: 0 });
    sfx.coin();
  }
  checkEnd(battle, campaign);
  if (battle.result) finishBattle();
}

function abilityTargets(unit) {
  if (unit.cls === 'archer') {
    // Volley: any tile at range 2-4; the 2x2 block from there is hit.
    const tiles = [];
    for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) {
      const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
      if (d >= 2 && d <= 4) tiles.push({ x, y, side: 'enemy', name: 'Volley zone', hp: 1, maxHp: 1, id: -x * 100 - y });
    }
    return tiles;
  }
  if (unit.cls === 'cleric') {
    return alive(battle, 'player').filter((u) => dist(unit, u) <= 3 && u.hp < u.maxHp);
  }
  if (unit.cls === 'mage') return targetsInRange(battle, unit);
  if (unit.cls === 'cavalier') return targetsInRange(battle, unit);
  return [];
}

function useAbilityOn(unit, target) {
  unit.cd = unit.ability.cd;
  if (unit.cls === 'archer') {
    const area = [[0, 0], [1, 0], [0, 1], [1, 1]]
      .map(([dx, dy]) => unitAt(battle, target.x + dx, target.y + dy))
      .filter((u) => u && u.side === 'enemy');
    battle.log.unshift(`${unit.name} looses a Volley over ${area.length} foe(s).`);
    sfx.bow();
    for (const foe of area) resolveCombat(battle, campaign, unit, foe, campaign.mods, { scale: 0.7, noCounter: true });
  } else if (unit.cls === 'mage') {
    const area = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]
      .map(([dx, dy]) => unitAt(battle, target.x + dx, target.y + dy))
      .filter((u) => u && u.side === 'enemy');
    battle.log.unshift(`${unit.name} casts Ember Nova — it ignores armour.`);
    sfx.magic();
    for (const foe of area) resolveCombat(battle, campaign, unit, foe, campaign.mods, { ignoreDef: true, noCounter: true });
  } else if (unit.cls === 'cleric') {
    target.hp = Math.min(target.maxHp, target.hp + 14);
    battle.floaters.push({ x: target.x, y: target.y, text: '+14', color: '#7fc65c', t: 0 });
    battle.log.unshift(`${unit.name} mends ${target.name} for 14 HP.`);
    sfx.heal();
  } else if (unit.cls === 'cavalier') {
    battle.log.unshift(`${unit.name} charges ${target.name} (+${unit.movedTiles} damage from momentum).`);
    sfx.sword();
    resolveCombat(battle, campaign, unit, target, campaign.mods, { atkBonus: unit.movedTiles });
  }
  afterAction(unit);
}

function activateAbility(unit) {
  if (unit.cd > 0) return;
  if (unit.cls === 'knight') {
    unit.shieldWall = true; unit.cd = unit.ability.cd;
    battle.log.unshift(`${unit.name} raises Shield Wall (+6 DEF, taunts adjacent foes).`);
    battle.floaters.push({ x: unit.x, y: unit.y, text: 'SHIELD WALL', color: '#9fd0ff', t: 0 });
    sfx.horn();
    afterAction(unit);
  } else if (unit.cls === 'rogue') {
    unit.smoked = true; unit.cd = unit.ability.cd;
    battle.log.unshift(`${unit.name} vanishes in smoke — untargetable, next strike +30 crit.`);
    battle.floaters.push({ x: unit.x, y: unit.y, text: 'SMOKE VEIL', color: '#cfd6dd', t: 0 });
    sfx.magic();
    afterAction(unit);
  } else {
    pendingAbility = unit;
    battle.mode = 'abilityTarget';
    battle.targets = abilityTargets(unit);
    battle.forecast = null;
    if (!battle.targets.length) { battle.mode = 'action'; pendingAbility = null; }
  }
}

function buildMenu() {
  if (screen !== 'battle' || !battle || battle.phase !== 'player' || battle.result) return [];
  const unit = selected();
  if (battle.mode === 'action' && unit) {
    const targets = targetsInRange(battle, unit);
    return [
      { label: `⚔ Attack${targets.length ? ` (${targets.length})` : ''}`, action: 'attack', disabled: !targets.length, primary: true },
      { label: `★ ${unit.ability.name}${unit.cd ? ` (${unit.cd})` : ''}`, action: 'ability', disabled: unit.cd > 0 },
      { label: `✚ Tonic (${campaign.tonics})`, action: 'tonic', disabled: campaign.tonics <= 0 || unit.hp >= unit.maxHp },
      { label: '◷ Wait', action: 'wait' },
      { label: '↩ Undo move', action: 'undo' },
      { label: ui.showDanger ? '◉ Danger: ON' : '◎ Danger zone (D)', action: 'danger' },
    ];
  }
  if (battle.mode === 'target' || battle.mode === 'abilityTarget') {
    return [{ label: '✕ Cancel (Esc)', action: 'cancel' },
            { label: ui.showDanger ? '◉ Danger: ON' : '◎ Danger zone (D)', action: 'danger' }];
  }
  return [
    { label: '⏭ End turn (E)', action: 'endturn', primary: true },
    { label: ui.showDanger ? '◉ Danger: ON' : '◎ Danger zone (D)', action: 'danger' },
  ];
}

function handleAction(action) {
  sfx.click();
  if (action === 'start') { screen = campaign.mapIndex >= MAPS.length ? 'campaign' : 'campaign'; return; }
  if (action === 'help') { screen = 'help'; return; }
  if (action === 'back') { screen = 'title'; return; }
  if (action === 'newgame') {
    campaign = newCampaign(Date.now() % 100000000); decision = null; saveCampaign(); screen = 'campaign'; return;
  }
  if (action === 'battle') { beginBattle(); return; }
  if (action === 'result-next') {
    if (battle.result.win) {
      applyVictory();
      if (campaign.mapIndex >= MAPS.length) { screen = 'title'; campaign = newCampaign(Date.now() % 100000000); saveCampaign(); }
      else screen = 'camp';
    } else beginBattle();
    return;
  }
  if (action.startsWith('buy:')) {
    const item = SHOP.find((s) => s.id === action.slice(4));
    const owned = campaign.shopOwned[item.id] || 0;
    if (!item || owned >= item.max || campaign.gold < item.price) return;
    if (item.id === 'revive' && !campaign.roster.some((s) => s.fallen)) {
      // still allow banking the draught; it applies to the next fallen ally automatically
    }
    campaign.gold -= item.price;
    campaign.shopOwned[item.id] = owned + 1;
    if (item.id === 'whetstone') campaign.mods.atk++;
    if (item.id === 'plate') campaign.mods.def++;
    if (item.id === 'boots') campaign.mods.move++;
    if (item.id === 'banner') { campaign.mods.hit += 10; campaign.mods.crit += 5; }
    if (item.id === 'tonic') campaign.tonics += 3;
    if (item.id === 'revive') {
      const fallen = campaign.roster.find((s) => s.fallen);
      if (fallen) fallen.fallen = false;
    }
    sfx.coin(); saveCampaign();
    return;
  }
  if (action.startsWith('decision:') && decision && !decision.done) {
    const pick = action.slice(9);
    decision.done = true;
    decision.chosen = pick === 'a' ? decision.a[0] : decision.b[0];
    const idx = DECISIONS.findIndex((d) => d.title === decision.title);
    if (pick === 'a') {
      campaign.morale++;
      if (idx === 0) campaign.mods.hit += 0; // morale shown; hit bonus via morale in forecast mods below
      if (idx === 1) { campaign.tonics++; campaign.gold += 40; }
      if (idx === 3) campaign.mods.crit += 0;
    } else {
      campaign.gold += [260, 220, 300, 280, 240][idx] || 200;
      if (idx === 1) campaign.morale--;
    }
    campaign.decisions.push(decision.chosen);
    sfx.coin(); saveCampaign();
    return;
  }
  if (screen !== 'battle' || !battle) return;
  const unit = selected();
  if (action === 'danger') { ui.showDanger = !ui.showDanger; battle.danger = dangerZone(battle); return; }
  if (action === 'endturn' && battle.phase === 'player') { startEnemyPhase(); return; }
  if (action === 'cancel') {
    if (battle.mode === 'abilityTarget') { battle.mode = 'action'; battle.targets = []; battle.forecast = null; ui.abilityTiles = null; }
    else if (battle.mode === 'target') { battle.mode = 'action'; battle.targets = []; battle.forecast = null; }
    else clearSelection();
    return;
  }
  if (!unit) return;
  if (action === 'attack') {
    battle.mode = 'target';
    battle.targets = targetsInRange(battle, unit);
    return;
  }
  if (action === 'ability') { activateAbility(unit); return; }
  if (action === 'tonic' && campaign.tonics > 0) {
    campaign.tonics--;
    unit.hp = Math.min(unit.maxHp, unit.hp + 12);
    battle.floaters.push({ x: unit.x, y: unit.y, text: '+12', color: '#7fc65c', t: 0 });
    battle.log.unshift(`${unit.name} drinks a field tonic (+12 HP).`);
    sfx.heal();
    afterAction(unit);
    return;
  }
  if (action === 'wait') {
    battle.log.unshift(`${unit.name} waits, watching the field.`);
    afterAction(unit);
    return;
  }
  if (action === 'undo' && preMove) {
    unit.x = preMove.x; unit.y = preMove.y; unit.movedTiles = 0;
    battle.mode = 'move';
    battle.moveTiles = movementRange(battle, unit);
    return;
  }
}

function clickTile(x, y) {
  if (screen !== 'battle' || !battle || battle.phase !== 'player' || battle.result) return;
  battle.cursor = { x, y };
  const unit = selected();
  const clicked = unitAt(battle, x, y);

  if (battle.mode === 'target' && unit) {
    const target = battle.targets.find((t) => t.x === x && t.y === y);
    if (target) {
      const before = target.hp;
      resolveCombat(battle, campaign, unit, target, campaign.mods);
      (unit.cls === 'archer' ? sfx.bow : unit.cls === 'mage' ? sfx.magic : sfx.sword)();
      if (target.hp <= 0) { sfx.fallen(); sfx.coin(); }
      else if (target.hp === before) sfx.miss();
      afterAction(unit);
      return;
    }
    handleAction('cancel'); return;
  }
  if (battle.mode === 'abilityTarget' && unit) {
    const target = battle.targets.find((t) => t.x === x && t.y === y)
      || (unit.cls === 'archer' ? { x, y } : null);
    if (target) { useAbilityOn(unit, target); return; }
    handleAction('cancel'); return;
  }
  if (battle.mode === 'move' && unit) {
    if (battle.moveTiles.has(key(x, y)) && !(clicked && clicked.id !== unit.id)) {
      moveSelectedTo(x, y); return;
    }
  }
  if (battle.mode === 'action' && unit && clicked && clicked.id === unit.id) return;
  if (clicked && clicked.side === 'player' && !clicked.acted) { selectUnit(clicked); return; }
  if (battle.mode !== 'action') clearSelection();
}

function hoverTile(x, y) {
  if (screen !== 'battle' || !battle) return;
  battle.cursor = { x, y };
  const unit = selected();
  ui.abilityTiles = null;
  if (unit && (battle.mode === 'target')) {
    const target = battle.targets.find((t) => t.x === x && t.y === y);
    battle.forecast = target
      ? { attacker: unit, defender: target, ...forecast(battle, unit, target, campaign.mods) } : null;
  } else if (unit && battle.mode === 'abilityTarget') {
    if (unit.cls === 'archer') {
      ui.abilityTiles = [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]].filter(([tx, ty]) => inBoard(tx, ty));
      battle.forecast = null;
    } else if (unit.cls === 'mage') {
      ui.abilityTiles = [[x, y], [x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].filter(([tx, ty]) => inBoard(tx, ty));
      const target = battle.targets.find((t) => t.x === x && t.y === y);
      battle.forecast = target
        ? { attacker: unit, defender: target, ...forecast(battle, unit, target, campaign.mods, { ignoreDef: true, noCounter: true }) } : null;
    } else if (unit.cls === 'cavalier') {
      const target = battle.targets.find((t) => t.x === x && t.y === y);
      battle.forecast = target
        ? { attacker: unit, defender: target, ...forecast(battle, unit, target, campaign.mods, { atkBonus: unit.movedTiles }) } : null;
    } else battle.forecast = null;
  }
}

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * VIEW_W,
    y: (event.clientY - rect.top) / rect.height * VIEW_H,
  };
}
canvas.addEventListener('pointermove', (event) => {
  mouse = toGameCoords(event);
  const hit = buttons.find((b) => !b.disabled && mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h);
  ui.hoverAction = hit ? hit.action : null;
  const tx = Math.floor((mouse.x - BOARD_X) / TILE), ty = Math.floor((mouse.y - BOARD_Y) / TILE);
  if (inBoard(tx, ty)) hoverTile(tx, ty);
});
canvas.addEventListener('pointerdown', (event) => {
  unlockAudio();
  mouse = toGameCoords(event);
  const hit = buttons.find((b) => !b.disabled && mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h);
  if (hit) { handleAction(hit.action); return; }
  const tx = Math.floor((mouse.x - BOARD_X) / TILE), ty = Math.floor((mouse.y - BOARD_Y) / TILE);
  if (inBoard(tx, ty)) clickTile(tx, ty);
});

window.addEventListener('keydown', (event) => {
  unlockAudio();
  const k = event.key.toLowerCase();
  if (k === 'm') { toggleMute(); return; }
  if (screen !== 'battle' || !battle) {
    if (k === 'enter') {
      if (screen === 'title') handleAction('start');
      else if (screen === 'campaign' || screen === 'camp') handleAction('battle');
      else if (screen === 'result') handleAction('result-next');
      else if (screen === 'help') handleAction('back');
    }
    return;
  }
  const dirs = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: null };
  if (k === 'd') { handleAction('danger'); return; }
  if (dirs[k]) {
    const [dx, dy] = dirs[k];
    const nx = Math.max(0, Math.min(COLS - 1, battle.cursor.x + dx));
    const ny = Math.max(0, Math.min(ROWS - 1, battle.cursor.y + dy));
    hoverTile(nx, ny);
    event.preventDefault();
    return;
  }
  if (k === 'enter' || k === ' ') { clickTile(battle.cursor.x, battle.cursor.y); event.preventDefault(); return; }
  if (k === 'escape') { handleAction('cancel'); return; }
  if (k === 'e') { handleAction('endturn'); return; }
  if (k === 'tab') {
    event.preventDefault();
    const ready = alive(battle, 'player').filter((u) => !u.acted);
    if (ready.length) {
      const idx = ready.findIndex((u) => u.id === battle.selectedId);
      const next = ready[(idx + 1) % ready.length];
      battle.cursor = { x: next.x, y: next.y };
      selectUnit(next);
    }
  }
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = shotMode ? 1.35 : now / 1000;
  if (!shotMode && battle && screen === 'battle') {
    battle.bannerT += dt;
    battle.shake = Math.max(0, battle.shake - dt * 14);
    if (battle.lastHit) battle.lastHit.t += dt;
    for (const f of battle.floaters) f.t += dt;
    battle.floaters = battle.floaters.filter((f) => f.t < 1.5);
    if (battle.phase === 'enemy' && !battle.result) {
      battle.aiTimer -= dt;
      if (battle.aiTimer <= 0) {
        if (battle.aiQueue.length) { enemyStep(); battle.aiTimer = 0.62; }
        else if (!battle.result) { startPlayerPhase(battle, campaign); sfx.horn(); }
      }
    }
  }
  ctx.fillStyle = '#14100d'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (screen === 'title') drawTitle(ctx, campaign, ui, t);
  else if (screen === 'help') drawHelp(ctx, ui, t);
  else if (screen === 'campaign') drawCampaign(ctx, campaign, ui, t);
  else if (screen === 'camp') drawCamp(ctx, campaign, decision, ui, t);
  else if (screen === 'result') drawResult(ctx, campaign, battle, ui, t);
  else if (screen === 'battle' && battle) {
    ui.menu = buildMenu();
    drawTopBar(ctx, campaign, battle, isMuted());
    drawBattleBoard(ctx, battle, t, ui);
    drawBattleHud(ctx, campaign, battle, ui, t);
  }
  if (shotMode) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
