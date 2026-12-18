// main.js — Greenhouse Gambit wiring: owns the live state, routes mouse and
// keyboard into the rules in state.js, turns rule events into sound, banners
// and card motion, and stages deterministic ?shot= scenes for screenshots.

import { makeCard } from './cards-data.js';
import {
  createGame, playCard, endPlayerTurn, applyDraftReward, DRAFT_REWARDS,
} from './state.js';
import { renderTable } from './render-table.js';
import { titleScreen, helpScreen, draftScreen, endScreen, hideOverlay } from './screens.js';
import { bindKeyboard } from './input.js';
import {
  dealIn, snapInto, flipReveal, shake, popBanner, showToast, petalFlourish,
} from './animations.js';
import * as sfx from './audio.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed')) || 20261218;

let state = createGame(seed, 'gardener');
let difficulty = 'gardener';
let mode = 'title'; // title | play | help | draft | over
let helpReturn = 'title';
const ui = { selectedHand: -1, selectedLane: 1, comboText: '' };

const overlay = document.getElementById('overlay');
const banner = document.getElementById('combo-banner');
const toast = document.getElementById('toast');
const petals = document.getElementById('petals');

function fitStage() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  document.getElementById('stage').style.transform =
    'translate(-50%, -50%) scale(' + scale + ')';
}
window.addEventListener('resize', fitStage);
fitStage();

function cardEl(uid) {
  return document.querySelector('[data-uid="' + uid + '"]');
}

// Translate rule events into sound, banners and motion after each render.
function playEvents(events) {
  for (const ev of events) {
    if (ev.type === 'plant') {
      sfx.playPlant();
      const el = cardEl(ev.card.uid);
      if (ev.who === 'opp') flipReveal(el); else snapInto(el);
      showToast(toast, (ev.who === 'player' ? 'You planted ' : 'Keeper planted ') + ev.card.name);
    } else if (ev.type === 'grow') {
      sfx.playGrow();
      snapInto(cardEl(ev.card.uid));
    } else if (ev.type === 'bloom') {
      sfx.playBloom();
      petalFlourish(petals, ev.who === 'player' ? 46 : 22);
      showToast(toast, ev.card.name + ' blooms! '
        + (ev.who === 'player' ? 'Keeper' : 'You') + ' take ' + ev.damage + ' heart damage.');
      shake(document.getElementById(ev.who === 'player' ? 'opp-hud' : 'player-hud'));
    } else if (ev.type === 'bloom-failed') {
      sfx.playHurt();
      showToast(toast, ev.card.name + ' blooms too weakly and withers.');
    } else if (ev.type === 'combo') {
      sfx.playCombo();
      popBanner(banner, ev.text, ev.kind);
    } else if (ev.type === 'intent-countered') {
      sfx.playCounter();
      popBanner(banner, ev.intent.label + ' COUNTERED!', 'counter');
    } else if (ev.type === 'intent-hits') {
      sfx.playHurt();
      showToast(toast, 'Keeper intent lands: ' + ev.intent.label + ' — ' + ev.intent.text + '.');
      shake(document.getElementById('beds'));
    } else if (ev.type === 'wither') {
      showToast(toast, ev.card.name + ' withers from Blight.');
    } else if (ev.type === 'frozen') {
      showToast(toast, ev.card.name + ' is frozen and cannot grow.');
    } else if (ev.type === 'win') {
      sfx.playWin();
      petalFlourish(petals, 130);
    } else if (ev.type === 'loss') {
      sfx.playLoss();
    }
  }
}

function render(dealHand) {
  renderTable(state, ui, handlers);
  if (dealHand) {
    dealIn([...document.querySelectorAll('#hand .card')], !!shot);
    document.querySelectorAll('#hand .card').forEach(() => sfx.playDeal());
  }
  const events = state.events.splice(0);
  if (!shot) playEvents(events);
}

function afterAction(dealHand) {
  render(dealHand);
  if (state.winner) {
    mode = 'over';
    setTimeout(() => endScreen(overlay, state, rematch), shot ? 0 : 650);
  } else if (state.draftPending && mode === 'play') {
    mode = 'draft';
    draftScreen(overlay, pickDraft);
  }
}

function pickDraft(rewardId) {
  applyDraftReward(state, rewardId);
  hideOverlay(overlay);
  mode = 'play';
  sfx.playCombo();
  afterAction(false);
  showToast(toast, 'Reward claimed. Round ' + state.round + ' — plant!');
}

function startGame(chosenDifficulty) {
  difficulty = chosenDifficulty || difficulty;
  state = createGame(seed + Math.floor(Math.random() * 100000), difficulty);
  ui.selectedHand = -1;
  ui.selectedLane = 1;
  hideOverlay(overlay);
  mode = 'play';
  afterAction(true);
  showToast(toast, 'Plant a seed in an empty bed. First to 8 blooms wins!');
}

function rematch() {
  if (mode === 'title') return;
  startGame(difficulty);
}

function tryPlant(lane) {
  if (mode !== 'play' || ui.selectedHand < 0) return;
  const card = state.player.hand[ui.selectedHand];
  if (!card) return;
  if (state.player.plants[lane]) {
    showToast(toast, 'That bed is full. Pick an empty bed.');
    return;
  }
  if (card.cost > state.player.energy) {
    showToast(toast, card.name + ' costs ' + card.cost + ' sun-drops. You have ' + state.player.energy + '.');
    shake(document.getElementById('energy'));
    return;
  }
  if (playCard(state, 'player', ui.selectedHand, lane)) {
    ui.selectedHand = -1;
    afterAction(false);
  }
}

