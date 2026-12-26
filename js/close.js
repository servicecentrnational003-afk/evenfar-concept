// Close-ups: the camera flies from the big photo into a real close photograph of the same part, which lies exactly on its place there.
// Then the lamp in it wakes up, and a studio light follows your hand.
import { COMMON, DYE } from './gl.js';
import { RECTS, BASES, PARTS } from './details.js';

const SHADER = COMMON + DYE + `
// all places are in pixels of the big photo (1920 x 1080); cam: middle, half width, half height
uniform sampler2D tBig, tBigM, tA, tAM, tB, tBM; uniform vec3 uSBig, uSA, uSB; uniform vec4 uCam, uCamB, uRA, uRB; uniform float uHasBig, uMix, uSwap, uDir, uFade, uEdge, uTall, uSoft; uniform vec2 uGlow; uniform vec3 uHand;
vec3 painted(vec3 c, float m, vec3 S, vec2 uv){ float x=uv.x+(uv.y-.5)*.16; return gleam(dye(c,m,S,x),m,x); }
vec3 big(vec2 P, float lod){ vec2 u=P/vec2(1920.,1080.); vec3 c=textureLod(tBig,clamp(u,.001,.999),lod).rgb; if(uHasBig>.5) c=painted(c,texture(tBigM,u).r,uSBig,u); vec2 e=smoothstep(vec2(0.),vec2(.04,.06),u)*smoothstep(vec2(1.),vec2(.96,.94),u); return c*mix(1.,e.x*e.y,uEdge); }
// one close photograph under the studio light: k is the light in the hand, its lamps burn at level g
vec3 near(sampler2D t, sampler2D tm, vec4 R, vec3 S, vec2 P, vec2 V, float g){ vec2 u=clamp((P-R.xy)/R.zw,.0012,.9988); vec3 c=uSoft>.01?textureLod(t,u,uSoft*3.4).rgb:texture(t,u).rgb, m=texture(tm,u).rgb; c=painted(c,m.r,S,u); float l=dot(c,vec3(.3,.59,.11)), l0=l;
  float rise=clamp((g*1.35-abs(u.y-.62)*.55)*3.2,0.,1.); rise=mix(rise,1.,step(.999,g)); float own=m.g*rise;
  vec2 d=(V-uHand.xy)*vec2(.62,1.); d=mat2(.93,.36,-.36,.93)*d; float strip=exp(-d.y*d.y*2.1-d.x*d.x*.42), key=mix(.62,.40+1.02*strip,uHand.z);
  // the light may burn a small highlight, never a whole door: broad bright paint is held back like film would hold it
  float top=max(max(c.r,c.g),c.b), M=top*(key+strip*uHand.z*(.42*smoothstep(.12,.7,l)+.55*l)), cap=mix(.72,1.,smoothstep(.80,1.,top)*(1.-.62*m.r)), held=M<.40?M:.40+(cap-.40)*(1.-exp(-(M-.40)/(cap-.40))); vec3 lit=c*held/max(top,.001);
  float away=m.b*(1.-m.g); vec3 off=lit*mix(vec3(1.),vec3(.40,.42,.47),smoothstep(.12,.9,away)*.8), dead=vec3(.012,.014,.017)+vec3(dot(c,vec3(.33)))*vec3(.105,.112,.125);
  vec3 body=mix(off,lit*(1.+.30*away),g); return mix(body,mix(dead,c*mix(vec3(1.),vec3(.80),smoothstep(.45,1.,l0))*(1.+.012*sin(uTime*1.7)),rise),m.g); }
void main(){ vec2 P=uCam.xy+v*vec2(1.,-1.)*uCam.zw, Q=uCamB.xy+v*vec2(1.,-1.)*uCamB.zw; vec3 c=vec3(0.);
  float shut=uTall>.5?smoothstep(-.10,-.27,v.y):0.;
  if(uMix<.999) c=big(P,0.);
  if(uMix>.001){ vec2 u=(P-uRA.xy)/uRA.zw; float w=mix(.16,.0005,smoothstep(.55,1.,uMix)); vec2 e=smoothstep(vec2(0.),vec2(w),u)*smoothstep(vec2(1.),vec2(1.-w),u); vec3 n=near(tA,tAM,uRA,uSA,P,v,uGlow.x); float ord=dot(n,vec3(.33)); float a=smoothstep(0.,1.,uMix*1.7-.35-.35*(1.-smoothstep(.0,.35,ord))); c=mix(c,n,clamp(a,0.,1.)*mix(e.x*e.y,1.,uTall>.5?0.:smoothstep(.9,1.,uMix)))*1.; }
  if(uSwap>.0001){ float k=(uDir>0.?v.x:-v.x)*.5+.5+(v.y*-.5)*.14, at=mix(1.25,-.25,uSwap), d=k-at; vec2 s=vec2(uDir*.10*(1.-uSwap)*uCamB.z,0.); vec3 n=near(tB,tBM,uRB,uSB,Q-s,v,uGlow.y); vec2 u=(Q-s-uRB.xy)/uRB.zw; if(uTall>.5){ vec2 e=smoothstep(vec2(0.),vec2(.0005),u)*smoothstep(vec2(1.),vec2(.9995),u); n*=e.x*e.y; }
    float side=smoothstep(-.010,.010,d), run=smoothstep(0.,.12,uSwap)*smoothstep(1.,.88,uSwap); float l=dot(mix(c,n,side),vec3(.33)); c=mix(c*mix(1.,smoothstep(.02,-.6,d)*.7+.3,run),n*mix(1.,smoothstep(.0,.5,d)*.6+.4,run),side); c+=(vec3(.92,.96,1.)*exp(-abs(d)*210.)*.8+vec3(.55,.66,.8)*exp(-abs(d)*15.)*(.04+l*1.2))*run; }
  c=mix(c,vec3(.043,.071,.125),shut*uMix);
  c+=(hash(gl_FragCoord.xy+fract(uTime)*91.)-.5)/170.; o=vec4(c*uFade,1.); }`;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, soft = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
