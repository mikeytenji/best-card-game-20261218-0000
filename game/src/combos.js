// combos.js — the four visible combinations. Pair and Sequence are read from
// the three beds right now; Full Spectrum and Bloom Chain are tracked over play.

import { SUIT_IDS } from './cards-data.js';

// plants: array of 3 (card or null) for one side's beds.
// Returns { pairSuit, sequence, powerBonus: [per-lane bonus], labels: [] }
export function evaluateBedCombos(plants) {
  const powerBonus = [0, 0, 0];
  const labels = [];
  const present = plants.map((card, lane) => ({ card, lane })).filter((x) => x.card);

  // Pair: two beds sharing a suit give each of them +2 power.
  let pairSuit = null;
  for (const suit of SUIT_IDS) {
    const lanes = present.filter((x) => x.card.suit === suit).map((x) => x.lane);
    if (lanes.length >= 2) {
      pairSuit = suit;
      for (const lane of lanes) powerBonus[lane] += 2;
      labels.push({ kind: 'pair', text: 'PAIR +' + '2 POWER' });
      break;
    }
  }

  // Sequence: three beds whose values run consecutively (any order) give +3 to all.
  let sequence = false;
  if (present.length === 3) {
    const values = present.map((x) => x.card.value).sort((a, b) => a - b);
    if (values[1] === values[0] + 1 && values[2] === values[1] + 1) {
      sequence = true;
      for (let lane = 0; lane < 3; lane++) powerBonus[lane] += 3;
      labels.push({ kind: 'sequence', text: 'SEQUENCE ' + values.join('-') + '  +3 POWER' });
    }
  }

  return { pairSuit, sequence, powerBonus, labels };
}

// Full Spectrum: the last four cards a side played cover all four suits.
export function isFullSpectrum(recentSuits) {
  if (recentSuits.length < 4) return false;
  const last4 = recentSuits.slice(-4);
  return SUIT_IDS.every((suit) => last4.includes(suit));
}

// Bloom Chain: two or more blooms resolved in the same turn.
export function isBloomChain(bloomsThisTurn) {
  return bloomsThisTurn >= 2;
}
