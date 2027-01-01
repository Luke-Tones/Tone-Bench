'use strict';
/* ---------- MessagePack (the pedal's data format) ---------- */
class Flt{constructor(v){this.v=Math.fround(v)}}
class Raw{constructor(b){this.b=b}}
const TD=new TextDecoder(),TE=new TextEncoder();
function unpack(b,pos=0){
  const dv=new DataView(b.buffer,b.byteOffset,b.byteLength);let p=pos;
  const need=n=>{if(p+n>b.length)throw Error('preset data ended early')};
  const raw=n=>{need(n);const r=b.slice(p,p+n);p+=n;return new Raw(r)};
  const arr=n=>{const a=[];for(let i=0;i<n;i++)a.push(rd());return a};
  const map=n=>{const m=new Map();for(let i=0;i<n;i++){const k=rd();m.set(k,rd())}return m};
  function rd(){
    need(1);const t=b[p++];
    if(t<0x80)return t;if(t<0x90)return map(t&15);if(t<0xa0)return arr(t&15);if(t<0xc0)return raw(t&31);if(t>=0xe0)return t-256;
    const u=(n,f)=>{need(n);const v=dv[f](p);p+=n;return v};
    switch(t){
      case 0xc0:return null;case 0xc2:return false;case 0xc3:return true;
      case 0xc4:case 0xd9:return raw(u(1,'getUint8'));case 0xc5:case 0xda:return raw(u(2,'getUint16'));case 0xc6:case 0xdb:return raw(u(4,'getUint32'));
      case 0xca:return new Flt(u(4,'getFloat32'));case 0xcb:return new Flt(u(8,'getFloat64'));
      case 0xcc:return u(1,'getUint8');case 0xcd:return u(2,'getUint16');case 0xce:return u(4,'getUint32');
      case 0xcf:return Number(u(8,'getBigUint64'));
      case 0xd0:return u(1,'getInt8');case 0xd1:return u(2,'getInt16');case 0xd2:return u(4,'getInt32');case 0xd3:return Number(u(8,'getBigInt64'));
      case 0xdc:return arr(u(2,'getUint16'));case 0xdd:return arr(u(4,'getUint32'));
      case 0xde:return map(u(2,'getUint16'));case 0xdf:return map(u(4,'getUint32'));
    }
    throw Error('unexpected byte 0x'+t.toString(16)+' in preset data');
  }
  const value=rd();return{value,end:p};
}
let pack=function(v,o=[]){
  if(v===null||v===undefined)o.push(0xc0);
  else if(v===true)o.push(0xc3);else if(v===false)o.push(0xc2);
  else if(v instanceof Flt){const d=new DataView(new ArrayBuffer(4));d.setFloat32(0,v.v);o.push(0xca);for(let i=0;i<4;i++)o.push(d.getUint8(i))}
  else if(typeof v==='number'){
    if(!Number.isInteger(v))throw Error('untyped number '+v);
    if(v>=0){if(v<128)o.push(v);else if(v<256)o.push(0xcc,v);else if(v<65536)o.push(0xcd,v>>8,v&255);else o.push(0xce,(v>>>24)&255,(v>>>16)&255,(v>>>8)&255,v&255)}
    else if(v>=-32)o.push(v+256);else if(v>=-128)o.push(0xd0,v+256);else o.push(0xd1,((v+65536)>>8)&255,(v+65536)&255);
  }
  else if(typeof v==='string'||v instanceof Raw){const b=v instanceof Raw?v.b:TE.encode(v);const n=b.length;if(n<32)o.push(0xa0|n);else if(n<256&&!(v instanceof Raw))o.push(0xd9,n);else o.push(0xda,n>>8,n&255);for(const x of b)o.push(x)}
  else if(Array.isArray(v)){if(v.length<16)o.push(0x90|v.length);else o.push(0xdc,v.length>>8,v.length&255);for(const x of v)pack(x,o)}
  else if(v instanceof Map){if(v.size<16)o.push(0x80|v.size);else o.push(0xde,v.size>>8,v.size&255);for(const[k,x]of v){pack(k,o);pack(x,o)}}
  else throw Error('cannot pack '+v);
  return o;
};
const mp=(...kv)=>{const m=new Map();for(let i=0;i<kv.length;i+=2)m.set(kv[i],kv[i+1]);return m};
const txt=v=>(v instanceof Raw?TD.decode(v.b):String(v??'')).replace(/\0+$/,'').trim();
const num=v=>v instanceof Flt?v.v:v;
const hex=s=>Uint8Array.from(s.replace(/\s/g,'').match(/../g),x=>parseInt(x,16));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const u16=(b,i)=>b[i]|b[i+1]<<8,u32=(b,i)=>(b[i]|b[i+1]<<8|b[i+2]<<16|b[i+3]<<24)>>>0;

