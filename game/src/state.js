// state.js — the whole duel as plain data plus the rules that move it.
// No DOM here: the same module runs in the browser and in headless tests.
// Win by reaching the bloom target or by withering the rival's hearts to zero.

import { SUITS } from './cards-data.js';
import { makeRng, shuffledDeck, drawCards } from './deck.js';
import { seasonForRound, forecastBonus } from './forecast.js';
import { evaluateBedCombos, isFullSpectrum, isBloomChain } from './combos.js';
import { intentForRound, intentIsCountered, chooseAiPlays } from './opponent-ai.js';

export const BLOOM_TARGET = 8;
export const DIFFICULTIES = {
  sprout: { id: 'sprout', label: 'SPROUT', oppHearts: 10, oppEnergyCap: 4, blurb: 'Gentle Keeper, 10 hearts' },
  gardener: { id: 'gardener', label: 'GARDENER', oppHearts: 12, oppEnergyCap: 5, blurb: 'A fair duel, 12 hearts' },
  blightlord: { id: 'blightlord', label: 'BLIGHT LORD', oppHearts: 14, oppEnergyCap: 6, blurb: 'Ruthless Keeper, 14 hearts' },
};

function makeSide(hearts) {
  return {
    hearts, blooms: 0, energy: 3, maxEnergy: 3,
    hand: [], deck: [], discard: [],
    plants: [null, null, null],
    recentSuits: [], spectrumArmed: true,
  };
}

export function createGame(seed, difficultyId) {
  const difficulty = DIFFICULTIES[difficultyId] || DIFFICULTIES.gardener;
  const rng = makeRng(seed);
  const state = {
    seed, difficulty: difficulty.id, rng,
    round: 1, phase: 'player', winner: null,
    player: makeSide(12), opp: makeSide(difficulty.oppHearts),
    seasonSuit: seasonForRound(1).suit,
    intent: intentForRound(1),
    events: [], log: [],
    stats: { played: 0, bloomsScored: 0, combos: 0, damageDealt: 0 },
    draftPending: false, energyDrainNext: 0,
  };
  state.player.deck = shuffledDeck(rng);
  state.opp.deck = shuffledDeck(rng);
  drawCards(state.player, 5, rng);
  drawCards(state.opp, 5, rng);
  return state;
}

export function sideOf(state, who) { return who === 'player' ? state.player : state.opp; }
export function rivalOf(who) { return who === 'player' ? 'opp' : 'player'; }

// A plant's fighting power right now: value + forecast + bed combos.
export function effectivePower(state, who, lane) {
  const side = sideOf(state, who);
  const card = side.plants[lane];
  if (!card) return 0;
  const combos = evaluateBedCombos(side.plants);
  return card.value + forecastBonus(card, state.round) + combos.powerBonus[lane];
}

export function activeCombos(state, who) {
  return evaluateBedCombos(sideOf(state, who).plants);
}

function pushEvent(state, type, data) {
  state.events.push({ type, ...data });
}

function checkWinner(state) {
  if (state.winner) return;
  if (state.opp.hearts <= 0 || state.player.blooms >= BLOOM_TARGET) state.winner = 'player';
  else if (state.player.hearts <= 0 || state.opp.blooms >= BLOOM_TARGET) state.winner = 'opp';
  if (state.winner) {
    state.phase = 'over';
    pushEvent(state, state.winner === 'player' ? 'win' : 'loss', {});
  }
}

