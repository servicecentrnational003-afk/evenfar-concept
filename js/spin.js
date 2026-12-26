// The round floor: one car seen from 72 angles, 5 degrees apart. Only half of them are photographs,
// the other half is the same car in a mirror. Between two angles every pixel travels along a stored path.
import { DYE } from './gl.js';
import { STEADY } from './steady.js';
import { ANGLES } from './photo.js';
export const SPIN = `#version 300 es
precision highp float; precision highp sampler2DArray;
in vec2 v; out vec4 o;
` + DYE + `
uniform sampler2DArray tFr; uniform sampler2D tHall, tFloor, tCoat; uniform vec3 uS1; uniform float uHas; uniform float uAng, uPower; uniform vec2 uDim, uLean; uniform vec2 uOff; uniform int uPic;     // uOff: where a real camera would see the middle and the ground at this angle; uPic: the photo on show
const vec2 F=vec2(1440.,520.); const float D=10.3, EYE=1.1, HOR=557.; uniform float uS;      // uS: pixels in a metre
float rnd(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
float where(int n, vec2 p){ vec2 q=clamp(p*.5,vec2(.5),vec2(719.5,259.5)); return texture(tCoat,(q+vec2(float(n%5)*720.,float(n/5)*260.))/vec2(3600.,1040.)).r; }
vec4 at(int n, vec2 p){ return texture(tFr,vec3(p/F,float(n))); }
vec4 worn(vec4 a, float m, float x){ if(uHas<.5||a.a<.01) return a; vec3 c=a.rgb/a.a; return vec4(gleam(dye(c,m,uS1,x),m,x)*a.a,a.a); }
vec4 car(vec2 p){ if(p.y<0.||p.y>F.y||p.x<0.||p.x>F.x) return vec4(0.); return worn(at(uPic,p),where(uPic,p),p.x/F.x+(p.y/F.y-.5)*.06); }
vec3 tile(int n, vec2 p){ vec2 q=vec2(p.x/3.,(p.y-372.)/3.); if(q.y<.5||q.y>119.5||q.x<.5||q.x>479.5) return vec3(0.); vec3 c=texture(tFloor,(q+vec2(float(n%5)*480.,float(n/5)*120.))/vec2(2400.,480.)).rgb; return uHas<.5?c:dye(c,where(n,vec2(p.x,850.-p.y)),uS1,p.x/F.x); }
vec3 mirror(vec2 p){ return tile(uPic,p); }
void main(){
  vec2 px=vec2(v.x*.5+.5,v.y*.5+.5)*vec2(1920.,1080.), far=px+uLean*vec2(7.,3.); vec3 c=texture(tHall,far/vec2(1920.,1080.)).rgb; c*=c*.55+.62;
  float an=radians(uAng), cs=cos(an), sn=sin(an); vec2 nose=vec2(-sn,cs);      // across the hall, towards the camera
  float L=uDim.x*.5; vec3 cold=vec3(.80,.90,1.05);
  if(px.y>734.){
    float k=(px.y-HOR)/EYE, Z=D-uS*D/k, X=(px.x-960.)/k; vec2 q=vec2(X,Z); float r=length(q); { float k2=(px.y+uOff.y-HOR)/EYE; q=vec2((px.x-960.+uOff.x)/k2,D-uS*D/k2); } float l=dot(q,nose), w=-q.y*sn-q.x*cs;
    float disc=smoothstep(3.24,3.18,r);
    vec2 b=abs(vec2(l,w))-vec2(L*.93,uDim.y*.44)+.28; float sd=length(max(b,0.))+min(max(b.x,b.y),0.)-.28; float sh=smoothstep(.55,-.30,sd);
    // light of the lamps on the floor
    float dl=l-L*.95; vec2 dw=vec2(w-uDim.y*.34,w+uDim.y*.34); vec2 g=exp(-pow(dw/(.20+.24*max(dl,0.)),vec2(2.))); float cone=(g.x+g.y)*smoothstep(-.05,.35,dl)*exp(-max(dl,0.)*.42);
    c+=cold*(c*5.5+.050)*cone*uPower;
    float bk=-l-L*.95; c+=vec3(1.,.07,.05)*(c*2.5+.05)*exp(-pow(w/(uDim.y*.52+bk*.3),2.))*smoothstep(-.1,.2,bk)*exp(-max(bk,0.)*1.5)*uPower;
    c*=1.-.93*sh; vec2 f=vec2(px.x-960.+720.,px.y-827.+440.); float wob=(rnd(floor(px*vec2(.5,1.)))-.5)*mix(5.,1.2,disc);
    c+=mirror(f+vec2(wob,0.))*mix(.13,.30,disc)*smoothstep(700.,440.,f.y);
  } else if(px.y>200.){
    // when the nose turns away from us, the lamps draw two pools of light along the ribbed glass
    float k=(734.-HOR)/EYE, X=(px.x-960.)/k, H=EYE-(px.y-HOR)/k; float away=smoothstep(-.02,-.30,nose.y);
    if(away>0.){ for(int i=0;i<2;i++){ float s=i==0?1.:-1.; vec2 P=nose*L+vec2(-cs,-sn)*s*uDim.y*.36; float d=(-5.3-P.y)/min(nose.y,-.12), x=P.x+d*nose.x; float wd=(.42+.13*d)/max(-nose.y,.3); vec2 e=vec2((X-x)/wd,(H-.72)/(.36+.13*d)); float s0=exp(-dot(e,e))+.30*exp(-dot(e,e)*.18);
      c+=cold*(sqrt(c)*.62*c*4.+c*1.5+.012)*min(s0,1.1)*away*uPower*4.4/(5.+d); } }
  }
  vec4 a=car(vec2(px.x-960.+720.,px.y-827.+440.)); vec3 q=a.rgb/max(a.a,.004); float hi=max(q.r,max(q.g,q.b)), lo=min(q.r,min(q.g,q.b)); float f=clamp(uAng>180.?360.-uAng:uAng,0.,180.);
  float coat=uHas<.5?0.:where(uPic,vec2(px.x-960.+720.,px.y-827.+440.)); // light paint is not a lamp
  if(lo>.58) q*=mix(1.,(.58+.27*(1.-exp((.58-lo)/.27)))/lo,coat); // white paint keeps its shape in the light
  float lamp=(1.-coat)*smoothstep(.70,.90,lo)*smoothstep(.0,.05,q.b-q.r+.06)*smoothstep(112.,85.,f), red=smoothstep(.62,.95,q.r)*smoothstep(.50,.22,q.g)*smoothstep(.02,.16,q.b-q.g+.06)*smoothstep(60.,85.,f);
  q*=mix(.80,1.,smoothstep(.2,.7,hi)); q*=1.+lamp*1.25*uPower+red*1.1*uPower; c=c*(1.-a.a)+q*a.a;
  o=vec4(c,1.);
}`;

