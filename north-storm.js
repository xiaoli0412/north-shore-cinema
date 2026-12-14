/* NORTH SHORE / Sea gust. Original deterministic art-direction model in metres and seconds.
   Frozen clock = frozen simulation. No frame delta, timers, DOM, network, or camera-side writes. */
(function(g){
'use strict';
const sat=x=>Math.max(0,Math.min(1,x));
function S(a,b,t){const u=sat((t-a)/(b-a));return u*u*(3-2*u);}
function A(a,b,t){const u=sat((t-a)/(b-a));return (b-a)*u*u*u*(1-u*.5)+Math.max(0,t-b);}
function B(t,a,b,c,d){return S(a,b,t)-S(c,d,t);}
function I(t,a,b,c,d){return A(a,b,t)-A(c,d,t);}
const C=-Math.log(.02);
const glsl=`
// Feed display RGB and a sky/horizon sample, not white. Apply ONCE instead of existing distance fog.
float nsTransmission(float meters,float sigma){return exp(-max(meters,0.)*max(sigma,0.));}
vec3 nsAerial(vec3 surface,vec3 horizon,float meters,float sigma){
 return mix(horizon,surface,nsTransmission(meters,sigma));
}
float nsHash(vec2 v){
 vec3 q=fract(vec3(v.xyx)*vec3(.1031,.11369,.13787));
 q+=dot(q,q.yzx+19.19);return fract((q.x+q.y)*q.z);
}
float nsNoise(vec2 q){
 vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);
 return mix(mix(nsHash(i),nsHash(i+vec2(1.,0.)),f.x),
            mix(nsHash(i+vec2(0.,1.)),nsHash(i+vec2(1.)),f.x),f.y);
}
// World-anchored spindrift. Suppress over water using a snow/land mask supplied by caller.
float nsDrift(vec2 worldXZ,float heightAGL,vec2 travelXZ,float drift,float meters){
 vec2 wind=vec2(.9864,.1644);
 vec2 p=worldXZ-travelXZ*.58;
 vec2 s=vec2(dot(p,wind),dot(p,vec2(-wind.y,wind.x)));
 float a=nsNoise(s*vec2(.19,1.19));
 float b=nsNoise(s*vec2(.42,3.84)+vec2(7.,2.18*a));
 float flute=smoothstep(.41,.86,.64*a+.36*b);
 return .43*drift*flute*exp(-max(heightAGL,0.)*3.7)
     *smoothstep(.7,4.2,meters)*(1.-smoothstep(32.,64.,meters));
}
// Optional small physical-lens accent. Return UV displacement + edge strength; pass state.wet.
// Must be zero for walking. Sample before the optics curve, never over interface text.
vec3 nsWet(vec2 uv,vec2 center,float aspect,float wet){
 vec2 p=(uv-center)*vec2(aspect,1.);p.y*=.81;
 float r=length(p)/.011;
 float bead=1.-smoothstep(.45,1.18,r);
 return wet*vec3(-p*.22*bead/vec2(aspect,1.),
  .073*bead*smoothstep(.05,.65,p.y/.011));
}
`;
const bands=Object.freeze([
 {min:.38,max:1.65,drag:.75,fall:1.34,opacity:.43},
 {min:1.65,max:4.8,drag:.82,fall:1.10,opacity:.72},
 {min:4.8,max:12.5,drag:.90,fall:.94,opacity:.77},
 {min:12.5,max:29,drag:.98,fall:.78,opacity:.64},
 {min:29,max:64,drag:1.03,fall:.68,opacity:.39}
].map(Object.freeze));
function createNorthStorm(options={}){
 let mode,delay,period,phase,last=0,series=[];
 const finite=(v,d)=>Number.isFinite(v)?v:d;
 function reset(next={}){
  options=Object.assign({},options,next||{});
  mode=['still','once','manual','cycle'].includes(options.mode)?options.mode:'once';
  delay=Math.max(0,finite(options.delay,6));period=Math.max(15,finite(options.period,47));
  phase=((finite(options.seed,707)>>>0)%997)*.006302;
  series=[];last=0;
  if(mode==='once'||mode==='cycle')series.push({time:delay,base:0});
 }
 reset();
 function epoch(t){
  let lo=0,hi=series.length;
  while(lo<hi){const mid=(lo+hi)>>1;if(series[mid].time<=t)lo=mid+1;else hi=mid;}
  if(!lo)return {age:-1,closed:0,idx:0};
  const prev=series[lo-1],dt=t-prev.time;
  const k=mode==='cycle'?Math.floor(dt/period):0;
  return {age:dt-k*period,closed:prev.base+k,idx:lo};
 }
 function trigger(t=last){
  t=Math.max(0,finite(t,last));const e=epoch(t);
  if(mode==='still'||(e.age>=0&&e.age<12))return false;
  series.length=e.idx;series.push({time:t,base:e.closed+(e.age>=0?1:0)});last=t;return true;
 }
 const integral=(t,w,p)=>(Math.cos(p)-Math.cos(t*w+p))/w;
 function settled(t,e){
  if(mode==='still')return 0;
  // mm of modeled deposition. Re-distribution and visual opacity are intentionally decoupled.
  return .019*t+.002*integral(t,.231,phase)+.013*(I(e.age,1.5,3.75,5.9,10.4)+e.closed*5.525);
 }
 function sample(t,photo=false){
  t=Math.max(0,finite(t,0));
  const fixed=mode==='still',e=epoch(t),a=e.age,n=e.closed;
  const pressure=B(a,.03,2.14,4.4,8.7);
  const swell=B(a,.86,1.65,2.20,3.16);
  const tail=B(a,4.16,4.9,5.33,6.5);
  const front=B(a,1.06,3.34,5.36,11.8);
  const windPulse=6.26*pressure+1.23*swell+1.01*tail;
  const surge=6.26*(I(a,.03,2.14,4.4,8.7)+n*5.465)+1.23*(I(a,.86,1.65,2.20,3.16)+n*1.425)+1.01*(I(a,4.16,4.9,5.33,6.5)+n*1.385);
  const windX=fixed?0:2.77+.43*Math.sin(.73*t+phase)+.23*Math.sin(1.413*t+.62)+windPulse;
  const windZ=fixed?0:.49+.17*Math.sin(.51*t+phase+.73)+.164*windPulse;
  const travel=fixed?0:2.77*t+.43*integral(t,.73,phase)+.23*integral(t,1.413,.62)+surge;
  const travelZ=fixed?0:.49*t+.17*integral(t,.51,phase+.73)+.164*surge;
  const wind=Math.hypot(windX,windZ);
  const fallRate=fixed?0:.019+.002*Math.sin(.231*t+phase)+.013*B(a,1.5,3.75,5.9,10.4);
  const drift=fixed?0:sat(.021+.022*(wind-2)+.73*B(a,.68,2.81,5.07,8.81)+.075*tail);
  const extinction=.0074+(C/128-.0074)*front;
  const wet=photo?.61*B(a,3.61,3.72,3.84,5.01):0;
  const wetX=.741+.026*Math.sin(phase+e.closed*2.71),wetY=.715-.008*S(3.7,5.05,a);
  return {wind,windX,windZ,travel,travelZ,front,drift,pressure,
   visibility:C/extinction,extinction,fallRate,deposition:settled(t,e),wet,wetX,wetY,
   density:fixed?0:1+.43*front+.09*pressure+.048*Math.sin(.37*t+phase),
   windAudio:fixed?0:sat(.142+.051*(wind-2)+.28*B(a,.0,1.97,4.82,9.38)),
   airAudio:fixed?0:sat(.058+.61*drift+.164*front),
   rumble:fixed?0:sat(.027+.68*B(a,.35,2.53,5.37,9.4)+.098*tail),
   age:a,active:a>=0&&a<12,canTrigger:mode!=='still'&&!(a>=0&&a<12)};
 }
 function trackOpacity(created,now=last){
  const birth=Math.max(0,finite(created,0));now=Math.max(0,finite(now,last));
  if(now<birth)return 0;
  const mm=Math.max(0,settled(now,epoch(now))-settled(birth,epoch(birth)));
  return 1-S(.06,4.2,mm);
 }
 function update(state={}){last=Math.max(0,finite(state.t,last));return sample(last,!!state.photo);}
 return {sample,update,reset,trigger,trackOpacity,bands,glsl};
}
g.createNorthStorm=createNorthStorm;
})(typeof window==='undefined'?globalThis:window);

