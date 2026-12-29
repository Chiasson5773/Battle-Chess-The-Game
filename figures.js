// The two stone armies, in chunky fantasy plate. Each figure is a few merged meshes, one per moving part ("bone").
const lin=h=>new THREE.Color(h).convertSRGBToLinear();
const ARMY={1:{stone:'#ebe3d0',steel:'#c4d0d8',trim:'#d6a640',dark:'#77736c',cloth:'#2f62a3',cloth2:'#4f86c4',leather:'#7b5736',glow:'#8fe3ff'},
 '-1':{stone:'#4c4856',steel:'#625d6e',trim:'#b5411f',dark:'#2a262f',cloth:'#7b1a17',cloth2:'#a32c20',leather:'#3a2620',glow:'#ff5a2a'}};
const METAL=new Set([1,-1].flatMap(c=>[ARMY[c].steel,ARMY[c].trim]));
const PI=Math.PI, small=typeof innerWidth!=='undefined'&&Math.min(innerWidth,innerHeight)<500, SEG=small?14:22;
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const raw=(P,I,flat)=>{let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));const U=[];for(let i=0;i<P.length;i+=3)U.push(P[i]*2+P[i+2],P[i+1]*2);g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);if(flat)g=g.toNonIndexed();g.computeVertexNormals();return g};
const G={
  cyl:(a,b,h,n=SEG)=>new THREE.CylinderGeometry(a,b,h,n),cone:(r,h,n=10)=>new THREE.ConeGeometry(r,h,n),
  box:(x,y,z)=>new THREE.BoxGeometry(x,y,z),ball:(r,n=SEG)=>new THREE.SphereGeometry(r,n,Math.ceil(n*.7)),
  dome:(r,n=SEG,k=.5)=>new THREE.SphereGeometry(r,n,Math.ceil(n*.4),0,PI*2,0,PI*k),
  rock:(r,d=0)=>new THREE.DodecahedronGeometry(r,d),gem:r=>new THREE.OctahedronGeometry(r,0),ring:(r,t,n=SEG,k=7)=>new THREE.TorusGeometry(r,t,k,n),
  // box with bevelled edges
  plate:(x,y,z,b=.012)=>{const s=new THREE.Shape(),w=x/2-b,h=y/2-b;s.moveTo(-w,-h);s.lineTo(w,-h);s.lineTo(w,h);s.lineTo(-w,h);const g=new THREE.ExtrudeGeometry(s,{depth:Math.max(.002,z-2*b),bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:1});g.translate(0,0,-z/2+b);return g},
  // turned shape: rounded where the outline is gentle, creased where it turns sharply; folds ripples the hem like cloth
  lathe:(p,n=SEG,folds=0,k=9)=>{const P=[],N=[],U=[],s=p.slice(1).map((q,i)=>{const x=q[1]-p[i][1],y=p[i][0]-q[0],l=Math.hypot(x,y)||1;return[x/l,y/l]}),top=p[p.length-1][1];
    const nm=(i,j)=>{const a=s[i],b=s[j];return b&&a[0]*b[0]+a[1]*b[1]>.78?[(a[0]+b[0])/2,(a[1]+b[1])/2]:a};
    const pt=(q,t)=>{const r=q[0]*(1+folds*Math.cos(k*t)*Math.max(0,1-q[1]/top)**1.5);return[Math.sin(t)*r,q[1],Math.cos(t)*r]};
    for(let i=0;i<s.length;i++){const A=nm(i,i-1),B=nm(i,i+1);for(let j=0;j<n;j++){const t=j/n*2*PI,u=(j+1)/n*2*PI;for(const [q,m,w,v] of [[p[i],A,t,0],[p[i],A,u,0],[p[i+1],B,u,1],[p[i],A,t,0],[p[i+1],B,u,1],[p[i+1],B,t,1]]){P.push(...pt(q,w));N.push(Math.sin(w)*m[0],m[1],Math.cos(w)*m[0]);U.push(w/2,q[1]*2)}}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));return g},
  // round limb along a curve with changing thickness
  tube:(pts,rad,n=10,m=14)=>{const c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),P=[],I=[],X=new THREE.Vector3(1,0,0);for(let i=0;i<=m;i++){const t=i/m,o=c.getPoint(t),d=c.getTangent(t),a=X.clone().addScaledVector(d,-X.dot(d)).normalize(),b=d.clone().cross(a),k=t*(rad.length-1),f=Math.floor(k),r=rad[f]+((rad[f+1]??rad[f])-rad[f])*(k-f);for(let j=0;j<n;j++){const u=j/n*2*PI;P.push(o.x+(a.x*Math.cos(u)+b.x*Math.sin(u))*r,o.y+(a.y*Math.cos(u)+b.y*Math.sin(u))*r,o.z+(a.z*Math.cos(u)+b.z*Math.sin(u))*r);if(i<m){const q=i*n+j,w=i*n+(j+1)%n;I.push(q,w,q+n,w,w+n,q+n)}}}return raw(P,I)},
  // forged blade: sections of [height, half width, half thickness, sideways bend], with a groove down the middle
  blade:s=>{const P=[],I=[],n=8;s.forEach(([y,w,t,x=0])=>{for(const [a,b] of [[1,0],[.5,1],[0,.6],[-.5,1],[-1,0],[-.5,-1],[0,-.6],[.5,-1]])P.push(x+a*w,y,b*t)});for(let i=0;i<s.length-1;i++)for(let j=0;j<n;j++){const q=i*n+j,w=i*n+(j+1)%n;I.push(q,q+n,w,w,q+n,w+n)}return raw(P,I,true)},
  // hanging cloth: width at the top and bottom, height, bow and number of folds
  drape:(w0,w1,h,bow,folds,nx=16,ny=9)=>{const P=[],I=[];for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const u=i/nx*2-1,v=j/ny,w=w0+(w1-w0)*v;P.push(u*w/2,-v*h,-bow*(1-u*u)*(.5+v)-.09*v*v+Math.cos(u*PI*folds)*.022*v);if(i<nx&&j<ny){const q=j*(nx+1)+i;I.push(q,q+1,q+nx+1,q+1,q+nx+2,q+nx+1)}}return raw(P,I)}
};
function merge(parts,grime){ // parts: [geometry,color,x,y,z,rx,ry,rz,sx,sy,sz]
  const P=[],N=[],U=[],C=[],M=[],m=new THREE.Matrix4(),nm=new THREE.Matrix3(),q=new THREE.Quaternion(),v=new THREE.Vector3();
  for(const [g0,c,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx] of parts){
    const g=g0.index?g0.toNonIndexed():g0,p=g.attributes.position,u=g.attributes.uv,n=g.attributes.normal,k=lin(c),mt=METAL.has(c)?1:0;
    m.compose(new THREE.Vector3(x,y,z),q.setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(sx,sy,sz));nm.getNormalMatrix(m);
    const j=.95+Math.random()*.1;
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i).applyMatrix4(m);P.push(v.x,v.y,v.z);const s=j*(grime?.55+.45*Math.min(1,Math.max(0,v.y/grime)):1);C.push(k.r*s,k.g*s,k.b*s);
      v.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();N.push(v.x,v.y,v.z);U.push(u?u.getX(i)*1.5:0,u?u.getY(i)*1.5:0);M.push(mt);
    }
  }
  const g=new THREE.BufferGeometry();for(const [n,a,k] of [['position',P,3],['normal',N,3],['uv',U,2],['color',C,3],['mt',M,1]])g.setAttribute(n,new THREE.Float32BufferAttribute(a,k));return g;
}
const sway=(t,r)=>[Math.sin(t)*r,Math.cos(t)*r];
// an armoured arm hanging from the shoulder: o = +1 left, -1 right
const arm=(a,L,r,o,big=1)=>[[G.tube([[0,0,0],[o*.012,-L*.45,0],[0,-L*.92,.01]],[r*1.05,r*.85,r*.7],10,10),a.stone],
  ...[0,1,2].map(i=>[G.dome(r*(1.75-.22*i)*big,16,.52),i%2?a.trim:a.steel,o*.012*i,.035-.05*i,0,0,0,-o*(.35+.12*i),1,.8,1.05]),
  [G.ball(r*1.02,12),a.steel,o*.012,-L*.46,0],[G.cone(r*.5,r*1.3,8),a.trim,o*.012,-L*.46,-r*.9,-PI/2],
  [G.lathe([[r*.78,-L*.9],[r*1.02,-L*.86],[r*1.05,-L*.6],[r*1.25,-L*.55],[r*1.1,-L*.53]],14),a.steel],[G.ring(r*1.2,r*.13,16),a.trim,0,-L*.56,0,PI/2],
  [G.plate(r*1.7,r*1.5,r*1.7,r*.2),a.leather,0,-L,.005],...seq(4,i=>[G.plate(r*.36,r*1.1,r*.42,r*.1),a.steel,(i-1.5)*r*.42,-L*1.04,r*.9])];
