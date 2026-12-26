import { makeClose } from './close.js';
import { CARS, usd } from './cars.js';
import { makeGL, DIM } from './gl.js';
import * as snd from './sound.js';
import { keep, music, voice } from './site.js';
import { makeSpin } from './spin.js';
import { ANGLES } from './photo.js';
import { makeBuild } from './build.js';
import { makeRay } from './xray.js';
import { makeDrive } from './drive.js';
import { makeCabin } from './cabin.js';

const $ = (id) => document.getElementById(id), body = document.body, canvas = $('gl');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const N = CARS.length, { TOP, BY, GROUND, GO, MID, SHAFT, floorY } = DIM;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ease = { io: (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, out: (t) => 1 - Math.pow(1 - t, 3), in: (t) => t * t, lin: (t) => t };

// ---- everything that can change
const S = { scene: 'street', busy: true, pos: 6, goal: 6, car: -1, liftOn: 0, shade: 0, bars: 0, blur: 0, tilt: 0, film: false, fast: false, lamp: new Float32Array(N), lit: new Float32Array(N), slide: new Float32Array(N), hover: new Float32Array(N), liftY: 0, gate: 0, gateLit: .0, fade: 1, p: 0, holding: false, push: 0, turnT: 0, turnDir: 1, view: 0, lean: [0, 0], hoverAt: -1, focus: 0, ang: 33, vel: 0, idle: false };
const cam = { x: 1360, y: 765, w: 1360 };       // the middle of the picture and half its width, in pixels of the street photo
let W = 1, Hh = 1, OW = 1, OH = 1, asp = 1, scale = 1, R, T = {}, foot = new Float32Array(CARS.map((c) => (c.foot - 410) / 460));

// ---- where the camera stands
const mid = (f) => { const i = clamp(Math.floor(f), 0, N - 2), t = f - i; return mix(BY[i], BY[i + 1], t) - 46; };
const views = {
  street() { if (asp < 1) { const w = Math.max(765 * asp, 640), h = w / asp; return { x: 1398, y: 92 - .47 * h + h, w }; } const w = Math.min(1500, Math.max(750 * asp, asp > 1.4 ? 1310 : 0)), h = w / asp; return { x: 1402, y: h + Math.max(0, 1530 - 2 * h) * .4, w }; },
  floor(f) { if (asp < 1) { const w = 176; return { x: MID, y: mid(f) + .16 * w / asp, w }; } const w = 392 * Math.max(1, 1.5 / asp); return { x: 1532, y: mid(f), w }; },
  ride() { const y = GROUND - S.liftY - 46; if (asp < 1) { const w = 176; return { x: SHAFT, y: y + .1 * w / asp, w }; } const w = 392 * Math.max(1, 1.5 / asp); return { x: 1584, y: Math.min(y, 1300), w }; },
  gate() { return { x: 1360.6, y: mix(1312, 1318, S.push), w: mix(asp < 1 ? 236 : Math.max(330, 190 * asp), asp < 1 ? 40 : 70, S.push) }; },
};
const from = {}; let camMix = 1, camGoal = () => views.street();
function look(view, dur, e = ease.io) { Object.assign(from, cam); camGoal = view; camMix = 0; return tween(dur, (t) => { camMix = t; }, e); }
function aim() { const g = camGoal(); if (camMix >= 1) return Object.assign(cam, g); const w = from.w * Math.pow(g.w / from.w, camMix), k = Math.abs(g.w - from.w) > 60 ? (from.w - w) / (from.w - g.w) : camMix; cam.w = w; cam.x = mix(from.x, g.x, k); cam.y = mix(from.y, g.y, k); }

// ---- small clockwork
const tweens = new Set();
function tween(dur, fn, e = ease.io) { const ms = dur * (calm ? .18 : S.fast ? .3 : 1) * 1000; return new Promise((done) => tweens.add({ t: 0, ms, fn, e, done })); }
const wait = (s) => tween(s, () => {});
function scene(name) { S.scene = name; body.dataset.scene = name; const show = (id, on) => { const el = $(id); el.hidden = !on; }; show('street', name === 'street'); show('car', name === 'floors'); show('floors', name === 'floors'); show('light', name === 'dark'); show('lit', name === 'lit'); }
function say(text) { $('say').textContent = text; $('say').classList.toggle('on', !!text); }

// ---- words
$('floors').append(...CARS.map((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = i + 1; b.style.setProperty('--c', c.paint); b.setAttribute('aria-label', `Floor ${i + 1}, ${c.kind}`); b.onclick = () => go(i); return b; }).reverse());
let shown = -1;
function words(i) { if (i === shown) return; shown = i; const c = CARS[i]; body.style.setProperty('--paint', build.color(c)); $('kind').textContent = c.kind; $('line').textContent = c.line; $('seats').textContent = c.seats; $('ev').textContent = c.ev + build.miles(c) + ' miles'; $('all').textContent = c.all + build.miles(c) + ' miles'; $('price').textContent = usd(build.total(c)); drive.tell(c);
  [...$('floors').children].forEach((b, k) => b.setAttribute('aria-current', String(N - 1 - k === i))); }

// ---- the visit
function go(i) { S.goal = clamp(i, 0, N - 1); }
async function goUp(i = S.goal) { if (S.busy || S.scene !== 'street') return; S.busy = true; $('street').classList.add('off'); S.goal = i; S.pos = i; words(i); tween(1.6, (t) => { S.focus = t; });
  await look(() => views.floor(S.pos), 2.3); scene('floors'); $('street').classList.remove('off'); S.busy = false; $('bring').focus({ preventScroll: true }); }
async function toStreet() { if (S.busy || S.scene === 'street') return; if (S.scene === 'lit' || S.scene === 'dark') return sendBack(true); S.busy = true; $('car').classList.add('off'); $('floors').style.opacity = 0; tween(1.6, (t) => { S.focus = 1 - t; }); await look(views.street, 2); scene('street'); $('car').classList.remove('off'); $('floors').style.opacity = ''; S.busy = false; $('up').focus({ preventScroll: true }); }

const pics = new Map();
const picture = (src, kind = 'tex') => { if (!pics.has(src)) pics.set(src, R.bitmap(src).then((b) => { const t = R[kind](b); b.close(); return t; }).catch((e) => { pics.delete(src); throw e; })); return pics.get(src); };
let sides = [], spin, build, drive, ray, cabin, macro;
async function bringDown() {
  if (S.busy || S.scene !== 'floors') return; S.busy = true; const i = Math.round(S.goal), c = CARS[i]; S.goal = S.pos = i; if (spin.id !== c.id) spin.free();
  const need = picture(`img/h-${c.id}.webp`), more = picture(`img/v-${c.id}.webp`), rear = picture(`img/r-${c.id}.webp`), seat = picture(`img/n-${c.id}.webp`); const coats = ['h', 'v', 'r'].map((k) => picture(`img/paint/${k}-${c.id}.webp`, 'mask').catch(() => null)); [need, more, rear, seat].forEach((p) => p.catch(() => {})); build.ready(c); drive.ready(c); ray.ready(c);
  for (const [k, v] of pics) if (!k.endsWith(`-${c.id}.webp`)) { pics.delete(k); v.then((t) => R.gl.deleteTexture(t)).catch(() => {}); }      // only one car's photos stay in memory
  $('car').classList.add('off'); $('floors').style.opacity = 0; say(`The lift is coming to floor ${i + 1}.`); snd.lift(true);
  const y0 = S.liftY; tween(.5, (t) => { S.liftOn = Math.max(S.liftOn, t); }); look(views.ride, 1.2); await tween(1.1 + .16 * i, (t) => { S.liftY = mix(y0, floorY(i), t); }); snd.lift(false); snd.relay(2);
  S.car = i; say('');
  look(() => { const a = views.floor(S.pos), b = views.ride(), k = S.slide[i] / GO; return { x: mix(asp < 1 ? a.x : b.x, b.x, k), y: b.y, w: b.w }; }, .6); await tween(1.7, (t) => { S.slide[i] = GO * t; }); snd.relay(1); await wait(.18); snd.lift(true);
  const y1 = S.liftY, ride = 1.7 + .30 * i;
  await tween(ride, (t) => { S.liftY = mix(y1, 0, t); }); snd.lift(false); snd.relay(0);
  S.push = 0; await look(views.gate, 1.3); 
  try { T.front = await need; T.coat = await coats[0]; } catch { say(''); fail('The photo of this car did not load.', () => sendBack()); return; }
  tween(.5, (t) => { S.gateLit = 1 - t * .85; }, ease.in); snd.gate();
  tween(1.7, (t) => { S.gate = t; }); await wait(.75); await tween(1.25, (t) => { S.push = t; S.fade = 1 - clamp(t * 1.6 - .6); }, ease.in);
  S.p = 0; S.view = 0; S.turnT = 0; sides = [{ name: 'Front', photo: 'h', tex: T.front, coat: T.coat }]; scene('dark'); $('car').classList.remove('off'); $('floors').style.opacity = '';
  tween(.8, (t) => { S.fade = t; }); S.busy = false; $('hold').focus({ preventScroll: true });
  const [a, b, ca, cb] = await Promise.allSettled([more, rear, coats[1], coats[2]]); if (S.car !== i) return; if (a.status === 'fulfilled') sides.push({ name: 'Side', photo: 'v', tex: a.value, coat: ca.value }); if (b.status === 'fulfilled') sides.push({ name: 'Rear', photo: 'r', tex: b.value, coat: cb.value }); drawSides();
  Promise.all([seat, cabin.load(c.id).catch((e) => console.warn('This cabin stays as it was photographed.', e))]).then(([tex]) => { if (S.car === i) addSide({ name: 'Inside', inside: true, tex }); }).catch(() => {});
  if (a.status === 'fulfilled') Promise.all([picture(`img/x-${c.id}.webp`), picture(`img/paint/d-${c.id}.webp`)]).then(([x, data]) => { if (S.car === i) addSide({ name: 'X-ray', photo: 'v', tex: a.value, coat: ca.value, ray: { x, data } }); }).catch((e) => console.warn('No glass view of this car.', e));
  if (c.dim) try { if (await spin.load(c.id, innerWidth * Math.min(devicePixelRatio || 1, 1.5) < 1000, () => S.car === i) && S.car === i) addSide({ name: 'All round', spin: true, get tex() { return spin.tex; } }); } catch (e) { console.warn('No round view of this car.', e); }
  if (S.car === i) try { if (await macro.load(c.id) && S.car === i) { drawSides(); drawSpots(); } } catch (e) { console.warn('No close photographs of this car.', e); }
}
const ORDER = ['Front', 'Side', 'Rear', 'All round', 'X-ray', 'Inside'];
function addSide(s) {      // the buttons keep this order, whichever photo arrives first
  if (sides.some((q) => q.name === s.name)) return; const now = sides[S.view], next = sides[S.next], after = sides.findIndex((q) => ORDER.indexOf(q.name) > ORDER.indexOf(s.name)), at = after < 0 ? sides.length : after;
  sides.splice(at, 0, s); S.view = sides.indexOf(now); if (next) S.next = sides.indexOf(next); drawSides(); }
function drawSides() { const box = document.querySelector('.turn'), had = [...box.children].indexOf(document.activeElement); $('hint').hidden = S.touched || !round(); box.replaceChildren(...sides.map((s, k) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = s.name; b.setAttribute('aria-pressed', String(k === S.view)); b.onclick = () => turn(k); return b; }), ...(macro?.ready ? [detailsTab()] : [])); box.hidden = sides.length < 2; if (had >= 0) box.children[had]?.focus({ preventScroll: true }); }
// ---- details: the camera goes right up to a part of the car
const SIDE = { h: 'Front', v: 'Side', r: 'Rear' }, sideOf = (k) => sides.findIndex((s) => s.name === SIDE[macro.photo(k)]), near = $('near'), spots = $('spots'); let opener = null, going = false;
function detailsTab() { const b = document.createElement('button'); b.type = 'button'; b.className = 'more'; b.textContent = 'Details'; b.onclick = () => goNear(0, b); return b; }
function drawSpots() { spots.replaceChildren(...macro.parts.map((p, k) => { const b = document.createElement('button'); b.type = 'button'; b.hidden = true; b.innerHTML = '<i></i>'; const t = document.createElement('span'); t.textContent = p.name; b.append(t); b.setAttribute('aria-label', `Look closely: ${p.name.toLowerCase()}`); b.onclick = () => goNear(k, b); return b; }));
  $('nears').replaceChildren(...macro.parts.map((p, k) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = p.name; b.onclick = () => nextNear(k); return b; })); }