/* ---------- Frames ---------- */
const CH={read:[0x1001,0x03ef],write:[0x1080,0x03ed],event:[0x1002,0x03f0]};
const HS=['0c00002801 10ef0300000002000100210010 0000','110000180110ef030002000400100000 010002000100000002000000','080000180110ef030003000809100000','1a0000180110ef030004000409100000 010002000a0000008366cd03e864ccfe65800000','080000180110ef03000500081a100000'].map(hex);
const OPEN_PRESETS=hex('190000180110ef03000600041a100000 01000200090000008366cd03e9640065c0000000');
const WS=['0c0000288010ed030000000200010021 00100000','110000188010ed030002000400100000 010006000100000006000000','080000188010ed030003000809100000','190000188010ed030004000409100000 01000600090000008366cd03e8644c6580000000'].map(hex);
const ES=['0c0000280210f003000000020001002100100000','110000180210f0030002000400100000010004000100000004000000','080000180210f0030003000809100000'].map(hex);
function small(ch,seq,cmd,cursor){const[s,d]=CH[ch];return Uint8Array.of(8,0,0,0x18,s&255,s>>8,d&255,d>>8,0,seq&255,0,cmd,cursor&255,cursor>>8&255,cursor>>16&255,cursor>>>24)}
function frame(ch,sub,seq,cmd,cursor,payload){
  const b=pack(payload);if(16+b.length>255)throw Error('command too long');
  const pad=(4-b.length%4)%4,f=new Uint8Array(24+b.length+pad);
  f.set(small(ch,seq,cmd,cursor));f[0]=16+b.length;f.set([1,0,sub,0,b.length&255,b.length>>8,0,0],16);f.set(b,24);return f;
}
const openObj=(obj,args)=>frame('read',2,7,0x0c,0x1038,mp(102,1002,100,obj,101,args));
const framed=(f,sub)=>f.length>=24&&f[17]===0&&f[18]===sub&&f[19]===0&&f[16]<2;
const bodyOf=f=>{try{const v=unpack(f,24).value;return v instanceof Map?v:null}catch{return null}};
const isEvent=f=>f.length>16&&u16(f,4)===0x03f0&&f[11]===4;
const QUIET=3500;
class Timeout extends Error{}
class Gone extends Error{}

/* ---------- USB link ---------- */
class Link{
  constructor(dev){this.dev=dev;this.heard=0;this.q=[];this.events=[];this.wait=null;this.alive=true}
  async open(){
    const d=this.dev;await d.open();
    if(!d.configuration)await d.selectConfiguration(1);
    let hit=null;
    for(const i of d.configuration.interfaces)for(const a of i.alternates){
      const o=a.endpoints.find(e=>e.type==='bulk'&&e.direction==='out'),n=a.endpoints.find(e=>e.type==='bulk'&&e.direction==='in');
      if(o&&n&&a.interfaceClass===255&&!hit)hit={i:i.interfaceNumber,o:o.endpointNumber,n:n.endpointNumber};
    }
    if(!hit)throw Error('This device has no editing connection.');
    await d.claimInterface(hit.i);this.hit=hit;
    for(const[dir,e]of[['out',hit.o],['in',hit.n]])try{await d.clearHalt(dir,e)}catch{}
    this.loop();
  }
  async loop(){
    let stalls=0;
    while(this.alive){
      let r;try{r=await this.dev.transferIn(this.hit.n,512)}catch(e){this.die(e);return}
      if(r.status==='stall'){if(++stalls>20){this.die(Error('USB kept stalling'));return}try{await this.dev.clearHalt('in',this.hit.n)}catch{}await sleep(20*stalls);continue}stalls=0;
      if(!r.data||!r.data.byteLength)continue;
      const f=new Uint8Array(r.data.buffer,r.data.byteOffset,r.data.byteLength).slice();
      if(this.match(f,'event'))this.heard=performance.now();
      if(isEvent(f)){this.events.push(f);if(this.events.length>300)this.events.shift();continue}
      if(this.wait&&this.match(f,this.wait.ch)){const w=this.wait;this.wait=null;clearTimeout(w.t);w.ok(f)}
      else{this.q.push(f);if(this.q.length>64)this.q.shift()}
    }
  }
  match(f,ch){return f.length>=8&&u16(f,4)===CH[ch][1]&&u16(f,6)===CH[ch][0]}
  die(e){if(!this.alive)return;this.alive=false;this.why=e;if(this.wait){clearTimeout(this.wait.t);this.wait.no(new Gone('The pedal was disconnected.'));this.wait=null}this.onGone&&this.onGone(e)}
  discard(ch){this.q=this.q.filter(f=>!this.match(f,ch))}
  async send(f){if(!this.alive)throw new Gone('The pedal is not connected.');let t;const r=await Promise.race([this.dev.transferOut(this.hit.o,f),new Promise((_,no)=>t=setTimeout(()=>no(new Timeout('The pedal stopped listening.')),3000))]).finally(()=>clearTimeout(t));if(r.status!=='ok'){if(r.status==='stall')try{await this.dev.clearHalt('out',this.hit.o)}catch{}throw Error('USB write failed ('+r.status+')')}}
  recv(ch,ms){
    const i=this.q.findIndex(f=>this.match(f,ch));if(i>=0)return Promise.resolve(this.q.splice(i,1)[0]);
    if(!this.alive)return Promise.reject(new Gone('The pedal is not connected.'));
    return new Promise((ok,no)=>{const w={ch,ok,no};w.t=setTimeout(()=>{if(this.wait===w)this.wait=null;no(new Timeout('The pedal did not answer in time.'))},ms);this.wait=w});
  }
  async ask(f,ch,ms=2000){await this.send(f);return this.recv(ch,ms)}
  async close(){this.alive=false;try{await this.dev.releaseInterface(this.hit.i)}catch{}try{await this.dev.close()}catch{}}
}

