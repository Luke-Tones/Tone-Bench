/* ---------- Coach: turns "it sounds harsh" into exact changes ---------- */
const INPUT={name:'Input',params:[{key:'Noise Gate',min:false,max:true,vt:2},{key:'Threshold',min:-96,max:0,vt:1,ctl:{s:1,f:[[-1e9,1e9,'%.0f dB',1]]}},{key:'Decay',min:0,max:1,vt:1,ctl:{s:10,f:[[-1e9,1e9,'%.1f',1]]}}]};
const snapState=pr=>{const par={};for(const[k,v]of Object.entries(pr.par||{})){const[r,i]=k.split(':').map(Number),b=pr.blocks.find(b=>b.raw===r);if(!b?.vals)continue;par[k]=[...v];par[k][pr.snap]=b.vals[i]}
  return{snap:pr.snap,snaps:pr.snaps.map(s=>[...s.on]),par,ctl:{...pr.ctl},fs:{...pr.fs},inVals:pr.inVals&&[...pr.inVals],blocks:pr.blocks.map(b=>({...b,vals:b.vals&&[...b.vals]}))}};
const modelOf=b=>b&&!b.empty?MODELS.get(b.id):null;
/** The same preset as if it were already in state t. */
const withState=(pr,t)=>({...pr,...t,snaps:pr.snaps.map((s,i)=>({...s,on:t.snaps?.[i]||s.on}))});
class Draft{
  constructor(pr,str=1,only=null){this.t=snapState(pr);this.str=str;this.notes=[];this.only=only;
    const all=this.t.blocks.filter(b=>modelOf(b)),by=f=>all.filter(b=>f(modelOf(b)));
    this.amp=by(m=>m.group==='Amp')[0];this.cab=by(m=>m.group==='Cab')[0];this.eq=by(m=>m.group==='Preset EQ')[0];
    this.drives=by(m=>m.cat==='Dist');this.comps=by(m=>m.cat==='Dyn'&&!/Swell|Gate/i.test(m.name));this.delays=only==='Reverb'?[]:by(m=>m.cat==='Delay');this.revs=only==='Delay'?[]:by(m=>m.cat==='Reverb');
    this.free=this.t.blocks.filter(b=>b.empty)}
  ix(b,...keys){const m=modelOf(b);if(!m)return-1;for(const k of keys){const i=m.params.findIndex(p=>p.key===k);if(i>=0&&i<b.vals.length)return i}return-1}
  get(b,...k){const i=this.ix(b,...k);return i<0?undefined:num(b.vals[i])}
  set(b,key,v,why){const i=this.ix(b,...[].concat(key));if(i<0)return false;const m=modelOf(b),p=m.params[i],old=b.vals[i];
    if(typeof v==='number')v=Math.min(+p.max,Math.max(+p.min,v));const w=typeof old==='boolean'?!!v:old instanceof Flt?new Flt(v):Math.round(v);
    if(num(w)===num(old)||show(p,w)===show(p,old))return false;b.vals[i]=w;this.notes.push({what:m.name+' '+pretty(p.key),from:show(p,old),to:show(p,w),why});return true}
  add(b,key,d,why){const v=this.get(b,...[].concat(key));return v===undefined?false:this.set(b,key,v+d*this.str,why)}
  mul(b,key,f,why){const v=this.get(b,...[].concat(key));return v===undefined?false:this.set(b,key,v*(1+(f-1)*this.str),why)}
  on(b,x,why){if(!b||b.on===x)return false;b.on=x;this.notes.push({what:modelOf(b).name,from:x?'off':'on',to:x?'on':'off',why});return true}
  put(b,sym,params,why){const m=BYSYM.get(sym);if(!b||!m)return false;b.empty=false;b.id=m.id;b.on=true;b.main=m.main;b.vals=m.params.map(p=>wire(p,params[p.key]??p.def));this.t.snaps?.forEach(s=>s[b.raw]=true);this.notes.push({what:m.name,from:'',to:'added',why});return true}
  slot(before){const a=this.amp?.raw??99;return this.free.find(b=>b.empty&&(b.raw<a)===before)}
  get liveDrives(){const on=this.drives.filter(b=>b.on);return on}
}
const DRV=['Drive','Ch1Drive','BrtDrive','DriveBright','Drive 1','Gain'],MIX=['Mix'];
const GOALS={
  harsh:{t:'Too harsh',re:/harsh|brittle|ice ?pick|piercing|(too|so|very|less|bit) bright\b|^bright$|shrill|too much treble|less treble|fizz|scratchy/i,f(d){const h=d.get(d.cab,'HighCut');if(h>5200)d.set(d.cab,'HighCut',Math.max(4800,Math.min(h,9500)*(1-.2*d.str)),'Real guitar speakers carry very little up there');d.add(d.amp,'Presence',-.1);d.add(d.amp,'Treble',-.07);for(const b of d.liveDrives)d.add(b,['Tone','Treble'],-.07)}},
  dull:{t:'Too dark',re:/dull|dark|muffled|blanket|brighter|more bright|(make|sound) (it |this )?bright|not bright enough|more (treble|sparkle|clarity|bite|chime)|sparkl/i,f(d){const h=d.get(d.cab,'HighCut');if(h<9500)d.set(d.cab,'HighCut',Math.min(10000,h*(1+.25*d.str)));d.add(d.amp,'Treble',.08);d.add(d.amp,'Presence',.08);for(const b of d.liveDrives)d.add(b,['Tone','Treble'],.07)}},
  muddy:{t:'Muddy',re:/mud|boom|flub|woof|too much bass|less bass|\btight|(too|less) (warm|thick|fat|full)\b/i,f(d){const l=d.get(d.cab,'LowCut');if(l<125)d.set(d.cab,'LowCut',Math.max(l+25*d.str,95),'Leaves room for the bass and kick');d.add(d.amp,'Bass',-.1);for(const b of d.liveDrives)d.add(b,'Bass',-.08);for(const r of d.revs)if(d.get(r,'LowCut')<220)d.set(r,'LowCut',Math.min(280,d.get(r,'LowCut')+90*d.str),'Stops low notes piling up in the reverb')}},
  thin:{t:'Too thin',re:/\bthin|\bweak|tinny|fuller|fatter|thicker|more (body|bass|warmth)|warm/i,no:/(too|less) (warm|thick|fat|full)\b/i,f(d){const l=d.get(d.cab,'LowCut');if(l>75)d.set(d.cab,'LowCut',Math.max(70,l-22*d.str));d.add(d.amp,'Bass',.08);d.add(d.amp,'Mid',.08);d.add(d.amp,'Treble',-.04)}},
  lost:{t:'Lost in the mix',re:/lost|cut through|can.?t hear|buried|more mid|presence in the mix|stand out/i,f(d){if(!d.add(d.amp,'Mid',.13,'Mids are where a guitar is heard in a band'))d.add(d.amp,'Treble',.06);d.add(d.amp,'Bass',-.06);const l=d.get(d.cab,'LowCut');if(l<100)d.set(d.cab,'LowCut',105);for(const r of d.revs)d.mul(r,MIX,.75,'Less wash, more note');for(const b of d.liveDrives)d.mul(b,DRV,.88,'Less gain keeps the attack clear')}},
  sustain:{t:'More sustain',re:/sustain|\bsing(s|ing)?\b|longer notes|ring (out )?longer/i,no:/(less|too much|no) sustain/i,f(d){const c=d.comps[0];if(c){d.on(c,true);if(d.ix(c,'Threshold')>=0)d.add(c,'Threshold',-5);else d.add(c,['PeakReduction','Sensitivity','Compression','Sustain','Sens'],.1)}else d.put(d.slot(true),'HD2_CompressorDeluxeCompMono',{Threshold:-34,Level:4},'Holds notes up as they fade');const b=d.liveDrives[0]||d.drives[0];if(b){d.on(b,true);d.add(b,DRV,.08)}else d.add(d.amp,DRV,.07)}},
  lessgain:{t:'Too much gain',re:/too (much )?(gain|distort\w*|drive|dirt|dirty|heavy|aggressive)|less (gain|drive|distort\w*|dirt|dirty|heavy|aggressive|crunch\w*)|cleaner|clean (it )?up/i,f(d){for(const b of d.liveDrives)d.mul(b,DRV,.68);d.mul(d.amp,DRV,.82);d.add(d.amp,'ChVol',.05,'Makes up the volume the gain was adding')}},
  moregain:{t:'More drive',re:/more (gain|drive|distortion|dirt|crunch|aggressive)|dirtier|heavier|aggressive/i,no:/(too|less) (heavy|aggressive)/i,f(d){const b=d.liveDrives[0]||d.drives[0];if(b){d.on(b,true);d.add(b,DRV,.13)}else if(d.slot(true))d.put(d.slot(true),'HD2_DistMinotaurMono',{Gain:.38,Level:.62},'Pushes the amp without burying it');d.add(d.amp,DRV,.07)}},
  wet:{t:'Too much effect',re:/wash|too (wet|much (reverb|delay|echo|effect))|less (reverb|delay|echo)|drier|clearer/i,f(d){for(const b of[...d.revs,...d.delays].filter(b=>b.on))d.mul(b,MIX,.62);for(const r of d.revs.filter(b=>b.on))d.mul(r,'Decay',.82);for(const r of d.delays.filter(b=>b.on))d.mul(r,'Feedback',.8)}},
  dry:{t:'More space',re:/dry|more (space|reverb|delay|echo|ambien|ambient)|bigger|atmosph|wider|spacious/i,f(d){const r=d.revs[0],y=d.delays[0];if(r){d.on(r,true);d.add(r,MIX,.1);d.mul(r,'Decay',1.18)}else if(d.only!=='Delay')d.put(d.slot(false),'HD2_ReverbPlateStereo',{Decay:.5,Mix:.25,'@trails':true});if(y){d.on(y,true);d.add(y,MIX,.07)}else if(d.only!=='Reverb')d.put(d.slot(false),'HD2_DelaySimpleDelayStereo',{Mix:.24,Feedback:.32,SyncSelect1:8,TempoSync1:true,'@trails':true})}},
  louder:{t:'Lead not loud enough',re:/louder|volume up|(more|need|add) (volume|boost)|boost (it|this|the|my)|solo.*(loud|up)|not loud|too quiet/i,no:/(less|too much|lower) (volume|boost)|too loud/i,f(d){const e=d.eq;if(e&&d.ix(e,'Level')>=0){const was=e.on;d.on(e,true,'Works as a clean volume boost');if(was||d.get(e,'Level')<1)d.add(e,'Level',2);if(!was&&d.get(e,'Level')<2)d.set(e,'Level',2.5);if(d.get(e,'MidGain')<1.5)d.set(e,'MidGain',2)}else d.add(d.cab,'Level',2)}},
  noisy:{t:'Noisy or hissy',re:/\bnois|\bhiss|\bhum(s|ming)?\b|\bbuzz/i,f(d){const v=d.t.inVals;if(v){const was=v[0],th=num(v[1]);if(!was){v[0]=true;d.notes.push({what:'Noise Gate',from:'Off',to:'On'})}const n=was?Math.min(-36,th+4*d.str):-54;if(n!==th){v[1]=new Flt(n);d.notes.push({what:'Gate Threshold',from:th.toFixed(0)+' dB',to:n.toFixed(0)+' dB',why:'If notes cut off early, bring this back down'})}}for(const c of d.comps.filter(b=>b.on))if(d.ix(c,'Threshold')>=0)d.add(c,'Threshold',3,'A compressor lifts hiss')}},
  tele:{t:'On the ML neck',re:/\bneck\b|single.?coil/i,f(d){const b=d.liveDrives[0];if(b)d.add(b,DRV,.07);else d.add(d.amp,DRV,.05);d.add(d.amp,'Bass',-.06,'Neck pickups are fuller');d.add(d.amp,'Treble',.05)}},
  hb:{t:'On the humbucker',re:/bridge|humbucker/i,f(d){const b=d.liveDrives[0];if(b)d.add(b,DRV,-.07,'Hotter pickup, so less gain needed');else d.add(d.amp,DRV,-.05);d.add(d.amp,'Bass',.04);d.add(d.amp,'Treble',-.05)}},
  pa:{t:'Get it ready for the PA',re:/\bpa\b|live|stage|church|front of house|foh/i,f(d){const h=d.get(d.cab,'HighCut'),l=d.get(d.cab,'LowCut');if(h>7800)d.set(d.cab,'HighCut',7500,'PA horns exaggerate the top end');if(l<95)d.set(d.cab,'LowCut',100,'Loud speakers exaggerate the lows');for(const r of d.revs.filter(b=>b.on))d.mul(r,MIX,.85,'The room adds its own reverb');for(const b of[...d.revs,...d.delays])d.set(b,'@trails',true,'Echoes ring out when you switch')}},
};
/** text: the player's own words, so "less delay" leaves the reverb alone. */
function coach(goal,pr,str,text=''){const de=/\b(delay|echo)/i.test(text),re=/\b(reverb|verb)/i.test(text),d=new Draft(pr,str,['wet','dry'].includes(goal)&&de!==re?(de?'Delay':'Reverb'):null);GOALS[goal].f(d);return d}
/** Several goals in a row, each building on the one before. */
function coachAll(goals,pr,str,text){const notes=[];let p=pr,d=null;for(const g of goals){d=coach(g,p,str,text);notes.push(...d.notes);p=withState(pr,d.t)}d.notes=notes;return d}
function goalsFrom(text){return Object.entries(GOALS).filter(([,g])=>g.re.test(text)&&!g.no?.test(text)).map(([k])=>k)}
/** Look over a preset the way a sound engineer would. Each finding carries its own fix. */
function inspect(pr){
  const out=[],D=()=>new Draft(pr),d=D(),add=(level,title,text,fix,label='Fix it')=>out.push({level,title,text,fix,label});
  const one=f=>()=>{const x=D();f(x);return x};
  if(d.amp&&!d.amp.on)add(2,'The amp is off','You are hearing effects with no amp, which usually sounds thin and fizzy.',one(x=>x.on(x.amp,true)));
  if(d.cab&&!d.cab.on)add(2,'The speaker cab is off','Through a PA or headphones this will sound harsh and buzzy.',one(x=>x.on(x.cab,true)));
  const h=d.get(d.cab,'HighCut'),l=d.get(d.cab,'LowCut');
  if(h>10500)add(2,'The top end is wide open','The cab lets through '+(h/1000).toFixed(1)+' kHz. Most engineers roll a guitar off around 7 to 8 kHz.',one(x=>x.set(x.cab,'HighCut',7800)));
  if(l<70)add(1,'The low end will fight the bass','Nothing is filtered below '+Math.round(l)+' Hz. Cutting under about 95 Hz cleans up a full band.',one(x=>x.set(x.cab,'LowCut',95)));
  const rv=d.revs.filter(b=>b.on),dl=d.delays.filter(b=>b.on),wet=Math.max(0,...rv.map(b=>d.get(b,'Mix')||0))+Math.max(0,...dl.map(b=>d.get(b,'Mix')||0));
  if(wet>.85)add(1,'Very wet for live use','Delay and reverb together may blur chord changes in a room.',()=>coach('wet',pr,.7));
  const ns=[...d.revs,...d.delays].filter(b=>d.get(b,'@trails')===false);
  if(ns.length)add(1,'Echoes will cut off when you switch','Trails is off on '+ns.map(b=>modelOf(b).name).join(' and ')+'.',one(x=>{for(const b of[...x.revs,...x.delays])x.set(b,'@trails',true)}));
  const un=d.delays.filter(b=>d.get(b,'TempoSync1')===false&&d.get(b,'Time')>.2);
  if(un.length)add(1,'The delay ignores your tempo',modelOf(un[0]).name+' is set to a fixed '+Math.round(d.get(un[0],'Time')*1000)+' ms. Dotted eighths locked to the song are the worship standard.',one(x=>{for(const b of x.delays)if(x.get(b,'TempoSync1')===false&&x.get(b,'Time')>.2){x.set(b,'TempoSync1',true);x.set(b,'SyncSelect1',8)}}),'Sync to dotted eighths');
  const gain=(d.get(d.amp,...DRV)||0)+d.drives.filter(b=>b.on).reduce((a,b)=>a+(d.get(b,...DRV)||0),0);
  if(gain>1.25&&pr.inVals&&pr.inVals[0]===false)add(1,'High gain with no noise gate','Expect hiss between phrases, and more of it on stage.',()=>coach('noisy',pr,1));
  const ln=d.drives.filter(b=>b.on&&d.comps.some(c=>c.on&&c.raw>b.raw&&c.raw<(d.amp?.raw??0)));
  if(ln.length)add(0,'The compressor comes after the drive','That evens out distortion but also lifts noise. Before the drive usually feels better. Use “Move” on the compressor to swap them.');
  const sig=pr.snaps.map(s=>s.on.join());if(new Set(sig).size===1)add(1,'All four snapshots are the same','Turn different effects on in each one, and a single tap changes your whole sound.');
  else{const dup=sig.findIndex((x,i)=>sig.indexOf(x)<i);if(dup>=0)add(0,'Two snapshots match','“'+pr.snaps[dup].name+'” turns on the same blocks as “'+pr.snaps[sig.indexOf(sig[dup])].name+'”.')}
  if(!d.comps.length&&d.slot(true)&&gain<.8)add(0,'A compressor would help this clean sound','It evens out picking and gives notes more length.',one(x=>x.put(x.slot(true),'HD2_CompressorDeluxeCompMono',{Threshold:-32,Level:4})),'Add one');
  if(!d.delays.length&&!d.revs.length&&d.slot(false))add(1,'No delay or reverb','Direct into a PA this can sound flat.',()=>coach('dry',pr,1),'Add both');
  return out.sort((a,b)=>b.level-a.level);
}
/** Fit a tone to the pickup in use and where it will be heard. */
function fitTone(t,pickup,out){
  const c={...t,blocks:t.blocks.map(b=>({...b,params:{...b.params}}))},amp=c.blocks.find(b=>b.m.group==='Amp'),cab=c.blocks.find(b=>b.m.group==='Cab'),clamp=v=>Math.min(1,Math.max(0,v));
  const bump=(b,keys,d)=>{const k=keys.find(k=>k in(b?.params||{}));if(k)b.params[k]=clamp(b.params[k]+d)};
  if(pickup!=='any'&&t.pickup&&t.pickup!=='any'&&t.pickup!==pickup){const s=pickup==='ml'?1:-1;for(const b of c.blocks.filter(b=>b.m.cat==='Dist'))bump(b,DRV,.07*s);bump(amp,DRV,.03*s);bump(amp,['Treble'],.05*s);bump(amp,['Bass'],-.05*s)}
  if(out==='phones'&&cab)cab.params.HighCut=Math.min(10000,cab.params.HighCut*1.12);
  if(out==='pa'){if(cab){cab.params.HighCut=Math.min(7600,cab.params.HighCut);cab.params.LowCut=Math.max(100,cab.params.LowCut)}for(const b of c.blocks.filter(b=>b.m.cat==='Reverb'))if(b.params.Mix)b.params.Mix*=.88}
  return c;
}
/** Make the pedal match a saved state, sending only what differs. Answers true if the pedal should be read again. */
async function applyState(pd,pr,t){
  if(t.snap!==pr.snap){await pd.snapshot(t.snap);await sleep(80);Object.assign(pr,readPreset(await pd.current()))}
  let struct=false,varied=false,moved=false;const refused=t.refused=[],soft=async(what,f)=>{try{await f()}catch(e){if(e instanceof Gone)throw e;refused.push(what)}},label=(n,i)=>(modelOf(n)?.name||'Effect')+' '+pretty(modelOf(n)?.params[i]?.key||'setting');
  if(t.inVals&&pr.inVals)for(let i=0;i<t.inVals.length;i++)if(num(t.inVals[i])!==num(pr.inVals[i])){await pd.param(0,i,t.inVals[i]);pr.inVals[i]=t.inVals[i]}
  for(const n of t.blocks)if(n.empty){const c=pr.blocks.find(b=>b.raw===n.raw);if(c&&!c.empty){await pd.remove(n.raw);struct=true;c.empty=true}}
  // knobs that should stop following the snapshots, before their values are set for all
  if(t.par)for(const k of Object.keys(pr.par||{})){const[r,i]=unKey(k),n=t.blocks.find(b=>b.raw===r),c=pr.blocks.find(b=>b.raw===r);if(k in t.par||!sameBlock(n,c))continue;await pd.unassign(r,i);delete pr.par[k];c.vals[i]=null;varied=true}
  for(const n of t.blocks){if(n.empty)continue;const c=pr.blocks.find(b=>b.raw===n.raw);let fresh=false;
    if(c.empty||c.id!==n.id){await pd.model(n.raw,n.id);await sleep(60);fresh=struct=true}
    for(let i=0;i<n.vals.length;i++)if(fresh||num(c.vals[i])!==num(n.vals[i])){const x=i>=n.main;try{await pd.param(n.raw,x?i-n.main:i,n.vals[i],x)}catch(e){if(!fresh||e instanceof Gone)throw e;refused.push(label(n,i))}}
    if(fresh||c.on!==n.on)await pd.bypass(n.raw,n.on);
    Object.assign(c,{...n,vals:[...n.vals]});const s=pr.snaps[pr.snap];if(s)s.on[n.raw]=n.on}
  if(struct){await sleep(60);const q=readPreset(await pd.current());Object.assign(pr,{snaps:q.snaps,par:q.par,ctl:q.ctl,fs:q.fs})}
  const live=r=>t.blocks.find(b=>b.raw===r&&!b.empty);
  if(t.par)for(const k of Object.keys(t.par)){const[r,i]=unKey(k);if(!live(r)||k in pr.par&&!t.assign?.includes(k))continue;await pd.assign(r,i);pr.par[k]=t.par[k].map((v,s)=>s===t.snap?v:null);varied=true}
  // a new effect in a slot starts without the old one's pedal and switch assignments
  if(struct&&t.ctl)for(const[k,c]of Object.entries(t.ctl)){const[r,i]=unKey(k);if(live(r)&&!pr.ctl[k])await soft('pedal control of '+label(live(r),i),async()=>{await pd.assign(r,i,c.num,c.min,c.max);pr.ctl[k]=c})}
  if(struct&&t.fs){for(const r of Object.keys(pr.fs).map(Number))if(live(r)&&t.fs[r]!==pr.fs[r])await soft('footswitch',async()=>{await pd.unfoot(r,pr.fs[r]);delete pr.fs[r]});
    for(const r of Object.keys(t.fs).map(Number))if(live(r)&&t.fs[r]!==pr.fs[r])await soft('footswitch for '+modelOf(live(r))?.name,async()=>{await pd.footswitch(r,t.fs[r]);pr.fs[r]=t.fs[r]})}
  // what differs in the other snapshots: step through those, then come back
  if(t.snaps){for(let i=0;i<t.snaps.length;i++){if(i===t.snap||!pr.snaps[i])continue;
      const d=t.blocks.filter(n=>!n.empty&&t.snaps[i][n.raw]!=null&&pr.snaps[i].on[n.raw]!==t.snaps[i][n.raw]),v=Object.keys(t.par||{}).filter(k=>live(unKey(k)[0])&&!sameVal(pr.par[k]?.[i],t.par[k][i]));if(!d.length&&!v.length)continue;
      moved=true;await pd.snapshot(i);await sleep(50);for(const n of d){await pd.bypass(n.raw,t.snaps[i][n.raw]);pr.snaps[i].on[n.raw]=t.snaps[i][n.raw]}
      for(const k of v){const[r,x]=unKey(k);await pd.param(r,x,t.par[k][i]);pr.par[k][i]=t.par[k][i];varied=true}}
    if(moved){await pd.snapshot(t.snap);await sleep(80)}}
  if(t.par)for(const k of Object.keys(pr.par))if(t.par[k])pr.par[k][t.snap]=t.par[k][t.snap];
  return struct||varied||moved;
}
/** Turn what is on the pedal into a standard .pgp file. */
function toPgp(pr,name,tpl){
  const d=JSON.parse(JSON.stringify(tpl)),t=d.data.tone;d.data.meta.name=name.slice(0,16);t.global['@tempo']=pr.tempo;t.controller={dsp0:{}};t.footswitch={dsp0:{}};
  pr.blocks.forEach((b,i)=>{const m=modelOf(b),k='block'+i;if(!m||b.looper){t.dsp0[k]={'@position':i};return}
    const o={'@model':m.sym,'@position':i,'@enabled':b.on,'@no_snapshot_bypass':false,'@type':'@trails'in Object.fromEntries(m.params.map(p=>[p.key,1]))?5:m.cat==='Amp'?1:m.sub==='Legacy Cab'?2:0};m.params.forEach((p,j)=>{if(j<b.vals.length)o[p.key]=num(b.vals[j])});t.dsp0[k]=o;
    if(['Vol','Wah'].includes(m.cat))t.controller.dsp0[k]={Pedal:{'@min':0,'@controller':m.cat==='Wah'?1:2,'@max':1}};
    if(b.raw in(pr.fs||{}))t.footswitch.dsp0[k]={'@fs_index':pr.fs[b.raw]+1,'@fs_enabled':b.on,'@fs_primary':true,'@fs_ledcolor':0,'@fs_label':m.name};
    for(const[q,c]of Object.entries(pr.ctl||{})){const[r,j]=unKey(q);if(r===b.raw&&m.params[j])(t.controller.dsp0[k]??={})[m.params[j].key]={'@min':c.min,'@controller':c.num,'@max':c.max}}
    for(const q of Object.keys(pr.par||{})){const[r,j]=unKey(q);if(r===b.raw&&m.params[j])(t.controller.dsp0[k]??={})[m.params[j].key]={'@min':0,'@controller':11,'@max':1}}});
  if(pr.inVals)Object.assign(t.dsp0.input,{'@input':pr.input,noiseGate:!!pr.inVals[0],threshold:num(pr.inVals[1]),decay:num(pr.inVals[2])});
  pr.snaps.forEach((s,i)=>{const o=t['snapshot'+i];o['@name']=s.name;o['@ledcolor']=s.color||0;o['@tempo']=pr.tempo;o.blocks={dsp0:Object.fromEntries(pr.blocks.map((_,j)=>['block'+j,s.on[j+1]??true]))};o.controllers={dsp0:{}};
    for(const[q,v]of Object.entries(pr.par||{})){const[r,j]=unKey(q),b=pr.blocks.find(b=>b.raw===r),m=modelOf(b);if(m?.params[j])(o.controllers.dsp0['block'+(r-1)]??={})[m.params[j].key]={'@fs_enabled':false,'@value':num(i===pr.snap?b.vals[j]:v[i])}}});return d;
}

