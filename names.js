// Gives every legal move a name. nameMove() returns {title, note, also, plain, san, opening}.
const PN=['','pawn','knight','bishop','rook','queen','king'], Cap=s=>s[0].toUpperCase()+s.slice(1);
const and=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' and '+l[l.length-1];

// What the side `by` wins by starting captures on sq (least valuable piece first).
function exchange(b,sq,by){
  let f=-1,v=9;
  for(let s=0;s<120;s++){if(s&0x88)continue;const p=b[s]*by;if(p>0&&p<v&&hits(b,s,sq)){v=p;f=s}}
  if(f<0||!b[sq])return 0;
  const cap=b[sq],me=b[f];b[f]=0;b[sq]=me;
  const back=exchange(b,sq,-by);
  b[f]=me;b[sq]=cap;
  if(v===6&&back>0)return 0;
  return Math.max(0,VAL[Math.abs(cap)]-back);
}
function hits(b,f,t){
  const p=Math.abs(b[f]),c=Math.sign(b[f]),d=t-f;
  if(p===1)return d===15*c||d===17*c;
  if(p===2||p===6)return DIRS[p].includes(d);
  for(const q of DIRS[p]){let s=f+q;while(!(s&0x88)){if(s===t)return true;if(b[s])break;s+=q}}
  return false;
}
const targets=(b,f)=>{const o=[];for(let s=0;s<120;s++)if(!(s&0x88)&&b[s]*b[f]<0&&hits(b,f,s))o.push(s);return o};
function rays(b,f){ // [first enemy, whatever stands behind it] along each line
  const p=Math.abs(b[f]),o=[];if(p<3||p>5)return o;
  for(const d of DIRS[p]){let s=f+d;while(!(s&0x88)&&!b[s])s+=d;if(s&0x88||b[s]*b[f]>0)continue;let q=s+d;while(!(q&0x88)&&!b[q])q+=d;if(!(q&0x88)&&b[q]*b[f]<0)o.push([s,q])}
  return o;
}

function mateName(pos,m,ply,me){ // pos is the position after the mating move
  const b=pos.b,K=pos.k[-me],n=m.pr||m.p,home=me>0?7:0,adj=DIRS[6].map(d=>K+d).filter(s=>!(s&0x88));
  const direct=hits(b,m.t,K),near=adj.includes(m.t);
  if(ply<=4&&n===5)return["Fool’s mate","The fastest checkmate in chess."];
  if(n===5&&m.t===(me>0?85+16:16+5)&&ply<=16){let bish=false;for(let s=0;s<120;s++)if(!(s&0x88)&&b[s]===3*me&&hits(b,s,m.t))bish=true;if(bish)return["Scholar’s mate","Queen and bishop strike the weak pawn beside the king."]}
  if(m.fl===1)return["En passant mate","A pawn takes in passing and ends the game."];
  if(m.fl===2||m.fl===4)return["Castling mate","The king walks away and the rook delivers mate."];
  if(m.pr)return["Promotion mate","The pawn becomes a "+PN[m.pr]+" and it is mate at once."];
  if(n===2&&direct&&adj.every(s=>b[s]*me<0))return["Smothered mate","The king is boxed in by its own pieces."];
  if(!direct)return["Discovered mate","The "+PN[n]+" steps aside and the piece behind it gives mate."];
  if(n===1)return["Pawn mate","The humblest piece finishes the game."];
  if((n===4||n===5)&&K>>4===home&&m.t>>4===home&&adj.filter(s=>s>>4!==home).every(s=>b[s]*me<0))return["Back-rank mate","The king is trapped behind its own pawns."];
  if(n===4&&near&&[0,7].includes(K&7)&&[0,7].includes(K>>4)){for(let s=0;s<120;s++)if(!(s&0x88)&&b[s]===2*me&&hits(b,s,m.t))return["Arabian mate","A knight guards the rook beside the cornered king."]}
  if(n===5&&near)return["Kiss of death mate","The queen stands right beside the king, and she is protected."];
  if((n===4||n===5)&&((m.t>>4===K>>4&&[0,7].includes(K>>4))||((m.t&7)===(K&7)&&[0,7].includes(K&7)))){
    const v=(m.t&7)===(K&7)&&[0,7].includes(K&7),line=v?((K&7)?6:1):((K>>4)?6:1);
    for(let s=0;s<120;s++)if(!(s&0x88)&&s!==m.t&&(b[s]===4*me||b[s]===5*me)&&(v?(s&7)===line:s>>4===line))return["Ladder mate","Two heavy pieces roll the king to the edge."];
  }
  return[Cap(PN[n])+" mate","The king is attacked and has no way out."];
}

