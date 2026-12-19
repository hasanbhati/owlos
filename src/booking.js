// The reply card: service → specialist → date & time → details → proof → sent.
// Nothing leaves the browser; a sent card is kept in localStorage so its slot
// disappears from the calendar, which makes the demo feel real.
import { SERVICES, CATEGORIES, SALON, serviceById, staffById } from './data.js';
import { nextDays, slotsFor, hoursFor, fmtTime, dateKey, saveBooking } from './slots.js';

const DAYS = 21;
const fmtWeekday = new Intl.DateTimeFormat('pl-PL', { weekday: 'short' });
const fmtMonth = new Intl.DateTimeFormat('pl-PL', { month: 'short' });
const fmtLong = new Intl.DateTimeFormat('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' });

export const fmtDuration = (m) => (m < 60 ? `${m} min` : `${String(m / 60).replace('.', ',')} h`);
export const fmtPrice = (s) => `${s.from ? 'od ' : ''}${s.price} zł`;
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const STEPS = [
  { n: 1, title: 'Usługa' },
  { n: 2, title: 'U kogo' },
  { n: 3, title: 'Termin' },
  { n: 4, title: 'Twoje dane' },
  { n: 5, title: 'Odbitka próbna' },
];

export function initBooking(form) {
  const fresh = () => ({
    step: 1,
    cat: CATEGORIES[0].id,
    service: null,
    staff: null,
    date: null,
    start: null,
    assigned: null,
    name: '',
    phone: '',
    email: '',
    note: '',
    consent: false,
    errors: {},
    sending: false,
    sent: false,
  });
  let s = fresh();

  const service = () => serviceById(s.service);
  const days = () => nextDays(DAYS);

  function summary(n) {
    if (n === 1 && s.service) {
      const sv = service();
      return `${sv.name} · ${fmtDuration(sv.minutes)} · ${fmtPrice(sv)}`;
    }
    if (n === 2 && s.staff) return s.staff === 'any' ? 'Bez znaczenia' : staffById(s.staff).name;
    if (n === 3 && s.start != null) return `${fmtLong.format(s.date)}, ${timeRange()}`;
    if (n === 4 && s.name) return `${s.name}, ${s.phone}`;
    return '';
  }

  const timeRange = () => `${fmtTime(s.start)}–${fmtTime(s.start + service().minutes)}`;

  // ---------- step bodies

  function bodyService() {
    const cats = CATEGORIES.map(
      (c) =>
        `<button type="button" class="chip" data-cat="${c.id}" aria-pressed="${c.id === s.cat}">${c.name}</button>`
    ).join('');
    const list = SERVICES.filter((sv) => sv.cat === s.cat)
      .map(
        (sv) => `<li><button type="button" class="row" data-service="${sv.id}" aria-pressed="${sv.id === s.service}">
          <span class="row__name">${sv.name}</span>
          <span class="row__meta">${fmtDuration(sv.minutes)} · ${fmtPrice(sv)}</span>
        </button></li>`
      )
      .join('');
    return `<div class="chips" aria-label="Kategorie">${cats}</div><ul class="rows">${list}</ul>`;
  }

  function bodyStaff() {
    const sv = service();
    const opts = [{ id: 'any', name: 'Bez znaczenia', role: 'Pokażemy pierwszy wolny termin' }].concat(
      sv.staff.map((id) => staffById(id))
    );
    return `<ul class="rows">${opts
      .map(
        (p) => `<li><button type="button" class="row" data-staff="${p.id}" aria-pressed="${p.id === s.staff}">
          <span class="row__name">${p.name}</span>
          <span class="row__meta">${p.role}${p.demo ? ' · dane demo' : ''}</span>
        </button></li>`
      )
      .join('')}</ul>`;
  }

  function bodyDate() {
    if (!s.date) s.date = days().find((d) => slotsFor(s.service, s.staff, d).size) || null;
    const strip = days()
      .map((d, i) => {
        const closed = !hoursFor(d);
        const count = closed ? 0 : slotsFor(s.service, s.staff, d).size;
        const sel = s.date && dateKey(d) === dateKey(s.date);
        const showMonth = i === 0 || d.getDate() === 1;
        const note = closed ? 'nieczynne' : count ? `${count} wolnych` : 'brak miejsc';
        // On wide screens the strip is a Monday-first calendar: offset the first day.
        const col = i === 0 ? ` style="grid-column-start:${((d.getDay() + 6) % 7) + 1}"` : '';
        return `<button type="button" class="day"${col} data-date="${dateKey(d)}" aria-pressed="${sel}" ${count ? '' : 'disabled'}
            aria-label="${fmtLong.format(d)}, ${note}">
          <span class="day__w">${fmtWeekday.format(d)}</span>
          <span class="day__d">${d.getDate()}</span>
          <span class="day__m">${showMonth ? fmtMonth.format(d) : '&nbsp;'}</span>
          <span class="day__x" aria-hidden="true">${closed ? 'nieczynne' : count ? '' : 'brak'}</span>
        </button>`;
      })
      .join('');
    let times = '<p class="empty">Na najbliższe trzy tygodnie nie ma wolnych terminów. Zadzwoń, coś wymyślimy: <a href="tel:+48789327410">789 327 410</a>.</p>';
    if (s.date) {
      const map = slotsFor(s.service, s.staff, s.date);
      const parts = [
        ['Rano', (t) => t < 12 * 60],
        ['Po południu', (t) => t >= 12 * 60 && t < 16 * 60],
        ['Wieczorem', (t) => t >= 16 * 60],
      ];
      times = parts
        .map(([label, test]) => {
          const ts = [...map.keys()].filter(test);
          if (!ts.length) return '';
          return `<div class="times__group"><p class="times__label">${label}</p><div class="times__grid">${ts
            .map(
              (t) =>
                `<button type="button" class="time" data-start="${t}" aria-pressed="${t === s.start}">${fmtTime(t)}</button>`
            )
            .join('')}</div></div>`;
        })
        .join('');
    }
    return `<div class="days" aria-label="Dzień">${strip}</div><div class="times">${times}</div>`;
  }

  function field(name, label, input, optional) {
    const err = s.errors[name];
    return `<div class="field${err ? ' has-error' : ''}">
      <label for="f-${name}">${label}${optional ? ' <span>(opcjonalnie)</span>' : ''}</label>
      ${input.replace('<input', `<input id="f-${name}" name="${name}" aria-describedby="e-${name}"${err ? ' aria-invalid="true"' : ''}`).replace('<textarea', `<textarea id="f-${name}" name="${name}" aria-describedby="e-${name}"`)}
      <p class="field__err" id="e-${name}">${err || ''}</p>
    </div>`;
  }

  function bodyDetails() {
    return `<div class="fields">
      ${field('name', 'Imię i nazwisko', `<input autocomplete="name" value="${esc(s.name)}">`)}
      ${field('phone', 'Telefon', `<input type="tel" inputmode="tel" autocomplete="tel" placeholder="np. 600 100 200" value="${esc(s.phone)}">`)}
      ${field('email', 'E-mail', `<input type="email" autocomplete="email" value="${esc(s.email)}">`, true)}
      ${field('note', 'Uwagi', `<textarea rows="2" placeholder="np. długość włosów, kolor, z którego wychodzimy">${esc(s.note)}</textarea>`, true)}
    </div>
    <label class="check${s.errors.consent ? ' has-error' : ''}">
      <input type="checkbox" name="consent" ${s.consent ? 'checked' : ''} aria-describedby="e-consent">
      <span>Zgadzam się na kontakt w sprawie tej wizyty.</span>
    </label>
    <p class="field__err" id="e-consent">${s.errors.consent || ''}</p>
    <button type="submit" class="btn btn--ink">Dalej: odbitka próbna</button>`;
  }

  function bodyProof() {
    const sv = service();
    const who = staffById(s.assigned);
    const rows = [
      ['Usługa', sv.name],
      ['U kogo', who.name],
      ['Kiedy', `${fmtLong.format(s.date)}, ${timeRange()}`],
      ['Cena', fmtPrice(sv)],
      ['Gdzie', `${SALON.street}, Cieplice`],
      ['Dla', `${s.name}, ${s.phone}`],
    ];
    if (s.note) rows.push(['Uwagi', s.note]);
    return `<div class="proof">
        <dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      </div>
      <div class="proof__actions">
        <button type="button" class="btn btn--gold" data-send ${s.sending ? 'disabled aria-busy="true"' : ''}>${
          s.sending ? 'Wysyłanie…' : 'Wyślij kartę'
        }</button>
        <button type="button" class="link" data-goto="3">Zmień termin</button>
      </div>`;
  }

  const BODIES = { 1: bodyService, 2: bodyStaff, 3: bodyDate, 4: bodyDetails, 5: bodyProof };

  function renderSent() {
    const sv = service();
    return `<div class="sent" tabindex="-1">
      <p class="sent__stamp" aria-hidden="true">Przyjęto</p>
      <h3 class="sent__h">Dziękujemy, ${esc(s.name.split(' ')[0])}!</h3>
      <p class="sent__p">Czekamy na Ciebie ${fmtLong.format(s.date)} o ${fmtTime(s.start)}: ${sv.name.toLowerCase()}, ${staffById(s.assigned).name}.</p>
      <p class="sent__demo">W wersji produkcyjnej potwierdzenie przyjdzie SMS-em. W demo nic nie zostało wysłane, a termin zniknął tylko z tej przeglądarki.</p>
      <div class="sent__actions">
        <button type="button" class="btn btn--ink" data-ics>Dodaj do kalendarza</button>
        <button type="button" class="link" data-again>Zarezerwuj kolejną wizytę</button>
      </div>
    </div>`;
  }

  let shown = 0; // the step on screen, so only a new step animates in

  function render(focus, scroll = true) {
    const enter = s.step !== shown;
    shown = s.sent ? 0 : s.step;
    if (s.sent) {
      form.innerHTML = renderSent();
      const sent = form.querySelector('.sent');
      sent.focus({ preventScroll: true });
      // The card just got shorter; bring the confirmation back on screen.
      sent.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      return;
    }
    form.innerHTML = `<ol class="steps">${STEPS.map(({ n, title }) => {
      const state = n === s.step ? 'is-active' : n < s.step ? 'is-done' : 'is-todo';
      const sum = n < s.step ? summary(n) : '';
      return `<li class="step ${state}">
        <div class="step__head">
          <span class="step__n" aria-hidden="true">${n}</span>
          <h3 class="step__t" id="step-${n}" tabindex="-1">${title}</h3>
          ${sum ? `<p class="step__sum">${esc(sum)}</p><button type="button" class="link step__edit" data-goto="${n}" aria-label="Zmień: ${title}">Zmień</button>` : ''}
        </div>
        ${n === s.step ? `<div class="step__body" role="group" aria-labelledby="step-${n}"${enter ? ' data-enter' : ''}>${BODIES[n]()}</div>` : ''}
      </li>`;
    }).join('')}</ol>`;
    if (focus) form.querySelector(focus)?.focus({ preventScroll: true });
    const active = form.querySelector('.step.is-active');
    if (active && focus && scroll) active.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  const go = (n, scroll = true) => {
    s.step = n;
    render(`#step-${n}`, scroll);
  };

  function afterService(scroll = true) {
    const sv = service();
    if (sv.staff.length === 1) {
      s.staff = sv.staff[0];
      go(3, scroll);
    } else go(2, scroll);
  }

  // ---------- events

  form.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    const d = t.dataset;
    if (d.cat) {
      s.cat = d.cat;
      render(`[data-cat="${d.cat}"]`);
    } else if (d.service) {
      if (s.service !== d.service) Object.assign(s, { staff: null, date: null, start: null });
      s.service = d.service;
      afterService();
    } else if (d.staff) {
      if (s.staff !== d.staff) Object.assign(s, { date: null, start: null });
      s.staff = d.staff;
      go(3);
    } else if (d.date) {
      s.date = new Date(`${d.date}T00:00`);
      s.start = null;
      render(`[data-date="${d.date}"]`);
    } else if (d.start) {
      s.start = Number(d.start);
      s.assigned = slotsFor(s.service, s.staff, s.date).get(s.start);
      go(4);
    } else if (d.goto) {
      go(Number(d.goto));
    } else if ('send' in d) {
      send();
    } else if ('ics' in d) {
      downloadIcs();
    } else if ('again' in d) {
      s = fresh();
      render('#step-1');
    }
  });

  form.addEventListener('input', (e) => {
    const { name, value, checked, type } = e.target;
    if (!name) return;
    s[name] = type === 'checkbox' ? checked : value;
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (s.step !== 4) return;
    const errors = {};
    if (s.name.trim().split(/\s+/).length < 2) errors.name = 'Podaj imię i nazwisko.';
    const digits = s.phone.replace(/[\s-]/g, '').replace(/^\+48/, '');
    if (!/^\d{9}$/.test(digits)) errors.phone = 'Podaj numer telefonu: 9 cyfr, np. 600 100 200.';
    if (s.email && !/^\S+@\S+\.\S+$/.test(s.email)) errors.email = 'Sprawdź adres e-mail albo zostaw to pole puste.';
    if (!s.consent) errors.consent = 'Zaznacz zgodę, żebyśmy mogli potwierdzić wizytę.';
    s.errors = errors;
    const first = Object.keys(errors)[0];
    if (first) {
      render(first === 'consent' ? '[name="consent"]' : `#f-${first}`);
      return;
    }
    s.name = s.name.trim().replace(/\s+/g, ' ');
    go(5);
  });

  function send() {
    s.sending = true;
    render('[data-send]');
    setTimeout(() => {
      saveBooking({ staffId: s.assigned, date: dateKey(s.date), start: s.start, minutes: service().minutes });
      s.sending = false;
      s.sent = true;
      render();
      form.dispatchEvent(new CustomEvent('booked', { bubbles: true }));
    }, 700);
  }

  function downloadIcs() {
    const sv = service();
    const pad = (n) => String(n).padStart(2, '0');
    const stamp = (min) =>
      `${s.date.getFullYear()}${pad(s.date.getMonth() + 1)}${pad(s.date.getDate())}T${pad(Math.floor(min / 60))}${pad(min % 60)}00`;
    const body = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//O wlos//demo//PL',
      'BEGIN:VEVENT',
      `UID:${Date.now()}@owlos-demo`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
      `DTSTART:${stamp(s.start)}`,
      `DTEND:${stamp(s.start + sv.minutes)}`,
      `SUMMARY:${sv.name} – O włos`,
      `LOCATION:${SALON.street}\\, ${SALON.city}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([body], { type: 'text/calendar' }));
    a.download = 'wizyta-o-wlos.ics';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  render();

  /** Jump into the card with some choices already made. */
  return {
    preset({ service: id, staff, date, start } = {}) {
      s = fresh();
      if (id) {
        s.service = id;
        s.cat = serviceById(id).cat;
      }
      if (id && date && start != null) {
        Object.assign(s, { staff: staff || 'any', date, start, assigned: staff });
        go(4, false);
      } else if (id) {
        afterService(false);
      } else go(1, false);
    },
  };
}
