// The tower is one photograph of a street at night. Rooms, lift, gate and rain-wet ground are lit in it one by one,
// cars stand behind the window bars, and close photographs of the same tower take over when the camera comes near.
import { makeFilm } from './film.js';
const TOP = [1077, 948, 817, 686, 556, 425, 295, 148], BY = [1181, 1050, 920, 788, 656, 526, 394, 262];     // upper and lower edge of the glass, storey 1 to 8, in pixels of the photo
export const DIM = { TOP, BY, GROUND: 1390, GO: 402.5, MID: 1361.5, SHAFT: 1764, floorY: (i) => 1390 - BY[i] };

const VS = `#version 300 es
in vec2 p; out vec2 v; void main(){ v=p; gl_Position=vec4(p,0.,1.); }`;

// Paint is light times colour plus gloss: take the two apart, keep the light and the gloss, put another colour in.
export const COAT = `
vec3 toL(vec3 a){ return mix(a/12.92,pow((max(a,0.)+.055)/1.055,vec3(2.4)),step(.04045,a)); }
vec3 toS(vec3 a){ a=clamp(a,0.,1.); return mix(a*12.92,1.055*pow(max(a,1e-5),vec3(1./2.4))-.055,step(.0031308,a)); }
vec3 coat(vec3 p, vec3 S, vec3 T, float neu){ float s,b; vec3 e=vec3(0.);
  if(neu>.5){ const vec3 Y=vec3(.2126,.7152,.0722); float l=dot(p,Y), ls=dot(S,Y); s=min(l/ls,1.); b=max(l-ls*s,0.)+.05*l*l; s=pow(s,1.2); }
  else { float SS=dot(S,S), SW=S.x+S.y+S.z, pS=dot(p,S), pW=p.x+p.y+p.z, det=SS*3.-SW*SW; s=(pS*3.-pW*SW)/det; b=(pW*SS-pS*SW)/det; if(b<0.) s=pS/SS; b=max(b,0.); s=max(s,0.);
    if(neu>.1){ const vec3 Y=vec3(.2126,.7152,.0722); float l=dot(p,Y), r=l/dot(S,Y); float t=max(s,.9*r*(1.-smoothstep(1.,2.4,r))); b=t>s?max(l-t*dot(S,Y),0.):b; s=t; }      // olive is close to grey: red light on it must not be taken for gloss
    e=(p-s*S-b)*.15; }
  return s*T+b+e; }`;
// While the colour changes, a strip of light runs along the car: uDye 0..1; behind it uNew, before it uOld (w 0 is the car's own paint).
export const DYE = COAT + `
uniform vec4 uOld, uNew; uniform float uDye, uNeu;
vec3 dye(vec3 a, float m, vec3 S, float x){ float d=x-mix(-.14,1.14,uDye), old=smoothstep(-.005,.005,d)*step(uDye,.9999); if(m<.004||(uOld.w<.5||old<=0.)&&uNew.w<.5) return a;
  vec3 p=toL(a), n=uNew.w>.5?toS(coat(p,S,uNew.rgb,uNeu)):a; if(old>0.) n=mix(n,uOld.w>.5?toS(coat(p,S,uOld.rgb,uNeu)):a,old); return mix(a,n,m); }
vec3 gleam(vec3 c, float m, float x){ if(uDye>=.9999) return c; float d=abs(x-mix(-.14,1.14,uDye)); return c*(1.+.8*exp(-d*11.))+vec3(.92,.96,1.)*(exp(-d*150.)*.8+exp(-d*26.)*.17)*(m*.92+.03); }`;

export const COMMON = `#version 300 es
precision highp float; precision highp sampler2DArray;
in vec2 v; out vec4 o; uniform vec2 uRes; uniform float uTime;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float snow(vec2 q, float t){ float s=0.; for(int k=0;k<3;k++){ float z=1.+float(k)*.9; vec2 a=q*z*5.+vec2(sin(t*.3+float(k))*.4+t*.12*z, t*(.55+.15*z)); vec2 c=floor(a); vec2 f=fract(a)-.5;
  float h=hash(c+float(k)*17.); vec2 d=f-(vec2(hash(c+3.1),hash(c+7.7))-.5)*.7; float r=.018+.03*h; s+=step(.62,h)*smoothstep(r,r*.2,length(d))*(.55-.13*float(k)); } return s; }
`;

