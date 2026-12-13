// config.js — one job: every number and name the game is tuned by.
// Terrain, unit classes, the six campaign maps, shop stock and palette.
export const VIEW_W = 1280, VIEW_H = 720;
export const BOARD_X = 16, BOARD_Y = 64, TILE = 60, COLS = 13, ROWS = 10;
export const PANEL_X = 812;

export const PALETTE = {
  ink: '#1c1712', parchment: '#f0dfba', parchmentDim: '#cdb586',
  panel: '#2a2118', panelEdge: '#8a6b3d', brass: '#d9a441', ember: '#e2603a',
  player: '#3f7fbf', playerDark: '#27557f', enemy: '#b23a2e', enemyDark: '#77231b',
  move: 'rgba(84,160,255,0.45)', danger: 'rgba(226,60,44,0.22)',
  good: '#7fc65c', bad: '#e2603a', text: '#f5ead2', muted: '#b8a888',
};

// cost: movement points to enter; def/avo: combat bonuses for the unit standing there.
export const TERRAIN = {
  '.': { name: 'Plain',    cost: 1, def: 0, avo: 0,  color: '#8fa653', color2: '#7d9448' },
  'R': { name: 'Road',     cost: 1, def: 0, avo: 0,  color: '#c2a06b', color2: '#b08d55' },
  'F': { name: 'Forest',   cost: 2, def: 1, avo: 20, color: '#4a7038', color2: '#3c5e2e' },
  'H': { name: 'Hill',     cost: 2, def: 1, avo: 10, color: '#a8895a', color2: '#93754c', rangeBonus: 1 },
  'T': { name: 'Fort',     cost: 1, def: 2, avo: 15, color: '#9a938a', color2: '#7e786f', heal: 4 },
  'V': { name: 'Village',  cost: 1, def: 1, avo: 10, color: '#b59a68', color2: '#a08654', gold: 120 },
  'B': { name: 'Bridge',   cost: 1, def: 0, avo: 0,  color: '#a97c50', color2: '#8f683f' },
  'W': { name: 'River',    cost: 99, def: 0, avo: 0, color: '#3d6f96', color2: '#335e80' },
  'M': { name: 'Mountain', cost: 99, def: 0, avo: 0, color: '#6e6258', color2: '#584e45' },
};

// Six player classes. range is [min, max] in tiles; ability has a cooldown in turns.
export const CLASSES = {
  knight:  { label: 'Knight',   hp: 30, atk: 10, def: 7, spd: 5,  move: 4, range: [1, 1], weapon: 'Oathblade',
             ability: { name: 'Shield Wall', cd: 3, text: 'Self +6 DEF, taunts adjacent foes' } },
  archer:  { label: 'Archer',   hp: 21, atk: 9,  def: 3, spd: 8,  move: 5, range: [2, 3], weapon: 'Yew Longbow',
             ability: { name: 'Volley', cd: 3, text: 'Hit a 2x2 area at range 2-4 for 70%' } },
  mage:    { label: 'Mage',     hp: 19, atk: 12, def: 2, spd: 6,  move: 4, range: [1, 2], weapon: 'Ember Tome',
             ability: { name: 'Ember Nova', cd: 4, text: 'Blast a cross at range 1-2, ignores DEF' } },
  cleric:  { label: 'Cleric',   hp: 22, atk: 7,  def: 4, spd: 7,  move: 5, range: [1, 2], weapon: 'Dawn Mace',
             ability: { name: 'Mend', cd: 2, text: 'Heal an ally in range 3 for 14 HP' } },
  cavalier:{ label: 'Cavalier', hp: 26, atk: 10, def: 5, spd: 9,  move: 7, range: [1, 1], weapon: 'Ash Lance',
             ability: { name: 'Charge', cd: 3, text: '+1 dmg per tile moved this turn' } },
  rogue:   { label: 'Rogue',    hp: 22, atk: 9,  def: 3, spd: 11, move: 6, range: [1, 1], weapon: 'Twin Fangs',
             ability: { name: 'Smoke Veil', cd: 3, text: 'Untargetable until next turn, +30 crit' } },
};

// Enemy kinds reuse the class silhouettes with their own stats and names.
export const ENEMY_KINDS = {
  raider:   { label: 'Raider',   cls: 'knight',   hp: 24, atk: 9,  def: 4, spd: 6,  move: 4, range: [1, 1], xp: 30, gold: 40 },
  crossbow: { label: 'Crossbow', cls: 'archer',   hp: 18, atk: 9,  def: 2, spd: 5,  move: 4, range: [2, 3], xp: 34, gold: 55 },
  hexer:    { label: 'Hexer',    cls: 'mage',     hp: 17, atk: 11, def: 1, spd: 6,  move: 4, range: [1, 2], xp: 40, gold: 70 },
  brute:    { label: 'Brute',    cls: 'knight',   hp: 38, atk: 12, def: 6, spd: 3,  move: 3, range: [1, 1], xp: 55, gold: 90 },
  wraith:   { label: 'Wraith',   cls: 'rogue',    hp: 20, atk: 11, def: 2, spd: 12, move: 6, range: [1, 1], xp: 60, gold: 110 },
  lancer:   { label: 'Lancer',   cls: 'cavalier', hp: 24, atk: 10, def: 4, spd: 9,  move: 7, range: [1, 1], xp: 48, gold: 80 },
  warlord:  { label: 'Warlord',  cls: 'knight',   hp: 52, atk: 14, def: 8, spd: 7,  move: 4, range: [1, 2], xp: 200, gold: 500, boss: true },
};

