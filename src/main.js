import './style.css';
import { CATEGORIES, SERVICES } from './data.js';
import { initBooking, fmtDuration, fmtPrice } from './booking.js';
import { soonest, fmtTime } from './slots.js';

const $ = (sel, root = document) => root.querySelector(sel);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- price list, from the same data as the booking card
$('[data-prices]').innerHTML = CATEGORIES.map((c) => {
  const rows = SERVICES.filter((s) => s.cat === c.id)
    .map(
      (s) => `<li class="price">
        <span class="price__name">${s.name}</span>
        <span class="price__dots" aria-hidden="true"></span>
        <span class="price__time">${fmtDuration(s.minutes)}</span>
        <span class="price__amt">${fmtPrice(s)}</span>
        <a class="price__book" href="#rezerwacja" data-book="${s.id}" aria-label="Zarezerwuj: ${s.name}"><svg class="i" aria-hidden="true"><use href="#i-arrow" /></svg></a>
      </li>`
    )
    .join('');
  return `<section class="prices__group" aria-labelledby="cat-${c.id}">
    <h3 class="prices__cat" id="cat-${c.id}">${c.name}</h3><ul class="prices__list">${rows}</ul></section>`;
}).join('');

// ---------- booking
const booking = initBooking($('[data-booking]'));
const bookSection = $('#rezerwacja');

function goToCard(preset) {
  booking.preset(preset);
  bookSection.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
}

document.addEventListener('click', (e) => {
  const link = e.target.closest('[data-book]');
  if (!link) return;
  e.preventDefault();
  goToCard(link.dataset.book ? { service: link.dataset.book } : {});
});

// ---------- "free slots" tip-on card on the cover
const TIPON_SERVICE = 'damskie';
const fmtShort = new Intl.DateTimeFormat('pl-PL', { weekday: 'short', day: 'numeric', month: 'numeric' });
function renderTipon() {
  const host = $('[data-tipon-slots]');
  const slots = soonest(TIPON_SERVICE, 3);
  host.innerHTML = slots.length
    ? slots
        .map(
          (s, i) =>
            `<button type="button" class="slot" data-i="${i}"><span>${fmtShort.format(s.date)}</span><b>${fmtTime(s.start)}</b></button>`
        )
        .join('')
    : '<p class="slot-empty">Brak wolnych terminów w tym tygodniu.</p>';
  host.onclick = (e) => {
    const b = e.target.closest('.slot');
    if (!b) return;
    const s = slots[Number(b.dataset.i)];
    goToCard({ service: TIPON_SERVICE, staff: s.staffId, date: s.date, start: s.start });
  };
}
renderTipon();
document.addEventListener('booked', renderTipon);

// ---------- cover barcode, drawn from the salon's phone number
{
  let x = 0;
  const rects = [];
  for (const ch of '5900789327410') {
    const d = Number(ch);
    [1 + (d % 3), 1 + ((d + 1) % 2), 2 + (d % 2), 1].forEach((w, i) => {
      if (i % 2 === 0) rects.push(`<rect x="${x}" width="${w}" height="40"/>`);
      x += w;
    });
  }
  $('[data-barcode]').innerHTML = `<svg viewBox="0 0 ${x} 40" preserveAspectRatio="none" aria-hidden="true" focusable="false">${rects.join('')}</svg>`;
}

// ---------- running header: appears after the cover, shows the page number
const runner = $('[data-runner]');
const stage = $('[data-stage]');
const folio = $('[data-folio-out]');
const onScroll = () => {
  runner.classList.toggle('is-on', window.scrollY > stage.offsetHeight - window.innerHeight * 0.4);
};
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();
const folioObserver = new IntersectionObserver(
  (entries) => {
    for (const e of entries) if (e.isIntersecting) folio.textContent = e.target.dataset.folio;
  },
  { rootMargin: '-45% 0px -50% 0px' }
);
document.querySelectorAll('[data-folio]').forEach((el) => folioObserver.observe(el));

// ---------- the 3D cover, or the flat one when WebGL or motion is off
function webgl() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

if (!reduced && webgl()) {
  document.documentElement.classList.add('is-3d');
  import('./cover3d.js')
    .then(({ initCover }) =>
      initCover({
        stage,
        canvas: $('[data-canvas]'),
        layer: $('[data-layer]'),
        cover: $('[data-cover]'),
        hint: $('[data-hint]'),
      })
    )
    .then(() => document.documentElement.classList.add('is-ready'))
    .catch((err) => {
      console.warn('3D cover unavailable, showing the flat cover.', err);
      document.documentElement.classList.remove('is-3d');
    });
}
