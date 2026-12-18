// Boot and the app controller: one fixed 1280x720 stage scaled to the window, a tiny screen router,
// the battle action flow (fly the card, then replay the engine's events as floaters, shakes and
// sound), and the run loop that ties battles, rewards, sanctums and the route map together.

import { backgroundSvg } from './scenery.js';
import { audio } from './audio.js';
import { initFx, spawnEmbers, floater, impact, guard, healGlow, flyCard, banner, sleep } from './fx.js';
import { Combat } from './combat.js';
import { cardCost } from './cards.js';
import * as R from './run.js';
import * as UI from './ui.js';
import { shotHtml } from './shots.js';
import { formatClock } from './util.js';

const stage = document.getElementById('stage');
const screenLayer = document.getElementById('screen-layer');
const fxLayer = document.getElementById('fx-layer');
const emberField = document.getElementById('ember-field');

let run = null;
let combat = null;
let screen = 'title';
let busy = false;
let pickerMode = null;
let prevScreen = 'title';
let stats = { turns: 0, clock: '0:00' };
const display = { player: 1, foes: new Map() };

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

function scaleStage() {
  const s = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  stage.style.setProperty('--s', String(s));
}
window.addEventListener('resize', scaleStage);
scaleStage();

function mountBackground() {
  document.getElementById('hall-bg').innerHTML = backgroundSvg();
  spawnEmbers(emberField, 30);
}

function setScreen(html) {
  screenLayer.innerHTML = html;
}

// ---------------------------------------------------------------- screen: title
function showTitle() {
  screen = 'title';
  run = null;
  combat = null;
  setScreen(UI.titleHtml());
}

function showHowTo() {
  prevScreen = screen;
  setScreen(UI.howToHtml());
  screen = 'howto';
}

function closeHowTo() {
  if (prevScreen === 'title' || !run) showTitle();
  else if (prevScreen === 'battle' && combat) renderBattle();
  else if (prevScreen === 'reward') showReward(rewardOffers, rewardInfo);
  else if (prevScreen === 'sanctum') showSanctum();
  else if (prevScreen === 'map') showMap(mapNext);
  else showTitle();
}

// ---------------------------------------------------------------- run + battle
function startRun(seed) {
  run = R.createRun(seed ?? (Date.now() >>> 0));
  run.startedAt = performance.now();
  run.turnCount = 0;
  startBattle();
}

function startBattle() {
  const enemyIds = R.enemiesFor(run.floor, run.route);
  combat = new Combat({
    player: { hp: run.hp, maxHp: run.maxHp },
    deck: run.deck,
    enemyIds,
    relics: run.relics,
    rng: run.rng,
  });
  combat.start();
  combat.takeEvents();
  display.player = 1;
  display.foes = new Map();
  screen = 'battle';
  renderBattle();
  audio.play('turn');
  const boss = R.floorDef(run.floor).boss !== undefined;
  banner(boss ? 'THE HOLLOW THRONE' : `FLOOR ${run.floor}`, boss ? 'The King is waiting.' : R.floorDef(run.floor).title, boss ? 'danger' : 'gold');
}

function renderBattle() {
  if (!combat) return;
  screen = 'battle';
  setScreen(UI.battleHtml(run, combat, { muted: audio.muted }));
  // HP bars start where they were last frame, then ease to the new value.
  const plate = screenLayer.querySelector('.plate-hpfill');
  const plateRatio = combat.player.hp / combat.player.maxHp;
  if (plate) {
    plate.style.width = `${Math.max(0, display.player) * 100}%`;
    requestAnimationFrame(() => { plate.style.width = `${Math.max(0, plateRatio) * 100}%`; });
  }
  display.player = plateRatio;
  screenLayer.querySelectorAll('.foe').forEach((foe) => {
    const idx = Number(foe.dataset.idx);
    const enemy = combat.enemies[idx];
    if (!enemy) return;
    const fill = foe.querySelector('.foe-hpfill');
    const ratio = Math.max(0, enemy.hp) / enemy.maxHp;
    const previous = display.foes.get(enemy.uid) ?? ratio;
    if (fill) {
      fill.style.width = `${previous * 100}%`;
      requestAnimationFrame(() => { fill.style.width = `${ratio * 100}%`; });
    }
    display.foes.set(enemy.uid, ratio);
  });
  requestAnimationFrame(() => {
    const log = screenLayer.querySelector('.log-body');
    if (log) log.scrollTop = log.scrollHeight;
  });
}