// a lamp catches: a flash, a gap, and then it climbs
const wake = (t) => t <= 0 ? 0 : t < .05 ? .45 : t < .12 ? .06 : t < .17 ? .6 : t < .22 ? .22 : .22 + .78 * soft((t - .22) / .85);

export function makeClose({ R, picture, snd, calm, tween, ease, none, dress, words, asp }) {
  const { gl } = R; let P = null, car = null, shots = [], at = 0, next = -1, dir = 1, mixing = 0, swap = 0, on = false, busy = false, since = [0, 0], hand = [0, .1, 0], goal = [0, .1], own = 0, lamp = 1, lampGoal = 1, seen = -1, sharp = 0;
  const api = {
    get on() { return on; }, get busy() { return busy; }, get at() { return next >= 0 ? next : at; }, get ready() { return shots.length === 4; }, get lit() { return lampGoal > .5; }, get parts() { return PARTS[car] || []; }, photo: (k) => PARTS[car][k].view,
    async load(id) { if (!PARTS[id]) return false; P = P || R.prog(SHADER); shots = []; car = id; const all = await Promise.all([0, 1, 2, 3].map(async (k) => { const [tex, mask] = await Promise.all([picture(`img/close/${k}-${id}.webp`), picture(`img/close/m${k}-${id}.webp`)]); return { ...PARTS[id][k], tex, mask, rect: RECTS[id][k], base: BASES[id][k] }; })); if (car === id) shots = all; return car === id; },
    drop() { shots = []; car = null; on = false; busy = false; mixing = swap = 0; next = -1; },
    // where the camera stands when the close photograph fills the window; on a phone it fills the upper part, and the words stand below it
    frame(k, lean = [0, 0], t = 0) { const [x, y, w, h] = shots[k].rect, a = asp(), f = shots[k].focus; const drift = calm ? 0 : .010 * Math.sin(t * .23);
      if (a < 1) { const hh = h / 2 / .62, hw = hh * a; return [clamp(x + w * f + lean[0] * w * .012, x + hw, x + w - hw), y + hh, hw, hh]; }
      const z = .945 + drift, hw = Math.min(w / 2, h / 2 * a) * z, hh = hw / a; return [clamp(x + w * (a < 16 / 9 ? mix(.5, f, .8) : .5) + lean[0] * w * .012, x + hw, x + w - hw), clamp(y + h * .5 + lean[1] * h * .012, y + hh, y + h - hh), hw, hh]; },
    async into(k) { if (busy || on || !shots[k]) return; at = k; on = busy = true; since[0] = -1; hand = [-.9, .5, 0]; goal = [.1, .1]; own = 0; lamp = lampGoal = 1; snd.gate(); words(shots[k], k); await tween(1.75, (t) => { mixing = t; if (t > .80 && since[0] < 0) { since[0] = 0; if (shots[k].glow) snd.relay(0); } }, ease.lin); mixing = 1; busy = false; },
    async out() { if (busy || !on) return; busy = true; words(null); snd.gate(); await tween(1.15, (t) => { mixing = 1 - t; }, ease.lin); mixing = 0; on = busy = false; },
    async go(k) { if (busy || !on || k === at || !shots[k]) return; busy = true; next = k; dir = k > at ? 1 : -1; since[1] = -1; words(shots[k], k); snd.gate(); await tween(calm ? 2 : 1.05, (t) => { swap = t; if (t > .55 && since[1] < 0) { since[1] = 0; if (shots[k].glow) snd.relay(k); } }); at = k; next = -1; swap = 0; since[0] = since[1]; busy = false; lamp = lampGoal = 1; },
    // your hand carries the light; when it rests, the light walks by itself
    move(x, y) { goal = [x, -y]; own = 1; }, rest() { own = 0; },
    flick() { if (!shots[at]?.glow || busy) return; lampGoal = 1 - lampGoal; snd.relay(lampGoal ? 0 : 3); since[0] = lampGoal ? 0 : 9; },
    hot(x, y, lean) { if (!on || busy || !shots[at]?.glow) return false; const c = api.frame(at, lean), [rx, ry, rw, rh] = shots[at].rect, u = (c[0] + x * c[2] - rx) / rw, v = (c[1] + y * c[3] - ry) / rh, g = shots[at].glow; return u > g[0] && u < g[2] && v > g[1] && v < g[3]; },
    paint({ side, fit, up, lean, clock, dt, fade, photo }) {
      const u = P.u, A = shots[at], B = shots[next] || A, W0 = [960, 540 + up * 540 * fit[1], 960 * fit[0], 540 * fit[1]], F = api.frame(at, lean, clock); let cam = F;
      if (mixing < 1) { const t = calm ? soft(mixing) : ease.io(clamp(mixing / .92)), w = W0[2] * Math.pow(F[2] / W0[2], t), k = (W0[2] - w) / (W0[2] - F[2]), h = W0[3] * Math.pow(F[3] / W0[3], t); cam = [mix(W0[0], F[0], k), mix(W0[1], F[1], k), w, h]; if (calm) cam = mixing > .5 ? F : W0; }
      for (const j of [0, 1]) if (since[j] >= 0) since[j] += dt / 1000; lamp += (lampGoal - lamp) * (1 - Math.exp(-dt / 70));
      if (!own) goal = calm ? [.1, .15] : [.15 + .75 * Math.sin(clock * .42), .12 + .42 * Math.sin(clock * .29 + 1.)]; for (const j of [0, 1]) hand[j] += (goal[j] - hand[j]) * (1 - Math.exp(-dt / (own ? 110 : 620))); hand[2] += ((mixing > .8 ? 1 : 0) - hand[2]) * (1 - Math.exp(-dt / 380));
      const glow = (j, s) => !s.glow ? 1 : calm ? 1 : wake(since[j]); gl.useProgram(P.p); R.bind(P, 'tBig', 6, side.tex); R.bind(P, 'tBigM', 14, side.coat || none()); R.bind(P, 'tA', 7, A.tex); R.bind(P, 'tAM', 12, A.mask); R.bind(P, 'tB', 8, B.tex); R.bind(P, 'tBM', 13, B.mask);
      dress(P, 'uSBig', photo); gl.uniform3fv(u.uSA, A.base); gl.uniform3fv(u.uSB, B.base); gl.uniform1f(u.uHasBig, side.coat ? 1 : 0); gl.uniform4f(u.uCam, ...cam); gl.uniform4f(u.uCamB, ...api.frame(next < 0 ? at : next, lean, clock)); gl.uniform4f(u.uRA, ...A.rect); gl.uniform4f(u.uRB, ...B.rect);
      gl.uniform1f(u.uMix, calm ? soft(mixing) : soft((mixing - .42) / .46)); gl.uniform1f(u.uSwap, swap); gl.uniform1f(u.uDir, dir); gl.uniform1f(u.uFade, fade); gl.uniform1f(u.uEdge, asp() < 1 ? 1 : 0); gl.uniform1f(u.uTall, asp() < 1 ? 1 : 0); gl.uniform1f(u.uSoft, calm ? 0 : mixing < 1 ? .55 * (1 - soft((mixing - .6) / .4)) : 0); gl.uniform2f(u.uGlow, glow(0, A) * lamp, glow(1, B)); gl.uniform3f(u.uHand, ...hand); gl.uniform1f(u.uTime, clock);
    },
  };
  return api;
}