const eyes=(y,z,w=.05,s=.05)=>[-1,1].map(o=>[G.plate(s,.026,.03,.006),'#fff',o*w,y,z]);
const rivets=(n,r,y,z,s=.011)=>seq(n,i=>{const [x,q]=sway(i/n*2*PI,r);return[G.ball(s,6),y.c,x,y.y+(z?q:0),z?z:q]});
// Every figure faces +z. A bone is {at:[x,y,z], in:parent, parts, glow}.
const SPEC=[,
()=>({ // pawn: foot soldier in mail with a leaf spear and round shield
  h:1,body:{parts:a=>[[G.lathe([[0,0],[.26,0],[.265,.03],[.235,.1],[.19,.24],[.165,.34],[.185,.44],[.2,.53],[.17,.61],[.08,.68]],SEG,.07,10),a.stone],
    [G.lathe([[.272,.012],[.285,.035],[.262,.07]],SEG,.07,10),a.trim],...[0,1,2].map(i=>[G.lathe([[.236-.022*i,.13+.07*i],[.226-.02*i,.2+.07*i],[.2-.012*i,.215+.07*i]],SEG,.03,10),i%2?a.dark:a.steel]),
    [G.lathe([[.18,.36],[.205,.44],[.222,.53],[.188,.61],[.1,.665]]),a.steel],[G.plate(.02,.23,.03,.006),a.trim,0,.5,.212,-.1],[G.ring(.183,.022),a.leather,0,.35,0,PI/2],[G.plate(.075,.06,.03),a.trim,0,.35,.195],
    [G.drape(.15,.17,.27,-.02,2,8,6),a.cloth,0,.34,.2,-.16],[G.drape(.15,.17,.27,.02,2,8,6),a.cloth,0,.34,-.2,.16],[G.ring(.1,.026),a.trim,0,.655,0,PI/2],...rivets(10,.2,{c:a.trim,y:.565}),
    ...[-1,1].map(o=>[G.ball(.075,12),a.leather,o*.09,.03,.19,0,0,0,1,.7,1.5])]},
  head:{at:[0,.66,0],parts:a=>[[G.ball(.14),a.stone,0,.12,0],[G.dome(.172,SEG,.5),a.steel,0,.15,0,0,0,0,1,1.1,1],[G.lathe([[.168,.13],[.235,.115],[.24,.128],[.172,.165]]),a.steel],[G.ring(.236,.011,26),a.trim,0,.121,0,PI/2],
    [G.plate(.032,.14,.03,.008),a.steel,0,.1,.168],[G.plate(.022,.05,.34,.006),a.trim,0,.33,-.005],...seq(7,i=>[G.blade([[0,.03,.018],[.07,.034,.016],[.13,.004,.004]]),a.cloth2,0,.33-Math.abs(i-2.4)*.018,.11-i*.045,.15-i*.12,PI/2]),
    ...[-1,1].map(o=>[G.plate(.035,.13,.1,.01),a.steel,o*.145,.06,.03]),...rivets(12,.176,{c:a.trim,y:.185},0,.01)],glow:eyes(.115,.135,.055,.055)},
  armR:{at:[-.22,.58,.02],parts:a=>arm(a,.26,.052,-1)},
  weapon:{at:[0,-.26,0],in:'armR',parts:a=>[[G.cyl(.017,.019,1.02,10),a.leather,0,.18,0],...seq(5,i=>[G.ring(.02,.006,10,5),a.trim,0,-.03+i*.018,0,PI/2]),[G.lathe([[.018,.62],[.036,.66],[.03,.7],[.02,.72]],10),a.trim],[G.blade([[.68,.014,.012],[.73,.062,.02],[.8,.05,.018],[.92,.02,.01],[.98,.002,.002]]),a.steel],...[-1,1].map(o=>[G.blade([[0,.014,.01],[.05,.018,.009],[.1,.002,.002]]),a.trim,o*.022,.67,0,0,0,-o*1]),[G.cone(.02,.08,8),a.steel,0,-.36,0,PI]]},
  armL:{at:[.22,.58,.02],parts:a=>[...arm(a,.24,.05,1),[G.lathe([[0,.045],[.09,.04],[.17,.015],[.2,0],[.2,-.02],[0,-.02]],26),a.cloth,0,-.19,.13,PI/2],[G.ring(.198,.02,28),a.trim,0,-.19,.135],[G.dome(.06,16),a.steel,0,-.19,.165,PI/2],[G.cone(.02,.06,8),a.trim,0,-.19,.25,PI/2],...seq(4,i=>{const [x,y]=sway(i*PI/2+.785,.12);return[G.plate(.035,.13,.018,.006),a.steel,x,-.19+y,.165,0,0,-(i*PI/2+.785)]}),...rivets(12,.198,{c:a.steel,y:-.19},.155)]}}),
()=>({ // knight: armoured warhorse
  h:1.35,body:{parts:a=>[[G.lathe([[0,-.42],[.1,-.4],[.18,-.32],[.215,-.2],[.19,-.02],[.2,.14],[.2,.24],[.14,.34],[0,.38]]),a.stone,0,.64,0,PI/2],
    [new THREE.CylinderGeometry(.235,.27,.42,24,4,true,-PI*.68,PI*1.36),a.cloth,0,.65,-.09,PI/2,PI,0],...[-.29,.11].map(z=>[new THREE.TorusGeometry(.243-(z>0?.004:-.012),.013,6,24,PI*1.36),a.trim,0,.65,z,0,0,-PI*.18]),
    ...[0,1,2].map(i=>[G.lathe([[.2-.03*i,0],[.236-.03*i,.012],[.236-.035*i,.07]]),i%2?a.trim:a.steel,0,.64,.2+.05*i,PI/2]),...[-1,1].flatMap(o=>[[G.dome(.13,16,.45),a.steel,o*.13,.62,.27,0,0,-o*1.3],[G.gem(.03),a.trim,o*.215,.63,.29]]),
    [G.lathe([[.0,.05],[.13,.04],[.17,.005],[.16,-.015],[0,-.015]],18),a.leather,0,.86,-.06,0,0,0,1,1,1.25],[G.plate(.2,.12,.04,.012),a.trim,0,.9,-.26,-.25],[G.plate(.13,.09,.04,.012),a.trim,0,.9,.12,.2],
    ...[-1,1].flatMap(o=>[[G.cyl(.007,.007,.24,6),a.leather,o*.235,.68,-.02,0,0,o*.1],[G.ring(.038,.009,12),a.steel,o*.25,.53,-.02,0,PI/2]]),...seq(7,i=>[G.gem(.018),a.trim,...((t=>[Math.sin(t)*.262,.65+Math.cos(t)*.262,-.29])((i-3)*.6))])]},
  head:{at:[0,.72,.24],parts:a=>[[G.tube([[0,-.12,-.1],[0,.1,.0],[0,.3,.08],[0,.47,.13]],[.19,.15,.105,.095],14,14),a.stone],[G.tube([[0,.5,.09],[0,.47,.2],[0,.4,.33],[0,.34,.42]],[.085,.1,.072,.056],14,12),a.stone],[G.ball(.062,12),a.dark,0,.335,.43],[G.tube([[0,.42,.14],[0,.35,.23],[0,.29,.36]],[.06,.05,.03],10,8),a.stone],
    [G.blade([[0,.035,.016],[.1,.075,.024],[.24,.05,.02],[.36,.028,.012]]),a.steel,0,.585,.1,1.98],[G.blade([[0,.028,.028],[.12,.02,.02],[.3,.002,.002]]),a.trim,0,.55,.2,.85],...[-1,1].flatMap(o=>[[G.blade([[0,.03,.018],[.07,.034,.014],[.15,.002,.002]]),a.stone,o*.06,.54,.1,-.1,0,-o*.25],[G.ring(.03,.007,12),a.trim,o*.07,.36,.34,0,PI/2],[G.tube([[o*.075,.36,.34],[o*.12,.3,.2],[o*.13,.2,.02]],[.008,.008,.008],6,8),a.leather]]),
    ...[0,1,2,3].map(i=>[G.lathe([[.15-.013*i,0],[.168-.013*i,.01],[.142-.013*i,.085]],18),i%2?a.trim:a.steel,0,.04+i*.085,-.005+i*.03,.38]),...seq(9,i=>[G.blade([[0,.05,.02],[.09,.055,.016],[.2,.004,.004]]),i%2?a.cloth:a.cloth2,0,.56-i*.068,.055-i*.026,-1.05+i*.03,PI/2])],glow:[-1,1].map(o=>[G.ball(.021,8),'#fff',o*.083,.485,.2])},
  legA:{at:[-.12,.5,.24],parts:a=>[[G.tube([[0,.06,0],[0,-.1,.015],[0,-.24,-.01],[0,-.4,0]],[.1,.068,.04,.036],12,12),a.stone],[G.dome(.055,12),a.steel,0,-.215,.018,.5],[G.lathe([[.042,-.4],[.052,-.38],[.05,-.27],[.044,-.25]],12),a.steel],[G.ring(.052,.008,14),a.trim,0,-.385,0,PI/2],[G.lathe([[0,-.5],[.075,-.5],[.07,-.47],[.045,-.4]],14),a.dark],...seq(6,i=>{const [x,z]=sway(i*1.05,.045);return[G.cone(.02,.08,6),a.stone,x,-.42,z,PI]})]},
  legB:{at:[.12,.5,.24],same:'legA'},legC:{at:[-.12,.5,-.32],same:'legA'},legD:{at:[.12,.5,-.32],same:'legA'},
  tail:{at:[0,.72,-.4],parts:a=>[-.03,0,.03].map((x,i)=>[G.tube([[0,.02,0],[x,.02,-.1],[x*2,-.18,-.15],[x*2.5,-.42,-.1]],[.03,.05,.045,.004],8,12),i%2?a.cloth:a.cloth2])}}),
()=>({ // bishop: war mage in layered robes
  h:1.6,body:{parts:a=>[[G.lathe([[0,0],[.3,0],[.305,.03],[.25,.14],[.2,.32],[.165,.55],[.175,.72],[.2,.86],[.17,.97],[.07,1.04]],SEG+6,.1,11),a.stone],[G.lathe([[.312,.012],[.322,.045],[.285,.085]],SEG+6,.1,11),a.trim],
    [G.lathe([[.27,.17],[.262,.2],[.205,.42],[.178,.56]],SEG+6,.08,8),a.cloth],[G.plate(.13,.8,.024,.006),a.cloth2,0,.5,.2,-.07],...[-1,1].map(o=>[G.plate(.016,.8,.03,.005),a.trim,o*.07,.5,.202,-.07]),...seq(4,i=>[G.gem(.032),a.trim,0,.2+i*.16,.243-i*.011]),
    [G.lathe([[.3,.74],[.308,.762],[.25,.88],[.17,1],[.09,1.06]],SEG,.05,8),a.cloth],[G.ring(.304,.014,30),a.trim,0,.752,0,PI/2],[G.lathe([[.12,1],[.155,1.1],[.145,1.1],[.1,1.02]]),a.trim],[G.ring(.178,.02),a.leather,0,.57,0,PI/2],[G.plate(.07,.06,.03),a.trim,0,.57,.18],
    [G.plate(.12,.16,.05,.01),a.leather,.19,.47,.06,0,1.2],[G.plate(.1,.14,.056,.006),a.trim,.193,.47,.06,0,1.2],[G.drape(.34,.56,.86,.06,3),a.cloth,0,.98,-.17,.08]]},
  head:{at:[0,1.02,0],parts:a=>[[G.ball(.128),a.stone,0,.1,0],[G.lathe([[.137,.13],[.142,.15],[.168,.27],[.15,.39],[.08,.51],[0,.6]],SEG),a.stone],[G.lathe([[.142,.125],[.152,.135],[.158,.185],[.146,.19]]),a.trim],[G.plate(.034,.42,.02,.005),a.trim,0,.36,.135,-.27],[G.plate(.15,.034,.022,.005),a.trim,0,.33,.155],[G.gem(.03),a.cloth2,0,.165,.165],
    [G.blade([[0,.012,.07],[.12,.02,.075],[.22,.012,.05],[.27,.002,.01]]),a.dark,.074,.27,.03,0,0,-.05],...seq(5,i=>[G.tube([[(i-2)*.035,.05,.1],[(i-2)*.04,-.05,.14],[(i-2)*.022,-.17,.125]],[.026,.026,.003],7,8),a.dark]),[G.plate(.13,.022,.03,.006),a.dark,0,.142,.115],...[-1,1].map(o=>[G.drape(.05,.06,.34,.01,1,3,6),a.trim,o*.08,.14,-.13,.1])],glow:eyes(.105,.118,.046,.042)},
  armR:{at:[-.2,.92,.02],parts:a=>[[G.lathe([[.115,-.33],[.122,-.32],[.075,-.1],[.06,.03],[0,.07]],16,.06,6),a.cloth],[G.lathe([[.12,-.335],[.13,-.32],[.115,-.285]],16,.06,6),a.trim],[G.dome(.085,16),a.steel,0,.02,0,0,0,.4],[G.plate(.075,.075,.085,.014),a.stone,0,-.35,.005]]},
  weapon:{at:[0,-.35,0],in:'armR',parts:a=>[[G.tube([[0,-.55,0],[.008,0,0],[-.006,.45,0],[0,.82,0]],[.017,.021,.019,.022],9,16),a.leather],[G.lathe([[.022,.74],[.045,.78],[.03,.83],[.05,.86],[.02,.88]],12),a.trim],[G.tube([[.05,.85,0],[.13,.94,0],[.1,1.07,0],[0,1.12,0]],[.02,.024,.018,.003],8,14),a.trim],[G.tube([[-.05,.85,0],[-.13,.94,0],[-.1,1.07,0],[-.02,1.1,0]],[.02,.024,.018,.003],8,14),a.trim],...seq(6,i=>[G.ring(.025,.007,10,5),a.trim,0,-.05+i*.022,0,PI/2]),[G.cone(.025,.09,8),a.steel,0,-.58,0,PI]],glow:[[G.gem(.075),'#fff',0,.965,0,0,.4,0,.8,1.2,.8]]},
  armL:{at:[.2,.92,.02],parts:a=>[[G.lathe([[.115,-.33],[.122,-.32],[.075,-.1],[.06,.03],[0,.07]],16,.06,6),a.cloth],[G.lathe([[.12,-.335],[.13,-.32],[.115,-.285]],16,.06,6),a.trim],[G.dome(.085,16),a.steel,0,.02,0,0,0,-.4],[G.plate(.075,.075,.085,.014),a.stone,0,-.35,.005],...seq(4,i=>[G.plate(.014,.055,.018,.004),a.stone,(i-1.5)*.018,-.4,.03])]}}),
()=>({ // rook: walking tower of laid stone with boulder fists
  h:1.4,body:{parts:a=>[[G.lathe([[0,0],[.385,0],[.39,.04],[.35,.1],[.315,.16],[.285,.5],[.28,.84],[0,.86]]),a.dark],...seq(7,r=>seq(11,i=>{const t=(i+(r%2)/2)/11*2*PI,R=.312-.0062*r-(r>4?0:.002*r),[x,z]=sway(t,R);return[G.plate(.158-.004*r,.096,.07,.012),(i*7+r*3)%9===0?a.dark:a.stone,x,.165+r*.1,z,0,t]})).flat(),
    ...[.1,.83].map(y=>[G.lathe([[.33+(y<.5?.045:0),y-.025],[.352+(y<.5?.045:0),y-.012],[.352+(y<.5?.045:0),y+.012],[.33+(y<.5?.045:0),y+.025]],28),a.trim]),...rivets(14,.352,{c:a.steel,y:.83},0,.014),...rivets(14,.398,{c:a.steel,y:.1},0,.014),
    [G.plate(.2,.3,.05,.012),a.leather,0,.29,.31],[G.dome(.1,16),a.leather,0,.44,.29,0,0,0,1,1,.5],...[-.06,0,.06].map(x=>[G.plate(.02,.36,.02,.004),a.steel,x,.32,.345]),...[.22,.36].map(y=>[G.plate(.19,.02,.022,.004),a.steel,0,y,.348]),[new THREE.TorusGeometry(.112,.022,7,16,PI),a.trim,0,.44,.325],...[-1,1].map(o=>[G.plate(.036,.3,.05,.008),a.trim,o*.112,.29,.325]),[G.drape(.18,.18,.36,.02,2,8,6),a.cloth,0,.8,-.32,.05,PI]]},
  head:{at:[0,.86,0],parts:a=>[[G.lathe([[.28,0],[.3,.02],[.37,.1],[.385,.12],[.385,.15],[.35,.16]],28),a.trim],[G.lathe([[.35,.13],[.355,.3],[.3,.3],[.28,.22],[0,.22]],28),a.stone],...seq(9,i=>{const t=i/9*2*PI+.35,[x,z]=sway(t,.352);return[G.plate(.2,.06,.045,.01),i%3?a.stone:a.dark,x,.2+(i%2)*.06,z,0,t]}),
    ...seq(7,i=>{const t=i/7*2*PI+PI/7,[x,z]=sway(t,.32);return[G.plate(.165,.17,.105,.016),a.stone,x,.375,z,0,t]}),...seq(7,i=>{const t=i/7*2*PI+PI/7,[x,z]=sway(t,.32);return[G.plate(.19,.04,.13,.012),a.steel,x,.465,z,0,t]}),[G.plate(.36,.12,.07,.02),a.dark,0,.215,.335],[G.plate(.4,.035,.1,.012),a.trim,0,.29,.345,.25],...seq(5,i=>[G.blade([[0,.024,.016],[.06,.02,.014],[.1,.002,.002]]),a.stone,(i-2)*.06,.165,.36,PI-.1])],glow:[[G.plate(.085,.05,.03,.008),'#fff',-.085,.222,.366,0,0,-.22],[G.plate(.085,.05,.03,.008),'#fff',.085,.222,.366,0,0,.22]]},
  armR:{at:[-.38,.78,.02],parts:a=>tower(a,-1)},armL:{at:[.38,.78,.02],parts:a=>tower(a,1)}}),
()=>({ // queen: blade dancer with a curved sabre
  h:1.8,body:{parts:a=>[[G.lathe([[0,0],[.34,0],[.345,.03],[.29,.13],[.22,.3],[.15,.56],[.112,.74],[.108,.82],[.135,.93],[.165,1.04],[.15,1.13],[.05,1.22]],SEG+8,.12,12),a.stone],[G.lathe([[.352,.01],[.362,.04],[.325,.085]],SEG+8,.12,12),a.trim],
    [G.lathe([[.125,.74],[.118,.82],[.146,.93],[.178,1.03],[.165,1.1],[.1,1.15]]),a.steel],[G.blade([[.74,.02,.012],[.95,.05,.02],[1.1,.03,.012]]),a.trim,0,0,.155],...[-1,1].map(o=>[G.dome(.075,14),a.steel,o*.075,1.02,.1,1.3]),
    ...seq(8,i=>{const t=i/8*2*PI+.39,[x,z]=sway(t,.155);return[G.blade([[0,.03,.01],[-.16,.062,.016],[-.27,.04,.012],[-.33,.004,.004]]),i%2?a.trim:a.steel,x,.75,z,-.3*Math.cos(t),t,.3*Math.sin(t)]}),[G.ring(.13,.022),a.trim,0,.76,0,PI/2],[G.gem(.04),a.cloth2,0,.76,.145],
    ...seq(7,i=>{const t=(i-3)*.42+PI,[x,z]=sway(t,.12);return[G.blade([[0,.035,.01],[.14,.055,.01],[.25,.003,.003]]),i%2?a.cloth2:a.trim,x,1.12,z,-.55*Math.cos(t),t,.55*Math.sin(t)]}),[G.drape(.3,.62,1.02,.07,4),a.cloth,0,1.14,-.13,.1]]},
  head:{at:[0,1.2,0],parts:a=>[[G.cyl(.045,.055,.1,12),a.stone,0,.02,0],[G.ball(.12),a.stone,0,.15,0,0,0,0,.95,1.15,1],[G.cone(.018,.045,6),a.stone,0,.14,.125,.4],[G.dome(.14,SEG,.62),a.dark,0,.16,-.018,-.35],...[-1,0,1].map(o=>[G.tube([[o*.07,.18,-.1],[o*.1,0,-.15],[o*.11,-.2,-.16],[o*.09,-.4,-.13]],[.045,.05,.035,.004],9,14),a.dark]),
    [G.lathe([[.132,.21],[.142,.22],[.152,.285],[.14,.29]]),a.trim],...seq(11,i=>{const t=i/11*2*PI,[x,z]=sway(t,.146),h=i===0?.28:i%2?.17:.12;return[G.blade([[0,.024,.012],[h*.35,.03,.012],[h,.002,.002]]),a.trim,x,.275,z,.2*Math.cos(t),t,-.2*Math.sin(t)]}),...seq(5,i=>{const t=(i-2)*.5,[x,z]=sway(t,.155);return[G.gem(.018),a.cloth2,x,.25,z]}),...[-1,1].map(o=>[G.gem(.022),a.trim,o*.125,.09,.02])],glow:[...eyes(.165,.112,.044,.038),[G.gem(.03),'#fff',0,.42,.148]]},
  armR:{at:[-.18,1.1,.02],parts:a=>[...arm(a,.39,.042,-1,1.15),...[0,1].map(i=>[G.blade([[0,.03,.012],[.1,.034,.012],[.2,.002,.002]]),a.trim,-.05-.02*i,.03-.03*i,0,0,0,1+.35*i])]},
  weapon:{at:[0,-.39,0],in:'armR',parts:a=>[[G.lathe([[0,-.1],[.03,-.09],[.022,-.06],[.017,-.05],[.019,.06]],10),a.leather],[G.gem(.03),a.trim,0,-.11,0],[G.tube([[-.11,.12,0],[-.06,.075,0],[.05,.075,0],[.1,.03,0]],[.004,.02,.02,.006],8,12),a.trim],[G.blade([[.08,.032,.014,0],[.25,.036,.014,-.012],[.45,.046,.014,-.012],[.62,.056,.013,.012],[.76,.05,.011,.058],[.88,.028,.008,.115],[.97,.002,.002,.17]]),a.steel],[G.blade([[.1,.012,.018,0],[.2,.018,.018,-.008],[.24,.004,.016,-.01]]),a.trim]],glow:[[G.blade([[.24,.007,.0165,-.01],[.45,.009,.0165,-.012],[.62,.009,.0155,.012],[.76,.006,.0135,.058]]),'#fff']]},
  armL:{at:[.18,1.1,.02],parts:a=>[...arm(a,.39,.042,1,1.15),...[0,1].map(i=>[G.blade([[0,.03,.012],[.1,.034,.012],[.2,.002,.002]]),a.trim,.05+.02*i,.03-.03*i,0,0,0,-1-.35*i])]}}),
()=>({ // king: full plate, fur collar, cape and greatsword
  h:2,body:{parts:a=>[[G.lathe([[0,0],[.35,0],[.355,.03],[.3,.13],[.25,.3],[.215,.62],[.235,.85],[.27,1.02],[.24,1.18],[.08,1.28]],SEG+4,.07,10),a.stone],[G.lathe([[.362,.012],[.374,.05],[.33,.1]],SEG+4,.07,10),a.trim],
    [G.lathe([[.225,.68],[.25,.84],[.292,1.0],[.29,1.08],[.25,1.18],[.12,1.25]]),a.steel],[G.blade([[.7,.03,.02],[.95,.085,.035],[1.14,.05,.02]]),a.trim,0,0,.245],...[0,1,2,3].map(i=>[G.lathe([[.262+.017*i,.6-.075*i],[.274+.017*i,.61-.075*i],[.244+.014*i,.69-.075*i]]),i%2?a.trim:a.steel]),
    [G.drape(.2,.24,.56,-.03,2,10,8),a.cloth,0,.62,.28,-.1],[G.plate(.16,.16,.02,.006),a.trim,0,.38,.335,-.2,0,.785],[G.gem(.04),a.cloth2,0,.38,.35],[G.ring(.245,.03),a.leather,0,.69,0,PI/2],[G.plate(.13,.1,.05,.014),a.trim,0,.69,.25],
    ...seq(18,i=>{const t=i/18*2*PI,[x,z]=sway(t,.19);return[G.cone(.055,.17,7),i%3?a.dark:a.leather,x,1.19,z,1.95*Math.cos(t),0,-1.95*Math.sin(t)]}),[G.drape(.5,.78,1.14,.09,4,20,12),a.cloth,0,1.16,-.2,.09],[G.drape(.52,.8,.08,.09,4,20,2),a.trim,0,1.17,-.21,.09],...[-1,1].map(o=>[G.ball(.09,12),a.steel,o*.12,.035,.26,0,0,0,1,.7,1.5])]},
  head:{at:[0,1.26,0],parts:a=>[[G.ball(.142),a.stone,0,.13,0],[G.cone(.022,.06,6),a.stone,0,.12,.15,.4],[G.plate(.16,.028,.04,.01),a.dark,0,.195,.125],...seq(9,i=>[G.tube([[(i-4)*.028,.07,.11-Math.abs(i-4)*.012],[(i-4)*.034,-.05,.16-Math.abs(i-4)*.014],[(i-4)*.018,-.24+Math.abs(i-4)*.03,.14]],[.026,.03,.003],8,9),a.dark]),...[-1,1].map(o=>[G.tube([[0,.085,.145],[o*.05,.075,.155],[o*.1,.03,.13]],[.016,.018,.003],7,8),a.dark]),[G.dome(.15,SEG,.6),a.dark,0,.14,-.02,-.4],
    [G.lathe([[.15,.2],[.166,.212],[.182,.31],[.166,.32]]),a.trim],[G.ring(.168,.016,24),a.steel,0,.22,0,PI/2],...seq(8,i=>{const t=i/8*2*PI,[x,z]=sway(t,.174);return i%2?[G.gem(.026),a.trim,x,.35,z]:[G.blade([[0,.035,.014],[.06,.05,.014],[.12,.024,.012],[.17,.002,.002]]),a.trim,x,.3,z,0,t]}),...seq(8,i=>{const t=i/8*2*PI+.39,[x,z]=sway(t,.176);return[G.gem(.02),a.cloth2,x,.265,z]}),...[0,PI/2].map(r=>[new THREE.TorusGeometry(.155,.016,7,18,PI),a.trim,0,.31,0,0,r]),[G.plate(.045,.2,.045,.012),a.trim,0,.53,0],[G.plate(.15,.045,.045,.012),a.trim,0,.55,0]],glow:eyes(.155,.128,.05,.042)},
  armR:{at:[-.29,1.1,.04],parts:a=>arm(a,.41,.064,-1,1.25)},
  weapon:{at:[0,-.41,0],in:'armR',parts:a=>[[G.lathe([[0,-.15],[.04,-.14],[.045,-.11],[.024,-.085],[.022,.1]],12),a.leather],...seq(6,i=>[G.ring(.025,.006,12,5),a.trim,0,-.06+i*.028,0,PI/2]),[G.gem(.03),a.cloth2,0,-.13,.035],[G.blade([[-.19,.004,.004],[-.15,.034,.026],[-.05,.026,.026],[0,.05,.034],[.05,.026,.026],[.15,.034,.026],[.19,.004,.004]]),a.trim,0,.13,0,0,0,PI/2],[G.gem(.045),a.cloth2,0,.13,.02],
    [G.blade([[.14,.05,.022],[.2,.062,.022],[.26,.095,.02],[.3,.066,.02],[.8,.074,.018],[1.02,.084,.016],[1.12,.06,.012],[1.27,.002,.002]]),a.steel]],glow:[[G.blade([[.3,.01,.024],[.7,.013,.0225],[.98,.004,.019]]),'#fff']]},
  armL:{at:[.29,1.1,.04],parts:a=>arm(a,.41,.064,1,1.25)}})];
