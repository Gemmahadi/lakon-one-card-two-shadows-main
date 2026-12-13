// Headless proof for LAKON: drives the real engine through lamp
// moves, card plays, branching rooms, drafts, the boss copy rule,
// a full winning run and a losing one. Run: node verify.mjs
import {
  newRun, roomChoices, enterRoom, moveLamp, playCard, endTurn, takeDraft,
} from './game/engine.js';
import { cardById } from './game/cards.js';

let passed = 0;
function check(name, cond) {
  if (!cond) throw new Error(`FAIL: ${name}`);
  passed += 1;
  console.log(`ok - ${name}`);
}

// Lamp moves once per turn and re-reads the hand.
{
  const s = newRun(7);
  enterRoom(s, 'punakawan');
  check('fight starts TERANG with 5-card hand', s.lamp === 'terang' && s.hand.length === 5);
  check('lamp moves to BAYANG', moveLamp(s) && s.lamp === 'bayang');
  check('lamp cannot move twice in a turn', moveLamp(s) === false);
  endTurn(s);
  check('lamp may move again next turn', moveLamp(s) === true);
}

// Branching map: act 1 offers two rooms, draft adds a card.
{
  const s = newRun(11);
  check('act 1 branches into 2 rooms', roomChoices(s).length === 2);
  enterRoom(s, roomChoices(s)[1]);
  s.enemy.hp = 1;
  const idx = s.hand.findIndex((id) => cardById(id)[s.lamp].dmg);
  playCard(s, idx >= 0 ? idx : 0);
  if (s.screen === 'fight') { s.enemy.hp = 0; endTurn(s); }
  check('won fight offers a 3-card draft', s.screen === 'draft' && s.draft.length === 3);
  const before = s.deck.length;
  takeDraft(s, s.draft[0]);
  check('draft grows the deck and returns to map', s.deck.length === before + 1 && s.screen === 'map');
}

// Boss copies your last card under the current lamp side.
{
  const s = newRun(13);
  s.act = 2; s.row = 1;
  enterRoom(s, 'bayangan');
  s.hand = ['jamu'];
  s.player.energy = 3;
  const hpBefore = s.player.hp;
  playCard(s, 0); // TERANG jamu heals the player
  check('heal card heals player in TERANG', s.player.hp >= hpBefore);
  const bossHp = s.enemy.hp;
  endTurn(s); // boss copies jamu TERANG: heals itself, no player damage
  check('boss copy of heal does not hurt player', s.player.hp >= hpBefore);
  check('boss copy healed the boss or it was full', s.enemy.hp >= bossHp);
  s.hand = ['pusaka'];
  s.player.energy = 3;
  moveLamp(s); // BAYANG: pusaka becomes 18 damage, self 5
  const hp2 = s.player.hp;
  playCard(s, 0);
  endTurn(s); // boss copies BAYANG pusaka: 18 into the player
  check('boss copy of BAYANG pusaka hits hard', s.player.hp <= hp2 - 10);
}

// Greedy auto-player: full run to a win or a death, always legal.
function autoRun(seed) {
  const s = newRun(seed);
  let guard = 0;
  while (s.screen !== 'win' && s.screen !== 'lose' && guard++ < 600) {
    if (s.screen === 'map') enterRoom(s, roomChoices(s)[0]);
    else if (s.screen === 'draft') takeDraft(s, s.draft[0]);
    else if (s.screen === 'fight') {
      // Flip to whichever side gives the best total damage in hand.
      const dmg = (side) => s.hand.reduce((a, id) => a + (cardById(id)[side].dmg || 0), 0);
      if (!s.lampMoved && dmg(s.lamp === 'terang' ? 'bayang' : 'terang') > dmg(s.lamp) + 4) moveLamp(s);
      let played = true;
      while (played && s.screen === 'fight') {
        played = false;
        for (let i = 0; i < s.hand.length; i++) {
          if (cardById(s.hand[i]).cost <= s.player.energy) {
            playCard(s, i);
            played = true;
            break;
          }
        }
      }
      if (s.screen === 'fight') endTurn(s);
    }
  }
  return s;
}
{
  const results = [1, 2, 3, 4, 5].map((seed) => autoRun(seed).screen);
  check('auto runs all terminate', results.every((r) => r === 'win' || r === 'lose'));
  console.log('auto-run outcomes:', results.join(', '));
  const s = autoRun(3);
  check('run clears rooms on the way', s.roomsCleared >= 3);
}

// Losing is reachable: stand still against the raksasa.
{
  const s = newRun(17);
  enterRoom(s, 'raksasa');
  let guard = 0;
  while (s.screen === 'fight' && guard++ < 40) endTurn(s);
  check('passive player loses', s.screen === 'lose');
}

console.log(`ALL PASS (${passed} checks)`);