// Plant a hand card into an empty bed. Returns true when the play was legal.
export function playCard(state, who, handIndex, lane) {
  if (state.winner || lane < 0 || lane > 2) return false;
  const side = sideOf(state, who);
  const card = side.hand[handIndex];
  if (!card || side.plants[lane] || card.cost > side.energy) return false;
  side.hand.splice(handIndex, 1);
  side.energy -= card.cost;
  card.stage = 0;
  // Sun plants leap a stage in sunny weather.
  if (card.suit === 'sun' && state.seasonSuit === 'sun') card.stage = 1;
  side.plants[lane] = card;
  side.recentSuits.push(card.suit);
  if (who === 'player') state.stats.played++;
  pushEvent(state, 'plant', { who, lane, card });

  // Full Spectrum: last four planted cover all four suits.
  if (side.spectrumArmed && isFullSpectrum(side.recentSuits)) {
    side.spectrumArmed = false;
    side.blooms += 1;
    const rivalSide = sideOf(state, rivalOf(who));
    rivalSide.hearts = Math.max(0, rivalSide.hearts - 1);
    if (who === 'player') { state.stats.combos++; state.stats.damageDealt += 1; }
    pushEvent(state, 'combo', { who, kind: 'spectrum', text: 'FULL SPECTRUM  +1 BLOOM' });
    checkWinner(state);
  }
  if (!isFullSpectrum(side.recentSuits)) side.spectrumArmed = true;

  const combos = evaluateBedCombos(side.plants);
  const comboKeys = combos.labels.map((l) => l.text);
  for (const label of combos.labels) {
    if (side.lastComboKeys && side.lastComboKeys.includes(label.text)) continue;
    pushEvent(state, 'combo', { who, kind: label.kind, text: label.text });
    if (who === 'player') state.stats.combos++;
  }
  side.lastComboKeys = comboKeys;
  return true;
}

// Grow one side's plants; stage-2 plants bloom and contest their lane.
function growAndBloom(state, who) {
  const side = sideOf(state, who);
  const rival = sideOf(state, rivalOf(who));
  let blooms = 0;
  for (let lane = 0; lane < 3; lane++) {
    const card = side.plants[lane];
    if (!card) continue;
    if (card.frozen) {
      card.frozen = false;
      pushEvent(state, 'frozen', { who, lane, card });
      continue;
    }
    card.stage += 1;
    if (card.stage < 2) {
      pushEvent(state, 'grow', { who, lane, card });
      continue;
    }
    // Bloom: contest the lane against whatever faces it.
    const myPower = effectivePower(state, who, lane);
    const foe = rival.plants[lane];
    const foePower = foe ? effectivePower(state, rivalOf(who), lane) : 0;
    side.plants[lane] = null;
    side.discard.push(card);
    if (myPower >= foePower) {
      blooms++;
      side.blooms += 1;
      const damage = foe ? Math.min(2, 1 + Math.floor((myPower - foePower) / 3)) : 1;
      rival.hearts = Math.max(0, rival.hearts - damage);
      if (foe) { rival.plants[lane] = null; rival.discard.push(foe); }
      if (card.suit === 'rain') drawCards(side, 1, state.rng);
      if (card.suit === 'bee') side.hearts = Math.min(14, side.hearts + 1);
      if (who === 'player') { state.stats.bloomsScored++; state.stats.damageDealt += damage; }
      pushEvent(state, 'bloom', { who, lane, card, damage, beat: foe || null });
    } else {
      pushEvent(state, 'bloom-failed', { who, lane, card, foe });
    }
    checkWinner(state);
    if (state.winner) return;
  }
  if (isBloomChain(blooms)) {
    side.blooms += 1;
    side.hearts = Math.min(14, side.hearts + 1);
    if (who === 'player') state.stats.combos++;
    pushEvent(state, 'combo', { who, kind: 'chain', text: 'BLOOM CHAIN  +1 BLOOM, +1 HEART' });
    checkWinner(state);
  }
}