const TOWER = COMMON + `
// everything is measured in pixels of the street photo (2720 x 1530)
uniform vec4 uMap; uniform vec2 uLean; uniform float uSnow, uFade, uPix;
uniform float uLit[8], uSlide[8], uHover[8], uLamp[8], uFoot[8], uBy[8], uTop[8];
uniform float uShade, uLift, uLiftOn, uGate, uGateLit; uniform int uCar;
uniform sampler2D tStreet, tNear, tDoor, tSign, tDress; uniform sampler2DArray tCars; uniform vec4 uDress[8]; uniform vec3 uBase[8];
` + COAT + `
const vec2 SZ=vec2(2720.,1530.); const float MID=1361.5, WIDE=84., CW=288., GROUND=1390.;
const vec2 LAMP[8]=vec2[8](vec2(.19,.61),vec2(.13,.67),vec2(.06,.44),vec2(.095,.63),vec2(.09,.69),vec2(.04,.64),vec2(.117,.72),vec2(.095,.54));
const float BAR[2]=float[2](1198.,1523.);
float back(float x){ return x<1613.?x:x<1831.+WIDE?1613.+(x-1613.)*218./(218.+WIDE):x-WIDE; }      // the lift shaft is wider than in the photo, so that a whole car fits
float box(vec2 p, vec4 r, float s){ vec2 a=smoothstep(r.xy-s,r.xy+s,p)*(1.-smoothstep(r.zw-s,r.zw+s,p)); return a.x*a.y; }
vec3 photo(vec2 p){ p.x=back(p.x); float side=max(max(1.-p.x,p.x-SZ.x+1.),0.); p.x=p.x<1.?2.-p.x:p.x>SZ.x-1.?2.*SZ.x-2.-p.x:p.x;      // a very wide window sees a little past the photo
  vec2 q=clamp(p,vec2(1.),SZ-1.); vec3 c=textureLod(tStreet,q/SZ,max(0.,log2(uPix))).rgb*exp(-side/260.);
  if(p.y<26.){ vec3 s=textureLod(tStreet,vec2(q.x,30.)/SZ,5.5).rgb; c=mix(c,s*mix(1.,.62,clamp(-p.y/700.,0.,1.)),smoothstep(26.,0.,p.y)); }
  if(p.y>SZ.y-2.){ float d=p.y-SZ.y; c=textureLod(tStreet,vec2(q.x,SZ.y-2.-mod(max(d,0.),110.))/SZ,1.5).rgb*exp(-max(d,0.)/150.); }
  return c; }
vec3 soft(vec2 p){ p.x=back(p.x); return textureLod(tStreet,p/SZ,4.6).rgb+.012; }
vec4 car(int i, vec2 p, float x, float base, float lod){ vec2 uv=vec2((p.x-x)/CW+.5, (p.y-base)/(CW*460./1360.)+uFoot[i]);
  if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.) return vec4(0.); vec4 t=textureLod(tCars,vec3(uv,float(i)),lod<0.?max(0.,log2(1360./CW*uPix)-.15):lod);
  if(uDress[i].w>.5&&t.a>.02){ float m=textureLod(tDress,vec2(uv.x,(clamp(uv.y*172.,.5,171.5)+float(i)*172.)/1376.),0.).r; vec3 c=t.rgb/t.a; t.rgb=mix(c,toS(coat(toL(c),uBase[i],uDress[i].rgb,i==5?1.:0.)),m)*t.a; } return t; }
vec3 lamp(int i, vec2 p, float x, float base, float k){ vec2 l=vec2(x+(LAMP[i].x-.5)*CW, base+(LAMP[i].y-uFoot[i])*CW*460./1360.); vec2 d=p-l; float r=length(d), e=length(vec2(d.x-d.y*.28,max(abs(d.y+2.)-7.,0.)));
  return vec3(.93,.97,1.)*k*(exp(-e*1.05)*1.25+exp(-r*.13)*.17+exp(-abs(d.y+1.)*1.1-abs(d.x)*.075)*.22); }
void main(){
  vec2 P=uMap.xy+vec2(v.x,-v.y)*uMap.zw; vec2 q=P;
  if(P.y>1396.){ float k=smoothstep(1396.,1480.,P.y); q.x+=(noise(vec2(P.x*.05,P.y*.35+uTime*.9))-.5)*(1.5+2.5*k); q.y+=(noise(vec2(P.x*.03+9.,P.y*.3-uTime*.7))-.5)*2.; }
  vec3 c=photo(q);
  float zoom=smoothstep(860.,560.,uMap.z);
  // which storey
  int f=-1; for(int i=0;i<8;i++) if(P.y>uTop[i]-15.5&&P.y<=uBy[i]+(i==0?1.5:15.)) f=i;
  // the close photograph of one storey is laid over each storey and takes the colour of the street photo
  if(f>=0&&zoom>0.&&P.x>1101.&&P.x<1859.+WIDE){ float y=P.y<uTop[f]?425.+(P.y-uTop[f]):P.y>uBy[f]?526.+(P.y-uBy[f]):425.+(P.y-uTop[f])*101./(uBy[f]-uTop[f]);
    vec2 n=vec2(P.x,y); vec3 d=textureLod(tNear,(vec2(back(n.x),n.y)-vec2(1100.,262.))/vec2(760.,427.5),max(0.,log2(2.2*uPix))).rgb; vec3 t=clamp(soft(P)/soft(n),.45,2.2); if(P.x>1596.) t=mix(t,vec3(1.),.8)*mix(.78,1.,1.-smoothstep(1596.,1620.,P.x));
    c=mix(c,d*t,zoom*smoothstep(1101.,1106.,P.x)*smoothstep(1859.,1852.,P.x-WIDE)); }
  float dz=smoothstep(520.,350.,uMap.z);
  if(dz>0.&&P.y>1184.&&P.x>1052.&&back(P.x)<1704.&&P.y<1528.){ vec3 d=textureLod(tDoor,(vec2(back(q.x),q.y)-vec2(1050.,1160.))/vec2(656.,369.),max(0.,log2(2.55*uPix))).rgb; c=mix(c,d,dz*box(vec2(back(P.x),P.y),vec4(1062.,1188.,1694.,1518.),9.)); }

  vec2 A=P-uLean*vec2(1.6,.0);                                   // what stands behind the glass moves a little against the frame
  float glow=0.;
  if(f>=0){ float L=uLit[f];
    float in_=box(P,vec4(1131.5,uTop[f]-.5,1591.,uBy[f]+.6),.7);
    if(in_>0.){
      float bar=0.; for(int k=0;k<2;k++) bar=max(bar,1.-smoothstep(1.5,2.3+uPix*.5,abs(P.x-BAR[k])));
      float x=MID+uSlide[f], b=uBy[f]+1.6; vec3 r=c;
      float sh=car(f,A+vec2(0.,-3.),x,b,4.6).a; r*=1.-.42*sh*smoothstep(uBy[f]-70.,uBy[f],P.y);
      vec4 k=car(f,A,x,b,-1.); vec3 kc=k.rgb/max(k.a,1e-3); vec3 wall=soft(vec2(P.x,uBy[f]-50.)); float g=dot(wall,vec3(.333)); kc=kc*mix(vec3(1.),wall/max(g,.05),.22)*1.02+wall*.035;
      r=mix(r,kc,k.a*(1.-bar));
      float beam=clamp(uLamp[f],0.,1.4)*.62*exp(-length((A-vec2(x-128.,b-24.))*vec2(1.,1.25))/44.)*(1.-L); r*=mix(.05,1.,max(L,beam)); r+=vec3(.012,.019,.032)*(1.-L)*(.5+.8*noise(P*.02+vec2(P.y*.03,0.)))*(1.-bar);
      r*=1.+.14*uHover[f]; float ahead=max(uLamp[f]-1.4,0.)*L; r*=1.+ahead*1.5*exp(-length((A-vec2(x-172.,b-26.))*vec2(.8,1.35))/40.);      // a car that is held for somebody lights its floor
      r+=lamp(f,A,x,b,uLamp[f]*1.25+1.5*uHover[f])*(1.-bar*.8);
      c=mix(c,r,in_); }
    else if(P.x>1100.&&P.x<1612.) c*=mix(.62,1.,L);
  }
  // shaft: platform and the car on it, behind the posts and beams
  if(P.x>1613.&&P.x<1831.+WIDE&&P.y>165.&&P.y<1386.){
    float beam=0.; for(int i=0;i<8;i++) beam=max(beam,box(P,vec4(1600.,uBy[i]+2.,1840.+WIDE,uBy[i]+20.),.7)); float open=(1.-beam)*box(P,vec4(1613.,165.,1831.+WIDE,1386.),.8);
    float d=P.y-uLift; float near_=exp(-abs(d+45.)/52.)*uLiftOn*(1.-smoothstep(1330.,1388.,uLift)); vec3 r=c*(1.+1.5*near_)+vec3(.030,.034,.038)*near_;
    if(uLiftOn>0.){
      float cab=box(P,vec4(1622.,uLift-104.,1824.+WIDE,uLift+1.),1.); r=mix(r,r*.55+vec3(.16,.17,.17)*smoothstep(uLift-104.,uLift,P.y)*.55,cab*.8*uLiftOn);
      float top=box(P,vec4(1618.,uLift-108.,1828.+WIDE,uLift-103.),.6); r=mix(r,vec3(.05,.055,.06),top*uLiftOn); r+=vec3(.95,.97,.92)*box(P,vec4(1650.,uLift-103.,1796.+WIDE,uLift-101.),.7)*.9*uLiftOn;
      float slab=box(P,vec4(1616.,uLift+.5,1830.+WIDE,uLift+11.),.6); r=mix(r,mix(vec3(.17,.18,.19),vec3(.03),smoothstep(0.,9.,d)),slab*uLiftOn); r+=vec3(.9,.95,1.)*box(P,vec4(1618.,uLift+4.,1828.+WIDE,uLift+5.6),.7)*.75*uLiftOn;
    }
    if(uCar>=0){ float x=MID+uSlide[uCar], b=uLift+1.6, on=1.-smoothstep(1320.,1386.,uLift); vec4 k=car(uCar,A,x,b,-1.)*on; vec3 kc=k.rgb/max(k.a,1e-3); r=mix(r,kc*.86,k.a); r+=lamp(uCar,A,x,b,.45*on); }
    c=mix(c,r,open);
  }
  c*=1.-uShade*.74*smoothstep(1588.,1640.,P.x);
  // the gate, the frosted window beside it and their light on the wet ground
  float gate=box(P,vec4(1155.,1216.,1566.5,1391.),.7);
  if(gate>0.){ float u=(P.x-1155.)/411.5, w=.5*uGate, du=abs(u-.5), y=P.y; vec3 g;
    if(du<w) g=vec3(.004,.005,.007); else { float cu=.5+sign(u-.5)*(du-w)/max(.5-w,.02)*.5; vec2 s=vec2(1155.+cu*411.5,y); g=uGate>0.?textureLod(tDoor,(s-vec2(1050.,1160.))/vec2(656.,369.),max(0.,log2(2.55*uPix))).rgb:c; float fold=mix(1.,.55+.45*abs(sin(cu*8.*3.14159)),uGate); g*=fold*mix(.07,1.,uGateLit); }
    if(uCar>=0&&uGateLit>0.&&du>=w){ float s=0.; for(int k=-2;k<=2;k++) s+=car(uCar,vec2((P.x-1360.7)/1.3+MID+float(k)*4.,(P.y-1388.)/1.3),MID,0.,4.4).a*.2; g*=1.-.84*s*smoothstep(1130.,1330.,uLift)*(1.-uGate); }
    c=mix(c,g,gate); }
  c*=mix(1.,mix(.10,1.,uGateLit),box(P,vec4(868.,1204.,1092.,1388.),1.5));
  c*=mix(1.,mix(.45,1.,uGateLit),box(P,vec4(1096.,1200.,1640.,1392.),2.)*(1.-gate));
  if(P.y>1391.){ float w=smoothstep(760.,900.,P.x)*(1.-smoothstep(1560.,1760.,P.x)); float hole=uGate*(1.-smoothstep(.0,.12,abs(P.x-1360.)/411.-.5*uGate)); c*=mix(1.,mix(.20,1.,uGateLit)*(1.-.8*hole),w);
    // the lit rooms and their colours in the water
    float sum=0.; vec3 k=vec3(0.); for(int i=0;i<8;i++){ float yy=uBy[i]-50.; float m=1392.+(1392.-yy)*.16; float a=exp(-pow((P.y-m)/9.,2.))*uLit[i]; k+=soft(vec2(clamp(P.x,1150.,1580.),yy))*a; }
    c+=k*.10*smoothstep(1090.,1190.,q.x)*(1.-smoothstep(1540.,1640.,q.x))*(.4+noise(vec2(q.x*.16,q.y*.5))*.9); }
  // name on the roof beam
  { vec2 su=vec2((P.x-MID)/196.+.5,(P.y-119.)/29.5+.5); if(su.x>-.2&&su.x<1.2&&su.y>-1.6&&su.y<2.6){ vec2 cl=clamp(su,0.,1.); float in2=step(0.,su.x)*step(su.x,1.)*step(0.,su.y)*step(su.y,1.); float on=uLit[7]*smoothstep(410.,620.,uMap.z); c=mix(c,vec3(1.,.965,.90),texture(tSign,cl).r*in2*on); vec2 e=(su-.5)*vec2(1.,.55); c+=vec3(.50,.46,.38)*.11*on*exp(-dot(e,e)*7.); } }
  // snow, three depths, brighter in front of lit glass
  if(uSnow>0.){ float all=0.; for(int i=0;i<8;i++) all+=uLit[i]*.125; vec2 s=vec2(P.x,P.y)/uMap.w*.9+uLean*.02; s.y=-s.y; float n=snow(s,uTime); float l=dot(c,vec3(.33)); c+=vec3(.80,.88,1.)*n*(.16+.5*l+.10*all); }
  c+=(hash(gl_FragCoord.xy+fract(uTime)*91.)-.5)/150.;
  o=vec4(c*uFade,1.);
}`;