function anchors() {
  const out = { foes: new Map(), plate: null, intents: new Map() };
  screenLayer.querySelectorAll('.foe').forEach((foe) => {
    out.foes.set(Number(foe.dataset.idx), foe.getBoundingClientRect());
    foe.querySelectorAll('.intent').forEach((el, i) => out.intents.set(`${foe.dataset.idx}-${i}`, el));
  });
  const plate = screenLayer.querySelector('.player-plate');
  if (plate) out.plate = plate.getBoundingClientRect();
  return out;
}

function centerOf(rect, dx = 0, dy = 0) {
  return { x: rect.left + rect.width / 2 + dx, y: rect.top + rect.height / 2 + dy };
}

async function animateEvents(events, anchor) {
  const seen = new Map();
  for (const event of events) {
    if (event.t === 'damage') {
      const key = `${event.target}-${event.idx}`;
      const n = seen.get(key) ?? 0;
      seen.set(key, n + 1);
      const offset = n * 18;
      if (event.target === 'enemy') {
        const rect = anchor.foes.get(event.idx);
        const el = screenLayer.querySelector(`.foe[data-idx="${event.idx}"]`);
        if (rect) {
          const p = centerOf(rect, (n % 2 ? 1 : -1) * (16 + offset), -10);
          floater(p.x, p.y, `-${event.amount}`, event.poison ? 'status' : 'dmg');
          if (event.blocked > 0) floater(p.x, p.y + 26, `(${event.blocked} blocked)`, 'block');
        }
        impact(el, { strong: event.amount >= 15 });
        audio.play('hit');
      } else {
        const rect = anchor.plate;
        if (rect) {
          const p = centerOf(rect, 40, -10);
          floater(p.x, p.y, `-${event.amount}`, 'dmg');
          if (event.blocked > 0) floater(p.x, p.y + 26, `(${event.blocked} blocked)`, 'block');
        }
        impact(screenLayer.querySelector('.player-plate'), { strong: event.amount >= 14 });
        audio.play('hit');
        await sleep(140);
      }
    } else if (event.t === 'block') {
      if (event.target === 'player') {
        guard(screenLayer.querySelector('.player-plate'));
        const rect = anchor.plate;
        if (rect) { const p = centerOf(rect, 40, 10); floater(p.x, p.y, `+${event.amount} Block`, 'block'); }
        audio.play('block');
      }
    } else if (event.t === 'heal') {
      healGlow(screenLayer.querySelector(event.target === 'player' ? '.player-plate' : '.foe'));
      const rect = event.target === 'player' ? anchor.plate : anchor.foes.get(event.idx);
      if (rect) { const p = centerOf(rect, 20, 0); floater(p.x, p.y, `+${event.amount}`, 'heal'); }
      audio.play('heal');
    } else if (event.t === 'status') {
      const rect = event.target === 'player' ? anchor.plate : anchor.foes.get(event.idx);
      if (rect) { const p = centerOf(rect, 0, 24); floater(p.x, p.y, `${event.name} +${event.amount}`, 'status'); }
    } else if (event.t === 'summon') {
      audio.play('summon');
      await sleep(120);
    } else if (event.t === 'phase') {
      audio.play('phase');
      banner('THE KING ENRAGES', 'His calm burns away.', 'danger');
      await sleep(300);
    } else if (event.t === 'intent') {
      const nodes = screenLayer.querySelectorAll(`.foe[data-idx="${event.idx}"] .intent`);
      const node = nodes[0];
      if (node) {
        node.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 260 });
      }
    } else if (event.t === 'phoenix') {
      banner('PHOENIX FEATHER', 'You rise from the ash.', 'gold');
      await sleep(400);
    }
    await sleep(event.t === 'damage' ? 120 : 60);
  }
}

