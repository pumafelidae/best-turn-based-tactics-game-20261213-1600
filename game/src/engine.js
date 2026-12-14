// engine.js — the rules of Emberfall Tactics as pure functions:
// movement reach, damage previews with terrain and flanking, counter
// attacks, area shapes and the enemy AI's plan. main.js owns the state;
// everything here only reads it, so a preview can never lie to the player.

import { COLS, ROWS, TERRAIN, CLASSES } from './data.js';

export const key = (x, y) => x + ',' + y;
export const inBoard = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const manhattan = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export function terrainAt(battle, x, y) {
  return TERRAIN[battle.map[y][x]];
}

export function unitAt(units, x, y) {
  return units.find(u => u.hp > 0 && u.x === x && u.y === y) || null;
}

// Dijkstra over terrain costs. Enemies block passage; allies may be passed
// through but not stopped on. Returns Map key -> {x, y, cost, path}.
export function reachableTiles(battle, units, unit) {
  const start = key(unit.x, unit.y);
  const best = new Map([[start, { x: unit.x, y: unit.y, cost: 0, path: [] }]]);
  const queue = [{ x: unit.x, y: unit.y, cost: 0, path: [] }];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    if (cur.cost > best.get(key(cur.x, cur.y)).cost) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inBoard(nx, ny)) continue;
      const terr = terrainAt(battle, nx, ny);
      if (terr.move >= 99) continue;
      const occupant = unitAt(units, nx, ny);
      if (occupant && occupant.side !== unit.side) continue;
      const cost = cur.cost + terr.move;
      if (cost > unit.move) continue;
      const k = key(nx, ny);
      if (!best.has(k) || cost < best.get(k).cost) {
        const node = { x: nx, y: ny, cost, path: [...cur.path, { x: nx, y: ny }] };
        best.set(k, node);
        queue.push(node);
      }
    }
  }
  // Cannot end on an occupied tile (except staying put).
  for (const [k, node] of [...best]) {
    const occupant = unitAt(units, node.x, node.y);
    if (occupant && occupant !== unit) best.delete(k);
  }
  return best;
}

export function tilesInRange(unit, range, from = unit) {
  const tiles = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const d = Math.abs(x - from.x) + Math.abs(y - from.y);
    if (d >= range[0] && d <= range[1]) tiles.push({ x, y });
  }
  return tiles;
}

// A hill stretches a ranged weapon by one tile; melee never stretches.
export function effectiveRange(battle, unit, range = CLASSES[unit.cls].range) {
  const high = terrainAt(battle, unit.x, unit.y).height > 0;
  return [range[0], range[1] + (high && range[1] > 1 ? 1 : 0)];
}

export function flankBonus(units, attacker, defender) {
  let allies = 0;
  for (const u of units) {
    if (u.hp <= 0 || u === attacker || u.side !== attacker.side) continue;
    if (manhattan(u, defender) === 1) allies++;
  }
  return Math.min(2, allies);
}

// The one damage formula, used by the preview, the strike and the AI.
// opts: {power} flat bonus, {scale} multiplier, {charge} cavalry bonus.
export function previewAttack(battle, units, attacker, defender, opts = {}) {
  const cls = CLASSES[attacker.cls];
  const defTerr = terrainAt(battle, defender.x, defender.y);
  const atkTerr = terrainAt(battle, attacker.x, attacker.y);
  const flank = flankBonus(units, attacker, defender);
  const heightEdge = atkTerr.height > defTerr.height ? 1 : 0;
  const charge = opts.charge ? 4 : 0;
  let dmg = attacker.atk + (opts.power || 0) + flank + heightEdge + charge
    - defender.def - defTerr.def;
  dmg = Math.max(1, Math.round(dmg * (opts.scale || 1)));
  const hit = Math.max(35, Math.min(99,
    cls.hit - defTerr.avoid + heightEdge * 10 + flank * 5));
  const critDmg = Math.round(dmg * 1.5);
  return {
    dmg, critDmg, hit, crit: cls.crit, flank, heightEdge, charge,
    kills: dmg >= defender.hp,
    expected: dmg * (hit / 100) * (1 + 0.5 * cls.crit / 100),
  };
}

export function canCounter(battle, defender, attacker) {
  if (defender.hp <= 0) return false;
  const range = effectiveRange(battle, defender);
  const d = manhattan(defender, attacker);
  return d >= range[0] && d <= range[1];
}

export function aoeTiles(center) {
  return [center,
    { x: center.x + 1, y: center.y }, { x: center.x - 1, y: center.y },
    { x: center.x, y: center.y + 1 }, { x: center.x, y: center.y - 1 },
  ].filter(t => inBoard(t.x, t.y));
}

// Enemy AI: score every reachable tile paired with every legal action
// (attack, ability, heal, or advance), take the best. Deterministic given
// the same board, which keeps screenshot states honest.
export function planEnemyTurn(battle, units, unit) {
  const foes = units.filter(u => u.hp > 0 && u.side !== unit.side);
  const allies = units.filter(u => u.hp > 0 && u.side === unit.side);
  const reach = reachableTiles(battle, units, unit);
  const ability = CLASSES[unit.cls].ability;
  const abilityReady = unit.cd <= 0;
  let best = null;

  const consider = (plan) => {
    if (!best || plan.score > best.score) best = plan;
  };

  for (const node of reach.values()) {
    const ghost = { ...unit, x: node.x, y: node.y };
    const terr = terrainAt(battle, node.x, node.y);
    const shelter = terr.def * 1.6 + terr.avoid * 0.04;
    const nearest = Math.min(...foes.map(f => manhattan(ghost, f)));

    // Advance toward the fight when nothing is in reach.
    consider({ kind: 'advance', to: node, score: 20 - nearest * 2.2 + shelter });

    const attacks = [{ kind: 'attack', range: effectiveRange(battle, ghost), opts: {} }];
    if (abilityReady && ability.kind !== 'heal') {
      attacks.push({
        kind: 'ability', range: effectiveRange(battle, ghost, ability.range),
        opts: ability.kind === 'aoe' || ability.kind === 'aoe-burn'
          ? { scale: ability.power } : { power: ability.power },
      });
    }
    for (const atk of attacks) {
      for (const foe of foes) {
        const d = manhattan(ghost, foe);
        if (d < atk.range[0] || d > atk.range[1]) continue;
        const prev = previewAttack(battle, units, ghost, foe, atk.opts);
        let score = prev.expected * 2 + shelter;
        if (prev.kills) score += 40;
        if (foe.cls === 'cleric' || foe.cls === 'mage') score += 6;
        if (canCounter(battle, foe, ghost)) {
          score -= previewAttack(battle, units, foe, ghost).expected * 0.8;
        }
        consider({ kind: atk.kind, to: node, target: foe, score });
      }
    }

    if (abilityReady && ability.kind === 'heal') {
      for (const ally of allies) {
        const missing = ally.maxHp - ally.hp;
        if (missing < 5) continue;
        const d = manhattan(ghost, ally);
        if (d < ability.range[0] || d > ability.range[1]) continue;
        consider({
          kind: 'heal', to: node, target: ally,
          score: Math.min(missing, ability.power) * 2.4 + shelter,
        });
      }
    }
  }
  return best;
}

export function initiativeOrder(units) {
  return units
    .filter(u => u.hp > 0)
    .sort((a, b) => (CLASSES[b.cls].speed - CLASSES[a.cls].speed)
      || (a.side === b.side ? a.id - b.id : a.side === 'hero' ? -1 : 1));
}