/* ---------- Pedal: the three channels ---------- */
class Pedal{
  constructor(dev,log=()=>{}){this.link=new Link(dev);this.log=log;this.lock=Promise.resolve();this.tx=2000;this.used=false;this.w=null;this.e=null;this.hops=[]}
  excl(fn){const r=this.lock.then(fn,fn);this.lock=r.catch(()=>{});return r}
  async connect(){await this.link.open()}
  async readHs(){
    const L=this.link;let err;
    for(let a=0;a<5;a++){
      try{
        L.discard('read');let first=0;
        // After an earlier read the pedal treats the first hello as a reset and stays silent.
        if(this.used&&a===0){try{await L.ask(HS[0],'read',100);first=1}catch(e){if(!(e instanceof Timeout))throw e;L.discard('read')}}
        else if(a===0)await sleep(50);
        for(let i=first;i<5;i++)await L.ask(HS[i],'read',300);
        this.used=true;return;
      }catch(e){if(!(e instanceof Timeout))throw e;err=e;this.log('read hello retry '+(a+1));await sleep(300*2**a)}
    }
    throw err;
  }
  async stream(openFrame,done){
    const L=this.link;await this.readHs();await L.ask(OPEN_PRESETS,'read');
    const first=await L.ask(openFrame,'read');
    const head=first.length>24?first.slice(24):new Uint8Array(0);
    let buf=new Uint8Array(70000),len=head.length,seq=8,off=0x1000,empties=0,chunks=0;buf.set(head);
    while(chunks<250){
      let f=await L.ask(small('read',seq,8,off),'read');
      while(f.length<=16&&chunks===0&&empties<3){empties++;try{f=await L.recv('read',400)}catch(e){if(!(e instanceof Timeout))throw e;break}}
      if(f.length<=16)break;
      const at=head.length+off-0x1000;if(at+f.length>buf.length)break;
      buf.set(f.subarray(16),at);len=Math.max(len,at+f.length-16);chunks++;
      if(done&&done(buf.subarray(0,len)))break;
      off+=0x100;seq=(seq+1)&255;
    }
    return buf.slice(0,len);
  }
  async retryRead(fn){let err;for(let a=0;a<3;a++){try{return await fn()}catch(e){if(e instanceof Gone)throw e;err=e;this.log('read retry: '+e.message);await sleep(250*(a+1))}}throw err}
  object(obj,args){return this.excl(()=>this.retryRead(async()=>{
    const b=await this.stream(openObj(obj,args));
    const skip=b[1]===0&&b[2]===2&&b[3]===0&&b[0]<2?8:0;
    const m=unpack(b,skip).value;if(!(m instanceof Map))throw Error('unreadable answer');
    if(m.get(103)!==0)throw Error('the pedal refused the read');
    return m.get(104);
  }))}
  async names(setlist){return this.excl(()=>this.retryRead(async()=>{
    const f=hex('1d0000180110ef030007000c38100000 010002000d0000008366cd03ea6401 65826b0065020000 00');f[34]=setlist;
    let list=[];await this.stream(f,b=>(list=scanNames(b)).length>=128);if(list.length!==128)throw Error('only '+list.length+' of 128 preset names arrived');return list;
  }))}
  async active(){const m=await this.object(23,mp(107,0,101,2));return{setlist:m.get(107),slot:m.get(108),name:txt(m.get(109))}}
  async current(){return (await this.object(22,mp(107,0,101,2))).b}
  async stored(setlist,slot){const r=await this.object(4,mp(107,setlist,108,slot,101,2));return r?r.b:null}
  async writeHs(){
    const L=this.link;let err;
    for(let a=0;a<5;a++){
      try{L.discard('write');let r;for(const p of WS)r=await L.ask(p,'write',a?2000:300);
        if(!framed(r,6))for(const end=performance.now()+400;performance.now()<end;){try{const f=await L.recv('write',end-performance.now());if(framed(f,6)){r=f;break}}catch(e){if(!(e instanceof Timeout))throw e}}
        this.w={seq:5,cur:0x1009+(framed(r,6)?8+u16(r,20):r.length>16?r.length-16:0),ka:performance.now()+1000};return}
      catch(e){if(!(e instanceof Timeout))throw e;err=e;this.log('write hello retry '+(a+1));await sleep(300*2**a)}
    }
    throw err;
  }
  async once(op,args,cmd){
    if(this.w&&performance.now()-this.w.ka>QUIET-1000)this.w=null;
    if(!this.w)await this.writeHs();
    const w=this.w,tx=++this.tx;
    await this.link.send(frame('write',6,w.seq,cmd,w.cur,mp(102,tx,100,op,101,args)));w.seq=(w.seq+1)&255;w.ka=performance.now()+1000;
    const end=performance.now()+2000;
    while(true){
      const left=end-performance.now();if(left<=0)throw new Timeout('The pedal did not confirm the change.');
      const f=await this.link.recv('write',left);
      if(!framed(f,6))continue;
      w.cur+=8+u16(f,20);               // position counts what the pedal sent back
      const b=bodyOf(f);if(b&&b.get(102)===tx)return b;
    }
  }
  /** Send one change. Resent once on a fresh channel if refused. */
  cmd(op,args,{ok=[0],byte=4,tries=2}={}){return this.excl(async()=>{
    let why;
    for(let a=0;a<tries;a++){
      try{const b=await this.once(op,args,byte);if(ok.includes(b.get(103)))return b;
        const d=b.get(104);why='the pedal refused it (code '+b.get(103)+(d instanceof Map&&d.has(111)?'/'+d.get(111):'')+')'}
      catch(e){if(!(e instanceof Timeout))throw e;why=e.message}
      this.w=null;this.log('command '+op+': '+why);
    }
    throw Error(why);
  })}
  recall(setlist,slot){this.loadedAt=performance.now();return this.cmd(20,mp(107,setlist,108,slot),{ok:[0,1]})}
  /** Load a preset and make sure the pedal really moved: now and then it says yes and stays where it was. */
  async load(setlist,slot,then){for(let a=0;a<3;a++){await this.recall(setlist,slot);await sleep(a?400:120);if(then)await then();const s=await this.active();this.loadedAt=performance.now();if(s.slot===slot&&s.setlist===setlist)return s;this.log('asked for slot '+slot+', pedal stayed on '+s.slot)}throw Error('The pedal did not switch presets. Try again.')}
  snapshot(i){this.hops.push({i,t:performance.now()});return this.cmd(88,mp(92,i))}
  snapName(i,n){return this.cmd(89,mp(92,i,109,n.slice(0,10)+'\0'))}
  snapColor(i,c){return this.cmd(98,mp(92,i,66,c))}
  bypass(raw,on){return this.cmd(41,mp(98,raw,59,!!on))}
  param(raw,idx,v,extra){return this.cmd(30,mp(98,raw,29,!extra,26,0,28,idx,119,v))}
  model(raw,id){return this.cmd(40,mp(98,raw,100,mp(23,false,25,id,26,-1)))}
  focus(raw){return this.cmd(78,mp(98,raw))}
  async remove(raw){await this.cmd(28,mp(98,raw));await this.cmd(78,mp(98,raw))}
  footswitch(raw,fs){return this.cmd(56,mp(98,raw,102,fs),{tries:1})}
  unfoot(raw,fs){return this.cmd(57,mp(98,raw,102,fs),{tries:1})}
  /** Let a controller move a knob. 11 is the snapshots, 1 and 2 are the expression pedals, 3 to 10 footswitches. */
  assign(raw,i,who=11,min=0,max=1){const a=mp(98,raw,29,true,26,0,28,i,74,who,71,i);if(who!==11){a.set(72,new Flt(min));a.set(73,new Flt(max))}return this.cmd(37,a)}
  unassign(raw,i){return this.cmd(36,mp(98,raw,29,true,26,0,28,i),{byte:0x0c})}
  save(slot,name){return this.cmd(71,mp(107,1,108,slot,109,name+'\0'))}
  openEvents(){return this.excl(()=>this.openE(4))}
  async openE(tries){for(let a=0;a<tries;a++){try{this.link.discard('event');this.link.events.length=0;for(const p of ES)await this.link.ask(p,'event',a?1500:400);this.link.heard=performance.now();this.e={seq:4,cur:0x1009,ka:0,wait:this.e?.wait||6000};return true}catch(e){if(!(e instanceof Timeout))throw e;await sleep(300)}}return false}
  poll(){return this.excl(async()=>{
    const out=[],L=this.link,now=performance.now();
    if(this.w&&now-this.w.ka>QUIET-1000)this.w=null;
    if(this.w&&now>=this.w.ka){this.w.ka=now+1000;await L.send(small('write',this.w.seq,0x10,this.w.cur));this.w.seq=(this.w.seq+1)&255}
    if(!this.e)return out;
    // The pedal drops this channel after about 4 s of silence. Open it again and ask for a fresh look.
    const gap=this.e.ka&&now-this.e.ka>QUIET-200,deaf=now-L.heard>this.e.wait;
    if(gap||deaf){const e=this.e;if(deaf)e.wait=Math.min(60000,e.wait*2);this.log('live updates reopened');if(!await this.openE(2)){L.heard=now;e.ka=now;this.e=e}out.push({t:'sync'})}
    if(now>=this.e.ka){this.e.ka=now+200;await L.send(small('event',this.e.seq,0x10,this.e.cur));this.e.seq=(this.e.seq+1)&255}
    await sleep(8);
    while(L.events.length){const f=L.events.shift();this.e.cur+=8+u16(f,20);await L.send(small('event',this.e.seq,8,this.e.cur));this.e.seq=(this.e.seq+1)&255;this.e.wait=6000;const b=bodyOf(f);if(b)out.push(readEvent(b));if(!L.events.length)await sleep(5)}
    L.discard('event');if(L.q.length>40)L.discard('write');
    return out.filter(Boolean);
  })}
}
function readEvent(b){
  const op=b.get(105);let d=b.get(106);if(d instanceof Map&&d.get(106)instanceof Map)d=d.get(106);if(!(d instanceof Map))d=new Map();
  if(op===30)return{t:'param',raw:d.get(98),idx:d.get(28),extra:d.get(29)===false,v:d.get(119)};
  if(op===49&&d.has(59))return{t:'bypass',raw:d.get(98),on:!!d.get(59)};
  if(op===49||op===21||op===40||op===34)return{t:'chain'};
  if(op===42||op===46)return{t:'snap',i:d.get(92)};
  if(op===8)return{t:'loaded',setlist:d.get(107),slot:d.get(108)};
  if(op===6)return{t:'name',setlist:d.get(107),slot:d.get(108),name:txt(d.get(109))};
  if(op===22&&d.get(118)===16)return{t:'tempo',v:num(d.get(119))};
  return null;
}
function scanNames(b){const out=[];for(let i=5;i<b.length-4;i++)if(b[i]===0xcd&&b[i+1]===0&&b[i+2]===0x6d&&b[i-5]===0x81&&b[i-4]===0xcd){try{const r=unpack(b,i+3);out.push(r.value instanceof Raw?txt(r.value):'')}catch{}}return out}

