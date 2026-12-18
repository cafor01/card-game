// The card pool: every card the player can hold, its rarity, type, energy cost, effect list and
// the sentence the card prints. Effects are plain data — combat.js resolves them — so the same
// card text and the same numbers drive the browser game and the Node balance simulator.
//
// Rarity sets the frame colour (common silver, rare azure, epic gold); type sets the art plate and
// the accent stripe (attack crimson, defense azure, skill emerald). Values are [base, upgraded].

export const TYPES = {
  attack: { label: 'Attack', accent: '#ff6f5e', deep: '#5c1417', glow: 'rgba(255,90,70,.55)' },
  defense: { label: 'Defense', accent: '#5fb0ff', deep: '#0d2a4d', glow: 'rgba(90,170,255,.55)' },
  skill: { label: 'Skill', accent: '#5fe08f', deep: '#0c3524', glow: 'rgba(90,230,150,.5)' },
};

export const RARITIES = {
  common: { label: 'Common', frame: '#9aa6b8', glow: 'rgba(150,166,190,.35)', weight: 60 },
  rare: { label: 'Rare', frame: '#5fb0ff', glow: 'rgba(95,176,255,.5)', weight: 30 },
  epic: { label: 'Epic', frame: '#ffcf5a', glow: 'rgba(255,207,90,.55)', weight: 10 },
};

/**
 * Every card definition. `effects(v)` reads the value array and returns the effect list, and
 * `text(v)` writes the same numbers as the line on the card, so a balance change edits one place.
 */