// The Keeper's telegraphed trick lands unless the player holds its counter suit.
function resolveIntent(state) {
  const intent = state.intent;
  if (intentIsCountered(intent, state.player.plants)) {
    pushEvent(state, 'intent-countered', { intent });
    return;
  }
  pushEvent(state, 'intent-hits', { intent });
  if (intent.id === 'blight') {
    let weakest = -1;
    for (let lane = 0; lane < 3; lane++) {
      const card = state.player.plants[lane];
      if (!card || card.suit === 'soil') continue; // Soil is shielded
      if (weakest === -1 || card.value < state.player.plants[weakest].value) weakest = lane;
    }
    if (weakest >= 0) {
      const card = state.player.plants[weakest];
      state.player.plants[weakest] = null;
      state.player.discard.push(card);
      pushEvent(state, 'wither', { lane: weakest, card });
    }
  } else if (intent.id === 'frost') {
    for (const card of state.player.plants) if (card) card.frozen = true;
  } else if (intent.id === 'drought') {
    state.energyDrainNext = 2;
  } else if (intent.id === 'swarm') {
    // One extra free planting, if a bed and a card allow it.
    const lane = state.opp.plants.findIndex((p) => !p);
    if (lane >= 0 && state.opp.hand.length > 0) {
      const cheapest = state.opp.hand.reduce((a, c, i) => (c.cost < state.opp.hand[a].cost ? i : a), 0);
      const card = state.opp.hand.splice(cheapest, 1)[0];
      card.stage = 0;
      state.opp.plants[lane] = card;
      pushEvent(state, 'plant', { who: 'opp', lane, card });
    }
  }
}

// Player ends the turn: the Keeper grows, blooms, plants, and strikes.
export function endPlayerTurn(state) {
  if (state.winner || state.phase !== 'player') return;
  state.phase = 'opp';
  growAndBloom(state, 'opp');
  if (!state.winner) {
    drawCards(state.opp, 1, state.rng);
    const plays = chooseAiPlays(state, effectivePower);
    // Play highest hand index first so earlier indices stay valid.
    for (const play of [...plays].sort((a, b) => b.handIndex - a.handIndex)) {
      playCard(state, 'opp', play.handIndex, play.lane);
      if (state.winner) break;
    }
  }
  if (!state.winner) resolveIntent(state);
  if (state.winner) return;
  startPlayerTurn(state);
}

// A new round: season turns, intent changes, energy refills, plants grow.
export function startPlayerTurn(state) {
  state.round += 1;
  state.seasonSuit = seasonForRound(state.round).suit;
  state.intent = intentForRound(state.round);
  const cap = state.difficulty === 'sprout' ? 5 : 6;
  state.player.maxEnergy = Math.min(cap, state.player.maxEnergy + 1);
  state.opp.maxEnergy = Math.min(
    (DIFFICULTIES[state.difficulty] || DIFFICULTIES.gardener).oppEnergyCap,
    state.opp.maxEnergy + 1,
  );
  state.opp.energy = state.opp.maxEnergy;
  state.player.energy = Math.max(0, state.player.maxEnergy - state.energyDrainNext);
  state.energyDrainNext = 0;
  growAndBloom(state, 'player');
  if (state.winner) return;
  drawCards(state.player, 1, state.rng);
  state.phase = 'player';
  // Every third round the greenhouse offers a reward draft.
  if (state.round % 3 === 0) state.draftPending = true;
  pushEvent(state, 'round', { round: state.round });
}

// Draft rewards: pick 1 of 3 between rounds.
export const DRAFT_REWARDS = [
  { id: 'heal', label: 'RAIN BARREL', text: 'Heal 3 hearts' },
  { id: 'energy', label: 'GLASS ROOF', text: '+1 max sun-drops, refill now' },
  { id: 'draw', label: 'SEED VAULT', text: 'Draw 3 cards' },
];

export function applyDraftReward(state, rewardId) {
  if (rewardId === 'heal') state.player.hearts = Math.min(14, state.player.hearts + 3);
  else if (rewardId === 'energy') {
    state.player.maxEnergy = Math.min(7, state.player.maxEnergy + 1);
    state.player.energy = state.player.maxEnergy;
  } else if (rewardId === 'draw') drawCards(state.player, 3, state.rng);
  state.draftPending = false;
  pushEvent(state, 'draft', { rewardId });
}

export function suitName(suit) { return SUITS[suit].name; }
