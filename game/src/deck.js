// deck.js — seeded randomness, deck building, shuffling and drawing.
// A fixed seed deals the same game every time (used by screenshots and tests).

import { cardPool } from './cards-data.js';

// mulberry32: small, fast, deterministic.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffledDeck(rng) {
  const deck = cardPool();
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = deck[i]; deck[i] = deck[j]; deck[j] = tmp;
  }
  return deck;
}

// Draw up to n cards into hand; reshuffle the discard pile when the deck runs out.
export function drawCards(side, n, rng) {
  const drawn = [];
  for (let k = 0; k < n; k++) {
    if (side.deck.length === 0) {
      if (side.discard.length === 0) break;
      side.deck = side.discard.splice(0);
      for (const card of side.deck) { card.stage = 0; card.frozen = false; }
      for (let i = side.deck.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        const tmp = side.deck[i]; side.deck[i] = side.deck[j]; side.deck[j] = tmp;
      }
    }
    const card = side.deck.pop();
    side.hand.push(card);
    drawn.push(card);
  }
  return drawn;
}
