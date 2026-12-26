// The camera's lens and the film in it. The scene is drawn into a buffer brighter than the screen can show,
// then: glow, anamorphic streaks, focus, motion blur, colour, grain and the wide frame.
const HEAD = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D tA; uniform vec2 uPx;
`;
const BRIGHT = HEAD + `uniform float uThr; void main(){ vec2 u=v*.5+.5; vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 d=vec2(i&1,i>>1)*2.-1.; vec3 s=min(textureLod(tA,u+d*uPx,1.).rgb,vec3(6.)); float l=max(s.r,max(s.g,s.b)); c+=s*smoothstep(uThr,uThr+.35,l)/(1.+l*.35); } o=vec4(c*.25,1.); }`;
const DOWN = HEAD + `void main(){ vec2 u=v*.5+.5; vec3 c=texture(tA,u).rgb*4.; for(int i=0;i<4;i++){ vec2 d=vec2(i&1,i>>1)*2.-1.; c+=texture(tA,u+d*uPx).rgb; } o=vec4(c/8.,1.); }`;
const UP = HEAD + `uniform sampler2D tB; uniform float uMix; void main(){ vec2 u=v*.5+.5; vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 d=vec2(i&1,i>>1)*2.-1.; c+=texture(tA,u+d*uPx).rgb*2.; } c+=(texture(tA,u+vec2(uPx.x*2.,0.)).rgb+texture(tA,u-vec2(uPx.x*2.,0.)).rgb+texture(tA,u+vec2(0.,uPx.y*2.)).rgb+texture(tA,u-vec2(0.,uPx.y*2.)).rgb); o=vec4(texture(tB,u).rgb+c/12.*uMix,1.); }`;
const STREAK = HEAD + `uniform float uStep; void main(){ vec2 u=v*.5+.5; vec3 c=vec3(0.); float w=0.; for(int i=-7;i<=7;i++){ float k=exp(-float(i*i)/22.); c+=texture(tA,u+vec2(float(i)*uStep*uPx.x,0.)).rgb*k; w+=k; } o=vec4(c/w,1.); }`;
const FINAL = HEAD + `
uniform sampler2D tGlow, tWide, tStreak; uniform vec2 uOut; uniform vec3 uMove; uniform vec3 uTilt; uniform float uFollow, uBlur, uBars, uTime, uGrain, uStreak;
float rnd(uvec3 q){ q=q*1664525u+1013904223u; q.x+=q.y*q.z; q.y+=q.z*q.x; q.z+=q.x*q.y; q^=q>>16u; q.x+=q.y*q.z; return float(q.x>>8u)/16777216.; }
vec3 tap(vec2 u, float l){ return min(textureLod(tA,clamp(u,.001,.999),l).rgb,vec3(5.)); }
void main(){
  vec2 u=v*.5+.5, px=1./uOut; vec2 c0=u-.5; float asp=uOut.x/uOut.y;
  float bar=uBars; if(u.y<bar||u.y>1.-bar){ o=vec4(0.,0.,0.,1.); return; }
  vec2 mv=uMove.xy+c0*uMove.z; mv*=mix(1.,smoothstep(uTilt.y*.75,uTilt.y*1.5,abs(u.y-uTilt.x)),uFollow);      // the camera travels with the car, so the car stays sharp
  float ml=length(mv*uOut); float b=(uBlur+uTilt.z*smoothstep(uTilt.y,uTilt.y+.30,abs(u.y-uTilt.x)))*uOut.y/900.;
  float j=rnd(uvec3(uvec2(gl_FragCoord.xy),uint(uTime*60.))); vec3 c;
  if(b>.5){ float w=0.; c=vec3(0.); float lod=max(0.,log2(b*.30)); for(int i=0;i<22;i++){ float a=(float(i)+j)*2.39996, r=sqrt((float(i)+.5)/22.); vec2 d=vec2(cos(a),sin(a))*r*b*vec2(.86,1.1); vec3 s=tap(u+d*px+mv*(fract(float(i)*.618+j)-.5),lod); float l=dot(s,vec3(.33)); float k=1.+5.*l*l*l; c+=s*k; w+=k; } c/=w; }
  else if(ml>1.2){ c=vec3(0.); for(int i=0;i<9;i++) c+=tap(u+mv*((float(i)+j)/9.-.5),0.); c/=9.; }
  else { vec2 ca=c0*dot(c0,c0)*.0055; c=vec3(tap(u+ca,0.).r,tap(u,0.).g,tap(u-ca,0.).b); }
  vec3 g=texture(tGlow,u).rgb, wide=texture(tWide,u).rgb; vec3 st=texture(tStreak,u).rgb;
  c+=g*.30+wide*vec3(1.,.52,.26)*.10+st*vec3(.42,.66,1.)*uStreak;
  // colour: cold shadows, warm lights, soft shoulder
  c*=1.14; float l=dot(c,vec3(.25,.62,.13)); c=mix(vec3(l),c,mix(.86,.98,smoothstep(.05,.5,l))); c*=mix(vec3(.88,1.0,1.10),vec3(1.03,1.,.965),smoothstep(.02,.55,l));
  vec3 s=clamp(c,0.,1.); c=mix(c,s*s*(3.-2.*s),.22*step(c,vec3(1.))); c=mix(c,.78+.22*(1.-exp(-(c-.78)/.22)),step(.78,c)); 
  c*=1.-.38*smoothstep(.34,1.05,length(c0*vec2(min(asp,1.9)/1.6,1.)*1.55)); c=c*.985+vec3(.0035,.005,.008);
  uint t24=uint(uTime*24.); vec2 gp=floor(gl_FragCoord.xy/max(1.,uOut.y/1000.)); uvec2 gi=uvec2(gp); float n=(rnd(uvec3(gi,t24))+rnd(uvec3(gi+1u,t24))*.5+rnd(uvec3(gi.x,gi.y+1u,t24))*.5)-1.; c+=n*uGrain*(.55+.9*(1.-smoothstep(0.,.7,l)))*(.25+smoothstep(0.,.05,l));
  c+=(j-.5)/255.; c*=smoothstep(bar,bar+px.y,u.y)*smoothstep(1.-bar,1.-bar-px.y,u.y);
  o=vec4(c,1.);
}`;

export function makeFilm(gl, prog) {
  const hdr = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'); const [inner, type] = hdr ? [gl.getExtension('EXT_color_buffer_float') ? gl.R11F_G11F_B10F : gl.RGBA16F, gl.HALF_FLOAT] : [gl.RGBA8, gl.UNSIGNED_BYTE];
  const P = { bright: prog(BRIGHT), down: prog(DOWN), up: prog(UP), streak: prog(STREAK), final: prog(FINAL) };
  const target = (w, h, mips) => { const t = gl.createTexture(), f = gl.createFramebuffer(), n = mips ? Math.min(6, Math.floor(Math.log2(Math.max(w, h))) + 1) : 1; gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, n, inner, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
  let set = null, W = 0, H = 0;
  const free = () => { if (set) for (const x of [set.scene, ...set.a, ...set.b, set.s1, set.s2]) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); } set = null; };
  const size = (w, h) => { if (w === W && h === H && set) return; free(); W = w; H = h; const a = [], b = []; let x = w, y = h; x = Math.ceil(x / 2); y = Math.ceil(y / 2); for (let i = 0; i < 5; i++) { x = Math.max(2, Math.ceil(x / 2)); y = Math.max(2, Math.ceil(y / 2)); a.push(target(x, y)); if (i < 4) b.push(target(x, y)); } set = { scene: target(w, h, true), a, b, s1: target(a[1].w, a[0].h), s2: target(a[1].w, a[0].h) }; };
  const pass = (p, to, from, other) => { gl.useProgram(p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.f : null); if (to) gl.viewport(0, 0, to.w, to.h); gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_2D, from.t); gl.uniform1i(p.u.tA, 9); gl.uniform2f(p.u.uPx, 1 / from.w, 1 / from.h); if (other) { gl.activeTexture(gl.TEXTURE10); gl.bindTexture(gl.TEXTURE_2D, other.t); gl.uniform1i(p.u.tB, 10); } };
  const go = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
  return {
    begin(w, h) { size(w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, set.scene.f); gl.viewport(0, 0, w, h); },
    end(k) {      // k: out width and height, move, tilt, blur, bars, time, grain, streak
      const { scene, a, b, s1, s2 } = set; gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_2D, scene.t); gl.generateMipmap(gl.TEXTURE_2D);
      pass(P.bright, a[0], scene); gl.uniform1f(P.bright.u.uThr, .74); go();
      for (let i = 1; i < 5; i++) { pass(P.down, a[i], a[i - 1]); go(); }
      for (let i = 3; i >= 0; i--) { pass(P.up, b[i], i === 3 ? a[4] : b[i + 1], a[i]); gl.uniform1f(P.up.u.uMix, .85); go(); }
      pass(P.bright, s1, scene); gl.uniform1f(P.bright.u.uThr, 1.02); go(); pass(P.streak, s2, s1); gl.uniform1f(P.streak.u.uStep, 1.6); go(); pass(P.streak, s1, s2); gl.uniform1f(P.streak.u.uStep, 7); go();
      const p = P.final, u = p.u; pass(p, null, scene); gl.viewport(0, 0, k.W, k.H);
      [[b[0], 'tGlow', 10], [b[2], 'tWide', 11], [s1, 'tStreak', 12]].forEach(([x, n, i]) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x.t); gl.uniform1i(u[n], i); });
      gl.uniform2f(u.uOut, k.W, k.H); gl.uniform3fv(u.uMove, k.move); gl.uniform3fv(u.uTilt, k.tilt); gl.uniform1f(u.uBlur, k.blur); gl.uniform1f(u.uFollow, k.follow); gl.uniform1f(u.uBars, k.bars); gl.uniform1f(u.uTime, k.time); gl.uniform1f(u.uGrain, k.grain); gl.uniform1f(u.uStreak, k.streak); go();
    },
  };
}
