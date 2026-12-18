// A headless play-test over the Chrome DevTools Protocol: boots the game, clicks Start, plays cards,
// ends turns, opens the help overlay and checks the run state — so a change that breaks the UI or the
// turn flow fails here instead of in a screenshot. Not part of the entry.
//   node tools/cdp-playtest.mjs [url] [outDir]
import { writeFileSync, mkdirSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';

const URL_GAME = process.argv[2] ?? 'http://127.0.0.1:8200/';
const OUT = resolve(process.argv[3] ?? '.playtest');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9335;

mkdirSync(OUT, { recursive: true });
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--window-size=1280,720',
  '--no-first-run', '--no-default-browser-check', '--disable-extensions',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${OUT}/profile`, 'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
let nextId = 0;
const pending = new Map();
const errors = [];

async function connect() {
  let last = '';
  for (let i = 0; i < 60; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const list = await res.json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch (err) { last = err.message; }
    await sleep(200);
  }
  throw new Error(`devtools not reachable (${last})`);
}

function send(method, params = {}) {
  const id = (nextId += 1);
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
}

function evalJs(expression) {
  return send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }).then((r) => {
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text ?? 'evaluate failed');
    return r.result?.value;
  });
}

async function shot(name) {
  const { data } = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(`${OUT}/${name}.png`, Buffer.from(data, 'base64'));
}

const checks = [];
function check(name, ok, detail = '') {
  checks.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
}

try {
  const url = await connect();
  ws = new WebSocket(url);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    } else if (msg.method === 'Runtime.exceptionThrown') {
      errors.push(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text);
    } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      errors.push(msg.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
    }
  };
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Page.navigate', { url: URL_GAME });
  await sleep(1800);
  check('boots to title', (await evalJs('window.__emberspire?.screen')) === 'title');
  await shot('01-title');

  await evalJs(`document.querySelector('[data-act="start"]').click()`);
  await sleep(900);
  check('start enters battle', (await evalJs('window.__emberspire.screen')) === 'battle');
  const hand = await evalJs('window.__emberspire.combat.player.hand.length');
  check('opens with five cards', hand === 5, `hand ${hand}`);
  await shot('02-battle');

  const before = await evalJs('JSON.stringify({e:window.__emberspire.combat.player.energy,h:window.__emberspire.combat.player.hand.length})');
  await evalJs(`document.querySelector('.hand .card[data-index="0"]')?.click()`);
  await sleep(900);
  const after = await evalJs('JSON.stringify({e:window.__emberspire.combat.player.energy,h:window.__emberspire.combat.player.hand.length,played:window.__emberspire.combat.player.discardPile.length+window.__emberspire.combat.player.exhaustPile.length})');
  const b = JSON.parse(before); const a = JSON.parse(after);
  check('playing a card spends energy and a card', a.e < b.e || a.h < b.h, `${before} -> ${after}`);

  await evalJs(`document.querySelector('[data-act="end"]').click()`);
  await sleep(1600);
  const turn = await evalJs('window.__emberspire.combat.turn');
  check('end turn advances to the next player turn', turn >= 2, `turn ${turn}`);
  await shot('03-battle-turn2');

  await evalJs(`document.querySelector('[data-act="help"]')?.click()`);
  await sleep(300);
  check('help overlay opens', (await evalJs('window.__emberspire.screen')) === 'howto');
  await shot('04-howto');
  await evalJs(`document.querySelector('[data-act="close-howto"]')?.click()`);
  await sleep(300);
  check('help overlay closes to battle', (await evalJs('window.__emberspire.screen')) === 'battle');

  // Drive the run to a reward screen quickly by winning floor 1 with a heavy hand.
  await evalJs(`(() => { const g = window.__emberspire; const c = g.combat; c.player.energy = 99;
    c.enemies.forEach((e) => { e.hp = 0; });
    const cards = [...c.player.hand]; for (const card of cards) { c.playCard(card.uid); }
    return g.combat.status; })()`);
  await sleep(600);
  check('engine can clear a floor', (await evalJs('window.__emberspire.combat.status')) === 'won');

  // A scripted whole climb through the real UI: cheat each foe to 1 HP, click a card to finish it,
  // then take the card, rest, and pick the Hearth route — through all five floors to the victory screen.
  await evalJs('window.__emberspire.startRun(4242)');
  await sleep(600);
  let reachedReward = 0;
  let reachedVictory = false;
  for (let floor = 1; floor <= 5; floor += 1) {
    await evalJs(`(() => { const c = window.__emberspire.combat; c.player.energy = 9; c.enemies.forEach((e) => { e.hp = 0; }); if (c.player.hand.length === 0) c.drawCards(1); })()`);
    await evalJs(`document.querySelector('.hand .card[data-index="0"]')?.click()`);
    await sleep(1400);
    const state = await evalJs('window.__emberspire.screen');
    if (state === 'victory' || (await evalJs('!!document.querySelector(".end-title")'))) { reachedVictory = true; break; }
    if (state !== 'reward') { check(`floor ${floor} reaches reward`, false, `screen ${state}`); break; }
    reachedReward += 1;
    await evalJs(`document.querySelector('.reward-grid .card')?.click()`);
    await sleep(300);
    const sanctum = await evalJs('window.__emberspire.screen');
    if (sanctum !== 'sanctum') { check(`floor ${floor} reward leads to sanctum`, false, `screen ${sanctum}`); break; }
    if (floor === 2) {
      await evalJs(`document.querySelector('[data-act="upgrade"]')?.click()`);
      await sleep(250);
      const picker = await evalJs('window.__emberspire.screen');
      if (picker !== 'picker') { check('temper opens the deck picker', false, `screen ${picker}`); break; }
      await evalJs(`document.querySelector('[data-pick-uid]')?.click()`);
      await sleep(400);
    } else {
      await evalJs(`document.querySelector('[data-act="rest"]')?.click()`);
      await sleep(400);
    }
    const next = await evalJs('window.__emberspire.screen');
    if (next === 'map') {
      await evalJs(`document.querySelector('[data-route="normal"]')?.click()`);
      await sleep(800);
      const battle = await evalJs('window.__emberspire.screen');
      if (battle !== 'battle') { check(`floor ${floor + 1} battle starts`, false, `screen ${battle}`); break; }
    } else if (next === 'battle') {
      // boss floor begins directly
    } else if (next !== 'victory') {
      check(`floor ${floor} continues`, false, `screen ${next}`);
      break;
    }
  }
  check('a whole climb reaches the victory screen', reachedVictory, `rewards seen ${reachedReward}`);
  await evalJs(`document.querySelector('[data-act="restart"]')?.click()`);
  await sleep(500);
  check('victory screen restarts a run', (await evalJs('window.__emberspire.screen')) === 'battle');
  await shot('05-after-restart');

  // A real defeat through the UI: 1 HP into an enemy turn.
  await evalJs(`(() => { const c = window.__emberspire.combat; c.player.hp = 1; c.player.block = 0; })()`);
  await evalJs(`document.querySelector('[data-act="end"]')?.click()`);
  await sleep(2600);
  const endTitle = await evalJs(`document.querySelector('.end-title')?.textContent ?? ''`);
  check('losing a fight shows the defeat screen', /ASH/i.test(endTitle), endTitle);
  await shot('06-defeat');
} catch (err) {
  console.error('playtest error:', err.message);
  checks.push({ name: 'playtest ran', ok: false, detail: err.message });
} finally {
  check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  const failed = checks.filter((c) => !c.ok);
  console.log(`\n${checks.length - failed.length}/${checks.length} checks passed`);
  writeFileSync(`${OUT}/report.json`, JSON.stringify({ checks, errors }, null, 2));
  try { ws?.close(); } catch { /* ignore */ }
  spawn('taskkill', ['/PID', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' });
  process.exit(failed.length === 0 ? 0 : 1);
}
