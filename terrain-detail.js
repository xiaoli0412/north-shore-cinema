// windpack-relief-v2: compacted slush, interrupted regrowth, granular ejecta; metre coordinates.
const roadDetail=`
 float rgFoot=length(fwidth(u));
 float rgMM=(1.-smoothstep(.007,.029,rgFoot))*(1.-smoothstep(6.,20.,d));
 float rgDist=1.-smoothstep(27.,79.,d);
 float rgFill=.51*windrow+.24*noiseB+.25*no(u*vec2(2.57,5.21)+vec2(.52,.17));
 float rgDirt=smoothstep(.28,.67,.48*noiseA+.34*noiseB+.18*aggregate);
 float rgSlush=smoothstep(.27,.74,.41*noiseB+.32*no(vec2(rgX*16.52,z*2.97))+.27*windrow);
 float rgLipMix=rgLip*(.14+.59*rgDirt);
 // A few broken patches of tread remain. No perfectly repeated chevron pattern or cross-cut.
 float rgTread=no(vec2(rgX*21.+rgSide,16.82*z+rgSide*rgX*3.7+noiseB*.93));
 float rgDust=no(vec2(u.x*21.7+z*4.81,z*9.3+noiseB*1.8))-.5;
 float rgMud=clamp(.39+.45*rgSlush+.52*(.5-rgFill)+.22*(.49-aggregate)+.19*(rgTread-.5)*rgMM,.06,.97);
 float rgPress=rgCore*(.67+.33*rgDist);
 float rgMask=clamp(rgPress+.43*rgLip,0.,1.);
 float rgClean=smoothstep(.22,.75,cover)*.76+.214;
 cover=mix(cover,rgClean,rgRoad*.74);
 cover=mix(cover,clamp(1.-rgMud,.09,.91),rgPress);
 cover=clamp(cover+.106*rgLipMix*(.43+.57*windrow)+.05*rgMask*rgDust*rgMM,0.,1.);
 // Grey-brown mineral slurry with a brighter sky return on damp, level patches.
 vec3 rgV=normalize(cameraPosition-P);
 vec3 rgN=normalize(Nw+vec3(gravelN.x,0.,gravelN.y)*(.23-.15*rgSlush));
 float rgF=pow(clamp(1.-abs(dot(rgN,rgV)),0.,1.),3.8);
 float rgWet=rgPress*smoothstep(.35,.74,rgSlush+.16*(.56-rgFill));
 vec3 rgClay=vec3(.327,.325,.308)+grains*.31+.096*(aggregate-.5)+.052*gravelN.y;
 rock=mix(rock,rgClay,rgMask*.74);
 rock+=vec3(.151,.18,.204)*rgF*rgWet;
 rock-=vec3(.064,.061,.056)*rgWet;
 snow*=1.-vec3(.12,.112,.119)*rgPress;
 snow+=vec3(.022,.013,.005)*rgMask*rgDirt;
 snow+=rgMM*(.016*crystal.x+.015*rgDust+.031*(aggregate-.51)+rgMask*(.043*(rgTread-.5)+.033*gravelN.x));
 snow+=rgLipMix*(.028-.045*rgDirt+.034*rgDust);
`;
