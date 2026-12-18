// The climb: the five floors, the route choice between them, the run state that persists across
// battles (HP, deck, relics), and the reward, sanctum and card-pool helpers. Also pure data and
// functions, so the simulator can play whole runs as well as single battles.

import { makeCard, rollRewards, STARTER_DECK } from './cards.js';
import { makeRng } from './util.js';
import { unownedRelics, hasRelic } from './relics.js';

export const MAX_FLOOR = 5;

/** Every floor: what it is called, and the foes a Hearth (normal) or Gauntlet (elite) route holds. */
export const FLOORS = [
  { n: 1, title: 'The Ashen Gate', normal: ['cinder_hound'] },
  { n: 2, title: 'Cinder Walk', normal: ['ash_wisp'], elite: ['cinder_brute'] },
  { n: 3, title: 'Bone Gallery', normal: ['bone_cantor'], elite: ['gilded_warden'] },
  { n: 4, title: 'Furnace Heart', normal: ['ember_golem'], elite: ['twin_shades'] },
  { n: 5, title: 'The Hollow Throne', boss: ['hollow_king'] },
];

export const ROUTES = {
  normal: { key: 'normal', label: 'Hearth Path', tag: 'Steady', blurb: 'A single guardian. Safer ground, a card after.' },
  elite: { key: 'elite', label: 'Gauntlet', tag: 'Perilous', blurb: 'An elite guardian. Harder, but it drops a relic.' },
};

export function floorDef(n) {
  const floor = FLOORS[n - 1];
  if (!floor) throw new Error(`no floor ${n}`);
  return floor;
}

export function enemiesFor(n, route) {
  const floor = floorDef(n);
  if (floor.boss) return floor.boss.slice();
  if (route === 'elite') return (floor.elite ?? floor.normal).slice();
  return floor.normal.slice();
}

/** A fresh run: 60 HP, the ten-card starter, no relics, on the first floor. */
export function createRun(seed) {
  const rng = makeRng(seed);
  const deck = STARTER_DECK.map((id) => makeCard(id, rng));
  return {
    seed,
    rng,
    hp: 60,
    maxHp: 60,
    floor: 1,
    route: 'normal',
    deck,
    relics: [],
    turnCount: 0,
    startedAt: 0,
    phoenixUsed: false,
    lastRoute: 'normal',
  };
}

/** The two routes a floor offers, or null when the next floor is only the boss. */
export function routeChoices(n) {
  const floor = floorDef(n);
  if (floor.boss) return null;
  return {
    normal: { ...ROUTES.normal, enemies: floor.normal, title: floor.title },
    elite: { ...ROUTES.elite, enemies: floor.elite ?? floor.normal, title: floor.title },
  };
}

/** Whether the floor after `n` is the final one. */
export function nextIsBoss(n) {
  return floorDef(n + 1)?.boss !== undefined;
}

/** Three or four card offers for a reward screen. */
export function rewardCards(run, rng) {
  const count = hasRelic(run, 'hourglass') ? 4 : 3;
  return rollRewards(rng, count);
}

export function addCardToDeck(run, id, upgraded = false) {
  run.deck.push(makeCard(id, run.rng, upgraded));
}

/** Remove a card by instance id; returns the removed card or null. */
export function removeCardFromDeck(run, uid) {
  const index = run.deck.findIndex((card) => card.uid === uid);
  if (index < 0) return null;
  return run.deck.splice(index, 1)[0];
}

/** Upgrade one card; returns false when it is already upgraded. */
export function upgradeCardInDeck(run, uid) {
  const card = run.deck.find((entry) => entry.uid === uid);
  if (!card || card.upgraded) return false;
  card.upgraded = true;
  return true;
}

export function restHealAmount(run) {
  return Math.max(10, Math.round(run.maxHp * 0.3));
}

export function healAtSanctum(run) {
  const amount = restHealAmount(run);
  const before = run.hp;
  run.hp = Math.min(run.maxHp, run.hp + amount);
  return run.hp - before;
}

/** Take a relic the run does not hold yet; applies its run-start hook (the Ember Heart's max HP). */
export function grantRandomRelic(run) {
  const pool = unownedRelics(run);
  if (pool.length === 0) return null;
  const relic = pool[Math.floor(run.rng.float() * pool.length)];
  run.relics.push(relic);
  if (relic.hook.kind === 'runStart') {
    run.maxHp += 12;
    run.hp += 12;
  }
  return relic;
}

export function grantRelic(run, id) {
  const pool = unownedRelics(run).filter((relic) => relic.id === id);
  if (pool.length === 0) return null;
  const relic = pool[0];
  run.relics.push(relic);
  if (relic.hook.kind === 'runStart') {
    run.maxHp += 12;
    run.hp += 12;
  }
  return relic;
}

export function isFinalFloor(n) {
  return n >= MAX_FLOOR;
}