function placeSpots() { const now = sides[S.view], ok = macro.ready && !macro.on && !going && !turning && !S.busy && S.scene === 'lit' && now?.photo && !now.ray && !build.open && !drive.open, f = ok && fit(wide(now));
  [...spots.children].forEach((b, k) => { const show = ok && SIDE[macro.photo(k)] === now.name; let x = 0, y = 0; if (show) { const [px, py] = macro.parts[k].at; x = ((px / 1920 - .5) * 2 / f[0] + 1) / 2 * innerWidth; y = (1 - (.5 - py / 1080) * 2 / f[1] - (S.up || 0)) / 2 * innerHeight; b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; } const hide = !show || x < 22 || x > innerWidth - 22; if (b.hidden !== hide) b.hidden = hide; }); }
function nearWords(p, k) { if (!p) { near.classList.remove('on'); near.classList.add('leave'); return; } near.hidden = false; near.classList.remove('on', 'leave'); setTimeout(() => { $('nearname').textContent = p.name; $('nearline').textContent = p.line; $('lamp').hidden = !p.glow; lampWord(); near.classList.add('on'); }, calm ? 60 : 380); [...$('nears').children].forEach((b, j) => b.setAttribute('aria-pressed', String(j === k))); }
const lampWord = () => { $('lamp').firstChild.textContent = macro.lit ? 'Light off' : 'Light on'; };
async function goNear(k, from) { if (!macro.ready || macro.on || going || turning || S.busy || S.scene !== 'lit') return; const j = sideOf(k); if (j < 0) return; going = true; opener = from?.className || ''; const which = k; if (build.open) build.show(false); if (drive.open) drive.show(false);
  body.toggleAttribute('data-near', true); if (S.view !== j) await turn(j, .85); const arrive = macro.into(k); $('nears').children[which].focus({ preventScroll: true }); await arrive; going = false; }
