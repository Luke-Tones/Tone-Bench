/* Practice pedal: answers like the real one so the program can be tried (and tested) without hardware. */
class MockDevice{
  constructor(presets){this.presets=presets;this.out=[];this.waiting=null;this.slot=0;this.productName='Practice pedal';this.seenRead=false;this.sent=[];this.load(0);this.wcur=0;this.ecur=0;this.failModel=null;this.quirk={};this.heardAt={};this.ignored=0;
    this.configuration={interfaces:[{interfaceNumber:0,alternates:[{interfaceClass:255,endpoints:[{type:'bulk',direction:'out',endpointNumber:1},{type:'bulk',direction:'in',endpointNumber:1}]}]}]}}
  async open(){}async claimInterface(){}async clearHalt(){}async releaseInterface(){}async close(){this.closed=true}
  load(s){this.slot=s;this.ed=structuredCloneP(this.presets[s]||this.presets[0])}
  push(f){if(this.waiting){const w=this.waiting;this.waiting=null;w({status:'ok',data:new DataView(f.buffer)})}else this.out.push(f)}
  transferIn(){return this.out.length?Promise.resolve({status:'ok',data:new DataView(this.out.shift().buffer)}):new Promise(r=>this.waiting=r)}
  ack(ch,cmd=8){const[s,d]=CH[ch],f=small(ch,0,cmd,0);f.set([d&255,d>>8,s&255,s>>8],4);setTimeout(()=>this.push(f))}
  reply(ch,sub,body){const[s,d]=CH[ch],b=pack(body),f=new Uint8Array(24+b.length+(4-b.length%4)%4);f.set(small(ch,0,4,0));f.set([d&255,d>>8,s&255,s>>8],4);f.set([0,0,sub,0,b.length&255,b.length>>8,0,0],16);f.set(b,24);setTimeout(()=>this.push(f));return 8+b.length}
  event(op,data){this.evq=(this.evq||[]);this.evq.push(mp(105,op,106,data))}
  blob(p){const e=[mp(19,0,20,mp(5,3,7,mp(2,3,3,3,4,p.inv||[false,new Flt(-48),new Flt(.5)])))];
    for(const b of p.slots)e.push(b?mp(19,6,20,mp(9,1,10,b.on,11,mp(2,b.vals.length,3,MODELS.get(b.id).main,4,b.vals),24,mp(23,false,25,b.id,26,-1))):mp(19,8,20,null));
    e.push(mp(19,1,20,mp(6,1,7,mp(2,2,3,2,4,[new Flt(.5),new Flt(0)]))));
    const C=p.ctl||[],groups=Array.from({length:12},(_,n)=>{const g=C.map((c,x)=>[c,x]).filter(([c])=>c.num===n).map(([c,x])=>mp(0,x,1,mp(0,n,1,4,2,new Flt(c.min),3,new Flt(c.max),4,0,5,c.raw,6,mp(28,0,29,c.i,41,false),7,0)));return g.length?g:null}),F=Array.from({length:9},(_,n)=>{const g=Object.entries(p.fs||{}).filter(([,v])=>v===n).map(([r],x)=>mp(10,x,11,mp(0,1,5,'X\0',6,0,7,false,8,+r)));return g.length?g:null});
    const body=mp(3,mp(7,2,8,F),4,groups,7,mp(36,'P34\0',35,38797312,37,'v2.50\0'),0,mp(21,0,22,e),5,mp(16,new Flt(p.tempo)),10,mp(6,p.snap,10,p.snaps.map((s,n)=>mp(0,true,2,Array.from({length:64},(_,x)=>C[x]?.num===11&&C[x].vals[n]!=null?[false,x,C[x].vals[n]]:[false,64,null]),3,s.on.map(x=>[false,x]),4,s.name+'\0',5,new Flt(p.tempo),12,s.color||0))));
    return Uint8Array.from([...pack('l6-helix\0'),0xda,0,48,...new Array(48).fill(0),...pack(body)])}
  async transferOut(ep,f){
    f=new Uint8Array(f);this.sent.push(f);const dst=u16(f,6),cmd=f[11],hello=f[3]===0x28,Q=this.quirk;
    if(Q.idle&&dst!==0x03ef){const now=performance.now(),h=this.heardAt;if(hello)h[dst]=now;else if(now-(h[dst]??-1e9)>Q.idle){this.dropped=(this.dropped||0)+1;return{status:'ok'}}h[dst]=now}
    if(dst===0x03ef){
      if(hello){if(this.seenRead){this.seenRead=false;this.ignored++;return{status:'ok'}}this.stage=0;this.ack('read');return{status:'ok'}}
      if(cmd===8&&f[9]>=6){const at=u32(f,12)-0x1000,c=this.buf.slice(at,at+496);if(!c.length){this.seenRead=true;this.ack('read');return{status:'ok'}}
        const r=new Uint8Array(16+c.length);r.set(small('read',0,4,0));r.set([0xef,3,1,0x10],4);r.set(c,16);if(this.stopAt&&at+496>=this.buf.length)this.seenRead=true;setTimeout(()=>this.push(r));return{status:'ok'}}
      if(cmd===0x0c){const b=bodyOf(f),op=b.get(100),a=b.get(101);let m;
        if(op===1)m=this.names(a.get(107));
        if(op===23)m=mp(102,1002,103,0,104,mp(107,1,108,this.slot,109,this.presets[this.slot].name+'\0'));
        if(op===22)m=mp(102,1002,103,0,104,new Raw(this.blob(this.ed)));
        if(op===4){const p=this.presets[a.get(108)];m=mp(102,1002,103,0,104,p?new Raw(this.blob(p)):null)}
        const b2=pack(m),n=b2.length;this.buf=Uint8Array.from([0,0,2,0,n&255,n>>8,0,0,...b2]);
        if(op===23){this.seenRead=false;const h=this.buf;const r=new Uint8Array(16+h.length);r.set(small('read',0,4,0));r.set([0xef,3,1,0x10],4);r.set(h,16);this.buf=new Uint8Array(0);setTimeout(()=>this.push(r));return{status:'ok'}}
        this.ack('read');return{status:'ok'}}
      this.ack('read');return{status:'ok'}}
    if(dst===0x03ed){
      if(hello){this.wcur=0x1009;this.ack('write');return{status:'ok'}}
      if(cmd===0x10){this.ack('write',0x10);return{status:'ok'}}
      if(cmd===8){this.ack('write');return{status:'ok'}}
      const b=bodyOf(f);if(!b||f.length<30){this.ack('write');return{status:'ok'}}
      const op=b.get(100),a=b.get(101),tx=b.get(102);let st=0;
      if(op!==76&&u32(f,12)!==this.wcur)st=255;
      else if(op!==76)st=this.run(op,a,cmd);
      this.ack('write');this.wcur+=this.reply('write',6,mp(102,tx,103,st,104,st===255?mp(111,-3):op===76?mp(1,2):op===30?mp(98,a.get(98)):null));return{status:'ok'}}
    if(dst===0x03f0){if(hello||f[9]<4&&!this.evOpen){if(f[11]===8)this.evOpen=true;this.ack('event');return{status:'ok'}}
      if(this.evq?.length){this.reply('event',4,this.evq.shift())}else this.ack('event',0x10);return{status:'ok'}}
    return{status:'ok'}}
  run(op,a,cmd=4){
    const p=this.ed,s=p.slots[a.get(98)-1],raw=a.get(98);p.ctl??=[];p.fs??={};const held=(r,i)=>p.ctl.find(c=>c.raw===r&&c.i===i);
    if(op===37){if(!s)return 255;const i=a.get(28),n=a.get(74);p.ctl=p.ctl.filter(c=>c!==held(raw,i));p.ctl.push({num:n,raw,i,min:num(a.get(72))??0,max:num(a.get(73))??1,vals:p.snaps.map((_,k)=>k===p.snap?s.vals[i]:null)});this.event(34,mp(74,n,98,raw,28,i));return 0}
    if(op===36){if(cmd===0x0c)p.ctl=p.ctl.filter(c=>c!==held(raw,a.get(28)));return 0} // the real pedal says yes to the wrong form and does nothing
    if(op===56){if(!s)return 255;p.fs[raw]=a.get(102);return 0}if(op===57){if(p.fs[raw]===a.get(102))delete p.fs[raw];return 0}
    if(op===20){if(!this.presets[a.get(108)])return 255;if(this.quirk.stick>0){this.quirk.stick--;return 1}this.load(a.get(108));this.event(8,mp(107,1,108,this.slot));return 1}
    if(op===88){if(this.quirk.discard){const s=this.presets[this.slot];p.snaps.forEach((x,i)=>x.on=[...s.snaps[i].on]);for(const c of p.ctl)if(c.num===11)c.vals=(s.ctl||[]).find(k=>k.raw===c.raw&&k.i===c.i)?.vals.slice()||c.vals.map(()=>null)}p.snap=a.get(92);for(const c of p.ctl)if(c.num===11&&c.vals[p.snap]!=null&&p.slots[c.raw-1])p.slots[c.raw-1].vals[c.i]=c.vals[p.snap];p.slots.forEach((b,i)=>{if(b)b.on=p.snaps[p.snap].on[i+1]});this.event(42,mp(92,p.snap));return 0}
    if(op===98){p.snaps[a.get(92)].color=a.get(66);return 0}
    if(op===89){p.snaps[a.get(92)].name=txt(new Raw(TE.encode(txt(a.get(109)))));return 0}
    if(op===40){const id=a.get(100).get(25);if(id===this.failModel)return 255;const m=MODELS.get(id);p.ctl=p.ctl.filter(c=>c.raw!==raw);p.snaps[p.snap].on[raw]=true;p.slots[raw-1]={id,on:true,vals:m.params.map(q=>wire(q,q.def))};return 0}
    if(op===28){p.slots[raw-1]=null;p.ctl=p.ctl.filter(c=>c.raw!==raw);delete p.fs[raw];return 0}
    if(op===78)return 0;
    if(op===41){if(!s)return 255;s.on=a.get(59);p.snaps[p.snap].on[raw]=s.on;return 0}
    if(op===30&&this.quirk.refuse?.(a))return 255;
    if(op===30){if(raw===0){p.inv=p.inv||[false,new Flt(-48),new Flt(.5)];p.inv[a.get(28)]=a.get(119);return 0}if(!s)return 255;const m=MODELS.get(s.id),i=a.get(28)+(a.get(29)?0:m.main),v=a.get(119),o=s.vals[i];if(o===undefined||(o instanceof Flt)!==(v instanceof Flt)||typeof o!==typeof v)return 255;s.vals[i]=v;const c=held(raw,i);if(c?.num===11)c.vals[p.snap]=v;return 0}
    if(op===71){const c=structuredCloneP(p);c.name=txt(a.get(109));this.presets[a.get(108)]=c;this.slot=a.get(108);this.event(6,mp(107,1,108,this.slot,109,c.name+'\0'));return 0}
    return 255}
  names(sl){const L=[];for(let i=0;i<128;i++){L.push(mp(i,mp(109,(sl?this.presets[i]?.name||'New Preset':'Factory '+(i+1))+'\0',123,false,124,false,125,0)))}
    // the pedal writes these keys as 16-bit numbers
    const o=[0x83,0x66,0xcd,3,0xea,0x67,0,0x68,0xdc,0,128];L.forEach((m,i)=>{const n=[...m.values()][0].get(109);o.push(0x81,0xcd,0,i,0x84,0xcd,0,0x6d,...pack(n),0x7b,0xc2,0x7c,0xc2,0x7d,0)});
    this.stopAt=true;return{rawBytes:o}}
  // physical knob on the practice pedal
  turn(raw,idx,v){this.ed.slots[raw-1].vals[idx]=v;const c=(this.ed.ctl||[]).find(c=>c.raw===raw&&c.i===idx&&c.num===11);if(c)c.vals[this.ed.snap]=v;this.event(30,mp(98,raw,29,true,26,0,28,idx,119,v))}
}
const packOld=pack;
pack=function(v,o=[]){if(v&&v.rawBytes){for(const x of v.rawBytes)o.push(x);return o}return packOld(v,o)};
function structuredCloneP(p){return{ctl:(p.ctl||[]).map(c=>({...c,vals:[...c.vals]})),fs:{...p.fs},inv:p.inv&&[...p.inv],name:p.name,tempo:p.tempo,snap:p.snap,slots:p.slots.map(b=>b?{id:b.id,on:b.on,vals:[...b.vals]}:null),snaps:p.snaps.map(s=>({name:s.name,color:s.color,on:[...s.on]}))}}
function blankPreset(){const sl=['HD2_VolPanVolStereo','HD2_WahFasselStereo',null,null,'HD2_FXLoopMono1','HD2_AmpUSDoubleNrm','HD2_CabMicIr_2x12DoubleC12N','HD2_EQ_STATIC_ParametricStereo',null,null].map((s,i)=>{if(!s)return null;const m=BYSYM.get(s);return{id:m.id,on:![1,4,7].includes(i),vals:m.params.map(p=>wire(p,p.def))}});
  return{name:'New Preset',tempo:120,snap:0,slots:sl,snaps:[1,2,3,4].map(n=>({name:'SNAPSHOT '+n,on:[true,...sl.map(b=>b?b.on:true),true]}))}}
function presetFromTone(t){const p=blankPreset();p.name=t.name;p.tempo=t.tempo;for(const b of t.blocks)p.slots[b.pos]={id:b.m.id,on:b.on,vals:b.m.params.map(q=>wire(q,b.params[q.key]??q.def))};
  p.snaps=t.snaps.map(s=>({name:s.name,on:[true,...p.slots.map((b,i)=>s.on[i]??true),true]}));return p}
