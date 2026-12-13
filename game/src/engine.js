// engine.js — one job: the tactics rules. Movement, forecasts, combat, enemy AI, objectives.
// No drawing and no DOM here; render.js and hud.js only read the state this file mutates.
import { CLASSES, ENEMY_KINDS, MAPS, SQUAD, TERRAIN, COLS, ROWS } from './config.js';
import { makeRng } from './random.js';

export const key = (x, y) => x + ',' + y;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const inBoard = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;

let nextId = 1;
export function makePlayerUnit(spec, x, y, mods) {
  const c = CLASSES[spec.cls];
  return {
    id: nextId++, side: 'player', name: spec.name, cls: spec.cls, kind: spec.cls,
    x, y, hp: c.hp + (spec.hpBonus || 0), maxHp: c.hp + (spec.hpBonus || 0),
    atk: c.atk + mods.atk, def: c.def + mods.def, spd: c.spd, move: c.move + mods.move,
    range: c.range, weapon: c.weapon, ability: c.ability, cd: 0,
    level: spec.level || 1, xp: spec.xp || 0, acted: false, movedTiles: 0,
    shieldWall: false, smoked: false, fallen: !!spec.fallen,
  };
}
export function makeEnemyUnit(kind, x, y, scale = 0) {
  const e = ENEMY_KINDS[kind];
  const hp = e.hp + scale * 2;
  return {
    id: nextId++, side: 'enemy', name: e.boss ? 'Cindervane' : e.label, cls: e.cls, kind,
    x, y, hp, maxHp: hp, atk: e.atk + Math.floor(scale / 2), def: e.def, spd: e.spd,
    move: e.move, range: e.range, weapon: e.label + ' arms', ability: null, cd: 0,
    level: 1 + scale, xpValue: e.xp, goldValue: e.gold, boss: !!e.boss,
    acted: false, movedTiles: 0, shieldWall: false, smoked: false, fallen: false,
  };
}

export function newCampaign(seed) {
  return {
    seed, mapIndex: 0, gold: 240, tonics: 3, morale: 0,
    mods: { atk: 0, def: 0, move: 0, hit: 0, crit: 0 },
    shopOwned: {}, roster: SQUAD.map((s) => ({ ...s, level: 1, xp: 0, hpBonus: 0, fallen: false })),
    cleared: [], kills: 0, turnsTotal: 0, decisions: [],
  };
}

export function startBattle(campaign, mapIndex, seed) {
  const map = MAPS[mapIndex];
  const rng = makeRng(seed);
  const units = [];
  campaign.roster.forEach((spec, i) => {
    const [x, y] = map.spawns[i];
    const u = makePlayerUnit(spec, x, y, campaign.mods);
    if (spec.fallen) { u.hp = 0; }
    units.push(u);
  });
  for (const [kind, x, y] of map.foes) units.push(makeEnemyUnit(kind, x, y, mapIndex));
  const caravan = (map.caravan || []).map(([x, y], i) => ({
    id: nextId++, side: 'caravan', name: 'Grain Wagon ' + (i + 1), cls: 'knight', kind: 'wagon',
    x, y, hp: 26, maxHp: 26, atk: 0, def: 2, spd: 1, move: 0, range: [0, 0],
    weapon: '—', ability: null, cd: 0, level: 1, acted: true, movedTiles: 0, fallen: false,
  }));
  return {
    map, mapIndex, rng, units: units.concat(caravan), turn: 1, phase: 'player',
    selectedId: null, cursor: { x: map.spawns[0][0], y: map.spawns[0][1] },
    mode: 'idle', moveTiles: new Map(), targets: [], forecast: null, pendingTile: null,
    log: [map.brief], banner: null, bannerT: 0, floaters: [], villagesTaken: new Set(),
    goldEarned: 0, kills: 0, result: null, aiQueue: [], aiTimer: 0, dialog: map.dialog,
    danger: new Set(), shake: 0, lastHit: null,
  };
}

export const tileAt = (battle, x, y) => TERRAIN[battle.map.rows[y][x]];
export const unitAt = (battle, x, y) =>
  battle.units.find((u) => !u.fallen && u.hp > 0 && u.x === x && u.y === y) || null;
export const alive = (battle, side) =>
  battle.units.filter((u) => u.side === side && !u.fallen && u.hp > 0);

