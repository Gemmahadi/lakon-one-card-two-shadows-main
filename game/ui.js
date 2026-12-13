// LAKON presentation layer: renders engine state onto the kelir,
// wires mouse + keyboard, and stages screenshot scenes via ?scene=
// (fight, bayang, map, boss) so the cover shots are real renders of
// real game states, reached through the same engine calls a player
// makes. No network, no assets: emoji silhouettes and CSS light.
import {
  newRun, roomChoices, enterRoom, moveLamp, playCard, endTurn, takeDraft,
} from './engine.js';
import { cardById } from './cards.js';
import { ENEMIES, intentFor } from './enemies.js';

const hud = document.getElementById('hud');
const scene = document.getElementById('scene');
const handEl = document.getElementById('hand');
const logbar = document.getElementById('logbar');

let state = newRun();

function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function cardHtml(id, index) {
  const card = cardById(id);
  const playable = state.screen === 'fight' && card.cost <= state.player.energy;
  const half = (side) => `
    <div class="half ${state.lamp === side ? 'active' : 'inactive'}">
      <b>${side === 'terang' ? '☀ TERANG' : '🌙 BAYANG'}</b><br>${esc(card[side].text)}
    </div>`;
  return `
  <div class="card ${playable ? '' : 'unplayable'}" data-hand="${index}" title="Play ${esc(card.name)}">
    <div class="cost">${card.cost}</div>
    <div class="icon">${card.icon}</div>
    <div class="cname">${esc(card.name)}</div>
    ${half('terang')}${half('bayang')}
    <div class="key">${index !== null ? `key ${index + 1}` : ''}</div>
  </div>`;
}

function renderHud() {
  const p = state.player;
  const deckCount = state.deck.length + state.hand.length + state.discard.length;
  hud.innerHTML = `
    <span class="title">LAKON</span>
    <span class="pill">One Card, Two Shadows</span>
    <span class="pill">❤ HP ${p.hp}/${p.maxHp}</span>
    <span class="pill">🛡 Block ${p.block}</span>
    <span class="pill energy">⚡ Energy ${p.energy}/${p.maxEnergy}</span>
    <span class="pill">🂠 Deck ${deckCount} · draw ${state.deck.length} · discard ${state.discard.length}</span>
    <span class="pill">Act ${Math.min(state.act + 1, 3)}/3 · rooms cleared ${state.roomsCleared}</span>
    <span class="pill ${state.lamp === 'terang' ? 'lamp-on' : ''}">☀ TERANG</span>
    <span class="pill ${state.lamp === 'bayang' ? 'lamp-on' : ''}">🌙 BAYANG</span>`;
}

function renderFight() {
  const e = state.enemy;
  const intent = intentFor(e, state.lamp);
  const copyNote = e.boss && state.lastCard
    ? `will copy ${cardById(state.lastCard).name} (${state.lamp.toUpperCase()} half)`
    : e.boss ? 'plays your last card back at you' : `under ${state.lamp.toUpperCase()} light`;
  scene.className = state.lamp;
  scene.innerHTML = `
    <div class="kelir-frame"></div>
    <div class="intent">⚠ Intent: ${esc(intent.label)}<small>${esc(copyNote)}</small></div>
    <div class="enemy">
      <div class="face">${e.icon}</div>
      <div class="name">${esc(e.name)}${e.strength ? ` · +${e.strength} Str` : ''}${e.poisonTurns ? ` · ☠ ${e.poison}/turn` : ''}</div>
      <div class="hpbar"><div class="hpfill" style="width:${Math.max(0, (e.hp / e.maxHp) * 100)}%"></div></div>
      <div class="hptext">HP ${Math.max(0, e.hp)}/${e.maxHp}${e.block ? ` · 🛡 ${e.block}` : ''}</div>
    </div>
    <div class="lamp-orb">🪔</div>
    <div class="player-tag">🧑‍🎨 Dalang · ❤ ${state.player.hp} · 🛡 ${state.player.block} · ⚡ ${state.player.energy} · turn ${state.turn}</div>
    <div class="controls">
      <button id="lampBtn" ${state.lampMoved ? 'disabled' : ''}>🪔 Move lamp (L)${state.lampMoved ? ' — moved' : ''}</button>
      <button id="endBtn">End turn (E) ⏭</button>
    </div>`;
  handEl.innerHTML = state.hand.map((id, i) => cardHtml(id, i)).join('')
    || '<p style="padding:30px">Hand empty — end the turn.</p>';
  document.getElementById('lampBtn').onclick = () => { moveLamp(state); render(); };
  document.getElementById('endBtn').onclick = () => { endTurn(state); render(); };
  handEl.querySelectorAll('.card').forEach((el) => {
    el.onclick = () => { playCard(state, Number(el.dataset.hand)); render(); };
  });
}

