import './site.js';
import { CARS } from './cars.js';
import { SHAPES } from './shapes.js';

const $ = (id) => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (t) => t * t * (3 - 2 * t);
const time = $('time'), OPEN = 8 * 60, SHUT = 23 * 60, words = (m) => { m = ((m % 1440) + 1440) % 1440; const h = Math.floor(m / 60), n = String(m % 60).padStart(2, '0'); return m === 0 ? 'midnight' : m === 720 ? 'noon' : `${h % 12 || 12}:${n} ${h < 12 ? 'am' : 'pm'}`; };
const mood = (m) => m < 300 ? 'Closed, but the floors stay lit until morning.' : m < OPEN ? 'Nobody is here yet. The gate opens at eight.' : m < 660 ? 'Mornings are quiet. You may have the hall to yourself.' : m < 960 ? 'Daylight is the best light for choosing paint.' : m < 1140 ? 'The street goes dark and the floors start to glow.' : m < 1320 ? 'This is when most people stop on the sidewalk and look up.' : m < SHUT ? 'The last test drive is out. The lift waits for it.' : 'Closed, but the floors stay lit until morning.';
// winter light: the hour, and the picture that belongs to it
const LIGHT = [[0, 'night'], [345, 'night'], [450, 'dawn'], [500, 'dawn'], [630, 'noon'], [900, 'noon'], [1020, 'dusk'], [1050, 'dusk'], [1140, 'night'], [1440, 'night']], NAMES = ['night', 'dawn', 'noon', 'dusk'];
let at = 1020, redraw = true;
const tell = (m) => { m = Math.round(m); $('clock').textContent = words(m); const s = mood(m % 1440); if ($('mood').textContent !== s) $('mood').textContent = s; time.setAttribute('aria-valuetext', words(m)); redraw = true; };

function sky() {
  const c = $('sky'), gl = c.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true }); if (!gl) return false;
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }, P = gl.createProgram();
  gl.attachShader(P, make(gl.VERTEX_SHADER, `#version 300 es
out vec2 v; void main(){ vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; v = vec2(p.x, 1. - p.y); gl_Position = vec4(p * 2. - 1., 0, 1); }`)); gl.attachShader(P, make(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D A, B; uniform vec4 f; uniform float t; uniform vec2 px;
void main(){ vec2 q = f.xy + v * f.zw, u = clamp(q, .0015, .9985); vec3 a = texture(A, u).rgb, b = texture(B, u).rgb;
  // the street changes slowly; the floors of the tower go on and off one after another, from the gate up
  vec2 p = u * vec2(1920., 1080.); float n = clamp(floor((p.y - 88.) / 94.4), 0., 8.), in_ = step(577., p.x) * step(p.x, 1106.) * step(90., p.y) * step(p.y, 994.), s = (8. - n) * .085, k = mix(t, smoothstep(s, s + .3, t), in_);
  vec3 c = mix(a, b, k); c *= smoothstep(1.16, .985, q.y); o = vec4(c, 1); }`)); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P)); gl.useProgram(P); gl.bindVertexArray(gl.createVertexArray());
  const U = Object.fromEntries(['A', 'B', 'f', 't'].map((n) => [n, gl.getUniformLocation(P, n)])), tex = {}, have = {}; gl.uniform1i(U.A, 0); gl.uniform1i(U.B, 1);
  const get = (n) => new Promise((ok) => { const im = new Image(); im.src = `img/hours/${n}.webp`; im.decode().then(() => { const x = tex[n] = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([a, b]) => gl.texParameteri(gl.TEXTURE_2D, a, b)); have[n] = true; redraw = true; ok(true); }).catch(() => ok(false)); });
  let W, H; const size = () => { const d = Math.min(devicePixelRatio || 1, 1.5); W = c.clientWidth; H = c.clientHeight; c.width = Math.round(W * d); c.height = Math.round(H * d); gl.viewport(0, 0, c.width, c.height); redraw = true; }; addEventListener('resize', size); size(); c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); c.hidden = true; });
  const fit = () => { const a = W / H, p = 16 / 9; if (a < 1.05) { const low = H < 700, h = Math.max(.47 * p / a, low ? 1.7 : 1.6), w = h * a / p; return [.499 - w / 2, .057 - (a > .6 ? .265 : low ? .35 : .315) * h, w, h]; } return a > p ? [0, Math.max(0, (1 - p / a) * .35), 1, p / a] : [.5 - a / p / 2, 0, a / p, 1]; };
  const draw = () => { requestAnimationFrame(draw); if (!redraw || document.hidden) return; redraw = false; const m = ((at % 1440) + 1440) % 1440; let i = 0; while (i < LIGHT.length - 2 && m >= LIGHT[i + 1][0]) i++; const [m0, a] = LIGHT[i], [m1, b] = LIGHT[i + 1], one = have[a] ? a : have[b] ? b : NAMES.find((n) => have[n]); if (!one) return; const two = have[b] ? b : one; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[one]); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex[two]); gl.uniform4f(U.f, ...fit()); gl.uniform1f(U.t, clamp((m - m0) / (m1 - m0))); gl.drawArrays(gl.TRIANGLES, 0, 3); }; requestAnimationFrame(draw);
  return Promise.all(['dawn', 'noon', 'dusk', 'night'].map(get));
}

// the day runs past once and stops at the visitor's own time
const d = new Date(), here = Math.round((d.getHours() * 60 + d.getMinutes()) / 5) * 5 % 1440; let touched = false;
time.addEventListener('input', () => { touched = true; at = +time.value; tell(at); });
function run() { if (touched) return; if (calm) { at = here; time.value = here; tell(at); return; } const from = here - 1080, t0 = performance.now(); const go = (now) => { if (touched) return; const t = clamp((now - t0) / 4200), e = 1 - Math.pow(1 - t, 2.4); at = from + (here - from) * e; const m = ((at % 1440) + 1440) % 1440; time.value = m; tell(t < 1 ? Math.round(m / 5) * 5 : here); if (t < 1) requestAnimationFrame(go); }; requestAnimationFrame(go); }
at = here; time.value = here; tell(here); let s = false; try { s = sky(); } catch (e) { console.warn(e); } if (s) { $('sky').style.opacity = 1; s.then(run); } else $('sky').hidden = true;
$('now').textContent = here >= OPEN && here < SHUT ? 'If it stood on your street, it would be open right now.' : 'If it stood on your street, it would be closed right now, with the lights on.';

// five leaves of the gate: one is open, the others are ribbed glass
const leaves = [...$('leaves').children]; const open = (k) => leaves.forEach((l, i) => { l.toggleAttribute('data-on', i === k); l.firstElementChild.setAttribute('aria-expanded', String(i === k)); }); leaves.forEach((l, i) => { const b = l.firstElementChild, p = l.lastElementChild; p.id = 'leaf' + i; b.setAttribute('aria-controls', p.id); b.onclick = () => open(i); }); open(0);
// unpack the photos before anyone scrolls to them
setTimeout(async () => { for (const l of leaves) { const i = l.querySelector('img'); i.loading = 'eager'; await i.decode().catch(() => {}); } }, 1500);
[...CARS].reverse().forEach((c, i) => { const li = document.createElement('li'), a = document.createElement('a'), n = document.createElement('i'), m = new Image(); a.href = `./#${c.id}`; n.textContent = 8 - i; m.src = `img/lane/${c.id}.webp`; [m.width, m.height] = SHAPES[c.id].size; m.alt = ''; a.append(n, c.kind, m); li.append(a); $('board').append(li); });