// Dijkstra over terrain costs. Enemies block; allies can be passed but not stopped on.
export function movementRange(battle, unit) {
  const cost = new Map([[key(unit.x, unit.y), 0]]);
  const prev = new Map();
  const queue = [{ x: unit.x, y: unit.y, c: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.c - b.c);
    const cur = queue.shift();
    if (cur.c > cost.get(key(cur.x, cur.y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inBoard(nx, ny)) continue;
      const t = tileAt(battle, nx, ny);
      if (t.cost >= 99) continue;
      const occ = unitAt(battle, nx, ny);
      if (occ && occ.side !== unit.side) continue;
      const nc = cur.c + t.cost;
      if (nc > unit.move) continue;
      if (nc < (cost.get(key(nx, ny)) ?? 99)) {
        cost.set(key(nx, ny), nc);
        prev.set(key(nx, ny), key(cur.x, cur.y));
        queue.push({ x: nx, y: ny, c: nc });
      }
    }
  }
  const stops = new Map();
  for (const [k, c] of cost) {
    const [x, y] = k.split(',').map(Number);
    const occ = unitAt(battle, x, y);
    if (occ && occ.id !== unit.id) continue;
    // rebuild path length in tiles for Charge
    let tiles = 0, cur = k;
    while (prev.has(cur)) { tiles++; cur = prev.get(cur); }
    stops.set(k, { x, y, cost: c, tiles });
  }
  return stops;
}

// Every tile any living enemy could attack next phase (the danger zone).
export function dangerZone(battle) {
  const zone = new Set();
  for (const e of alive(battle, 'enemy')) {
    const stops = movementRange(battle, e);
    const maxR = e.range[1] + (tileAt(battle, e.x, e.y).rangeBonus && e.range[1] > 1 ? 1 : 0);
    for (const s of stops.values()) {
      for (let dx = -maxR; dx <= maxR; dx++) {
        for (let dy = -maxR; dy <= maxR; dy++) {
          const d = Math.abs(dx) + Math.abs(dy);
          if (d < e.range[0] || d > maxR) continue;
          if (inBoard(s.x + dx, s.y + dy)) zone.add(key(s.x + dx, s.y + dy));
        }
      }
    }
  }
  return zone;
}

export function effectiveRange(battle, unit) {
  const bonus = tileAt(battle, unit.x, unit.y).rangeBonus && unit.range[1] > 1 ? 1 : 0;
  return [unit.range[0], unit.range[1] + bonus];
}

// The damage forecast the player sees before committing — and the AI uses to pick targets.
export function forecast(battle, attacker, defender, mods = { hit: 0, crit: 0 }, opts = {}) {
  const tDef = tileAt(battle, defender.x, defender.y);
  const defBonus = tDef.def + (defender.shieldWall ? 6 : 0);
  let dmg = Math.max(1, attacker.atk + (opts.atkBonus || 0) - defender.def - (opts.ignoreDef ? 0 : defBonus));
  if (opts.scale) dmg = Math.max(1, Math.round(dmg * opts.scale));
  const hit = Math.max(5, Math.min(100,
    88 + (attacker.spd - defender.spd) * 2 - tDef.avo + (attacker.side === 'player' ? mods.hit : 0)
    + (opts.hitBonus || 0)));
  const crit = Math.max(0, Math.min(60,
    5 + Math.max(0, attacker.spd - defender.spd) * 2 + (attacker.side === 'player' ? mods.crit : 0)
    + (attacker.smoked ? 30 : 0)));
  const d = dist(attacker, defender);
  const [dMin, dMax] = effectiveRange(battle, defender);
  const canCounter = !opts.noCounter && defender.hp > 0 && defender.atk > 0 && d >= dMin && d <= dMax;
  let counter = null;
  if (canCounter) {
    const tAtk = tileAt(battle, attacker.x, attacker.y);
    counter = {
      dmg: Math.max(1, defender.atk - attacker.def - tAtk.def - (attacker.shieldWall ? 6 : 0)),
      hit: Math.max(5, Math.min(100, 88 + (defender.spd - attacker.spd) * 2 - tAtk.avo)),
    };
  }
  const doubles = attacker.spd >= defender.spd + 4;
  return { dmg, hit, crit, counter, doubles, kill: dmg * (doubles ? 2 : 1) >= defender.hp };
}

function gainXp(battle, campaign, unit, amount) {
  if (unit.side !== 'player') return;
  unit.xp += amount;
  while (unit.xp >= 100) {
    unit.xp -= 100; unit.level++;
    unit.maxHp += 3; unit.hp = Math.min(unit.maxHp, unit.hp + 3);
    unit.atk += 1; if (unit.level % 2 === 0) unit.def += 1; unit.spd += 1;
    battle.log.unshift(`${unit.name} reaches level ${unit.level}!`);
    battle.floaters.push({ x: unit.x, y: unit.y, text: 'LEVEL ' + unit.level, color: '#ffd76a', t: 0 });
  }
}

function strike(battle, campaign, attacker, defender, mods, opts = {}) {
  const f = forecast(battle, attacker, defender, mods, opts);
  const roll = battle.rng.range(1, 100);
  if (roll > f.hit) {
    battle.floaters.push({ x: defender.x, y: defender.y, text: 'MISS', color: '#cfd6dd', t: 0 });
    battle.log.unshift(`${attacker.name} attacks ${defender.name} — miss (${f.hit}% hit, rolled ${roll}).`);
    return { hit: false, dmg: 0, killed: false };
  }
  const crit = battle.rng.chance(f.crit);
  const dmg = crit ? f.dmg * 3 : f.dmg;
  defender.hp -= dmg;
  battle.shake = crit ? 6 : 3;
  battle.lastHit = { x: defender.x, y: defender.y, t: 0 };
  battle.floaters.push({
    x: defender.x, y: defender.y, text: (crit ? 'CRIT ' : '') + '-' + dmg,
    color: defender.side === 'player' ? '#ff9a7a' : '#ffd76a', t: 0,
  });
  battle.log.unshift(`${attacker.name} hits ${defender.name} for ${dmg}${crit ? ' (critical!)' : ''}.`);
  let killed = false;
  if (defender.hp <= 0) {
    defender.hp = 0; defender.fallen = true; killed = true;
    battle.floaters.push({ x: defender.x, y: defender.y, text: 'FALLEN', color: '#e2603a', t: 0 });
    if (defender.side === 'enemy') {
      battle.kills++; battle.goldEarned += defender.goldValue;
      battle.log.unshift(`${defender.name} defeated. +${defender.goldValue} gold.`);
      gainXp(battle, campaign, attacker, defender.xpValue);
    } else {
      battle.log.unshift(`${defender.name} has fallen!`);
    }
  } else if (attacker.side === 'player') {
    gainXp(battle, campaign, attacker, 12);
  }
  return { hit: true, dmg, killed, crit };
}

// Full exchange: attacker strikes, defender counters if able, faster side doubles.
export function resolveCombat(battle, campaign, attacker, defender, mods, opts = {}) {
  const first = strike(battle, campaign, attacker, defender, mods, opts);
  const f = forecast(battle, attacker, defender, mods, opts);
  if (!first.killed && f.counter && defender.hp > 0) {
    strike(battle, campaign, defender, attacker, mods, { noCounter: true });
  }
  if (f.doubles && defender.hp > 0 && attacker.hp > 0) {
    battle.log.unshift(`${attacker.name} strikes again (speed advantage).`);
    strike(battle, campaign, attacker, defender, mods, opts);
  }
  checkEnd(battle, campaign);
}

export function targetsInRange(battle, unit, fromX = unit.x, fromY = unit.y) {
  const probe = { ...unit, x: fromX, y: fromY };
  const [min, max] = effectiveRange(battle, probe);
  return alive(battle, unit.side === 'player' ? 'enemy' : 'player')
    .concat(unit.side === 'enemy' ? alive(battle, 'caravan') : [])
    .filter((t) => { const d = dist(probe, t); return d >= min && d <= max && !t.smoked; });
}

export function checkEnd(battle, campaign) {
  if (battle.result) return battle.result;
  const players = alive(battle, 'player');
  const enemies = alive(battle, 'enemy');
  const map = battle.map;
  const lose = (why) => { battle.result = { win: false, why }; battle.banner = 'DEFEAT'; };
  const win = (why) => {
    const goals = goalStates(battle);
    const bonus = goals.filter((g) => g.done).length * 60;
    battle.result = { win: true, why, goals, bonus, gold: battle.goldEarned + bonus + 150 };
    battle.banner = 'VICTORY';
  };
  if (players.length === 0) lose('The squad has fallen.');
  else if (map.objective === 'protect' && alive(battle, 'caravan').length === 0) lose('The caravan burned.');
  else if (map.objective === 'boss' && !enemies.some((e) => e.boss)) win('Cindervane is defeated.');
  else if (map.objective === 'seize' && players.some((p) => battle.map.rows[p.y][p.x] === 'T')) win('The fort is seized.');
  else if (map.objective === 'survive' && battle.turn > map.surviveTurns) win('The beacon burns bright.');
  else if ((map.objective === 'rout' || map.objective === 'protect') && enemies.length === 0) win('The enemy force is routed.');
  if (battle.result) battle.bannerT = 0;
  return battle.result;
}

export function goalStates(battle) {
  const map = battle.map;
  const players = alive(battle, 'player');
  const nobodyFell = battle.units.filter((u) => u.side === 'player').every((u) => !u.fallen);
  const village = battle.villagesTaken.size > 0;
  return map.goals.map((text) => {
    let done = false;
    if (/Rout|Defeat Warlord|Seize|Survive/.test(text)) done = !!(battle.result && battle.result.win);
    else if (/village/i.test(text)) done = village;
    else if (/turns or fewer/.test(text)) done = battle.turn <= map.turnBonus;
    else if (/Nobody falls/.test(text)) done = nobodyFell;
    else if (/caravan/i.test(text)) done = alive(battle, 'caravan').length > 0;
    else if (/fort tile/.test(text)) done = players.some((p) => map.rows[p.y][p.x] === 'T');
    else if (/Defeat 6/.test(text)) done = battle.kills >= 6;
    return { text, done };
  });
}

// One enemy activation: choose the stop + target with the best expected outcome.
// Bosses hold position until a player is in reach; wagons are worth attacking.
export function planEnemy(battle, enemy, mods) {
  const stops = [...movementRange(battle, enemy).values()];
  let best = null;
  for (const s of stops) {
    const probe = { ...enemy, x: s.x, y: s.y };
    for (const t of targetsInRange(battle, enemy, s.x, s.y)) {
      const f = forecast(battle, probe, t, mods);
      let score = f.dmg * f.hit / 100 + (f.kill ? 40 : 0) + (t.side === 'caravan' ? 14 : 0);
      score += (t.maxHp - t.hp) * 0.15;
      if (f.counter) score -= f.counter.dmg * f.counter.hit / 100 * 0.7;
      score += tileAt(battle, s.x, s.y).def * 1.5 + tileAt(battle, s.x, s.y).avo / 25;
      if (!best || score > best.score) best = { stop: s, target: t, score };
    }
  }
  if (best) return best;
  if (enemy.boss) return { stop: { x: enemy.x, y: enemy.y, tiles: 0 }, target: null, score: 0 };
  // No attack available: advance toward the nearest player (or wagon on protect maps).
  const prey = alive(battle, 'player').concat(battle.map.objective === 'protect' ? alive(battle, 'caravan') : []);
  let bestStop = { x: enemy.x, y: enemy.y, tiles: 0 }, bestScore = -1e9;
  for (const s of stops) {
    const nearest = Math.min(...prey.map((p) => Math.abs(p.x - s.x) + Math.abs(p.y - s.y)));
    const score = -nearest * 10 + tileAt(battle, s.x, s.y).def * 2 + tileAt(battle, s.x, s.y).avo / 20;
    if (score > bestScore) { bestScore = score; bestStop = s; }
  }
  return { stop: bestStop, target: null, score: 0 };
}

export function startPlayerPhase(battle, campaign) {
  battle.turn++;
  battle.phase = 'player';
  for (const u of battle.units) {
    u.acted = u.side !== 'player';
    if (u.cd > 0) u.cd--;
    u.shieldWall = false; u.smoked = false; u.movedTiles = 0;
    if (!u.fallen && u.hp > 0) {
      const t = tileAt(battle, u.x, u.y);
      if (t.heal && u.hp < u.maxHp) {
        u.hp = Math.min(u.maxHp, u.hp + t.heal);
        battle.floaters.push({ x: u.x, y: u.y, text: '+' + t.heal, color: '#7fc65c', t: 0 });
      }
    }
  }
  for (const [turn, kind, x, y] of battle.map.reinforcements || []) {
    if (turn === battle.turn && !unitAt(battle, x, y)) {
      battle.units.push(makeEnemyUnit(kind, x, y, battle.mapIndex));
      battle.log.unshift('Reinforcements arrive from the south!');
      battle.banner = 'REINFORCEMENTS'; battle.bannerT = 0;
    }
  }
  battle.banner = battle.banner === 'REINFORCEMENTS' ? battle.banner : 'PLAYER PHASE — TURN ' + battle.turn;
  battle.bannerT = 0;
  battle.danger = dangerZone(battle);
  checkEnd(battle, campaign);
}

export function turnOrder(battle) {
  return battle.units
    .filter((u) => !u.fallen && u.hp > 0 && u.side !== 'caravan')
    .sort((a, b) => (a.acted - b.acted) || (b.spd - a.spd));
}