async function onPlay(index) {
  if (busy || !combat || combat.status !== 'player') return;
  const card = combat.player.hand[index];
  if (!card) return;
  if (cardCost(card) > combat.player.energy) {
    const el = screenLayer.querySelector(`.card[data-index="${index}"]`);
    if (el) el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(0)' }], { duration: 220 });
    return;
  }
  busy = true;
  audio.play('play');
  const cardEl = screenLayer.querySelector(`.card[data-index="${index}"]`);
  const targetEl = screenLayer.querySelector('.foe:not(.foe-dead)');
  const anchor = anchors();
  await flyCard(cardEl, targetEl, card.type);
  const ok = combat.playCard(card.uid);
  if (!ok) { busy = false; return; }
  const events = combat.takeEvents();
  await animateEvents(events, anchor);
  run.hp = combat.player.hp;
  renderBattle();
  busy = false;
  if (combat.status === 'won') finishVictory();
  else if (combat.status === 'lost') finishDefeat();
}

async function onEndTurn() {
  if (busy || !combat || combat.status !== 'player') return;
  busy = true;
  const anchor = anchors();
  banner('ENEMY TURN', '', 'danger');
  combat.endTurn();
  const events = combat.takeEvents();
  await animateEvents(events, anchor);
  run.hp = combat.player.hp;
  if (combat.status === 'lost') {
    finishDefeat();
    busy = false;
    return;
  }
  renderBattle();
  audio.play('turn');
  busy = false;
  if (combat.status === 'won') finishVictory();
}

// ---------------------------------------------------------------- post-battle
let rewardOffers = [];
let rewardInfo = {};
let mapNext = 2;

function finishVictory() {
  run.turnCount += combat.turn;
  run.hp = Math.max(1, combat.player.hp);
  audio.play('win');
  if (R.isFinalFloor(run.floor)) {
    showWin();
    return;
  }
  let gotRelic = null;
  if (run.route === 'elite') gotRelic = R.grantRandomRelic(run);
  rewardOffers = R.rewardCards(run, run.rng);
  rewardInfo = { floor: run.floor, elite: Boolean(gotRelic), relic: gotRelic, tempered: run.route !== 'elite' };
  showReward(rewardOffers, rewardInfo);
}

function finishDefeat() {
  run.turnCount += combat ? combat.turn : 0;
  run.hp = 0;
  audio.play('lose');
  showLose();
}

function showReward(offers, info) {
  screen = 'reward';
  setScreen(UI.rewardHtml(run, offers, info));
  if (info.relic) {
    setTimeout(() => banner(`${info.relic.name}`, info.relic.text, 'gold'), 150);
  }
}

function showSanctum() {
  screen = 'sanctum';
  setScreen(UI.sanctumHtml(run));
}

function showMap(nextFloor) {
  mapNext = nextFloor;
  screen = 'map';
  const choices = R.routeChoices(nextFloor);
  if (!choices) { goToNextBattle(nextFloor); return; }
  setScreen(UI.mapHtml(run, choices, nextFloor));
}

function goToNextBattle(floor) {
  run.floor = floor;
  if (floor === 5) run.route = 'normal';
  startBattle();
}

function afterSanctum() {
  const next = run.floor + 1;
  if (next > R.MAX_FLOOR) { showWin(); return; }
  if (R.nextIsBoss(run.floor) || next === 5) goToNextBattle(5);
  else showMap(next);
}

function showWin() {
  screen = 'win';
  const clock = formatClock(performance.now() - (run.startedAt || performance.now()));
  stats = { turns: run.turnCount, clock };
  setScreen(UI.endHtml(true, run, stats));
}

function showLose() {
  screen = 'lose';
  const clock = formatClock(performance.now() - (run.startedAt || performance.now()));
  stats = { turns: run.turnCount, clock };
  setScreen(UI.endHtml(false, run, stats));
}