async function nextNear(k) { if (going || macro.busy || !macro.on || k === macro.at || k < 0 || k > 3) return; $('nears').children[k].focus({ preventScroll: true }); await macro.go(k); S.view = sideOf(k); document.querySelectorAll('.turn button:not(.more)').forEach((b, j) => b.setAttribute('aria-pressed', String(j === S.view))); }
async function stepBack() { if (going || macro.busy || !macro.on) return; going = true; const k = macro.at; await macro.out(); near.hidden = true; body.removeAttribute('data-near'); going = false; placeSpots(); setTimeout(() => (opener === 'more' ? document.querySelector('.turn .more') : spots.children[k])?.focus({ preventScroll: true }), 60); }
$('far').onclick = stepBack; $('lamp').onclick = () => { macro.flick(); lampWord(); };
async function lightUp() { if (S.scene !== 'dark') return; const c = CARS[S.car]; scene('lit'); $('kind2').textContent = c.kind; $('cabin').textContent = c.cabin; drawSides(); snd.chord(S.car); document.querySelector('.turn button')?.focus({ preventScroll: true }); }
let turning = false, grab = null;
// ---- the cabin: you sit between the front seats and look about
S.seat = [0, 0]; S.seatGoal = [0, 0];
const inSeat = () => S.scene === 'lit' && !turning && !!sides[S.view]?.inside;
const fitSeat = () => { const a = 16 / 9, z = calm ? .96 : .9 - .012 * Math.sin(clock * .17); return asp >= a ? [z, z * a / asp] : [Math.min(z, asp / a * (asp < 1 ? 1 : z)), asp < 1 ? 1 : z]; };
// ---- the round floor: one car, all the way round
const round = () => sides.find((s) => s.spin), inRound = () => S.scene === 'lit' && !!(sides[S.view]?.spin || (turning && sides[S.next]?.spin)), START = { Front: 33, Side: 90, 'X-ray': 90, Rear: 213 };
function enterRound(byHand) { const k = sides.indexOf(round()); if (k < 0 || turning || macro.on || going || S.view === k) return false; show(START[sides[S.view].name] ?? 33); turn(k, byHand ? .75 : 1.25); return true; }
function touched() { S.idle = false; if (!S.touched) { S.touched = true; $('hint').classList.add('off'); } }
const NAMES = ['the front', 'the front left corner', 'the left side', 'the rear left corner', 'the rear', 'the rear right corner', 'the right side', 'the front right corner'];
// the photo spinner: whole photos, one at a time, no melting between them. S.at is the place between photos, S.pic the photo on show, S.vel photos a second
S.at = 0; S.pic = 0; const FULL = 560;      // pixels of your hand for a whole turn
const photos = () => ANGLES[CARS[S.car].id], gap = (a, b, n) => { const d = Math.abs(a - b) % n; return Math.min(d, n - d); };
function show(deg) { const A = photos(); let k = 0; A.forEach((a, i) => { if (gap(a, deg, 360) < gap(A[k], deg, 360)) k = i; }); S.pic = S.at = k; S.ang = A[k]; S.vel = 0; }
function roll(d) { const A = photos(), n = A.length; S.at = ((S.at + d) % n + n) % n; const k = Math.round(S.at) % n; if (k !== S.pic && gap(S.at, S.pic, n) > .58) { S.pic = k; S.ang = A[k]; } }
const dial = $('dial'); let dialAt = -1; dial.addEventListener('input', () => { touched(); show(+dial.value); });
function rotate(dt) {
  if (!(grab && grab.round)) { if (Math.abs(S.vel) > .12) { roll(S.vel * Math.min(dt, 50) / 1000); S.vel *= Math.pow(.91, dt * .06); } else { S.vel = 0; S.at = S.pic; } }
  const a = Math.round(S.ang) % 360; if (a !== dialAt) { dialAt = a; if (+dial.value !== a) dial.value = a; dial.style.setProperty('--at', a / 360); const n = `You see ${NAMES[Math.round(a / 45) % 8]}`; if (dial.getAttribute('aria-valuetext') !== n) dial.setAttribute('aria-valuetext', n); }
}
async function turn(k, dur = 0) { if (!dur && sides[k]?.spin && S.view !== k && !turning && S.scene === 'lit') return enterRound(false); dur = dur || 1.25; if (macro.on || turning || S.scene !== 'lit' || k === S.view || !sides[k]) return; turning = true; const was = sides[S.view], to = sides[k], same = (was.ray && to.name === 'Side') || (to.ray && was.name === 'Side'); S.next = k; S.turnDir = k > S.view ? 1 : -1; document.querySelectorAll('.turn button:not(.more)').forEach((b, j) => b.setAttribute('aria-pressed', String(j === k))); if (document.activeElement?.parentElement?.className === 'turn') document.querySelectorAll('.turn button:not(.more)')[k].focus({ preventScroll: true }); const seat = !!(sides[k].inside || sides[S.view].inside); if (sides[k].inside) { cabin.sleep(); S.seatGoal = asp < 1 ? [-.45, 0] : [0, 0]; S.seat = [...S.seatGoal]; } snd.gate(); body.toggleAttribute('data-round', !!sides[k].spin); body.toggleAttribute('data-inside', !!sides[k].inside); if (was.ray) await paintBack(); if (!same) await tween(seat ? Math.max(dur, 1.7) : dur, (t) => { S.turnT = t; }); S.view = sides.indexOf(to); S.turnT = 0; turning = false; document.querySelectorAll('.turn button:not(.more)').forEach((b, j) => b.setAttribute('aria-pressed', String(j === S.view))); if (!to.spin) S.idle = false; if (to.ray) toGlass(); }
// the paint turns to glass from the nose to the tail, and back again before you look from another side
S.glass = 0; let pane = 0; const wide = (s) => s.name === 'Side' || !!s.ray;
function toGlass() { const id = ++pane; ray.show(true); snd.gate(); tween(calm ? .4 : 1.9, (t) => { if (id === pane) S.glass = t; }); }
async function paintBack() { pane++; ray.show(false); S.closing = true; const g = S.glass, settle = ray.settle(); await tween(calm ? .2 : .55, (t) => { S.glass = g * (1 - t); settle(t); }); S.closing = false; ray.stop(); }
// booked: the headlights blink twice, and the car goes up to wait
async function booked(text) { if (turning || S.busy) return; $('lit').classList.add('off'); if (S.view) await turn(0); S.busy = true; await wait(.35); for (const n of [0, 1]) { snd.relay(n); await tween(.13, (t) => { S.blink = t; }, ease.out); await tween(.34, (t) => { S.blink = 1 - t; }, ease.in); await wait(.10); } await wait(.25); S.busy = false; say(text); await sendBack(); if (S.scene === 'floors') { say(''); $('told2').textContent = text; } }
async function sendBack(street = false) {
  if (macro?.on && !macro.busy) await stepBack(); if (S.busy || turning || macro.on || going) return; S.busy = true; const i = S.car; build.show(false); drive.show(false, true); $('lit').classList.add('off'); await tween(.6, (t) => { S.fade = 1 - t; });
  pane++; ray.show(false); ray.stop(); S.glass = 0; scene('ride'); $('lit').classList.remove('off'); body.removeAttribute('data-round'); body.removeAttribute('data-inside'); S.idle = false; S.vel = 0; S.push = 0; S.gate = 0; S.gateLit = 1; Object.assign(cam, views.gate()); camGoal = views.gate; camMix = 1; await tween(.5, (t) => { S.fade = t; });
  snd.lift(true); look(views.ride, 1.2); const up = 1.4 + .2 * i; await tween(up, (t) => { S.liftY = mix(0, floorY(i), t); }); snd.lift(false); snd.relay(1);
  look(() => views.floor(S.pos), 1.4); await tween(1.4, (t) => { S.slide[i] = GO * (1 - t); }); S.car = -1; macro.drop(); spots.replaceChildren(); scene('floors'); S.busy = false; shown = -1; words(i); if (street) toStreet(); else $(drive.held(i) ? 'calendar' : 'bring').focus({ preventScroll: true });
}
function fail(text, retry) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Try again'; b.onclick = () => { say(''); S.busy = false; retry(); }; $('say').replaceChildren(text + ' ', b); $('say').classList.add('on'); }

