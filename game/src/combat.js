// The battle engine: turns, energy, the draw and discard piles, damage with Block, the statuses
// (Strength, Weak, Vulnerable, Poison, Thorns), enemy patterns, summons and the boss's phase change.
// It is pure logic — no DOM, no timers — and reports everything that happened as an ordered event
// list, which the browser turns into animation and sound and the Node simulator ignores and scores.

import { cardEffects, cardCost, cardName } from './cards.js';
import { spawnEnemy, planIntents, moveOf, ENEMIES } from './enemies.js';
import { relicTotal } from './relics.js';
import { nextId } from './util.js';

export const HAND_LIMIT = 10;
export const BASE_ENERGY = 3;
export const BASE_DRAW = 5;

/** Damage after Strength, Weak (attacker) and Vulnerable (target); never negative. */
export function attackDamage(base, attackerStatuses, targetStatuses) {
  let value = base + (attackerStatuses.strength ?? 0);
  if ((attackerStatuses.weak ?? 0) > 0) value = Math.floor(value * 0.75);
  if ((targetStatuses.vulnerable ?? 0) > 0) value = Math.floor(value * 1.5);
  return Math.max(0, value);
}

export class Combat {
  constructor({ player, deck, enemyIds, relics, rng }) {
    this.rng = rng;
    this.relics = relics ?? [];
    this.enemyIds = enemyIds.slice();
    this.player = {
      hp: player.hp,
      maxHp: player.maxHp,
      block: 0,
      energy: 0,
      statuses: {},
      hand: [],
      drawPile: rng.shuffle(deck.slice()),
      discardPile: [],
      exhaustPile: [],
    };
    this.enemies = this.enemyIds.map((id) => spawnEnemy(id, nextId('foe')));
    this.turn = 0;
    this.status = 'player';
    this.events = [];
    this.lines = [];
    this.firstTurn = true;
    this.phoenixUsed = false;
  }

  // ---------------------------------------------------------------- plumbing
  emit(event) {
    this.events.push(event);
    return event;
  }

  note(text) {
    this.lines.push(text);
    this.emit({ t: 'log', text });
  }

  takeEvents() {
    const out = this.events;
    this.events = [];
    return out;
  }

  alive() {
    return this.enemies.filter((enemy) => enemy.hp > 0);
  }

  firstAliveIndex() {
    return this.enemies.findIndex((enemy) => enemy.hp > 0);
  }

  // ---------------------------------------------------------------- setup
  start() {
    for (const enemy of this.enemies) enemy.plan = planIntents(enemy);
    this.note(`A ${this.enemies.length > 1 ? 'pack' : 'foe'} bars the way.`);
    for (const relic of this.relics) {
      if (relic.hook.kind === 'combatStartThorns') {
        this.player.statuses.thorns = (this.player.statuses.thorns ?? 0) + relic.hook.amount;
        this.note(`${relic.name}: +${relic.hook.amount} Thorns.`);
      }
      if (relic.hook.kind === 'combatStartStrength') {
        this.player.statuses.strength = (this.player.statuses.strength ?? 0) + relic.hook.amount;
        this.note(`${relic.name}: +${relic.hook.amount} Strength.`);
      }
    }
    this.beginPlayerTurn();
    return this;
  }

  beginPlayerTurn() {
    this.turn += 1;
    this.status = 'player';
    this.player.block = 0;
    this.emit({ t: 'turn', side: 'player', turn: this.turn });
    this.tickPoison(this.player, 'player');
    if (this.checkPlayerDeath()) return;
    const first = this.firstTurn;
    this.firstTurn = false;
    this.player.energy = BASE_ENERGY + (first ? relicTotal({ relics: this.relics }, 'firstTurnEnergy') : 0);
    this.emit({ t: 'energy', amount: this.player.energy, energyAfter: this.player.energy });
    this.drawCards(BASE_DRAW + relicTotal({ relics: this.relics }, 'turnDraw'));
    // The boss's health can cross its threshold between turns; show the new intents before the player acts.
    for (const enemy of this.enemies) this.checkPhase(enemy);
    this.note(`— Your turn ${this.turn} —`);
  }

  // ---------------------------------------------------------------- piles
  drawCards(count) {
    let drawn = 0;
    for (let i = 0; i < count; i += 1) {
      if (this.player.drawPile.length === 0) {
        if (this.player.discardPile.length === 0) break;
        this.player.drawPile = this.rng.shuffle(this.player.discardPile);
        this.player.discardPile = [];
        this.note('The discard pile is shuffled back in.');
      }
      if (this.player.hand.length >= HAND_LIMIT) {
        this.note('Your hand is full.');
        break;
      }
      const card = this.player.drawPile.pop();
      if (!card) break;
      this.player.hand.push(card);
      drawn += 1;
    }
    if (drawn > 0) this.emit({ t: 'draw', count: drawn });
    return drawn;
  }