function tower(a,o){return[[G.rock(.135,1),a.steel,0,.01,0],[G.cone(.045,.13,8),a.trim,o*.06,.12,0,0,0,-o*.5],[G.lathe([[.06,-.34],[.085,-.32],[.075,-.12],[.06,-.05]],10),a.dark,o*.03,0,0],...seq(3,r=>seq(6,i=>{const [x,z]=sway((i+r%2/2)*1.047,.078);return[G.plate(.078,.075,.045,.01),a.stone,o*.03+x,-.13-r*.08,z,0,(i+r%2/2)*1.047]})).flat(),[G.lathe([[.1,-.36],[.115,-.35],[.115,-.31],[.1,-.3]],18),a.trim,o*.03,0,0],...seq(3,i=>[G.ring(.026,.009,10,5),a.steel,o*.03+o*.11,-.33-i*.042,0,0,i%2*PI/2]),
  [G.rock(.15,1),a.stone,o*.03,-.45,.01,0,0,0,1,.95,1],...seq(4,i=>[G.plate(.066,.09,.085,.018),a.stone,o*.03+(i-1.5)*.07,-.47,.125]),...seq(4,i=>[G.cone(.02,.05,7),a.steel,o*.03+(i-1.5)*.07,-.45,.185,PI/2]),[G.plate(.07,.12,.08,.018),a.stone,o*.03-o*.14,-.43,.06]]}
