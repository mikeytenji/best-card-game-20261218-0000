// animations.js — feel: cards deal in one by one, slide and snap into beds,
// flip as the Keeper reveals them, banners pop, and a petal flourish rains
// over a win. All motion is CSS classes plus one small canvas particle burst.

export function dealIn(elements, instant) {
  elements.forEach((el, i) => {
    if (instant) return;
    el.classList.add('deal-in');
    el.style.animationDelay = (i * 90) + 'ms';
    el.addEventListener('animationend', () => {
      el.classList.remove('deal-in');
      el.style.animationDelay = '';
    }, { once: true });
  });
}

export function snapInto(el) {
  if (!el) return;
  el.classList.remove('snap-in');
  void el.offsetWidth; // restart the animation
  el.classList.add('snap-in');
}

export function flipReveal(el) {
  if (!el) return;
  el.classList.add('flip-in');
  el.addEventListener('animationend', () => el.classList.remove('flip-in'), { once: true });
}

export function shake(el) {
  if (!el) return;
  el.classList.remove('shake');
  void el.offsetWidth;
  el.classList.add('shake');
}

export function popBanner(el, text, kind) {
  el.textContent = text;
  el.className = 'show banner-' + (kind || 'combo');
  clearTimeout(popBanner.timer);
  popBanner.timer = setTimeout(() => { el.className = ''; }, 2600);
}

export function showToast(el, text) {
  el.textContent = text;
  el.className = 'show';
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => { el.className = ''; }, 3200);
}

// Falling petals on the overlay canvas, for wins and big blooms.
export function petalFlourish(canvas, count) {
  const ctx = canvas.getContext('2d');
  const colors = ['#e2547e', '#e8a812', '#2b7fd4', '#4caf50', '#ff8a5c'];
  const petals = [];
  for (let i = 0; i < (count || 90); i++) {
    petals.push({
      x: Math.random() * canvas.width,
      y: -30 - Math.random() * 260,
      r: 5 + Math.random() * 8,
      vy: 1.6 + Math.random() * 2.4,
      sway: Math.random() * Math.PI * 2,
      rot: Math.random() * Math.PI,
      color: colors[i % colors.length],
    });
  }
  let frames = 0;
  function tick() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of petals) {
      p.y += p.vy;
      p.sway += 0.04;
      p.x += Math.sin(p.sway) * 1.6;
      p.rot += 0.03;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    frames++;
    if (frames < 220) requestAnimationFrame(tick);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  requestAnimationFrame(tick);
}