function renderMap() {
  scene.className = 'terang';
  const rows = state.map[state.act].rows;
  const rowHtml = rows.map((rooms, r) => `
    <div class="map-row">
      <div class="rowlabel">${r < state.row ? '✓ cleared' : r === state.row ? '▶ choose' : '· ahead'}</div>
      ${rooms.map((id) => {
        const e = ENEMIES[id];
        const cls = r < state.row ? 'done' : r === state.row ? 'pickable' : 'locked';
        return `<div class="room ${cls}" data-room="${id}">
          <div class="face">${e.icon}</div>
          <div class="rname">${esc(e.name)}${e.boss ? ' 👑 BOSS' : ''}</div>
          <div class="rhp">HP ${e.hp} · ☀ ${esc(e.terang.label)} · 🌙 ${esc(e.bayang.label)}</div>
        </div>`;
      }).join('<div style="font-size:24px">⤵</div>')}
    </div>`).join('');
  scene.innerHTML = `
    <div class="kelir-frame"></div>
    <div class="map-wrap">
      <h2>🗺 Act ${state.act + 1} — the road behind the screen</h2>
      <p>Pick a room. Each shadow intends one thing in TERANG light and another in BAYANG — you move the lamp, once per turn.</p>
      ${rowHtml}
    </div>`;
  handEl.innerHTML = '';
  scene.querySelectorAll('.room.pickable').forEach((el) => {
    el.onclick = () => { enterRoom(state, el.dataset.room); render(); };
  });
}

function renderDraft() {
  scene.className = state.lamp;
  scene.innerHTML = `
    <div class="kelir-frame"></div>
    <div class="draft-wrap">
      <h2>🎴 The shadow dissolves — take one card</h2>
      <p>Every card reads two ways. Your deck now holds ${state.deck.length} cards.</p>
      <div class="draft-cards">${state.draft.map((id, i) => cardHtml(id, i)).join('')}</div>
      <button id="skipBtn">Skip — keep the deck lean</button>
    </div>`;
  handEl.innerHTML = '';
  scene.querySelectorAll('.card').forEach((el, i) => {
    el.onclick = () => { takeDraft(state, state.draft[i]); render(); };
  });
  document.getElementById('skipBtn').onclick = () => { takeDraft(state, null); render(); };
}

function renderEnd() {
  scene.className = state.screen === 'win' ? 'terang' : 'bayang';
  scene.innerHTML = `
    <div class="kelir-frame"></div>
    <div class="end-wrap">
      <h2>${state.screen === 'win' ? '🏆 LAKON COMPLETE' : '💀 THE SHADOW FALLS'}</h2>
      <p>${state.screen === 'win'
        ? `Bayangan Dalang bowed to the wrong card. Rooms cleared: ${state.roomsCleared}, HP left: ${state.player.hp}.`
        : `The lamp gutters out in Act ${state.act + 1}. Rooms cleared: ${state.roomsCleared}.`}</p>
      <button id="againBtn">🪔 Light the lamp again (R)</button>
    </div>`;
  handEl.innerHTML = '';
  document.getElementById('againBtn').onclick = restart;
}

function restart() {
  state = newRun(Math.floor(Math.random() * 1e9));
  render();
}

function render() {
  renderHud();
  if (state.screen === 'fight') renderFight();
  else if (state.screen === 'map') renderMap();
  else if (state.screen === 'draft') renderDraft();
  else renderEnd();
  logbar.innerHTML = state.log.slice(-3).map((l) => `<div>${esc(l)}</div>`).join('');
}

document.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (state.screen === 'fight') {
    if (k === 'l') { moveLamp(state); render(); }
    else if (k === 'e' || k === ' ') { ev.preventDefault(); endTurn(state); render(); }
    else if (/^[1-9]$/.test(k)) { playCard(state, Number(k) - 1); render(); }
  } else if (state.screen === 'map' && /^[1-9]$/.test(k)) {
    const choices = roomChoices(state);
    if (choices[Number(k) - 1]) { enterRoom(state, choices[Number(k) - 1]); render(); }
  } else if (state.screen === 'draft' && /^[1-3]$/.test(k)) {
    takeDraft(state, state.draft[Number(k) - 1]); render();
  } else if ((state.screen === 'win' || state.screen === 'lose') && k === 'r') {
    restart();
  }
});

// Screenshot staging: reach each scene through real engine calls.
const sceneParam = new URLSearchParams(location.search).get('scene');
if (sceneParam === 'fight' || sceneParam === 'bayang') {
  enterRoom(state, 'raksasa');
  if (sceneParam === 'bayang') moveLamp(state);
} else if (sceneParam === 'boss') {
  state.act = 2; state.row = 1;
  state.deck.push('api', 'pusaka', 'bayu');
  enterRoom(state, 'bayangan');
  playCard(state, 0);
} else if (sceneParam === 'draft') {
  enterRoom(state, 'punakawan');
  state.enemy.hp = 1;
  playCard(state, state.hand.findIndex((id) => cardById(id).terang.dmg) ?? 0);
}
render();