/* ---------- Listening ---------- */
const BANDS=[['Lows',80,200],['Low mids',200,500],['Mids',500,1500],['Upper mids',1500,4000],['Highs',4000,8000]],TYPICAL=[-3,1,0,-5,-16];
async function listen(stream,secs,step){
  const ac=new AudioContext();await ac.resume();const an=ac.createAnalyser();an.fftSize=8192;an.smoothingTimeConstant=0;ac.createMediaStreamSource(stream).connect(an);
  const F=new Float32Array(an.frequencyBinCount),T=new Float32Array(an.fftSize),sum=BANDS.map(()=>0);let n=0,pw=0,peak=0;const t0=performance.now();
  while(performance.now()-t0<secs*1000){await sleep(90);an.getFloatTimeDomainData(T);let p=0;for(const x of T){p+=x*x;peak=Math.max(peak,Math.abs(x))}p/=T.length;step((performance.now()-t0)/secs/1000,10*Math.log10(p+1e-12));if(p<1e-5)continue;
    an.getFloatFrequencyData(F);const hz=ac.sampleRate/an.fftSize;BANDS.forEach(([,a,b],i)=>{let s=0;for(let k=Math.ceil(a/hz);k<b/hz;k++)s+=10**(F[k]/10);sum[i]+=s});pw+=p;n++}
  await ac.close();if(n<12)return null;const db=sum.map(s=>10*Math.log10(s/n+1e-14)),m=db[2];return{bands:db.map(x=>x-m),level:10*Math.log10(pw/n),peak:20*Math.log10(peak+1e-6)};
}
function hear(r,ref){const t=ref||TYPICAL,d=r.bands.map((x,i)=>x-t[i]),k=ref?4:7,g=[];
  if(Math.max(d[3],d[4]-2)>k)g.push('harsh');else if((d[3]+d[4])/2<-k)g.push('dull');
  if(Math.max(d[0],d[1])>k)g.push('muddy');else if(d[0]<-k-2)g.push('thin');
  if(d[1]>3&&d[3]<-2&&!g.includes('dull'))g.push('lost');return{diff:d,goals:g}}

/* ---------- MIDI extras: tempo and tuner ---------- */
const Midi={out:null,async get(){if(this.out?.state==='connected')return this.out;if(!navigator.requestMIDIAccess)throw Error('This browser has no MIDI support. Use Chrome or Edge.');let a;try{a=await navigator.requestMIDIAccess()}catch{throw Error('MIDI was not allowed. Tap the tempo on the pedal instead, or allow MIDI for this page.')}
    this.out=[...a.outputs.values()].find(o=>/pod ?go/i.test(o.name));if(!this.out)throw Error('The POD Go’s MIDI connection was not found. Tap the tempo on the pedal instead.');return this.out},
  /** Tap the tempo in. A newer tempo cancels an older one, so two songs in a row never mix their taps. */
  async tempo(bpm){const o=await this.get(),run=this.run={},t=performance.now()+60,g=60000/bpm;for(let i=0;i<6;i++){const at=t+i*g;await sleep(Math.max(0,at-40-performance.now()));if(this.run!==run)return false;o.send([0xb0,64,127],at)}await sleep(140);return this.run===run},
  async tuner(){(await this.get()).send([0xb0,68,127])}};
