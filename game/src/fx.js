// Presentation layer: the small motion that makes a hit land — floating damage numbers, a monster's
// shake and white flash, a card that flies from the hand to its target, Block shimmering into place,
// turn banners and the embers drifting up the hall.

let layer = null;
let reduced = false;

export function initFx(root) {
  layer = root;
  try {
    reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    reduced = false;
  }
}

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** A floating number or word at a viewport point. */
export function floater(x, y, text, kind = 'dmg') {
  if (!layer) return;
  const node = document.createElement('div');
  node.className = `floater floater-${kind}`;
  node.textContent = text;
  node.style.left = `${x}px`;
  node.style.top = `${y}px`;
  layer.appendChild(node);
  const drift = reduced ? 0 : (Math.random() * 40 - 20);
  node.animate(
    [
      { transform: 'translate(-50%,0) scale(.7)', opacity: 0 },
      { transform: 'translate(-50%,-14px) scale(1.15)', opacity: 1, offset: 0.2 },
      { transform: `translate(calc(-50% + ${drift}px),-70px) scale(1)`, opacity: 0 },
    ],
    { duration: 950, easing: 'cubic-bezier(.2,.7,.3,1)' },
  ).onfinish = () => node.remove();
}

/** Shake and flash an element as it takes a hit. */
export function impact(el, { strong = false } = {}) {
  if (!el) return;
  if (!reduced) {
    el.animate(
      [
        { transform: 'translateX(0)' },
        { transform: `translateX(${strong ? -10 : -6}px)` },
        { transform: `translateX(${strong ? 8 : 5}px)` },
        { transform: 'translateX(-3px)' },
        { transform: 'translateX(0)' },
      ],
      { duration: strong ? 340 : 260, easing: 'ease-out' },
    );
  }
  el.classList.add('hit-flash');
  setTimeout(() => el.classList.remove('hit-flash'), 220);
}

/** A shield flash on the player plate. */
export function guard(el) {
  if (!el) return;
  el.classList.add('block-flash');
  setTimeout(() => el.classList.remove('block-flash'), 420);
}

export function healGlow(el) {
  if (!el) return;
  el.classList.add('heal-flash');
  setTimeout(() => el.classList.remove('heal-flash'), 480);
}

/** A banner across the middle of the table: "YOUR TURN" / "ENEMY TURN" / "FLOOR 3". */
export async function banner(title, subtitle = '', tone = 'gold') {
  if (!layer) return;
  const node = document.createElement('div');
  node.className = `banner banner-${tone}`;
  node.innerHTML = `<div class="banner-title">${title}</div>${subtitle ? `<div class="banner-sub">${subtitle}</div>` : ''}`;
  layer.appendChild(node);
  const anim = node.animate(
    [
      { opacity: 0, transform: 'translate(-50%,-50%) scale(.92)' },
      { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: 0.18 },
      { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: 0.72 },
      { opacity: 0, transform: 'translate(-50%,-50%) scale(1.04)' },
    ],
    { duration: 1250, easing: 'ease-in-out' },
  );
  await new Promise((resolve) => {
    anim.onfinish = resolve;
  });
  node.remove();
}

/** Fly a copy of a card element to a target element, then remove it. */
export function flyCard(fromEl, toEl, kind = 'attack') {
  if (!layer || !fromEl) return Promise.resolve();
  const from = fromEl.getBoundingClientRect();
  const to = toEl ? toEl.getBoundingClientRect() : { left: from.left, top: from.top - 160, width: 40, height: 40 };
  const clone = fromEl.cloneNode(true);
  clone.classList.add('card-flying');
  clone.style.left = `${from.left}px`;
  clone.style.top = `${from.top}px`;
  clone.style.width = `${from.width}px`;
  clone.style.height = `${from.height}px`;
  layer.appendChild(clone);
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const anim = clone.animate(
    [
      { transform: 'translate(0,0) rotate(0deg) scale(1)', opacity: 1 },
      { transform: `translate(${dx * 0.5}px,${dy * 0.5 - 60}px) rotate(8deg) scale(1.08)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx}px,${dy}px) rotate(0deg) scale(.4)`, opacity: 0 },
    ],
    { duration: reduced ? 200 : 480, easing: 'cubic-bezier(.3,.1,.4,1)' },
  );
  return new Promise((resolve) => {
    anim.onfinish = () => {
      clone.remove();
      resolve();
    };
  });
}

/** Embers drifting up behind the table, as absolutely-positioned sparks. */
export function spawnEmbers(container, count = 26) {
  if (!container) return;
  container.innerHTML = '';
  for (let i = 0; i < count; i += 1) {
    const ember = document.createElement('i');
    ember.className = 'ember';
    ember.style.left = `${Math.random() * 100}%`;
    ember.style.animationDelay = `${Math.random() * 9}s`;
    ember.style.animationDuration = `${7 + Math.random() * 8}s`;
    ember.style.setProperty('--drift', `${Math.random() * 80 - 40}px`);
    ember.style.width = ember.style.height = `${2 + Math.random() * 3}px`;
    container.appendChild(ember);
  }
}
