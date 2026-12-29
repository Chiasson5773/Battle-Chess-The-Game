// Two players on two computers. PeerJS introduces the browsers to each other; the moves then go directly between them.
const Online={
  // Claude's page viewer blocks direct connections, so this only appears on the game's own web address
  can:()=>!!self.RTCPeerConnection&&/^https?:$/.test(location.protocol)&&!/claude|anthropic/i.test(location.hostname)&&!self.claude,
  lib:null,
  script(){return this.lib||(this.lib=new Promise((y,n)=>{const s=document.createElement('script');s.src='peerjs.min.js';s.onload=y;s.onerror=()=>{this.lib=null;n()};document.head.append(s)}))},
  start(join,w){
    const me={host:!join,on:false,conn:null,send(d){if(this.conn&&this.conn.open)this.conn.send(d)},close(){this.done=true;this.on=false;if(this.peer)this.peer.destroy()}};
    const id=join||Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>(b%36).toString(36)).join(''),link=location.href.split('#')[0]+'#join-'+id,pre='chess-by-name-';
    const say=(t,l)=>{if(!me.done)w.status(t,l)};
    const use=c=>{
      if(me.conn&&me.conn.open&&me.host){c.on('open',()=>c.close());return}
      me.conn=c;
      c.on('open',()=>{me.on=true;if(me.host)me.send(w.state());say('Your friend is here. New game swaps sides.')});
      c.on('data',d=>{if(!me.done&&me.conn===c&&d&&typeof d==='object')w.msg(d)});
      c.on('close',()=>{if(me.conn!==c)return;me.on=false;say(me.host?'Your friend left. They can come back with the same link.':'The connection closed. Open the invite link again to come back.',me.host?link:'')});
    };
    setTimeout(()=>say('Connecting…'));
    this.script().then(()=>{
      if(me.done)return;const o=self.CHESS_PEER||{},p=me.peer=join?new Peer(o):new Peer(pre+id,o);
      p.on('open',()=>{if(join)use(p.connect(pre+id,{reliable:true}));else say('Send this link to your friend and keep this page open. The game starts when they open it.',link)});
      if(!join)p.on('connection',use);
      p.on('disconnected',()=>{if(!me.done&&!p.destroyed)setTimeout(()=>{try{p.reconnect()}catch(e){}},1500)});
      p.on('error',e=>{if(!me.on)say(e.type==='peer-unavailable'?'That game is not open. Ask your friend to keep their page open, then open the link again.':'Could not connect. Check your internet connection and try again.',me.host?link:'')});
    }).catch(()=>say('The online part did not load. Reload the page and try again.'));
    return me;
  }
};
