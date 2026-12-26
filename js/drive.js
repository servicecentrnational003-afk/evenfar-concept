// A test drive: a day, an hour and a name. This is a concept, so nothing is sent; the booking stays in this browser.
import { CARS } from './cars.js';

const $ = (id) => document.getElementById(id), DAYS = 6, HOURS = [8, 10, 12, 14, 16, 18, 20, 22];
const clock = (h) => h === 12 ? 'noon' : h < 12 ? `${h} am` : `${h - 12} pm`;
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const date = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const say = (d, o) => d.toLocaleDateString('en-US', o);
const when = (b) => `${say(date(b.day), { weekday: 'long', month: 'long', day: 'numeric' })} at\u00a0${clock(b.hour).replace(' ', '\u00a0')}`;
// what comes through the gate at that hour: colour, how much, and from which side
const SKY = { 8: [1, .66, .38, .85, -.95], 10: [1, .86, .66, .8, -.55], 12: [.94, .98, 1, .9, -.05], 14: [1, .95, .84, .85, .4], 16: [1, .70, .40, .9, .95], 18: [.62, .52, .92, .6, 1.2] };

export function makeDrive({ keep, snd, changed, booked }) {
  let held = {}; try { held = JSON.parse(keep.get('drives')) || {}; } catch {}
  for (const id of Object.keys(held)) { const b = held[id], t = b && b.day && date(b.day); if (!t || !CARS.some((c) => c.id === id) || t.setHours(b.hour) < Date.now()) delete held[id]; }
  const save = () => { keep.set('drives', JSON.stringify(held)); changed(); };
  // some hours are gone already; which ones depends only on the car and the date
  const taken = (id, day, hour) => { let n = 7; for (const ch of id + day + hour) n = (n * 31 + ch.charCodeAt(0)) % 9973; return n % 4 === 0; };
  const form = $('drive'), sky = [0, 0, 0, 0, 0]; let car = CARS[0], day = '', hour = 16, url = '';
  const week = () => Array.from({ length: DAYS }, (_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + 1 + i); return d; });

  const radio = (name, value, on, text, label, change) => { const l = document.createElement('label'), i = document.createElement('input'); i.type = 'radio'; i.name = name; i.value = value; i.checked = on; i.setAttribute('aria-label', label); i.onchange = change; l.append(i, ...text); return l; };
  const el = (tag, text) => { const e = document.createElement(tag); e.textContent = text; return e; };
  function title() { const d = date(day); $('when').textContent = `${say(d, { weekday: 'short' })} ${clock(hour)}`; $('date').textContent = `${say(d, { month: 'long', day: 'numeric' })}. You have it for an hour.`; }
  function hours() {
    const free = HOURS.filter((h) => !taken(car.id, day, h)); if (!free.includes(hour)) hour = free.reduce((a, b) => Math.abs(b - hour) < Math.abs(a - hour) ? b : a);
    $('hours').replaceChildren(...HOURS.map((h) => { const gone = !free.includes(h), l = radio('hour', h, h === hour, [el('span', clock(h))], clock(h) + (gone ? ', taken' : ''), () => { hour = h; snd.relay(1); title(); }); l.firstChild.disabled = gone; return l; })); title();
  }
  function draw() {
    const b = held[car.id], days = week(); day = b && days.some((d) => iso(d) === b.day) ? b.day : iso(days[1]); hour = b ? b.hour : 16; if (b?.name) $('name').value = b.name;
    $('days').replaceChildren(...days.map((d) => radio('day', iso(d), iso(d) === day, [el('span', say(d, { weekday: 'short' })), el('b', d.getDate())], say(d, { weekday: 'long', month: 'long', day: 'numeric' }), () => { day = iso(d); snd.relay(0); hours(); })));
    hours(); wrong('');
  }
  function wrong(text) { $('wrong').textContent = text; $('name').toggleAttribute('aria-invalid', !!text); }
  const api = {
    get open() { return document.body.hasAttribute('data-drive'); },
    held: (i) => !!held[CARS[i].id],
    ready(c) { car = c; $('book').firstChild.textContent = held[c.id] ? 'Change the drive' : 'Book a test drive'; },
    show(on, quiet) { if (on === api.open) return; if (on) draw(); document.body.toggleAttribute('data-drive', on); form.hidden = !on; for (const id of ['hold2', 'notnow']) $(id).hidden = !on; for (const id of ['make', 'book', 'back']) $(id).hidden = on; if (!quiet) (on ? form.querySelector('input:checked') : $('book')).focus({ preventScroll: true }); },
    // the light of the chosen hour, softly
    sky(dt, calm) { const g = api.open ? SKY[hour] : null, k = 1 - Math.exp(-dt / (calm ? 40 : 420)); if (g && sky[3] < .02) for (const i of [0, 1, 2, 4]) sky[i] = g[i]; for (let i = 0; i < 5; i++) sky[i] += ((g ? g[i] : i === 3 ? 0 : sky[i]) - sky[i]) * k; return sky; },
    // the words next to the car in the tower
    tell(c) {
      const b = held[c.id]; $('car').toggleAttribute('data-held', !!b); $('held').hidden = !b; if (!b) return;
      $('heldfor').textContent = `Held for ${b.name}, ${when(b)}. Its lights stay on until you come.`;
      const d = b.day.replaceAll('-', ''), t = (h) => `${d}T${String(h).padStart(2, '0')}0000`, stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
      URL.revokeObjectURL(url); url = URL.createObjectURL(new Blob([['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Evenfar//Concept//EN', 'BEGIN:VEVENT', `UID:${c.id}-${d}@evenfar`, `DTSTAMP:${stamp}`, `DTSTART:${t(b.hour)}`, `DTEND:${t(b.hour + 1)}`, `SUMMARY:Test drive: ${c.kind}`, 'DESCRIPTION:Evenfar is a concept. No car is waiting\\, but it was nice to plan it.', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n')], { type: 'text/calendar' }));
      $('calendar').href = url; $('calendar').download = `evenfar-${c.id}.ics`; $('letgo').onclick = () => { delete held[c.id]; save(); snd.relay(0); $('bring').focus({ preventScroll: true }); $('told2').textContent = 'The booking is gone.'; };
    },
  };
  $('book').onclick = () => api.show(true); $('notnow').onclick = () => api.show(false);
  $('name').addEventListener('input', () => { if ($('wrong').textContent) wrong(''); });
  form.onsubmit = (e) => { e.preventDefault(); if (!api.open) return; const name = $('name').value.trim().replace(/\s+/g, ' '); if (!name) { wrong('Add your name, so the car knows who to wait for.'); $('name').focus({ preventScroll: true }); return; } held[car.id] = { day, hour, name }; $('told2').textContent = ''; save(); api.show(false, true); booked(`Held for ${name}, ${when(held[car.id])}.`); };
  form.addEventListener('wheel', (e) => e.stopPropagation(), { passive: true });
  return api;
}