voice.say = say;
// ---- hands
$('up').onclick = () => goUp(6); $('bring').onclick = bringDown; $('back').onclick = () => sendBack(); $('home').onclick = toStreet;
const hold = $('hold'), press = (on) => { if (S.scene === 'dark' && !S.busy) S.holding = on; else S.holding = false; };
hold.addEventListener('pointerdown', (e) => { hold.setPointerCapture(e.pointerId); press(true); }); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => hold.addEventListener(n, () => press(false)));
hold.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); press(true); } }); hold.addEventListener('keyup', () => press(false)); hold.addEventListener('blur', () => press(false)); hold.addEventListener('contextmenu', (e) => e.preventDefault());
hold.addEventListener('click', (e) => { if (e.detail === 0 && S.scene === 'dark') S.auto = true; });      // screen readers click, they cannot hold
let acc = 0, still = 0;
addEventListener('wheel', (e) => { if (e.ctrlKey || S.busy || inRound()) return; const now = performance.now(); if (now - still > 220) acc = 0; still = now; acc += e.deltaMode ? e.deltaY * 30 : e.deltaY; if (Math.abs(acc) < 70) return; const d = Math.sign(acc); acc = 0; if (macro?.on || going) { nextNear(clamp(macro.at + d, 0, 3)); return; }
  if (S.scene === 'street') goUp(6); else if (S.scene === 'floors') { if (Math.abs(S.goal - S.pos) < .6) go(Math.round(S.goal) - d); } else if (S.scene === 'lit') turn(clamp(S.view + d, 0, sides.length - 1)); }, { passive: true });
