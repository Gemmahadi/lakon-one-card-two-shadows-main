// Four shadow-players share the kelir with you. Each one intends
// something different depending on where the lamp stands: bring the
// lamp near (TERANG) and their shadow shrinks to a precise threat;
// push it far (BAYANG) and the shadow swells into a wild one.
// Intents are always shown before they land — plan around them.
export const ENEMIES = {
  punakawan: {
    id: 'punakawan', name: 'Punakawan Liar', hp: 34, icon: '🎭', scale: 1,
    terang: { kind: 'attack', amount: 7, label: 'Jab 7' },
    bayang: { kind: 'attack', amount: 11, label: 'Wild swing 11' },
    taunt: 'The clown dances closer when the shadow grows.',
  },
  raksasa: {
    id: 'raksasa', name: 'Raksasa Kala', hp: 52, icon: '👹', scale: 1.35,
    terang: { kind: 'attack', amount: 10, label: 'Club 10' },
    bayang: { kind: 'buff', amount: 4, label: 'Grows +4 Strength' },
    taunt: 'Far lamp, huge shadow: it feeds on size, not hits.',
  },
  kuntilanak: {
    id: 'kuntilanak', name: 'Kuntilanak', hp: 40, icon: '👻', scale: 1.1,
    terang: { kind: 'attack', amount: 6, label: 'Shriek 6, +poison' },
    bayang: { kind: 'attack', amount: 13, label: 'Swoop 13' },
    taunt: 'Sharp light pins her down; a huge shadow sets her loose.',
  },
  bayangan: {
    id: 'bayangan', name: 'Bayangan Dalang', hp: 78, icon: '🖐', scale: 1.6, boss: true,
    terang: { kind: 'copy', amount: 0, label: 'Copies your last card' },
    bayang: { kind: 'copy', amount: 0, label: 'Copies your last card' },
    taunt: 'It plays whatever you played last, under the lamp as it stands. Feed it the wrong card.',
  },
};

// One run: three acts, each a branching choice of rooms. Every act
// ends at a gate; the last gate is the boss. Nodes list their
// next-room options so the map can draw real branching paths.
export function buildMap() {
  return [
    { act: 1, rows: [['punakawan', 'kuntilanak'], ['raksasa'], ['punakawan']] },
    { act: 2, rows: [['kuntilanak', 'raksasa'], ['punakawan', 'kuntilanak'], ['raksasa']] },
    { act: 3, rows: [['raksasa', 'kuntilanak'], ['bayangan']] },
  ];
}

export function makeEnemy(id) {
  const base = ENEMIES[id];
  return {
    ...base,
    maxHp: base.hp,
    hp: base.hp,
    block: 0,
    strength: 0,
    poison: 0,
    poisonTurns: 0,
    weaken: 0,
  };
}

// The intent the enemy will execute at end of turn, given lamp side.
export function intentFor(enemy, lamp) {
  const intent = enemy[lamp];
  if (intent.kind === 'attack') {
    const total = Math.max(0, intent.amount + enemy.strength - enemy.weaken);
    return { ...intent, total, label: `${intent.label.split(' ')[0]} ${total}` };
  }
  return { ...intent, total: intent.amount };
}
