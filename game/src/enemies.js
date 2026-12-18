// Enemy roster. Each enemy is a scripted pattern of moves the player can read one turn ahead:
// combat.js turns the next moves into the face-up "intent hand" above the monster and then executes
// them on its turn. Stats and patterns are plain data so the Node simulator fights the same foes.
//
// `pattern` is cycled. A move's fields are what it does when played:
//   dmg/hits  an attack (hits times), lifesteal heals the enemy a share of the unblocked damage
//   block     gain Block        str  gain Strength      heal  heal HP
//   poison/weak  apply that status to the player
//   summon    spawn a minion by id (only while the enemy row has room)
// The boss's `phases` swap the pattern once its health falls under the threshold.

export const ENEMIES = {
  cinder_hound: {
    name: 'Cinder Hound', title: 'Starving Beast', tier: 'normal', art: 'hound', hp: 34, intentCount: 1,
    flavor: 'Ash crusts its ribs. It has not eaten in an age.',
    pattern: ['bite', 'howl', 'bite'],
    moves: {
      bite: { name: 'Bite', icon: 'claw', dmg: 8, text: '8 damage' },
      howl: { name: 'Howl', icon: 'buff', str: 2, text: '+2 Strength' },
    },
  },

  ash_wisp: {
    name: 'Ash Wisp', title: 'Smouldering Shade', tier: 'normal', art: 'wisp', hp: 40, intentCount: 1,
    flavor: 'It breathes spores that settle in the lungs and burn.',
    pattern: ['spore', 'lash', 'spore'],
    moves: {
      spore: { name: 'Spore Cloud', icon: 'poison', dmg: 3, poison: 2, text: '3 damage, 2 Poison' },
      lash: { name: 'Ember Lash', icon: 'flame', dmg: 3, hits: 2, text: '3 damage x2' },
    },
  },

  cinder_brute: {
    name: 'Cinder Brute', title: 'Elite · Molten Fist', tier: 'elite', art: 'brute', hp: 58, intentCount: 1,
    flavor: 'It winds up slowly. What follows flattens stone.',
    pattern: ['windup', 'crush', 'guard', 'crush'],
    moves: {
      windup: { name: 'Wind Up', icon: 'buff', str: 3, block: 4, text: '+3 Strength, 4 Block' },
      crush: { name: 'Crush', icon: 'fist', dmg: 14, text: '14 damage' },
      guard: { name: 'Brace', icon: 'shield', block: 10, text: '10 Block' },
    },
  },

  bone_cantor: {
    name: 'Bone Cantor', title: 'Chanter of the Deep', tier: 'normal', art: 'cantor', hp: 44, intentCount: 1,
    flavor: 'It sings and the dead climb out of the dark to answer.',
    pattern: ['summon', 'bolt', 'summon', 'bolt'],
    moves: {
      summon: { name: 'Gravecall', icon: 'skull', summon: 'bone_minion', text: 'Summon a minion' },
      bolt: { name: 'Dark Bolt', icon: 'bolt', dmg: 9, text: '9 damage' },
    },
  },

  bone_minion: {
    name: 'Bone Minion', title: 'Risen Thrall', tier: 'minion', art: 'minion', hp: 12, intentCount: 1,
    flavor: 'A ribcage held together by spite.',
    pattern: ['slash'],
    moves: {
      slash: { name: 'Rake', icon: 'claw', dmg: 4, text: '4 damage' },
    },
  },

  gilded_warden: {
    name: 'Gilded Warden', title: 'Elite · Keeper of the Gate', tier: 'elite', art: 'warden', hp: 72, intentCount: 1,
    flavor: 'Its armour drinks the light, and your wounds mend its own.',
    pattern: ['shelter', 'smite', 'shelter', 'smite'],
    moves: {
      shelter: { name: 'Bulwark', icon: 'shield', block: 12, heal: 4, text: '12 Block, heal 4' },
      smite: { name: 'Gilded Smite', icon: 'sword', dmg: 11, lifesteal: 0.4, text: '11 damage, lifesteal' },
    },
  },

  ember_golem: {
    name: 'Ember Golem', title: 'Furnace Given Form', tier: 'normal', art: 'golem', hp: 64, intentCount: 1,
    flavor: 'A core of white fire behind slabs of cooled lava.',
    pattern: ['charge', 'slam', 'slam'],
    moves: {
      charge: { name: 'Charge', icon: 'buff', block: 8, str: 2, text: '8 Block, +2 Strength' },
      slam: { name: 'Magma Slam', icon: 'fist', dmg: 15, text: '15 damage' },
    },
  },

  twin_shades: {
    name: 'Twin Shades', title: 'Elite · Two in One', tier: 'elite', art: 'shades', hp: 78, intentCount: 1,
    flavor: 'Two silhouettes share one shadow, and one hunger.',
    pattern: ['flurry', 'drain', 'flurry'],
    moves: {
      flurry: { name: 'Shadow Flurry', icon: 'blades', dmg: 3, hits: 3, text: '3 damage x3' },
      drain: { name: 'Drain', icon: 'siphon', dmg: 7, lifesteal: 0.5, text: '7 damage, lifesteal' },
    },
  },

  hollow_king: {
    name: 'The Hollow King', title: 'Boss · Lord of the Ashen Spire', tier: 'boss', art: 'king', hp: 82, intentCount: 1,
    flavor: 'His crown is a ring of burnt stars. His throne is everyone who climbed before you.',
    pattern: ['scepter', 'ritual', 'summon', 'scepter'],
    phases: [
      { until: 0.5, pattern: ['scepter', 'ritual', 'summon', 'scepter'], enrage: null },
      { until: 0, pattern: ['oblivion', 'wraithstorm', 'voidshield'], enrage: { str: 3, heal: 8, text: 'The King sheds his calm — FURY.' } },
    ],
    moves: {
      scepter: { name: 'Scepter Bash', icon: 'sword', dmg: 9, text: '9 damage' },
      summon: { name: 'Call the Fallen', icon: 'skull', summon: 'hollow_wraith', text: 'Summon a wraith' },
      ritual: { name: 'Dark Ritual', icon: 'buff', str: 1, block: 5, text: '+1 Strength, 5 Block' },
      oblivion: { name: 'Oblivion', icon: 'meteor', dmg: 14, text: '14 damage' },
      wraithstorm: { name: 'Wraith Storm', icon: 'blades', dmg: 3, hits: 3, text: '3 damage x3' },
      voidshield: { name: 'Void Shield', icon: 'shield', block: 10, heal: 3, text: '10 Block, heal 3' },
    },
  },

  hollow_wraith: {
    name: 'Hollow Wraith', title: 'Echo of a Challenger', tier: 'minion', art: 'wraith', hp: 12, intentCount: 1,
    flavor: 'Someone who climbed before you, still climbing.',
    pattern: ['touch'],
    moves: {
      touch: { name: 'Grave Touch', icon: 'siphon', dmg: 4, text: '4 damage' },
    },
  },
};