  // ---------------------------------------------------------------- statuses
  applyStatus(target, name, amount) {
    if (amount <= 0) return;
    target.statuses[name] = (target.statuses[name] ?? 0) + amount;
  }

  tickPoison(target, side) {
    const poison = target.statuses.poison ?? 0;
    if (poison <= 0) return;
    target.hp -= poison;
    target.statuses.poison = poison - 1;
    const idx = side === 'player' ? -1 : this.enemies.indexOf(target);
    this.emit({ t: 'damage', target: side, idx, amount: poison, blocked: 0, hpAfter: target.hp, poison: true });
    this.note(`${side === 'player' ? 'You' : target.name} take${side === 'player' ? '' : 's'} ${poison} Poison damage.`);
  }

  weakenStatuses(target) {
    for (const name of ['weak', 'vulnerable']) {
      if ((target.statuses[name] ?? 0) > 0) target.statuses[name] -= 1;
    }
  }

  // ---------------------------------------------------------------- damage
  hitEnemy(index, raw) {
    const enemy = this.enemies[index];
    if (!enemy || enemy.hp <= 0) return 0;
    const amount = attackDamage(raw, this.player.statuses, enemy.statuses);
    const blocked = Math.min(enemy.block, amount);
    enemy.block -= blocked;
    const unblocked = amount - blocked;
    enemy.hp -= unblocked;
    this.emit({ t: 'damage', target: 'enemy', idx: index, amount, blocked, hpAfter: enemy.hp, lethal: enemy.hp <= 0 });
    this.note(`${enemy.name} takes ${amount} damage${blocked > 0 ? ` (${blocked} blocked)` : ''}.`);
    if (enemy.hp <= 0) this.emit({ t: 'death', idx: index, name: enemy.name });
    return unblocked;
  }

  hurtEnemyDirect(index, amount) {
    const enemy = this.enemies[index];
    if (!enemy || enemy.hp <= 0) return;
    enemy.hp -= amount;
    this.emit({ t: 'damage', target: 'enemy', idx: index, amount, blocked: 0, hpAfter: enemy.hp, thorn: true, lethal: enemy.hp <= 0 });
    if (enemy.hp <= 0) this.emit({ t: 'death', idx: index, name: enemy.name });
  }

  hurtPlayer(amount, fromIndex) {
    const blocked = Math.min(this.player.block, amount);
    this.player.block -= blocked;
    const unblocked = amount - blocked;
    this.player.hp -= unblocked;
    this.emit({ t: 'damage', target: 'player', idx: fromIndex ?? -1, amount, blocked, hpAfter: this.player.hp });
    this.note(`You take ${amount} damage${blocked > 0 ? ` (${blocked} blocked)` : ''}.`);
    const thorns = this.player.statuses.thorns ?? 0;
    if (thorns > 0 && fromIndex !== undefined && fromIndex >= 0) {
      this.note(`Thorns bite ${this.enemies[fromIndex].name} for ${thorns}.`);
      this.hurtEnemyDirect(fromIndex, thorns);
    }
    return unblocked;
  }

  gainBlock(amount) {
    this.player.block += amount;
    this.emit({ t: 'block', target: 'player', amount, blockAfter: this.player.block });
    this.note(`You gain ${amount} Block.`);
  }