export const CARDS = [
  // ---------------------------------------------------------------- common
  {
    id: 'ember_strike', name: 'Ember Strike', type: 'attack', rarity: 'common', cost: 1, art: 'flame',
    vals: [6, 9], effects: (v) => [{ k: 'damage', v: v[0] }], text: (v) => `Deal ${v[0]} damage.`,
  },
  {
    id: 'twin_fang', name: 'Twin Fang', type: 'attack', rarity: 'common', cost: 1, art: 'fang',
    vals: [3, 4], effects: (v) => [{ k: 'hits', n: 2, v: v[0] }], text: (v) => `Deal ${v[0]} damage twice.`,
  },
  {
    id: 'shield_bash', name: 'Shield Bash', type: 'attack', rarity: 'common', cost: 1, art: 'shield',
    vals: [5, 7, 3, 5],
    effects: (v) => [{ k: 'damage', v: v[0] }, { k: 'block', v: v[1] }],
    text: (v) => `Deal ${v[0]} damage.\nGain ${v[1]} Block.`,
  },
  {
    id: 'cleave', name: 'Cleave', type: 'attack', rarity: 'common', cost: 1, art: 'sweep',
    vals: [4, 6], effects: (v) => [{ k: 'damage', v: v[0], aoe: true }], text: (v) => `Deal ${v[0]} damage\nto ALL enemies.`,
  },
  {
    id: 'guard', name: 'Guard', type: 'defense', rarity: 'common', cost: 1, art: 'shield',
    vals: [6, 9], effects: (v) => [{ k: 'block', v: v[0] }], text: (v) => `Gain ${v[0]} Block.`,
  },
  {
    id: 'bulwark', name: 'Bulwark', type: 'defense', rarity: 'common', cost: 2, art: 'wall',
    vals: [13, 17], effects: (v) => [{ k: 'block', v: v[0] }], text: (v) => `Gain ${v[0]} Block.`,
  },
  {
    id: 'sidestep', name: 'Sidestep', type: 'defense', rarity: 'common', cost: 1, art: 'wing',
    vals: [4, 6], effects: (v) => [{ k: 'block', v: v[0] }, { k: 'draw', v: 1 }],
    text: (v) => `Gain ${v[0]} Block.\nDraw 1 card.`,
  },
  {
    id: 'insight', name: 'Insight', type: 'skill', rarity: 'common', cost: 1, art: 'eye',
    vals: [2, 3], effects: (v) => [{ k: 'draw', v: v[0] }], text: (v) => `Draw ${v[0]} cards.`,
  },
  {
    id: 'mend', name: 'Mend', type: 'skill', rarity: 'common', cost: 1, art: 'leaf',
    vals: [7, 10], effects: (v) => [{ k: 'heal', v: v[0] }], text: (v) => `Heal ${v[0]} HP.`,
  },
  {
    id: 'flicker', name: 'Flicker', type: 'skill', rarity: 'common', cost: 0, art: 'spark', exhaust: true,
    vals: [1, 2], effects: (v) => [{ k: 'energy', v: 1 }, { k: 'draw', v: v[0] }],
    text: (v) => `Gain 1 Energy.\nDraw ${v[0]} card${v[0] === 1 ? '' : 's'}.\nExhaust.`,
  },
  {
    id: 'battle_trance', name: 'Battle Trance', type: 'skill', rarity: 'common', cost: 0, art: 'eye', exhaust: true,
    vals: [2, 3], effects: (v) => [{ k: 'draw', v: v[0] }, { k: 'loseHp', v: 1 }],
    text: (v) => `Draw ${v[0]} cards.\nLose 1 HP.\nExhaust.`,
  },

  // ---------------------------------------------------------------- rare
  {
    id: 'searing_brand', name: 'Searing Brand', type: 'attack', rarity: 'rare', cost: 1, art: 'flame',
    vals: [5, 7, 1, 2],
    effects: (v) => [{ k: 'damage', v: v[0] }, { k: 'status', name: 'vulnerable', v: v[1], target: 'enemy' }],
    text: (v) => `Deal ${v[0]} damage.\nApply ${v[1]} Vulnerable.`,
  },
  {
    id: 'venom_dirk', name: 'Venom Dirk', type: 'attack', rarity: 'rare', cost: 1, art: 'fang',
    vals: [3, 4, 3, 4],
    effects: (v) => [{ k: 'damage', v: v[0] }, { k: 'status', name: 'poison', v: v[1], target: 'enemy' }],
    text: (v) => `Deal ${v[0]} damage.\nApply ${v[1]} Poison.`,
  },
  {
    id: 'reapers_cut', name: "Reaper's Cut", type: 'attack', rarity: 'rare', cost: 2, art: 'scythe',
    vals: [8, 11, 4, 5],
    effects: (v) => [{ k: 'damage', v: v[0] }, { k: 'heal', v: v[1] }],
    text: (v) => `Deal ${v[0]} damage.\nHeal ${v[1]} HP.`,
  },
  {
    id: 'flurry', name: 'Flurry', type: 'attack', rarity: 'rare', cost: 1, art: 'blades',
    vals: [2, 3], effects: (v) => [{ k: 'hits', n: 4, v: v[0] }], text: (v) => `Deal ${v[0]} damage 4 times.`,
  },
  {
    id: 'frost_barrier', name: 'Frost Barrier', type: 'defense', rarity: 'rare', cost: 1, art: 'frost',
    vals: [5, 8, 1, 2],
    effects: (v) => [{ k: 'block', v: v[0] }, { k: 'status', name: 'weak', v: v[1], target: 'enemy' }],
    text: (v) => `Gain ${v[0]} Block.\nApply ${v[1]} Weak.`,
  },
  {
    id: 'war_cry', name: 'War Cry', type: 'skill', rarity: 'rare', cost: 1, art: 'horn',
    vals: [2, 3], effects: (v) => [{ k: 'strength', v: v[0] }], text: (v) => `Gain ${v[0]} Strength.`,
  },
  {
    id: 'smoke_bomb', name: 'Smoke Bomb', type: 'skill', rarity: 'rare', cost: 1, art: 'smoke', exhaust: true,
    vals: [2, 3], effects: (v) => [{ k: 'status', name: 'weak', v: v[0], target: 'allEnemies' }],
    text: (v) => `Apply ${v[0]} Weak\nto ALL enemies.\nExhaust.`,
  },
  {
    id: 'offering', name: 'Offering', type: 'skill', rarity: 'rare', cost: 0, art: 'blood', exhaust: true,
    vals: [5, 4],
    effects: (v) => [{ k: 'loseHp', v: v[0] }, { k: 'energy', v: 2 }, { k: 'draw', v: 1 }],
    text: (v) => `Lose ${v[0]} HP.\nGain 2 Energy.\nDraw 1 card.\nExhaust.`,
  },
  {
    id: 'purge', name: 'Purge', type: 'attack', rarity: 'rare', cost: 1, art: 'bolt',
    vals: [6, 8],
    effects: (v) => [{ k: 'removeBlock' }, { k: 'damage', v: v[0] }],
    text: (v) => `Remove all Block\nfrom the enemy.\nDeal ${v[0]} damage.`,
  },
  {
    id: 'rally', name: 'Rally', type: 'skill', rarity: 'rare', cost: 1, art: 'banner',
    vals: [4, 6, 1, 2],
    effects: (v) => [{ k: 'block', v: v[0] }, { k: 'strength', v: v[1] }],
    text: (v) => `Gain ${v[0]} Block\nand ${v[1]} Strength.`,
  },

  // ---------------------------------------------------------------- epic
  {
    id: 'meteor', name: 'Meteor', type: 'attack', rarity: 'epic', cost: 3, art: 'meteor',
    vals: [18, 24], effects: (v) => [{ k: 'damage', v: v[0], aoe: true }], text: (v) => `Deal ${v[0]} damage\nto ALL enemies.`,
  },
  {
    id: 'aegis', name: 'Aegis', type: 'defense', rarity: 'epic', cost: 2, art: 'aegis',
    vals: [10, 13, 3, 5],
    effects: (v) => [{ k: 'block', v: v[0] }, { k: 'thorns', v: v[1] }],
    text: (v) => `Gain ${v[0]} Block.\nGain ${v[1]} Thorns.`,
  },
  {
    id: 'soul_siphon', name: 'Soul Siphon', type: 'attack', rarity: 'epic', cost: 2, art: 'siphon', exhaust: true,
    vals: [7, 10],
    effects: (v) => [{ k: 'damage', v: v[0] }, { k: 'healFromDamage', ratio: 1 }],
    text: (v) => `Deal ${v[0]} damage.\nHeal for the\nunblocked damage.\nExhaust.`,
  },
  {
    id: 'ascend', name: 'Ascend', type: 'skill', rarity: 'epic', cost: 2, art: 'wings',
    vals: [3, 4, 6, 9],
    effects: (v) => [{ k: 'strength', v: v[0] }, { k: 'block', v: v[1] }],
    text: (v) => `Gain ${v[0]} Strength.\nGain ${v[1]} Block.`,
  },
  {
    id: 'time_warp', name: 'Time Warp', type: 'skill', rarity: 'epic', cost: 2, art: 'hourglass', exhaust: true,
    vals: [3, 4],
    effects: (v) => [{ k: 'draw', v: v[0] }, { k: 'energy', v: 1 }],
    text: (v) => `Draw ${v[0]} cards.\nGain 1 Energy.\nExhaust.`,
  },
  {
    id: 'blade_dance', name: 'Blade Dance', type: 'attack', rarity: 'epic', cost: 2, art: 'blades',
    vals: [5, 7, 5, 7],
    effects: (v) => [{ k: 'hits', n: 2, v: v[0] }, { k: 'block', v: v[1] }],
    text: (v) => `Deal ${v[0]} damage twice.\nGain ${v[1]} Block.`,
  },
  {
    id: 'execute', name: 'Execute', type: 'attack', rarity: 'epic', cost: 1, art: 'axe',
    vals: [6, 8, 14, 18],
    effects: (v) => [{ k: 'execute', v: v[0], bonus: v[1], threshold: 0.35 }],
    text: (v) => `Deal ${v[0]} damage.\nIf the enemy is\nbelow 35% HP,\ndeal ${v[0] + v[1]} instead.`,
  },
];

