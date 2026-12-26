// The cabin wakes up when you sit down: lanterns, then the screen, then the route draws itself. The knob on the console turns the lanterns up and down.
import { CABINS } from './cabins.js';
// where each car takes you: the night photo, [x, y] of the vanishing point in the cabin photo, its height in the night photo, how much of it you see, mirrored or not
const PLACE = { avenue: .540, bridge: .628, lane: .575, bay: .553 };
const TRIP = { city: ['lane', .5, .305, .86, 1], road: ['bay', .5, .355, .96, 1], pick: ['bridge', .5, .285, .92, -1], wagon: ['bay', .5, .37, .90, -1], coupe: ['lane', .5, .272, .92, -1], sedan: ['avenue', .5, .345, .90, 1], sport: ['avenue', .5, .362, .90, -1], suv: ['bridge', .5, .362, .92, 1] };
const OUT = 4.7, ROLL = 6.6;      // when the garage goes dark, and how long the drive takes
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), soft = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
// a lantern catches, drops, and then comes up
const catching = (t) => t <= 0 ? 0 : t < .06 ? .5 : t < .13 ? .1 : t < .19 ? .62 : t < .25 ? .3 : .3 + .7 * soft((t - .25) / .7);
export function makeCabin({ R, picture, snd, calm, look, none }) {
  const el = document.getElementById('knob'), START = 70; let car = '', tex = null, glass = null, night = null, wet = 1, t = -1, level = START, shown = 0, said = 0, gone = 0, used = false, down = null, tick = 0, low = 0;
  const lamps = new Float32Array(4), bulbs = new Float32Array(16), live = new Float32Array(4);
  const set = (v, by) => { v = clamp(Math.round(v), 0, 100); if (v === level) return; if (by && Math.floor(v / 10) !== Math.floor(level / 10)) snd.tick(); level = v; tell(); if (by) { used = true; el.dataset.used = ''; } };
  const tell = () => { el.setAttribute('aria-valuenow', level); el.setAttribute('aria-valuetext', level ? `${level} percent` : 'Off'); }; tell();
  el.addEventListener('pointerdown', (e) => { el.setPointerCapture(e.pointerId); down = { x: e.clientX, y: e.clientY, v: level }; e.stopPropagation(); });
  el.addEventListener('pointermove', (e) => { if (down) { e.stopPropagation(); set(down.v + (e.clientX - down.x - (e.clientY - down.y)) * .55, true); } });
  ['pointerup', 'pointercancel'].forEach((n) => el.addEventListener(n, () => { down = null; }));
  el.addEventListener('wheel', (e) => { e.preventDefault(); set(level - Math.sign(e.deltaY) * 5, true); }, { passive: false });
  el.addEventListener('keydown', (e) => { const d = { ArrowUp: 5, ArrowRight: 5, ArrowDown: -5, ArrowLeft: -5, PageUp: 20, PageDown: -20, Home: -100, End: 100 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); set(level + d, true); });
  el.addEventListener('focus', () => { if (car && el.matches(':focus-visible')) look(CABINS[car].knob[0] / 1920); });
  return {
    async load(id) { car = id; tex = null; t = -1; bulbs.fill(-9999); CABINS[id].lamps.forEach((b, i) => bulbs.set(b, i * 4)); glass = night = null; const p = await picture(`img/cabin/${id}.webp`); if (car === id) tex = p;
      Promise.all([picture(`img/cabin/g-${id}.webp`), picture(`img/night/${TRIP[id][0]}.webp`)]).then(([a, b]) => { if (car === id) { glass = a; night = b; wet = TRIP[id][0] === 'bay' ? 0 : 1; } }).catch((e) => console.warn('This car stays in the garage.', e)); },
    sleep() { t = -1; said = 0; gone = 0; },
    // on: you are in the seat, or nearly
    step(dt, on) {
      const n = car ? CABINS[car].lamps.length : 2; if (on) { if (t < 0) t = 0; t += Math.min(dt, 60) / 1000; if (calm) t = Math.max(t, 30); if (!night && t > OUT) t = OUT; }
      if (!calm && on && t > OUT && gone === 0) { gone = 1; snd.relay(2); } if (!calm && on && t > OUT + .75 && gone === 1) { gone = 2; snd.gate(); }
      shown += (level - shown) * (1 - Math.exp(-dt / 70)); if (t < .1) shown = level;
      for (let i = 0; i < 4; i++) { const at = .22 + (i % 2) * .34 + (i > 1 ? .62 : 0); if (!calm && i < n && t > at && said === i) { said++; snd.relay(i % 2); } lamps[i] = (i < n ? catching(t - at) : 0) * shown / START; }
      const go = soft((t - 1.75) / 2.7); live[0] = lamps.slice(0, n).reduce((a, b) => a + b, 0) / n; live[1] = soft((t - 1.05) / .6); live[2] = go * 1.02; live[3] = calm || t < 4.9 ? -1 : ((t - 4.9) % 6.5) / 2.6;
      if (on && t > (night ? OUT + ROLL + .4 : 4.4)) el.dataset.ready = ''; else delete el.dataset.ready;
      if (on && t > 1.6 && t < 1.7) look((CABINS[car].screen[0] + CABINS[car].screen[2] + CABINS[car].knob[0] * 2) / 4 / 1920, true);
    },
    paint(P) { const u = P.u, g = R.gl, c = car && CABINS[car], away = !!(tex && night); g.uniform1f(u.uTrip, away ? 1 : 0); R.bind(P, 'tGlass', 16, away ? glass : none()); R.bind(P, 'tNight', 17, away ? night : none());
      if (away) { const k = TRIP[car], x = clamp((t - OUT - 1) / ROLL), s = x < .5 ? 2 * x * x : 1 - 2 * (1 - x) * (1 - x), near = 1 - s / .36, half = near <= .012 ? 9 : .040 / near; // s: how far you have rolled; the gate is a third of the way
        g.uniform4f(u.uGate, soft((t - OUT - .75) / 1.5), t < 0 ? .04 : half, 1 - .97 * soft((t - OUT) / .35), wet * soft((t - OUT - 4.6) / 3.5)); g.uniform4f(u.uRoad, 1.25 * (1 - s), k[3], k[4], s > .40 && x < 1 ? 1e-4 + (s - .40) * 5 : 0); g.uniform3f(u.uVp, k[1], k[2], PLACE[k[0]]); } g.uniform1f(u.uAlive, tex ? 1 : 0); if (!tex) { R.bind(P, 'tCab', 6, none()); return; }
      R.bind(P, 'tCab', 6, tex); g.uniform4f(u.uScr, c.screen[0], c.screen[1], c.screen[2], c.screen[3]); g.uniform4fv(u.uBulb, bulbs); g.uniform4fv(u.uLamp, lamps); g.uniform4fv(u.uLive, live); g.uniform4f(u.uKnob, c.knob[0], c.knob[1], c.knob[2], shown / 100 * soft((t - 1.2) / .8)); },
    // where the knob is on the window: seat = [x, y] shift, fit = part of the photo you see, near = parallax
    // on a phone the buttons cover the console: how far the photo has to go up, in half windows
    lift(fit, w, h) { if (!car || w >= h) return 0; if (!(tick++ % 30)) low = document.getElementById('cabin').getBoundingClientRect().top; const [, ky, r] = CABINS[car].knob, d = Math.max(44, r * 2.9 / 1920 / fit[0] * w); return clamp((((ky / 1080 - .5) / fit[1] + .5) * h + d / 2 + 6 - low) / h * 2, 0, .7); },
    place(fit, seat, near, w, h, up) { if (!car) return; const [kx, ky, r] = CABINS[car].knob, px = kx / 1920, py = ky / 1080, sm = (a, b, x) => soft((x - a) / (b - a)), n = sm(.40, 1.05, py) + .8 * sm(.22, .55, Math.abs(px - .5)) * sm(.12, .5, py) - .35;
      const x = ((px + near[0] * n - .5 - seat[0]) / fit[0] + .5) * w, y = ((py + near[1] * n - .5 - seat[1]) / fit[1] + .5 - up / 2) * h, d = Math.max(44, r * 2.9 / 1920 / fit[0] * w); el.style.width = el.style.height = d.toFixed(1) + 'px'; el.style.transform = `translate(${(x - d / 2).toFixed(1)}px,${(y - d / 2).toFixed(1)}px)`; },
    get level() { return level; }, get t() { return t; } };
}