  healPlayer(amount) {
    const before = this.player.hp;
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + amount);
    const healed = this.player.hp - before;
    if (healed > 0) {
      this.emit({ t: 'heal', target: 'player', amount: healed, hpAfter: this.player.hp });
      this.note(`You heal ${healed} HP.`);
    }
  }

  healEnemy(enemy, amount) {
    const before = enemy.hp;
    enemy.hp = Math.min(enemy.maxHp, enemy.hp + amount);
    const healed = enemy.hp - before;
    if (healed > 0) {
      const idx = this.enemies.indexOf(enemy);
      this.emit({ t: 'heal', target: 'enemy', idx, amount: healed, hpAfter: enemy.hp });
      this.note(`${enemy.name} heals ${healed} HP.`);
    }
  }

  // ---------------------------------------------------------------- player action
  canPlay(card) {
    return this.status === 'player' && cardCost(card) <= this.player.energy;
  }

  playCard(uid) {
    if (this.status !== 'player') return false;
    const index = this.player.hand.findIndex((card) => card.uid === uid);
    if (index < 0) return false;
    const card = this.player.hand[index];
    const cost = cardCost(card);
    if (cost > this.player.energy) return false;
    this.player.energy -= cost;
    this.player.hand.splice(index, 1);
    this.emit({ t: 'play', card, index });
    this.note(`You play ${cardName(card)}.`);
    this.resolve(card);
    if (card.exhaust || ['flicker', 'battle_trance', 'smoke_bomb', 'offering', 'soul_siphon', 'time_warp'].includes(card.id)) {
      this.player.exhaustPile.push(card);
      this.emit({ t: 'exhaust', card });
    } else {
      this.player.discardPile.push(card);
    }
    if (card.type === 'attack') {
      const heal = relicTotal({ relics: this.relics }, 'onAttack');
      if (heal > 0) this.healPlayer(heal);
    }
    this.emit({ t: 'energy', amount: this.player.energy, energyAfter: this.player.energy });
    this.checkWin();
    return true;
  }

  resolve(card) {
    const effects = cardEffects(card);
    let unblockedSoFar = 0;
    for (const effect of effects) {
      if (this.status === 'won') break;
      switch (effect.k) {
        case 'damage': {
          if (effect.aoe) {
            this.enemies.forEach((enemy, index) => {
              if (enemy.hp > 0) unblockedSoFar += this.hitEnemy(index, effect.v);
            });
          } else {
            const target = this.firstAliveIndex();
            if (target >= 0) unblockedSoFar += this.hitEnemy(target, effect.v);
          }
          break;
        }
        case 'hits': {
          for (let i = 0; i < effect.n; i += 1) {
            const target = this.firstAliveIndex();
            if (target < 0) break;
            unblockedSoFar += this.hitEnemy(target, effect.v);
          }
          break;
        }
        case 'execute': {
          const target = this.firstAliveIndex();
          if (target >= 0) {
            const enemy = this.enemies[target];
            const low = enemy.hp / enemy.maxHp <= effect.threshold;
            unblockedSoFar += this.hitEnemy(target, effect.v + (low ? effect.bonus : 0));
          }
          break;
        }
        case 'block':
          this.gainBlock(effect.v);
          break;
        case 'heal':
          this.healPlayer(effect.v);
          break;
        case 'draw':
          this.drawCards(effect.v);
          break;
        case 'energy':
          this.player.energy += effect.v;
          break;
        case 'status': {
          const targets = effect.target === 'allEnemies'
            ? this.enemies.map((enemy, index) => ({ enemy, index })).filter((entry) => entry.enemy.hp > 0)
            : effect.target === 'self'
              ? [{ enemy: this.player, index: -1 }]
              : [{ enemy: this.enemies[this.firstAliveIndex()], index: this.firstAliveIndex() }];
          for (const entry of targets) {
            if (!entry.enemy) continue;
            this.applyStatus(entry.enemy, effect.name, effect.v);
            this.emit({ t: 'status', target: entry.index >= 0 ? 'enemy' : 'player', idx: entry.index, name: effect.name, amount: effect.v });
            this.note(`${entry.index >= 0 ? entry.enemy.name : 'You'} gain${entry.index >= 0 ? 's' : ''} ${effect.v} ${effect.name}.`);
          }
          break;
        }
        case 'strength':
          this.applyStatus(this.player, 'strength', effect.v);
          this.emit({ t: 'status', target: 'player', idx: -1, name: 'strength', amount: effect.v });
          this.note(`You gain ${effect.v} Strength.`);
          break;
        case 'thorns':
          this.applyStatus(this.player, 'thorns', effect.v);
          this.emit({ t: 'status', target: 'player', idx: -1, name: 'thorns', amount: effect.v });
          this.note(`You gain ${effect.v} Thorns.`);
          break;
        case 'loseHp':
          this.player.hp -= effect.v;
          this.emit({ t: 'damage', target: 'player', idx: -1, amount: effect.v, blocked: 0, hpAfter: this.player.hp });
          this.note(`You lose ${effect.v} HP.`);
          if (this.checkPlayerDeath()) return;
          break;
        case 'removeBlock': {
          const target = this.firstAliveIndex();
          if (target >= 0) {
            const enemy = this.enemies[target];
            if (enemy.block > 0) {
              this.note(`${enemy.name}'s Block is stripped.`);
              enemy.block = 0;
              this.emit({ t: 'block', target: 'enemy', idx: target, amount: 0, blockAfter: 0 });
            }
          }
          break;
        }
        case 'healFromDamage':
          this.healPlayer(Math.floor(unblockedSoFar * effect.ratio));
          break;
        default:
          break;
      }
    }
  }

  // ---------------------------------------------------------------- enemy turn
  endTurn() {
    if (this.status !== 'player') return false;
    this.note(`— Enemy turn ${this.turn} —`);
    for (const card of this.player.hand) this.player.discardPile.push(card);
    this.player.hand = [];
    this.weakenStatuses(this.player);
    this.status = 'enemy';
    this.emit({ t: 'turn', side: 'enemy', turn: this.turn });

    const order = this.enemies.map((_, index) => index);
    for (const index of order) {
      const enemy = this.enemies[index];
      if (!enemy || enemy.hp <= 0) continue;
      this.tickPoison(enemy, 'enemy');
      if (enemy.hp <= 0) {
        this.emit({ t: 'death', idx: index, name: enemy.name });
        continue;
      }
      enemy.block = 0;
      this.checkPhase(enemy);
      const moves = enemy.plan.slice();
      for (const moveId of moves) {
        if (enemy.hp <= 0 || this.player.hp <= 0) break;
        this.act(index, moveId);
      }
      enemy.cursor += moves.length;
      this.weakenStatuses(enemy);
      if (enemy.hp > 0) enemy.plan = planIntents(enemy);
      if (this.checkPlayerDeath()) break;
    }

    if (this.status !== 'lost') {
      this.checkWin();
      if (this.status !== 'won') this.beginPlayerTurn();
    }
    return true;
  }

  act(index, moveId) {
    const enemy = this.enemies[index];
    const move = moveOf(enemy, moveId);
    if (!move) return;
    this.emit({ t: 'intent', idx: index, moveId });
    if (move.dmg) {
      const hits = move.hits ?? 1;
      let totalUnblocked = 0;
      for (let i = 0; i < hits; i += 1) {
        const amount = attackDamage(move.dmg, enemy.statuses, this.player.statuses);
        totalUnblocked += this.hurtPlayer(amount, index);
        if (this.player.hp <= 0) break;
      }
      if (move.lifesteal && totalUnblocked > 0) this.healEnemy(enemy, Math.floor(totalUnblocked * move.lifesteal));
    }
    if (move.block) {
      enemy.block += move.block;
      this.emit({ t: 'block', target: 'enemy', idx: index, amount: move.block, blockAfter: enemy.block });
      this.note(`${enemy.name} gains ${move.block} Block.`);
    }
    if (move.str) {
      this.applyStatus(enemy, 'strength', move.str);
      this.emit({ t: 'status', target: 'enemy', idx: index, name: 'strength', amount: move.str });
      this.note(`${enemy.name} gains ${move.str} Strength.`);
    }
    if (move.heal) this.healEnemy(enemy, move.heal);
    if (move.poison) {
      this.applyStatus(this.player, 'poison', move.poison);
      this.emit({ t: 'status', target: 'player', idx: -1, name: 'poison', amount: move.poison });
      this.note(`${enemy.name} poisons you for ${move.poison}.`);
    }
    if (move.weak) {
      this.applyStatus(this.player, 'weak', move.weak);
      this.emit({ t: 'status', target: 'player', idx: -1, name: 'weak', amount: move.weak });
      this.note(`${enemy.name} weakens you by ${move.weak}.`);
    }
    if (move.summon) this.summon(move.summon);
  }

  summon(id) {
    if (this.enemies.filter((enemy) => enemy.hp > 0).length >= 3) {
      this.note('No room for another summon.');
      return;
    }
    const enemy = spawnEnemy(id, nextId('foe'));
    enemy.plan = planIntents(enemy);
    this.enemies.push(enemy);
    this.emit({ t: 'summon', idx: this.enemies.length - 1, name: enemy.name });
    this.note(`${enemy.name} rises.`);
  }

  checkPhase(enemy) {
    const def = ENEMIES[enemy.id];
    if (!def.phases || enemy.hp <= 0) return;
    const ratio = enemy.hp / enemy.maxHp;
    const phase = def.phases[enemy.phase];
    if (phase && enemy.phase < def.phases.length - 1 && ratio <= phase.until) {
      enemy.phase += 1;
      enemy.cursor = 0;
      const next = def.phases[enemy.phase];
      if (next.enrage) {
        this.applyStatus(enemy, 'strength', next.enrage.str);
        this.healEnemy(enemy, next.enrage.heal);
        this.emit({ t: 'phase', idx: this.enemies.indexOf(enemy), text: next.enrage.text });
        this.note(next.enrage.text);
      }
      enemy.plan = planIntents(enemy);
    }
  }

  // ---------------------------------------------------------------- endings
  checkWin() {
    if (this.enemies.every((enemy) => enemy.hp <= 0)) {
      this.status = 'won';
      this.emit({ t: 'win' });
      this.note('The last foe falls.');
      return true;
    }
    return false;
  }

  checkPlayerDeath() {
    if (this.player.hp > 0) return false;
    const feather = this.relics.find((relic) => relic.hook.kind === 'onDeath');
    if (feather && !this.phoenixUsed) {
      this.phoenixUsed = true;
      this.player.hp = Math.max(1, Math.ceil(this.player.maxHp * 0.25));
      this.emit({ t: 'phoenix', hpAfter: this.player.hp });
      this.note(`${feather.name}: you rise again at ${this.player.hp} HP.`);
      return false;
    }
    this.status = 'lost';
    this.emit({ t: 'lose' });
    this.note('You fall. The spire keeps its king.');
    return true;
  }
}