// ---------------------------------------------------------------- deck picker
function showPicker(mode) {
  pickerMode = mode;
  prevScreen = 'sanctum';
  screen = 'picker';
  setScreen(UI.deckPickerHtml(run, mode));
}

function confirmPicker(uid, mode) {
  if (mode === 'remove') {
    R.removeCardFromDeck(run, uid);
  } else {
    R.upgradeCardInDeck(run, uid);
  }
  audio.play('click');
  afterSanctum();
}

// ---------------------------------------------------------------- input
function onScreenClick(event) {
  const actEl = event.target.closest('[data-act]');
  if (actEl) {
    const act = actEl.dataset.act;
    audio.unlock();
    audio.play('click');
    if (act === 'start') { startRun(); return; }
    if (act === 'howto' || act === 'help') { showHowTo(); return; }
    if (act === 'close-howto') { audio.play('click'); closeHowTo(); return; }
    if (act === 'mute') { toggleMute(); return; }
    if (act === 'end') { onEndTurn(); return; }
    if (act === 'skip-reward') { run.hp = Math.min(run.maxHp, run.hp + 8); showSanctum(); return; }
    if (act === 'rest') { R.healAtSanctum(run); afterSanctum(); return; }
    if (act === 'remove') { showPicker('remove'); return; }
    if (act === 'upgrade') { showPicker('upgrade'); return; }
    if (act === 'skip-sanctum') { afterSanctum(); return; }
    if (act === 'cancel-picker') { showSanctum(); return; }
    if (act === 'restart') { startRun(); return; }
  }
  if (screen === 'battle') {
    const cardEl = event.target.closest('.hand .card[data-index]');
    if (cardEl) { audio.unlock(); onPlay(Number(cardEl.dataset.index)); return; }
  }
  if (screen === 'reward') {
    const cardEl = event.target.closest('.reward-grid .card');
    if (cardEl) {
      const id = cardEl.dataset.uid.replace(/^offer-/, '');
      R.addCardToDeck(run, id, Boolean(rewardInfo.tempered));
      audio.play('click');
      showSanctum();
      return;
    }
  }
  if (screen === 'map') {
    const routeEl = event.target.closest('[data-route]');
    if (routeEl) { run.route = routeEl.dataset.route; goToNextBattle(mapNext); return; }
  }
  if (screen === 'picker') {
    const slot = event.target.closest('[data-pick-uid]');
    if (slot) { confirmPicker(slot.dataset.pickUid, slot.dataset.mode); return; }
  }
}

function toggleMute() {
  const muted = audio.toggle();
  const btn = screenLayer.querySelector('[data-act="mute"]');
  if (btn) btn.textContent = muted ? '🔇' : '🔊';
  if (!muted) audio.play('click');
}

function onKey(event) {
  if (event.key === 'm' || event.key === 'M') { toggleMute(); return; }
  if (event.key === 'Escape') {
    if (screen === 'howto') closeHowTo();
    else if (screen === 'battle') showHowTo();
    return;
  }
  if (screen === 'battle' && !busy) {
    if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); onEndTurn(); return; }
    const n = Number(event.key);
    if (Number.isInteger(n) && n >= 1 && n <= 9) onPlay(n - 1);
  }
  if (screen === 'title' && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); startRun(); }
}

// ---------------------------------------------------------------- boot
mountBackground();
initFx(fxLayer);
screenLayer.addEventListener('click', onScreenClick);
window.addEventListener('keydown', onKey);

if (shot) {
  const built = shotHtml(shot, audio.muted);
  setScreen(built.html);
  if (built.after) built.after(screenLayer);
  document.title = `Emberspire – ${shot}`;
  window.__shotReady = true;
} else {
  showTitle();
  document.title = 'Emberspire — The Ashen Climb';
}

// A small handle the shots and a curious player can use from the console.
window.__emberspire = {
  get run() { return run; },
  get combat() { return combat; },
  get screen() { return screen; },
  startRun,
  showTitle,
};
