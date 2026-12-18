// render-cards.js — one card, drawn big and readable: huge value, suit told
// apart by colour AND shape, sun-drop cost, and a plant painted in SVG shapes
// (stem, leaves, petals, pot) that grows with the card's stage. No images.

import { SUITS, STAGE_NAMES } from './cards-data.js';

// The suit glyph: circle / drop / triangle / hexagon.
export function suitIcon(suit, size) {
  const s = SUITS[suit];
  const shapes = {
    sun: '<circle cx="20" cy="20" r="11" fill="' + s.color + '" stroke="' + s.deep + '" stroke-width="3"/>'
      + '<g stroke="' + s.deep + '" stroke-width="3" stroke-linecap="round">'
      + '<path d="M20 2v5M20 33v5M2 20h5M33 20h5M7 7l3.5 3.5M29.5 29.5L33 33M33 7l-3.5 3.5M10.5 29.5L7 33"/></g>',
    rain: '<path d="M20 3 C20 3 7 19 7 27 a13 11 0 0 0 26 0 C33 19 20 3 20 3Z" fill="' + s.color + '" stroke="' + s.deep + '" stroke-width="3"/>'
      + '<ellipse cx="15" cy="27" rx="3.4" ry="5" fill="#ffffff" opacity="0.55"/>',
    soil: '<path d="M20 5 L36 34 L4 34 Z" fill="' + s.color + '" stroke="' + s.deep + '" stroke-width="3" stroke-linejoin="round"/>'
      + '<path d="M13 26h14" stroke="#ffffff" stroke-width="3.4" stroke-linecap="round" opacity="0.7"/>',
    bee: '<path d="M20 3 L34 11.5 L34 28.5 L20 37 L6 28.5 L6 11.5 Z" fill="' + s.color + '" stroke="' + s.deep + '" stroke-width="3" stroke-linejoin="round"/>'
      + '<circle cx="20" cy="20" r="5" fill="#ffffff" opacity="0.85"/>',
  };
  return '<svg class="suit-icon" width="' + size + '" height="' + size + '" viewBox="0 0 40 40" aria-hidden="true">'
    + shapes[suit] + '</svg>';
}

function petalRing(cx, cy, radius, count, color, deep) {
  let out = '';
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    out += '<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="' + (radius * 0.62).toFixed(1)
      + '" ry="' + (radius * 0.4).toFixed(1) + '" fill="' + color + '" stroke="' + deep + '" stroke-width="1.6"'
      + ' transform="rotate(' + Math.round(angle * 180 / Math.PI) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"/>';
  }
  return out;
}

// The plant portrait. stage: 0 seed mound, 1 leafy sprout, 2 full bloom.
// Hand cards always show the bloom they promise.
export function plantArt(card, stage) {
  const s = SUITS[card.suit];
  const shown = stage === undefined ? 2 : stage;
  let body = '';
  // Soil mound and terracotta pot, shared by every stage.
  body += '<path d="M18 92 L82 92 L74 116 L26 116 Z" fill="#c96f4a" stroke="#8f4526" stroke-width="3" stroke-linejoin="round"/>';
  body += '<rect x="13" y="84" width="74" height="11" rx="4" fill="#e08a5f" stroke="#8f4526" stroke-width="3"/>';
  if (shown === 0) {
    body += '<ellipse cx="50" cy="82" rx="26" ry="7" fill="#7a4a28"/>';
    body += '<ellipse cx="50" cy="76" rx="7" ry="9" fill="' + s.color + '" stroke="' + s.deep + '" stroke-width="2.4"/>';
    body += '<path d="M50 68 q-3 -8 -10 -9 M50 68 q3 -8 10 -9" stroke="#3e8e4f" stroke-width="3.4" fill="none" stroke-linecap="round"/>';
  } else {
    const topY = shown === 1 ? 44 : 34;
    body += '<path d="M50 86 C47 66 53 54 50 ' + topY + '" stroke="#2f7d3e" stroke-width="5" fill="none" stroke-linecap="round"/>';
    body += '<path d="M50 68 q-20 -2 -26 -18 q18 -2 26 12Z" fill="#4caf50" stroke="#2f7d3e" stroke-width="2.4"/>';
    body += '<path d="M51 60 q20 -4 25 -20 q-18 0 -25 14Z" fill="#66bb6a" stroke="#2f7d3e" stroke-width="2.4"/>';
    if (shown === 1) {
      body += '<circle cx="50" cy="38" r="11" fill="' + s.soft + '" stroke="' + s.deep + '" stroke-width="3"/>';
      body += '<path d="M42 30 q8 -9 16 0 q-8 5 -16 0Z" fill="' + s.color + '"/>';
    } else {
      const petals = 5 + (card.value % 4);
      body += petalRing(50, 30, 17, petals, s.color, s.deep);
      body += '<circle cx="50" cy="30" r="10" fill="#fff7e0" stroke="' + s.deep + '" stroke-width="2.6"/>';
      body += '<circle cx="46" cy="28" r="1.8" fill="' + s.deep + '"/><circle cx="54" cy="28" r="1.8" fill="' + s.deep + '"/>';
      body += '<path d="M45 34 q5 4 10 0" stroke="' + s.deep + '" stroke-width="2.2" fill="none" stroke-linecap="round"/>';
    }
  }
  if (card.frozen) {
    body += '<g stroke="#7fc4e8" stroke-width="3" stroke-linecap="round" opacity="0.9">'
      + '<path d="M22 18v22M13 29h18M16 22l12 14M28 22L16 36"/></g>';
  }
  return '<svg class="plant-art" viewBox="0 0 100 122" aria-hidden="true">' + body + '</svg>';
}

