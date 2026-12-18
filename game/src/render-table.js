// render-table.js — paints the whole table from state: both HUDs (blooms and
// hearts always visible), the forecast + telegraphed intent strip, the three
// beds with both gardeners' plants, the player's big hand, energy and piles.

import { SUITS } from './cards-data.js';
import { BLOOM_TARGET, effectivePower, activeCombos } from './state.js';
import { seasonForRound, nextSeason } from './forecast.js';
import { intentIsCountered } from './opponent-ai.js';
import { cardElement, cardBackElement, suitIcon } from './render-cards.js';

function heartsRow(hearts) {
  let out = '<span class="hearts">';
  for (let i = 0; i < Math.max(0, hearts); i++) out += '<span class="heart">♥</span>';
  return out + '</span> <b>' + hearts + '</b>';
}

function hudHtml(label, side, who) {
  if (who === 'player') {
    return '<div class="hud-name hud-name-player">' + label + '</div>'
      + '<div class="hud-line"><span class="bloom-score">✿ BLOOMS <b>' + side.blooms + ' / ' + BLOOM_TARGET + '</b></span></div>'
      + '<div class="hud-line"><span class="hud-hearts">' + heartsRow(side.hearts) + ' hearts</span></div>';
  }
  return '<div class="hud-name hud-name-' + who + '">' + label + '</div>'
    + '<div class="hud-line"><span class="bloom-score">✿ BLOOMS <b>' + side.blooms + ' / ' + BLOOM_TARGET + '</b></span>'
    + '<span class="hud-hearts">' + heartsRow(side.hearts) + '</span></div>';
}

