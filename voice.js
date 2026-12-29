// Reads move names with recorded clips. voice/index.json lists each phrase as [pack, start, length];
// longer names are joined from their parts, such as "Sicilian Defense" + "Najdorf Variation" or "Knight outpost" + "on e5".
const Voice={
  idx:null,packs:new Map(),end:0,nodes:[],turn:0,
  load(){return this.idx||(this.idx=fetch('voice/index.json').then(r=>{if(!r.ok)throw 0;return r.json()}).catch(()=>null))},
  pack(n){
    let p=this.packs.get(n);
    if(p)this.packs.delete(n);else p=fetch(`voice/v${n}.mp3`).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>new Promise((y,x)=>Stage.ac.decodeAudioData(b,y,x))).catch(()=>{this.packs.delete(n);return null});
    this.packs.set(n,p);if(this.packs.size>12)this.packs.delete(this.packs.keys().next().value);return p},
  parts(t,I){ // [phrase, pause after it]
    const m=t.match(/^(.*?) ((?:to|on) [a-h][1-8])$/);if(m&&I[m[1]]&&I[m[2]])return[[m[1],.015],[m[2],.3]];
    if(I[t])return[[t,.3]];
    const l=t.split(/[:,] /);return l.every(x=>I[x])?l.map((x,i)=>[x,i<l.length-1?.12:.3]):null},
  async say(list){
    const me=++this.turn,I=await this.load();Stage.wake();
    const seq=I&&Stage.ac?list.map(t=>this.parts(t,I)):[null];
    if(seq.some(x=>!x))return this.fallback(list);
    const flat=seq.flat(),bufs=await Promise.all(flat.map(([t])=>this.pack(I[t][0])));if(me!==this.turn)return;if(bufs.some(b=>!b))return this.fallback(list);
    const ac=Stage.ac,now=ac.currentTime;if(this.end-now>1.6)this.hush();let at=Math.max(now+.05,this.end);const t0=at;
    if(!this.out){this.out=ac.createGain();this.out.gain.value=1.25;this.out.connect(ac.destination)}
    flat.forEach(([t,gap],i)=>{const [,s,d]=I[t],n=ac.createBufferSource(),g=ac.createGain();n.buffer=bufs[i];g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(1,at+.012);g.gain.setValueAtTime(1,at+d-.03);g.gain.linearRampToValueAtTime(0,at+d);n.connect(g).connect(this.out);n.start(at,s,d);this.nodes.push(n);at+=d+gap});
    this.end=at;this.said=flat.map(x=>x[0]);
    if(Stage.out){const g=Stage.out.gain;g.cancelScheduledValues(now);g.setTargetAtTime(.2,t0-.03,.05);g.setTargetAtTime(.55,at,.25)} // battle sounds duck under the voice
  },
  hush(){this.nodes.forEach(n=>{try{n.stop()}catch(e){}});this.nodes=[];this.end=0},
  stop(){this.turn++;this.hush();if(self.speechSynthesis)speechSynthesis.cancel()},
  fallback(list){ // no clips: use the most natural voice this device has
    const s=self.speechSynthesis;if(!s)return;s.cancel();const v=s.getVoices().filter(v=>/^en/i.test(v.lang)),q=v=>/natural|neural/i.test(v.name)*8+/online|premium|enhanced|siri/i.test(v.name)*5+/google|samantha|ava|allison/i.test(v.name)*3+/en-US/i.test(v.lang)*1;
    const u=new SpeechSynthesisUtterance(list.join('. '));const b=v.sort((a,c)=>q(c)-q(a))[0];if(b)u.voice=b;u.rate=.95;s.speak(u)}
};
