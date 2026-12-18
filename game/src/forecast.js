// forecast.js — the season forecast: each round favours one suit (+2 power),
// and the next season is always shown so both gardeners can plan around it.

export const SEASONS = [
  { id: 'sunny', label: 'SUNNY', suit: 'sun', blurb: 'Sun plants +2 power' },
  { id: 'rainy', label: 'RAINY', suit: 'rain', blurb: 'Rain plants +2 power' },
  { id: 'loamy', label: 'LOAMY', suit: 'soil', blurb: 'Soil plants +2 power' },
  { id: 'bloomwind', label: 'BLOOMWIND', suit: 'bee', blurb: 'Pollinator plants +2 power' },
];

export function seasonForRound(round) {
  return SEASONS[(round - 1) % SEASONS.length];
}

export function nextSeason(round) {
  return SEASONS[round % SEASONS.length];
}

export function forecastBonus(card, round) {
  return card.suit === seasonForRound(round).suit ? 2 : 0;
}