// The hall: one photograph with the lights on. Darkness is taken away in the order in which light would reach it.
const HALL = COMMON + `
` + DYE + `
uniform sampler2D tPic, tMA; uniform vec3 uSA; uniform float uHasA; uniform float uEdge, uP, uZoom, uCut, uFade; uniform vec2 uPan, uFit; uniform vec4 uL, uR;
float lamp(vec2 q, vec4 b, vec3 c, float climb){ float in_=smoothstep(b.x-4.,b.x+6.,q.x)*smoothstep(b.z+4.,b.z-6.,q.x)*smoothstep(b.y-4.,b.y+8.,q.y)*smoothstep(b.w+4.,b.w-8.,q.y);
  float l=dot(c,vec3(.3,.59,.11)); float sat=(max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)))/max(max(c.r,max(c.g,c.b)),.01); return in_*smoothstep(uCut-.16,uCut+.06,l)*smoothstep(.55,.28,sat); }
float dbox(vec2 q, vec4 b){ vec2 c=(b.xy+b.zw)*.5,h=(b.zw-b.xy)*.5; return length(max(abs(q-c)-h*.6,0.)); }
void main(){
  vec2 uv=(v*uFit/uZoom+uPan)*vec2(.5,-.5)+.5; vec2 q=uv*vec2(1920.,1080.); vec3 c=dye(texture(tPic,uv).rgb,texture(tMA,uv).r*uHasA,uSA,0.);
  float edge=smoothstep(0.,.05,uv.y)*smoothstep(1.,.93,uv.y)*smoothstep(0.,.03,uv.x)*smoothstep(1.,.97,uv.x); edge=mix(1.,edge,uEdge);
  float climb=uP/.42*1.12; float hL=(uL.w-q.y)/(uL.w-uL.y), hR=(uR.w-q.y)/(uR.w-uR.y);
  float mL=lamp(q,uL,c,climb), mR=lamp(q,uR,c,climb); float oL=smoothstep(0.,.10,climb-hL), oR=smoothstep(0.,.10,climb-.10-hR);
  float power=clamp(climb,0.,1.); float fl=uP<.42?.9+.1*noise(vec2(uTime*23.,3.)):1.;
  float d=min(dbox(q,uL),dbox(q,uR)); float near=exp(-d/ (120.+260.*power))*power*power*fl;
  float wave=smoothstep(.40,1.,uP); float front=1.-smoothstep(wave*2300.-420.,wave*2300.+60.,d*1.15+(1080.-q.y)*.25); float amt=clamp(near*.85+front,0.,1.);
  float l=dot(c,vec3(.3,.59,.11)); vec3 dark=mix(vec3(l),c,.35)*vec3(.030,.036,.05);
  dark+=vec3(.05,.06,.075)*smoothstep(.55,.95,l)*(1.-max(mL,mR))*.6;                       // the last trace of the ceiling light on the edges
  vec3 a=mix(dark,c,amt); vec3 off=a*mix(.55,.8,smoothstep(.5,.85,uCut)); a=mix(a,mix(off,c*1.9,oL*fl),mL); a=mix(a,mix(off,c*1.9,oR*fl),mR);
  float gl=exp(-dbox(q,uL)/90.)*.55+exp(-dbox(q,uR)/120.); a+=vec3(.62,.76,1.)*gl*.17*power*fl*(1.-.75*wave);
  a*=edge; a*=1.-.18*dot(v,v)*.6; a+=(hash(gl_FragCoord.xy+fract(uTime)*91.)-.5)/170.; o=vec4(a*uFade,1.);
}`;