// Every photo stands with its middle in the middle and its wheels on one line; the shadow and the light on the floor are moved along with it.
const SEAT = 486, frame = (k) => { k = ((k % 72) + 72) % 72; return k > 36 ? 72 - k : k; };
function off(id, angle) {
  const s = STEADY[id], a = (((angle % 360) + 360) % 360) / 5, k = Math.floor(a), t = a - k, side = (i) => { const b = s.box[frame(i)]; return ((i % 72) + 72) % 72 > 36 ? [1440 - b[1], 1440 - b[0], b[2], b[3]] : b; };
  const A = side(k), B = side(k + 1), now = A.map((v, i) => v + (B[i] - v) * t); return [(now[0] + now[1]) / 2 - 720, now[3] - SEAT];
}

export function makeSpin(R) {
  const { gl } = R, P = R.prog(SPIN), half = !!gl.getExtension('EXT_color_buffer_float'); let out = null, fb = null, ow = 0, oh = 0, hall = null, now = null;
  const flat = (img) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img); for (const [k, w] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, w); return t; };
  const drop = (c) => { if (c) [c.fr, c.floor, c.coat].forEach((t) => t && gl.deleteTexture(t)); };
  return {
    get id() { return now?.id; }, get tex() { return out; }, get coated() { return !!now?.coat; }, free() { drop(now); now = null; },
    // resolves to true when every angle of this car is on the graphics chip; still() says whether anybody waits for it
    async load(id, small, still) {
      if (now?.id === id) return true; const dir = `img/photo/${id}/`, many = ANGLES[id].length, w = small ? 720 : 1440, h = small ? 260 : 520;
      const [fl, hl, ct] = await Promise.all([R.bitmap(dir + 'floor.webp'), hall ? null : R.bitmap('img/turn/hall.webp'), R.bitmap(`img/paint/p-${id}.webp`, small ? { resizeWidth: 1800, resizeHeight: 520, resizeQuality: 'high' } : {}).catch(() => null)]); if (hl) { if (!hall) hall = R.tex(hl); hl.close(); } if (!still()) { fl.close(); ct?.close(); return false; }
      const c = { id, floor: flat(fl), fr: gl.createTexture(), coat: ct && R.mask(ct) }; fl.close(); ct?.close();
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.fr); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, w, h, many); for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, x);
      let next = 0; const one = async () => { while (next < many) { const k = next++; const b = await R.bitmap(dir + String(k).padStart(2, '0') + '.webp', small ? { resizeWidth: w, resizeHeight: h, resizeQuality: 'high' } : {}); if (still()) { gl.activeTexture(gl.TEXTURE0 + 9); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.fr); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, k, w, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); } b.close(); if (!still()) return; } };
      try { await Promise.all([one(), one(), one(), one()]); } catch (e) { drop(c); throw e; } if (!still()) { drop(c); return false; } drop(now); now = c; return true;
    },
    // paints the hall into its own picture; the lens and the strip of light take it from there
    paint(k) {
      const w = Math.max(640, Math.min(1920, Math.round(k.width / 32) * 32)), h = Math.round(w * 9 / 16);
      if (w !== ow) { if (out) { gl.deleteTexture(out); gl.deleteFramebuffer(fb); } ow = w; oh = h; out = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + 9); gl.bindTexture(gl.TEXTURE_2D, out); if (half) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R11F_G11F_B10F, w, h, 0, gl.RGB, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        for (const [q, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, q, x); fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, out, 0); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h); gl.useProgram(P.p); const u = P.u; R.bind(P, 'tFr', 10, now.fr, gl.TEXTURE_2D_ARRAY); R.bind(P, 'tHall', 11, hall); R.bind(P, 'tFloor', 13, now.floor); R.bind(P, 'tCoat', 14, now.coat); k.dress(P, 'uS1', 't'); gl.uniform1f(u.uHas, now.coat ? 1 : 0);
      const angle = ANGLES[now.id][k.pic]; gl.uniform2f(u.uOff, ...off(now.id, angle)); gl.uniform1i(u.uPic, k.pic); gl.uniform1f(u.uAng, angle); gl.uniform1f(u.uPower, k.power); gl.uniform2f(u.uDim, k.dim[0], k.dim[1]); gl.uniform1f(u.uS, Math.min(1130 / k.dim[0], 400 / k.dim[2])); gl.uniform2f(u.uLean, k.lean[0], k.lean[1]); R.draw();
    },
  };
}