addEventListener('wheel', (e) => { if (e.ctrlKey || !inRound()) return; touched(); S.vel = 0; if (performance.now() - S.wheelAt > 260) S.wheel = 0; S.wheelAt = performance.now(); S.wheel = (S.wheel || 0) + (e.deltaMode ? 30 : 1) * (e.deltaY + e.deltaX); if (Math.abs(S.wheel) >= 60) { S.at = S.pic; roll(Math.sign(S.wheel)); S.wheel = 0; } }, { passive: true });
addEventListener('keydown', (e) => { if (e.target === hold) return; if (build?.open) { if (e.key === 'Escape') return build.show(false); if ($('build').contains(e.target)) return; } if (drive?.open) { if (e.key === 'Escape') return drive.show(false); if ($('drive').contains(e.target)) return; } const d = { ArrowUp: 1, PageUp: 1, ArrowDown: -1, PageDown: -1 }[e.key]; if (S.scene === 'floors' && d) { e.preventDefault(); go(Math.round(S.goal) + d); } if (macro?.on || going) { if (e.target.matches?.('input')) return; const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); nextNear(macro.at + k); } if (e.key === 'Escape') stepBack(); return; } if (S.scene === 'lit') { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k && inRound() && !turning) { e.preventDefault(); touched(); S.vel = 0; S.at = S.pic; roll(k); } else if (k) turn(clamp(S.view + k, 0, sides.length - 1)); } if (e.key === 'Escape') { if (S.scene === 'lit') sendBack(); else if (S.scene === 'floors') toStreet(); } });
function floorAt(e) { const x = cam.x + (e.clientX / innerWidth * 2 - 1) * cam.w, y = cam.y + (e.clientY / innerHeight * 2 - 1) * cam.w / asp; return x > 1100 && x < 1934 ? TOP.findIndex((t, i) => y > t - 15 && y <= BY[i] + 15) : -1; }
canvas.addEventListener('pointerdown', (e) => { grab = { x: e.clientX, y: e.clientY, pos: S.pos, moved: false, round: inRound(), want: 0, ang: S.ang, x0: e.clientX, t: performance.now() }; if (grab.round) { touched(); S.vel = 0; } canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => {
  S.lean = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; S.hoverAt = S.scene === 'street' || S.scene === 'floors' ? floorAt(e) : -1; canvas.style.cursor = S.hoverAt >= 0 && !S.busy ? 'pointer' : S.scene === 'lit' ? (grab ? 'grabbing' : 'grab') : '';
  if (macro?.on || going) { macro.move(...S.lean); canvas.style.cursor = macro.hot(...S.lean, S.near2 || [0, 0]) ? 'pointer' : ''; return; }
  if (inSeat() && !S.busy) { if (e.pointerType === 'mouse' && !grab) S.seatGoal = [...S.lean]; else if (grab) { const f = fitSeat(), room = Math.max(1 - f[0], .06); S.seatGoal = [clamp(S.seatGoal[0] - (e.clientX - grab.x) / innerWidth * f[0] * 3.6 / room, -1, 1), clamp(S.seatGoal[1] - (e.clientY - grab.y) / innerHeight * 1.6, -1, 1)]; grab.x = e.clientX; grab.y = e.clientY; } touched(); return; }
  if (grab && S.scene === 'lit' && !S.busy) { if (!grab.round && Math.abs(e.clientX - grab.x) > 7 && round() && Math.abs(e.clientX - grab.x) > Math.abs(e.clientY - grab.y) && (inRound() || enterRound(true))) { grab.round = true; grab.x0 = e.clientX; grab.t = performance.now(); touched(); }
    if (grab.round) { const now = performance.now(), d = (e.clientX - grab.x0) / FULL * photos().length, dt = Math.max((now - grab.t) / 1000, .004); roll(d); S.vel = .6 * d / dt + .4 * S.vel; grab.x0 = e.clientX; grab.t = now; return; } }
  if (!grab || S.busy) return; const dx = e.clientX - grab.x, dy = e.clientY - grab.y; if (Math.hypot(dx, dy) > 8) grab.moved = true;
  if (S.scene === 'floors' && grab.moved) { S.goal = clamp(grab.pos + dy / innerHeight * (2 * cam.w / asp) / 131, -.3, N - .7); } });
canvas.addEventListener('pointerup', (e) => { if (!grab) return; const g = grab; grab = null; if (macro?.on || going) { const dx = e.clientX - g.x, dy = e.clientY - g.y; if (e.pointerType !== 'mouse') macro.rest(); if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) nextNear(macro.at - Math.sign(dx)); else if (Math.hypot(dx, dy) < 9 && macro.hot(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1, S.near2 || [0, 0])) { macro.flick(); lampWord(); } return; } if (g.round) { const top = Math.max(photos().length * 2.2, 18); S.vel = performance.now() - g.t > 85 || calm ? 0 : clamp(S.vel, -top, top); return; } if (S.busy || inSeat()) return; const dx = e.clientX - g.x, dy = e.clientY - g.y;
  if (S.scene === 'floors') { if (g.moved) { const d = S.goal - g.pos; go(Math.abs(d) > .16 && Math.abs(d) < 1 ? Math.round(g.pos) + Math.sign(d) : Math.round(S.goal)); } else { const i = floorAt(e); if (i >= 0) go(i); } }
  else if (S.scene === 'street') { const i = floorAt(e); if (i >= 0) goUp(i); else if (dy < -40) goUp(6); }
  else if (S.scene === 'lit' && Math.abs(dx) > 40) turn(clamp(S.view - Math.sign(dx), 0, sides.length - 1)); });
canvas.addEventListener('pointercancel', () => { if (grab && S.scene === 'floors') go(Math.round(S.goal)); grab = null; });
canvas.addEventListener('pointerleave', () => { S.hoverAt = -1; if (macro?.on) macro.rest(); });

// ---- drawing
function size() { const k = Math.min(devicePixelRatio || 1, 1.5, Math.max(1, 2100 / innerWidth)); OW = Math.max(2, Math.round(innerWidth * k)); OH = Math.max(2, Math.round(innerHeight * k)); W = Math.max(2, Math.round(OW * scale)); Hh = Math.max(2, Math.round(OH * scale)); if (canvas.width !== OW || canvas.height !== OH) { canvas.width = OW; canvas.height = OH; } asp = innerWidth / innerHeight; }
addEventListener('resize', size);
const fit = (side) => { const a = 16 / 9; const z = calm ? 1 : 1 - .024 * (.5 - .5 * Math.cos(clock * .2));      // the camera never quite stands still
  if (asp >= a) return [z, z * a / asp]; const x = z * Math.max(asp / a, asp < 1 ? (side === true ? .94 : side || .74) : 0); return [x, x * a / asp]; };