const TURN = COMMON + DYE + `
uniform sampler2D tA, tB, tMA, tMB; uniform vec3 uSA, uSB; uniform float uHasA, uHasB, uUp, uSunX, uBlink; uniform vec4 uSky, uL, uR;
float dbox(vec2 q, vec4 b){ vec2 c=(b.xy+b.zw)*.5,h=(b.zw-b.xy)*.5; return length(max(abs(q-c)-h*.6,0.)); }
// daylight of the chosen hour, in slanting bands as it falls through a gate; and the blink of the headlights
vec3 hour(vec3 c, vec2 p){ if(uSky.a<.004) return c; float s=p.x-uSunX-(p.y-.2)*.75*(uSunX>=0.?1.:-1.); float beam=exp(-s*s*1.1), bars=.78+.22*smoothstep(-.35,.35,sin(s*17.)); float l=dot(c,vec3(.3,.59,.11));
  vec3 day=c*(1.04+uSky.rgb*beam*bars*1.25*(1.-smoothstep(.10,.62,l)))*mix(vec3(1.),uSky.rgb/max(dot(uSky.rgb,vec3(.33)),.1),.17)+uSky.rgb*(.012+.075*beam*beam*bars*smoothstep(-.9,.9,p.y)); return mix(c,day,uSky.a); } uniform float uEdge, uT, uDir, uFade, uIn, uHard; uniform vec2 uFit, uFitB, uSeat, uNear;
// uIn: 0 two outside views, 1 getting into the car (B is the cabin), -1 getting out (A is the cabin), 2 sitting in it
uniform sampler2D tCab; uniform float uAlive; uniform vec4 uScr, uBulb[4], uLamp, uLive, uKnob;
// what the photo would be with the lanterns at another level: the light falls off from each lantern, the glass goes grey, the screen lights itself
vec3 alive(vec3 c, vec2 p){ vec2 P=p*vec2(1920.,1080.), s=(P-uScr.xy)/(uScr.zw-uScr.xy); float own=0.;
  if(s.x>.0&&s.x<1.&&s.y>.0&&s.y<1.){ vec2 e=vec2(s.x,clamp(s.y,.012,.988)*.5); vec3 k=textureLod(tCab,e,0.).rgb, d=textureLod(tCab,e+vec2(0.,.5),0.).rgb; float in1=smoothstep(0.,.03,s.x)*smoothstep(1.,.97,s.x)*smoothstep(0.,.10,s.y)*smoothstep(1.,.90,s.y);
    float drawn=smoothstep(d.r-.012,d.r+.002,uLive.z-.004), tip=exp(-pow((d.r-uLive.z)*26.,2.))*step(uLive.z,1.)*step(.001,uLive.z), run=exp(-pow((d.r-uLive.w)*17.,2.))*step(0.,uLive.w);
    c=mix(c,k,d.b*(1.-drawn)); in1*=1.-smoothstep(.36,.60,dot(k,vec3(.34))); c=mix(c,c*mix(.16,1.,uLive.y),in1*(1.-d.b*drawn)); c+=vec3(1.,.80,.50)*d.g*(tip*.95+run*.42*drawn)+vec3(.030,.036,.048)*in1*uLive.y*(1.-uLive.y)*4.; own=max(d.b*drawn,in1*.85*uLive.y); }
  float sum=0., lev=0., core=0.; for(int i=0;i<4;i++){ vec4 b=uBulb[i]; if(b.x<-999.) continue; float g=exp(-dbox(P,b)/150.); vec2 m=(b.xy+b.zw)*.5,h=(b.zw-b.xy)*.5; sum+=g; lev+=g*uLamp[i]; core=max(core,smoothstep(16.,0.,length(max(abs(P-m)-h,0.)))); }
  float warm=clamp((c.r-c.b)*2.6,0.,1.), near=clamp(max(sum*1.25,warm*smoothstep(.16,.10,p.y)),0.,1.), L=mix(uLive.x,lev/max(sum,1e-4),clamp(sum*1.4,0.,1.)), l=dot(c,vec3(.3,.59,.11));
  float cold=smoothstep(.55,.85,l)*(1.-warm)*(1.-near); vec3 room=mix(vec3(.36,.41,.50),vec3(1.),cold*.8), off=c*mix(room,vec3(.13,.125,.14),near); off=mix(off,vec3(.075,.080,.088)+l*l*vec3(.13,.135,.15),core*smoothstep(.12,.5,l));
  vec3 lit=mix(off,c,min(L,1.))*(1.+max(L-1.,0.)*(.34+.62*near*(1.-core))*max(1.-1.12*l,0.))+vec3(1.,.70,.42)*max(L-1.,0.)*near*.035; lit=mix(lit,c,own);
  vec2 q=(P-uKnob.xy-vec2(0.,uKnob.z*.30))/(uKnob.z*vec2(1.,.52)); float r=length(q), a=(atan(q.x,-q.y)+2.36)/4.72, on=smoothstep(uKnob.w+.012,uKnob.w-.012,a)*step(0.,a)*step(.004,uKnob.w);
  if(r<4.){ float d=abs(r-1.42)*uKnob.z; lit+=vec3(1.,.72,.40)*on*(exp(-d*d/3.2)*.85+exp(-d/9.)*.16)*smoothstep(1.05,1.25,r); }
  return lit; }
// what is outside: the lights of the garage go out, a gate lifts ahead, you roll through it into the night and stop
uniform sampler2D tGlass, tNight; uniform float uTrip; uniform vec4 uGate, uRoad; uniform vec3 uVp;   // gate: lifted, half size, garage light, wetness; road: way left to roll, scale, mirrored, lamps passing; vp: x, y in the cabin photo, y in the night photo
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float one(vec2 i){ float k=h21(i); return sin(uTime*(.6+k*2.6)+k*40.); }
float blink(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(one(i),one(i+vec2(1.,0.)),f.x),mix(one(i+vec2(0.,1.)),one(i+vec2(1.,1.)),f.x),f.y); }
vec3 night(vec2 d){ d.x*=uRoad.z; float r=length(d*vec2(1.,.72)); d*=uRoad.y/(1.-min(r*uRoad.x,.85)); vec2 u=vec2(.5,uVp.z)+d*vec2(1.,.84375); u=clamp(u,.002,.998); vec3 c=texture(tNight,u).rgb; float l=max(c.r,max(c.g,c.b)); if(l>.62) c*=1.+.20*smoothstep(.62,.95,l)*blink(u*vec2(150.,100.)); return c; }
// water on the glass: beads that sit, each one a small lens with the street upside down in it
vec3 beads(vec2 P, float n, float seed){ vec2 g=P*n, id=floor(g), f=fract(g)-.5; float k=h21(id+seed), k2=h21(id*1.7+seed+3.); vec2 o=(vec2(k,k2)-.5)*.62; float s=mix(.12,.28,k2*k2)*step(.42,h21(id+seed+9.)); vec2 e=(f-o)*vec2(1.,.86); float d=length(e); return vec3(e/max(s,.001),smoothstep(s,s*.72,d)*step(.001,s)); }
vec3 outside(sampler2D t, vec3 garage, vec2 w, vec2 p){ vec2 d=w-uVp.xy; vec3 c=garage*uGate.z; float a=1.7778;
  if(uGate.z<.99&&uGate.y<3.){ vec2 k=uVp.xy+d*pow(.04/uGate.y,.55); float gg=smoothstep(.55,1.,textureLod(tGlass,k,3.).r); vec3 far=mix(vec3(.115,.12,.115),min(textureLod(t,k,2.5).rgb,vec3(.34)),gg*gg); float l=max(far.r,max(far.g,far.b)); vec2 e=vec2(d.x*a,d.y-uGate.y*.62); float open=uGate.x*uGate.x, wall=exp(-length(e*vec2(.75,1.))/(.10+uGate.y*1.5)), under=smoothstep(0.,.02,e.y)*exp(-abs(e.x)/(uGate.y*1.9+max(e.y,0.)*1.1+.01)*1.3)*exp(-max(e.y,0.)*7.);
    far*=1.-smoothstep(.42,.75,l); c+=(1.-uGate.z)*(far*vec3(.30,.34,.42)*.55+far*vec3(1.,.74,.48)*open*(wall*1.5+under*2.6)+vec3(.50,.33,.18)*open*under*.10); }
  vec2 b=vec2(abs(d.x*a),d.y*1.); float H=uGate.y, base=H*.62, top=base-uGate.x*H*1.62; float in1=smoothstep(.004,-.004,b.x-H*1.7)*smoothstep(.004,-.004,b.y-base)*smoothstep(-.004,.004,b.y-top)*step(.004,uGate.x);
  if(uGate.y>3.) in1=1.; vec3 n=vec3(0.);
  if(in1>.0){ n=night(d); if(uGate.w>.01){ vec2 P=p*vec2(a,1.); vec3 x=beads(P,34.,1.), y=beads(P+.37,54.,7.); vec3 z=x.z>.0?x:y; if(z.z>.0){ float r=length(z.xy); vec3 in2=night(vec2(d.x*.5-z.x*.16,-d.y*.3+z.y*.15-.06)); in2=in2*(1.15-.55*r)+vec3(.85,.92,1.)*.10*smoothstep(.42,.0,length(z.xy+vec2(.3,.42))); n=mix(n,in2,z.z*uGate.w*.88); } } }
  else { vec2 o=vec2(max(b.x-H*1.7,0.),max(b.y-base,max(top-b.y,0.))); c+=vec3(.62,.42,.24)*exp(-length(o)/(.006+H*.10))*.34*uGate.x; }
  return mix(c,n,in1); }
vec3 cabin(sampler2D t, vec2 q){ q+=uSeat; float near=smoothstep(.40,1.05,q.y)+.8*smoothstep(.22,.55,abs(q.x-.5))*smoothstep(.12,.5,q.y); vec2 p=clamp(q-uNear*(near-.35),.001,.999); vec3 c=texture(t,p).rgb, raw=c; c=uAlive>.5?alive(c,p):c; if(uTrip>.5&&p.y<.62){ float gl=textureLod(tGlass,p,0.).r; float band=0.; if(uRoad.w>.0){ float y=fract(uRoad.w)*1.5-.2; band=exp(-pow((p.y-y-abs(p.x-.5)*.25)*5.,2.)); } vec3 inn=c*(1.+vec3(1.,.72,.42)*band*.95*max(1.-1.2*dot(c,vec3(.33)),0.)); c=mix(inn,outside(t,raw,q+uNear*2.4,p),gl); } else if(uTrip>.5&&uRoad.w>.0){ float y=fract(uRoad.w)*1.5-.2; c*=1.+vec3(1.,.72,.42)*exp(-pow((p.y-y-abs(p.x-.5)*.25)*5.,2.))*.95*max(1.-1.2*dot(c,vec3(.33)),0.); } return uUp>.004?mix(vec3(.043,.071,.125),c,smoothstep(1.,.86,q.y)):c; }
vec3 pic(sampler2D t, sampler2D k, vec3 S, float has, vec2 uv){ vec2 e=smoothstep(vec2(0.),vec2(.04,.06),uv)*smoothstep(vec2(1.),vec2(.96,.94),uv); vec3 c=texture(t,uv).rgb; if(has>.5){ float m=texture(k,uv).r, x=uv.x+(uv.y-.5)*.16; c=gleam(dye(c,m,S,x),m,x); } return c*mix(1.,e.x*e.y,uEdge); }
void main(){ vec2 V=v-vec2(0.,uUp);
  if(uIn!=0.){
    vec2 q=V*vec2(.5,-.5), f=uIn<0.?uFitB:uFit, g=uIn<0.?uFit:uFitB; float t=uIn>1.5?1.:(uIn<0.?1.-uT:uT), m=(1.-uHard)*4.*t*(1.-t);
    float w=mix(.0105,.030,t), r=fract(V.x*.5/w)-.5, near=1.-abs(V.y); vec3 c=vec3(0.); float mixed=smoothstep(.36,.64,t+(r*.12)*(1.-uHard));
    float go=mix(1.,.34,t*t*(1.-uHard)), sit=mix(1.,.76,(1.-t)*(1.-t)*(1.-uHard));
    if(uIn>1.5) c=cabin(tB,q*g+.5);
    else { for(int i=0;i<5;i++){ vec2 s=vec2((r*(1.1+float(i)*.45)+(float(i)-2.)*.05)*.085*m*m,(float(i)-2.)*.010*m);
        vec3 O=mixed<1.?((uIn<0.)?pic(tB,tMB,uSB,uHasB,vec2(.5,.45)+((q+s)*f+vec2(0.,.05))*go):pic(tA,tMA,uSA,uHasA,vec2(.5,.45)+((q+s)*f+vec2(0.,.05))*go)):vec3(0.);
        vec3 C=mixed>0.?((uIn<0.)?cabin(tA,(q+s)*g*sit+.5):cabin(tB,(q+s)*g*sit+.5)):vec3(0.); c+=mix(O,C,mixed); } c/=5.;
      c*=1.-.35*m*m; c+=vec3(1.,.80,.54)*(.10+.26*pow(.5+.5*cos(r*6.283),3.))*pow(m,2.5)*(.55+.45*near); }
    c+=(hash(gl_FragCoord.xy+fract(uTime)*91.)-.5)/170.; o=vec4(c*uFade,1.); return; }
  vec2 uv=(V*uFit)*vec2(.5,-.5)+.5; float k=uDir>0.?uv.x:1.-uv.x; float lean=(uv.y-.5)*.16; float x=k+lean;
  float at=mix(-.35,1.35,uT); float d=x-at; float run=step(.0001,uT)*step(uT,.9999);
  float slide=(1.-uT)*uT*4.; vec2 ub=(V*uFitB)*vec2(.5,-.5)+.5; k=V.x*.5+.5; k=uDir>0.?k:1.-k; d=k+lean-at; vec2 a=uv+vec2(uDir*.05*uT,0.), b=ub-vec2(uDir*.05*(1.-uT),0.);
  float rib=(fract(V.x*75.)-.5)*.010*exp(-d*d*90.)*run; a.x+=rib; b.x+=rib;
  vec3 A=pic(tA,tMA,uSA,uHasA,a), B=pic(tB,tMB,uSB,uHasB,b); float side=smoothstep(.012,-.012,d);
  A*=mix(1.,smoothstep(.0,.42,d)*.9+.1,run); B*=mix(1.,smoothstep(-.02,-.55,d)*.75+.25,run*(1.-smoothstep(.8,1.,uT)));
  vec3 c=mix(A,B,uT>=.9999?1.:(uT<=.0001?0.:side)); float l=dot(mix(A,B,side),vec3(.33));
  c=hour(c,V);
  if(uBlink>.002){ vec2 q=ub*vec2(1920.,1080.); float g=exp(-dbox(q,uL)/46.)+exp(-dbox(q,uR)/46.), far=exp(-dbox(q,uL)/260.)+exp(-dbox(q,uR)/260.); c=c*(1.+uBlink*(.10+far*.8+g*1.1))+vec3(.72,.84,1.)*uBlink*(g*.34+far*.05); }
  c+=(vec3(.92,.96,1.)*exp(-abs(d)*230.)*.9+vec3(.55,.66,.8)*exp(-abs(d)*16.)*(.05+l*1.3))*slide*run*smoothstep(.0,.2,uv.y)*smoothstep(1.,.75,uv.y);
  c+=(hash(gl_FragCoord.xy+fract(uTime)*91.)-.5)/170.; o=vec4(c*uFade,1.);
}`;

