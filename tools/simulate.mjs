// Balance harness (not part of the game): plays whole runs with two policies and prints the numbers
// the design notes quote — a careful player clears the spire, a careless one dies early.
//   node tools/simulate.mjs
import { createRun, enemiesFor, rewardCards, addCardToDeck, grantRandomRelic, healAtSanctum } from '../game/src/run.js';
import { Combat, attackDamage } from '../game/src/combat.js';
import { cardCost, cardEffects, CARD_BY_ID, RARITIES } from '../game/src/cards.js';
import { moveOf } from '../game/src/enemies.js';

function incomingDamage(combat) {
  let total = 0;
  for (const enemy of combat.enemies) {
    if (enemy.hp <= 0) continue;
    for (const moveId of enemy.plan) {
      const move = moveOf(enemy, moveId);
      if (move?.dmg) {
        const hits = move.hits ?? 1;
        total += attackDamage(move.dmg, enemy.statuses, combat.player.statuses) * hits;
      }
      if (move?.poison) total += move.poison;
    }
  }
  return total;
}

function cardScore(card, combat, incoming) {
  const effects = cardEffects(card);
  const player = combat.player;
  const alive = combat.enemies.filter((e) => e.hp > 0);
  const target = alive[0];
  if (!target) return 0;
  let score = 0;
  let attack = 0;
  for (const e of effects) {
    if (e.k === 'damage') {
      const dmg = attackDamage(e.v, player.statuses, target.statuses);
      attack += dmg * (e.aoe ? alive.length : 1);
    } else if (e.k === 'hits') {
      attack += attackDamage(e.v, player.statuses, target.statuses) * e.n;
    } else if (e.k === 'execute') {
      const low = target.hp / target.maxHp <= e.threshold;
      attack += attackDamage(e.v + (low ? e.bonus : 0), player.statuses, target.statuses);
    } else if (e.k === 'block') {
      score += Math.min(e.v, incoming) * 0.95 + 1.5;
    } else if (e.k === 'heal') {
      score += Math.min(e.v, player.maxHp - player.hp) * 0.85;
    } else if (e.k === 'draw') {
      score += e.v * 2.6;
    } else if (e.k === 'energy') {
      score += e.v * 3.2;
    } else if (e.k === 'strength') {
      score += e.v * 4.2;
    } else if (e.k === 'thorns') {
      score += e.v * 1.8;
    } else if (e.k === 'status') {
      score += e.v * (e.name === 'vulnerable' ? 3.2 : 2.4);
    } else if (e.k === 'healFromDamage') {
      score += attack * 0.4 * e.ratio;
    } else if (e.k === 'loseHp') {
      score -= e.v * 1.1;
    }
  }
  // Finishing a foe is worth a lot; overkill is not.
  if (attack > 0) {
    const needed = alive.reduce((sum, e) => sum + Math.max(0, e.hp), 0);
    score += Math.min(attack, needed) * 1.05;
    if (attack >= needed) score += 12;
  }
  score -= cardCost(card) * 0.25;
  return score;
}

function playBattle(combat, policy) {
  let guard = 0;
  while (combat.status === 'player' && guard < 600) {
    guard += 1;
    const incoming = incomingDamage(combat);
    let best = null;
    let bestScore = 0.5;
    for (const card of combat.player.hand) {
      if (cardCost(card) > combat.player.energy) continue;
      const score = policy === 'random' ? Math.random() : cardScore(card, combat, incoming);
      if (score > bestScore) { bestScore = score; best = card; }
    }
    if (!best) { combat.endTurn(); continue; }
    if (policy === 'random' && Math.random() < 0.12) { combat.endTurn(); continue; }
    const ok = combat.playCard(best.uid);
    if (!ok) combat.endTurn();
  }
  return combat.status;
}

function bestReward(run, offers) {
  let best = offers[0];
  let bestScore = -1;
  for (const id of offers) {
    const def = CARD_BY_ID.get(id);
    const score = RARITIES[def.rarity].weight + (def.type === 'attack' ? 6 : def.type === 'defense' ? 5 : 4);
    if (score > bestScore) { bestScore = score; best = id; }
  }
  return best;
}

function playRun(seed, policy, routePlan) {
  const run = createRun(seed);
  const trace = process.env.TRACE === '1';
  for (let floor = 1; floor <= 5; floor += 1) {
    run.floor = floor;
    run.route = routePlan(floor, run);
    const enemyIds = enemiesFor(floor, run.route);
    const combat = new Combat({ player: { hp: run.hp, maxHp: run.maxHp }, deck: run.deck, enemyIds, relics: run.relics, rng: run.rng });
    combat.start();
    const hpIn = run.hp;
    playBattle(combat, policy);
    run.hp = combat.player.hp;
    if (trace) console.log(`F${floor} ${run.route} ${enemyIds.join('+')} hp ${hpIn}->${Math.max(0, run.hp)} turns ${combat.turn} ${combat.status}`);
    if (combat.status !== 'won') return { won: false, floor, hp: run.hp };
    if (floor === 5) return { won: true, floor, hp: run.hp };
    if (run.route === 'elite') grantRandomRelic(run);
    const offers = rewardCards(run, run.rng);
    addCardToDeck(run, policy === 'random' ? offers[0] : bestReward(run, offers), run.route !== 'elite');
    const healed = healAtSanctum(run);
    if (trace) console.log(`   +card, heal ${healed} -> hp ${run.hp}`);
  }
  return { won: false, floor: 5, hp: run.hp };
}

function summarise(label, results) {
  const wins = results.filter((r) => r.won).length;
  const floors = results.reduce((sum, r) => sum + r.floor, 0) / results.length;
  const hp = results.filter((r) => r.won).map((r) => r.hp);
  hp.sort((a, b) => a - b);
  const median = hp.length ? hp[Math.floor(hp.length / 2)] : 0;
  console.log(`${label}: win ${((wins / results.length) * 100).toFixed(1)}% (${wins}/${results.length}) · avg floor ${floors.toFixed(2)} · median win HP ${median}`);
}

const N = Number(process.argv[2] ?? 200);
const seeds = Array.from({ length: N }, (_, i) => 1000 + i);

summarise('careful, all Hearth ', seeds.map((s) => playRun(s, 'careful', () => 'normal')));
summarise('careful, all Gauntlet', seeds.map((s) => playRun(s, 'careful', (f) => (f === 1 || f === 5 ? 'normal' : 'elite'))));
summarise('careless, all Hearth', seeds.map((s) => playRun(s, 'random', () => 'normal')));