export const SQUAD = [
  { name: 'Maren', cls: 'knight' },   { name: 'Tobin', cls: 'archer' },
  { name: 'Sable', cls: 'mage' },     { name: 'Iona', cls: 'cleric' },
  { name: 'Rook', cls: 'cavalier' },  { name: 'Vesper', cls: 'rogue' },
];

// Six numbered battles. Rows are 13 wide, 10 tall. spawns: player start tiles.
// foes: [kind, x, y]. objective kinds: rout | boss | seize | survive | protect.
export const MAPS = [
  {
    numeral: 'I', name: 'Ashford Crossing', objective: 'rout', turnBonus: 7,
    brief: 'Raiders hold the bridge toll. Rout them and reopen the road.',
    rows: [
      '....F...W....', '..F.....W..F.', '.....R..W....', '.F...R..B..T.',
      '.....R..W....', '..V..R..W.F..', '.....R..W....', '.F...R..B....',
      '.....R..W..F.', '....F...W....',
    ],
    spawns: [[1, 4], [1, 3], [0, 5], [1, 6], [0, 4], [2, 5]],
    foes: [['raider', 9, 3], ['raider', 10, 5], ['crossbow', 11, 2], ['raider', 9, 7], ['hexer', 11, 6], ['raider', 10, 8]],
    goals: ['Rout every raider', 'Visit the village (+120 gold)', 'Finish in 7 turns or fewer', 'Nobody falls'],
    dialog: 'MAREN — "Bridge toll, my foot. Standard up. We take the crossing back."',
  },
  {
    numeral: 'II', name: 'The Pinewood Ambush', objective: 'rout', turnBonus: 8,
    brief: 'Hexers in the treeline. Forest cover is worth 20 avoid — use it.',
    rows: [
      '.FF...F...FF.', '.F..F....F...', '....FF..F..F.', '..F....HH....',
      '.F..V..HH..F.', '....F......F.', '.FF....F..T..', '...F..FF.....',
      '.F.....F..FF.', '..FF......F..',
    ],
    spawns: [[1, 8], [2, 9], [1, 9], [0, 8], [2, 8], [0, 9]],
    foes: [['hexer', 6, 2], ['raider', 5, 4], ['crossbow', 9, 1], ['hexer', 10, 4], ['raider', 8, 6], ['wraith', 7, 0], ['crossbow', 11, 7]],
    goals: ['Rout the ambush', 'Visit the village (+120 gold)', 'Finish in 8 turns or fewer', 'Nobody falls'],
    dialog: 'VESPER — "Birds stopped. Treeline is breathing. Shields toward the pines."',
  },
  {
    numeral: 'III', name: 'Fort Emberfall', objective: 'seize', turnBonus: 9,
    brief: 'Seize the fort gate. The garrison captain holds the yard.',
    rows: [
      '.....MMM.....', '..F..MMM..F..', '.....MMM.....', '.HH...R...HH.',
      '.HH..RRR..F..', '....RTTTR....', '..F.RTTT.....', '....RRRRR..V.',
      '.F....R....F.', '......R......',
    ],
    spawns: [[5, 9], [4, 9], [6, 9], [5, 8], [3, 9], [7, 9]],
    foes: [['raider', 5, 5], ['raider', 7, 5], ['crossbow', 4, 3], ['crossbow', 8, 3], ['brute', 6, 5], ['hexer', 6, 2], ['lancer', 9, 7], ['raider', 3, 6]],
    goals: ['Seize the fort (stand on a fort tile)', 'Visit the village (+120 gold)', 'Finish in 9 turns or fewer', 'Nobody falls'],
    dialog: 'TOBIN — "Fort yard, crossbows on the hills. Give me a hill and I answer them."',
  },
  {
    numeral: 'IV', name: 'The Caravan Road', objective: 'protect', turnBonus: 8,
    brief: 'Escort the grain caravan east. If the wagons burn, the valley starves.',
    rows: [
      '....F....F...', '..F......F...', '.....HH......', '.F...HH...F..',
      'RRRRRRRRRRRRR', '.....FF......', '..V..FF...F..', '....F....HH..',
      '.F.......HH..', '...F....F....',
    ],
    spawns: [[1, 3], [1, 5], [0, 4], [2, 4], [0, 3], [2, 5]],
    caravan: [[1, 4], [2, 4]],
    foes: [['lancer', 9, 2], ['lancer', 10, 6], ['raider', 8, 4], ['crossbow', 11, 3], ['hexer', 11, 5], ['wraith', 7, 7], ['raider', 10, 1], ['brute', 12, 4]],
    goals: ['Rout the raiders — caravan must survive', 'Visit the village (+120 gold)', 'Finish in 8 turns or fewer', 'Nobody falls'],
    dialog: 'IONA — "Wagons in the middle, blades on the outside. Nobody touches the grain."',
  },
  {
    numeral: 'V', name: 'Widow’s Stair', objective: 'survive', surviveTurns: 6, turnBonus: 6,
    brief: 'Hold the stair for 6 turns while the beacon is lit. They will keep coming.',
    rows: [
      'MMM..T..MMMMM', 'MM....R...MMM', 'M..F..R..F..M', '....H.R.H....',
      '.F..H.R.H..F.', '....H.R.H....', '..F...R...F..', '.HH...R...HH.',
      '......R......', '..F...R...F..',
    ],
    spawns: [[5, 3], [4, 4], [7, 4], [6, 3], [5, 5], [7, 3]],
    foes: [['raider', 6, 8], ['lancer', 4, 9], ['lancer', 8, 9], ['crossbow', 3, 7], ['crossbow', 9, 7], ['hexer', 6, 9], ['wraith', 2, 5], ['brute', 6, 7]],
    reinforcements: [[3, 'raider', 6, 9], [3, 'wraith', 10, 5], [5, 'brute', 6, 9], [5, 'hexer', 2, 9]],
    goals: ['Survive 6 turns — beacon lit', 'Hold the fort tile at the end', 'Nobody falls', 'Defeat 6+ enemies'],
    dialog: 'SABLE — "Six turns of beacon oil. Stand on the stair and be the wall."',
  },
  {
    numeral: 'VI', name: 'The Warlord’s Pyre', objective: 'boss', turnBonus: 10,
    brief: 'Warlord Cindervane burns the standard-hall. End him.',
    rows: [
      '..F..TTT..F..', '.....TTT.....', '.HH..R.R..HH.', '.HH..R.R..HH.',
      '.....RRR.....', '..F..R.R..F..', '....F...F....', '.V....R....V.',
      '......R......', '..F...R...F..',
    ],
    spawns: [[5, 9], [4, 9], [6, 9], [5, 8], [3, 8], [7, 8]],
    foes: [['warlord', 6, 1], ['brute', 5, 3], ['brute', 7, 3], ['hexer', 4, 1], ['hexer', 8, 1], ['crossbow', 2, 3], ['crossbow', 10, 3], ['wraith', 3, 5], ['wraith', 9, 5]],
    goals: ['Defeat Warlord Cindervane', 'Visit a village (+120 gold)', 'Finish in 10 turns or fewer', 'Nobody falls'],
    dialog: 'CINDERVANE — "Come and take your little flag, ember-children."',
  },
];

