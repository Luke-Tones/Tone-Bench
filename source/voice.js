/* ---------- Voice: turns a spoken phrase into one action ---------- */
const NUMS={zero:0,one:1,two:2,to:2,three:3,four:4,for:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,half:5};
const KINDS=[[/\b(reverb|verb)\b/,m=>m.cat==='Reverb'],[/\b(delay|echo)\b/,m=>m.cat==='Delay'],[/\b(compressor|compression)\b/,m=>m.cat==='Dyn'],[/\b(drive|overdrive|distortion|boost)\b/,m=>m.cat==='Dist'],[/\b(chorus|modulation)\b/,m=>m.cat==='Mod'],[/\bwah\b/,m=>m.cat==='Wah'],[/\b(eq|equalizer)\b/,m=>m.cat==='EQ']];
const plain=s=>String(s).toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9. ]+/g,' ').replace(/\.(?!\d)/g,' ').replace(/\s+/g,' ').trim();
/** pr: preset on the pedal, sel: selected block, tones and songs: names. Returns {do, ...} or null. */
function understand(said,{pr,sel,tones=[],songs=[],peds=[]}){
  const s=plain(said).replace(/^(please|okay|ok|can you|could you|hey) /,'').replace(/ please$/,'');if(!s)return null;
  if(/^(stop listening|stop talking|mic off|voice off)$/.test(s))return{do:'stop'};
  if(/^(all|every)( the)? snapshots?$|^change (all|every)( the)? snapshots?$/.test(s))return{do:'scope',only:false};
  if(/^(only|just) this (snapshot|one|sound)$|^this snapshot only$/.test(s))return{do:'scope',only:true};
  if(/^tailor( (them|it|the|my|each|snapshots?|all))*$/.test(s))return{do:'tailor'};
  const at=pr&&whereIn(s,pr.snaps);if(at){const c=understand(at.rest,{pr:viewSnap(pr,at.i),sel,tones:[],songs:[],peds});if(c&&!['unknown','snap','in','scope'].includes(c.do))return{do:'in',i:at.i,then:c,rest:at.rest}}
  if(/^(undo|undo that|go back|take that back)$/.test(s))return{do:'undo'};
  if(/^redo( that)?$/.test(s))return{do:'redo'};
  if(/^(hear|play) (the )?original$|^compare$|^back to my changes$/.test(s))return{do:'compare'};
  if(/^(more of (this|that)|more|again|do (it|that) again)$/.test(s))return{do:'more'};
  if(/^save( it| this| preset)?$/.test(s))return{do:'save'};
  if(/^(tuner|open tuner|tune|tuner on|tuner off|close tuner)$/.test(s))return{do:'tuner'};
  if(/^(next|next song|next one)$/.test(s))return{do:'song',by:1};
  if(/^(previous|last|back) (song|one)$|^previous$/.test(s))return{do:'song',by:-1};
  let m=s.match(/^(?:set )?(?:the )?(?:tempo|bpm)(?: to)? (\d{2,3})(?: bpm)?$|^(\d{2,3}) (?:bpm|beats per minute)$/);if(m)return{do:'tempo',v:+(m[1]||m[2])};
  const snap=s.replace(/^(go to|switch to|change to|give me|snapshot)( the)? /,'').replace(/ (snapshot|sound|part)$/,''),named=pr?.snaps.findIndex(x=>plain(x.name)===snap);
  if(named>=0)return{do:'snap',i:named};
  m=s.match(/^(?:go to |switch to )?snapshot (\d|one|two|to|three|four|for|a|b|c|d)$/);if(m){const k=/^\d$/.test(m[1])?+m[1]:'abcd'.includes(m[1])?'abcd'.indexOf(m[1])+1:NUMS[m[1]];if(k>=1&&k<=4)return{do:'snap',i:k-1}}
  const pd=s.match(/^(?:add|load|use|give me|put in)(?: the| a)? (.+?)(?: pedal)?$/),pi=pd?peds.findIndex(p=>plain(p.name)===pd[1]):-1;if(pi>=0)return{do:'pedal',i:pi};
  const po=s.match(/^(?:turn |switch )?(on|off) (?:the )?(.+?)(?: pedal)?$|^(?:turn |switch )?(?:the )?(.+?)(?: pedal)? (on|off)$/),pj=po?peds.findIndex(p=>plain(p.name)===(po[2]||po[3])):-1;if(pj>=0)return{do:'stomp',i:pj,on:(po[1]||po[4])==='on'};
  m=s.match(/^(?:load|open|play|give me)(?: the)? (.+?)(?: tone| preset| song)?$/);
  if(m){const q=m[1],hit=(l,f)=>{const x=l.findIndex(t=>plain(f(t))===q);return x>=0?x:l.findIndex(t=>plain(f(t)).startsWith(q)||(q.length>4&&plain(f(t)).includes(q)))};const g=hit(songs,x=>x.title);if(g>=0)return{do:'goto',i:g};const t=hit(tones,x=>x.name);if(t>=0)return{do:'tone',i:t};return{do:'unknown',why:'No song or tone called “'+q+'” was found.'}}
  if(pr){
    m=s.match(/^(?:turn|switch) (on|off) (?:the )?(.+)$|^(?:turn|switch) (?:the )?(.+) (on|off)$|^(?:the )?(.+) (on|off)$/);
    if(m){const on=(m[1]||m[4]||m[6])==='on',q=m[2]||m[3]||m[5],L=pr.blocks.filter(b=>modelOf(b)&&!b.looper);if(/noise gate|^gate$/.test(q))return{do:'gate',on};
      let b=L.find(b=>plain(modelOf(b).name)===q);if(!b){const k=KINDS.find(k=>k[0].test(q));if(k){const c=L.filter(b=>k[1](modelOf(b)));b=c.find(b=>b.on!==on)||c[0]}}
      return b?{do:'toggle',raw:b.raw,on}:{do:'unknown',why:'This preset has no “'+q+'” to turn '+(on?'on':'off')+'.'}}
    m=s.replace(/^(?=(?:the )?[a-z ]+ to [a-z0-9.]+$)(?!set |turn |put |bring |move )/,'set ').match(/^(?:set|turn|put|bring|move) (?:the )?(.+?) (?:(up|down)|(?:up |down )?to (\d+(?:\.\d+)?|[a-z]+))(?: a (?:bit|little))?$|^(?:turn|bring) (up|down) (?:the )?(.+?)(?: a (?:bit|little))?$|^(?:the )?(.+?) (up|down)(?: a (?:bit|little))?$/);
    if(m){const q=(m[1]||m[5]||m[6]).replace(/^amp /,''),dir=m[2]||m[4]||m[7],v=m[3]===undefined?null:/^\d/.test(m[3])?+m[3]:NUMS[m[3]];
      const alias={mids:'mid',middle:'mid',highs:'treble',lows:'bass',volume:'ch vol','amp volume':'ch vol',gain:'drive'},names=[q,alias[q]].filter(Boolean),A=pr.blocks.find(b=>modelOf(b)?.group==='Amp'),mixOf=KINDS.find(k=>k[0].test(q)&&/reverb|verb|delay|echo|chorus/.test(q));
      if(mixOf){const b=pr.blocks.find(b=>modelOf(b)&&mixOf[1](modelOf(b))&&b.on)||pr.blocks.find(b=>modelOf(b)&&mixOf[1](modelOf(b)));const i=b?modelOf(b).params.findIndex(p=>p.key==='Mix'):-1;if(i>=0)return{do:'knob',raw:b.raw,i,dir,v}}
      for(const b of[pr.blocks.find(b=>b.raw===sel),A]){const md=modelOf(b);if(!md)continue;const i=md.params.findIndex(p=>p.vt===1&&names.some(n=>plain(pretty(p.key))===n||(n==='drive'&&DRV.includes(p.key))));if(i>=0)return{do:'knob',raw:b.raw,i,dir,v}}}
    if(goalsFrom(s).length)return{do:'coach',text:s};
  }
  return null;
}
const SR=globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition;
class Ears{
  constructor(on){this.on=on;this.live=false;this.always=false}
  start(always){if(!SR)throw Error('This browser cannot turn speech into text. Use Chrome.');this.stop();this.always=always;this.live=true;this.open()}
  open(){const r=this.r=new SR();r.lang='en-CA';r.continuous=this.always;r.interimResults=true;r.maxAlternatives=3;
    r.onresult=e=>{if(r!==this.r)return;for(let i=e.resultIndex;i<e.results.length;i++){const x=e.results[i],alts=[...x].map(a=>a.transcript.trim());if(x.isFinal)this.on.heard(alts);else this.on.partial(alts[0])}};
    r.onerror=e=>{if(r!==this.r)return;this.err=e.error;if(['not-allowed','service-not-allowed','audio-capture','network','language-not-supported'].includes(e.error)){this.live=false;this.on.fail(e.error)}};
    r.onend=()=>{if(r!==this.r)return;if(this.live&&this.always)setTimeout(()=>{if(this.live&&r===this.r)this.open()},250);else{const quiet=this.live&&this.err==='no-speech';this.live=false;this.err=null;this.on.state(quiet)}};
    try{r.start();this.on.state()}catch(e){this.live=false;this.on.fail(e.message)}}
  stop(){const r=this.r;this.r=null;this.live=false;try{r?.abort()}catch{}this.on.state()}
}
