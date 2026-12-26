import './site.js';
import * as snd from './sound.js';
import { CARS, usd } from './cars.js';
import { SHAPES } from './shapes.js';

const $ = (id) => document.getElementById(id), el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), io = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const feet = (m) => { const n = Math.round(m * 39.37); return `${Math.floor(n / 12)} ft ${n % 12} in`; }, words = (m) => { const n = Math.round(Math.abs(m) * 39.37), f = Math.floor(n / 12), i = n % 12, p = (k, a, b) => k ? `${k} ${k === 1 ? a : b}` : ''; return [p(f, 'foot', 'feet'), p(i, 'inch', 'inches')].filter(Boolean).join(' '); };
const the = (c) => (c.id === 'suv' ? 'family SUV' : c.kind.toLowerCase()), Cap = (s) => s[0].toUpperCase() + s.slice(1), best = (f) => CARS.reduce((a, b) => f(b) > f(a) ? b : a), least = (f) => best((c) => -f(c));

// ---- eight lanes
const BY = [
  { name: 'Battery', of: (c) => c.ev, show: (c) => `${c.ev} miles`, say: () => { const c = best((q) => q.ev); return `The ${the(c)} covers ${c.ev} miles before its engine has anything to do.`; } },
  { name: 'Full range', of: (c) => c.all, show: (c) => `${c.all} miles`, say: () => { const c = best((q) => q.all); return `Full battery, full tank: the ${the(c)} goes ${c.all} miles without a stop.`; } },
  { name: 'To 60', of: (c) => 1 / c.zero, show: (c) => `${c.zero.toFixed(1)} s`, say: () => `This is where everyone is at the moment the ${the(least((q) => q.zero))} reaches 60 miles an hour.` },
  { name: 'Price', of: (c) => c.price, up: true, show: (c) => usd(c.price), say: () => { const c = least((q) => q.price); return `The shorter, the kinder. The ${the(c)} starts at ${usd(c.price)}.`; } },
  { name: 'Length', of: (c) => c.long, show: (c) => feet(c.long), say: () => { const a = best((q) => q.long), b = least((q) => q.long); return `The ${the(a)} needs ${feet(a.long)} of street, the ${the(b)} only ${feet(b.long)}.`; } },
];
const lanes = $('lanes'), rows = CARS.map((c) => { const li = el('li'), b = el('button'), q = SHAPES[c.id], trail = el('span', 'trail'), car = el('span', 'car8'), img = el('img'), beam = el('span', 'beam'), num = el('span', 'num'); b.type = 'button';
  img.src = `img/lane/${c.id}.webp`; img.width = q.size[0]; img.height = q.size[1]; img.alt = ''; car.append(beam, img); const rims = q.wheels.map(([x, y, r]) => { const i = el('i'), w = r * 2; i.style.cssText = `left:${(x - r) * 100}%;width:${w * 100}%;aspect-ratio:1;top:${y * 100}%;margin-top:${-r * 100}%;background-image:url(img/lane/${c.id}.webp);background-size:${100 / w}% auto;background-position:${(x - r) / (1 - w) * 100}% ${((y * q.size[1] - r * q.size[0]) / (q.size[1] - w * q.size[0])) * 100}%`; car.append(i); return i; });
  b.append(trail, el('span', 'lane-name', c.kind), car, num); li.append(b); lanes.append(li); return { c, q, li, b, trail, car, rims, num, x: 0, y: 0, from: 0, to: 0, y0: 0, y1: 0 }; });
