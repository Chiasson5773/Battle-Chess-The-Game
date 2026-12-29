// Chess rules and computer player. Loaded by the page and, as a worker, by itself.
// Board is 0x88: square = rank*16 + file. Pieces 1..6 = P N B R Q K, negative for black.
const VAL=[0,100,320,330,500,900,20000], LET='.PNBRQK';
const DIRS={2:[-33,-31,-18,-14,14,18,31,33],3:[-17,-15,15,17],4:[-16,-1,1,16],5:[-17,-16,-15,-1,1,15,16,17],6:[-17,-16,-15,-1,1,15,16,17]};
const sqName=s=>'abcdefgh'[s&7]+((s>>4)+1), sqOf=n=>'abcdefgh'.indexOf(n[0])+(n[1]-1)*16;
let seed=20250707; const rnd=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed|0};
const Z1=[],Z2=[];for(let i=0;i<13*128+160;i++){Z1.push(rnd());Z2.push(rnd())}
const zi=(p,s)=>(p+6)*128+s, ZC=13*128, ZE=ZC+16, ZS=ZE+129;
const RIGHTS=new Int8Array(128).fill(15);RIGHTS[4]=12;RIGHTS[0]=13;RIGHTS[7]=14;RIGHTS[116]=3;RIGHTS[112]=7;RIGHTS[119]=11;

