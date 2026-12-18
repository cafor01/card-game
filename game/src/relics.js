// Relics: passive boons taken from elite guardians (and the boss's antechamber). Each one is a
// named hook the run reads at a fixed moment, so the effect is visible in the code outline and easy
// to test: start of a run, start of a combat, start of a turn, on an attack card, on death, on a
// reward screen.

export const RELICS = [
  {
    id: 'ember_heart', name: 'Ember Heart', icon: 'heart', rarity: 'common',
    text: 'Raise your maximum HP by 12.',
    hook: { kind: 'runStart' },
  },
  {
    id: 'warden_sigil', name: "Warden's Sigil", icon: 'sigil', rarity: 'rare',
    text: 'Gain 1 extra Energy on the first turn of each combat.',
    hook: { kind: 'firstTurnEnergy', amount: 1 },
  },
  {
    id: 'bloodstone', name: 'Bloodstone', icon: 'blood', rarity: 'common',
    text: 'Whenever you play an Attack, heal 2 HP.',
    hook: { kind: 'onAttack', heal: 2 },
  },
  {
    id: 'thornmail', name: 'Thornmail', icon: 'thorn', rarity: 'common',
    text: 'Start each combat with 3 Thorns.',
    hook: { kind: 'combatStartThorns', amount: 3 },
  },
  {
    id: 'lucky_coin', name: 'Lucky Coin', icon: 'coin', rarity: 'common',
    text: 'Draw 1 extra card at the start of each turn.',
    hook: { kind: 'turnDraw', amount: 1 },
  },
  {
    id: 'obsidian_lens', name: 'Obsidian Lens', icon: 'lens', rarity: 'rare',
    text: 'Start each combat with 1 Strength.',
    hook: { kind: 'combatStartStrength', amount: 1 },
  },
  {
    id: 'phoenix_feather', name: 'Phoenix Feather', icon: 'feather', rarity: 'epic',
    text: 'Once per run, when you would die, rise again at 25% HP.',
    hook: { kind: 'onDeath' },
  },
  {
    id: 'hourglass', name: 'Ashen Hourglass', icon: 'hourglass', rarity: 'rare',
    text: 'Card rewards offer 4 choices instead of 3.',
    hook: { kind: 'rewardExtra' },
  },
];

export const RELIC_BY_ID = new Map(RELICS.map((relic) => [relic.id, relic]));

/** The relics a player does not hold yet, for an elite's drop. */
export function unownedRelics(run) {
  const held = new Set(run.relics.map((relic) => relic.id));
  return RELICS.filter((relic) => !held.has(relic.id));
}

export function hasRelic(run, id) {
  return run.relics.some((relic) => relic.id === id);
}

/** Sum of every held relic's `amount` for one hook kind (0 when none). */
export function relicTotal(run, kind) {
  return run.relics.reduce((sum, relic) => (relic.hook.kind === kind ? sum + (relic.hook.amount ?? 0) : sum), 0);
}
