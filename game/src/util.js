// Small, dependency-free helpers: the deterministic RNG every run and scene is built on, array
// shuffling, id counters and the number/clock formatting the HUD uses. Nothing here touches the
// DOM, so the same module runs under Node for the balance simulator.

/** mulberry32: a fast 32-bit PRNG. Same seed, same sequence, in every browser and in Node. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An RNG object with the small vocabulary the game needs. */
export function makeRng(seed) {
  const next = mulberry32(seed);
  const rng = {
    seed: seed >>> 0,
    next,
    /** Float in [0, 1). */
    float: () => next(),
    /** Integer in [lo, hi] inclusive. */
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    /** True with probability p. */
    chance: (p) => next() < p,
    /** One element, or undefined for an empty list. */
    pick: (list) => (list.length === 0 ? undefined : list[Math.floor(next() * list.length)]),
    /** A shuffled copy, Fisher-Yates. */
    shuffle: (list) => {
      const out = list.slice();
      for (let i = out.length - 1; i > 0; i -= 1) {
        const j = Math.floor(next() * (i + 1));
        const t = out[i];
        out[i] = out[j];
        out[j] = t;
      }
      return out;
    },
    /** `count` elements without replacement (all of them when count >= list.length). */
    sample: (list, count) => rng.shuffle(list).slice(0, count),
  };
  return rng;
}

export const clamp = (value, lo, hi) => (value < lo ? lo : value > hi ? hi : value);

/** A monotonically increasing id, prefixed so a DOM node or log line is easy to read in a debugger. */
let counter = 0;
export function nextId(prefix) {
  counter += 1;
  return `${prefix}-${counter}`;
}

/** Whole seconds as m:ss, the run clock the victory screen shows. */
export function formatClock(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

/** "3 cards" / "1 card", the plural the log and HUD use. */
export function plural(count, one, many) {
  return `${count} ${count === 1 ? one : many ?? `${one}s`}`;
}

/** Positive and negative numbers with an explicit sign, for floaters and logs. */
export function signed(value) {
  return value > 0 ? `+${value}` : String(value);
}