let by = 0, W = 0, lane = 76, raf = 0, started = false;
function measure() { W = lanes.clientWidth; const phone = innerWidth <= 800; lane = phone ? 80 : clamp((innerHeight - lanes.getBoundingClientRect().top - scrollY - 12) / 8, 58, 104); lanes.style.setProperty('--lane', lane + 'px'); const ppm = phone ? Math.min(25, W / 15) : lane * .47; rows.forEach((r) => { r.w = r.c.long * ppm; r.h = r.w * r.q.size[1] / r.q.size[0]; r.car.style.width = r.w + 'px'; const [a, b] = r.q.tail, base = phone ? 6 : 7, thick = Math.max(3, Math.min(8, (b - a) * r.h * .6)); r.trail.style.cssText = `bottom:${base + r.h * (1 - (a + b) / 2) - thick / 2}px;height:${thick}px`; r.car.querySelector('.beam').style.top = (r.q.head - .6) * 100 + '%'; }); room = W - Math.max(...rows.map((r) => r.w)) - (phone ? 16 : Math.max(130, W * .10)); }
let room = 0;
const goal = () => { const m = BY[by], top = Math.max(...CARS.map(m.of)), order = [...CARS].sort((a, b) => (m.up ? 1 : -1) * (m.of(a) - m.of(b))); rows.forEach((r) => { r.to = m.of(r.c) / top * room; r.y1 = order.indexOf(r.c) * lane; }); return order; };
const put = (r, speed = 0) => { r.li.style.transform = `translateY(${r.y}px)`; r.car.style.transform = `translateX(${r.x}px)`; r.trail.style.transform = `scaleX(${(r.x + 5) / W})`; r.num.style.transform = `translateX(${r.x + r.w + 18}px)`; r.car.style.setProperty('--turn', `${r.x / (r.q.wheels[0][2] * r.w * 1.35)}rad`); r.car.style.setProperty('--beam', (.5 + Math.min(.5, speed / 900)).toFixed(2)); };
function drive() {
  const order = goal(); order.forEach((c) => lanes.append(rows.find((r) => r.c === c).li)); const t0 = performance.now(), dash = BY[by].name === 'To 60'; rows.forEach((r) => { r.from = r.x; r.y0 = r.y; }); cancelAnimationFrame(raf); let last = t0;
  const step = (now) => { let more = false; const dt = Math.max(now - last, 1); last = now; rows.forEach((r, i) => { const dur = calm ? 1 : dash && r.from < 2 ? 2900 : 1500 + 260 * Math.sin(i * 2.4), t = clamp((now - t0) / dur), was = r.x; r.x = r.from + (r.to - r.from) * (dash && r.from < 2 ? t * t * (3 - 2 * t) : io(t)); r.y = r.y0 + (r.y1 - r.y0) * io(clamp((now - t0) / (calm ? 1 : 1100))); put(r, Math.abs(r.x - was) / dt * 1000); if (t < 1) more = true; }); if (more) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step);
}
function ask(k) { const had = document.activeElement?.closest?.('.lanes li button'); by = k; [...$('by').children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === k))); $('says').textContent = BY[k].say(); rows.forEach((r) => { r.num.textContent = BY[k].show(r.c); r.b.setAttribute('aria-label', `${r.c.kind}, ${BY[k].show(r.c)}`); }); if (started) { snd.gate(); if (BY[k].name === 'To 60') rows.forEach((r) => { r.x = 0; }); drive(); } had?.focus({ preventScroll: true }); }
BY.forEach((m, k) => { const b = el('button', '', m.name); b.type = 'button'; b.onclick = () => ask(k); $('by').append(b); });

// ---- two in one hall
let two = [CARS[2], CARS[0]], older = 0; const stage = $('stage'), wipe = $('wipe');
const light = (v) => stage.style.setProperty('--x', v + '%'); wipe.addEventListener('input', () => light(+wipe.value));
const groups = ['left', 'right'].map((id, k) => { CARS.forEach((c) => { const l = el('label'), i = el('input'), m = el('img'); i.type = 'radio'; i.name = id; i.value = c.id; i.setAttribute('aria-label', c.kind); m.src = `img/lane/${c.id}.webp`; m.width = SHAPES[c.id].size[0]; m.height = SHAPES[c.id].size[1]; m.alt = ''; m.style.width = c.long / 5.48 * 100 + '%'; i.onchange = () => { older = 1 - k; choose(k, c); }; l.append(i, m); $(id).append(l); }); return $(id); });
function choose(k, c) { if (two[1 - k] === c) two[1 - k] = two[k]; two[k] = c; pair(); }
function verdict([a, b]) { const s = [], dl = a.long - b.long, dh = a.high - b.high, dp = a.price - b.price, de = a.ev - b.ev, dr = a.all - b.all, dz = b.zero - a.zero, size = [];
  if (Math.abs(dl) > .02) size.push(`${words(dl)} ${dl > 0 ? 'longer' : 'shorter'}`); if (Math.abs(dh) > .02) size.push(`${words(dh)} ${dh > 0 ? 'taller' : 'lower'}`); s.push(size.length ? `The ${the(a)} is ${size.join(' and ')} than the ${the(b)}.` : `The ${the(a)} and the ${the(b)} take up the same space.`);
  if (a.seats !== b.seats) s.push(`It seats ${a.seats}, not ${b.seats}.`); s.push(`It costs ${usd(Math.abs(dp))} ${dp > 0 ? 'more' : 'less'}, goes ${Math.abs(de)} miles ${de > 0 ? 'further' : 'less'} on the battery and gets to 60 ${Math.abs(dz) < .05 ? 'just as quickly' : `${Math.abs(dz).toFixed(1)} seconds ${dz > 0 ? 'sooner' : 'later'}`}.`); return s.join(' '); }
