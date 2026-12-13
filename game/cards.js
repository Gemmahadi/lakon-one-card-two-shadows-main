// The eight dual-effect cards of LAKON. Every card reads two ways:
// TERANG (lamp near the kelir, shadow sharp and small) and
// BAYANG (lamp far, shadow huge and wild). The lamp side decides
// which half of the card is real when you play it.
export const CARDS = [
  {
    id: 'keris', name: 'Keris Lurus', cost: 1, icon: '🗡',
    terang: { text: 'Deal 9 damage', dmg: 9 },
    bayang: { text: 'Deal 5 damage, gain 6 Block', dmg: 5, block: 6 },
  },
  {
    id: 'perisai', name: 'Perisai Kulit', cost: 1, icon: '🛡',
    terang: { text: 'Gain 10 Block', block: 10 },
    bayang: { text: 'Gain 5 Block, deal 6 damage', block: 5, dmg: 6 },
  },
  {
    id: 'gamelan', name: 'Tabuh Gamelan', cost: 1, icon: '🔔',
    terang: { text: 'Draw 2 cards', draw: 2 },
    bayang: { text: 'Deal 7 damage, draw 1', dmg: 7, draw: 1 },
  },
  {
    id: 'api', name: 'Api Blencong', cost: 2, icon: '🔥',
    terang: { text: 'Deal 14 damage', dmg: 14 },
    bayang: { text: 'Deal 8 damage to ALL, lose 3 HP', dmgAll: 8, selfDmg: 3 },
  },
  {
    id: 'jamu', name: 'Jamu Pahit', cost: 1, icon: '🌿',
    terang: { text: 'Heal 8 HP', heal: 8 },
    bayang: { text: 'Poison enemy 6 (3 turns)', poison: 6 },
  },
  {
    id: 'tali', name: 'Tali Dalang', cost: 0, icon: '🧵',
    terang: { text: 'Gain 1 Energy, draw 1', energy: 1, draw: 1 },
    bayang: { text: 'Enemy loses 5 Strength this turn', weaken: 5 },
  },
  {
    id: 'bayu', name: 'Angin Bayu', cost: 1, icon: '🌬',
    terang: { text: 'Deal 6 damage twice', dmg: 6, hits: 2 },
    bayang: { text: 'Gain 12 Block, discard 1 random', block: 12, discardRandom: 1 },
  },
  {
    id: 'pusaka', name: 'Pusaka Leluhur', cost: 2, icon: '✨',
    terang: { text: 'Deal 11 damage, heal 4', dmg: 11, heal: 4 },
    bayang: { text: 'Deal 18 damage, lose 5 HP', dmg: 18, selfDmg: 5 },
  },
];

export function cardById(id) {
  return CARDS.find((c) => c.id === id);
}

// The starter deck: ten cards, heavy on the honest TERANG strikes,
// so flipping the lamp early is a real decision, not a free upgrade.
export function starterDeck() {
  return [
    'keris', 'keris', 'keris', 'keris',
    'perisai', 'perisai', 'perisai',
    'gamelan', 'tali', 'jamu',
  ];
}

// Three distinct draft choices after a won fight.
export function draftChoices(rng) {
  const pool = CARDS.map((c) => c.id);
  const picks = [];
  while (picks.length < 3) {
    const id = pool[Math.floor(rng() * pool.length)];
    if (!picks.includes(id)) picks.push(id);
  }
  return picks;
}