/* ---------- Preset decoding ---------- */
/** v in the same kind of number as the knob holds now. */
const like=(now,v)=>typeof now==='boolean'?!!num(v):now instanceof Flt?new Flt(Number(num(v))):Math.round(Number(num(v)));
function readPreset(blob){
  const a=unpack(blob);if(txt(a.value)!=='l6-helix')throw Error('not a POD Go preset');
  const t=unpack(blob,a.end),B=unpack(blob,t.end).value,blocks=[];let input=null,inVals=null;
  B.get(0).get(22).forEach((e,raw)=>{
    const c=e.get(19),p=e.get(20);
    if(c===0){input=p.get(5);inVals=p.get(7)?.get(4)||null}
    if(c===8)blocks.push({raw,empty:true});
    if(c===6){const n=p.get(11);blocks.push({raw,id:p.get(24).get(25),on:!!p.get(10),vals:n.get(4),main:n.get(3)})}
    if(c===7){const n=p.get(7);blocks.push({raw,id:p.get(8),on:!!p.get(10),vals:n.get(4),main:n.get(3),looper:true})}
  });
  const S=B.get(10)||new Map(),snap=S.get(6)||0,par={},ctl={},fs={};
  for(const g of B.get(4)||[])for(const c of g||[]){const d=c.get(1),r=d?.get(6),b=blocks.find(b=>b.raw===d?.get(5));if(!r||d.get(4)!==0||!b?.vals)continue;
    const i=r.get(29)+(r.get(41)?b.main:0),now=b.vals[i];if(now===undefined)continue;
    if(d.get(0)===11)par[b.raw+':'+i]=(S.get(10)||[]).map((s,j)=>{const e=j===snap?null:(s.get(2)||[]).find(e=>e[1]===c.get(0)&&e[2]!=null);return e?like(now,e[2]):now});
    else ctl[b.raw+':'+i]={num:d.get(0),min:num(d.get(2))??0,max:num(d.get(3))??1}}
  (B.get(3)?.get(8)||[]).forEach((g,n)=>{for(const e of g||[]){const d=e.get(11);if(d?.get(0)===1&&d.get(8)>0)fs[d.get(8)]??=n}});
  return{blocks,input,inVals,par,ctl,fs,tempo:num(B.get(5)?.get(16))??120,snap,fw:txt(B.get(7)?.get(37)),
    snaps:(S.get(10)||[]).map(s=>({name:txt(s.get(4)),color:s.get(12)||0,on:(s.get(3)||[]).map(x=>!!x[1])}))};
}