function pair() { const [a, b] = two; [['pa', a], ['pb', b]].forEach(([id, c]) => { const i = $(id), src = `img/v-${c.id}.webp`; if (i.getAttribute('src') !== src) { i.src = src; i.alt = `${c.kind}, side view`; if (!calm) i.animate([{ filter: 'brightness(2.2) blur(6px)' }, { filter: 'none' }], { duration: 700, easing: 'cubic-bezier(.2,.8,.2,1)' }); } });
  $('la').setAttribute('d', SHAPES[a.id].path); $('lb').setAttribute('d', SHAPES[b.id].path); groups.forEach((g, k) => { g.querySelector(`[value=${two[k].id}]`).checked = true; }); $('verdict').textContent = verdict(two); [['goa', a], ['gob', b]].forEach(([id, c]) => { const l = $(id); l.href = `./#${c.id}`; l.replaceChildren(el('b', '', `Bring down the ${the(c)}`)); });
  rows.forEach((r) => r.b.setAttribute('aria-pressed', String(two.includes(r.c)))); document.querySelectorAll('#table tbody tr').forEach((t) => t.toggleAttribute('data-in', two.some((c) => c.id === t.dataset.id))); }
rows.forEach((r) => { r.b.onclick = () => { if (!two.includes(r.c)) { choose(older, r.c); older = 1 - older; } document.querySelector('.pair').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); }; });

// ---- all the numbers
const COLS = [['Car', null], ['Seats', (c) => c.seats], ['On the battery', (c) => `${c.ev} miles`], ['With the engine', (c) => `${c.all} miles`], ['0 to 60', (c) => `${c.zero.toFixed(1)} s`], ['Length', (c) => feet(c.long)], ['Height', (c) => feet(c.high)], ['Price', (c) => usd(c.price)]];
{ const h = el('thead'), tr = el('tr'), body = el('tbody'); COLS.forEach(([n]) => { const th = el('th', '', n); th.scope = 'col'; tr.append(th); }); h.append(tr); CARS.forEach((c) => { const r = el('tr'); r.dataset.id = c.id; COLS.forEach(([, f], i) => { if (!i) { const th = el('th'), dot = el('i'); th.scope = 'row'; dot.style.setProperty('--c', c.paint); th.append(dot, c.kind); r.append(th); } else r.append(el('td', '', f(c))); }); body.append(r); }); $('table').append(h, body); }

pair(); light(+wipe.value); ask(0);
const settle = () => { cancelAnimationFrame(raf); measure(); goal(); rows.forEach((r) => { r.x = r.to; r.y = r.y1; put(r); }); };
Promise.race([Promise.all([document.fonts?.ready, ...rows.map((r) => r.car.querySelector('img').decode().catch(() => {}))]), new Promise((r) => setTimeout(r, 2500))]).then(() => { measure(); goal(); rows.forEach((r) => { r.x = 0; r.y = r.y1; put(r); }); started = true; setTimeout(drive, 250); let w = innerWidth, h = innerHeight; addEventListener('resize', () => { if (innerWidth === w && Math.abs(innerHeight - h) < 120) return; w = innerWidth; h = innerHeight; settle(); }); });