export function makeGL(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) return null;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const prog = (fs) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); } return { p, u }; };
  const film = makeFilm(gl, prog), tower = prog(TOWER), hall = prog(HALL), turn = prog(TURN);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const setup = (target) => { gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (aniso) gl.texParameterf(target, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4); };
  const get = async (src, left = 3) => { try { const r = await fetch(src); if (r.status === 404) throw Object.assign(new Error('missing ' + src), { gone: true }); if (!r.ok) throw new Error(r.status + ' ' + src); return await r.blob(); } catch (e) { if (e.gone || !left) throw e; await new Promise((w) => setTimeout(w, 400 * (4 - left))); return get(src, left - 1); } };
  const bitmap = async (src, more) => createImageBitmap(await get(src), { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none', ...more });
  const tex = (img) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); setup(gl.TEXTURE_2D); return t; };
  const mask = (img) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + 9); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, img); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); for (const [k, w] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, w); return t; };      // one channel: where the paint is
  const array = (imgs) => { const t = gl.createTexture(), w = imgs[0].width, h = imgs[0].height; gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA8, w, h, imgs.length); imgs.forEach((m, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, w, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, m)); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); setup(gl.TEXTURE_2D_ARRAY); return t; };
  const bind = (P, name, unit, t, kind = gl.TEXTURE_2D) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(kind, t); gl.uniform1i(P.u[name], unit); };
  return { gl, prog, film, tower, hall, turn, bitmap, tex, mask, array, bind, draw: () => gl.drawArrays(gl.TRIANGLES, 0, 3) };
}