let last = 0, slow = 0, count = 0, clock = 0, drops = 0, good = 0;
let move = [0, 0, 0], old = [1360, 765, 1360];
function develop(dt) {      // the exposed frame goes through the lens
  const tower = S.scene === 'street' || S.scene === 'floors' || S.scene === 'ride', close = tower && !S.film && camGoal !== views.street && camGoal !== views.gate, soft = (v, g, s) => v + (g - v) * (1 - Math.exp(-dt / s));
  if (!S.film) S.bars = soft(S.bars, (S.busy && T.shown) || S.scene === 'dark' ? 1 : 0, 260); S.tilt = soft(S.tilt, close ? 1 : 0, 380);
  const wide = asp < 1 ? .062 : Math.max(0, (1 - asp / 2.39) / 2), ty = asp < 1 ? (S.scene === 'floors' && !S.busy ? .58 : .55) : .5;
  R.film.end({ W: OW, H: OH, move: tower ? move : [0, 0, 0], tilt: [ty, 68 * asp / (2 * cam.w), S.tilt * 9], blur: S.blur, follow: S.car >= 0 ? S.tilt : 0, bars: S.bars * wide, time: clock, grain: calm ? .012 : .028, streak: tower ? .55 : .34 });
}
function frame(now) {
  requestAnimationFrame(frame); const raw = now - last; last = now; const dt = Math.min(raw, 50); clock += dt / 1000; if (document.hidden) return;
  if (raw < 200 && T.ready) { slow += raw; if (++count === 45) { const ms = slow / count; if (ms > 21 && scale > .55) { scale = Math.max(.55, scale * (ms > 34 ? .7 : .85)); drops++; good = 0; size(); } else if (ms < 17.8 && scale < 1 && drops < 4 && ++good > 6) { scale = Math.min(1, scale / .85); good = 0; size(); } slow = count = 0; } }
  for (const t of [...tweens]) { t.t += dt; const k = t.ms ? clamp(t.t / t.ms) : 1; t.fn(t.e(k)); if (k >= 1) { tweens.delete(t); t.done(); } }
  const f = 1 - Math.exp(-dt / (calm ? 40 : 170)); S.pos += (S.goal - S.pos) * f; if (Math.abs(S.goal - S.pos) < .0005) S.pos = S.goal;
  if (S.scene === 'floors' && !S.busy) { S.liftY *= Math.exp(-dt / 900); S.liftOn *= Math.exp(-dt / 500); }      // the empty lift goes back to the ground
  if (S.scene === 'floors') { const n = clamp(Math.round(S.pos), 0, N - 1); words(n); if (!S.busy) $('car').style.opacity = clamp(1.15 - 2.6 * Math.abs(S.pos - n)); else $('car').style.opacity = ''; } else $('car').style.opacity = '';
  aim();
  if (S.scene === 'dark') { if (S.holding || S.auto) S.p += dt / (calm ? 700 : 2600); else S.p += S.p > .62 ? dt / 2600 : -dt / 900; S.p = clamp(S.p); hold.style.setProperty('--p', clamp(S.p / .62)); if (S.p >= 1) { S.auto = S.holding = false; lightUp(); } }
  if (T.ready) paint(dt);
}
function paint(dt) {
  const { gl } = R; const live = inRound() && spin.id; if (live) { rotate(dt); const c = CARS[S.car], f = fit(.7); S.near = S.near || [0, 0]; for (const k of [0, 1]) S.near[k] += ((calm ? 0 : S.lean[k]) - S.near[k]) * .06; spin.paint({ pic: S.pic, power: 1, dim: c.dim, lean: S.near, width: W / f[0], dress: build.dress }); }
  R.film.begin(W, Hh);
  if (S.scene === 'dark' || S.scene === 'lit') {
    const c = CARS[S.car];
    if (S.scene === 'dark') { const P = R.hall, u = P.u; gl.useProgram(P.p); R.bind(P, 'tPic', 6, T.front); R.bind(P, 'tMA', 14, T.coat || T.none); gl.uniform1f(u.uHasA, T.coat ? 1 : 0); build.dress(P, 'uSA', 'h'); gl.uniform1f(u.uP, S.p); gl.uniform1f(u.uEdge, asp < 1 ? 1 : 0); gl.uniform1f(u.uZoom, 1); gl.uniform1f(u.uCut, c.cut); gl.uniform1f(u.uFade, S.fade); gl.uniform2f(u.uPan, 0, 0); gl.uniform2fv(u.uFit, fit()); gl.uniform4fv(u.uL, c.lamps[0]); gl.uniform4fv(u.uR, c.lamps[1]); gl.uniform1f(u.uTime, clock); }
    else if (macro.on) { S.near2 = S.near2 || [0, 0]; for (const k of [0, 1]) S.near2[k] += ((calm ? 0 : S.lean[k]) - S.near2[k]) * (1 - Math.exp(-dt / 260)); const s = sides[S.view]; macro.paint({ side: s, fit: fit(wide(s)), up: S.up || 0, lean: S.near2, clock, dt, fade: S.fade, photo: s.photo }); }
    else if (sides[S.view].ray && (!turning || S.closing)) { const s = sides[S.view], f = fit(true); if ((build.open || drive.open) && !turning && !S.busy) turn(sides.findIndex((q) => q.name === 'Side')); if (!S.closing && !S.busy) ray.step(dt); const view = ray.camera(dt, f, innerWidth, innerHeight, S.closing); S.up = view.up; ray.place(view, innerWidth, innerHeight); ray.paint({ side: s.tex, coat: s.coat, x: s.ray.x, data: s.ray.data, none: T.none, dress: build.dress, view, edge: asp < 1 ? 1 : 0, fade: S.fade, glass: S.glass, clock }); }
    else { const P = R.turn, u = P.u; gl.useProgram(P.p); const from = sides[S.view], to = sides[turning ? S.next : S.view], fs = fitSeat(); for (const k of [0, 1]) S.seat[k] += (S.seatGoal[k] - S.seat[k]) * (1 - Math.exp(-dt / (calm ? 40 : 190)));
      gl.uniform1f(u.uIn, turning ? (to.inside ? 1 : from.inside ? -1 : 0) : from.inside ? 2 : 0); gl.uniform1f(u.uHard, calm ? 1 : 0); gl.uniform2f(u.uSeat, S.seat[0] * (1 - fs[0]) / 2 * .94, S.seat[1] * (1 - fs[1]) / 2 * .94); gl.uniform2f(u.uNear, calm ? 0 : S.seat[0] * -.011, calm ? 0 : S.seat[1] * -.008); build.dress(P, 'uSA', from.photo); build.base(P, 'uSB', to.photo); R.bind(P, 'tMA', 14, from.coat || T.none); R.bind(P, 'tMB', 15, to.coat || T.none); gl.uniform1f(u.uHasA, from.coat ? 1 : 0); gl.uniform1f(u.uHasB, to.coat ? 1 : 0);
      if (from.inside || to.inside) { const s = [S.seat[0] * (1 - fs[0]) / 2 * .94, S.seat[1] * (1 - fs[1]) / 2 * .94]; cabin.step(dt, turning ? !!to.inside && S.turnT > .62 : !!from.inside); cabin.place(fs, s, calm ? [0, 0] : [S.seat[0] * -.011, S.seat[1] * -.008], innerWidth, innerHeight, S.up || 0); $('knob').style.display = drive.open || build.open ? 'none' : ''; } cabin.paint(P);
      S.up = (S.up || 0) + ((to.inside ? cabin.lift(fs, innerWidth, innerHeight) : (build.open || drive.open) ? (asp < 1 ? .36 : to.spin || wide(to) ? .17 : .10) : 0) - (S.up || 0)) * (1 - Math.exp(-dt / (calm ? 30 : 260))); gl.uniform1f(u.uUp, S.up); const sky = drive.sky(dt, calm); gl.uniform4f(u.uSky, sky[0], sky[1], sky[2], sky[3]); gl.uniform1f(u.uSunX, sky[4]); gl.uniform1f(u.uBlink, S.blink || 0); gl.uniform4fv(u.uL, c.lamps[0]); gl.uniform4fv(u.uR, c.lamps[1]); R.bind(P, 'tA', 7, sides[S.view].tex); R.bind(P, 'tB', 8, sides[turning ? S.next : S.view].tex); gl.uniform1f(u.uT, S.turnT); gl.uniform1f(u.uEdge, asp < 1 ? 1 : 0); gl.uniform1f(u.uDir, S.turnDir); gl.uniform1f(u.uFade, S.fade); gl.uniform2fv(u.uFit, from.inside ? fs : fit(sides[S.view].spin ? .7 : wide(sides[S.view]))); gl.uniform2fv(u.uFitB, to.inside ? fs : fit(sides[turning ? S.next : S.view].spin ? .7 : wide(sides[turning ? S.next : S.view]))); gl.uniform1f(u.uTime, clock); }
    placeSpots(); R.draw(); develop(dt); return;
  }
  const P = R.tower, u = P.u, near = Math.round(S.pos), lit = S.lit.map((l, i) => l * mix(1, i === near || i === S.car ? 1 : .5, S.focus));
  S.hover.forEach((h, i) => { S.hover[i] += ((S.hoverAt === i && !S.busy ? 1 : 0) - h) * .15; });
  S.shade += ((S.scene === 'floors' && !S.busy && asp >= 1 ? 1 : 0) - S.shade) * .09;
  S.near = S.near || [0, 0]; for (const k of [0, 1]) S.near[k] += ((calm ? 0 : S.lean[k]) - S.near[k]) * .06;
  gl.useProgram(P.p); R.bind(P, 'tStreet', 0, T.street); R.bind(P, 'tNear', 1, T.near); R.bind(P, 'tDoor', 2, T.door); R.bind(P, 'tSign', 3, T.sign); R.bind(P, 'tCars', 4, T.cars, gl.TEXTURE_2D_ARRAY); R.bind(P, 'tDress', 5, T.dress || T.none); build.tower(P, !!T.dress);
  const hand = calm ? 0 : cam.w * .0024, hx = hand * (Math.sin(clock * .9) + .6 * Math.sin(clock * 1.7 + 2)), hy = hand * .7 * (Math.sin(clock * .73 + 1) + .5 * Math.sin(clock * 2.1));
  const mx = cam.x + (S.scene === 'street' && !S.film ? S.near[0] * 14 : 0) + hx, my = cam.y + hy; if (!S.cut) { const g = .55 * 16.7 / Math.max(dt, 8); move = [(old[0] - mx) / (2 * cam.w) * g, (my - old[1]) / (2 * cam.w / asp) * g, (1 - old[2] / cam.w) * g]; } S.cut = false; old = [mx, my, cam.w];
  gl.uniform4f(u.uMap, mx, my, cam.w, cam.w / asp); gl.uniform1fv(u.uLamp, S.lamp.map((l, i) => Math.max(l, lit[i] * (!S.film && drive.held(i) ? 2.2 + (calm ? 0 : .22 * Math.sin(clock * 1.3)) : .22)))); gl.uniform1f(u.uPix, 2 * cam.w / W); gl.uniform2fv(u.uLean, S.near); gl.uniform1f(u.uTime, clock); gl.uniform1f(u.uSnow, calm ? 0 : 1); gl.uniform1f(u.uFade, S.fade);
  gl.uniform1fv(u.uLit, lit); gl.uniform1fv(u.uSlide, S.slide); gl.uniform1fv(u.uHover, S.hover); gl.uniform1fv(u.uFoot, foot); gl.uniform1fv(u.uBy, BY); gl.uniform1fv(u.uTop, TOP); gl.uniform1f(u.uLift, GROUND - S.liftY); gl.uniform1f(u.uLiftOn, S.liftOn); gl.uniform1f(u.uShade, S.shade); gl.uniform1f(u.uGate, S.gate); gl.uniform1f(u.uGateLit, S.gateLit); gl.uniform1i(u.uCar, S.car);
  R.draw(); develop(dt);
}

