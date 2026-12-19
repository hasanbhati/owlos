// Fake but stable availability: every specialist's day is filled with
// pseudo-random appointments seeded by date + name, so the same day always
// looks the same. Bookings made in the demo are kept in localStorage and
// block their slots.
import { HOURS, CLOSED_DAYS, SHORT_DAYS, BUSY_STRETCH, serviceById } from './data.js';

const STEP = 30; // minutes per grid cell
const STORE = 'owlos-demo-bookings';

const pad = (n) => String(n).padStart(2, '0');
export const dateKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const monthDay = (d) => `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fmtTime = (min) => `${Math.floor(min / 60)}:${pad(min % 60)}`;

function rng(seedText) {
  let h = 2166136261;
  for (const ch of seedText) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), h | 1);
    h ^= h + Math.imul(h ^ (h >>> 7), h | 61);
    return ((h ^ (h >>> 14)) >>> 0) / 4294967296;
  };
}

export function hoursFor(date) {
  const md = monthDay(date);
  if (CLOSED_DAYS.includes(md)) return null;
  return SHORT_DAYS[md] || HOURS[date.getDay()];
}

function busyCells(staffId, date) {
  const hours = hoursFor(date);
  if (!hours) return null;
  const [open, close] = hours;
  const cells = (close - open) / STEP;
  const taken = new Array(cells).fill(false);
  const md = monthDay(date);
  const rush = md >= BUSY_STRETCH[0] && md <= BUSY_STRETCH[1];
  const rand = rng(dateKey(date) + staffId);
  let i = Math.floor(rand() * 2);
  while (i < cells) {
    const len = 1 + Math.floor(rand() * 5);
    for (let k = i; k < Math.min(cells, i + len); k++) taken[k] = true;
    // Mostly back-to-back, with the odd long window so 3–4 h colour work fits.
    const gap = rand() < 0.3 ? 3 + Math.floor(rand() * 6) : Math.floor(rand() * 2);
    i += len + (rush ? (rand() < 0.85 ? 0 : 2) : gap);
  }
  // Outside the pre-Christmas rush, about every other day keeps a 4–5 h block free.
  if (!rush && rand() < 0.5) {
    const w = 8 + Math.floor(rand() * 3);
    const from = Math.floor(rand() * Math.max(1, cells - w));
    taken.fill(false, from, from + w);
  }
  for (const b of savedBookings()) {
    if (b.staffId !== staffId || b.date !== dateKey(date)) continue;
    const start = (b.start - open) / STEP;
    for (let k = start; k < start + b.minutes / STEP; k++) taken[k] = true;
  }
  return { open, close, taken };
}

/** Start times (minutes) at which `staffId` can take `serviceId` on `date`. */
export function freeStarts(staffId, serviceId, date, now = new Date()) {
  const day = busyCells(staffId, date);
  if (!day) return [];
  const need = Math.ceil(serviceById(serviceId).minutes / STEP);
  const isToday = dateKey(date) === dateKey(now);
  const earliest = isToday ? now.getHours() * 60 + now.getMinutes() + 60 : 0;
  const out = [];
  for (let i = 0; i + need <= day.taken.length; i++) {
    const start = day.open + i * STEP;
    if (start < earliest) continue;
    if (day.taken.slice(i, i + need).every((t) => !t)) out.push(start);
  }
  return out;
}

/** Map of start time -> staff id that has it free ('any' picks the first). */
export function slotsFor(serviceId, staffChoice, date) {
  const service = serviceById(serviceId);
  const pool = staffChoice === 'any' ? service.staff : [staffChoice];
  const map = new Map();
  for (const id of pool) {
    for (const t of freeStarts(id, serviceId, date)) if (!map.has(t)) map.set(t, id);
  }
  return new Map([...map.entries()].sort((a, b) => a[0] - b[0]));
}

export function nextDays(count, from = new Date()) {
  const days = [];
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  for (let i = 0; i < count; i++) {
    days.push(new Date(d));
    d.setDate(d.getDate() + 1);
  }
  return days;
}

/** The next `n` free starts for a service, across days and its staff. */
export function soonest(serviceId, n = 3) {
  const out = [];
  for (const date of nextDays(21)) {
    for (const [start, staffId] of slotsFor(serviceId, 'any', date)) {
      out.push({ date, start, staffId });
      if (out.length === n) return out;
    }
  }
  return out;
}

export function savedBookings() {
  try {
    return JSON.parse(localStorage.getItem(STORE)) || [];
  } catch {
    return [];
  }
}

export function saveBooking(b) {
  const all = savedBookings();
  all.push(b);
  try {
    localStorage.setItem(STORE, JSON.stringify(all));
  } catch {
    /* private mode: the booking still confirms, it just isn't remembered */
  }
}
