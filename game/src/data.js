// data.js — every number that defines Emberfall Tactics: terrain, unit
// classes, abilities and the three campaign battles. Rules live in
// engine.js; this file is only the roster and the maps.

export const COLS = 11;
export const ROWS = 8;

// Terrain: move = movement points to enter (99 = impassable),
// def = damage soaked, avoid = hit-chance penalty for attackers,
// heal = HP restored at the start of the unit's turn, height for range.
export const TERRAIN = {
  '.': { name: 'Ashen Plain', move: 1, def: 0, avoid: 0, heal: 0, height: 0 },
  R: { name: 'Old Road', move: 1, def: 0, avoid: 0, heal: 0, height: 0 },
  F: { name: 'Thornwood', move: 2, def: 2, avoid: 20, heal: 0, height: 0 },
  H: { name: 'High Hill', move: 2, def: 1, avoid: 10, heal: 0, height: 1 },
  T: { name: 'Watch Fort', move: 1, def: 3, avoid: 15, heal: 4, height: 0 },
  W: { name: 'Ember River', move: 99, def: 0, avoid: 0, heal: 0, height: 0 },
  M: { name: 'Cinder Peak', move: 99, def: 0, avoid: 0, heal: 0, height: 2 },
};

// Unit classes. range is [min, max] in Manhattan tiles. speed sets the
// initiative order each round. ability is the named special move.
export const CLASSES = {
  knight: {
    title: 'Knight', hp: 38, atk: 12, def: 6, move: 4, range: [1, 1], speed: 6,
    hit: 92, crit: 8, weapon: 'sword',
    ability: { name: 'Shield Slam', cd: 3, kind: 'stun', power: 2, range: [1, 1],
      text: 'Strike for +2 and STUN: the foe skips its next turn.' },
    blurb: 'Armoured anchor. Holds the ford so others can shoot.',
  },
  archer: {
    title: 'Archer', hp: 26, atk: 11, def: 3, move: 5, range: [2, 3], speed: 9,
    hit: 88, crit: 15, weapon: 'bow',
    ability: { name: 'Arrow Volley', cd: 3, kind: 'aoe', power: 0.65, range: [2, 3],
      text: 'Rain arrows on a tile and its neighbours for 65% damage.' },
    blurb: 'Longbow from the treeline. Deadly on high ground.',
  },
  mage: {
    title: 'Ember Mage', hp: 24, atk: 14, def: 2, move: 4, range: [1, 2], speed: 7,
    hit: 86, crit: 10, weapon: 'staff',
    ability: { name: 'Fireball', cd: 3, kind: 'aoe-burn', power: 0.8, range: [2, 3],
      text: 'Blast a cross of tiles for 80% and BURN for 3 a turn.' },
    blurb: 'Glass cannon. Fire ignores the courage of crowds.',
  },
  cleric: {
    title: 'Cleric', hp: 28, atk: 9, def: 4, move: 5, range: [1, 2], speed: 8,
    hit: 90, crit: 5, weapon: 'mace',
    ability: { name: 'Mend', cd: 2, kind: 'heal', power: 13, range: [0, 2],
      text: 'Restore 13 HP to an ally in reach (or herself).' },
    blurb: 'Keeps the line standing. Smite is not a suggestion.',
  },
  cavalry: {
    title: 'Cavalry', hp: 33, atk: 13, def: 5, move: 7, range: [1, 1], speed: 10,
    hit: 90, crit: 12, weapon: 'lance',
    ability: { name: 'Lance Rush', cd: 2, kind: 'strike', power: 4, range: [1, 1],
      text: 'A couched-lance blow for +4 damage.' },
    blurb: 'Seven tiles of bad news. +4 damage after a long charge.',
  },
  brute: {
    title: 'Ash Brute', hp: 32, atk: 10, def: 4, move: 4, range: [1, 1], speed: 5,
    hit: 84, crit: 10, weapon: 'axe',
    ability: { name: 'Cleave', cd: 3, kind: 'strike', power: 3, range: [1, 1], text: 'Heavy axe swing, +3.' },
    blurb: 'All shoulders and grievances.',
  },
  wolf: {
    title: 'Cinder Wolf', hp: 18, atk: 8, def: 2, move: 7, range: [1, 1], speed: 11,
    hit: 90, crit: 18, weapon: 'fang',
    ability: { name: 'Savage Bite', cd: 2, kind: 'strike', power: 3, range: [1, 1], text: 'Tearing bite, +3.' },
    blurb: 'Fast, hungry, and already behind you.',
  },
  cultist: {
    title: 'Cultist', hp: 20, atk: 9, def: 3, move: 5, range: [1, 2], speed: 8,
    hit: 87, crit: 12, weapon: 'dagger',
    ability: { name: 'Hex Bolt', cd: 3, kind: 'strike', power: 3, range: [1, 3], text: 'A bolt of spite, +3, range 3.' },
    blurb: 'Chants first, stabs second, apologises never.',
  },
  shaman: {
    title: 'Shaman', hp: 21, atk: 8, def: 3, move: 4, range: [1, 2], speed: 7,
    hit: 86, crit: 6, weapon: 'totem',
    ability: { name: 'Dark Mend', cd: 2, kind: 'heal', power: 8, range: [0, 2], text: 'Restore 8 HP to an ally.' },
    blurb: 'The reason the brutes keep getting back up.',
  },
  warlord: {
    title: 'Warlord Vex', hp: 44, atk: 12, def: 7, move: 5, range: [1, 1], speed: 8,
    hit: 90, crit: 14, weapon: 'greatsword',
    ability: { name: 'Executioner', cd: 3, kind: 'strike', power: 5, range: [1, 1], text: 'A finishing arc, +5.' },
    blurb: 'He burned the ford. End him on the throne steps.',
  },
};