export const SHOP = [
  { id: 'whetstone', name: 'Whetstones', price: 180, text: 'Squad weapons +1 ATK (permanent)', max: 3 },
  { id: 'plate', name: 'Reinforced Plate', price: 180, text: 'Squad armour +1 DEF (permanent)', max: 3 },
  { id: 'boots', name: 'Marching Boots', price: 220, text: 'Squad +1 MOVE (permanent)', max: 2 },
  { id: 'banner', name: 'War Banner', price: 160, text: 'Squad +10 hit, +5 crit (permanent)', max: 2 },
  { id: 'tonic', name: 'Field Tonics x3', price: 90, text: '+3 tonics (heal 12 HP, use in battle)', max: 9 },
  { id: 'revive', name: 'Phoenix Draught', price: 300, text: 'Revive one fallen ally at half HP', max: 9 },
];

export const DECISIONS = [
  { title: 'The toll chest', a: ['Return it to Ashford', '+1 morale: squad +5 hit next map, no gold'],
    b: ['Keep the toll', '+260 gold, village prices feel it'] },
  { title: 'Prisoners in the pines', a: ['Let them go', 'They mark a cache: +1 tonic, +40 gold'],
    b: ['Ransom them', '+220 gold, morale -1'] },
  { title: 'The fort stores', a: ['Feed the garrison town', '+1 morale, heal squad fully'],
    b: ['Strip the stores', '+300 gold, squad starts next map at -4 HP'] },
  { title: 'A wagon of grain', a: ['Send it to the valley', '+1 morale: +5 crit next map'],
    b: ['Sell it on the road', '+280 gold'] },
  { title: 'Beacon oil', a: ['Burn it bright', 'Next map: enemies -10 hit'],
    b: ['Sell the surplus', '+240 gold'] },
];
