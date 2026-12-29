// The two stone armies. Each figure is a few merged meshes, one per moving part ("bone").
const lin=h=>new THREE.Color(h).convertSRGBToLinear();
const ARMY={1:{stone:'#ebe3d0',trim:'#c9a65a',dark:'#7d7a74',glow:'#8fe3ff'},'-1':{stone:'#46424f',trim:'#8e2f1d',dark:'#2b2730',glow:'#ff5a2a'}};
const G={
  cyl:(a,b,h,n=12)=>new THREE.CylinderGeometry(a,b,h,n),cone:(r,h,n=8)=>new THREE.ConeGeometry(r,h,n),
  box:(x,y,z)=>new THREE.BoxGeometry(x,y,z),ball:(r,n=12)=>new THREE.SphereGeometry(r,n,Math.ceil(n*.7)),
  rock:r=>new THREE.DodecahedronGeometry(r,0),ring:(r,t,n=14)=>new THREE.TorusGeometry(r,t,5,n),
  lathe:(p,n=14)=>new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(q[0],q[1])),n)};
function merge(parts,grime){ // parts: [geometry,color,x,y,z,rx,ry,rz,sx,sy,sz]
  const P=[],U=[],C=[],m=new THREE.Matrix4(),q=new THREE.Quaternion(),v=new THREE.Vector3();
  for(const [g0,c,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx] of parts){
    const g=g0.index?g0.toNonIndexed():g0,p=g.attributes.position,u=g.attributes.uv,k=lin(c);
    m.compose(new THREE.Vector3(x,y,z),q.setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(sx,sy,sz));
    let j=1;
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i).applyMatrix4(m);P.push(v.x,v.y,v.z);U.push(u?u.getX(i)*1.5:0,u?u.getY(i)*1.5:0);
      if(i%3===0)j=.93+Math.random()*.14;
      const s=j*(grime?.5+.5*Math.min(1,Math.max(0,v.y/grime)):1);C.push(k.r*s,k.g*s,k.b*s);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));
  g.computeVertexNormals();return g;
}
// Every figure faces +z. A bone is {at:[x,y,z], in:parent, parts, glow}.
const SPEC=[,
()=>({ // pawn: foot soldier with spear and round shield
  h:1,body:{parts:(a)=>[[G.lathe([[0,0],[.27,0],[.27,.05],[.2,.12],[.16,.32],[.21,.52],[.17,.62],[.07,.68]]),a.stone],[G.ring(.185,.022),a.trim,0,.36,0,Math.PI/2],[G.ball(.09,8),a.trim,-.19,.58,0],[G.ball(.09,8),a.trim,.19,.58,0],[G.box(.1,.26,.03),a.dark,0,.2,.19,-.2]]},
  head:{at:[0,.66,0],parts:a=>[[G.ball(.165),a.stone,0,.14,0],[G.cyl(.19,.2,.035,14),a.trim,0,.17,0],[G.box(.03,.14,.24),a.trim,0,.28,-.02],[G.box(.2,.06,.05),a.dark,0,.12,.14]],glow:[[G.box(.05,.025,.03),'#fff',-.05,.12,.16],[G.box(.05,.025,.03),'#fff',.05,.12,.16]]},
  armR:{at:[-.22,.58,.02],parts:a=>[[G.cyl(.05,.045,.26,7),a.stone,0,-.12,0],[G.ball(.055,7),a.dark,0,-.26,0]]},
  weapon:{at:[0,-.26,0],in:'armR',parts:a=>[[G.cyl(.018,.018,1.05,6),a.dark,0,.2,0],[G.cone(.055,.2,4),a.trim,0,.8,0]]},
  armL:{at:[.22,.58,.02],parts:a=>[[G.cyl(.05,.045,.24,7),a.stone,0,-.1,.02,-.3],[G.cyl(.19,.19,.035,12),a.trim,0,-.2,.12,Math.PI/2],[G.cyl(.14,.14,.05,12),a.stone,0,-.2,.125,Math.PI/2],[G.ball(.05,7),a.trim,0,-.2,.16]]}}),
()=>({ // knight: riderless warhorse
  h:1.35,body:{parts:a=>[[G.cyl(.19,.21,.5,10),a.stone,0,.62,-.04,Math.PI/2],[G.ball(.21,10),a.stone,0,.63,.2],[G.ball(.22,10),a.stone,0,.62,-.28],[G.box(.36,.05,.34),a.trim,0,.83,-.05],[G.box(.02,.3,.4),a.trim,-.2,.62,-.05,0,0,-.08],[G.box(.02,.3,.4),a.trim,.2,.62,-.05,0,0,.08],[G.box(.3,.22,.05),a.trim,0,.6,.4,-.15]]},
  head:{at:[0,.72,.24],parts:a=>[[G.cyl(.1,.18,.46,8),a.stone,0,.2,.08,.38],[G.box(.17,.2,.24),a.stone,0,.46,.2,.35],[G.box(.13,.14,.24),a.stone,0,.37,.36,.55],[G.box(.1,.03,.3),a.trim,0,.51,.31,.55],[G.cone(.035,.24,5),a.trim,0,.62,.3,.7],[G.cone(.035,.14,4),a.stone,-.06,.62,.14],[G.cone(.035,.14,4),a.stone,.06,.62,.14],...[0,1,2,3,4].map(i=>[G.box(.05,.16,.12),a.trim,0,.56-i*.11,.03-i*.045,.4])],glow:[[G.box(.19,.035,.04),'#fff',0,.48,.23,.35]]},
  legA:{at:[-.12,.5,.24],parts:a=>[[G.cyl(.075,.05,.3,7),a.stone,0,-.12,0],[G.cyl(.04,.05,.2,7),a.stone,0,-.34,0],[G.cyl(.06,.08,.1,7),a.dark,0,-.45,.01]]},
  legB:{at:[.12,.5,.24],same:'legA'},legC:{at:[-.12,.5,-.32],same:'legA'},legD:{at:[.12,.5,-.32],same:'legA'},
  tail:{at:[0,.72,-.46],parts:a=>[[G.cone(.075,.5,6),a.trim,0,-.2,-.06,Math.PI-.2]]}}),
()=>({ // bishop: robed mage with split mitre and staff
  h:1.6,body:{parts:a=>[[G.lathe([[0,0],[.3,0],[.29,.05],[.2,.2],[.16,.55],[.2,.85],[.16,.98],[.07,1.04]]),a.stone],[G.box(.13,.86,.03),a.trim,0,.5,.185,-.03],[G.lathe([[.27,.78],[.2,.98],[.08,1.05]],12),a.trim],[G.ring(.17,.02),a.dark,0,.56,0,Math.PI/2]]},
  head:{at:[0,1.02,0],parts:a=>[[G.ball(.13,10),a.stone,0,.1,0],[G.lathe([[.13,.14],[.17,.28],[.13,.44],[0,.6]],10),a.stone],[G.ring(.14,.022),a.trim,0,.16,0,Math.PI/2],[G.box(.028,.36,.3),a.dark,.04,.4,.03,0,0,-.35],[G.cone(.07,.22,6),a.trim,0,-.02,.09,Math.PI-.25]],glow:[[G.box(.04,.025,.03),'#fff',-.045,.11,.12],[G.box(.04,.025,.03),'#fff',.045,.11,.12]]},
  armR:{at:[-.2,.92,.02],parts:a=>[[G.cyl(.05,.1,.36,8),a.stone,0,-.16,0],[G.ball(.05,7),a.dark,0,-.35,0]]},
  weapon:{at:[0,-.35,0],in:'armR',parts:a=>[[G.cyl(.02,.024,1.4,6),a.dark,0,.15,0],[G.ring(.1,.02,10),a.trim,0,.95,0]],glow:[[G.ball(.065,8),'#fff',0,.95,0]]},
  armL:{at:[.2,.92,.02],parts:a=>[[G.cyl(.05,.1,.36,8),a.stone,0,-.16,0],[G.ball(.05,7),a.dark,0,-.35,0]]}}),
()=>({ // rook: a walking tower with boulder fists
  h:1.4,body:{parts:a=>[[G.cyl(.29,.34,.86,10),a.stone,0,.43,0],[G.cyl(.37,.39,.1,10),a.dark,0,.05,0],[G.cyl(.32,.32,.05,10),a.trim,0,.32,0],[G.cyl(.31,.31,.05,10),a.trim,0,.62,0],...Array.from({length:14},(_,i)=>{const t=i*2.4,y=.14+i%4*.19;return[G.box(.13,.08,.04),a.dark,Math.sin(t)*.31,y,Math.cos(t)*.31,0,t]})]},
  head:{at:[0,.86,0],parts:a=>[[G.cyl(.38,.29,.14,10),a.trim,0,.07,0],[G.cyl(.36,.36,.2,10),a.stone,0,.22,0],...Array.from({length:6},(_,i)=>{const t=i*Math.PI/3+.52;return[G.box(.17,.19,.12),a.stone,Math.sin(t)*.31,.4,Math.cos(t)*.31,0,t]}),[G.box(.32,.1,.06),a.dark,0,.21,.33]],glow:[[G.box(.08,.045,.04),'#fff',-.08,.21,.355],[G.box(.08,.045,.04),'#fff',.08,.21,.355]]},
  armR:{at:[-.38,.78,.02],parts:a=>[[G.rock(.12),a.trim,0,0,0],[G.box(.12,.32,.12),a.stone,-.03,-.2,0],[G.rock(.16),a.stone,-.03,-.44,.02]]},
  armL:{at:[.38,.78,.02],parts:a=>[[G.rock(.12),a.trim,0,0,0],[G.box(.12,.32,.12),a.stone,.03,-.2,0],[G.rock(.16),a.stone,.03,-.44,.02]]}}),
()=>({ // queen: tall blade dancer with a spiked crown
  h:1.8,body:{parts:a=>[[G.lathe([[0,0],[.34,0],[.32,.05],[.21,.26],[.13,.62],[.105,.82],[.17,1.05],[.15,1.16],[.05,1.22]],16),a.stone],...[0,1,2,3,4,5,6].map(i=>{const t=i*.9;return[G.box(.03,.6,.03),a.trim,Math.sin(t)*.215,.32,Math.cos(t)*.215,-.2*Math.cos(t),0,.2*Math.sin(t)]}),[G.ring(.12,.025),a.trim,0,.8,0,Math.PI/2],[G.cone(.1,.16,5),a.trim,-.18,1.18,0,0,0,.5],[G.cone(.1,.16,5),a.trim,.18,1.18,0,0,0,-.5]]},
  head:{at:[0,1.2,0],parts:a=>[[G.cyl(.05,.06,.1,8),a.stone,0,.02,0],[G.ball(.125,12),a.stone,0,.15,0,0,0,0,1,1.12,1],[G.cone(.13,.4,8),a.dark,0,0,-.09,.25],[G.cyl(.15,.12,.08,12),a.trim,0,.27,0],...Array.from({length:8},(_,i)=>{const t=i*Math.PI/4;return[G.cone(.03,i%2?.15:.24,4),a.trim,Math.sin(t)*.15,.36,Math.cos(t)*.15,.22*Math.cos(t),0,-.22*Math.sin(t)]})],glow:[[G.box(.035,.02,.03),'#fff',-.045,.16,.115],[G.box(.035,.02,.03),'#fff',.045,.16,.115],[G.ball(.04,7),'#fff',0,.42,0]]},
  armR:{at:[-.18,1.1,.02],parts:a=>[[G.cyl(.045,.035,.4,7),a.stone,0,-.18,0],[G.ball(.045,7),a.dark,0,-.39,0]]},
  weapon:{at:[0,-.39,0],in:'armR',parts:a=>[[G.cyl(.02,.02,.16,6),a.dark],[G.box(.17,.03,.05),a.trim,0,.09,0],[G.cone(.045,.85,4),a.stone,0,.53,0,0,0,0,1,1,.4]],glow:[[G.box(.012,.6,.03),'#fff',0,.42,0]]},
  armL:{at:[.18,1.1,.02],parts:a=>[[G.cyl(.045,.035,.4,7),a.stone,0,-.18,0],[G.ball(.045,7),a.dark,0,-.39,0]]}}),
()=>({ // king: broad, bearded, greatsword, cross on the crown
  h:2,body:{parts:a=>[[G.lathe([[0,0],[.35,0],[.34,.06],[.26,.22],[.21,.66],[.27,1.02],[.23,1.2],[.08,1.28]],14),a.stone],[G.box(.17,.95,.04),a.trim,0,.55,.24,-.04],[G.box(.52,1.1,.05),a.trim,0,.62,-.27,.09],[G.ring(.23,.03),a.dark,0,.7,0,Math.PI/2],[G.rock(.15),a.trim,-.28,1.15,0],[G.rock(.15),a.trim,.28,1.15,0]]},
  head:{at:[0,1.26,0],parts:a=>[[G.ball(.145,10),a.stone,0,.13,0],[G.cone(.12,.32,7),a.dark,0,-.03,.09,Math.PI-.2],[G.cyl(.18,.15,.12,8),a.trim,0,.27,0],...Array.from({length:4},(_,i)=>{const t=i*Math.PI/2+.78;return[G.box(.07,.12,.05),a.trim,Math.sin(t)*.16,.37,Math.cos(t)*.16,0,t]}),[G.box(.05,.28,.05),a.trim,0,.48,0],[G.box(.18,.05,.05),a.trim,0,.52,0]],glow:[[G.box(.04,.025,.03),'#fff',-.05,.15,.135],[G.box(.04,.025,.03),'#fff',.05,.15,.135]]},
  armR:{at:[-.29,1.1,.04],parts:a=>[[G.cyl(.07,.055,.42,8),a.stone,0,-.18,0],[G.ball(.065,7),a.dark,0,-.41,0]]},
  weapon:{at:[0,-.41,0],in:'armR',parts:a=>[[G.cyl(.025,.025,.24,6),a.dark],[G.box(.3,.045,.06),a.trim,0,.13,0],[G.box(.11,.95,.035),a.stone,0,.62,0],[G.cone(.078,.16,4),a.stone,0,1.17,0,0,.78,0,1,1,.45]],glow:[[G.box(.025,.75,.045),'#fff',0,.56,0]]},
  armL:{at:[.29,1.1,.04],parts:a=>[[G.cyl(.07,.055,.42,8),a.stone,0,-.18,0],[G.ball(.065,7),a.dark,0,-.41,0]]}})];
