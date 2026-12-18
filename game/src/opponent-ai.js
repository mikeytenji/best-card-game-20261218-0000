// opponent-ai.js — the Blight Keeper. Its next trick is always telegraphed as
// an INTENT with the suit that counters it, so the player can read and answer it.

export const INTENTS = [
  {
    id: 'blight', label: 'BLIGHT', counterSuit: 'soil',
    text: 'Withers your weakest plant', counterText: 'Counter: Soil plant',
  },
  {
    id: 'frost', label: 'FROST', counterSuit: 'sun',
    text: 'Freezes growth next turn', counterText: 'Counter: Sun plant',
  },
  {
    id: 'drought', label: 'DROUGHT', counterSuit: 'rain',
    text: 'Drains 2 sun-drops', counterText: 'Counter: Rain plant',
  },
  {
    id: 'swarm', label: 'SWARM', counterSuit: 'bee',
    text: 'Plants an extra card free', counterText: 'Counter: Pollinator plant',
  },
];

export function intentForRound(round) {
  return INTENTS[(round - 1) % INTENTS.length];
}

// Does the player currently hold the counter suit in any bed?
export function intentIsCountered(intent, playerPlants) {
  return playerPlants.some((card) => card && card.suit === intent.counterSuit);
}

// Choose the Keeper's plays: prefer the forecast suit, contest the lane where
// the player's plant is weakest, and never waste a 9 on an empty lane early.
// Returns a list of { handIndex, lane } in play order; state.js applies them.
export function chooseAiPlays(state, effectivePower) {
  const ai = state.opp;
  const plays = [];
  let energy = ai.energy;
  const takenLanes = new Set();
  const hand = ai.hand.map((card, handIndex) => ({ card, handIndex }));

  const laneScore = (lane) => {
    const foe = state.player.plants[lane];
    if (!foe) return 3; // an unopposed bloom is free score
    return 6 - Math.min(6, effectivePower(state, 'player', lane));
  };

  let guard = 0;
  while (guard++ < 4) {
    let best = null;
    for (const entry of hand) {
      if (plays.some((p) => p.handIndex === entry.handIndex)) continue;
      if (entry.card.cost > energy) continue;
      for (let lane = 0; lane < 3; lane++) {
        if (ai.plants[lane] || takenLanes.has(lane)) continue;
        let score = entry.card.value + laneScore(lane);
        if (entry.card.suit === state.seasonSuit) score += 3;
        // Hold the biggest card back while it cannot beat the plant opposite.
        const foe = state.player.plants[lane];
        if (foe && entry.card.value < effectivePower(state, 'player', lane)) score -= 4;
        if (!best || score > best.score) best = { ...entry, lane, score };
      }
    }
    if (!best) break;
    plays.push({ handIndex: best.handIndex, lane: best.lane });
    takenLanes.add(best.lane);
    energy -= best.card.cost;
    if (plays.length >= 2) break; // the Keeper plants at most two a turn
  }
  return plays;
}