export const HEROES = [
  { cls: 'knight', name: 'Ser Brann' },
  { cls: 'archer', name: 'Wren' },
  { cls: 'mage', name: 'Pyra' },
  { cls: 'cleric', name: 'Sister Lio' },
  { cls: 'cavalry', name: 'Dain' },
];

// Three battles. Map rows are terrain strings; spawns are [class, x, y].
export const BATTLES = [
  {
    name: 'Battle I — The Ashen Ford',
    objective: 'Defeat every raider holding the ford.',
    map: [
      '..F..W..F..',
      '.F...W...F.',
      '...H.W.H...',
      '..RRRRRRR..',
      '.F...W...F.',
      '...H.W.H.T.',
      '..F..W..F..',
      '.....W.....',
    ],
    heroes: [[1, 3], [0, 2], [0, 5], [1, 6], [2, 4]],
    foes: [
      ['brute', 8, 3], ['wolf', 9, 2], ['wolf', 9, 5],
      ['cultist', 10, 4], ['shaman', 10, 1], ['brute', 8, 6],
    ],
  },
  {
    name: 'Battle II — Thornwood Ruins',
    objective: 'Clear the ruins. Forts heal whoever holds them.',
    map: [
      '.FF..T..FF.',
      '.F..FFF..F.',
      '..F.....F..',
      'H...MMM...H',
      '....M.M....',
      '..F.....F..',
      '.F..FFF..F.',
      '.FF..T..FF.',
    ],
    heroes: [[4, 6], [3, 7], [5, 7], [6, 7], [7, 6]],
    foes: [
      ['wolf', 1, 1], ['cultist', 5, 0], ['brute', 3, 2], ['brute', 7, 2],
      ['shaman', 5, 1], ['wolf', 9, 1], ['cultist', 2, 5], ['wolf', 8, 5],
    ],
  },
  {
    name: 'Battle III — The Ember Throne',
    objective: 'Bring down Warlord Vex and his guard.',
    map: [
      '....TTT....',
      '..H..T..H..',
      '.F.......F.',
      '...FF.FF...',
      '.H...W...H.',
      '....WWW....',
      '..F..R..F..',
      '.....R.....',
    ],
    heroes: [[4, 7], [3, 6], [5, 6], [6, 7], [2, 7]],
    foes: [
      ['warlord', 5, 0], ['brute', 4, 1], ['brute', 6, 1], ['shaman', 5, 2],
      ['cultist', 2, 2], ['cultist', 8, 2], ['wolf', 1, 4], ['wolf', 9, 4],
    ],
  },
];

export const BOONS = [
  { id: 'might', name: 'Might of Embers', text: '+2 Attack for every hero, forever.' },
  { id: 'vitality', name: 'Oath of Vigour', text: '+7 Max HP and full heal for every hero.' },
  { id: 'swift', name: 'Windrider Boots', text: '+1 Move for every hero, forever.' },
];
