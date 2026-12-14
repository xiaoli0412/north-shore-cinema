const trails=[];let lastTrail=0;
function wipeTrail(){trails.length=0;refreshTrail()}
function stampTrail(x,z,yaw,pan){
 let shift=pan*.74;trails.push([x+shift*Math.cos(yaw),z-shift*Math.sin(yaw),yaw+(pan>0?.074:-.074),sec]);
 if(trails.length>168)trails.shift();refreshTrail()
}
function refreshTrail(){
 let c=trailC;lastTrail=sec;c.clearRect(0,0,trailCanvas.width,trailCanvas.height);
 while(trails.length&&storm.trackOpacity(trails[0][3],sec)<.002)trails.shift();
 for(let [x,z,y,when] of trails){
 c.save();c.translate((x+12)*39.3846,(z+8)*36.5714);c.rotate(-y);c.scale(.62,.65);
 let fade=storm.trackOpacity(when,sec);c.globalAlpha=fade;c.fillStyle='#747474';c.beginPath();c.ellipse(0,.38,4.53,9.71,0,0,TAU);c.fill();c.fillStyle='#fafafa';c.beginPath();c.ellipse(0,-4.74,3.62,3.37,0,0,TAU);c.ellipse(0,3.92,3.87,5.6,0,0,TAU);c.fill();c.fillStyle='#808080';for(let i=0;i<3;i++)c.fillRect(-3.5,2+2.07*i,7,.58);c.restore()}
 trailMap.needsUpdate=true
}

// Sandy berms hold winter-dry lyme grass and short, tucked fescue. 
// Each blade is curved in 3D; the root remains fixed as the snow-bearing breeze rises.
{
 const verts=[],rgba=[],phase=[];
 let rng=0xa17ce;function R(){return (rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296}
 function clump(cx,z,r,tall,lean){
 let base=ground(cx,z);if(houseCourt(cx,z)||onPier(cx,z)||base<-.54||Math.abs(cx-axis(z))<1.83||withinHero(cx,z,.12))return;occlude(cx,z,r*.97,r*.74);
 let count=17+Math.floor(R()*30);
 for(let k=0;k<count;k++){
 let theta=TAU*R(),hh=r*(.59+.72*R())*(tall?1.161:.752),spread=r*R(),xz=Math.cos(theta),zz=Math.sin(theta);
 let x=cx+xz*spread*.63,d=z+zz*spread*.66,y=ground(x,d)-.032,wide=(tall?.00487:.0032)*(.59+R()),sway=hh*(.28+R()*.67);
 let hue=R(),cold=R(),tone=(tall?.84:.77)+.31*R(),fray=hh*(.23+.54*R()),points=[];
 for(let j=0;j<=4;j++){
 let t=j*.25,bend=t*t,reach=hh*t*(1.24-.324*t)-fray*bend*bend,dx=x+xz*sway*t+lean*bend*.83*hh;
 let dz=-d-zz*sway*t+.167*bend*hh,th=theta+.61*t,width=(1.03-t*t)*wide;
 for(let k of [-1,1]){
 points.push([dx+k*Math.cos(th)*width,y+reach,dz+k*Math.sin(th)*width,t])
 }}
 for(let j=0;j<4;j++)for(let id of [0,1,2,2,1,3]){
 let [x1,y1,z1,t]=points[2*j+id],sun=(.47+.51*t)*tone,crown=sm(t,.72,1)*cold**4;
 verts.push(x1,y1,z1);rgba.push(.477*sun+.085*hue,.414*sun+.094*hue,.293*sun+.099*hue,crown);phase.push(t*t*hh,theta)
 }}
 }
 for(let v of [[-2.48,3.93,.22,1,.77],[-2.89,4.34,.156,1,.63],[-2.32,4.02,.152,0,.62],[2.61,4.83,.255,1,.56],[2.64,5.26,.21,1,.74],[2.34,4.86,.145,0,.62],[-2.63,7.65,.222,1,.85]])clump(...v);
 for(let j=0;j<117;j++){
 let z=R()*106-6,side=R()<.39?-1:1,x=axis(z)+side*(2.26+R()**2*4.18);
 if(z>0&&z<3.9)continue;
 let N=1+R()*4;for(let a=0;a<N;a++)clump(x+R()*.68-.34,z+.96*R()-.48,.108+.182*R(),R()>.48,.41+R()*.53)
 }
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('tone',new T.Float32BufferAttribute(rgba,4));g.setAttribute('bend',new T.Float32BufferAttribute(phase,2));
 let mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{t:timeU,wind:windU,dense:densityU,...meteor},vertexShader:`
 uniform float t,wind;attribute vec4 tone;attribute vec2 bend;varying vec4 tint;varying vec3 P;
 void main(){P=position;P.x+=bend.x*(wind*.298+.034*sin(t*2.3+P.x*.72+P.z*.86)+.016*sin(bend.y*1.03+2.92*t));P.y-=bend.x*wind*.117;tint=tone;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
 fragmentShader:shared+`varying vec3 P;varying vec4 tint;void main(){vec3 col=mix(tint.rgb,vec3(.646,.697,.75),tint.w*.742);gl_FragColor=vec4(air(col,distance(P,cameraPosition),P.y),1.);}`});
 mesh(g,mat);
 // Scattered dark basalt shingle embedded in the tyre grooves, batched as one mesh.
 let geometry=new T.IcosahedronGeometry(1,0),m=pebble.clone();m.uniforms.t=timeU;m.uniforms.wind=windU;Object.assign(m.uniforms,meteor,{dense:densityU});
 m.vertexShader=m.vertexShader.replace('modelMatrix*vec4(position','modelMatrix*instanceMatrix*vec4(position').replace('normalMatrix*normal','normalMatrix*mat3(instanceMatrix)*(normal/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz)))');
 m.fragmentShader=m.fragmentShader.replace("mix(dark,cap,ice)","mix(dark,cap,ice*.089)");
 let inst=new T.InstancedMesh(geometry,m,7350),tmp=new T.Object3D(),total=0;
 for(let i=0;i<7350;i++){
 let z=R()*107.3-5.7,sign=R()<.5?-1:1,x=axis(z)+sign*(R()<.74?.815+(R()-.5)*.37:.89+R()**2*2.929);
 let y=ground(x,z),r=(.0058+.0219*R()**3.93)*(Math.abs(x-axis(z))>1.5?1.91:1.);
 if(y<-.97)continue;tmp.position.set(x,y-(.21+.31*hash(i,378))*r,-z);tmp.rotation.set(R()*.74,R()*6,R()*.47);
 tmp.scale.set(r*(1.22+.5*R()),r*(.36+.24*R()),r*(.64+.512*R()));tmp.updateMatrix();inst.setMatrixAt(total++,tmp.matrix);occlude(x,z,r*2.48,r*2.226)
 }
 inst.count=total;inst.frustumCulled=false;scene.add(inst);aoMap.needsUpdate=true
}
