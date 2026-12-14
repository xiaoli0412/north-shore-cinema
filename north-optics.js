/* North Shore optics / original display-RGB looks. No proprietary LUT, brand emulation or dependency.
   Three.js r147; standard perspective depth; all input shaders already write display RGB.
   Native scene is drawn once. Keep zero exposure + zero aperture for exact Natural bypass. */
(function(global){
'use strict';
const vs = `
varying vec2 vUv;
void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}
`;
const fs = `
uniform sampler2D tScene,tDepth;
uniform vec2 px,clipPlanes;
uniform float lensScale,focusM,ev,strength;
uniform int mode;
varying vec2 vUv;
const vec3 L=vec3(.2126,.7152,.0722);
float Y(vec3 p){return dot(p,L);}
float grain(vec2 xy){
 vec3 q=fract(vec3(xy.xyx)*vec3(.1031,.11369,.13787));
 q+=dot(q,q.yzx+19.19);
 return fract((q.x+q.y)*q.z)-.5;
}
float depthM(vec2 uv){
 float d=texture2D(tDepth,uv).r;
 return clipPlanes.x*clipPlanes.y / max(clipPlanes.x, mix(clipPlanes.y,clipPlanes.x,d));
}
vec3 focused(vec2 uv,vec3 center) {
 if(lensScale<=0.)return center;
 float z=depthM(uv);
 float coc=lensScale*(1.-focusM/z);
 float rad=min(abs(coc),min(12.,.0046/px.x));
 if(rad<.52)return center;
 // Two interleaved spiral rings, depth rejection at the silhouette; not ray-traced.
 vec2 dir=vec2(.92388,.38268);
 vec3 sum=center*center;float wsum=1.;
 for(int i=0;i<16;i++){
  float r=sqrt((float(i)+.5)*.0625);
  vec2 st=uv+dir*px*(rad*r);
  float q=depthM(st);
  float rel=(q-z)/max(.01,z);
  float w=(1.-smoothstep(.016,.19,-rel))*(1.-.28*r*r);
  if(coc<0.)w*=1.-.83*smoothstep(.09,.64,rel);
  vec3 a=texture2D(tScene,st).rgb;
  sum+=a*a*w;wsum+=w;
  dir=mat2(-.737369,.67549,-.67549,-.737369)*dir;
 }
 return mix(center,sqrt(max(sum/wsum,vec3(0.))),smoothstep(.52,1.48,rad));
}
vec3 exposeRGB(vec3 c) {
 if(abs(ev)<.0001)return c;
 vec3 lin=mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(vec3(.04045),c));
 float gain=exp2(ev);
 lin*=gain;
 if(gain>1.){
  // Continuous, slope-matched shoulder through display white. No detail is recovered past clipping.
  float toe=.64;
  vec3 h=max(lin-toe,vec3(0.));
  lin=min(lin,vec3(toe))+h/(1.+h*((gain-1.)/((1.-toe)*(gain-toe))));
 }
 return mix(lin*12.92,1.055*pow(max(lin,vec3(0.)),vec3(1./2.4))-.055,step(vec3(.0031308),lin));
}
vec3 profile(vec3 c,vec2 uv){
 if(mode==0)return c;
 float l=Y(c),sh=1.-smoothstep(.16,.65,l),hi=smoothstep(.44,.86,l);
 float protect=1.-smoothstep(.83,.998,l);
 float body=smoothstep(.0,.16,l)*protect;
 vec3 chroma=c-l,ans=c;
 vec2 p=2.*uv-1.; float radius=dot(p,p)*.5;
 if(mode==1){
  // N / neutral negative: retain natural chromaticity; shallow shadow lift, quiet whites.
  float a=l+(.010+.026*sh+.018*hi)*body;
  ans=vec3(a)+chroma*.941+vec3(.002,.001,-.002)*body;
 }else if(mode==2){
  // F / documentary: quieter greens and blues, fuller dark midtones, restrained sun and snow.
  float a=l+.013*(1.-smoothstep(0.,.13,l))+body*(.019*hi-.052*sh-.009);
  float amber=smoothstep(.016,.18,c.r-c.b);
  ans=vec3(a)+chroma*(.722+.113*amber);
  ans+=body*(vec3(-.014,.008,.012)*sh+vec3(.013,.006,-.011)*hi+vec3(-.004,.001,.002));
  ans*=1.-.039*radius*radius*protect;
 }else{
  // Daylight compact: softly rolled toe, split response only in the working range.
  float a=l+.018*(1.-smoothstep(0.,.18,l))+body*(.012-.028*sh+.031*hi);
  ans=vec3(a)+chroma*(1.063-.073*hi);
  ans+=body*(vec3(-.011,.002,.021)*sh+vec3(.030,.010,-.027)*hi);
  // A restrained diffusion halo confined to high-luminance features.
  vec2 d=px*clamp(.00255/px.x,2.,6.);
  vec3 b=.25*(texture2D(tScene,uv+d).rgb+texture2D(tScene,uv-d).rgb+
      texture2D(tScene,uv+vec2(d.x,-d.y)).rgb+texture2D(tScene,uv-vec2(d.x,-d.y)).rgb);
  ans+=vec3(1.,.97,.91)*smoothstep(.78,.99,Y(b))*max(0.,Y(b)-l)*.112*protect;
  ans*=1.-.117*radius*radius*(.37+.63*protect);
 }
 if(mode>1){
  // Locked to the final pixel grid, independent of time: no shimmer or random export shift.
  vec2 f=floor(gl_FragCoord.xy);
  float n=grain(f)+grain(f+vec2(16.,73.));
  float amount=(mode==3?.0145:.0073)*(.68+.42*sh)*protect;
  ans+=n*amount*strength;
  if(mode==3)ans+=vec3(.74,-.24,-.70)*grain(floor(f*.5)+73.)*.004*protect*strength;
 }
 return mix(c,ans,strength);
}
void main(){
 vec3 original=texture2D(tScene,vUv).rgb;
 vec3 c=exposeRGB(focused(vUv,original));
 gl_FragColor=vec4(clamp(profile(c,vUv),0.,1.),1.);
}
`;
global.createShoreOptics=function(opts){
 const {THREE:T,renderer:r,scene,camera}=opts;
 const canDepth=!!(r.capabilities.isWebGL2 || (r.extensions&&r.extensions.has('WEBGL_depth_texture')));
 const u={tScene:{value:null},tDepth:{value:null},px:{value:new T.Vector2(1,1)},clipPlanes:{value:new T.Vector2(.1,500)},
 lensScale:{value:0},focusM:{value:10},mode:{value:0},ev:{value:0},strength:{value:1}};
 const m=new T.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:fs,depthWrite:false,depthTest:false,
  blending:T.NoBlending,toneMapped:false,transparent:false});
 const screen=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,0,1),g=new T.PlaneGeometry(2,2),quad=new T.Mesh(g,m);
 quad.frustumCulled=false;screen.add(quad);let target=null;
 const clip=(a,b,c)=>Math.max(b,Math.min(c,a));
 function release(){if(target){target.dispose();target=null;}u.tScene.value=u.tDepth.value=null;}
 function render(o={}){
  const w=Math.max(1,o.width|0),h=Math.max(1,o.height|0);
  const mode=({nikon:1,fuji:2,ccd:3})[o.profile]||0;
  const ev=clip(+o.exposure||0,-3,3),strength=clip(Number.isFinite(o.strength)?o.strength:1,0,1);
  const aperture=+o.aperture>0&&o.photo&&canDepth&&camera.isPerspectiveCamera ?clip(o.aperture,1.2,22):0;
  if((!mode||!strength)&&!ev&&!aperture){r.render(scene,camera);return;}
  if(!target){
   target=new T.WebGLRenderTarget(w,h,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true,stencilBuffer:false,generateMipmaps:false});
   if(canDepth){
    const depth=new T.DepthTexture(w,h,r.capabilities.isWebGL2?T.UnsignedIntType:T.UnsignedShortType);
    depth.minFilter=depth.magFilter=T.NearestFilter;depth.generateMipmaps=false;
    target.depthTexture=depth;
   }
   target.texture.generateMipmaps=false;
   target.texture.name='Shore display RGB';
  }else if(target.width!==w||target.height!==h){
   target.setSize(w,h);
  }
  const prev=r.getRenderTarget();
  try{r.setRenderTarget(target);if(!r.autoClear)r.clear(true,true,true);r.render(scene,camera);}
  finally{r.setRenderTarget(prev);}
  u.tScene.value=target.texture;
  u.tDepth.value=target.depthTexture||target.texture;
  u.mode.value=mode;u.ev.value=ev;u.strength.value=strength;
  u.clipPlanes.value.set(camera.near,camera.far);u.px.value.set(1/w,1/h);
  const f=clip((o.focalLength||camera.getFocalLength())*(camera.zoom||1),5,400);
  const s=clip(+o.focusDistance||10,Math.max(camera.near,.001*f+.01),camera.far);
  u.focusM.value=s;
  u.lensScale.value=aperture ? .5*w*f*f/(36*aperture*Math.max(10,1000*s-f)):0;
  r.render(screen,cam);
 }
 return {render,dispose(){release();m.dispose();g.dispose();},release,canDepth};
};
})(typeof window!=='undefined'?window:globalThis);

