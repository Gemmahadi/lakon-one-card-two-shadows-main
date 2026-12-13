// LAKON combat engine: pure state transitions, no DOM. The UI in
// ui.js renders whatever this returns, and verify.mjs drives the
// same functions headlessly to prove win, lose, draft, branching
// and the boss-copy rule without a browser.
import { cardById, starterDeck, draftChoices } from './cards.js';
import { buildMap, makeEnemy, intentFor } from './enemies.js';

export function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function newRun(seed = 20261213) {
  const rng = makeRng(seed);
  return {
    rng,
    screen: 'map', // map | fight | draft | win | lose
    lamp: 'terang',
    lampMoved: false,
    act: 0,
    row: 0,
    map: buildMap(),
    player: { hp: 60, maxHp: 60, block: 0, energy: 3, maxEnergy: 3 },
    deck: shuffle(starterDeck(), rng),
    hand: [],
    discard: [],
    enemy: null,
    lastCard: null,
    turn: 1,
    log: ['The blencong lamp is lit. Choose a room.'],
    draft: [],
    roomsCleared: 0,
  };
}

export function shuffle(list, rng) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Rooms the player may enter next: the current row of the act.
export function roomChoices(state) {
  if (state.act >= state.map.length) return [];
  return state.map[state.act].rows[state.row] || [];
}

export function enterRoom(state, enemyId) {
  state.enemy = makeEnemy(enemyId);
  state.screen = 'fight';
  state.turn = 1;
  state.lastCard = null;
  state.player.block = 0;
  state.discard = [];
  state.deck = shuffle(state.deck.concat(state.hand), state.rng);
  state.hand = [];
  startTurn(state);
  log(state, `${state.enemy.name} steps behind the kelir. ${state.enemy.taunt}`);
  return state;
}

export function startTurn(state) {
  state.player.energy = state.player.maxEnergy;
  state.player.block = 0;
  state.lampMoved = false;
  drawCards(state, 5);
}

export function drawCards(state, n) {
  for (let i = 0; i < n; i++) {
    if (state.deck.length === 0) {
      if (state.discard.length === 0) return;
      state.deck = shuffle(state.discard, state.rng);
      state.discard = [];
    }
    state.hand.push(state.deck.pop());
  }
}

// The heart of LAKON: move the lamp at most once per turn. Every
// card in hand and the enemy intent re-read themselves instantly.
export function moveLamp(state) {
  if (state.screen !== 'fight' || state.lampMoved) return false;
  state.lamp = state.lamp === 'terang' ? 'bayang' : 'terang';
  state.lampMoved = true;
  log(state, state.lamp === 'terang'
    ? 'Lamp pulled near: shadows sharpen (TERANG).'
    : 'Lamp pushed far: shadows swell (BAYANG).');
  return true;
}

function damageEnemy(state, amount) {
  const e = state.enemy;
  const through = Math.max(0, amount - e.block);
  e.block = Math.max(0, e.block - amount);
  e.hp -= through;
  return through;
}

function damagePlayer(state, amount) {
  const p = state.player;
  const through = Math.max(0, amount - p.block);
  p.block = Math.max(0, p.block - amount);
  p.hp -= through;
  return through;
}

// Apply one effect block (a card half) for whoever plays it.
// `byPlayer` flips damage direction for the boss copy.
export function applyEffect(state, effect, byPlayer) {
  const p = state.player;
  const e = state.enemy;
  const hits = effect.hits || 1;
  for (let i = 0; i < hits; i++) {
    if (effect.dmg) {
      if (byPlayer) log(state, `Hit ${state.enemy.name} for ${damageEnemy(state, effect.dmg)}.`);
      else log(state, `The copy hits you for ${damagePlayer(state, effect.dmg)}.`);
    }
  }
  if (effect.dmgAll) {
    if (byPlayer) log(state, `Flames wash the screen: ${damageEnemy(state, effect.dmgAll)} damage.`);
    else log(state, `Copied flames wash over you: ${damagePlayer(state, effect.dmgAll)} damage.`);
  }
  if (effect.block) {
    if (byPlayer) { p.block += effect.block; log(state, `You gain ${effect.block} Block.`); }
    else { e.block += effect.block; log(state, `${e.name} gains ${effect.block} Block.`); }
  }
  if (effect.heal) {
    if (byPlayer) { p.hp = Math.min(p.maxHp, p.hp + effect.heal); log(state, `You heal ${effect.heal}.`); }
    else { e.hp = Math.min(e.maxHp, e.hp + effect.heal); log(state, `${e.name} heals ${effect.heal}.`); }
  }
  if (effect.poison && byPlayer) {
    e.poison = effect.poison; e.poisonTurns = 3;
    log(state, `${e.name} is poisoned (${effect.poison}/turn, 3 turns).`);
  }
  if (effect.weaken && byPlayer) {
    e.weaken += effect.weaken;
    log(state, `${e.name} weakens by ${effect.weaken} this turn.`);
  }
  if (byPlayer) {
    if (effect.draw) drawCards(state, effect.draw);
    if (effect.energy) p.energy += effect.energy;
    if (effect.discardRandom && state.hand.length) {
      const i = Math.floor(state.rng() * state.hand.length);
      const [gone] = state.hand.splice(i, 1);
      state.discard.push(gone);
      log(state, `The wind takes ${cardById(gone).name} from your hand.`);
    }
    if (effect.selfDmg) p.hp -= effect.selfDmg;
  } else if (effect.selfDmg) {
    e.hp -= effect.selfDmg;
  }
}