export const CARD_BY_ID = new Map(CARDS.map((card) => [card.id, card]));

/** The starting ten: four strikes, three guards, two insights and a mend. */
export const STARTER_DECK = [
  'ember_strike', 'ember_strike', 'ember_strike', 'ember_strike',
  'guard', 'guard', 'guard',
  'insight', 'insight',
  'mend',
];

/** A fresh card instance: a unique handle and whether it has been upgraded at a sanctum. */
export function makeCard(id, rng, upgraded = false) {
  const def = CARD_BY_ID.get(id);
  if (!def) throw new Error(`unknown card ${id}`);
  return { uid: `card-${Math.floor((rng ? rng.float() : Math.random()) * 1e9).toString(36)}-${id}`, id, upgraded };
}

/**
 * The value array for this instance. The definitions list values as [base, upgraded, base,
 * upgraded, ...] in pairs, so an upgraded card reads the odd index of each pair.
 */
export function valuesOf(card) {
  const def = CARD_BY_ID.get(card.id);
  const out = [];
  for (let i = 0; i < def.vals.length; i += 2) out.push(card.upgraded ? def.vals[i + 1] : def.vals[i]);
  return out;
}

export function cardText(card) {
  return CARD_BY_ID.get(card.id).text(valuesOf(card));
}

export function cardEffects(card) {
  return CARD_BY_ID.get(card.id).effects(valuesOf(card));
}

export function cardCost(card) {
  return CARD_BY_ID.get(card.id).cost;
}

export function cardName(card) {
  const def = CARD_BY_ID.get(card.id);
  return card.upgraded ? `${def.name}+` : def.name;
}

/** A random card id for a reward, weighted by rarity; `avoid` keeps the offer varied. */
export function rollRewardCard(rng, avoid = new Set()) {
  const pool = CARDS.filter((card) => !avoid.has(card.id));
  const total = pool.reduce((sum, card) => sum + RARITIES[card.rarity].weight, 0);
  let roll = rng.float() * total;
  for (const card of pool) {
    roll -= RARITIES[card.rarity].weight;
    if (roll <= 0) return card.id;
  }
  return pool[pool.length - 1].id;
}

/** Three (or four, with the hourglass relic) distinct offers. */
export function rollRewards(rng, count = 3, avoid = new Set()) {
  const picked = [];
  const seen = new Set(avoid);
  let guard = 0;
  while (picked.length < count && guard < 200) {
    guard += 1;
    const id = rollRewardCard(rng, seen);
    if (seen.has(id)) continue;
    seen.add(id);
    picked.push(id);
  }
  return picked;
}
