/* ---------- Custom pedals: one box, a few plain knobs, several settings behind each ---------- */
// part: [model, before the amp?, kinds it stands in for, fixed settings]   knob map: [part, setting, at 0, at 10]
const PEDALS=[
 {id:'even',name:'Even Hand',col:'#8fd0b0',line:'Quiet notes come up, loud ones settle. Your picking sounds more controlled than it was.',good:'Uneven picking and strumming',role:/./,
  parts:[['HD2_CompressorLAStudioCompMono',true,['Dyn'],{Type:false,Emphasis:.17}]],
  knobs:[['Even',5,[[0,'PeakReduction',.3,.86],[0,'Gain',.4,.68]]],['Pick',4,[[0,'Mix',1,.5]]],['Volume',5,[[0,'Level',-6,6]]]]},
 {id:'long',name:'Long Note',col:'#ef8a5b',line:'A compressor feeding a smooth drive, so one held note sings like you meant it.',good:'Notes that die too soon',role:/lead|solo|hook|soar|sustain/i,main:1,inherit:true,
  parts:[['HD2_CompressorDeluxeCompMono',true,['Dyn'],{Ratio:2,Attack:.022,Release:.31,Mix:1,Knee:7}],['HD2_DistHeirApparentMono',true,['Dist'],{Clipping:0,GainMod:1,Voltage:false,Presence:.06}]],
  knobs:[['Sustain',6,[[0,'Threshold',-18,-46],[0,'Level',1,8],[1,'Gain',.22,.68]]],['Bite',4,[[1,'Tone',.3,.72]]],['Volume',5,[[1,'Level',.36,.84]]]]},
 {id:'anthem',name:'Anthem',col:'#f2c14e',line:'Light grit into dotted-eighth echoes. Play plain eighth notes and it fills in the rest.',good:'Simple parts that sound too simple',role:/chorus|big|drive|push|open|chime|build|bridge/i,main:0,inherit:true,
  parts:[['HD2_DistTeemahMono',true,['Dist'],{Clipping:0,Bass:.42}],['HD2_DelayVintageDigitalStereoV2',false,['Delay'],{SyncSelect1:8,TempoSync1:true,BitDepth:6,SampleRate:6,Rate:.3,Depth:.14,Scale:.75,'@trails':true}]],
  knobs:[['Push',4,[[0,'Gain',.12,.7],[0,'Level',.7,.56],[0,'Treble',.56,.46]]],['Echo',5,[[1,'Mix',.1,.52]]],['Repeats',4,[[1,'Feedback',.14,.62]]]]},
 {id:'soft',name:'Soft Landing',col:'#9db7f0',line:'Echo and reverb step back while you play, then bloom in the gaps. Busy parts stay clear and stops never feel empty.',good:'Awkward gaps and rough endings',role:/^$/,main:0,inherit:true,
  parts:[['HD2_DelayDuckedDelayStereo',false,['Delay'],{SyncSelect1:8,TempoSync1:true,DynType:false,DynAttack:.03,DynRel:.55,LowCut:190,HighCut:4200,Scale:.75,'@trails':true}],['HD2_ReverbPlateStereo',false,['Reverb'],{Predelay:.032,LowCut:210,HighCut:5200,'@trails':true}]],
  knobs:[['Space',5,[[0,'Mix',.16,.6],[1,'Mix',.1,.38]]],['Length',5,[[0,'Feedback',.18,.6],[1,'Decay',.34,.78]]],['Get out of the way',6,[[0,'Ducking',.1,.95],[0,'Threshold',.62,.34]]]]},
 {id:'wide',name:'Wide Load',col:'#e79ac0',line:'The studio trick of recording a part twice. Small timing slips sound like part of the double.',good:'Thin sound and loose timing',role:/chorus|big|drive|open|lead/i,main:0,
  parts:[['HD2_DelayDoubleDoubleStereo',false,['Mod'],{Source:1,Doubles:0,Sensitivity:.67}]],
  knobs:[['Wide',5,[[0,'Wet Level',-22,1]]],['Loose',4,[[0,'Slop',.15,.85]]],['Volume',5,[[0,'Dry Level',-5,3]]]]},
 {id:'bloom',name:'Slow Bloom',col:'#b9a3ec',line:'Removes the pick attack and fades each chord into a big reverb. Hit a chord, let go, sound like a pad.',good:'Clumsy chord changes',role:/swell|pad|ambient|wide/i,main:0,
  parts:[['HD2_CompressorAutoSwellMono',true,['Dyn'],{Taper:true,Threshold:-63,'Rel Offset':4,Decay:.02}],['HD2_ReverbGanymedeStereo',false,['Reverb'],{Predelay:.03,Modulation:.58,'@trails':true}]],
  knobs:[['Fade in',4,[[0,'Attack',.12,1.9]]],['Size',6,[[1,'Decay',.42,.92],[1,'Mix',.26,.64]]],['Bright',4,[[1,'Tone',.32,.84]]]]},
 {id:'pocket',name:'Pocket',col:'#7fc9dc',line:'Snappy compression and one very short echo. Funk and clean rhythm feel tighter and bouncier.',good:'Flat, lifeless clean rhythm',role:/clean|funk|verse|dry|rhythm|tight/i,main:0,
  parts:[['HD2_CompressorDeluxeCompMono',true,['Dyn'],{Ratio:3,Release:.11,Mix:.9,Knee:4}],['HD2_DelaySimpleDelayStereo',false,['Delay'],{TempoSync1:false,Feedback:.04,Scale:.85,'@trails':true}]],
  knobs:[['Snap',5,[[0,'Threshold',-20,-43],[0,'Attack',.008,.046]]],['Bounce',4,[[1,'Mix',.04,.34],[1,'Time',.065,.118]]],['Volume',5,[[0,'Level',0,10]]]]},
].map(unpackPedal);
function unpackPedal(p){return{main:0,...p,parts:p.parts.map(([sym,pre,over,set])=>({sym,pre,over,set})),knobs:p.knobs.map(([name,at,map])=>({name,at,map}))}}
const swell=m=>/swell/i.test(m.name),lerp=(a,b,t)=>a+(b-a)*t;
const pedalVals=(ped,pos,j)=>{const m=BYSYM.get(ped.parts[j].sym),o={...ped.parts[j].set};ped.knobs.forEach((k,n)=>{for(const[pt,key,a,b]of k.map)if(pt===j)o[key]=typeof a==='boolean'?(pos[n]>=5?b:a):lerp(a,b,pos[n]/10)});return m.params.map(p=>wire(p,o[p.key]??p.def))};
/** Which custom pedals are in this preset, and where their knobs sit. Read from the sound itself, so it survives saving. */
function findPedals(pr,all){
  const used=new Set(),out=[];
  for(const ped of all){const bl=[];let from=0;
    for(const pt of ped.parts){const m=BYSYM.get(pt.sym),b=m&&pr.blocks.find(b=>!b.empty&&b.raw>from&&b.id===m.id&&!used.has(b.raw)&&Object.entries(pt.set).every(([k,v])=>{const i=m.params.findIndex(p=>p.key===k);if(i<0||i>=b.vals.length)return true;const x=num(b.vals[i]),p=m.params[i];return typeof x==='number'&&typeof v==='number'?Math.abs(x-v)<=(+p.max-p.min)*.004:x===v}));if(!b)break;bl.push(b);from=b.raw}
    if(bl.length!==ped.parts.length)continue;bl.forEach(b=>used.add(b.raw));
    const pos=ped.knobs.map(k=>{const t=k.map.map(([j,key,a,b])=>{const m=BYSYM.get(ped.parts[j].sym),x=num(bl[j].vals[m.params.findIndex(p=>p.key===key)]);return typeof a==='boolean'?null:(x-a)/(b-a)}).filter(x=>Number.isFinite(x));return t.length?Math.min(10,Math.max(0,10*t.reduce((a,b)=>a+b)/t.length)):k.at});
    out.push({ped,raws:bl.map(b=>b.raw),on:bl[ped.main].on,snaps:pr.snaps.map(s=>!!s.on[bl[ped.main].raw]),pos})}
  return out}