// Resting pose. Weapon angles are measured from upright, whatever the arm does: 0 up, 90 forward, 180 down.
const REST=[,{armR:[-20,0,-8],weapon:0,armL:[-15,0,12]},{},{armR:[-35,0,-12],weapon:0,armL:[-20,0,14]},{armR:[-8,0,-6],armL:[-8,0,6]},{armR:[-22,0,-14],weapon:28,armL:[-10,0,18]},{armR:[-58,0,10],weapon:4,armL:[-30,0,12]}];
// what draws the streak of a fast strike: [bone, inner end, outer end]
const EDGE=[,[['weapon',.45,.98]],[['legA',-.2,-.52],['legC',-.2,-.52]],[['weapon',.7,1.1]],[['armR',-.2,-.6],['armL',-.2,-.6]],[['weapon',.12,.95],['armL',-.2,-.44]],[['weapon',.2,1.27]]];
const RAD=Math.PI/180, protos={};
let stoneMat,shardMat,glowMat={};
function makeMaterials(noise){
  stoneMat={};for(const c of [1,-1]){const m=stoneMat[c]=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:c>0?.66:.5,metalness:c>0?.02:.12,bumpMap:noise,bumpScale:.006,envMapIntensity:c>0?.45:1});
    m.onBeforeCompile=s=>{s.vertexShader='attribute float mt;varying float vMt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvMt=mt;');
      s.fragmentShader='varying float vMt;\n'+s.fragmentShader.replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,.72,vMt);roughnessFactor=mix(roughnessFactor,.34,vMt);')}}
  shardMat=stoneMat;
  for(const c of [1,-1])glowMat[c]=new THREE.MeshBasicMaterial({color:lin(ARMY[c].glow)});
}
function figure(piece){
  const c=Math.sign(piece),t=Math.abs(piece),key=piece;
  if(!protos[key]){const s=SPEC[t](),o={};for(const n in s){const b=s[n];if(!b.at&&n!=='body')continue;
    o[n]={at:b.at||[0,0,0],in:b.in,geo:b.same?o[b.same].geo:merge(b.parts(ARMY[c]),n==='body'?.6:0),glow:b.glow?merge(b.glow):null}}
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
  const B=protos[F.piece].bones;for(const n in F.b){F.b[n].rotation.set(0,0,0);F.b[n].position.set(...B[n].at);F.b[n].visible=true;F.b[n].scale.setScalar(1)}
  F.b.body.scale.setScalar(1);F.g.scale.setScalar(F.scale);F.g.visible=true;F.wa=0;F.act=false;
  const r=REST[F.type];for(const n of ['armR','armL'])if(r[n])F.b[n].rotation.set(...r[n].map(v=>v*RAD));
  if(F.b.weapon){F.wa=r.weapon;F.b.weapon.rotation.x=(r.weapon-r.armR[0])*RAD}
}