/* ---------- Model catalog ---------- */
const MODELS=new Map(),BYSYM=new Map();
function loadCatalog(C){
  for(const[id,[sym,name,cat,sub,ps]]of Object.entries(C.m)){
    const m={id:+id,sym,name,cat,sub,params:ps.map(([i,def])=>{const[k,dt,min,max,vt]=C.p[i];return{key:k,min,max,vt,def,ctl:C.c[dt]||null}})};
    m.main=m.params.filter(p=>!p.key.startsWith('@')).length;
    m.group=m.cat==='EQ'&&sym.includes('_STATIC_')?'Preset EQ':['Amp','Cab','Vol','Wah','Send/Return'].includes(cat)?cat:'Effect';
    MODELS.set(m.id,m);BYSYM.set(sym,m);
  }
}
const wire=(p,v)=>p.vt===2?!!v:p.vt===0?Math.round(Number(v)):new Flt(Number(v));
const pretty=k=>({ChVol:'Ch Vol','@trails':'Trails','@mic':'Mic',LowCut:'Low Cut',HighCut:'High Cut',SyncSelect1:'Note',TempoSync1:'Tempo Sync',SyncSelect2:'Note 2',TempoSync2:'Tempo Sync 2',BiasX:'Bias X'}[k]||k.replace(/^@/,'').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/([a-zA-Z])(\d)/g,'$1 $2'));
function show(p,v){
  v=num(v);if(typeof v==='boolean')return v?'On':'Off';const c=p.ctl;
  if(!c)return String(Math.round(v*100)/100);
  if(c.d)return c.l?c.l[v-(Number(p.min)||0)]??String(v):String(v+(c.o||0));
  let x=v*c.s;if(c.r)x=c.r[0]+(v-p.min)/(p.max-p.min)*(c.r[1]-c.r[0]);
  const f=c.f.find(r=>x>=r[0]&&x<r[1])||c.f[c.f.length-1];x*=f[3];
  return f[2].replace(/%(\+?)(?:\.(\d))?[fd]/,(_,s,d)=>{let t=x.toFixed(+(d??0));if(s&&x>0)t='+'+t;return t}).replace('%%','%');
}