export const ENEMY_BY_ID = new Map(Object.entries(ENEMIES));

/** A fresh runtime enemy from a definition id. */
export function spawnEnemy(id, uid) {
  const def = ENEMIES[id];
  if (!def) throw new Error(`unknown enemy ${id}`);
  return {
    uid,
    id,
    name: def.name,
    title: def.title,
    tier: def.tier,
    art: def.art,
    flavor: def.flavor,
    maxHp: def.hp,
    hp: def.hp,
    block: 0,
    statuses: {},
    phase: 0,
    cursor: 0,
    intentCount: def.intentCount,
    plan: [],
  };
}

/** The pattern a living enemy currently cycles (the boss swaps it when its phase flips). */
export function patternOf(enemy) {
  const def = ENEMIES[enemy.id];
  if (def.phases) return def.phases[Math.min(enemy.phase, def.phases.length - 1)].pattern;
  return def.pattern;
}

/** The next `intentCount` move names, read from the pattern from `cursor`. */
export function planIntents(enemy) {
  const pattern = patternOf(enemy);
  const out = [];
  for (let i = 0; i < enemy.intentCount; i += 1) out.push(pattern[(enemy.cursor + i) % pattern.length]);
  return out;
}

export function moveOf(enemy, moveId) {
  return ENEMIES[enemy.id].moves[moveId];
}
