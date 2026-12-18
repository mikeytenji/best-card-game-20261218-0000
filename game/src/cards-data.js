// cards-data.js — the four suits (colour AND shape) and every original plant card.
// A card's value is its strength in a bed; its cost is paid in sun-drops.

export const SUITS = {
  sun: {
    id: 'sun', name: 'Sun', shape: 'circle', color: '#e8a812', deep: '#9a6a00',
    soft: '#fff3cf', ability: 'Sunny forecast: grows one stage at once.',
  },
  rain: {
    id: 'rain', name: 'Rain', shape: 'drop', color: '#2b7fd4', deep: '#175a96',
    soft: '#dcefff', ability: 'On bloom: draw a card.',
  },
  soil: {
    id: 'soil', name: 'Soil', shape: 'triangle', color: '#a05a2c', deep: '#6e3c18',
    soft: '#f3e2cf', ability: 'Shielded: Blight cannot wither it.',
  },
  bee: {
    id: 'bee', name: 'Pollinator', shape: 'hexagon', color: '#e2547e', deep: '#a02c52',
    soft: '#ffe0ea', ability: 'On bloom: heal 1 heart.',
  },
};

export const SUIT_IDS = ['sun', 'rain', 'soil', 'bee'];

// Original plant names, values 2..9 for each suit.
const NAMES = {
  sun: ['Dawn Marigold', 'Amber Poppy', 'Solar Sage', 'Golden Broom', 'Helio Aster', 'Ember Dahlia', 'Crown Sunflower', 'Solstice Orchid'],
  rain: ['Mist Fern', 'Puddle Mint', 'Silver Rainbell', 'Brook Iris', 'Monsoon Lily', 'Cloud Hydrangea', 'Tempest Lotus', 'Deluge Camellia'],
  soil: ['Loam Clover', 'Clay Beet', 'Root Parsley', 'Terra Thyme', 'Granite Kale', 'Humus Hosta', 'Bedrock Burdock', 'Oldwood Mandrake'],
  bee: ['Clover Sprite', 'Nectar Thistle', 'Honey Lavender', 'Winged Foxglove', 'Pollen Peony', 'Hive Blossom', 'Queen Bee Balm', 'Amberwing Rose'],
};

export function costForValue(value) {
  if (value <= 3) return 1;
  if (value <= 5) return 2;
  if (value <= 7) return 3;
  return 4;
}

// One fresh card object. uid makes every physical card unique for animation keys.
let nextUid = 1;
export function makeCard(suit, value) {
  return {
    uid: nextUid++,
    suit,
    value,
    cost: costForValue(value),
    name: NAMES[suit][value - 2],
    stage: 0, // 0 seed, 1 sprout, 2 bloom
    frozen: false,
  };
}

// The full 32-card pool: every suit, values 2..9.
export function cardPool() {
  const pool = [];
  for (const suit of SUIT_IDS) {
    for (let value = 2; value <= 9; value++) pool.push(makeCard(suit, value));
  }
  return pool;
}

export const STAGE_NAMES = ['SEED', 'SPROUT', 'BLOOM'];
