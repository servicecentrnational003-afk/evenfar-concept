// Paint and extras: what the visitor chose for each car, what it costs, and the panel to choose with.
import { CARS, usd } from './cars.js';
import { PAINTS, WEARS, BASE, COATS, EXTRAS } from './paints.js';

const $ = (id) => document.getElementById(id);
const light = (hex) => [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
const own = (c) => WEARS[c.id][0];

export function makeBuild({ R, keep, tween, ease, snd, changed, outside, shows }) {
  const { gl } = R, made = {}; let saved = {}; try { saved = JSON.parse(keep.get('build')) || {}; } catch {}
  for (const c of CARS) { const s = saved[c.id] || {}; made[c.id] = { paint: WEARS[c.id].includes(s.paint) ? s.paint : own(c), extras: EXTRAS[c.id].map((_, i) => !!s.extras?.[i]) }; }
  const vec = (c, key) => [...light(PAINTS[key].hex), key === own(c) ? 0 : 1];
  const cost = (c, key) => key === own(c) ? 0 : COATS[key];
  const total = (c) => c.price + cost(c, made[c.id].paint) + EXTRAS[c.id].reduce((n, x, i) => n + (made[c.id].extras[i] ? x.usd : 0), 0);
  const miles = (c) => EXTRAS[c.id].reduce((n, x, i) => n + (made[c.id].extras[i] && x.miles || 0), 0);
  const save = () => { keep.set('build', JSON.stringify(made)); changed(); };

  // ---- the colour on the car: from the old one to the new one behind a strip of light
  let car = CARS[0], worn = '', from = [0, 0, 0, 0], to = from, at = 1, running = false;
  async function run() { if (running) return; running = true; while (worn !== made[car.id].paint) { from = to; worn = made[car.id].paint; to = vec(car, worn); at = 0; snd.gate(); await tween(1.25, (t) => { at = t; }, ease.io); } running = false; }
  function choose(key) { if (made[car.id].paint === key) return; made[car.id].paint = key; save(); refresh(); outside().then(run); }

  // ---- the panel
  const panel = $('build'), slats = $('slats'), list = $('extras'); let price = 0, count = 0;
  const names = (key) => { $('coat').textContent = PAINTS[key].name; $('coatcost').textContent = cost(car, key) ? '+ ' + usd(cost(car, key)) : 'Included'; };
  function refresh(quiet) {
    const m = made[car.id], sum = total(car), was = price, n = ++count; names(m.paint); price = sum;
    if (quiet) $('total').textContent = usd(sum); else { tween(.6, (t) => { if (n === count) $('total').textContent = usd(Math.round((was + (sum - was) * t) / 10) * 10); }, ease.out); $('told').textContent = `${PAINTS[m.paint].name}. ${usd(sum)} in total.`; }
  }
  function draw() {
    const m = made[car.id];
    slats.replaceChildren(...WEARS[car.id].map((key) => { const l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('span'); i.type = 'radio'; i.name = 'paint'; i.value = key; i.checked = key === m.paint; s.className = 'vh'; s.textContent = `${PAINTS[key].name}, ${cost(car, key) ? usd(cost(car, key)) : 'included'}`; l.style.setProperty('--c', key === own(car) ? car.paint : PAINTS[key].hex); l.append(i, s); i.onchange = () => choose(key); l.onpointerenter = (e) => { if (e.pointerType === 'mouse') names(key); }; l.onpointerleave = () => names(made[car.id].paint); return l; }));
    list.replaceChildren(...EXTRAS[car.id].map((x, k) => { const l = document.createElement('label'), i = document.createElement('input'), b = document.createElement('b'), s = document.createElement('small'), d = document.createElement('span'); i.type = 'checkbox'; i.name = 'extra'; i.checked = m.extras[k]; b.textContent = x.name; s.textContent = x.note; d.textContent = usd(x.usd); l.append(i, b, s, d); i.onchange = () => { m.extras[k] = i.checked; snd.relay(k); save(); refresh(); }; return l; }));
    $('told').textContent = ''; refresh(true);
  }
  const api = {
    total, miles, color: (c) => made[c.id].paint === own(c) ? c.paint : PAINTS[made[c.id].paint].hex,
    get open() { return document.body.hasAttribute('data-build'); },
    ready(c) { car = c; worn = made[c.id].paint; to = from = vec(c, worn); at = 1; draw(); },
    show(on) { if (on === api.open) return; document.body.toggleAttribute('data-build', on); panel.hidden = !on; $('make').firstChild.textContent = on ? 'Done' : 'Make it yours'; $('make').setAttribute('aria-expanded', String(on)); $('back').hidden = $('book').hidden = on;
      if (on) { if (!shows()) $('told').textContent = 'The colours did not load. The price still counts them.'; panel.querySelector('input:checked').focus({ preventScroll: true }); } else $('make').focus({ preventScroll: true }); },
    // photo: h front, v side, r rear, t all round
    dress(P, name, photo) { gl.uniform4fv(P.u.uOld, from); gl.uniform4fv(P.u.uNew, to); gl.uniform1f(P.u.uDye, at); gl.uniform1f(P.u.uNeu, { sedan: 1, wagon: .25 }[car.id] || 0); api.base(P, name, photo); },
    base(P, name, photo) { gl.uniform3fv(P.u[name], BASE[car.id][photo] || [1, 1, 1]); },
    tower(P, on) { gl.uniform4fv(P.u.uDress, CARS.flatMap((c) => { const v = vec(c, made[c.id].paint); if (!on) v[3] = 0; return v; })); gl.uniform3fv(P.u.uBase, CARS.flatMap((c) => BASE[c.id].s)); },
  };
  $('make').onclick = () => api.show(!api.open); panel.onsubmit = (e) => { e.preventDefault(); api.show(false); };
  panel.addEventListener('wheel', (e) => e.stopPropagation(), { passive: true });
  return api;
}
