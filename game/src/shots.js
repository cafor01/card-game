// The four posed frames the entry hands in. Each builds a real game state with a fixed seed and
// renders the actual screen markup, so a screenshot is the game itself, not a mock-up. main.js
// renders the named frame synchronously when the page is opened with ?shot=title|battle|reward|victory.

import { makeRng } from './util.js';
import { makeCard } from './cards.js';
import { RELIC_BY_ID } from './relics.js';
import { Combat } from './combat.js';
import { routeChoices } from './run.js';
import * as UI from './ui.js';

function demoRun(seed, floor, hp, relicIds, deckIds) {
  const rng = makeRng(seed);
  return {
    seed,
    rng,
    hp,
    maxHp: 60,
    floor,
    route: 'normal',
    deck: deckIds.map((id) => makeCard(id, rng)),
    relics: relicIds.map((id) => RELIC_BY_ID.get(id)),
    turnCount: 0,
    startedAt: 0,
    phoenixUsed: false,
    lastRoute: 'normal',
  };
}

const DECK = [
  'ember_strike', 'ember_strike', 'ember_strike', 'guard', 'guard', 'guard', 'insight', 'insight', 'mend',
  'searing_brand', 'war_cry', 'twin_fang', 'sidestep', 'flurry', 'bulwark',
];

/** The battle frame: two real foes, a full hand, Block and Strength up, log lines in progress. */
function battleShot() {
  const run = demoRun(21, 3, 41, ['bloodstone', 'lucky_coin'], DECK);
  run.turnCount = 14;
  const combat = new Combat({
    player: { hp: run.hp, maxHp: run.maxHp },
    deck: run.deck,
    enemyIds: ['bone_cantor', 'bone_minion'],
    relics: run.relics,
    rng: run.rng,
  });
  combat.start();
  combat.player.energy = 3;
  combat.player.block = 9;
  combat.player.statuses = { strength: 2 };
  combat.player.hand = ['ember_strike', 'searing_brand', 'guard', 'war_cry', 'mend'].map((id) => makeCard(id, run.rng));
  combat.player.drawPile = Array.from({ length: 9 }, () => makeCard('guard', run.rng));
  combat.player.discardPile = Array.from({ length: 4 }, () => makeCard('insight', run.rng));

  const cantor = combat.enemies[0];
  cantor.hp = 28;
  cantor.block = 6;
  cantor.statuses = { vulnerable: 2, poison: 2 };
  combat.enemies[1].hp = 10;
  combat.lines = [
    'A pack bars the way.',
    'Bone Cantor rises.',
    '— Your turn 4 —',
    'You play Searing Brand.',
    'Bone Cantor takes 7 damage (6 blocked).',
    'Bone Minion gains 2 Vulnerable.',
    'Bone Cantor is poisoned for 2.',
    'The discard pile is shuffled back in.',
  ];
  return {
    html: UI.battleHtml(run, combat, { muted: false }),
    after(root) {
      root.querySelectorAll('.foe').forEach((foe) => {
        const enemy = combat.enemies[Number(foe.dataset.idx)];
        const fill = foe.querySelector('.foe-hpfill');
        if (fill && enemy) fill.style.width = `${Math.max(0, enemy.hp / enemy.maxHp) * 100}%`;
      });
      const plate = root.querySelector('.plate-hpfill');
      if (plate) plate.style.width = `${(combat.player.hp / combat.player.maxHp) * 100}%`;
    },
  };
}

/** A second battle pose: the Hollow King alone, to show the boss's size and pressure. */
function bossShot() {
  const run = demoRun(99, 5, 26, ['ember_heart', 'bloodstone', 'lucky_coin'], DECK);
  run.turnCount = 48;
  const combat = new Combat({
    player: { hp: 26, maxHp: 60 },
    deck: run.deck,
    enemyIds: ['hollow_king'],
    relics: run.relics,
    rng: run.rng,
  });
  combat.start();
  combat.player.energy = 3;
  combat.player.block = 12;
  combat.player.statuses = { strength: 3, weak: 1 };
  combat.player.hand = ['ember_strike', 'flurry', 'guard', 'bulwark', 'war_cry'].map((id) => makeCard(id, run.rng));
  combat.player.drawPile = Array.from({ length: 7 }, () => makeCard('guard', run.rng));
  combat.player.discardPile = Array.from({ length: 6 }, () => makeCard('insight', run.rng));
  const king = combat.enemies[0];
  king.hp = 44;
  king.block = 10;
  king.phase = 1;
  king.cursor = 0;
  king.plan = ['oblivion'];
  king.statuses = { strength: 3, vulnerable: 1 };
  combat.lines = [
    'The Hollow King sheds his calm — FURY.',
    '— Your turn 9 —',
    'You play Flurry.',
    'The Hollow King takes 12 damage.',
    'Void Shield absorbs part of the blow.',
    'Your Block holds the throne’s edge.',
  ];
  return {
    html: UI.battleHtml(run, combat, { muted: false }),
    after(root) {
      const foe = root.querySelector('.foe-boss');
      const fill = foe?.querySelector('.foe-hpfill');
      if (fill) fill.style.width = `${(king.hp / king.maxHp) * 100}%`;
      const plate = root.querySelector('.plate-hpfill');
      if (plate) plate.style.width = `${(combat.player.hp / combat.player.maxHp) * 100}%`;
    },
  };
}

function rewardShot() {
  const run = demoRun(33, 2, 46, ['ember_heart'], DECK);
  run.turnCount = 21;
  return { html: UI.rewardHtml(run, ['searing_brand', 'aegis', 'meteor'], { floor: 2, elite: false }) };
}

function victoryShot() {
  const run = demoRun(44, 5, 34, ['ember_heart', 'warden_sigil', 'bloodstone', 'phoenix_feather'], DECK);
  run.turnCount = 63;
  return { html: UI.endHtml(true, run, { turns: 63, clock: '11:48' }) };
}

const SHOTS = {
  title: () => ({ html: UI.titleHtml() }),
  battle: battleShot,
  boss: bossShot,
  reward: rewardShot,
  victory: victoryShot,
  defeat: () => {
    const run = demoRun(55, 4, 0, ['bloodstone'], DECK);
    run.turnCount = 38;
    return { html: UI.endHtml(false, run, { turns: 38, clock: '6:12' }) };
  },
  map: () => {
    const run = demoRun(66, 3, 44, ['ember_heart', 'lucky_coin'], DECK);
    return { html: UI.mapHtml(run, routeChoices(4), 4) };
  },
  sanctum: () => {
    const run = demoRun(77, 2, 37, ['bloodstone'], DECK);
    return { html: UI.sanctumHtml(run) };
  },
  picker: () => {
    const run = demoRun(88, 2, 40, ['bloodstone'], DECK);
    return { html: UI.deckPickerHtml(run, 'upgrade') };
  },
};

export function shotHtml(name) {
  const build = SHOTS[name] ?? SHOTS.title;
  return build();
}