/** Every slot each part could take, best first. */
function pedalSlots(ped,pr){
  const amp=pr.blocks.find(b=>modelOf(b)?.group==='Amp')?.raw??99,flex=pr.blocks.filter(b=>b.empty||(!b.looper&&modelOf(b)?.group==='Effect'));
  return ped.parts.map(pt=>{const rank=b=>{if(b.empty)return 1;const m=modelOf(b);if(pt.over.includes(m.cat)&&(m.cat!=='Dyn'||swell(m)===swell(BYSYM.get(pt.sym))))return 0;return 2+(['Mod','Pitch','Filter','Dyn','Delay','Dist','Reverb'].indexOf(m.cat)+8)%8};
    return flex.filter(b=>(b.raw<amp)===pt.pre).map(b=>({b,r:rank(b)})).sort((a,b)=>a.r-b.r||a.b.raw-b.b.raw).map(x=>x.b)})}
/** Work out the new state of the preset. picks: a chosen slot for each part, or null for the best one. */
function planPedal(ped,pr,picks=[]){
  const L=pedalSlots(ped,pr),taken=new Set(picks.filter(x=>x!=null)),raws=L.map((l,j)=>{if(picks[j]!=null)return picks[j];const b=l.find(b=>!taken.has(b.raw));if(b)taken.add(b.raw);return b?.raw});
  if(raws.some(r=>r==null)||new Set(raws).size<raws.length)return{error:'Each half of '+ped.name+' needs its own slot'+(raws.some(r=>r==null)?', and this preset has no effect slot '+(ped.parts[raws.findIndex(r=>r==null)].pre?'before':'after')+' the amp.':'. Pick two different ones.')};
  const chosen=[...raws];for(const pre of[true,false]){const j=ped.parts.map((p,i)=>i).filter(i=>ped.parts[i].pre===pre),s=j.map(i=>raws[i]).sort((a,b)=>a-b);j.forEach((i,n)=>raws[i]=s[n])}
  const t=snapState(pr),gone=pr.blocks.filter(b=>raws.includes(b.raw)&&!b.empty),mainOld=pr.blocks.find(b=>b.raw===chosen[ped.main]);
  const onIn=pr.snaps.map((s,i)=>i===pr.snap||ped.role.test(s.name)||!!(ped.inherit&&mainOld&&!mainOld.empty&&s.on[mainOld.raw]));
  const pos=ped.knobs.map(k=>k.at);
  ped.parts.forEach((pt,j)=>{const m=BYSYM.get(pt.sym),b=t.blocks.find(x=>x.raw===raws[j]);dropKeys(t,b.raw);Object.assign(b,{empty:false,id:m.id,on:true,main:m.main,vals:pedalVals(ped,pos,j)});t.snaps.forEach((s,i)=>s[raws[j]]=onIn[i])});
  return{t,raws,chosen,slots:L,gone,onIn}}
