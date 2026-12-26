// The side view with a glass body: hold the pedal, the wheels turn, the hall becomes a tunnel and the energy runs through the cables.
import { RIG } from './rig.js';
import { COMMON, DYE } from './gl.js';

const FS = COMMON + DYE + `
uniform sampler2D tA, tMA, tX, tD; uniform vec3 uSA, uW1, uW2, uGen, uMot, uEng; uniform vec4 uBat; uniform vec2 uFit;
uniform float uMid, uHasA, uUp, uEdge, uFade, uGlass, uV, uRun, uSpin, uBlur, uA, uB, uPhA, uPhB, uLevel;
const vec2 PX=vec2(1920.,1080.); const vec3 AMBER=vec3(1.,.58,.20), COOL=vec3(.66,.84,1.);
vec3 rim(vec2 px, vec3 w, vec3 c, float m0, float x){ vec2 d=px-w.xy; float l=length(d); if(l>w.z+1.) return c; vec3 s=vec3(0.); for(int i=0;i<12;i++){ float a=uSpin+(float(i)-5.5)/12.*uBlur, k=cos(a), n=sin(a); s+=texture(tA,(w.xy+vec2(d.x*k-d.y*n,d.x*n+d.y*k))/PX).rgb; } return mix(c,s/12.,smoothstep(w.z,w.z-2.5,l)); }
float lamp(float q){ q=fract(q); return smoothstep(.0,.16,q)*smoothstep(.62,.20,q); }
float near(vec2 px, vec3 e){ return exp(-dot(px-e.xy,px-e.xy)/(e.z*e.z)*1.6); }
float coil(vec3 c){ return smoothstep(.10,.34,c.r-c.b); }
void main(){
  vec2 uv=((v-vec2(0.,uUp))*uFit)*vec2(.5,-.5)+vec2(uMid,.5), px=uv*PX; float x=uv.x+(uv.y-.5)*.16; vec3 D=texture(tD,uv).rgb; float car=D.b;
  float m=uHasA>.5?texture(tMA,uv).r:0.; vec3 P=texture(tA,uv).rgb; P=gleam(dye(P,m,uSA,x),m,x);
  float at=mix(-.02,1.06,uGlass), g=smoothstep(.010,-.010,x-at)*step(.0001,uGlass)*smoothstep(.25,.75,car), eng=near(px,uEng);
  vec3 X=texture(tX,uv+vec2(sin(uTime*71.),cos(uTime*83.))*uA*eng*.7/PX).rgb, c=mix(P,X,g);
  c=rim(px,uW1,c,m,x); c=rim(px,uW2,c,m,x); float hub=max(step(length(px-uW1.xy),uW1.z*1.36),step(length(px-uW2.xy),uW2.z*1.36));
  // the hall turns into a tunnel: its lamps run past behind the ribs, along the ceiling and over the floor
  float lum=dot(c,vec3(.3,.59,.11)), r=fract(px.x/47.6+.3)-.5, q=px.x/1150.-uRun, b=lamp(q+r*.030), see=1.-car*mix(1.,mix(.62,1.,hub),g);
  float wall=smoothstep(218.,232.,px.y)*(1.-smoothstep(734.,744.,px.y))*see, top=smoothstep(196.,150.,px.y), fl=smoothstep(740.,760.,px.y)*(1.-car);
  c*=mix(1.,.12+1.5*b*(1.+.25*r),uV*wall)*mix(1.,.20+1.7*lamp(q+.02),uV*top)*mix(1.,.40+1.0*lamp(q+(px.x-960.)*(px.y-740.)*4e-7),uV*fl);
  c*=1.+uV*car*(lamp(q-.03)*1.15*smoothstep(.22,.85,lum)-.20); c+=vec3(.75,.88,1.)*uV*car*(1.-hub)*lamp(q-.03)*.035;
  // energy
  float s=D.r, side=step(.5,s), run=mix(uA,abs(uB),side), wave=pow(.5+.5*cos(6.2832*(mix(s*9.-uPhA,s*9.-uPhB,side))),4.); vec3 tint=mix(AMBER,COOL,side);
  vec3 e=tint*D.g*run*(.22+1.75*wave)+vec3(1.)*pow(D.g,3.)*run*wave*.45;
  vec2 bx=smoothstep(uBat.xy-5.,uBat.xy+5.,px)*smoothstep(uBat.zw+5.,uBat.zw-5.,px); float along=(px.x-uBat.x)/(uBat.z-uBat.x), full=smoothstep(uLevel+.006,uLevel-.006,along), cell=bx.x*bx.y, l=dot(X,vec3(.33));
  float drift=.5+.5*cos(6.2832*(along*3.-mix(uPhA,uPhB,step(uA*.6,abs(uB))))); e+=cell*COOL*(full*(.12+l*1.15)*(1.+.55*drift*max(abs(uB),uA))-l*.35*(1.-full));
  e+=AMBER*uA*(near(px,uGen)*(coil(X)*1.5+.10)+eng*(.10+l*.35)*(.85+.15*sin(uTime*43.))); e+=mix(COOL,vec3(1.,.86,.66),coil(X)*.5)*abs(uB)*near(px,uMot)*(coil(X)*1.1+l*.55+.06);
  c+=e*g; float under=smoothstep(800.,850.,px.y)*(1.-smoothstep(850.,990.,px.y))*(1.-car); c+=g>-1.?(COOL*abs(uB)*exp(-pow((px.x-.5*(uBat.x+uBat.z))/420.,2.))*.05+AMBER*uA*exp(-pow((px.x-uGen.x)/200.,2.))*.05)*under*uGlass:vec3(0.);
  float d=abs(x-at), edge=step(.0001,uGlass)*step(uGlass,.9999); c+=(vec3(.92,.96,1.)*exp(-d*260.)*.85+vec3(.55,.68,.85)*exp(-d*30.)*.22)*edge*smoothstep(.2,.8,car);
  vec2 ed=smoothstep(vec2(0.),vec2(.04,.06),uv)*smoothstep(vec2(1.),vec2(.96,.94),uv); c*=mix(1.,ed.x*ed.y,uEdge);
  c+=(hash(gl_FragCoord.xy+fract(uTime)*91.)-.5)/170.; o=vec4(c*uFade,1.);
}`;