// Resting pose. Weapon angles are measured from upright, whatever the arm does: 0 up, 90 forward, 180 down.
const REST=[,{armR:[-20,0,-8],weapon:0,armL:[-15,0,12]},{},{armR:[-35,0,-12],weapon:0,armL:[-20,0,14]},{armR:[-8,0,-6],armL:[-8,0,6]},{armR:[-22,0,-14],weapon:28,armL:[-10,0,18]},{armR:[-48,0,14],weapon:180,armL:[-30,0,12]}];
const RAD=Math.PI/180, protos={};
let stoneMat,shardMat,glowMat={};
function makeMaterials(noise){
  stoneMat={};for(const c of [1,-1])stoneMat[c]=new THREE.MeshStandardMaterial({vertexColors:true,roughness:c>0?.62:.42,metalness:c>0?.02:.18,bumpMap:noise,bumpScale:.012,envMapIntensity:c>0?.35:.9});
  shardMat={};for(const c of [1,-1]){shardMat[c]=stoneMat[c].clone();shardMat[c].side=THREE.DoubleSide}
  for(const c of [1,-1])glowMat[c]=new THREE.MeshBasicMaterial({color:lin(ARMY[c].glow)});
}
function figure(piece){
  const c=Math.sign(piece),t=Math.abs(piece),key=piece;
  if(!protos[key]){const s=SPEC[t](),o={};for(const n in s){const b=s[n];if(!b.at&&n!=='body')continue;const src=b.same?s[b.same]:b;
    o[n]={at:b.at||[0,0,0],in:b.in,geo:b.same?o[b.same].geo:merge(src.parts(ARMY[c]),n==='body'?.7:0),glow:src.glow?merge(src.glow):null}}
    protos[key]={bones:o,h:s.h}}
  const pr=protos[key],F={piece,type:t,side:c,h:pr.h,g:new THREE.Group(),b:{}};
  for(const n in pr.bones){const d=pr.bones[n],e=new THREE.Group();e.position.set(...d.at);e.rotation.order='YXZ';
    const m=new THREE.Mesh(d.geo,stoneMat[c]);m.castShadow=m.receiveShadow=true;e.add(m);if(d.glow){const l=new THREE.Mesh(d.glow,glowMat[c]);l.userData.glow=1;e.add(l)}
    F.b[n]=e;(d.in?F.b[d.in]:n==='body'?F.g:F.b.body).add(e)}
  const s=t===1?.98:t===2?1:.94;F.scale=s;F.g.scale.setScalar(s);
  const hit=new THREE.Mesh(hitGeo,hitMat);hit.scale.set(.33,pr.h*.9,.33);hit.position.y=pr.h*.45;F.g.add(hit);F.hit=hit;hit.userData.fig=F;
  rest(F);return F;
}
let hitGeo,hitMat;
function rest(F){
  for(const n in F.b)F.b[n].rotation.set(0,0,0);F.b.body.position.set(0,0,0);F.b.body.scale.setScalar(1);F.g.scale.setScalar(F.scale);F.wa=0;
  const r=REST[F.type];for(const n of ['armR','armL'])if(r[n])F.b[n].rotation.set(...r[n].map(v=>v*RAD));
  if(F.b.weapon){F.wa=r.weapon;F.b.weapon.rotation.x=(r.weapon-r.armR[0])*RAD}
}