/** Turn two settings of the same blocks into a one-knob pedal. */
function makePedal(name,knob,col,low,high){
  const map=[],parts=low.map((a,j)=>{const m=MODELS.get(a.id),b=high[j],set={};if(!b||b.id!==a.id)throw Error('The effects changed between the two settings. Start again.');
    m.params.forEach((p,i)=>{if(i>=a.vals.length)return;const x=num(a.vals[i]),y=num(b.vals[i]);if(x===y)set[p.key]=x;else map.push([j,p.key,x,y])});return{sym:m.sym,pre:a.pre,over:[m.cat],set}});
  if(!map.length)throw Error('Both settings are the same. Change some knobs first, then set the high end.');
  return{id:'my'+Date.now().toString(36),name,col,line:'Made by you. '+map.length+(map.length===1?' setting moves':' settings move')+' together.',good:'',mine:true,main:0,parts,knobs:[{name:knob,at:5,map}]}}
const revivePedal=p=>{if(!p||typeof p.name!=='string'||!Array.isArray(p.parts)||!Array.isArray(p.knobs)||!p.parts.every(x=>BYSYM.has(x.sym))||!p.knobs.every(k=>Array.isArray(k.map)&&k.map.every(m=>p.parts[m[0]]&&BYSYM.get(p.parts[m[0]].sym).params.some(q=>q.key===m[1]))))throw Error('That is not a Tone Bench pedal file.');return{...p,name:p.name.slice(0,20),col:/^#[0-9a-f]{6}$/i.test(p.col)?p.col:'#c9c4b8',main:0,mine:true,role:/^$/}};
