// Snow is rendered in world space. A lens near 24 mm focuses at the near bend;
// the closest clumps are broad and faint, not white disks or emissive sprites.
const field=[],focal={value:1270},drift={value:0};
for(let [count,side,depth,height,diam,base] of [[52800,114,86,58,.020,.54],[29200,49,36,29,.019,.77],[11250,22,15.2,13.6,.0175,.95],[1940,10,6.7,7.1,.0149,.96],[209,4.4,2.9,3.7,.0128,.55]]){
 let geo=new T.BufferGeometry(),p=new Float32Array(count*3),b=new Float32Array(count*3);
 for(let i=0;i<count*3;i++){p[i]=rand();b[i]=rand()}
 geo.setAttribute('position',new T.BufferAttribute(p,3));geo.setAttribute('salt',new T.BufferAttribute(b,3));
 let m=new T.ShaderMaterial({uniforms:{t:timeU,wind:windU,dense:densityU,...meteor,span:{value:V(side,height,depth)},diam:{value:diam},base:{value:base},focal,drift},
 vertexShader:`
 uniform vec3 span;uniform vec2 windVelocity;uniform float fall,frontU,nearU,travelZ;uniform float diam,base,focal,t,wind,drift,dense;
 attribute vec3 salt;varying vec4 flake;varying vec3 shape;
 void main(){
 float seed=fract(position.x*83.41+salt.y*19.04);
 float freq=.696+salt.z*1.46+.19*seed,phase=position.y*114.3+freq*t;
 float bulk=salt.x*salt.x;
 float speed=.442+salt.y*.539+.181*bulk+.062*seed;
 float wake=sin(.746*t+5.1*position.z+position.x*2.17);
 float catchment=.516+.212*salt.x-.121*salt.y+.081*seed;
 float eddy=.082+.155*salt.y+.11*nearU;
 float dx=drift*catchment+eddy*sin(phase)+.11*wake+.098*sin(1.68*t+salt.x*45.)+.063*cos(1.38*phase+salt.y*8.);
 float dy=-fall*speed+.114*sin(.772*phase+salt.y*13.)+.097*nearU*sin(4.2*t+salt.x*6.3);
 float dz=travelZ*(.63+.32*salt.z)+.194*sin(.69*phase+salt.x*9.)+.045*cos(.22*phase+1.31*t);
 vec3 anchor=vec3(cameraPosition.x,cameraPosition.y,cameraPosition.z);
 vec3 gap=mod(position*span+vec3(dx,dy,dz)-anchor+.5*span,span)-.5*span;
 vec3 point=gap+anchor;
 vec4 mv=viewMatrix*vec4(point,1.);float z=-mv.z;
 float f=focal/max(.22,z),size=diam*f*(.391+.703*bulk+.79*bulk*bulk*bulk)*(.81+.247*abs(sin(phase*1.62)));
 float blur=clamp((1./max(.08,z)-.246)*14.15,0.,48.);
 vec3 vel=mat3(viewMatrix)*vec3(windVelocity.x*catchment+eddy*freq*cos(phase)+.222*cos(1.68*t+salt.x*45.),-speed+.101*freq*cos(.772*phase+salt.y*13.),windVelocity.y*(.63+.32*salt.z)+.134*freq*cos(.69*phase+salt.x*9.));
 float streak=clamp(length(vel.xy)*f*(.0057-.00146*frontU),0.,29.);
 float width=max(1.03,size+blur),full=min(89.,width+streak);
 gl_PointSize=full;
 float area=smoothstep(.24,.76,z)*(1.-smoothstep(.341,.498,length(gap.xz/span.xz)));
 float ground=smoothstep(-.22,.067,point.y+smoothstep(3.1,13.,-point.x)*2.4);float alpha=base*area*ground*(.67+.33*salt.y)*(.99-.45*frontU*salt.z);
 alpha*=smoothstep(seed-.105,seed+.105,.631*clamp(dense,.714,1.73));alpha*=size/(size+blur*.87+.23);alpha*=.77+.23*abs(sin(.63*phase+salt.y*49.));
 flake=vec4(normalize(vec2(vel.x,-vel.y)),streak/full,alpha);shape=vec3(phase,blur/width,salt.z);
 gl_Position=projectionMatrix*mv;
 }`,
 fragmentShader:`varying vec4 flake;varying vec3 shape;
 void main(){
 vec2 p=gl_PointCoord-.5;vec2 axis=flake.xy;
 float along=dot(p,axis),crosswise=dot(p,vec2(axis.y,-axis.x));
 p=vec2(crosswise,along-clamp(along,-.41*flake.z,.41*flake.z));
 float soft=shape.y;
 float softness=clamp(soft*1.63,0.,1.);
 float spin=shape.x*.694+shape.z*21.2;
 float variant=fract(shape.z*57.713),knot=fract(shape.z*128.94);
 float stretch=mix(1.+.64*variant*(.33+.67*abs(sin(1.16*spin))),1.,softness);
 vec2 q=mat2(cos(spin),-sin(spin),sin(spin),cos(spin))*p/max(.13,1.-.92*flake.z);
 q*=vec2(stretch,1.);
 float core=length(q);
 float arm=length(q-vec2(.212-.097*variant,.266*(knot-.5)))+.109+.097*knot;
 float tail=length(q+vec2(.084+.066*knot,.112+.086*variant))+.106+.061*variant;
 float lobes=min(core,min(arm,tail));
 if(variant>.405&&softness<.94){
 float crown=length(q-vec2(.02-.13*knot,.209-.061*variant))+.059+.093*variant;
 float flap=length(q+vec2(.185*knot,.04-.174*variant))+.077;
 lobes=min(lobes,min(crown,flap));
 }
 float r=mix(lobes,core,softness);
 float rim=sin(q.x*21.+knot*23.)*cos(q.y*15.+variant*12.);
 r*=1.+(1.-softness)*(.139*rim+.081*sin(q.y*29.+q.x*6.+knot*11.));
 float contact=1.-smoothstep(.117-.11*soft,.494,r);
 float a=mix(contact,contact*contact,softness*.615)*flake.w;
 a*=1.-.22*(1.-softness)*smoothstep(.13,.39,r)*abs(rim);
 if(a<.003)discard;
 vec3 ice=mix(vec3(.773,.821,.862),vec3(.966,.973,.979),.41+.50*variant+.076*rim);
 gl_FragColor=vec4(ice,a);}`,transparent:true,depthWrite:false,depthTest:true});
 let o=new T.Points(geo,m);o.frustumCulled=false;o.renderOrder=field.length+3;scene.add(o);field.push(o)
}
