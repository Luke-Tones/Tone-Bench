/* ---------- Rebuild a song around the sound of the player's own preset ---------- */
// Taken from the preset: amp, cab, drives, compressor, preset EQ and noise gate. Kept from the song: delay, reverb, swells, tempo, snapshots and switches.
const isGate=m=>/gate/i.test(m.name);
function matchTone(song,base){
  const t={...song,matched:base.name,gate:base.gate,blocks:song.blocks.map(b=>({...b,params:{...b.params}})),snaps:song.snaps.map(s=>({...s,on:{...s.on}}))},left=[],got=[];
  const find=(x,f)=>x.blocks.find(f),amp=find(base,b=>b.m.group==='Amp'),cab=find(base,b=>b.m.group==='Cab');if(!amp||!cab)throw Error('“'+base.name+'” has no '+(amp?'cab':'amp')+', so there is no sound to match.');
  const share=b=>base.snaps.filter(s=>s.on[b.pos]).length/base.snaps.length,take=(to,from)=>{Object.assign(to,{m:from.m,params:{...from.params},par:{},ctl:{}});got.push(from.m.name)},where=(b,f)=>{for(const s of t.snaps)s.on[b.pos]=!!f(s);b.on=t.snaps[0].on[b.pos]};
  const A=find(t,b=>b.m.group==='Amp'),C=find(t,b=>b.m.group==='Cab'),E=find(t,b=>b.m.group==='Preset EQ'),before=x=>{const p=find(x,b=>b.m.group==='Amp').pos;return x.blocks.filter(b=>b.m.group==='Effect'&&b.pos<p)};
  const mine=before(t),comp=mine.find(b=>b.m.cat==='Dyn'&&!swell(b.m)&&!isGate(b.m)),drive=mine.find(b=>b.m.cat==='Dist'),was={drive:t.snaps.map(s=>!!(drive&&s.on[drive.pos])),lead:t.snaps.map(s=>!!(E&&s.on[E.pos]))},at=s=>t.snaps.indexOf(s);
  take(A,amp);take(C,cab);for(const b of[A,C])where(b,()=>true);
  const pre=before(base),bc=pre.find(b=>b.m.cat==='Dyn'&&!swell(b.m)&&!isGate(b.m)),gain=b=>Number(b.params.Gain??b.params.Drive??.5),ds=pre.filter(b=>b.m.cat==='Dist').sort((a,b)=>share(b)-share(a)||gain(a)-gain(b)).slice(0,2);
  // one slot for the compressor and one for the drive; two drives share them when there is no compressor to keep
  const use=new Map();
  if(drive&&ds.length){const pair=comp&&!bc&&ds.length>1;if(pair){const[x,y]=ds[0].pos<ds[1].pos?ds:[ds[1],ds[0]],[lo,hi]=comp.pos<drive.pos?[comp,drive]:[drive,comp];use.set(ds[0],ds[0]===x?lo:hi);use.set(ds[1],ds[1]===x?lo:hi);void y}else use.set(ds[0],drive)}
  const always=ds.length&&use.has(ds[0])&&share(ds[0])===1;
  for(const[d,to]of use){const first=d===ds[0];take(to,d);where(to,s=>first?always||was.drive[at(s)]:always?was.drive[at(s)]:was.lead[at(s)])}
  if(comp&&bc){take(comp,bc);where(comp,s=>share(bc)===1||s.on[comp.pos])}
  else if(comp&&![...use.values()].includes(comp))where(comp,()=>false);
  const be=find(base,b=>b.m.group==='Preset EQ');if(E&&be&&share(be)>0){const n=share(be);const lv=E.m.params.at(-1).key,lift=Number(E.params[lv]??0);take(E,be);where(E,s=>n>=.75||was.lead[at(s)]);
    // an EQ that is always on cannot also be the lead boost, so the lead snapshots get the song's lift on its level instead
    const q=E.m.params.at(-1);if(n>=.75&&lift>0&&was.lead.includes(true)&&!was.lead.every(Boolean)&&/level|gain/i.test(q.key)){const now=Number(E.params[q.key]??0);E.par={[q.key]:was.lead.map(l=>l?Math.min(Number(q.max),now+lift):now)}}}
  const used=new Set([...use.keys(),amp,cab,be,...(comp&&bc?[bc]:[])]);for(const b of base.blocks)if(b.m.group==='Effect'&&!used.has(b)&&share(b)>0&&!['Delay','Reverb'].includes(b.m.cat))left.push(b.m.name);
  return{tone:t,got:[...new Set(got)],left:[...new Set(left)],varies:[...used].some(b=>b&&Object.keys(b.par||{}).length)}}
/** The same tone with a lighter reverb and delay, for when the pedal runs out of processing power. Null if it is light already. */
function lighten(tone){let n=0;const t={...tone,blocks:tone.blocks.map(b=>{const to=BYSYM.get(b.m.cat==='Reverb'?'HD2_ReverbPlateStereo':b.m.cat==='Delay'?'HD2_DelaySimpleDelayStereo':'');if(!to||b.m===to)return b;n++;const p=Object.fromEntries(to.params.map(q=>[q.key,q.def]));for(const q of to.params){const v=b.params[q.key];if(v!==undefined&&typeof v===typeof q.def&&!(typeof v==='number'&&(v<q.min||v>q.max)))p[q.key]=v}return{...b,m:to,params:p,par:{},ctl:{}}})};return n?t:null}
/** Load a tone; a matched one that is too much for the pedal gets a lighter reverb and delay instead of failing. */
async function applyFit(pd,tone,pr,step){try{return{...await applyTone(pd,tone,pr,step),tone}}catch(e){const l=e instanceof Gone||!tone.matched?null:lighten(tone);if(!l)throw e;pd.log(tone.name+': '+e.message+' Trying lighter echo and reverb.');const r=await applyTone(pd,l,readPreset(await pd.current()),step);return{...r,tone:l,light:true}}}
