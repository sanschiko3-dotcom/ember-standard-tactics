// shots.js — one job: deterministic screenshot scenes built through the real rules.
// Each scene is a real mid-campaign state: real units, real overlays, real forecasts.
import { DECISIONS } from './config.js';
import {
  startBattle, newCampaign, movementRange, forecast, dangerZone, key,
} from './engine.js';

function seasonedCampaign(mapIndex) {
  const campaign = newCampaign(20261213);
  campaign.mapIndex = mapIndex;
  campaign.gold = 640; campaign.tonics = 4; campaign.morale = 1;
  campaign.mods = { atk: 1, def: 1, move: 0, hit: 10, crit: 5 };
  campaign.shopOwned = { whetstone: 1, plate: 1, banner: 1 };
  campaign.cleared = Array.from({ length: mapIndex }, (_, i) => i);
  campaign.roster.forEach((spec, i) => { spec.level = 3 + (i % 3); spec.xp = 40 + i * 9; spec.hpBonus = 6; });
  return campaign;
}

function place(battle, name, x, y, hpFrac = 1) {
  const u = battle.units.find((unit) => unit.name === name);
  if (u) { u.x = x; u.y = y; u.hp = Math.max(1, Math.round(u.maxHp * hpFrac)); }
  return u;
}

// Cover: Battle III, archer on a hill with movement overlay + forecast vs a crossbowman.
export function shotBattle() {
  const campaign = seasonedCampaign(2);
  const battle = startBattle(campaign, 2, 777);
  battle.turn = 4;
  place(battle, 'Maren', 5, 6, 0.82); place(battle, 'Tobin', 4, 4, 1);
  place(battle, 'Sable', 6, 7, 0.9); place(battle, 'Iona', 5, 8, 1);
  place(battle, 'Rook', 8, 7, 0.74); place(battle, 'Vesper', 3, 5, 0.88);
  const foes = battle.units.filter((u) => u.side === 'enemy');
  const spots = [[5, 5, 0.7], [7, 5, 0.85], [4, 2, 0.62], [8, 3, 1], [6, 5, 0.55], [6, 2, 0.8], [9, 6, 0.9], [3, 6, 0.45]];
  foes.forEach((f, i) => { if (spots[i]) { f.x = spots[i][0]; f.y = spots[i][1]; f.hp = Math.round(f.maxHp * spots[i][2]); } });
  battle.villagesTaken.add(key(11, 7));
  battle.goldEarned = 285; battle.kills = 2;
  const tobin = battle.units.find((u) => u.name === 'Tobin');
  const target = foes[2]; // crossbowman uphill
  battle.selectedId = tobin.id;
  battle.mode = 'target';
  battle.moveTiles = movementRange(battle, tobin);
  battle.targets = [target, foes[0]];
  battle.cursor = { x: target.x, y: target.y };
  battle.forecast = { attacker: tobin, defender: target, ...forecast(battle, tobin, target, campaign.mods) };
  battle.dialog = 'TOBIN — "Hill is mine, crossbow is in range. Forecast says it drops."';
  battle.log = ['Vesper hits Raider for 11 (critical!).', 'Maren holds the road — Shield Wall up.', 'Village of Emberfall gives 120 gold.'];
  battle.danger = dangerZone(battle);
  return { screen: 'battle', campaign, battle, showDanger: false, hint: 'Blue = movement · Red corners = targets · Forecast before you commit · D danger zone · E end turn' };
}

// Camp: armory, squad, and a two-option decision with explicit costs.
export function shotCamp() {
  const campaign = seasonedCampaign(3);
  campaign.gold = 780;
  const decision = { ...DECISIONS[2], done: false };
  return { screen: 'camp', campaign, battle: null, decision };
}

// Campaign road: six numbered battles, three cleared, squad strip.
export function shotCampaign() {
  const campaign = seasonedCampaign(3);
  return { screen: 'campaign', campaign, battle: null };
}

// Boss: Battle VI, mage Ember Nova cross preview over Cindervane, danger zone on.
export function shotBoss() {
  const campaign = seasonedCampaign(5);
  campaign.roster.forEach((spec) => { spec.level = 6; spec.hpBonus = 12; });
  const battle = startBattle(campaign, 5, 4242);
  battle.turn = 6;
  place(battle, 'Maren', 6, 4, 0.68); place(battle, 'Tobin', 3, 4, 0.9);
  place(battle, 'Sable', 6, 3, 0.84); place(battle, 'Iona', 5, 5, 1);
  place(battle, 'Rook', 8, 5, 0.77); place(battle, 'Vesper', 4, 3, 0.62);
  const boss = battle.units.find((u) => u.boss);
  boss.x = 6; boss.y = 1; boss.hp = 31;
  const foes = battle.units.filter((u) => u.side === 'enemy' && !u.boss);
  const spots = [[5, 2, 0.6], [7, 2, 0.75], [4, 1, 0.8], [8, 1, 0.65], [2, 3, 0.9], [10, 3, 0.85], [3, 5, 0.5], [9, 5, 0.7]];
  foes.forEach((f, i) => { if (spots[i]) { f.x = spots[i][0]; f.y = spots[i][1]; f.hp = Math.round(f.maxHp * spots[i][2]); } });
  battle.goldEarned = 460; battle.kills = 3;
  const sable = battle.units.find((u) => u.name === 'Sable');
  battle.selectedId = sable.id;
  battle.mode = 'abilityTarget';
  battle.moveTiles = movementRange(battle, sable);
  battle.targets = [boss];
  battle.cursor = { x: boss.x, y: boss.y };
  battle.forecast = {
    attacker: sable, defender: boss,
    ...forecast(battle, sable, boss, campaign.mods, { ignoreDef: true, noCounter: true }),
  };
  battle.dialog = 'SABLE — "Nova ignores his plate. Stand clear of the cross, Maren."';
  battle.log = ['Cindervane hits Maren for 9.', 'Rook charges Lancer for 14.', 'Iona mends Vesper for 14 HP.'];
  battle.danger = dangerZone(battle);
  const abilityTiles = [[6, 1], [5, 1], [7, 1], [6, 0], [6, 2]];
  return {
    screen: 'battle', campaign, battle, showDanger: true, abilityTiles,
    hint: 'EMBER NOVA preview — orange cross, ignores DEF · Red wash = enemy danger zone · Forecast before you commit',
  };
}

export const SHOTS = { battle: shotBattle, camp: shotCamp, campaign: shotCampaign, boss: shotBoss };