export function playCard(state, handIndex) {
  if (state.screen !== 'fight') return false;
  const id = state.hand[handIndex];
  if (!id) return false;
  const card = cardById(id);
  if (card.cost > state.player.energy) return false;
  state.player.energy -= card.cost;
  state.hand.splice(handIndex, 1);
  state.discard.push(id);
  state.lastCard = id;
  log(state, `You play ${card.name} (${state.lamp.toUpperCase()}): ${card[state.lamp].text}.`);
  applyEffect(state, card[state.lamp], true);
  checkFightEnd(state);
  return true;
}

export function endTurn(state) {
  if (state.screen !== 'fight') return state;
  const e = state.enemy;
  if (e.poisonTurns > 0 && e.hp > 0) {
    e.hp -= e.poison;
    e.poisonTurns -= 1;
    log(state, `Poison bites ${e.name} for ${e.poison}.`);
    if (checkFightEnd(state)) return state;
  }
  const intent = intentFor(e, state.lamp);
  if (intent.kind === 'attack') {
    log(state, `${e.name}: ${intent.label} — you take ${damagePlayer(state, intent.total)}.`);
    if (e.id === 'kuntilanak' && state.lamp === 'terang') {
      state.player.hp -= 2;
      log(state, 'Her shriek lingers: 2 more damage.');
    }
  } else if (intent.kind === 'buff') {
    e.strength += intent.amount;
    log(state, `${e.name} grows: +${intent.amount} Strength (now ${e.strength}).`);
  } else if (intent.kind === 'copy') {
    if (state.lastCard) {
      const card = cardById(state.lastCard);
      log(state, `Bayangan Dalang copies ${card.name} (${state.lamp.toUpperCase()}): ${card[state.lamp].text}.`);
      applyEffect(state, card[state.lamp], false);
    } else {
      log(state, 'Bayangan Dalang waits for a card worth copying.');
    }
  }
  e.weaken = 0;
  state.discard.push(...state.hand);
  state.hand = [];
  state.turn += 1;
  if (state.player.hp <= 0) {
    state.screen = 'lose';
    log(state, 'Your shadow falls off the screen.');
    return state;
  }
  if (checkFightEnd(state)) return state;
  startTurn(state);
  return state;
}

// Returns true when the fight just ended (draft, win, or lose).
export function checkFightEnd(state) {
  if (state.screen !== 'fight') return false;
  if (state.player.hp <= 0) {
    state.screen = 'lose';
    return true;
  }
  if (state.enemy && state.enemy.hp <= 0) {
    state.roomsCleared += 1;
    log(state, `${state.enemy.name} dissolves into smoke.`);
    const wasBoss = state.enemy.boss;
    state.deck = shuffle(state.deck.concat(state.hand, state.discard), state.rng);
    state.hand = [];
    state.discard = [];
    state.enemy = null;
    if (wasBoss) {
      state.screen = 'win';
      log(state, 'The dalang bows. The lakon is yours.');
    } else {
      state.draft = draftChoices(state.rng);
      state.screen = 'draft';
    }
    return true;
  }
  return false;
}

// Take a drafted card (or skip with null), then advance the map:
// next row, or next act, healing a little between acts.
export function takeDraft(state, cardId) {
  if (state.screen !== 'draft') return state;
  if (cardId) {
    state.deck.push(cardId);
    log(state, `${cardById(cardId).name} joins your deck (${state.deck.length} cards).`);
  } else {
    log(state, 'You leave the offered cards behind the screen.');
  }
  state.draft = [];
  state.row += 1;
  if (state.row >= state.map[state.act].rows.length) {
    state.act += 1;
    state.row = 0;
    if (state.act < state.map.length) {
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + 12);
      log(state, `Act ${state.act + 1} begins. You rest: +12 HP.`);
    }
  }
  state.screen = state.act >= state.map.length ? 'win' : 'map';
  return state;
}

export function log(state, line) {
  state.log.push(line);
  if (state.log.length > 40) state.log.splice(0, state.log.length - 40);
}