class Pos{
  constructor(){
    this.b=new Int8Array(128);
    [4,2,3,5,6,3,2,4].forEach((p,f)=>{this.b[f]=p;this.b[16+f]=1;this.b[96+f]=-1;this.b[112+f]=-p});
    this.side=1;this.cr=15;this.ep=-1;this.half=0;this.k={1:4,'-1':116};this.st=[];this.h1=0;this.h2=0;
    for(let s=0;s<128;s++)if(!(s&0x88)&&this.b[s])this.x(this.b[s],s);
    this.h1^=Z1[ZC+15];this.h2^=Z2[ZC+15];
  }
  x(p,s){const i=zi(p,s);this.h1^=Z1[i];this.h2^=Z2[i]}
  z(i){this.h1^=Z1[i];this.h2^=Z2[i]}
  key(){return (this.h1>>>0)*2097152+(this.h2>>>11)}
  attacked(s,by){
    const b=this.b;let q=s-15*by,r=s-17*by;
    if(!(q&0x88)&&b[q]===by||!(r&0x88)&&b[r]===by)return true;
    for(const d of DIRS[2]){q=s+d;if(!(q&0x88)&&b[q]===2*by)return true}
    for(const d of DIRS[6]){
      q=s+d;let n=1;const diag=d&1&&d!==1&&d!==-1;
      while(!(q&0x88)){const p=b[q]*by;if(p){if(p===5||p===(diag?3:4)||p===6&&n===1)return true;break}if(b[q])break;q+=d;n++}
    }
    return false;
  }
  inCheck(){return this.attacked(this.k[this.side],-this.side)}
  pseudo(caps){
    const b=this.b,me=this.side,out=[];
    const add=(f,t,p,c,fl)=>{if(p===1&&(t>>4===7||t>>4===0))for(const pr of [5,2,4,3]){out.push({f,t,p,c,fl,pr})}else out.push({f,t,p,c,fl,pr:0})};
    for(let f=0;f<120;f++){
      if(f&0x88)continue;const p=b[f]*me;if(p<=0)continue;
      if(p===1){
        for(const d of [15*me,17*me]){const t=f+d;if(t&0x88)continue;if(b[t]*me<0)add(f,t,1,-b[t]*me,0);else if(t===this.ep)add(f,t,1,1,1)}
        const t=f+16*me;
        if(!b[t]&&(!caps||t>>4===7||t>>4===0)){add(f,t,1,0,0);if(!caps&&f>>4===(me>0?1:6)&&!b[t+16*me])add(f,t+16*me,1,0,8)}
      }else for(const d of DIRS[p]){
        let t=f+d;
        while(!(t&0x88)){const c=b[t]*me;if(c>0)break;if(c<0){add(f,t,p,-c,0);break}if(!caps)add(f,t,p,0,0);if(p===2||p===6)break;t+=d}
      }
    }
    if(!caps){
      const r=me>0?0:112,K=me>0?1:4,Q=me>0?2:8;
      if(this.cr&(K|Q)&&!this.attacked(r+4,-me)){
        if(this.cr&K&&!b[r+5]&&!b[r+6]&&!this.attacked(r+5,-me))out.push({f:r+4,t:r+6,p:6,c:0,fl:2,pr:0});
        if(this.cr&Q&&!b[r+3]&&!b[r+2]&&!b[r+1]&&!this.attacked(r+3,-me))out.push({f:r+4,t:r+2,p:6,c:0,fl:4,pr:0});
      }
    }
    return out;
  }
  make(m){
    const b=this.b,me=this.side;
    this.st.push([m,this.cr,this.ep,this.half,this.h1,this.h2]);
    if(m.c){const s=m.fl===1?m.t-16*me:m.t;this.x(b[s],s);b[s]=0}
    this.x(b[m.f],m.f);b[m.f]=0;b[m.t]=(m.pr||m.p)*me;this.x(b[m.t],m.t);
    if(m.p===6)this.k[me]=m.t;
    if(m.fl===2||m.fl===4){const a=m.fl===2?m.t+1:m.t-2,c=m.fl===2?m.t-1:m.t+1;b[a]=0;b[c]=4*me;this.x(4*me,a);this.x(4*me,c)}
    this.z(ZC+this.cr);this.cr&=RIGHTS[m.f]&RIGHTS[m.t];this.z(ZC+this.cr);
    if(this.ep>=0)this.z(ZE+this.ep);
    this.ep=-1;
    if(m.fl===8)for(const d of [-1,1])if(!((m.t+d)&0x88)&&b[m.t+d]===-me)this.ep=m.t-16*me;
    if(this.ep>=0)this.z(ZE+this.ep);
    this.half=m.p===1||m.c?0:this.half+1;this.side=-me;this.z(ZS);
  }
  undo(){
    const [m,cr,ep,half,h1,h2]=this.st.pop(),b=this.b,me=-this.side;
    this.side=me;b[m.f]=m.p*me;b[m.t]=0;
    if(m.c)b[m.fl===1?m.t-16*me:m.t]=-m.c*me;
    if(m.p===6)this.k[me]=m.f;
    if(m.fl===2){b[m.t+1]=4*me;b[m.t-1]=0}if(m.fl===4){b[m.t-2]=4*me;b[m.t+1]=0}
    this.cr=cr;this.ep=ep;this.half=half;this.h1=h1;this.h2=h2;
  }
  legal(caps){return this.pseudo(caps).filter(m=>{this.make(m);const ok=!this.attacked(this.k[-this.side],this.side);this.undo();return ok})}
  epd(){
    let s='';
    for(let r=7;r>=0;r--){let e=0;for(let f=0;f<8;f++){const p=this.b[r*16+f];if(!p){e++;continue}if(e){s+=e;e=0}const l=LET[Math.abs(p)];s+=p>0?l:l.toLowerCase()}if(e)s+=e;if(r)s+='/'}
    const ep=this.ep>=0&&this.legal(true).some(m=>m.fl===1)?sqName(this.ep):'-';
    return s+' '+(this.side>0?'w':'b')+' '+(['K','Q','k','q'].filter((_,i)=>this.cr&1<<i).join('')||'-')+' '+ep;
  }
  san(m,list=this.legal()){
    let s;
    if(m.fl===2)s='O-O';else if(m.fl===4)s='O-O-O';
    else if(m.p===1)s=(m.c?sqName(m.f)[0]+'x':'')+sqName(m.t)+(m.pr?'='+LET[m.pr]:'');
    else{
      const o=list.filter(n=>n.p===m.p&&n.t===m.t&&n.f!==m.f);let d='';
      if(o.length)d=!o.some(n=>(n.f&7)===(m.f&7))?sqName(m.f)[0]:!o.some(n=>n.f>>4===m.f>>4)?sqName(m.f)[1]:sqName(m.f);
      s=LET[m.p]+d+(m.c?'x':'')+sqName(m.t);
    }
    this.make(m);if(this.inCheck())s+=this.legal().length?'+':'#';this.undo();return s;
  }
  reps(){const L=this.st.length;let n=1;for(let i=L-2;i>=0&&i>=L-this.half;i-=2)if(this.st[i][4]===this.h1&&this.st[i][5]===this.h2)n++;return n}
  bare(){
    const l=[];for(let s=0;s<120;s++)if(!(s&0x88)){const p=Math.abs(this.b[s]);if(p&&p<6)l.push([p,(s>>4)+s&1])}
    return !l.length||l.length===1&&(l[0][0]===2||l[0][0]===3)||l.every(q=>q[0]===3&&q[1]===l[0][1]);
  }
  over(){ // '' while the game goes on
    if(!this.legal().length)return this.inCheck()?'mate':'stalemate';
    return this.bare()?'material':this.half>=100?'fifty':this.reps()>=3?'threefold':'';
  }
}
const uci=m=>sqName(m.f)+sqName(m.t)+(m.pr?LET[m.pr].toLowerCase():'');
const findUci=(pos,u)=>pos.legal().find(m=>uci(m)===u);