// ---- opening: three short shots, then the wide one in which the floors come on
const blink = (t) => t < .10 ? t * 7 : t < .22 ? .08 : t < .30 ? .9 : t < .40 ? .25 : Math.min(1, .5 + (t - .4) * 1.4);
function hurry() { if (!S.film || S.fast) return; S.fast = true; for (const t of tweens) t.t = t.ms; }
['pointerdown', 'wheel', 'keydown'].forEach((n) => addEventListener(n, hurry, { passive: true }));
async function opening() {
  S.film = true; S.bars = 1; body.dataset.film = ''; $('skip').hidden = false; let p = 0; const n = asp < 1 ? .62 : 1;
  const cut = (f) => { p = 0; camGoal = f; camMix = 1; S.cut = true; snd.hit(); }, roll = (d) => tween(d, (t) => { p = t; }, ease.lin);
  // a headlight wakes up behind the glass
  S.fade = 0; S.blur = 16; cut(() => ({ x: mix(1287, 1268, p), y: mix(372, 369, p), w: mix(112, 92, p) * n })); T.ready = true;
  tween(.7, (t) => { S.fade = t; }); setTimeout(() => { if (S.fast) return; snd.relay(6); tween(1, (t) => { S.lamp[6] = 1.35 * blink(t); }, ease.lin); tween(1.5, (t) => { S.blur = 16 * (1 - t); }); }, 550); await roll(2.9);
  // the platform goes down the shaft
  if (!S.fast) { S.blur = 0; S.liftOn = 1; S.car = 6; S.slide[6] = GO; cut(() => ({ x: mix(1772, 1758, p), y: BY[4] - 42, w: mix(172, 160, p) * n })); snd.lift(true); tween(2.3, (t) => { S.liftY = mix(floorY(4) + 112, floorY(4) - 34, t); }, ease.lin); await roll(2.2); snd.lift(false); }
  // the gate lights the wet street
  if (!S.fast) { S.liftOn = 0; S.car = -1; S.blur = 12; cut(() => ({ x: mix(1372, 1352, p), y: mix(1452, 1440, p), w: mix(250, 236, p) * n })); setTimeout(() => { if (S.fast) return; snd.relay(1); tween(1.1, (t) => { S.gateLit = blink(t); }, ease.lin); tween(1.3, (t) => { S.blur = 12 * (1 - t); }); }, 300); await roll(2.2); }
  // the whole tower
  S.car = -1; S.slide[6] = 0; S.liftOn = 0; S.liftY = 0; S.blur = 0; S.fade = 1; S.gateLit = 1; S.lamp.fill(0); cut(() => { const a = views.street(), k = mix(.84, 1, ease.out(p)); return { x: a.x, y: a.y + (1 - k) * 260, w: a.w * k }; }); roll(S.fast ? 0 : 4.6).then(() => { camGoal = views.street; });
}

