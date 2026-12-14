// Snowy black-grain trail boards. Their faces are painted once and fixed in scene space.
const signGroup=new T.Group();scene.add(signGroup);
function signAt(x,z,title,line,tag,dx=0){
 const g=new T.Group();g.name='Coast marker '+tag;g.position.set(x,ground(x,z),-z);g.rotation.y=dx;
 signGroup.add(g);barriers.push([x,z,.314]);occlude(x,z,.74,.39);
 function cuboid(w,h,d,y,c){
 let m=material(`void main(){vec3 dry=vec3(${c});float v=no(vec2(P.x*110.+P.z*112.,P.y*11.));dry*=.76+.153*N.y+.19*v;gl_FragColor=vec4(air(dry,distance(cameraPosition,P),P.y),1.);}`);
 let o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.y=y;g.add(o)
 }
 cuboid(.084,1.41,.086,.61,'.256,.239,.206');
 cuboid(.996,.344,.087,1.147,'.25,.257,.236');
 cuboid(1.027,.025,.11,1.323,'.79,.832,.877');
 const c=document.createElement('canvas');c.width=768;c.height=256;let d=c.getContext('2d');d.fillStyle='#243a3d';d.fillRect(0,0,c.width,c.height);d.fillStyle='#c8ad67';d.fillRect(0,0,11,256);
 d.textAlign='left';d.fillStyle='#e5e6dc';d.font='bold 66px "Microsoft YaHei UI",sans-serif';d.fillText(title,42,112);d.font='500 33px "Microsoft YaHei UI",sans-serif';d.fillStyle='#bbcac9';d.fillText(line,42,197);d.fillStyle='#e4c57b';d.font='bold 40px Consolas';d.textAlign='right';d.fillText(tag,725,85);
 let tex=new T.CanvasTexture(c);tex.anisotropy=4;
 let face=material(`uniform sampler2D paper;varying vec2 showUV;void main(){vec3 tint=texture2D(paper,showUV).rgb;float fleck=no(P.xy*149.);tint*=.726+.147*fleck;gl_FragColor=vec4(air(tint,distance(P,cameraPosition),P.y),1.);}`,{paper:{value:tex}});
 face.vertexShader='varying vec2 showUV;'+face.vertexShader.replace('void main(){','void main(){showUV=uv;');
 for(let key of [1,-1]){let o=new T.Mesh(new T.PlaneGeometry(.982,.326),face);o.position.set(0,1.148,key*.044);o.rotation.y=key<0?Math.PI:0;g.add(o)}
}
signAt(outerPath(32.2)-1.91,32.2,'近岸岬角','海岸小径  ↖     ↗  岩脊弯道','01',.19);
signAt(axis(48.5)-1.95,48.5,'岩脊弯道','高路继续向北  ↑','02',.22);
signAt(outerPath(52.8)+.91,52.8,'潮    间','贴岸上行  ↑','02B',-.13);
signAt(axis(70)+1.97,70,'背 风 台','海崖尽头  25 m  ↑','03',-.32);
signAt(axis(96)+.94,96,'海崖尽头','沿足迹返回','04',-.22);aoMap.needsUpdate=true;