/* ---------- Snapshot lights: the same colour always means the same kind of sound ---------- */
const LIGHTS=[['Auto','#8a8f94'],['White','#f4f4f4'],['Red','#ff4b3e'],['Dark orange','#ff7a1f'],['Light orange','#ffa640'],['Yellow','#ffe14a'],['Green','#4fd868'],['Turquoise','#3fd9c8'],['Blue','#4b8dff'],['Violet','#9a6bff'],['Pink','#ff7ac8'],['Off','#2a2d30']];
function roleColors(names){const used=new Set(),R=[[/lead|solo|soar|riff|hook/i,2],[/swell|pad|wide|ambient/i,8],[/clean|verse|funk|dry|edge|warm|pluck|pickin|rhythm|chime/i,6],[/chorus|drive|crunch|push|grit|hot|bridge|chug|open|sustain/i,5]],out=names.map(()=>0);
  names.forEach((n,i)=>{const c=R.find(r=>r[0].test(n))?.[1];if(c&&!used.has(c)){used.add(c);out[i]=c}});
  const left=[6,5,2,8].filter(c=>!used.has(c));return out.map(c=>c||left.shift())}
/* ---------- Tones: what Claude designs, and how it gets onto the pedal ---------- */
function toneFromPgp(doc){
  const t=doc?.data?.tone;if(!t?.dsp0)throw Error('This is not a POD Go preset file.');
  const blocks=[];
  for(let i=0;i<10;i++){const b=t.dsp0['block'+i];if(!b||!b['@model'])continue;
    const m=BYSYM.get(b['@model']);if(!m){if(/Looper/.test(b['@model']))continue;throw Error('It uses a model this program does not know: '+b['@model'])}
    const params={};for(const p of m.params)if(p.key in b)params[p.key]=b[p.key];
    const fs=t.footswitch?.dsp0?.['block'+i]?.['@fs_index'];
    const par={},ctl={};for(const[key,c]of Object.entries(t.controller?.dsp0?.['block'+i]||{})){const p=m.params.find(p=>p.key===key),n=c?.['@controller'];if(!p||key.startsWith('@')||!n)continue;
      if(n===11)par[key]=[0,1,2,3].map(s=>t['snapshot'+s]?.controllers?.dsp0?.['block'+i]?.[key]?.['@value']??params[key]??p.def);else ctl[key]={num:n,min:c['@min']??0,max:c['@max']??1}}
    blocks.push({pos:i,m,on:b['@enabled']!==false,params,par,ctl,fs:fs>=1&&fs<=8?fs-1:null});}
  const snaps=[0,1,2,3].map(i=>{const s=t['snapshot'+i]||{};return{color:s['@ledcolor']||0,name:s['@name']||'SNAPSHOT '+(i+1),used:s['@valid']!==false,on:Object.fromEntries(blocks.map(b=>[b.pos,s.blocks?.dsp0?.['block'+b.pos]??b.on]))}});
  const gi=t.dsp0.input||{};return{gate:gi.noiseGate===true?{th:num(gi.threshold)??-52,de:num(gi.decay)??.3}:null,name:doc.data.meta?.name||'Tone',tempo:num(t.global?.['@tempo'])||120,blocks,snaps};
}
function toneFromPreset(pr,name){
  const blocks=pr.blocks.filter(b=>!b.empty&&!b.looper&&MODELS.has(b.id)).map(b=>{const m=MODELS.get(b.id);const mine=(o,f)=>Object.fromEntries(Object.entries(o||{}).map(([k,v])=>[k.split(':').map(Number),v]).filter(([[r,i]])=>r===b.raw&&m.params[i]).map(([[,i],v])=>[m.params[i].key,f(v)])),g=pr.fs?.[b.raw];
    return{pos:b.raw-1,m,on:b.on,fs:g>=0&&g<8?g:null,par:mine(pr.par,v=>v.map(num)),ctl:mine(pr.ctl,v=>v),params:Object.fromEntries(m.params.slice(0,b.vals.length).map((p,i)=>[p.key,num(b.vals[i])]))}});
  return{gate:pr.inVals?.[0]===true?{th:num(pr.inVals[1]),de:num(pr.inVals[2])}:null,name,tempo:pr.tempo,blocks,snaps:pr.snaps.map(s=>({name:s.name,color:s.color,used:true,on:Object.fromEntries(blocks.map(b=>[b.pos,s.on[b.pos+1]??true]))}))};
}
/** Match each block of a tone to a slot of the preset now on the pedal. */
function planTone(tone,pr){
  const ampRaw=pr.blocks.find(b=>!b.empty&&MODELS.get(b.id)?.group==='Amp')?.raw??99,ampPos=tone.blocks.find(b=>b.m.group==='Amp')?.pos??99;
  const map=[],missing=[],used=new Set();
  for(const b of tone.blocks.filter(b=>b.m.group!=='Effect')){
    const s=pr.blocks.find(x=>!x.empty&&!used.has(x.raw)&&MODELS.get(x.id)?.group===b.m.group);
    if(s){used.add(s.raw);map.push({b,raw:s.raw,cur:s})}else if(!['Wah','Vol','Send/Return'].includes(b.m.group))missing.push(b.m.name);
  }
  const free=pr.blocks.filter(x=>x.empty||(!x.looper&&MODELS.get(x.id)?.group==='Effect'));
  for(const pre of[true,false]){
    const want=tone.blocks.filter(b=>b.m.group==='Effect'&&(b.pos<ampPos)===pre),have=free.filter(x=>(x.raw<ampRaw)===pre);
    want.forEach((b,i)=>{const s=have[i];if(s){used.add(s.raw);map.push({b,raw:s.raw,cur:s.empty?null:s})}else missing.push(b.m.name+(pre?' (before the amp)':' (after the amp)'))});
  }
  const extra=free.filter(x=>!x.empty&&!used.has(x.raw));
  return{map,missing,extra};
}
async function applyTone(pd,tone,pr,step=()=>{}){
  const plan=planTone(tone,pr),notes=[];
  if(plan.missing.length)throw Error('This preset’s layout has no room for: '+plan.missing.join(', ')+'. Load a blank “New Preset” slot first, then try again.');
  const skip=b=>['Wah','Vol','Send/Return'].includes(b.m.group);
  const work=plan.map.filter(x=>!skip(x.b));let n=0;const total=plan.extra.length+work.length+4;
  for(const x of plan.extra){step(++n/total,'Clearing '+(MODELS.get(x.id)?.name||'block'));await pd.remove(x.raw)}
  let todo=work.filter(x=>x.cur?.id!==x.b.m.id);
  for(let pass=0;pass<2&&todo.length;pass++){const again=[];for(const x of todo){step(n/total,'Loading '+x.b.m.name);try{await pd.model(x.raw,x.b.m.id);await sleep(40)}catch(e){if(e instanceof Gone)throw e;again.push(x)}}todo=again}
  if(todo.length)throw Error('The pedal would not load '+todo.map(x=>x.b.m.name).join(', ')+'. It may be out of processing power.');
  const vary=[];
  for(const x of work){step(++n/total,'Setting '+x.b.m.name);
    // an effect that stays may still have knobs that follow the old preset's snapshots
    if(x.cur?.id===x.b.m.id)for(const k of Object.keys(pr.par||{})){const[r,i]=k.split(':').map(Number);if(r===x.raw&&!(x.b.m.params[i]?.key in(x.b.par||{})))await pd.unassign(r,i)}
    for(let i=0;i<x.b.m.params.length;i++){const p=x.b.m.params[i];if(!(p.key in x.b.params))continue;const extra=i>=x.b.m.main;
      try{await pd.param(x.raw,extra?i-x.b.m.main:i,wire(p,x.b.params[p.key]),extra)}catch(e){if(e instanceof Gone)throw e;notes.push(x.b.m.name+' '+pretty(p.key))}}
    for(const[key,v]of Object.entries(x.b.par||{})){const i=x.b.m.params.findIndex(p=>p.key===key);try{await pd.assign(x.raw,i);vary.push({raw:x.raw,i,p:x.b.m.params[i],v})}catch(e){if(e instanceof Gone)throw e;notes.push(x.b.m.name+' '+pretty(key)+' per snapshot')}}
    for(const[key,c]of Object.entries(x.b.ctl||{}))try{await pd.assign(x.raw,x.b.m.params.findIndex(p=>p.key===key),c.num,c.min,c.max)}catch(e){if(e instanceof Gone)throw e;notes.push('pedal control of '+x.b.m.name+' '+pretty(key))}
    if(x.b.fs!=null)try{await pd.footswitch(x.raw,x.b.fs)}catch(e){if(e instanceof Gone)throw e;notes.push('footswitch for '+x.b.m.name)}}
  if(tone.gate||pr.inVals?.[0]===true)try{await pd.param(0,0,!!tone.gate);if(tone.gate){await pd.param(0,1,new Flt(tone.gate.th));await pd.param(0,2,new Flt(tone.gate.de))}}catch(e){if(e instanceof Gone)throw e;notes.push('noise gate')}
  for(let i=0;i<4;i++){step(++n/total,'Snapshot '+(i+1)+': '+tone.snaps[i].name);await pd.snapshot(i);await sleep(60);
    for(const x of plan.map)await pd.bypass(x.raw,tone.snaps[i].on[x.b.pos]);
    for(const k of vary)await pd.param(k.raw,k.i,wire(k.p,k.v[i]));
    try{await pd.snapColor(i,tone.snaps[i].color||roleColors(tone.snaps.map(s=>s.name))[i])}catch(e){if(e instanceof Gone)throw e;notes.push('light colour of snapshot '+(i+1))}
    try{await pd.snapName(i,tone.snaps[i].name)}catch(e){if(e instanceof Gone)throw e;notes.push('name of snapshot '+(i+1))}}
  await pd.snapshot(0);step(1,'Checking');
  return{plan,notes};
}
/** Compare what the pedal now holds with what was asked for. */
function checkTone(tone,plan,pr){
  const bad=[];
  for(const{b,raw}of plan.map){if(['Wah','Vol','Send/Return'].includes(b.m.group))continue;
    const s=pr.blocks.find(x=>x.raw===raw);if(!s||s.empty||s.id!==b.m.id){bad.push(b.m.name+' is missing');continue}
    b.m.params.forEach((p,i)=>{if(p.key in b.params&&i<s.vals.length){const g=Number(num(s.vals[i])),w=Number(b.par?.[p.key]?.[pr.snap]??b.params[p.key]);if(Math.abs(g-w)>Math.max(1e-3,Math.abs(w)*1e-3))bad.push(b.m.name+' '+pretty(p.key))}});
    tone.snaps.forEach((n,i)=>{if(pr.snaps[i]&&pr.snaps[i].on[raw]!==!!n.on[b.pos])bad.push(b.m.name+' on/off in '+n.name)});
    for(const[key,v]of Object.entries(b.par||{})){const k=raw+':'+b.m.params.findIndex(p=>p.key===key),g=pr.par?.[k];v.forEach((x,i)=>{if(!g||Math.abs(Number(num(g[i]))-Number(x))>Math.max(1e-3,Math.abs(x)*1e-3))bad.push(b.m.name+' '+pretty(key)+' value in '+tone.snaps[i].name)})}}
  return bad;
}
