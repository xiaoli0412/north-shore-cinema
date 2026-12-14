// Survey convention: +z points to scene north, not THREE's +Z.
// This shared walk corridor is the same one used by movement & the inked chart.

const chart=(()=>{
 const output=$('chart'), ctx=output.getContext('2d',{alpha:true}), D=2, W=182,H=182,pp=1.355,cx=-.2,cz=46.7;
 let visible=false,last='',trace=[],until=0;
 const toMap=(a,b)=>[W/2+(a-cx)*pp,H/2-(b-cz)*pp];
 const world=(a,b)=>[(a-W/2)/pp+cx,(H/2-b)/pp+cz];
 const bed=document.createElement('canvas');bed.width=W*D;bed.height=H*D;const c=bed.getContext('2d');
 // A feathered ink wash is baked once. Only the heading changes while walking.
 function coastline(z){let lo=-33,hi=axis(z);for(let k=0;k<11;k++){let a=(lo+hi)/2;if(ground(a,z)<-2.23)lo=a;else hi=a}return (lo+hi)/2}
 c.scale(D,D);ctx.scale(D,D);
 c.lineJoin=c.lineCap='round';
 function path(fn,from,to){
  const p=new Path2D(),n=Math.ceil((to-from)/.18);
  for(let k=0;k<=n;k++){const u=from+(to-from)*k/n,q=toMap(fn(u),u);if(!k)p.moveTo(...q);else p.lineTo(...q)}
  return p
 }
 const edge=path(coastline,-16,105),sea=new Path2D(edge);
 sea.lineTo(-2,-3);sea.lineTo(-2,H+3);sea.closePath();
 c.fillStyle='rgba(21,39,47,.24)';c.fillRect(0,0,W,H);
 c.fillStyle='rgba(25,64,76,.30)';c.fill(sea);
 function thread(p,ink,w,outline){
  c.strokeStyle=outline;c.lineWidth=w+1.65;c.stroke(p);
  c.strokeStyle=ink;c.lineWidth=w;c.stroke(p)
 }
 thread(edge,'rgba(206,235,240,.79)',1.22,'rgba(12,32,44,.32)');
 thread(path(axis,...routeEnds),'rgba(255,249,232,.95)',2.0,'rgba(21,29,31,.54)');
 thread(path(outerPath,32,90),'rgba(209,234,227,.81)',1.15,'rgba(13,41,53,.38)');
 c.beginPath();c.moveTo(...toMap(-2.3,wharfZ));c.lineTo(...toMap(-14.4,wharfZ));c.strokeStyle='#d8c19a';c.lineWidth=1.5;c.stroke();
 c.fillStyle='#e8dbc491';c.fillRect(...toMap(6.03,37.91),11.43*pp,22.82*pp);
 for(let pt of waypoints.slice(1,-1)){let [a,b]=toMap(pt.x,pt.z);c.fillStyle='#f0d79e';c.beginPath();c.arc(a,b,1.73,0,TAU);c.fill()}
 // Feather the wash and the coast, never the player. No disc, contour mesh or bezel.
 c.save();c.globalCompositeOperation='destination-in';c.translate(W/2,H/2);c.scale(.90,1);
 const fade=c.createRadialGradient(0,0,0,0,0,91);
 for(let [p,a] of [[0,1],[.48,1],[.68,.84],[.80,.54],[.93,.12],[1,0]])fade.addColorStop(p,'rgba(0,0,0,'+a+')');
 c.fillStyle=fade;c.fillRect(-120,-100,240,200);c.restore();
 c.save();c.font='600 12px "Segoe UI",sans-serif';c.textAlign='center';c.lineWidth=2.7;
 c.strokeStyle='rgba(15,38,44,.38)';c.fillStyle='#fffef4';c.strokeText('N',69,30);c.fillText('N',69,30);c.restore();
 function draw(){
 if(visible&&sec>=until){visible=false;$('chartToggle').setAttribute('aria-pressed','false')}
 const hide=!visible||photo||hidden;output.hidden=hide;if(hide)return;
 let key=[x.toFixed(2),z.toFixed(2),yaw.toFixed(3),trails.length,cam.fov,cam.aspect,(sec*3|0)].join(':');if(key===last)return;last=key;
 ctx.clearRect(0,0,W,H);ctx.drawImage(bed,0,0,W,H);
 // Keep footfall tracking in the game state, not as a second row of map dots.
 trace=[];for(const [a,b] of trails)if(ground(a,b)>=-2.23)trace.push(toMap(a,b));
 const [xx,yy]=toMap(x,z);
 ctx.save();ctx.translate(xx,yy);ctx.rotate(yaw);
 ctx.shadowColor='rgba(10,23,31,.65)';ctx.shadowBlur=5;ctx.shadowOffsetY=1.3;
 ctx.beginPath();ctx.moveTo(0,-9.2);ctx.lineTo(6,5.9);ctx.lineTo(0,3.6);ctx.lineTo(-6,5.9);ctx.closePath();
 ctx.lineJoin='round';ctx.strokeStyle='#193039';ctx.lineWidth=3.6;ctx.stroke();
 ctx.shadowColor='transparent';ctx.fillStyle='#ffdb92';ctx.fill();ctx.restore()
 }
 function toggle(value){if(photo)return;visible=typeof value==='boolean'?value:!visible;until=sec+7.5;$('chartToggle').setAttribute('aria-pressed',String(visible));draw()}
 $('chartToggle').onclick=output.onclick=toggle;output.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();toggle()}};
 return {draw,toggle,toMap,world,coastline,state(){return {at:toMap(x,z),heading:(yaw*180/PI%360+360)%360,scale:pp,visible:!output.hidden,track:trace.length,enabled:visible}}}
})();
