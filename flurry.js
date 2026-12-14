// Saltation: sample this exact terrain under every low-moving grain, not a billboard.
const bankGrit=(()=>{
 const w=164,h=744,bytes=new Uint8Array(w*h*4);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){let a=29*(i+.5)/w-14,b=116*(j+.5)/h-9,alt=ground(a,b);
 let k=4*(j*w+i);bytes[k]=Math.round(255*clamp((alt+1.25)/8.2));bytes[k+1]=alt>-.92?255:0;bytes[k+3]=255}
 let heightfield=new T.DataTexture(bytes,w,h,T.RGBAFormat);heightfield.magFilter=heightfield.minFilter=T.LinearFilter;heightfield.needsUpdate=true;
 let g=new T.BufferGeometry(),pts=new Float32Array(3*31200);for(let i=0;i<pts.length;i++)pts[i]=rand();
 g.setAttribute("position",new T.BufferAttribute(pts,3));
 let m=new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,uniforms:{t:timeU,focal,drift,heightfield:{value:heightfield},...meteor},
 vertexShader:`uniform float t,focal,nearU,drift,travelZ;uniform sampler2D heightfield;
 varying float alpha,theta;
 void main(){vec3 s=position;
 vec2 st=fract(s.xz+vec2(drift*(.63+.33*s.y)/29.,travelZ*(.48+.28*s.y)/116.));
 vec2 p=st*vec2(29.,116.)-vec2(14.,9.);
 vec2 gh=texture2D(heightfield,st).rg;
 float skip=abs(sin(t*(3.71+s.z*4.61)+s.y*121.));
 float y=gh.r*8.2-1.25+.014+skip*(.029+.36*s.y*s.y*s.y);
 vec4 mv=viewMatrix*vec4(p.x,y,-p.y,1.);
 float z=max(.18,-mv.z),height=clamp((.006+.012*s.z)*focal/z,1.14,17.);
 float q=smoothstep(.01,.09,min(st.x,1.-st.x))*smoothstep(.015,.086,min(st.y,1.-st.y));
 float slips=.55+.45*sin(.63*p.x+.96*p.y+4.*s.y-1.65*t);
 alpha=q*gh.g*nearU*skip*(.21+.351*slips)*smoothstep(.84,2.,z)*(1.-smoothstep(18.,32.,z));
 vec3 v=mat3(viewMatrix)*vec3(1.,.014,.164);
 theta=atan(-v.y,v.x);gl_PointSize=height;gl_Position=projectionMatrix*mv;}`,
 fragmentShader:`varying float alpha,theta;void main(){vec2 q=gl_PointCoord-.5;vec2 a=vec2(cos(theta),sin(theta));float d=length(vec2(dot(a,q),dot(q,vec2(-a.y,a.x))*3.1));float op=alpha*(1.-smoothstep(.06,.493,d));if(op<.003)discard;gl_FragColor=vec4(.877,.907,.942,op);}`});
 let obj=new T.Points(g,m);obj.frustumCulled=false;obj.renderOrder=2;scene.add(obj);return obj
})();
function weatherAt(t){
 squall=storm.update({t,photo});
 let w=squall;
 frontU.value=w.front;nearU.value=w.drift;fogE.value=w.extinction;
 windU.value=clamp(.094+w.pressure*.757+.031*Math.sin(.44*t)+.109*w.drift);
 densityU.value=w.density;flowU.value=w.travel;travelZ.value=w.travelZ-.368*t;
 // Sheltered verge: remove mean coastal flow, retain the integrated surge and eddies.
 drift.value=w.travel-2.23*t;windVelocity.value.set(w.windX-2.23,w.windZ-.368);fall.value=t+.012*Math.sin(1.19*t);
 bankGrit.visible=w.drift>.071;timeU.value=t;
 if(audio){
 let {a,g,f,bass,air}=audio,now=a.currentTime;
 g.gain.setTargetAtTime(mute?0:.041+.194*w.windAudio,now,.182);
 f.frequency.setTargetAtTime(316+721*w.airAudio,now,.119);
 bass.gain.setTargetAtTime(mute?0:.225*w.rumble,now,.184);
 air.gain.setTargetAtTime(mute?0:.031*w.airAudio,now,.249)
 }
 return w.front
}
function sidebands(a,src){
 let bass=a.createGain(),rumble=a.createBiquadFilter(),air=a.createGain(),whisper=a.createBiquadFilter();
 bass.gain.value=air.gain.value=0;rumble.type='lowpass';rumble.frequency.value=147;rumble.Q.value=.672;whisper.type='bandpass';whisper.frequency.value=1745;whisper.Q.value=.916;
 src.connect(rumble).connect(bass).connect(a.destination);src.connect(whisper).connect(air).connect(a.destination);return {bass,air}
}