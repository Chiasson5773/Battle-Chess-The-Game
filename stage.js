// The hall, the camera, the effects and the piece handling. Battles are in battles.js.
const V3=(x,y,z)=>new THREE.Vector3(x,y,z), rand=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
const E={lin:t=>t,io:t=>t*t*t*(t*(6*t-15)+10),out:t=>1-(1-t)**4,in:t=>t*t*t,snap:t=>t<.5?16*t**5:1-(2-2*t)**5/2,back:t=>1+2.7*(t-1)**3+1.7*(t-1)**2};
const at=s=>V3((s&7)-3.5,0,3.5-(s>>4));
const Stage={
  ok:false,figs:new Map(),dead:[],tweens:[],rate:1,mode:'cine',sound:true,cam:{th:0,ph:.78,zoom:1,cine:null},shakeAmt:0,stopT:0,slowT:0,kick:0,roll:0,flames:[],ghosts:[],frags:[],temp:[],busy:false,
  init(canvas,cb){
    this.cb=cb;const R=this.R=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
    R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.32;R.shadowMap.enabled=true;R.shadowMap.autoUpdate=false;R.shadowMap.type=THREE.PCFSoftShadowMap;
    this.pr=Math.min(devicePixelRatio||1,1.75);
    const S=this.S=new THREE.Scene();S.background=lin('#0b1719');S.fog=new THREE.FogExp2(lin('#0b1c20'),.02);
    this.C=new THREE.PerspectiveCamera(36,1,.1,90);this.cp=V3(0,10,12);this.cl=V3(0,0,0);
    hitGeo=new THREE.CylinderGeometry(1,1,1,8);hitMat=new THREE.MeshBasicMaterial({visible:false});
    this.noise=this.tex(256,(x,n)=>{x.fillStyle='#888';x.fillRect(0,0,n,n);for(let i=0;i<5200;i++){const v=rand(255)|0,r=rand(.4,i%9?1.6:7);x.fillStyle=`rgba(${v},${v},${v},${r>2?.08:.3})`;x.beginPath();x.arc(rand(n),rand(n),r,0,7);x.fill()}x.strokeStyle='#2228';for(let i=0;i<9;i++){x.beginPath();let a=rand(n),b=rand(n);x.moveTo(a,b);for(let k=0;k<6;k++)x.lineTo(a+=rand(-22,22),b+=rand(-22,22));x.stroke()}});
    makeMaterials(this.noise);this.lights();this.hall();this.board();this.fx();
    const env=new THREE.Scene();env.background=lin('#16282c');const pl=(c,i,x,y,z,w,h)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:lin(c).multiplyScalar(i),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);env.add(m)};
    pl('#bfe6f5',2.6,0,8,-6,7,4);pl('#ff9a52',3,-8,2,3,3,3);pl('#ff9a52',2.6,8,2,3,3,3);
    const pm=new THREE.PMREMGenerator(R);S.environment=pm.fromScene(env,.03).texture;stoneMat[-1].envMap=pm.fromScene(steelRoom(),.012).texture;pm.dispose();
    this.input(canvas);this.ro=new ResizeObserver(()=>this.size());this.ro.observe(canvas.parentNode);this.size();
    this.ok=true;let last=performance.now(),slow=0,n=0;
    const loop=t=>{requestAnimationFrame(loop);if(!this.on||document.hidden){last=t;return}
      const dt=Math.max(0,Math.min(.05,(t-last)/1000));if(t-last>30&&t-last<400)slow++;if(++n===90){if(slow>45&&this.pr>.8){this.pr*=.78;this.size();}slow=n=0}
      last=t;this.update(dt,t/1000);R.render(S,this.C)};
    requestAnimationFrame(loop);
  },
  tex(n,draw,rep){const c=document.createElement('canvas');c.width=c.height=n;draw(c.getContext('2d'),n);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(rep)t.repeat.set(rep,rep);t.anisotropy=4;return t},
  size(){const e=this.R.domElement.parentNode,w=e.clientWidth,h=e.clientHeight;if(!w||!h)return;this.R.setPixelRatio(this.pr);this.R.setSize(w,h,false);this.C.aspect=w/h;this.C.fov=Math.max(36,2*Math.atan(.306*h/w)/RAD);this.fov0=this.C.fov;this.wide=Math.tan(this.C.fov*RAD/2)*w/h;this.C.updateProjectionMatrix()},
  lights(){
    const S=this.S;S.add(new THREE.HemisphereLight(lin('#b9dbe2'),lin('#2a1c16'),.2));
    const m=this.moon=new THREE.DirectionalLight(lin('#cfe6f5'),1.75);m.position.set(-6,13,-5);m.castShadow=true;m.shadow.mapSize.set(2048,2048);const c=m.shadow.camera;c.left=c.bottom=-7.5;c.right=c.top=7.5;c.near=2;c.far=32;m.shadow.bias=-.0006;m.shadow.normalBias=.02;S.add(m);
    const k=this.key=new THREE.DirectionalLight(lin('#ffb877'),.62);k.position.set(6,5,9);S.add(k);
    this.torch=[[-6.6,2.4,4.6],[6.6,2.4,4.6],[-6.6,2.4,-4.6],[6.6,2.4,-4.6]];
    this.tl=[0,1].map(i=>{const l=new THREE.PointLight(lin('#ff8a3c'),3,16,1.5);l.position.set(i?6.2:-6.2,2.7,0);S.add(l);return l});
    this.flashL=new THREE.PointLight(0xffffff,0,8,1.5);S.add(this.flashL);
  },
  hall(){
    const S=this.S,Q={m:[],n:[],s:[],e:[],w:[]},W=this.walls={},st='#5d6d6b',dk='#3b4a4a',lt='#7d8a84',part=(x,z)=>z<=-12?'n':z>=12?'s':x>=9?'e':x<=-9?'w':'m',add=(g,c,x=0,y=0,z=0,...k)=>Q[y<-.6?'m':part(x,z)].push([g,c,x,y,z,...k]);for(const k in Q){W[k]=new THREE.Group();S.add(W[k])}
    const pillar=(x,z,h)=>{add(G.box(1.7,.7,1.7),dk,x,-.45,z);add(G.cyl(.62,.7,.4,12),lt,x,.1,z);add(G.cyl(.5,.56,h,12),st,x,h/2,z);for(let i=0;i<6;i++){const t=i*1.047;add(G.cyl(.1,.1,h,6),lt,x+Math.sin(t)*.52,h/2,z+Math.cos(t)*.52)}if(h>7){add(G.cyl(.95,.55,.7,10),lt,x,h,z);add(G.box(1.9,.4,1.9),dk,x,h+.5,z)}else for(let i=0;i<5;i++)add(G.rock(rand(.2,.45)),st,x+rand(-1.2,1.2),-.6,z+rand(-1.2,1.2),rand(3),rand(3),0)};
    for(const x of [-9.5,9.5])for(const [z,h] of [[-12,9],[-6,9],[0,x>0?9:4.6],[6,x>0?5.4:9],[12,9]])pillar(x,z,h);
    for(const z of [-13,13]){for(const x of [-4.2,4.2])pillar(x,z,9);}
    // pointed arches between the pillars
    const arch=(x1,z1,x2,z2,y)=>{const n=9,dx=x2-x1,dz=z2-z1,L=Math.hypot(dx,dz);for(let i=0;i<=n*2;i++){const u=i/(n*2),k=u<.5?u*2:2-u*2,py=y+Math.sin(Math.acos(1-k))*L*.52;add(G.box(.9,.62,.75),i%2?st:lt,x1+dx*u,py,z1+dz*u,0,-Math.atan2(dz,dx),(u<.5?1:-1)*(1.25-k*.8))}};
    for(const z of [-13,13]){arch(-9.5,z,-4.2,z,9.4);arch(-4.2,z,4.2,z,9.4);arch(4.2,z,9.5,z,9.4)}
    for(const x of [-9.5,9.5])arch(x,-12,x,-6,9.4);arch(9.5,-6,9.5,0,9.4);
    // back walls and steps around the board
    for(const z of [-17,17]){add(G.box(44,3.4,1),dk,0,.8,z);for(const x of [-14.5,-7,0,7,14.5])add(G.box(3.4,16,1),dk,x+3.6,7,z)}
    for(const x of [-17,17]){add(G.box(1,3.4,36),dk,x,.8,0);for(const z of [-14,-7,0,7,14])add(G.box(1,16,3.4),dk,x,7,z+3.5)}
    add(G.box(11.6,.3,11.6),dk,0,-.65,0);add(G.box(10.4,.36,10.4),st,0,-.36,0);
    for(let i=0;i<46;i++){const t=rand(6.28),r=rand(7.4,14);add(G.rock(rand(.08,.4)),i%2?st:lt,Math.sin(t)*r,-.72,Math.cos(t)*r,rand(3),rand(3),0)}
    // braziers
    for(const [x,y,z] of this.torch){add(G.cyl(.12,.2,y+.5,8),dk,x,y/2-.55,z);add(G.cyl(.42,.16,.35,10),'#6b3b26',x,y-.25,z);add(G.ring(.42,.045,12),'#8b5433',x,y-.08,z,Math.PI/2);for(let i=0;i<3;i++)add(G.blade([[0,.05,.03],[.12,.06,.03],[.3,.004,.004]]),'#8b5433',x+Math.sin(i*2.09)*.42,y-.05,z+Math.cos(i*2.09)*.42);[[0,0,1],[.17,.1,.62],[-.15,.12,.66],[.02,-.17,.55]].forEach(q=>{const f=this.flame(q[2]*.62);f.position.set(x+q[0],y-.12,z+q[1]);S.add(f)})}
    const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,bumpMap:this.noise,bumpScale:.03,envMapIntensity:.2});
    for(const k in Q){const m=new THREE.Mesh(merge(Q[k]),mat);m.receiveShadow=true;W[k].add(m)}
    const flag=this.tex(512,(x,n)=>{x.fillStyle='#2f3a3a';x.fillRect(0,0,n,n);for(let i=0;i<4;i++)for(let j=0;j<4;j++){const v=rand(52,84)|0;x.fillStyle=`rgb(${v},${v+10},${v+8})`;x.fillRect(i*128+3+(j%2)*64,j*128+3,122,122);if(j%2&&i===3)x.fillRect(-61,j*128+3,122,122)}x.globalAlpha=.25;for(let i=0;i<900;i++){x.fillStyle=i%2?'#111':'#9aa';x.fillRect(rand(n),rand(n),rand(1,4),rand(1,4))}},9);flag.encoding=THREE.sRGBEncoding;
    const f=new THREE.Mesh(new THREE.PlaneGeometry(60,60),new THREE.MeshStandardMaterial({map:flag,roughness:.75,envMapIntensity:.25}));f.rotation.x=-Math.PI/2;f.position.y=-.8;f.receiveShadow=true;S.add(f);
    // moonlight in the windows, and its shafts
    const win=new THREE.Shape();win.moveTo(-1.6,0);win.lineTo(1.6,0);win.lineTo(1.6,8);win.quadraticCurveTo(1.4,11,0,12.5);win.quadraticCurveTo(-1.4,11,-1.6,8);
    const wg=new THREE.ShapeGeometry(win,8),wm=new THREE.MeshBasicMaterial({color:lin('#79b6c6'),side:2,fog:false});
    for(const x of [-6.9,.1,7.3])for(const z of [-17.2,17.2]){const w=new THREE.Mesh(wg,wm);w.position.set(x*1.02,2.5,z);W[part(x,z)].add(w)}
    for(const z of [-7,0,7])for(const x of [-17.2,17.2]){const w=new THREE.Mesh(wg,wm);w.position.set(x,2.5,z);w.rotation.y=Math.PI/2;W[part(x,z)].add(w)}
    const sh=this.tex(128,(x,n)=>{const g=x.createLinearGradient(0,0,0,n);g.addColorStop(0,'#fff');g.addColorStop(1,'#000');x.fillStyle=g;x.fillRect(0,0,n,n);const h=x.createLinearGradient(0,0,n,0);h.addColorStop(0,'#000');h.addColorStop(.3,'#0000');h.addColorStop(.7,'#0000');h.addColorStop(1,'#000');x.fillStyle=h;x.fillRect(0,0,n,n)});
    const sm=new THREE.MeshBasicMaterial({map:sh,color:lin('#8fd0de'),transparent:true,opacity:.07,blending:THREE.AdditiveBlending,depthWrite:false,side:2,fog:false});
    for(const [x,z] of [[-9,-11],[-4,-13],[2,-12]]){const w=new THREE.Mesh(new THREE.PlaneGeometry(3,17),sm);w.position.set(x,5,z);w.rotation.set(.35,0,-.42);S.add(w)}
  },
  board(){
    const S=this.S,g=new THREE.BoxGeometry(.975,.3,.975),m=new THREE.MeshStandardMaterial({roughness:.5,bumpMap:this.noise,bumpScale:.02,envMapIntensity:.45}),I=new THREE.InstancedMesh(g,m,64),o=new THREE.Object3D();
    for(let i=0;i<64;i++){const s=(i>>3)*16+(i&7),p=at(s),l=(s>>4)+s&1;o.position.set(p.x,-.15+rand(-.006,.006),p.z);o.rotation.set(rand(-.006,.006),0,rand(-.006,.006));o.updateMatrix();I.setMatrixAt(i,o.matrix);I.setColorAt(i,lin(l?'#a39b8a':'#28403f').multiplyScalar(rand(.86,1.08)))}
    I.receiveShadow=true;S.add(I);this.tiles=I;
    const t=this.tex(1024,(x,n)=>{x.fillStyle='#2c3534';x.fillRect(0,0,n,n);x.strokeStyle='#6d6248';x.lineWidth=5;x.strokeRect(12,12,n-24,n-24);const u=n/9.4;x.fillStyle='#c9b98f';x.font=`700 ${u*.44}px Georgia,serif`;x.textAlign='center';x.textBaseline='middle';
      for(let i=0;i<8;i++){const c=u*(1.2+i),f='abcdefgh'[i];const put=(s,a,b,r)=>{x.save();x.translate(a,b);x.rotate(r);x.fillText(s,0,0);x.restore()};put(f,c,n-u*.36,0);put(f,c,u*.36,Math.PI);put(8-i,u*.36,c,0);put(8-i,n-u*.36,c,Math.PI)}});t.encoding=THREE.sRGBEncoding;
    const b=new THREE.Mesh(new THREE.BoxGeometry(9.4,.28,9.4),[0,0,1,0,0,0].map(k=>new THREE.MeshStandardMaterial(k?{map:t,roughness:.7}:{color:lin('#2c3534'),roughness:.8})));b.position.y=-.16;b.receiveShadow=true;S.add(b);
    const mk=(draw)=>{const q=this.tex(128,draw);return q};
    const soft=mk((x,n)=>{const g=x.createRadialGradient(64,64,10,64,64,90);g.addColorStop(0,'#fff6');g.addColorStop(1,'#fff');x.fillStyle=g;x.fillRect(3,3,122,122)}),
      dot=mk((x)=>{const g=x.createRadialGradient(64,64,0,64,64,30);g.addColorStop(0,'#fff');g.addColorStop(.75,'#fff');g.addColorStop(1,'#fff0');x.fillStyle=g;x.fillRect(0,0,128,128)}),
      ring=mk((x)=>{x.strokeStyle='#fff';x.lineWidth=11;x.beginPath();x.arc(64,64,51,0,7);x.stroke();for(let i=0;i<8;i++){x.save();x.translate(64,64);x.rotate(i*.785);x.fillStyle='#fff';x.fillRect(-4,-64,8,14);x.restore()}});
    const mm=(map,c,o)=>new THREE.MeshBasicMaterial({map,color:lin(c),transparent:true,opacity:o,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
    this.mm={last:mm(soft,'#f0b35a',.38),sel:mm(soft,'#7fe0ff',.85),to:mm(dot,'#7fe0ff',.8),cap:mm(ring,'#ff4a22',.95),hint:mm(soft,'#ffe14d',.9),chk:mm(soft,'#ff1f1f',.9),cur:mm(ring,'#ffffff',.9),good:mm(soft,'#19e85c',.95),meh:mm(soft,'#1f7dff',.95),bad:mm(soft,'#ff1a12',.95)};for(const k of ['good','meh','bad'])this.mm[k].toneMapped=false;
    for(const k of ['to','cap','hint']){const m=this.mm[k+'2']=this.mm[k].clone();m.depthTest=false;m.opacity=k==='hint'?.35:.62}
    this.marksG=new THREE.Group();S.add(this.marksG);this.mg=new THREE.PlaneGeometry(.97,.97);this.mg.rotateX(-Math.PI/2);
  },
  marks(l){const g=this.marksG;while(g.children.length)g.remove(g.children[0]);for(const [k,s] of l){const m=new THREE.Mesh(this.mg,this.mm[k]);m.position.copy(at(s));m.position.y=k==='last'?.012:.02;g.add(m);if(this.mm[k+'2']){const q=new THREE.Mesh(this.mg,this.mm[k+'2']);q.position.copy(m.position);q.renderOrder=5;g.add(q)}}},
  // ---- particles, shards, beams ----
  fx(){
    const S=this.S,mk=(n,add)=>{const g=new THREE.BufferGeometry(),P=new Float32Array(n*3),C=new Float32Array(n*4),Z=new Float32Array(n);
      g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('c',new THREE.BufferAttribute(C,4));g.setAttribute('z',new THREE.BufferAttribute(Z,1));
      const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,uniforms:{h:{value:600}},
        vertexShader:'attribute vec4 c;attribute float z;varying vec4 v;uniform float h;void main(){v=c;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=z*h/-p.z;}',
        fragmentShader:'varying vec4 v;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,'+(add?'0.':'.1')+',d);gl_FragColor=vec4(v.rgb,v.a*a);}'});
      const p=new THREE.Points(g,m);p.frustumCulled=false;S.add(p);return{n,g,m,P,C,Z,i:0,p:Array.from({length:n},()=>({l:0}))}};
    this.dustP=mk(420,false);this.sparkP=mk(900,true);
    this.motes=Array.from({length:70},()=>V3(rand(-9,9),rand(0,6),rand(-9,9)));
    this.rocks=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1,0),new THREE.MeshStandardMaterial({roughness:.8}),150);this.rocks.castShadow=true;this.rocks.frustumCulled=false;this.rocks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.rk=Array.from({length:150},(_,i)=>{this.rocks.setColorAt(i,new THREE.Color(1,1,1));return{l:0,p:V3(0,-9,0),v:V3(0,0,0),r:rand(6),s:0}});this.ri=0;S.add(this.rocks);
  },
  puff(pool,p,o){const q=pool.p[pool.i=(pool.i+1)%pool.n];q.x=p.x;q.y=p.y;q.z=p.z;q.vx=o.v.x;q.vy=o.v.y;q.vz=o.v.z;q.l=q.L=o.l;q.s=o.s;q.g=o.g||0;q.gr=o.gr||0;q.c=o.c;q.a=o.a||1;q.dr=o.dr||0},
  dust(p,n=14,f=1){for(let i=0;i<n;i++){const t=rand(6.28);this.puff(this.dustP,p,{v:V3(Math.sin(t)*rand(.3,1.4)*f,rand(.2,1)*f,Math.cos(t)*rand(.3,1.4)*f),l:rand(.7,1.5),s:rand(.25,.55),gr:.5,dr:2,a:.3,c:lin('#a5a89c')})}},
  sparks(p,col,n=24,f=3,g=6){const c=lin(col);for(let i=0;i<n;i++){const d=V3(rand(-1,1),rand(-.2,1),rand(-1,1)).normalize().multiplyScalar(rand(.3,1)*f);this.puff(this.sparkP,p,{v:d,l:rand(.3,.9),s:rand(.05,.14),g,c})}},
  trail(p,col,s=.25,n=2){const c=lin(col);for(let i=0;i<n;i++)this.puff(this.sparkP,V3(p.x+rand(-.08,.08),p.y+rand(-.08,.08),p.z+rand(-.08,.08)),{v:V3(rand(-.2,.2),rand(-.1,.3),rand(-.2,.2)),l:rand(.25,.6),s:rand(.4,1)*s,c,a:.8})},
  flash(p,col,i=6){this.flashL.color.copy(lin(col));this.flashL.position.copy(p);this.flashL.position.y+=.6;this.flashL.intensity=i},
  shake(a){this.shakeAmt=Math.max(this.shakeAmt,a)},
  addTemp(o){this.S.add(o);this.temp.push(o);return o}, drop(o){if(o.userData.f)o.userData.dead=1;this.S.remove(o);this.temp=this.temp.filter(x=>x!==o)},
  glowMat(col,o=1){return new THREE.MeshBasicMaterial({toneMapped:false,color:lin(col),transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:2})},
  rod(a,b,r,col){const m=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,8,1,true),this.glowMat(col,.9));const i=new THREE.Mesh(m.geometry,this.glowMat('#ffffff',1));i.scale.set(.4,1,.4);m.add(i);this.span(m,a,b,r);return this.addTemp(m)},
  span(m,a,b,r){const d=b.clone().sub(a),L=d.length()||.01;m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(V3(0,1,0),d.normalize());m.scale.set(r,L,r)},
  ring(p,col,r=2,d=.6,y=.05){const m=this.addTemp(new THREE.Mesh(new THREE.RingGeometry(.82,1,40),this.glowMat(col)));m.rotation.x=-Math.PI/2;m.position.set(p.x,y,p.z);return this.tw(d,k=>{m.scale.setScalar(.1+r*k);m.material.opacity=1-k},E.out).then(()=>this.drop(m))},
  bolt(p,col){const g=this.addTemp(new THREE.Group());let a=V3(p.x+rand(-1.5,1.5),9,p.z+rand(-1.5,1.5));const n=9;for(let i=1;i<=n;i++){const k=i/n,b=V3(a.x+(p.x-a.x)*k+(i<n?rand(-.35,.35):0),9+(p.y-9)*k,a.z+(p.z-a.z)*k+(i<n?rand(-.35,.35):0)),m=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,5,1,true),this.glowMat(i%2?col:'#ffffff'));this.span(m,a,b,.045);g.add(m);a=b}
    this.flash(p,col,12);this.shake(.12);this.snd('bolt');return this.tw(.28,k=>{g.visible=Math.random()>.25;g.children.forEach(m=>m.material.opacity=1-k)},E.in).then(()=>this.drop(g))},
  gravel(p,col,n,f=2.4){if(col===ARMY[-1].stone||col===ARMY[-1].dark)col=ARMY[-1].chip;const c=lin(col);for(let i=0;i<n;i++){const j=this.ri=(this.ri+1)%150,k=this.rk[j];k.p.set(p.x+rand(-.2,.2),p.y+rand(-.3,.4),p.z+rand(-.2,.2));k.v.set(rand(-1,1)*f,rand(.3,1.3)*f,rand(-1,1)*f);k.l=rand(1.4,2.6);k.s=rand(.02,.075);this.rocks.setColorAt(j,c)}this.rocks.instanceColor.needsUpdate=true},
  // Break a figure into pieces of its own surface. opt: n, dir, force, up, plane (cut), style
  shatter(F,o={}){
    const {n=13,dir=V3(0,0,0),force=2,up=2,plane=null,slow=0,rise=0,spread=1}=o;F.g.updateMatrixWorld(true);
    const tris=[],a=V3(),v=V3(),mid=F.g.position.clone();mid.y+=F.h*.5;
    F.g.traverse(m=>{if(!m.isMesh||m===F.hit||m.userData.glow)return;const P=m.geometry.attributes.position,C=m.geometry.attributes.color,U=m.geometry.attributes.uv;for(let i=0;i<P.count;i+=3){const t={p:[],c:[],u:[],k:m.geometry.attributes.mt.getX(i)};a.set(0,0,0);for(let k=0;k<3;k++){v.fromBufferAttribute(P,i+k).applyMatrix4(m.matrixWorld);t.p.push(v.x,v.y,v.z);t.c.push(C.getX(i+k),C.getY(i+k),C.getZ(i+k));t.u.push(U.getX(i+k),U.getY(i+k));a.addScaledVector(v,1/3)}t.m=a.clone();tris.push(t)}});
    const seeds=plane?null:Array.from({length:n},()=>tris[rand(tris.length)|0].m),cl=[];
    for(const t of tris){let b=0;if(plane){b=0;plane.forEach((q,i)=>{if(t.m.clone().sub(mid).dot(q)>0)b|=1<<i})}else{let bd=1e9;seeds.forEach((s,i)=>{const d=s.distanceToSquared(t.m);if(d<bd){bd=d;b=i}})}(cl[b]||(cl[b]=[])).push(t)}
    for(const c of cl){if(!c)continue;const m0=V3();c.forEach(t=>m0.addScaledVector(t.m,1/c.length));const g=new THREE.BufferGeometry(),P=[],C=[],U=[],K=[];for(const t of c){K.push(t.k,t.k,t.k);for(let k=0;k<9;k+=3)P.push(t.p[k]-m0.x,t.p[k+1]-m0.y,t.p[k+2]-m0.z);C.push(...t.c);U.push(...t.u)}
      g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('mt',new THREE.Float32BufferAttribute(K,1));g.computeVertexNormals();
      const m=new THREE.Mesh(g,shardMat[F.side]);m.castShadow=true;m.position.copy(m0);this.S.add(m);const out=m0.clone().sub(mid);out.y*=.4;if(out.lengthSq()>0)out.normalize();
      this.frags.push({m,v:out.multiplyScalar((plane?1:rand(.5,1.4))*spread).addScaledVector(dir,force*rand(.7,1.2)).add(V3(0,up*rand(.5,1.1),0)),w:V3(rand(-1,1),rand(-1,1),rand(-1,1)).multiplyScalar(plane?1.6:6),l:rand(1.9,2.7),rise,slow,r:plane?.16:.07})}
    this.gravel(mid,ARMY[F.side].stone,rise?6:26);if(!rise){this.dust(mid,16,1.2);this.snd('crumble')}
    this.S.remove(F.g);F.gone=true;this.unstreak(F);if(!rise&&!this.still){this.impact(mid,1.25);this.slowT=.2}
  },
  // A flame is three nested, faceted tongues of solid colour that lick and twist
  flame(size,cool){
    if(!this.fg){const mk=(cs)=>{const P=[],C=[];cs.forEach(([c,k,y0],q)=>{const pr=[[0,0],[.3,.1],[.42,.32],[.3,.68],[.17,1.05],[.05,1.45],[0,1.7]],k3=lin(c),n=7,pt=(i,j)=>{const [rr,y]=pr[i],t=j/n*6.283+y*1.3+q;return[Math.sin(t)*rr*k+Math.sin(y*3+q)*.09*y,y0+y*k,Math.cos(t)*rr*k+Math.cos(y*2.4)*.05*y]};
        for(let i=0;i<pr.length-1;i++)for(let j=0;j<n;j++)for(const v of [pt(i,j),pt(i,j+1),pt(i+1,j+1),pt(i,j),pt(i+1,j+1),pt(i+1,j)]){P.push(...v);const s=.82+.3*(j%2)+.12*i/6;C.push(k3.r*s,k3.g*s,k3.b*s)}});
        const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));return g};
      this.fg=[[[['#d40018',1,0]],[['#ff2338',.7,0]],[['#ffd0d0',.36,0]]].map(mk),[[['#ff6a12',1,0]],[['#ffb52a',.7,0]],[['#fff0a0',.4,0]]].map(mk),[[['#2f7df0',1,0]],[['#66ccff',.7,0]],[['#effcff',.4,0]]].map(mk)];
      this.fms=[.72,.85,1].map(o=>new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:o,depthWrite:false,fog:false,toneMapped:false}))}
    const m=new THREE.Group();this.fg[cool===true?2:cool===false?0:1].forEach((g,i)=>{const q=new THREE.Mesh(g,this.fms[i]);q.renderOrder=6+i;m.add(q)});m.scale.setScalar(size);m.userData={f:1,s:size,h:1,p:rand(9),w:rand(.8,1.3)};this.flames.push(m);return m},
  burst(p,n,r,size,d=.7,cool){ // a ring of fire running outwards
    return Promise.all(Array.from({length:n},(_,i)=>{const t=i/n*6.283,m=this.addTemp(this.flame(size,cool));m.userData.h=0;return this.tw(d,k=>{m.position.set(p.x+Math.sin(t)*r*k,p.y,p.z+Math.cos(t)*r*k);m.userData.h=Math.sin(Math.min(1,k*1.05)*3.1416)},E.out).then(()=>this.drop(m))}))},
  // ---- speed: afterimages, blade streaks, frozen impact frames ----
  ghost(F){const mat=new THREE.MeshBasicMaterial({color:lin(ARMY[F.side].glow),transparent:true,opacity:.17,blending:THREE.AdditiveBlending,depthWrite:false}),g=new THREE.Group();F.g.updateMatrixWorld(true);F.g.traverse(m=>{if(!m.isMesh||m===F.hit||m.userData.glow)return;const q=new THREE.Mesh(m.geometry,mat);q.matrixAutoUpdate=false;q.matrix.copy(m.matrixWorld);g.add(q)});this.S.add(g);this.ghosts.push({g,mat,l:.2})},
  streaks(F,k){
    if(!F.rib){F.rib=EDGE[F.type].map(e=>{const n=54,g=new THREE.BufferGeometry(),I=[];g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*6),3));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*6),3));for(let i=0;i<n-1;i++)I.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);g.setIndex(I);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:2,fog:false,toneMapped:false}));m.frustumCulled=false;m.renderOrder=4;return{e,m,n,q:[]}});F.lp=F.g.position.clone();F.gt=0}
    const c=lin(ARMY[F.side].glow);F.g.updateMatrixWorld(true);
    for(const R of F.rib){if(!R.m.parent)this.S.add(R.m);const M=F.b[R.e[0]].matrixWorld,a=V3(0,R.e[1],0).applyMatrix4(M),b=V3(0,R.e[2],0).applyMatrix4(M),l=R.q[0],v=l?b.distanceTo(l.b)/Math.max(k,.001):0;
      R.q.forEach(o=>o.l-=k/.13);while(R.q.length&&R.q[R.q.length-1].l<=0)R.q.pop();const pw=Math.min(1,Math.max(0,(v-7)/9));
      if(l&&pw>0&&l.b.distanceTo(b)<2.6){const o=R.q[Math.min(5,R.q.length-1)],mid=4,cm=(p0,p1,p2,u)=>{const t0=p2.clone().sub(p0).multiplyScalar(.5),t1=p2.clone().sub(p1),u2=u*u,u3=u2*u;return p1.clone().multiplyScalar(2*u3-3*u2+1).addScaledVector(t0,u3-2*u2+u).addScaledVector(p2,3*u2-2*u3).addScaledVector(t1,u3-u2)},near=o.b.distanceTo(l.b)<1.6;for(let i=1;i<=mid;i++){const u=i/(mid+1);R.q.unshift({a:near?cm(o.a,l.a,a,u):l.a.clone().lerp(a,u),b:near?cm(o.b,l.b,b,u):l.b.clone().lerp(b,u),l:1-(k/.13)*(1-u)*.0,p:pw})}}
      R.q.unshift({a,b,l:1,p:pw});R.q.length=Math.min(R.q.length,R.n);
      const P=R.m.geometry.attributes.position,C=R.m.geometry.attributes.color;for(let i=0;i<R.n;i++){const o=R.q[Math.min(i,R.q.length-1)],f=i<R.q.length?Math.max(0,o.l)*o.p:0;P.setXYZ(i*2,o.a.x,o.a.y,o.a.z);P.setXYZ(i*2+1,o.b.x,o.b.y,o.b.z);C.setXYZ(i*2,0,0,0);C.setXYZ(i*2+1,(c.r*.8+.12)*f*f,(c.g*.8+.12)*f*f,(c.b*.8+.12)*f*f)}P.needsUpdate=C.needsUpdate=true}
    F.gt-=k;const sp=F.lp.distanceTo(F.g.position)/Math.max(k,.001);F.lp.copy(F.g.position);if(sp>6&&F.gt<=0&&this.ghosts.length<12){F.gt=.035;this.ghost(F)}},
  unstreak(F){if(F.rib)F.rib.forEach(R=>{R.q=[];this.S.remove(R.m)})},
  // A column of coloured light over a square: the verdict on a move
  beacon(s,col){
    if(this.still||this.mode==='off')return;const p=at(s),t=this.beamT||(this.beamT=this.tex(64,(x,n)=>{const g=x.createLinearGradient(0,0,0,n);g.addColorStop(0,'#000');g.addColorStop(1,'#fff');x.fillStyle=g;x.fillRect(0,0,n,n)}));
    const m=[.47,.4].map((q,i)=>{const b=this.addTemp(new THREE.Mesh(new THREE.CylinderGeometry(q,q,1,i?28:4,1,true),this.glowMat(col,.8)));b.material.map=t;if(!i)b.rotation.y=Math.PI/4;b.position.set(p.x,.5,p.z);return b});m[0].scale.x=m[0].scale.z=1.38;
    this.ring(p,col,1.5,.55);this.ring(p,col,.95,.8);this.sparks(p.clone().setY(.3),col,22,2.6,2);
    return this.tw(1.25,(k,q)=>{const h=2.6*Math.min(1,q*7),o=q<.55?1:1-(q-.55)/.45;m.forEach((b,i)=>{b.scale.y=Math.max(.01,h*(i?.8:1));b.position.y=b.scale.y/2;b.material.opacity=o*(i?.4:.75)});this.flashL.color.copy(lin(col));this.flashL.position.set(p.x,1.3,p.z);this.flashL.intensity=5*o},E.lin).then(()=>m.forEach(b=>this.drop(b)))},
  impact(p,power=1){ // hold the frame, flare, and pull speed lines towards the hit
    if(this.rate>3||this.still)return;this.stopT=Math.max(this.stopT,.045+.05*power);this.kick=Math.max(this.kick,2.5*power);this.roll=rand(-1,1)*.03*power;
    const m=this.addTemp(new THREE.Sprite(this.starM||(this.starM=new THREE.SpriteMaterial({map:this.tex(256,(x,n)=>{x.translate(128,128);const g=x.createRadialGradient(0,0,0,0,0,126);g.addColorStop(0,'#fff');g.addColorStop(.35,'#fff');g.addColorStop(1,'#ffd9a000');x.fillStyle=g;for(let i=0;i<14;i++){x.rotate(6.283/14);const l=i%2?126:rand(60,95),w=i%2?9:6;x.beginPath();x.moveTo(-w,0);x.lineTo(0,-l);x.lineTo(w,0);x.fill()}x.beginPath();x.arc(0,0,20,0,7);x.fill()}),transparent:true,blending:THREE.AdditiveBlending,depthTest:false,depthWrite:false,fog:false}))));m.position.copy(p);if(m.position.y<.3)m.position.y=.5;m.material.rotation=rand(3);
    this.tw(.16,k=>m.scale.setScalar((.5+1.5*k)*(1-k*k*.9)*1.5*power),E.out).then(()=>this.drop(m));
    const q=m.position.clone().project(this.C);if(this.cb.lines&&this.mode==='cine')this.cb.lines((q.x+1)*50,(1-q.y)*50,power)},
  // ---- time ----
  tw(d,fn,ease=E.io){return new Promise(r=>this.tweens.push({t:0,d,fn,ease,r}))}, wait(d){return this.tw(d,()=>{})},
  update(dt,T){
    let k=dt*this.rate;const real=dt;if(this.stopT>0){this.stopT-=dt;k*=.03}else if(this.slowT>0){this.slowT-=dt;k*=.32}
    this.R.shadowMap.needsUpdate=this.busy||this.frags.length>0||this.fresh>0||this.picked>=0;if(this.fresh>0)this.fresh--;
    for(const w of this.tweens.slice()){w.t+=k;const q=Math.min(1,w.t/w.d);w.fn(w.ease(q),q);if(q>=1){const i=this.tweens.indexOf(w);if(i>=0){this.tweens.splice(i,1);w.r()}}}
    // fragments
    const floor=p=>Math.abs(p.x)<4.7&&Math.abs(p.z)<4.7?0:Math.abs(p.x)<5.2&&Math.abs(p.z)<5.2?-.18:-.8;
    this.frags=this.frags.filter(f=>{f.l-=k;const m=f.m;if(f.rise){f.v.y+=f.rise*k;f.v.multiplyScalar(1-k);if(Math.random()<.3)this.trail(m.position,'#ff7a30',.16,1)}else f.v.y-=9.8*k;m.position.addScaledVector(f.v,k);const y=floor(m.position)+f.r;if(m.position.y<y&&!f.rise){m.position.y=y;if(f.v.y<-1.6)f.v.y*=-.32;else f.v.y=0;f.v.x*=.72;f.v.z*=.72;f.w.multiplyScalar(.6)}m.rotation.x+=f.w.x*k;m.rotation.y+=f.w.y*k;m.rotation.z+=f.w.z*k;if(f.l<.5)m.scale.setScalar(Math.max(.001,f.l*2));if(f.l<=0){this.S.remove(m);m.geometry.dispose();return false}return true});
    const o=this._o||(this._o=new THREE.Object3D());this.rk.forEach((q,i)=>{if(q.l>0){q.l-=k;q.v.y-=9.8*k;q.p.addScaledVector(q.v,k);const y=floor(q.p)+q.s*.6;if(q.p.y<y){q.p.y=y;q.v.y*=-.35;q.v.x*=.7;q.v.z*=.7}q.r+=q.v.length()*k*3}o.position.copy(q.p);o.rotation.set(q.r,q.r*.7,0);o.scale.setScalar(q.l>0?q.s*Math.min(1,q.l*2):.0001);o.updateMatrix();this.rocks.setMatrixAt(i,o.matrix)});this.rocks.instanceMatrix.needsUpdate=true;
    if(this.busy){for(const F of this.figs.values())if(F.act)this.streaks(F,k);}
    this.ghosts=this.ghosts.filter(o=>{o.l-=k;o.mat.opacity=Math.max(0,o.l/.2)*.17;if(o.l<=0){this.S.remove(o.g);o.mat.dispose();return false}return true});
    this.flames=this.flames.filter(m=>{const u=m.userData;if(u.dead)return false;const w=T*u.w*9+u.p;m.scale.set(u.s*(1+.13*Math.sin(w*1.3))*Math.min(1,u.h*2),Math.max(.001,u.s*u.h*(1+.2*Math.sin(w)+.1*Math.sin(w*2.7))),u.s*(1+.13*Math.cos(w*1.1))*Math.min(1,u.h*2));m.rotation.y=T*u.w*1.7+u.p;return true});
    // flames, motes, particles
    for(const [x,y,z] of this.torch)if(Math.random()<dt*14)this.puff(this.sparkP,V3(x+rand(-.22,.22),y,z+rand(-.22,.22)),{v:V3(rand(-.1,.1),rand(.9,1.9),rand(-.1,.1)),l:rand(.4,.85),s:rand(.06,.13),c:lin(Math.random()<.5?'#ff7a22':'#ffb347'),a:.9});
    if(Math.random()<dt*9){const m=this.motes[rand(70)|0];this.puff(this.sparkP,m,{v:V3(rand(-.12,.12),rand(-.02,.1),rand(-.12,.12)),l:rand(2,4),s:.045,c:lin('#a9dbe6'),a:.6})}
    for(const pl of [this.dustP,this.sparkP]){pl.p.forEach((q,i)=>{const A=i*4;if(q.l>0){q.l-=k||dt;const u=Math.max(0,q.l/q.L);q.vy-=q.g*k;if(q.dr){const f=1-Math.min(1,q.dr*k);q.vx*=f;q.vy*=f;q.vz*=f}q.x+=q.vx*k;q.y+=q.vy*k;q.z+=q.vz*k;pl.P[i*3]=q.x;pl.P[i*3+1]=q.y;pl.P[i*3+2]=q.z;pl.C[A]=q.c.r;pl.C[A+1]=q.c.g;pl.C[A+2]=q.c.b;pl.C[A+3]=q.a*Math.min(1,u*2.5);pl.Z[i]=q.s*(1+q.gr*(1-u))}else{pl.C[A+3]=0;pl.Z[i]=0}});for(const n of ['position','c','z'])pl.g.attributes[n].needsUpdate=true;pl.m.uniforms.h.value=this.R.domElement.height*1.5}
    this.tl.forEach((l,i)=>l.intensity=3+Math.sin(T*9+i*2)*.18+Math.sin(T*23+i)*.14);this.flashL.intensity*=Math.exp(-7*dt);
    this.mm.sel.opacity=.65+.2*Math.sin(T*4);this.mm.chk.opacity=.55+.4*Math.sin(T*6);this.mm.cap.opacity=.75+.25*Math.sin(T*5);
    // the chosen piece wakes up
    for(const [s,F] of this.figs){const up=s===this.picked&&!this.busy;F.lift=(F.lift||0)+((up?1:0)-(F.lift||0))*Math.min(1,dt*9);if(!this.busy&&(F.lift>.002||F.was)){F.b.body.position.y=F.lift*(.1+.03*Math.sin(T*3));F.b.head.rotation.y=F.lift*Math.sin(T*1.8)*.3;F.was=F.lift>.002}}
    this.camera(dt);
  },
  camera(dt){
    const c=this.cam,r=Math.max(14.2,5.15/this.wide+3)*c.zoom,p=V3(Math.sin(c.th)*Math.sin(c.ph),Math.cos(c.ph),Math.cos(c.th)*Math.sin(c.ph)).multiplyScalar(r),l=V3(0,this.lookY||1.1,0);
    let k=1-Math.exp(-dt*(this.snap?99:6));if(c.cine){const q=c.cine;q.t=(q.t||0)+dt;const a=(q.spin??.13)*(q.t-.6),x=q.p.x-q.l.x,z=q.p.z-q.l.z;p.set(q.l.x+x*Math.cos(a)-z*Math.sin(a),q.p.y,q.l.z+x*Math.sin(a)+z*Math.cos(a));l.copy(q.l);if(q.on&&!q.on.gone)l.lerp(V3(q.on.g.position.x,1,q.on.g.position.z),.45);let hi=0;if(!q.all){for(const F of this.figs.values())if(F.act)hi=Math.max(hi,F.g.position.y);if(this.victim&&!this.victim.gone)hi=Math.max(hi,this.victim.g.position.y)}hi=Math.max(0,hi-.25);q.hi=(q.hi||0)+(hi-(q.hi||0))*(1-Math.exp(-dt*9));if(q.hi>.01){const o=p.clone().sub(l);p.addScaledVector(o,q.hi*.17);p.y+=q.hi*.12;l.y+=q.hi*.62}k=1-Math.exp(-dt*(q.fast||5)*Math.max(1,this.rate)*(q.hi>.2?1.6:1))}this.kick*=Math.exp(-9*dt);this.roll*=Math.exp(-8*dt);const fv=(this.fov0||36)-this.kick;if(Math.abs(fv-this.C.fov)>.02){this.C.fov=fv;this.C.updateProjectionMatrix()}this.snap=false;
    this.cp.lerp(p,k);this.cl.lerp(l,k);this.C.position.copy(this.cp);this.shakeAmt*=Math.exp(-6*dt);const s=this.still?0:this.shakeAmt;this.C.position.x+=rand(-s,s);this.C.position.y+=rand(-s,s);this.C.lookAt(this.cl);if(!this.still)this.C.rotateZ(this.roll);
    // statues standing between the camera and the fight step out of the shot
    const cam=this.C.position,H=this.walls;H.s.visible=cam.z<9.5;H.n.visible=cam.z>-9.5;H.e.visible=cam.x<7;H.w.visible=cam.x>-7;const ax=this.cl.x-cam.x,az=this.cl.z-cam.z,q=ax*ax+az*az;for(const F of this.figs.values()){let v=true;if(c.cine&&!c.cine.all&&!F.act&&q>1){const x=F.g.position.x-cam.x,z=F.g.position.z-cam.z,t=(x*ax+z*az)/q;if(t>-.25&&t<.8)v=Math.hypot(x-ax*t,z-az*t)> (t<.35?1.05:.55+.5*t)}if(c.cine&&c.cine.guard===F.side){const x=F.g.position.x-c.cine.at.x,z=F.g.position.z-c.cine.at.z;if(Math.hypot(x,z)<2.4&&x*(cam.x-c.cine.at.x)+z*(cam.z-c.cine.at.z)>-.4)v=false}if(!F.gone&&!(F===this.victim))F.g.visible=v}
  },
  // Film the fight from the side nearest the viewer
  film(a,b,close=1){if(this.mode!=='cine'||this.still)return;const mid=a.clone().add(b).multiplyScalar(.5),d=b.clone().sub(a).setY(0).normalize(),side=V3(-d.z,0,d.x),cd=V3(Math.sin(this.cam.th),0,Math.cos(this.cam.th));if(side.dot(cd)<0)side.negate();const L=Math.min(4,a.distanceTo(b)),w=Math.max(1,.36/this.wide);
    const p=mid.clone().addScaledVector(side.multiplyScalar(.75).addScaledVector(cd,.55).normalize(),(2.9+L*.72)*close*w);p.y=(1.25+L*.3)*close*w+.2;this.cam.cine={p,l:mid.clone().lerp(b,.4).setY(.8)}},
  // ---- pieces on squares ----
  place(F,s){F.g.position.copy(at(s));F.g.rotation.set(0,F.side>0?Math.PI:0,0);rest(F)},
  set(b,dead=[],keep){ // keep: the figures already stand right, only the fallen change
    if(!this.ok)return;const spare=[];if(!keep){this.stop();for(const [s,F] of this.figs)if(F.gone||b[s]!==F.piece){this.figs.delete(s);if(!F.gone)spare.push(F);else this.S.remove(F.g)}
    for(let s=0;s<120;s++){if(s&0x88||!b[s]){continue}let F=this.figs.get(s);if(!F){const i=spare.findIndex(q=>q.piece===b[s]);F=i>=0?spare.splice(i,1)[0]:figure(b[s]);this.figs.set(s,F)}if(!F.g.parent)this.S.add(F.g);this.place(F,s)}
    spare.forEach(F=>this.S.remove(F.g))}
    // fallen pieces lie beside the board
    const key=dead.join();if(key!==this.dkey){this.dkey=key;this.dead.forEach(F=>this.S.remove(F.g));const n={1:0,'-1':0};this.dead=dead.map(p=>{const F=figure(p),c=F.side,i=n[c]++;F.hit.visible=false;F.g.position.set((i>7?6.55:5.55)*c,i>7?-.62:-.45,c*(3.6-(i%8)*1.02));F.g.rotation.set(-Math.PI/2+.12,0,c*(1.2+(i*37%10)/12),'YXZ');F.g.scale.setScalar(.62);F.b.head.rotation.z=.5;F.g.traverse(m=>{if(m.userData.glow)m.visible=false});this.S.add(F.g);return F})}
    // a fight cut short can leave its victim, or a half-made queen, standing about: nothing stays that is not on the board or beside it
    const known=new Set([...this.figs.values(),...this.dead].map(F=>F.g));for(const o of this.S.children.slice())if(o.userData.fig&&!known.has(o)){this.unstreak(o.userData.fig);this.S.remove(o)}
  },
  stop(){if(this.cb&&this.cb.epic){this.cb.epic(false);this.cb.cut(false)}this.dead.forEach(F=>F.g.visible=true);this.tweens.length=0;this.rate=1;this.busy=false;this.cam.cine=null;this.temp.forEach(o=>{if(o.userData.f)o.userData.dead=1;this.S.remove(o)});this.temp=[];this.ghosts.forEach(o=>this.S.remove(o.g));this.ghosts=[];this.stopT=this.slowT=0;this.fresh=3;for(const F of this.figs.values())this.unstreak(F);if(this.victim){this.unstreak(this.victim);this.victim=null}this.caption('')},
  caption(t){this.cb&&this.cb.caption(t)},
  // ---- looking around and picking ----
  pick(x,y){
    const r=this.R.domElement.getBoundingClientRect(),q=this.rc||(this.rc=new THREE.Raycaster());q.setFromCamera({x:(x-r.left)/r.width*2-1,y:1-(y-r.top)/r.height*2},this.C);const out=[];
    const h=q.intersectObjects([...this.figs.values()].map(F=>F.hit))[0];if(h)for(const [s,F] of this.figs)if(F===h.object.userData.fig)out.push(s);
    const t=-q.ray.origin.y/q.ray.direction.y,px=q.ray.origin.x+q.ray.direction.x*t,pz=q.ray.origin.z+q.ray.direction.z*t,f=Math.floor(px+4),k=Math.floor(4-pz);if(t>0&&f>=0&&f<8&&k>=0&&k<8){out.push(k*16+f);out.near=Math.hypot(px+4-f-.5,4-pz-k-.5)<.34}return out},
  input(c){
    const P=new Map();let moved=0,gap=0;
    c.addEventListener('pointerdown',e=>{P.set(e.pointerId,[e.clientX,e.clientY]);moved=P.size>1?99:0;gap=0;try{c.setPointerCapture(e.pointerId)}catch(_){}});
    c.addEventListener('pointermove',e=>{const q=P.get(e.pointerId);if(!q){if(e.pointerType!=='touch')this.cb.hover(this.pick(e.clientX,e.clientY));return}const dx=e.clientX-q[0],dy=e.clientY-q[1];
      if(P.size===1){moved+=Math.hypot(dx,dy);if(moved>7){this.cam.th-=dx*.006;if(e.pointerType!=='touch')this.cam.ph=Math.min(1.28,Math.max(.12,this.cam.ph-dy*.005))}}
      P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size===2){const [a,b]=[...P.values()],g=Math.hypot(a[0]-b[0],a[1]-b[1]);if(gap)this.zoom(gap/g);gap=g}});
    const up=e=>{if(P.delete(e.pointerId)&&e.type==='pointerup'&&moved<=7){if(this.busy)this.skip();else this.cb.tap(this.pick(e.clientX,e.clientY))}};c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);
    c.addEventListener('wheel',e=>{if(!e.ctrlKey&&!document.fullscreenElement&&innerWidth<900)return;e.preventDefault();this.zoom(Math.exp(e.deltaY*.0012))},{passive:false});
  },
  zoom(f){this.cam.zoom=Math.min(1.5,Math.max(.45,this.cam.zoom*f))}, skip(){this.rate=9},
  view(side){this.cam.th=side>0?0:Math.PI;this.cam.ph=.78;this.cam.zoom=1},
  // ---- sounds, all synthesised ----
  snd(n,p=1){
    if(!this.sound||!this.ac||this.ac.state!=='running'||this.rate>3)return;const a=this.ac,t=a.currentTime;if(!this.nb){this.nb=a.createBuffer(1,a.sampleRate*1.5,a.sampleRate);const d=this.nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
    const noise=(f,q,d,v,f2=f,type='lowpass',w=0)=>{const s=a.createBufferSource(),b=a.createBiquadFilter(),g=a.createGain();s.buffer=this.nb;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t+w);b.frequency.exponentialRampToValueAtTime(f2,t+w+d);g.gain.setValueAtTime(0,t+w);g.gain.linearRampToValueAtTime(v,t+w+.008);g.gain.exponentialRampToValueAtTime(.001,t+w+d);s.connect(b).connect(g).connect(this.out);s.start(t+w,rand(.3));s.stop(t+w+d)},
      tone=(f,d,v,f2=f,type='sine',w=0)=>{const o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(f,t+w);o.frequency.exponentialRampToValueAtTime(f2,t+w+d);g.gain.setValueAtTime(0,t+w);g.gain.linearRampToValueAtTime(v,t+w+.01);g.gain.exponentialRampToValueAtTime(.001,t+w+d);o.connect(g).connect(this.out);o.start(t+w);o.stop(t+w+d)};
    if(n==='step'){noise(300*p,1,.13,.25,90);tone(80*p,.1,.2,45)}if(n==='grind')noise(500*p,2,.5,.16,260,'bandpass');
    if(n==='hit'){noise(1400,.7,.28,.7,120);tone(120,.3,.8,34)}if(n==='slam'){noise(900,.7,.6,.9,60);tone(75,.7,1,24)}
    if(n==='crumble')for(let i=0;i<9;i++)noise(rand(300,1500),1.5,rand(.06,.2),.35*(1-i/11),200,'bandpass',i*rand(.04,.1));
    if(n==='whoosh')noise(400,2,.32,.3,1900,'bandpass');if(n==='clang'){for(const f of [523,1170,1733,2641])tone(f*p,.5,.09,f*p*.99,'triangle');noise(4000,1,.06,.3,1500,'highpass')}
    if(n==='bolt'){noise(6000,.5,.5,.8,200);tone(60,.5,.6,30)}if(n==='magic'){[1,1.5,2.02].forEach((k,i)=>tone(220*k*p,.8,.1,440*k*p,'sine',i*.05));noise(2500,6,.7,.06,5000,'bandpass')}
    if(n==='slash'){noise(1200,1.2,.16,.42,6500,'bandpass');noise(5200,3,.1,.16,2400,'bandpass',.03)}if(n==='fire'){noise(260,.6,1.2,.7,900);noise(1800,.8,.7,.16,500,'bandpass',.05)}if(n==='boomfire'){noise(1500,.5,1.1,1,70);tone(90,.9,1,22)}if(n==='charge'){tone(90,.9,.22,520,'sawtooth');noise(300,3,.9,.2,3200,'bandpass')}
    if(n==='gallop')for(let i=0;i<3;i++)noise(500,1,.07,.3,140,'lowpass',i*.08);
  },
  wake(){if(!this.ac&&(self.AudioContext||self.webkitAudioContext)){try{this.ac=new (self.AudioContext||self.webkitAudioContext)();const c=this.ac.createDynamicsCompressor(),g=this.ac.createGain();g.gain.value=.55;this.out=g;g.connect(c).connect(this.ac.destination)}catch(e){}}if(this.ac&&this.ac.state==='suspended')this.ac.resume().catch(()=>{})}
};
