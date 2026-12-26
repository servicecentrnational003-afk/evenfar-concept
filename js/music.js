// The night track under the showroom. Two players take turns, so the end of the track melts into its beginning and never has to be rewound.
const FILE = 'audio/night.mp3', MELT = 3.5;
export const memory = () => { try { return JSON.parse(sessionStorage.getItem('evenfar-at')); } catch { return null; } };
addEventListener('pagehide', () => { try { if (players) sessionStorage.setItem('evenfar-at', JSON.stringify({ on: wanted, at: players[now].el.currentTime })); } catch {} });
let ac, out, now = 0, wanted = false, players, level = .7, broken;
const loud = (v) => v * v * .95;      // the ear hears volume in squares
function build(ctx, fail) {
  ac = ctx; out = ac.createGain(); out.gain.value = 0; out.connect(ac.destination);
  players = [0, 1].map((k) => { const el = new Audio(); el.preload = k ? 'none' : 'auto'; el.src = FILE; const g = ac.createGain(); g.gain.value = 0; const back = !k && memory()?.at; if (back) el.addEventListener('loadedmetadata', () => { if (back < el.duration - 25) el.currentTime = back; }, { once: true }); ac.createMediaElementSource(el).connect(g).connect(out);
    el.addEventListener('timeupdate', () => { if (k !== now || !el.duration) return; const left = el.duration - el.currentTime, next = players[1 - k]; if (left < 20 && next.el.preload === 'none') { next.el.preload = 'auto'; next.el.load(); } if (left < MELT) swap(); });
    el.addEventListener('ended', () => { if (k === now) swap(); }); el.addEventListener('error', () => { if (!k) { broken = true; fail(); } }); return { el, g }; });
}
const fade = (g, to, s) => { const t = ac.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(to, t + s); };
const start = (p, s) => { p.el.play().catch(() => {}); fade(p.g, 1, s); };
function swap() { const old = players[now]; now = 1 - now; if (wanted && !document.hidden) start(players[now], MELT); fade(old.g, 0, MELT); setTimeout(() => { old.el.pause(); old.el.preload = 'none'; old.el.load(); }, MELT * 1000 + 300); }
export function play(ctx, on, fail) { if (!ac) build(ctx, fail); wanted = on; if (broken) return; out.gain.setTargetAtTime(on ? loud(level) : 0, ac.currentTime, on ? .5 : .06); if (on) start(players[now], 1.2); else setTimeout(() => { if (!wanted) players.forEach((p) => p.el.pause()); }, 400); }
export function volume(v) { level = v; if (ac && wanted) out.gain.setTargetAtTime(loud(v), ac.currentTime, .05); }
document.addEventListener('visibilitychange', () => { if (!ac || !wanted) return; if (document.hidden) players.forEach((p) => p.el.pause()); else start(players[now], .6); });
export const state = () => ac && { wanted, now, level, gain: out.gain.value, ctx: ac.state, players: players.map((p) => ({ paused: p.el.paused, at: p.el.currentTime, long: p.el.duration, gain: p.g.gain.value })), players_: players, out, ac };