// ---- opening the show
async function start() {
  try { R = makeGL(canvas); } catch (e) { console.error(e); R = null; } if (!R) return plain(); spin = makeSpin(R); T.none = R.mask(new ImageData(1, 1));
  const floorsOn = () => { shown = -1; [...$('floors').children].forEach((b, k) => { const i = N - 1 - k; b.style.setProperty('--c', build.color(CARS[i])); const on = drive.held(i); b.toggleAttribute('data-held', on); b.setAttribute('aria-label', `Floor ${i + 1}, ${CARS[i].kind}${on ? ', held for you' : ''}`); }); };
  drive = makeDrive({ keep, snd, booked, changed: () => { floorsOn(); drive.ready(CARS[Math.max(S.car, 0)]); if (S.scene === 'floors') words(clamp(Math.round(S.pos), 0, N - 1)); } });
  ray = makeRay({ R, snd, calm }); macro = makeClose({ R, picture, snd, calm, tween, ease, none: () => T.none, dress: (P, n, p) => build.dress(P, n, p), words: nearWords, asp: () => asp });
  cabin = makeCabin({ R, picture, snd, calm, none: () => T.none, look: (x, wide) => { if (wide && asp >= 1) return; const f = fitSeat(); S.seatGoal = [clamp((x - .5) / Math.max((1 - f[0]) / 2 * .94, .02), -1, 1), 0]; } });
  build = makeBuild({ R, keep, tween, ease, snd, changed: floorsOn, outside: async () => { if (sides[S.view]?.inside && !turning) await turn(0); }, shows: () => sides.some((s) => s.coat) }); floorsOn();
  scale = 1; size(); requestAnimationFrame(frame);
  const slowText = setTimeout(() => say('Switching the tower on.'), 900);
  try {
    const b = R.bitmap, [street, close, door, cars] = await Promise.all([b('img/street.webp'), b('img/near.webp'), b('img/door.webp'), Promise.all(CARS.map((c) => b(`img/s-${c.id}.webp`)))]);
    T.street = R.tex(street); T.near = R.tex(close); T.door = R.tex(door); T.cars = R.array(cars); b('img/paint/tower.webp').then((m) => { T.dress = R.mask(m); m.close(); }).catch(() => {});
    try { await Promise.race([document.fonts.load('600 100px "Sofia Sans Extra Condensed"'), new Promise((r) => setTimeout(r, 1500))]); } catch {}
    const s = document.createElement('canvas'); s.width = 1024; s.height = 154; const x = s.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 154); x.fillStyle = '#fff'; x.font = '600 172px "Sofia Sans Extra Condensed", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.letterSpacing = '26px'; x.fillText('Evenfar', 512, 138); T.sign = R.tex(await createImageBitmap(s));
  } catch (e) { console.error(e); clearTimeout(slowText); return fail('The tower did not load. Check your connection.', () => location.reload()); }
  clearTimeout(slowText); say(''); Object.assign(cam, views.street()); const wish = CARS.findIndex((c) => '#' + c.id === location.hash); if (!calm && wish < 0) await opening(); else { T.ready = true; delete body.dataset.film; await wait(.35); }
  if (calm) tween(1.2, (t) => { S.gateLit = t; });
  CARS.forEach((_, i) => setTimeout(() => { snd.relay(i); tween(.55, (t) => { S.lit[i] = calm ? t : t < .22 ? t * 3.2 : t < .36 ? .12 : clamp((t - .3) * 1.5); }, ease.lin); }, (calm || wish >= 0 ? 60 : 230) * i));
  await wait(wish >= 0 ? .9 : .23 * N + .4); if (S.film) await tween(1.1, (t) => { S.bars = 1 - t; }); S.film = S.fast = false; T.shown = true; delete body.dataset.film; $('skip').hidden = true; S.busy = false; if (wish >= 0) { history.replaceState(null, '', location.pathname); await goUp(wish); }
}
function plain() { delete body.dataset.film; scene('street'); $('street').hidden = true; const d = document.createElement('div'); d.className = 'plain'; d.innerHTML = '<h1>Eight cars</h1><p>Your browser cannot draw the tower, so here are the cars as photos.</p>' + CARS.map((c) => `<figure><img src="img/h-${c.id}.webp" width="1920" height="1080" alt="${c.kind}, ${c.name.toLowerCase()} paint, front view"><figcaption>${c.kind}, ${c.seats} seats, ${c.all} miles, ${usd(c.price)}</figcaption></figure>`).join(''); document.querySelector('main').append(d); canvas.remove(); document.documentElement.style.overflow = body.style.overflow = 'auto'; }
if (location.hostname === '127.0.0.1') window.__ev = { macro: () => macro, S, get ray() { return ray; }, get cabin() { return cabin; }, get sides() { return sides; }, music: music.state, cam, turn, go, scale: (v) => { if (v) { scale = v; size(); } return scale; }, cost: (n = 12) => { const g = R.gl, px = new Uint8Array(4), t0 = performance.now(); for (let i = 0; i < n; i++) paint(16); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); return (performance.now() - t0) / n; } };
scene('street'); start();