export function renderTable(state, ui, handlers) {
  const $ = (id) => document.getElementById(id);

  $('opp-hud').innerHTML = hudHtml('BLIGHT KEEPER', state.opp, 'opp');
  $('player-hud').innerHTML = hudHtml('YOU · HEAD GARDENER', state.player, 'player')
    + '<div class="hud-sub">Round ' + state.round + ' · first to ' + BLOOM_TARGET + ' blooms or 0 hearts wins</div>';

  // Opponent hand: face-down backs, count always honest.
  const oppHand = $('opp-hand');
  oppHand.innerHTML = '';
  const oppLabel = document.createElement('div');
  oppLabel.className = 'opp-hand-label';
  oppLabel.textContent = 'KEEPER HAND · ' + state.opp.hand.length;
  oppHand.appendChild(oppLabel);
  state.opp.hand.forEach(() => oppHand.appendChild(cardBackElement('back-small')));

  // Forecast + intent strip: what the season favours, what the Keeper plans.
  const season = seasonForRound(state.round);
  const upcoming = nextSeason(state.round);
  const countered = intentIsCountered(state.intent, state.player.plants);
  $('forecast-strip').innerHTML =
    '<div class="forecast-box">'
    + '<span class="strip-title">FORECAST</span>'
    + suitIcon(season.suit, 30)
    + '<b>' + season.label + '</b><span>' + season.blurb + '</span>'
    + '<span class="next-season">next: ' + upcoming.label + '</span>'
    + '</div>'
    + '<div class="intent-box' + (countered ? ' countered' : '') + '">'
    + '<span class="strip-title">KEEPER INTENT</span>'
    + '<b class="intent-label">' + state.intent.label + '</b>'
    + '<span>' + state.intent.text + '</span>'
    + suitIcon(state.intent.counterSuit, 30)
    + '<span class="counter-text">' + (countered ? 'COUNTERED ✓' : state.intent.counterText) + '</span>'
    + '</div>';

  // The three beds: Keeper plant above, yours below, power compared in between.
  const beds = $('beds');
  beds.innerHTML = '<div class="beds-owner beds-owner-left">KEEPER PLANTS</div>'
    + '<div class="beds-owner beds-owner-right">YOUR PLANTS</div>';
  const bedNames = ['WEST BED', 'GLASS BED', 'EAST BED'];
  for (let lane = 0; lane < 3; lane++) {
    const col = document.createElement('div');
    col.className = 'bed' + (ui.selectedLane === lane ? ' bed-selected' : '')
      + (ui.selectedHand >= 0 && !state.player.plants[lane] ? ' bed-open' : '');
    col.dataset.lane = String(lane);
    const name = document.createElement('div');
    name.className = 'bed-name';
    name.textContent = bedNames[lane] + '  ·  ' + 'ABC'[lane];

    const oppSlot = document.createElement('div');
    oppSlot.className = 'slot slot-opp';
    if (state.opp.plants[lane]) {
      oppSlot.appendChild(cardElement(state.opp.plants[lane], {
        sizeClass: 'card-bed', stage: state.opp.plants[lane].stage,
        power: effectivePower(state, 'opp', lane),
      }));
    } else {
      oppSlot.innerHTML = '<div class="slot-empty">empty bed</div>';
    }
    col.appendChild(oppSlot);

    const vs = document.createElement('div');
    vs.className = 'versus';
    const myPower = effectivePower(state, 'player', lane);
    const foePower = effectivePower(state, 'opp', lane);
    vs.innerHTML = state.player.plants[lane] || state.opp.plants[lane]
      ? '<span class="vs-foe">' + foePower + '</span><span class="vs-mark">VS</span><span class="vs-me">' + myPower + '</span>'
      : '<span class="vs-mark">·</span>';
    col.appendChild(vs);

    const mySlot = document.createElement('div');
    mySlot.className = 'slot slot-me';
    if (state.player.plants[lane]) {
      mySlot.appendChild(cardElement(state.player.plants[lane], {
        sizeClass: 'card-bed', stage: state.player.plants[lane].stage,
        power: myPower,
      }));
    } else {
      mySlot.innerHTML = '<div class="slot-empty slot-plant-here">'
        + (ui.selectedHand >= 0 ? 'PLANT HERE<br><small>Enter</small>' : 'empty bed') + '</div>';
    }
    col.appendChild(mySlot);
    col.appendChild(name);
    col.addEventListener('click', () => handlers.onLane(lane));
    beds.appendChild(col);
  }

  // Active combo readout under the beds is folded into the banner by main.js;
  // here we expose it for the status line.
  const combos = activeCombos(state, 'player');
  ui.comboText = combos.labels.map((l) => l.text).join('  +  ');

  // Player hand: big cards, number keys printed on them.
  const hand = $('hand');
  hand.innerHTML = '';
  state.player.hand.forEach((card, i) => {
    const el = cardElement(card, {
      sizeClass: 'card-hand',
      selected: ui.selectedHand === i,
      affordable: card.cost <= state.player.energy,
      keyHint: String(i + 1),
    });
    el.addEventListener('click', () => handlers.onCard(i));
    hand.appendChild(el);
  });
  if (state.player.hand.length === 0) {
    hand.innerHTML = '<div class="hand-empty">No cards — end the turn to draw.</div>';
  }

  // Sun-drop energy pips.
  let pips = '<div class="energy-label">SUN-DROPS</div><div class="pips">';
  for (let i = 0; i < state.player.maxEnergy; i++) {
    pips += '<span class="pip' + (i < state.player.energy ? ' pip-full' : '') + '"></span>';
  }
  pips += '</div><div class="energy-num">' + state.player.energy + ' / ' + state.player.maxEnergy + '</div>';
  $('energy').innerHTML = pips;

  $('piles').innerHTML =
    '<div class="pile"><b>' + state.player.deck.length + '</b><span>DECK</span></div>'
    + '<div class="pile pile-discard"><b>' + state.player.discard.length + '</b><span>DISCARD</span></div>'
    + '<div class="pile"><b>' + state.opp.deck.length + '</b><span>KEEPER DECK</span></div>';

  $('btn-end').disabled = state.phase !== 'player' || !!state.winner;
  document.getElementById('status').textContent =
    'Round ' + state.round + '. You ' + state.player.blooms + ' blooms, ' + state.player.hearts
    + ' hearts. Keeper ' + state.opp.blooms + ' blooms, ' + state.opp.hearts + ' hearts. '
    + season.label + ' forecast. Keeper intent ' + state.intent.label + '.';
}

export function suitChip(suit) {
  return '<span class="suit-chip" style="--suit:' + SUITS[suit].color + '">'
    + suitIcon(suit, 22) + SUITS[suit].name + '</span>';
}