// ---- computer player ----
const T=s=>s.trim().split(/\s+/).map(Number);
const PST=[0,
T(`0 0 0 0 0 0 0 0 50 50 50 50 50 50 50 50 10 10 20 30 30 20 10 10 5 5 10 25 25 10 5 5 0 0 0 22 22 0 0 0 5 -5 -10 0 0 -10 -5 5 5 10 10 -22 -22 10 10 5 0 0 0 0 0 0 0 0`),
T(`-50 -40 -30 -30 -30 -30 -40 -50 -40 -20 0 0 0 0 -20 -40 -30 0 10 15 15 10 0 -30 -30 5 15 20 20 15 5 -30 -30 0 15 20 20 15 0 -30 -30 5 10 15 15 10 5 -30 -40 -20 0 5 5 0 -20 -40 -50 -40 -30 -30 -30 -30 -40 -50`),
T(`-20 -10 -10 -10 -10 -10 -10 -20 -10 0 0 0 0 0 0 -10 -10 0 5 10 10 5 0 -10 -10 5 5 10 10 5 5 -10 -10 0 10 10 10 10 0 -10 -10 10 10 10 10 10 10 -10 -10 8 0 0 0 0 8 -10 -20 -10 -10 -10 -10 -10 -10 -20`),
T(`0 0 0 0 0 0 0 0 5 10 10 10 10 10 10 5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 0 0 0 5 5 0 0 0`),
T(`-20 -10 -10 -5 -5 -10 -10 -20 -10 0 0 0 0 0 0 -10 -10 0 5 5 5 5 0 -10 -5 0 5 5 5 5 0 -5 0 0 5 5 5 5 0 -5 -10 5 5 5 5 5 0 -10 -10 0 5 0 0 0 0 -10 -20 -10 -10 -5 -5 -10 -10 -20`),
T(`-30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -20 -30 -30 -40 -40 -30 -30 -20 -10 -20 -20 -20 -20 -20 -20 -10 20 20 0 0 0 0 20 20 20 30 10 0 0 10 30 20`),
T(`-50 -40 -30 -20 -20 -30 -40 -50 -30 -20 -10 0 0 -10 -20 -30 -30 -10 20 30 30 20 -10 -30 -30 -10 30 40 40 30 -10 -30 -30 -10 30 40 40 30 -10 -30 -30 -10 20 30 30 20 -10 -30 -30 -30 0 0 0 0 -30 -30 -50 -30 -30 -30 -30 -30 -30 -50`)];
const PASS=[0,5,10,20,40,70,120,0];
function evaluate(pos){
  const b=pos.b,bi=[0,0];let v=0,mat=0;const kings=[],top=[new Int8Array(10).fill(-1),new Int8Array(10).fill(8)],pawns=[];
  for(let s=0;s<120;s++){
    if(s&0x88){s+=7;continue}const p=b[s];if(!p)continue;const c=p>0?1:-1,a=p*c,r=s>>4,f=s&7;
    if(a===6){kings.push([c,r,f]);continue}
    v+=c*(VAL[a]+PST[a][(c>0?7-r:r)*8+f]);
    if(a>1)mat+=VAL[a];else{pawns.push([c,r,f]);const w=top[c>0?0:1];w[f+1]=c>0?(w[f+1]<0?r:Math.min(w[f+1],r)):Math.max(w[f+1]>7?-1:w[f+1],r)}
    if(a===3)bi[c>0?0:1]++;
  }
  for(const [c,r,f] of pawns){ // passed: no enemy pawn ahead on this or a neighbouring file
    let ok=true;for(const [d,q,g] of pawns)if(d!==c&&Math.abs(g-f)<2&&(q-r)*c>0){ok=false;break}
    if(ok)v+=c*PASS[c>0?r:7-r];
  }
  v+=(bi[0]>1?30:0)-(bi[1]>1?30:0);
  const eg=1-Math.min(1,mat/5200);
  for(const [c,r,f] of kings){const i=(c>0?7-r:r)*8+f;v+=c*(PST[6][i]*(1-eg)+PST[7][i]*eg)}
  if(kings.length>1&&mat<1600&&Math.abs(v)>300){ // drive the lone king to the edge
    const s=v>0?1:-1,L=kings.find(k=>k[0]!==s),W=kings.find(k=>k[0]===s);
    v+=s*(12*(Math.max(3-L[1],L[1]-4)+Math.max(3-L[2],L[2]-4))+5*(14-Math.abs(L[1]-W[1])-Math.abs(L[2]-W[2])));
  }
  return Math.round(v)*pos.side;
}
let stopAt=0,nodes=0,tt=new Map(),killers=[];
const STOP={};
const order=(ms,first,ply)=>{const k=killers[ply]||0;for(const m of ms)m.s=uci(m)===first?1e6:m.c?1e4+VAL[m.c]*10-VAL[m.p]:m.pr?9000:uci(m)===k?8000:0;return ms.sort((a,b)=>b.s-a.s)};
function quiet(pos,a,b,ply){
  if(!(++nodes&1023)&&Date.now()>stopAt)throw STOP;
  const e=evaluate(pos);if(e>=b)return e;if(e>a)a=e;
  if(ply>40)return e;
  for(const m of order(pos.pseudo(true),'',ply)){
    if(m.pr&&m.pr!==5||e+VAL[m.c]+(m.pr?800:0)+200<a)continue;
    pos.make(m);if(pos.attacked(pos.k[-pos.side],pos.side)){pos.undo();continue}
    let v;try{v=-quiet(pos,-b,-a,ply+1)}finally{pos.undo()}
    if(v>=b)return v;if(v>a)a=v;
  }
  return a;
}
function search(pos,d,a,b,ply){
  if(!(++nodes&1023)&&Date.now()>stopAt)throw STOP;
  if(ply&&(pos.half>=100||pos.reps()>1||pos.bare()))return 0;
  const chk=pos.inCheck();if(chk)d++;
  if(d<=0)return quiet(pos,a,b,ply);
  const key=pos.key(),h=tt.get(key);
  if(h&&h.d>=d&&ply&&Math.abs(h.v)<28000){if(h.k===0||h.k===1&&h.v>=b||h.k===2&&h.v<=a)return h.v}
  let best=-1e5,bm='',n=0;const a0=a;
  for(const m of order(pos.pseudo(),h?h.m:'',ply)){
    pos.make(m);if(pos.attacked(pos.k[-pos.side],pos.side)){pos.undo();continue}
    n++;let v;
    try{
      if(n===1)v=-search(pos,d-1,-b,-a,ply+1);
      else{const r=d>2&&n>5&&!m.c&&!m.pr&&!chk?1:0;v=-search(pos,d-1-r,-a-1,-a,ply+1);if(v>a&&(r||v<b))v=-search(pos,d-1,-b,-a,ply+1)}
    }finally{pos.undo()}
    if(v>best){best=v;bm=uci(m)}if(v>a)a=v;
    if(a>=b){if(!m.c)killers[ply]=bm;break}
  }
  if(!n)return chk?-30000+ply:0;
  if(tt.size>400000)tt.clear();
  tt.set(key,{d,v:best,m:bm,k:best>=b?1:best<=a0?2:0});
  return best;
}
// level 0 beginner, 1 casual, 2 club, 3 strong
function think(moves,level){
  const pos=new Pos();for(const u of moves)pos.make(findUci(pos,u));
  const ms=pos.legal();if(ms.length<2)return ms.length?uci(ms[0]):'';
  tt.clear();killers=[];nodes=0;
  if(level<2){
    stopAt=Date.now()+4000;const noise=[170,45][level],dep=[1,2][level];
    let best=-1e9,bm=uci(ms[0]);
    for(const m of ms){pos.make(m);let v;try{v=-search(pos,dep-1,-1e5,1e5,1)}catch(e){pos.undo();break}pos.undo();v+=(Math.random()+Math.random()-1)*noise;if(v>best){best=v;bm=uci(m)}}
    return bm;
  }
  const t0=Date.now(),lim=[,,500,2200][level];stopAt=t0+lim;let bm=uci(ms[0]);
  for(let d=1;d<30;d++){
    const depth=pos.st.length;
    try{const v=search(pos,d,-1e5,1e5,0);const h=tt.get(pos.key());if(h&&h.m)bm=h.m;if(Math.abs(v)>29000)break}
    catch(e){if(e!==STOP)throw e;while(pos.st.length>depth)pos.undo();break}
    if(Date.now()-t0>lim*.6)break;
  }
  return bm;
}
// Score every legal move for the side to move, in hundredths of a pawn, going deeper until time runs out
function rate(moves,ms){
  const pos=new Pos();for(const u of moves)pos.make(findUci(pos,u));
  tt.clear();killers=[];nodes=0;stopAt=Date.now()+ms;let list=pos.legal().map(m=>({m,u:uci(m),v:0})),out=null;
  for(let d=1;d<9;d++){
    const depth=pos.st.length;
    try{for(const x of list){pos.make(x.m);x.n=pos.over()&&pos.over()!=='mate'?0:-search(pos,d-1,-1e5,1e5,1);pos.undo()}}
    catch(e){if(e!==STOP)throw e;while(pos.st.length>depth)pos.undo();break}
    list.forEach(x=>x.v=x.n);list.sort((a,b)=>b.v-a.v);out=list.map(x=>[x.u,x.v]);if(!list.length||Math.abs(list[0].v)>29000)break;
  }
  return out||[];
}
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope)self.onmessage=e=>postMessage({id:e.data.id,...(e.data.rate?{rate:rate(e.data.moves,e.data.rate)}:{move:think(e.data.moves,e.data.level)})});