const TOP = { city: 85, road: 130, pick: 95, wagon: 110, coupe: 135, sedan: 120, sport: 160, suv: 105 };
const WAKE = 52, LOW = .24, TEXT = {
  hello: 'The body is glass now. Hold the pedal and see where the energy goes.',
  still: 'Standing still, it uses nothing.',
  town: 'The battery turns the motor, the motor turns the wheels. The engine sleeps.',
  road: 'Out on the highway the engine wakes up, but only to make electricity.',
  low: 'The battery is low, so the engine wakes up and makes electricity.',
  back: 'You let go. Now the wheels turn the motor, and that fills the battery.',
};
const $ = (id) => document.getElementById(id), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export function makeRay({ R, snd, calm }) {
  const { gl } = R, P = R.prog(FS), pedal = $('pedal'), label = pedal.querySelector('b'), names = [...$('parts').children];
  let car, rig, mph = 0, level = .82, pressed = false, latched = false, engine = false, flowA = 0, flowB = 0, phA = 0, phB = 0, run = 0, spin = 0, on = false, told = '', want = '', since = 0, drove = false, down = 0, shown = {};
  const put = (k, el, v) => { if (shown[k] !== v) { shown[k] = v; el.textContent = v; } };
  const go = (v) => { if (pressed === v) return; pressed = v; if (v) drove = true; label.textContent = v ? 'Let go to slow down' : 'Hold to drive'; pedal.setAttribute('aria-pressed', String(v)); };
  // hold it, or tap it once to keep it down
  const press = () => { if (!on) return; if (latched) { latched = false; down = 0; return go(false); } down = performance.now(); go(true); };
  const lift = () => { if (!down) return; const quick = performance.now() - down < 280; down = 0; if (quick && on) latched = true; else go(false); };
  pedal.addEventListener('pointerdown', (e) => { if (e.button) return; pedal.setPointerCapture(e.pointerId); press(); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => pedal.addEventListener(n, lift));
  pedal.addEventListener('keydown', (e) => { if (e.key !== ' ' && e.key !== 'Enter') return; e.preventDefault(); if (!e.repeat) press(); }); pedal.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); lift(); } });
  pedal.addEventListener('blur', () => { if (!latched) { down = 0; go(false); } }); pedal.addEventListener('contextmenu', (e) => e.preventDefault());
  pedal.addEventListener('click', (e) => { if (e.detail === 0 && e.pointerType === '') { latched = !pressed; go(!pressed); } });      // a screen reader clicks, it cannot hold
  const cam = { z: 1, mid: .5, up: 0, t: 0, foot: 0, snap: false }, walls = []; addEventListener('resize', () => { cam.t = 0; cam.snap = true; });      // walls: what the names must not run into
  const stop = () => { spin = 0; latched = false; down = 0; go(false); mph = 0; flowA = flowB = 0; engine = false; run = 0; snd.road(0, 0, false); };
  return {
    get mph() { return mph; }, get level() { return level; }, set level(v) { level = v; }, get engine() { return engine; },
    ready(c) { car = c; rig = RIG[c.id]; stop(); level = .82; drove = false; told = ''; },
    show(v) { if (on === v) return; on = v; document.body.toggleAttribute('data-ray', v); $('ray').hidden = $('parts').hidden = !v; if (!v) { latched = false; down = 0; go(false); snd.road(0, 0, false); } else { told = ''; shown = {}; want = ''; Object.assign(cam, { z: 1, mid: .5, up: 0, t: 0 }); } },
    // as the paint comes back the wheels come to rest the way they stand in the photo
    settle() { const a = spin, k = Math.PI * 2 / 5, b = Math.round(a / k) * k; return (t) => { spin = a + (b - a) * t; }; },
    stop,
    // one step of the drive; it runs only while you look at it
    step(dt) {
      const s = Math.min(dt, 60) / 1000, top = TOP[car.id], was = mph; if (pressed) mph += 88 / car.zero * (1 - Math.pow(mph / top, 1.6)) * s; else mph = Math.max(0, mph - (9 + mph * .16) * s); mph = clamp(mph, 0, top);
      if (pressed && (mph > WAKE || level < LOW)) engine = true; else if (!pressed || (mph < WAKE - 8 && level > LOW + .12)) engine = false;
      const push = pressed ? clamp(.35 + (mph - was) / s * .035) : 0, back = !pressed && mph > .5 ? clamp(mph / 45, .25, 1) : 0, k = 1 - Math.exp(-s / .18); flowB += ((pressed ? push : -back) - flowB) * k; flowA += ((engine ? 1 : 0) - flowA) * k; if (Math.abs(flowB) < .002) flowB = 0; if (flowA < .002) flowA = 0;
      level = clamp(level - push * .020 * s + (engine ? .019 * s : 0) + back * .034 * s, .12, .97);
      phA += flowA * 1.5 * s; phB += (flowB > 0 ? 1 : -1) * Math.min(1, Math.abs(flowB) * 1.6) * 1.7 * s; spin -= Math.min(mph * .20, 8.4) * s * (calm ? .3 : 1); run += (calm ? 0 : mph * .0125) * s; snd.road(mph / 90, flowB, engine);
      const state = mph < .5 && !pressed ? (drove ? 'still' : 'hello') : pressed ? (engine ? (level < LOW + .12 && mph < WAKE - 6 ? 'low' : 'road') : 'town') : 'back';
      if (state !== want) { want = state; since = 0; } since += s; if (want !== told && (since > .35 || !told)) { told = want; $('flow').textContent = TEXT[want]; }
      put('mph', $('mph'), String(Math.round(mph))); put('level', $('level'), Math.round(level * 100) + '%'); pedal.style.setProperty('--p', (mph / top).toFixed(3));
      [flowA > .1, true, Math.abs(flowB) > .08].forEach((v, i) => { if (shown['n' + i] !== v) { shown['n' + i] = v; names[i].toggleAttribute('data-on', v); } });
    },
    // the camera: on a wide screen it stands still; on a phone it comes close and moves to the part that is working
    camera(dt, fit, w, h, away) {
      const tall = w < h, k = cam.snap ? 1 : 1 - Math.exp(-dt / (calm ? 30 : away ? 150 : 520)); cam.snap = false;
      if (!away && !(cam.t-- > 0)) { cam.t = 30; cam.foot = pedal.getBoundingClientRect().top - 40; const a = document.querySelector('.turn').getBoundingClientRect(), b = $('flow').getBoundingClientRect(); walls.length = 0; if (!tall) walls.push([a.left - 12, w, a.top], [0, b.left + Math.min(b.width, 330) + 16, b.top]); } let z = 1, mid = .5, up = away ? 0 : .13;
      if (tall && !away) { z = Math.min(1, 1010 / (1920 * fit[0])); const see = fit[0] * z, m = rig.mot, e = rig.eng; mid = (engine ? Math.min(960, e[0] - 74 + see * 960) : mph > .5 ? Math.max(960, m[0] + 74 - see * 960) : 960) / 1920; up = 1 - 2 * cam.foot / h - (.5 - 852 / 1080) * 2 / (fit[1] * z); } else if (tall) up = 0;
      cam.z += (z - cam.z) * k; cam.mid += (mid - cam.mid) * k; cam.up += (up - cam.up) * k; return { fit: [fit[0] * cam.z, fit[1] * cam.z], mid: cam.mid, up: cam.up };
    },
    // where the three names stand on the screen
    place({ fit, mid, up }, w, h) { const y0 = [rig.gen[1] + 40, rig.bat[3] + 26, rig.mot[1] + 44], Y = (y) => (1 - ((.5 - y / 1080) * 2 / fit[1] + up)) / 2 * h, foot = Y(w < h ? 852 : 884); names.forEach((n, i) => { const X = ((rig.at[i] / 1920 - mid) * 2 / fit[0] + 1) / 2 * w, t = Y(y0[i]), end = walls.reduce((e, [l, r, top]) => X + [130, 50, 6][i] > l && X - [0, 50, 46][i] < r ? Math.min(e, top - 34) : e, foot), out = X < 14 || X > w - 14 || end < t + 8, key = `${Math.round(X * 2) / 2},${Math.round(t)},${Math.round(end)}`; if (shown['p' + i] !== key) { shown['p' + i] = key; n.style.transform = `translate(${Math.round(X * 2) / 2}px,${Math.round(t)}px)`; n.style.setProperty('--h', Math.max(8, Math.round(end - t)) + 'px'); n.toggleAttribute('data-out', out); } }); },
    paint({ side, coat, x, data, none, dress, view: { fit, mid, up }, edge, fade, glass, clock }) {
      const u = P.u; gl.useProgram(P.p); R.bind(P, 'tA', 7, side); R.bind(P, 'tX', 8, x); R.bind(P, 'tMA', 14, coat || none); R.bind(P, 'tD', 15, data); dress(P, 'uSA', 'v'); gl.uniform1f(u.uHasA, coat ? 1 : 0);
      gl.uniform2fv(u.uFit, fit); gl.uniform1f(u.uUp, up); gl.uniform1f(u.uMid, mid); gl.uniform1f(u.uEdge, edge); gl.uniform1f(u.uFade, fade); gl.uniform1f(u.uGlass, glass); gl.uniform1f(u.uTime, clock);
      gl.uniform3fv(u.uW1, rig.w[0]); gl.uniform3fv(u.uW2, rig.w[1]); gl.uniform3fv(u.uGen, rig.gen); gl.uniform3fv(u.uMot, rig.mot); gl.uniform3fv(u.uEng, rig.eng); gl.uniform4fv(u.uBat, rig.bat);
      gl.uniform1f(u.uV, glass * (calm ? clamp(mph / 40) * .35 : clamp(mph / 34))); gl.uniform1f(u.uRun, run); gl.uniform1f(u.uSpin, spin); gl.uniform1f(u.uBlur, glass * Math.min(mph * .017, 1.15)); gl.uniform1f(u.uA, flowA); gl.uniform1f(u.uB, flowB); gl.uniform1f(u.uPhA, phA); gl.uniform1f(u.uPhB, phB); gl.uniform1f(u.uLevel, level);
    },
  };
}