// A full card element. opts: { sizeClass, power, stage, selected, affordable, keyHint }
export function cardElement(card, opts) {
  const o = opts || {};
  const s = SUITS[card.suit];
  const el = document.createElement('div');
  el.className = 'card ' + (o.sizeClass || 'card-hand')
    + (o.selected ? ' selected' : '')
    + (o.affordable === false ? ' unaffordable' : '');
  el.style.setProperty('--suit', s.color);
  el.style.setProperty('--suit-deep', s.deep);
  el.style.setProperty('--suit-soft', s.soft);
  el.dataset.uid = String(card.uid);
  const power = o.power === undefined ? card.value : o.power;
  const boosted = power !== card.value;
  el.innerHTML =
    '<div class="card-top">'
    + '<div class="card-value' + (boosted ? ' boosted' : '') + '">' + power + '</div>'
    + '<div class="card-suit">' + suitIcon(card.suit, 34) + '<span>' + s.name.toUpperCase() + '</span></div>'
    + '<div class="card-cost" title="Sun-drop cost"><span>' + card.cost + '</span></div>'
    + '</div>'
    + '<div class="card-art">' + plantArt(card, o.stage) + '</div>'
    + '<div class="card-name">' + card.name + '</div>'
    + (o.stage !== undefined
      ? '<div class="card-stage stage-' + o.stage + '">' + STAGE_NAMES[o.stage] + (card.frozen ? ' · FROZEN' : '') + '</div>'
      : '<div class="card-ability">' + s.ability + '</div>')
    + (o.keyHint ? '<div class="key-hint">' + o.keyHint + '</div>' : '');
  return el;
}

// The Keeper's face-down card: deep green glasshouse panes.
export function cardBackElement(sizeClass) {
  const el = document.createElement('div');
  el.className = 'card-back ' + (sizeClass || '');
  el.innerHTML = '<svg viewBox="0 0 100 140" aria-hidden="true">'
    + '<path d="M50 12 L86 44 L86 128 L14 128 L14 44 Z" fill="#1e5c3a" stroke="#ffd98a" stroke-width="4" stroke-linejoin="round"/>'
    + '<path d="M50 12 V128 M14 44 H86 M14 86 H86" stroke="#ffd98a" stroke-width="2.4" opacity="0.75"/>'
    + '<circle cx="50" cy="66" r="13" fill="#e2547e" stroke="#ffd98a" stroke-width="3"/>'
    + '<path d="M50 79 v22 M50 92 q-12 -2 -16 -12 M50 96 q12 -2 16 -12" stroke="#8fe3a8" stroke-width="4" fill="none" stroke-linecap="round"/>'
    + '</svg>';
  return el;
}
