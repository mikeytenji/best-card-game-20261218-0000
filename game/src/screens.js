// screens.js — title, how-to-play, reward draft, win and loss overlays.
// Each screen is plain DOM over the table, so screenshots show the real game.

import { SUITS, SUIT_IDS } from './cards-data.js';
import { BLOOM_TARGET, DIFFICULTIES, DRAFT_REWARDS } from './state.js';
import { suitIcon, plantArt } from './render-cards.js';
import { makeCard } from './cards-data.js';

function suitLegend() {
  return '<div class="suit-legend">' + SUIT_IDS.map((suit) =>
    '<div class="legend-item">' + suitIcon(suit, 44)
    + '<b>' + SUITS[suit].name.toUpperCase() + '</b><span>' + SUITS[suit].ability + '</span></div>',
  ).join('') + '</div>';
}

export function titleScreen(overlay, onStart) {
  const heroes = [makeCard('sun', 9), makeCard('bee', 8), makeCard('rain', 7)];
  overlay.innerHTML =
    '<div class="screen screen-title">'
    + '<div class="title-flowers">' + heroes.map((c) => plantArt(c, 2)).join('') + '</div>'
    + '<h1>GREENHOUSE<br>GAMBIT</h1>'
    + '<p class="tagline">A botanical card duel. Plant seeds, read the forecast,<br>'
    + 'counter the Blight Keeper, and bloom first.</p>'
    + '<p class="win-line">First to <b>' + BLOOM_TARGET + ' blooms</b> — or wither the rival to <b>0 hearts</b> — wins the greenhouse.</p>'
    + suitLegend()
    + '<div class="difficulty-row">'
    + Object.values(DIFFICULTIES).map((d) =>
      '<button type="button" class="difficulty" data-difficulty="' + d.id + '">'
      + '<b>' + d.label + '</b><span>' + d.blurb + '</span></button>').join('')
    + '</div>'
    + '<p class="keys-line">Keys 1-5 pick a card · A/D or arrows pick a bed · Enter plants · Space ends turn · H help · R rematch</p>'
    + '</div>';
  overlay.className = 'show';
  overlay.querySelectorAll('.difficulty').forEach((btn) => {
    btn.addEventListener('click', () => onStart(btn.dataset.difficulty));
  });
}

export function helpScreen(overlay, onClose) {
  overlay.innerHTML =
    '<div class="screen screen-help">'
    + '<h2>HOW TO PLAY</h2>'
    + '<div class="help-cols"><div>'
    + '<h3>Plant and grow</h3><p>Pick a card (click or 1-5), pick an empty bed (click or A/D), '
    + 'press Enter. Plants grow seed, sprout, then bloom over your next turns. '
    + 'A blooming plant contests its bed: higher power wins the lane, scores a bloom, '
    + 'and deals hearts damage. Unopposed blooms still score.</p>'
    + '<h3>Forecast</h3><p>Each round favours one suit for +2 power. The next season is shown — plan seeds for it.</p>'
    + '<h3>Counter the Keeper</h3><p>The Keeper intent is telegraphed every round. '
    + 'Keep a plant of the counter suit in any bed and the trick fizzles.</p>'
    + '</div><div>'
    + '<h3>Combos</h3><p><b>Pair</b> — two beds, same suit: +2 power each.<br>'
    + '<b>Sequence</b> — bed values run 4-5-6 style: +3 power to all.<br>'
    + '<b>Full Spectrum</b> — plant all four suits in a row: +1 bloom at once.<br>'
    + '<b>Bloom Chain</b> — two blooms in one turn: +1 bloom, +1 heart.</p>'
    + '<h3>Rewards</h3><p>Every third round, draft 1 of 3 greenhouse rewards.</p>'
    + suitLegend()
    + '</div></div>'
    + '<button type="button" class="big-button" id="help-close">Back to the beds (H)</button>'
    + '</div>';
  overlay.className = 'show';
  overlay.querySelector('#help-close').addEventListener('click', onClose);
}

export function draftScreen(overlay, onPick) {
  const icons = { heal: 'rain', energy: 'sun', draw: 'bee' };
  overlay.innerHTML =
    '<div class="screen screen-draft">'
    + '<h2>GREENHOUSE REWARD</h2>'
    + '<p class="tagline">The glasshouse offers one gift. Choose 1 of 3.</p>'
    + '<div class="draft-row">'
    + DRAFT_REWARDS.map((r, i) =>
      '<button type="button" class="draft-card" data-reward="' + r.id + '">'
      + suitIcon(icons[r.id], 64)
      + '<b>' + r.label + '</b><span>' + r.text + '</span>'
      + '<small>key ' + (i + 1) + '</small></button>').join('')
    + '</div></div>';
  overlay.className = 'show';
  overlay.querySelectorAll('.draft-card').forEach((btn) => {
    btn.addEventListener('click', () => onPick(btn.dataset.reward));
  });
}

export function endScreen(overlay, state, onRematch) {
  const won = state.winner === 'player';
  const heroes = [makeCard('bee', 9), makeCard('sun', 8), makeCard('soil', 7)];
  overlay.innerHTML =
    '<div class="screen screen-end ' + (won ? 'screen-win' : 'screen-loss') + '">'
    + '<div class="title-flowers">' + heroes.map((c) => plantArt(c, won ? 2 : 0)).join('') + '</div>'
    + '<h1>' + (won ? 'THE GREENHOUSE<br>IS YOURS!' : 'THE BLIGHT<br>TAKES THE GLASS') + '</h1>'
    + '<p class="tagline">' + (won
      ? 'Every bed in bloom. The Keeper tips a muddy hat and retreats.'
      : 'Your beds wither under grey glass. Plant again, gardener.') + '</p>'
    + '<div class="final-score">'
    + '<div><span>YOU</span><b>' + state.player.blooms + ' blooms · ' + state.player.hearts + ' hearts</b></div>'
    + '<div><span>KEEPER</span><b>' + state.opp.blooms + ' blooms · ' + state.opp.hearts + ' hearts</b></div>'
    + '</div>'
    + '<p class="stats-line">Rounds ' + state.round + ' · Cards planted ' + state.stats.played
    + ' · Combos ' + state.stats.combos + ' · Damage dealt ' + state.stats.damageDealt + '</p>'
    + '<button type="button" class="big-button" id="rematch">Rematch (R)</button>'
    + '</div>';
  overlay.className = 'show';
  overlay.querySelector('#rematch').addEventListener('click', onRematch);
}

export function hideOverlay(overlay) {
  overlay.className = '';
  overlay.innerHTML = '';
}