function nameMove(pos,m,book,prevOpening,list){
  const me=pos.side,b=pos.b,ply=pos.st.length+1,last=pos.st.length?pos.st[pos.st.length-1][0]:null;
  const P=PN[m.p],san=pos.san(m,list),to=sqName(m.t),n=m.pr||m.p;
  const wasChecked=pos.inCheck(),rel=s=>me>0?s>>4:7-(s>>4),file=m.t&7,before=b.slice();
  const oldPins=rays(b,m.f).map(r=>r.join()),oldT=targets(b,m.f);
  const victimLoose=m.c?!pos.attacked(m.t,-me):false;
  let L=[];const add=(t,note)=>L.push([t,note]);
  pos.make(m);
  const chk=pos.inCheck(),end=pos.legal().length?'':chk?'mate':'stalemate',opp=pos.k[-me];
  const loss=exchange(b,m.t,-me),net=(m.c?VAL[m.c]:0)-loss+(m.pr?VAL[m.pr]-100:0);
  let hit=ply<61&&!end?book.get(pos.epd()):null;
  if(end==='mate')L.push(mateName(pos,m,ply,me));
  if(end==='stalemate')add('Stalemate','No legal move and no check, so the game is drawn.');
  if(hit&&hit[1]!==prevOpening)add(hit[1],'Opening code '+hit[0]+' in the Encyclopaedia of Chess Openings.');
  if(!end){
    const direct=hits(b,m.t,opp);
    let others=0;if(chk)for(let s=0;s<120;s++)if(!(s&0x88)&&b[s]*me>0&&s!==m.t&&hits(b,s,opp))others++;
    if(m.fl===1)add('En passant','The pawn takes one that just ran past it on two squares.');
    if(m.pr)add(m.pr===5?'Promotion to queen':'Underpromotion to '+PN[m.pr],m.pr===5?'The pawn crossed the whole board.':'Choosing a '+PN[m.pr]+' when a queen was on offer.');
    if(m.fl===2)add('Kingside castling','The king tucks in behind the short side. Also called short castling.');
    if(m.fl===4)add('Queenside castling','The rook lands in the centre. Also called long castling.');
    if(direct&&others)add('Double check','Two pieces give check at once, so the king has to move.');
    else if(others&&m.fl!==2&&m.fl!==4)add('Discovered check','The '+P+' moves away and uncovers a check from behind.');
    if(m.p===3&&m.c===1&&rel(m.t)===6&&file===7&&direct&&(opp&7)===6&&loss)add('Greek gift','The classic bishop sacrifice on the castled king.');
    // forks count only real targets: the king, something dearer, or something unguarded
    const tg=targets(b,m.t).filter(s=>{const v=Math.abs(b[s]);return v===6||v>1&&(VAL[v]>VAL[n]+50||!guarded(b,s,-me))});
    if(tg.length>1&&!loss&&tg.some(s=>!oldT.includes(s))){
      const v=tg.map(s=>Math.abs(b[s])),k=v.includes(6),q=v.includes(5);
      add(tg.length>2&&k&&q?'Family fork':k&&q&&n!==5?'Royal fork':(n===5?'Queen':Cap(PN[n]))+' fork','Attacks '+and(tg.map(s=>'the '+PN[Math.abs(b[s])]+' on '+sqName(s)))+' at once.');
    }
    if(!loss)for(const r of rays(b,m.t)){
      const [x,y]=r.map(s=>Math.abs(b[s]));if(oldPins.includes(r.join())||oldPins.some(o=>+o.split(',')[0]===r[0]))continue;
      if(y===6&&x>1)add('Pin on the '+PN[x],'The '+PN[x]+' on '+sqName(r[0])+' cannot leave without exposing its king.');
      else if(y===5&&(x===2||x===3||x===4)&&n<5)add('Pin to the queen','If the '+PN[x]+' on '+sqName(r[0])+' moves, the queen behind it falls.');
      else if((x===6||x===5&&n<5)&&y>1&&y<6&&(VAL[y]>VAL[n]+50||!guarded(b,r[1],-me)))add('Skewer','When the '+PN[x]+' moves, the '+PN[y]+' behind it is lost.');
    }
    if(net<=-180&&m.p!==6){
      add((m.c||chk?Cap(P)+' sacrifice':Cap(P)+' offer'),'The '+P+' on '+to+' can be taken. Bold plan or blunder, the board will tell.');
    }
    if(wasChecked&&chk)add('Cross-check','Answers a check with a check.');
    const recapture=last&&last.c&&last.t===m.t;
    if(m.c&&m.fl!==1){
      const V=PN[m.c];
      if(recapture)add(m.p===m.c||VAL[m.c]>200?'Recapture on '+to:'Pawn recapture on '+to,'Takes back on the same square.');
      else if(victimLoose)add(m.c===1?'Pawn grab on '+to:'Free '+V+' on '+to,'The '+V+' on '+to+' had no defender.');
      else if(m.c===4&&(m.p===2||m.p===3))add('Winning the exchange','A '+P+' for a rook is a good trade.');
      else if(m.p===m.c||(m.p===2&&m.c===3)||(m.p===3&&m.c===2))add(m.p===m.c?Cap(P)+' trade':'Minor piece trade','Offers one '+P+' for one '+V+'.');
      else if(m.p===4&&(m.c===2||m.c===3)&&loss)add('Exchange sacrifice','Gives up a rook for a '+V+'.');
      else if(VAL[m.c]>VAL[m.p])add(Cap(P)+' takes '+V,'Wins more than the '+P+' is worth.');
      else add(Cap(P)+' takes '+V,'Captures on '+to+'.');
    }
    if(chk&&direct)add(Cap(PN[n])+' check on '+to,'The king has to answer.');
    if(wasChecked&&!m.c&&!chk)add(m.p===6?'King sidestep to '+to:Cap(P)+' block on '+to,m.p===6?'The king steps out of check.':'Puts the '+P+' in the line of the check. Also called interposing.');
    if(!m.c&&!wasChecked&&!m.fl||m.fl===8)quietName();
    if(!L.length)add(Cap(P)+' to '+to,'A plain, useful move.');
  }
  function quietName(){
    const home=me>0?0:7,r=rel(m.t),r0=rel(m.f),attack=targets(b,m.t).filter(s=>!oldT.includes(s)&&Math.abs(b[s])>1&&(VAL[Math.abs(b[s])]>VAL[n]+50||!guarded(b,s,-me)));
    const at=(rk,f)=>before[(me>0?rk:7-rk)*16+f];
    const own=(f,c)=>{for(let k=0;k<8;k++)if(b[k*16+f]===c)return true;return false};
    const foePawnAhead=()=>{for(let k=0;k<8;k++)for(let f=file-1;f<=file+1;f++)if(f>=0&&f<8&&b[k*16+f]===-me&&(k-(m.t>>4))*me>0)return true;return false};
    const hitAdd=()=>{if(attack.length&&!loss){const s=attack.sort((x,y)=>Math.abs(b[y])-Math.abs(b[x]))[0],q=PN[Math.abs(b[s])];add('Attack on the '+q,'The '+P+' on '+to+' threatens the '+q+' on '+sqName(s)+'.')}};
    if(m.p===3&&r===1&&(file===1||file===6)&&r0===0)add('Fianchetto','The bishop settles on the long diagonal. Italian for “little flank”.');
    if(m.p===2){
      const pg=[m.t-15*me,m.t-17*me].some(s=>!(s&0x88)&&b[s]===me);let kick=false;
      for(let k=0;k<8;k++)for(const f of [file-1,file+1])if(f>=0&&f<8&&b[k*16+f]===-me&&(k-(m.t>>4))*me>0)kick=true;
      if(r>=3&&r<=5&&pg&&!kick)add('Knight outpost on '+to,'Guarded by a pawn, and no enemy pawn can chase it away.');
    }
    if(m.p===4){
      let open=!own(file,1)&&!own(file,-1),half=!own(file,me)&&own(file,-me),pair=false;
      for(let k=0;k<8;k++){const s=k*16+file;if(s!==m.t&&b[s]===4*me&&hits(b,m.t,s)&&(m.f&7)!==file)pair=true}
      if(pair)add('Doubled rooks','Two rooks on the '+to[0]+'-file push together.');
      if(r===6&&r0!==6)add('Rook on the seventh','The rook raids the row where enemy pawns begin.');
      if(open&&(m.f&7)!==file)add('Open-file rook','No pawns stand on the '+to[0]+'-file.');
      else if(half&&(m.f&7)!==file)add('Half-open-file rook','Only an enemy pawn stands on the '+to[0]+'-file.');
      hitAdd();
      if((r===2||r===3)&&r0<2&&(m.f&7)===file)add('Rook lift','The rook climbs up so it can swing sideways.');
    }
    if(m.p===5||m.p===3){for(let s=0;s<120;s++)if(!(s&0x88)&&r>0&&rel(s)>0&&b[s]===(m.p===5?3:5)*me&&hits(b,m.t,s)&&hits(b,s,m.t)&&!hits(before,m.f,s)){add('Battery','Queen and bishop line up on one diagonal.');break}}
    if(m.p!==4)hitAdd();
    if(m.p===1){
      if(!foePawnAhead())add('Passed pawn push to '+to,'No enemy pawn can stop it any more.');
      const lever=targets(b,m.t).some(s=>Math.abs(b[s])===1);
      if(lever)add('Pawn break on '+to,'Challenges an enemy pawn and tries to open lines.');
      const k=pos.k[me];
      if(r===2&&r0===1&&rel(k)===0&&((k&7)>=6&&file>=6||(k&7)<=2&&file<=1)&&ply>12)add('Luft','Gives the king an escape square. German for “air”.');
      if((file===3||file===4)&&r>=3)add('Centre pawn push to '+to,'Takes space in the middle.');
      if((file<2||file>5)&&r>=3)add('Flank pawn push to '+to,'Gains ground on the side of the board.');
      if([m.t-15*me,m.t-17*me].some(s=>!(s&0x88)&&b[s]===me))add('Pawn chain link on '+to,'Guarded by the pawn behind it.');
      if([m.t+15*me,m.t+17*me].some(s=>!(s&0x88)&&b[s]===me))add('Pawn support on '+to,'Props up the pawn in front.');
      add('Pawn step to '+to,'A small, permanent change to the pawns.');
    }
    if(m.p===2){
      if(r0===0&&(m.f&7)%5===1){add(file===0||file===7?'Knight on the rim':'Knight development to '+to,file===0||file===7?'From the edge it reaches fewer squares.':'Out of its starting square and into play.')}
      if(r===0)add('Knight retreat to '+to,'Back to the first row to regroup.');
      if(file===0||file===7)add('Knight on the rim','From the edge it reaches fewer squares.');
      if(file>1&&file<6&&r>2&&r<6)add('Centralized knight on '+to,'In the middle it reaches the most squares.');
      add(r<r0?'Knight retreat to '+to:'Knight manoeuvre to '+to,'On its way to a better square.');
    }
    if(m.p===3){
      if(r0===0&&[2,5].includes(m.f&7))add('Bishop development to '+to,'Out of its starting square and into play.');
      add(r<r0?'Bishop retreat to '+to:'Bishop redeployment to '+to,r<r0?'Keeps the bishop, and its diagonal.':'Switches to a new diagonal.');
    }
    if(m.p===4){
      if(r===0&&r0===0)add('Rook shift to '+to,'Slides along the first row to a new file.');
      add(r<r0?'Rook retreat to '+to:(m.f&7)===file?'Rook advance to '+to:'Rook swing to '+to,'Repositions the rook.');
    }
    if(m.p===5){
      if(r0===0&&ply<16&&r>1)add('Early queen sortie to '+to,'The queen comes out before the other pieces.');
      add(r<r0?'Queen retreat to '+to:r>r0?'Queen advance to '+to:'Queen shift to '+to,'Finds the queen a new post.');
    }
    if(m.p===6){
      let heavy=0;for(let s=0;s<120;s++)if(!(s&0x88)&&Math.abs(b[s])>1&&Math.abs(b[s])<6)heavy+=VAL[Math.abs(b[s])];
      if(heavy>4000&&r>0)add('King walk to '+to,'A brave stroll with so many pieces still around.');
      else if(heavy<=2700&&file>1&&file<6&&r>1)add('King centralization on '+to,'In the endgame the king becomes a fighting piece.');
      else if(heavy>2700&&r===0&&(file>5||file<3))add('King tuck to '+to,'Moves the king to a safer corner.');
      add(r>r0?'King march to '+to:'King step to '+to,'One square at a time.');
    }
  }
  pos.undo();
  const seen=new Set();L=L.filter(x=>!seen.has(x[0])&&seen.add(x[0]));
  const plain=m.fl===2||m.fl===4?'King and rook castle '+(m.fl===2?'kingside':'queenside')
    :Cap(P)+' from '+sqName(m.f)+(m.c?' takes '+PN[m.c]+(m.fl===1?' in passing, landing on ':' on '):' to ')+to+(m.pr?', becomes a '+PN[m.pr]:'');
  return{title:L[0][0],note:L[0][1],also:L.slice(1,3).filter(x=>!/ to [a-h]\d$/.test(x[0])).map(x=>x[0]),plain:plain+(end==='mate'?', checkmate':chk?', check':''),san,opening:hit?hit[1]:prevOpening||'',book:hit?hit[2]:0,isOpening:!!hit&&L[0][0]===hit[1]};
}
function guarded(b,s,by){for(let q=0;q<120;q++)if(!(q&0x88)&&b[q]*by>0&&q!==s&&hits(b,q,s))return true;return false}