const handlers = {
  onCard(i) {
    if (mode !== 'play') return;
    ui.selectedHand = ui.selectedHand === i ? -1 : i;
    sfx.playSelect();
    render(false);
  },
  onLane(lane) {
    if (mode !== 'play') return;
    ui.selectedLane = lane;
    if (ui.selectedHand >= 0) tryPlant(lane);
    else render(false);
  },
};

function doEndTurn() {
  if (mode !== 'play' || state.winner) return;
  ui.selectedHand = -1;
  endPlayerTurn(state);
  afterAction(true);
}

function toggleHelp() {
  if (mode === 'help') {
    if (helpReturn === 'title') { mode = 'title'; titleScreen(overlay, startGame); }
    else if (helpReturn === 'over') { mode = 'over'; endScreen(overlay, state, rematch); }
    else { mode = 'play'; hideOverlay(overlay); }
  } else if (mode !== 'draft') {
    helpReturn = mode;
    mode = 'help';
    helpScreen(overlay, toggleHelp);
  }
}

bindKeyboard({
  onNumber(i) {
    if (mode === 'draft' && DRAFT_REWARDS[i]) pickDraft(DRAFT_REWARDS[i].id);
    else if (mode === 'play' && state.player.hand[i]) handlers.onCard(i);
  },
  onLaneMove(dir) {
    if (mode !== 'play') return;
    ui.selectedLane = Math.max(0, Math.min(2, ui.selectedLane + dir));
    sfx.playSelect();
    render(false);
  },
  onConfirm() { tryPlant(ui.selectedLane); },
  onEndTurn: doEndTurn,
  onHelp: toggleHelp,
  onRematch: rematch,
});

document.getElementById('btn-end').addEventListener('click', doEndTurn);
document.getElementById('btn-help').addEventListener('click', toggleHelp);
document.getElementById('btn-sound').addEventListener('click', (event) => {
  sfx.setSoundEnabled(!sfx.soundEnabled());
  event.target.textContent = 'Sound: ' + (sfx.soundEnabled() ? 'on' : 'off');
});

// ---- deterministic screenshot scenes: real states, staged for the camera ----
function stageCover() {
  state = createGame(7, 'gardener');
  state.round = 4;
  state.seasonSuit = 'bee';
  state.intent = { id: 'swarm', label: 'SWARM', counterSuit: 'bee', text: 'Plants an extra card free', counterText: 'Counter: Pollinator plant' };
  const sun4 = makeCard('sun', 4); sun4.stage = 1;
  const rain5 = makeCard('rain', 5); rain5.stage = 2;
  const bee6 = makeCard('bee', 6); bee6.stage = 1;
  state.player.plants = [sun4, rain5, bee6];
  const soil7 = makeCard('soil', 7); soil7.stage = 1;
  const sun3 = makeCard('sun', 3); sun3.stage = 2;
  const rain8 = makeCard('rain', 8); rain8.stage = 0;
  state.opp.plants = [soil7, sun3, rain8];
  state.player.hand = [makeCard('soil', 9), makeCard('sun', 2), makeCard('bee', 7), makeCard('rain', 3), makeCard('soil', 5)];
  state.opp.hand = [makeCard('sun', 6), makeCard('rain', 4), makeCard('bee', 5), makeCard('soil', 3)];
  state.player.blooms = 5; state.player.hearts = 9;
  state.player.energy = 4; state.player.maxEnergy = 5;
  state.opp.blooms = 3; state.opp.hearts = 7;
  state.player.deck = state.player.deck.slice(0, 14);
  state.player.discard = state.player.deck.slice(0, 8);
  state.opp.deck = state.opp.deck.slice(0, 16);
  ui.selectedHand = 2;
  ui.selectedLane = 1;
  mode = 'play';
  render(false);
  banner.textContent = 'SEQUENCE 4-5-6  +3 POWER';
  banner.className = 'show banner-sequence';
}

function stageEnd(won) {
  state = createGame(11, 'gardener');
  state.round = won ? 9 : 8;
  state.winner = won ? 'player' : 'opp';
  state.phase = 'over';
  state.player.blooms = won ? 8 : 4;
  state.player.hearts = won ? 6 : 0;
  state.opp.blooms = won ? 5 : 8;
  state.opp.hearts = won ? 0 : 5;
  state.stats = { played: 17, combos: 6, bloomsScored: won ? 8 : 4, damageDealt: won ? 12 : 7 };
  const a = makeCard('bee', 8); a.stage = 2;
  const b = makeCard('sun', 7); b.stage = 1;
  state.player.plants = [a, null, b];
  const c = makeCard('soil', 6); c.stage = 1;
  state.opp.plants = [null, c, null];
  mode = 'over';
  render(false);
  endScreen(overlay, state, rematch);
}

if (shot === 'cover') stageCover();
else if (shot === 'win') stageEnd(true);
else if (shot === 'loss') stageEnd(false);
else if (shot === 'title') { mode = 'title'; render(false); titleScreen(overlay, startGame); }
else { mode = 'title'; render(false); titleScreen(overlay, startGame); }
