const VERSION='2027-01-01 g';loadCatalog(CATALOG);
const $=s=>document.querySelector(s),el=(t,a={},...c)=>{const e=document.createElement(t);for(const[k,v]of Object.entries(a)){if(k.startsWith('on')&&typeof v==='function')e[k]=v;else if(v===true)e.setAttribute(k,'');else if(v!==false&&v!=null)e.setAttribute(k,v)}e.append(...c.filter(x=>x!=null));return e};
const COL={Amp:'#e0a13a',Cab:'#b98a5a',Dist:'#e8684a',Dyn:'#d9cf4f',EQ:'#a9b3bb',Mod:'#5f9df0',Delay:'#5fc97a',Reverb:'#e87fae',Pitch:'#a884f0',Filter:'#a884f0',Wah:'#7f8ff2',Vol:'#4fc6b4','Send/Return':'#6ad3d0'};
const KIND={Dist:'Drive',Dyn:'Compressor',Mod:'Modulation',Vol:'Volume','Send/Return':'FX loop'};
const NOTE={'As It Is Heaven':['any','Sunday set','Bright, driving jangle'],'This I Believe':['any','Sunday set','Dotted-eighth chime that builds'],'How Great':['any','Sunday set','Wide and slow, with a singing hook'],'God With Us':['any','Sunday set','The As It Is In Heaven jangle with tape echo and a big, soft reverb'],'All Glory':['hb','Sunday set','Bare verses into a big finish'],'Brewster Lead':['hb','Lead','Singing lead with plate and delay'],'Cory Wong Clean':['any','Clean','Tight, squashed funk clean'],'Hillsong United':['any','Worship','Chime with dotted eighths'],'Bethel Ambient':['ml','Ambient','Soft swells and shimmer'],'Elevation Drive':['hb','Worship','Thick Marshall-style drive for big choruses'],'Edge Chime':['any','Worship','Ringing dotted-eighth riffs'],'Neo Soul Clean':['ml','Clean','Round, glassy chords with slow chorus'],'Blues Glass':['ml','Blues','Big Fender clean that bites when you dig in'],'Breakup Everyday':['any','Everyday','Edge of breakup that suits most songs'],'Tele Twang':['hb','Country','Snappy slapback for picking'],'Classic Rock':['hb','Rock','Cranked Plexi, rhythm to solo'],'Modern Heavy':['hb','Rock','Tight high gain with the gate on'],'Gospel Lead':['hb','Lead','Smooth, vocal Dumble-style lead'],'Pad Swells':['ml','Ambient','Hands-free swells, like a synth pad']};
const PUN={hb:'Bridge humbucker',ml:'ML neck',any:'Any pickup'};
const S={pd:null,demo:false,tab:'user',names:{user:[],fact:[]},act:null,pr:null,sel:null,dirty:false,busy:null,quiet:0,log:[],undo:[],redo:[],base:null,alt:null,view:'coach',only:false,str:1,last:null,style:'All'};
const tones=TONES.map(d=>{const t=toneFromPgp(d);t.pickup=NOTE[t.name]?.[0]||'any';return t});
const slotName=i=>String((i>>2)+1).padStart(2,'0')+'ABCD'[i&3];
const say=(m,c='')=>{const s=$('#status');s.textContent=m;s.className=c;const t=$('#toast');t.textContent=m;clearTimeout(say.t);say.t=setTimeout(()=>t.textContent='',5500)};const PHONE=/Android|iPhone|iPad/i.test(navigator.userAgent),shut=()=>$('aside').classList.remove('open');
const log=m=>{S.log.push(new Date().toLocaleTimeString()+' '+m);if(S.log.length>300)S.log.shift()};
const NS='http://www.w3.org/2000/svg',sv=(t,a,...kids)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);e.append(...kids);return e};
const store={get(k){try{return JSON.parse(localStorage.getItem('tb_'+k))}catch{return null}},set(k,v){try{localStorage.setItem('tb_'+k,JSON.stringify(v));return true}catch{return false}}};
const b64=b=>{let s='';for(const x of b)s+=String.fromCharCode(x);return btoa(s)},unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function download(name,text){const a=el('a',{href:URL.createObjectURL(new Blob([text],{type:'application/json'})),download:name});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}

const pref=Object.assign({pickup:'any',out:'pa'},store.get('pref')||{}),setPref=(k,v)=>{pref[k]=v;store.set('pref',pref);drawList()};
let songs=store.get('songs')||[];for(const g of songs)if(g.tone==='God With Us'&&g.notes==='Key D. Swells on D')g.notes='Key D. Clean melody on D';const SET=[['As It Is In Heaven','As It Is Heaven',115,'Key G'],['This I Believe','This I Believe',71,'Key D'],['How Great Thou Art','How Great',58,'Key Bb. Hook on B'],['God With Us','God With Us',68,'Key D. Clean melody on D'],['All Glory Be To Christ','All Glory',94,'Key Bb. Swells on B']];
const keepSongs=()=>store.set('songs',songs)||fail(Error('This browser would not store the song list.'));
/* ---- one thing at a time: everything that changes the pedal waits its turn here ---- */
let tail=Promise.resolve();const inLine=fn=>{const p=tail.then(fn);tail=p.catch(()=>{});return p};
/* ---- history ---- */
function mark(key){const l=S.undo[S.undo.length-1],now=performance.now();if(key&&l&&l.key===key&&!S.alt&&now-l.at<1300){l.at=now;return}
  if(S.alt)S.undo.push({st:S.alt,at:0}); // changes set aside by “Hear original” stay within reach of Undo
  S.undo.push({key,at:now,st:snapState(S.pr)});while(S.undo.length>80)S.undo.shift();S.redo=[];S.alt=null}
const fresh_=()=>{S.undo=[];S.redo=[];S.alt=null;S.last=null;S.base=S.pr?snapState(S.pr):null};
/** A different preset is on the pedal now: nothing remembered about the last one applies. */
function newPreset(){S.dirty=false;S.lastGo=null;S.suggest=null;S.heard=S.levels=S.mk=null;fresh_();if(S.act?.setlist!==1)return;const at=songs.map((g,k)=>k).filter(k=>liveSlot(songs[k])===S.act.slot);if(at.length&&!at.includes(S.song))S.song=at.find(k=>k>(S.song??-1))??at[0]}
/** Put the pedal in state st. If it refuses part of the way, put back what was there. */
async function go(st){
  const old=snapState(S.pr),was=S.dirty,t0=performance.now();S.applying=true;
  try{for(let n=0,now=st;;n++){if(!await applyState(S.pd,S.pr,now))break;draw();await sleep(100);await refresh(S.act);
      if(S.pr.snap===now.snap||n>1)break;now=onSnap(st,S.pr.snap);log('a snapshot switch was pressed during a change, doing it again')} // a foot moved the pedal half way: some values may have landed in the wrong snapshot
    keepPend();S.lastGo={st,at:performance.now()};S.dirty=true;if(st.refused?.length)log('not taken: '+st.refused.join(', '));heed(Object.keys(st.par||{}).filter(k=>S.pr.par[k]?.length!==4||S.pr.par[k].some((v,i)=>!sameVal(v,st.par[k][i])&&(i!==S.pr.snap||!pend.has(k)&&!(recent.get(k)>t0)&&!(told.val.get(k)>t0)))));return true}
  catch(e){log('change failed: '+e.message);if(!S.pd)return false;let back=false;
    try{await refresh(S.act);await applyState(S.pd,S.pr,old);await refresh(S.act);back=true}catch(x){log('could not put it back: '+x.message)}
    S.putBack=back;S.dirty=back?was:true;say('The pedal did not take that: '+e.message+(back?'. Your sound was put back.':'. Open the preset again to get the saved version.'),'bad');return false}
  finally{S.applying=false;S.quiet=performance.now()+900;draw();btns()}}
/** A snapshot switch was pressed right around a change, so part of it may sit in the wrong snapshot. Look, and put it where it belongs. */
const mend=()=>inLine(async()=>{const L=S.lastGo;if(!S.pd||!L||performance.now()-L.at>3000)return;S.lastGo=null;S.applying=true;try{await refresh(S.act);if(await applyState(S.pd,S.pr,onSnap(L.st,S.pr.snap)))await refresh(S.act);keepPend();if((L.n||0)<4)S.lastGo={st:L.st,at:performance.now(),n:(L.n||0)+1}}catch(e){if(S.pd){log('mend: '+e.message);S.need=true;later(900)}}finally{S.applying=false;S.quiet=performance.now()+300;draw()}});
/** Knobs turned while a change was being made are still waiting to be sent: show them as they will be. */
function keepPend(pr=S.pr){for(const[k,c]of pend){const[r,i]=unKey(k);if(!r){if(pr.inVals)pr.inVals[i]=c.w;continue}const b=pr.blocks.find(b=>b.raw===r);if(b?.vals&&i<b.vals.length&&typeof num(b.vals[i])===typeof num(c.w)){b.vals[i]=c.w;if(pr.par[k])pr.par[k][pr.snap]=c.w}}}
/** The pedal threw away what was set in other snapshots. That is a setting on the pedal, so say which. */
function heed(lost){if(!lost.length)return;log('snapshot values not kept: '+lost.join(' '));if(S.heeded)return;S.heeded=true;setTimeout(()=>{if(!S.busy&&!$('#dlg').open)ask('The pedal is not keeping changes per snapshot','On the POD Go, press both PAGE buttons together, press Knob 5 (Global Settings), open Preferences and set Snapshot Edits to Recall. Then make the change again.',[['OK',1,1]])},400)}
/** Make one undoable change. build gets the preset as it is when its turn comes and returns the new state, or null for nothing to do. */
const change=(build,key)=>inLine(async()=>{await ready();if(!S.pd||!S.pr)return null;const t=build(S.pr);if(!t)return null;const u=[...S.undo],r=S.redo,a=S.alt;mark(key);if(await go(t))return true;S.undo=u;S.redo=r;S.alt=a;btns();return false});
const undo=()=>inLine(async()=>{await ready();if(!S.pd||!S.undo.length)return;const e=S.undo.pop(),now=S.alt||snapState(S.pr);if(await go(e.st)){S.alt=null;S.redo.push({st:now});S.last=null;say('Undone')}else S.undo.push(e);draw();btns()});
const redo=()=>inLine(async()=>{await ready();if(!S.pd||!S.redo.length)return;const e=S.redo.pop(),now=snapState(S.pr);if(await go(e.st)){S.undo.push({st:now,at:0});S.alt=null;say('Redone')}else S.redo.push(e);draw();btns()});
const onSnap=(st,i)=>{if(st.snap===i)return st;const t={...st,snap:i,blocks:st.blocks.map(b=>({...b,vals:b.vals&&[...b.vals],on:st.snaps[i]?.[b.raw]??b.on}))};for(const[k,v]of Object.entries(st.par||{})){const[r,x]=unKey(k),b=t.blocks.find(b=>b.raw===r);if(b?.vals&&v[i]!=null)b.vals[x]=v[i]}return t};
const compare=()=>inLine(async()=>{await ready();if(!S.pd||!S.base)return;const now=snapState(S.pr),back=S.alt;if(await go(onSnap(back||S.base,S.pr.snap))){S.alt=back?null:now;say(back?'Playing your changes':'Playing the original. Press again for your changes.')}draw();btns()});
const snapName=i=>{const n=S.pr?.snaps[i]?.name;return!n||/^snapshot/i.test(n)?'snapshot '+'ABCD'[i]:n};
/** make(preset) answers with a draft. only: just the snapshot in use, otherwise all four. */
async function runDraft(make,title,again,only=S.only){let d;const r=await change(pr=>{d=make(pr);if(!d.notes.length)return null;return only==='each'?d.t:only?scopeOnly(pr,d.t):scopeAll(pr,d.t,v=>make(v).t)});
  if(r){if(only===true)title+=', '+snapName(S.pr.snap)+' only';S.last={title,notes:d.notes,again};say(title+': '+d.notes.length+(d.notes.length===1?' change':' changes')+' made. Play and listen.','ok');draw()}
  else if(r===null&&d){say('Nothing to change: this preset is already at that limit, or has no block for it. Add one or ask Claude.');S.last={title,notes:[],again:null};draw()}}
const fixGoal=(g,str=S.str,only=S.only)=>runDraft(pr=>coach(g,pr,str),GOALS[g].t,()=>fixGoal(g,str,only),only);
async function fixText(q,only=S.only){const at=S.pr&&whereIn(q,S.pr.snaps);if(at&&goalsFrom(at.rest).length){await goSnap(at.i);return fixText(at.rest,true)}const g=goalsFrom(q);if(!g.length){await ask('Claude can take this one','The coach did not recognise that. Copy your sound to Claude and say what you want in your own words.',[['Not now',null],['Open Claude changes',1,1]]).then(x=>x&&claude());return}
  const str=S.str;await runDraft(pr=>coachAll(g,pr,str,q),g.map(k=>GOALS[k].t).join(' + '),()=>fixText(q,only),only)}
/* ---- dialogs ---- */
function ask(title,body,acts){return new Promise(res=>{ask.end?.(null);const d=$('#dlg'),r=x=>{if(ask.end===r)ask.end=null;res(x)};ask.end=r;d.replaceChildren(el('h3',{},title),...[].concat(body).map(b=>typeof b==='string'?el('p',{},b):b),el('div',{class:'act'},...acts.map(([t,v,m])=>el('button',{class:m?'main':'',onclick:()=>{const x=typeof v==='function'?v():v;if(x===undefined)return;r(x);d.close()}},t))));d.oncancel=null;
  d.onclose=()=>{if(!d.open)r(null)}; // the close of an earlier dialog can arrive after this one has opened
  if(!d.open)d.showModal()})}
async function work(title,fn){
  if(S.busy)return;shut();ask.end?.(null);S.busy=title;const p=el('progress',{max:1}),t=el('p',{},'Starting');const d=$('#dlg');d.oncancel=e=>e.preventDefault();d.onclose=null;d.replaceChildren(el('h3',{},title),t,p);if(!d.open)d.showModal();
  try{return await inLine(async()=>{await settle();return await fn((v,m)=>{p.value=v;if(m)t.textContent=m})})}
  catch(e){log(title+': '+e.message);d.close();S.busy=null;fail(e);return undefined}
  finally{S.busy=null;S.quiet=performance.now()+1200;if(d.open)d.close()}
}
function fail(e){say(e.message,'bad');log('error '+e.message)}
addEventListener('unhandledrejection',e=>{const m=e.reason?.message||String(e.reason);log('crash '+(e.reason?.stack||m));say('Something went wrong: '+m+'. Save problem log, at the bottom of the page, has the details.','bad')});addEventListener('error',e=>log('crash '+(e.error?.stack||e.message)));

/* ---- connection ---- */
async function connect(demo){
  if(S.pd){await disconnect();return}
  let dev;
  if(demo)dev=new MockDevice([blankPreset(),...tones.map(presetFromTone)]);
  else{
    if(!navigator.usb){const web=location.protocol==='https:',ios=/iPhone|iPad/i.test(navigator.userAgent);
      if(PHONE&&!ios){const note=el('p',{class:'dim'},'If Chrome does not open, copy the address and paste it into the Chrome app yourself.');
        await ask(web?'This browser cannot use USB':'Open the web address in Chrome',[(web?'You are on the right page, but not in Google’s Chrome app. ':'A file opened from Downloads cannot use USB. ')+'On Android, only Chrome itself can be counted on to reach the pedal. Other browsers, and pages opened inside other apps, often cannot.',note],
          [['Close',null],['Copy address',()=>{copyText(SITE).then(ok=>note.textContent=ok?'Address copied. Open the Chrome app and paste it at the top.':'The address is '+SITE)}],['Open in Chrome',()=>{location.href='intent://'+SITE.slice(8)+'#Intent;scheme=https;package=com.android.chrome;end'},1]])}
      else await ask(ios?'iPhones cannot use USB here':'Open this in Chrome or Edge',ios?'iPhones and iPads do not let web pages use USB. Use an Android phone or a computer.':web?'This browser cannot talk to USB devices. Open this page in Google Chrome or Microsoft Edge.':'This browser cannot talk to USB devices. Right-click the file, choose “Open with”, then pick Google Chrome or Microsoft Edge.',[['OK',1,1]]);return}
    const t0=performance.now();try{dev=await navigator.usb.requestDevice({filters:[{vendorId:0x0e41}]})}catch(e){if(e.name!=='NotFoundError')fail(e);else if(performance.now()-t0<150){log('usb list refused in '+Math.round(performance.now()-t0)+' ms');say('This browser does not show its list of USB devices.','bad');await ask('Use Chrome or Edge for this','This browser turned the pedal down without showing a list to choose from. Browsers built on Chrome, such as Shift, can do that. Open this page in Google Chrome or Microsoft Edge instead. Your songs here can come along: open Songs and press “Send list to another device”.',[['OK',1,1]])}else say('No pedal chosen. If the list was empty, see “Pedal not in the list?” below.');return}
  }
  const pd=new Pedal(dev,log);S.demo=!!demo;
  const ok=await work(demo?'Starting practice mode':'Connecting to your POD Go',async step=>{
    step(.05,'Opening USB');
    try{await pd.connect()}catch(e){throw Error(/access|claim|denied/i.test(e.message)?'Another program is using the pedal. Close POD Go Edit and any recording software, then try again.':'Could not open the pedal: '+e.message)}
    S.pd=pd;pd.link.onGone=()=>{if(S.pd===pd)disconnect('The pedal was disconnected.')};
    pd.link.why=null;step(.2,'Reading your presets');S.names.user=await pd.names(1);step(.5,'Reading factory presets');S.names.fact=await pd.names(0);
    step(.8,'Reading the current sound');await refresh();step(.95,'Starting live updates');S.live=await pd.openEvents();fresh_();return true});
  if(!ok){S.pd=null;try{await pd.link.close()}catch{}render();return}
  say((demo?'Practice mode: no pedal attached':'Connected to '+(dev.productName||'POD Go'))+(S.live?'':'. Knob turns on the pedal will not show here'),'ok');render();pollLoop(pd);
}
async function disconnect(msg){const p=S.pd;S.pd=null;S.pr=null;S.act=null;S.dirty=false;S.applying=false;S.mk=S.heard=S.levels=null;pend.clear();recent.clear();told.val.clear();told.on.clear();fresh_();closeStage();ears.stop();if(Midi.run)Midi.run=null;if(!S.busy&&$('#dlg').open)$('#dlg').close();S.names={user:[],fact:[]};if(p)await p.link.close();say(msg||'Not connected',msg?'bad':'');render()}
/** Read what is on the pedal. known: the active slot, when it has just been checked. A full read takes the real pedal over a second. */
async function refresh(known){const t0=performance.now(),old=S.pr,was=S.act,pd=S.pd;if(!pd)throw new Gone('The pedal is not connected.');const a=known||await pd.active(),pr=readPreset(await pd.current());if(S.pd!==pd)throw new Gone('The pedal was disconnected.');
  const moved=!!was&&(was.slot!==a.slot||was.setlist!==a.setlist);
  if(old&&!moved){ // what the pedal reported while it was being read is newer than what was read
    if(told.snap>t0&&pr.snap!==old.snap)localSnap(old.snap,pr);
    for(const[k,at]of told.val)if(at>t0){const[r,i]=unKey(k),o=old.blocks.find(b=>b.raw===r),n=pr.blocks.find(b=>b.raw===r);if(sameBlock(o,n)&&o.vals&&n.vals){n.vals[i]=o.vals[i];if(pr.par[k])pr.par[k][pr.snap]=o.vals[i]}}
    for(const[r,at]of told.on)if(at>t0){const o=old.blocks.find(b=>b.raw===r),n=pr.blocks.find(b=>b.raw===r);if(sameBlock(o,n)){n.on=o.on;if(pr.snaps[pr.snap])pr.snaps[pr.snap].on[r]=o.on}}}
  if(old&&!moved)for(const k of toVary)if(old.par[k]&&canVary(pr,...unKey(k)))pr.par[k]=old.par[k]; // promised to one snapshot, not yet done
  if(old&&!moved)for(const[k,at]of recent)if(at>t0||pend.has(k)){const[r,i]=k.split(':').map(Number);if(!r){if(pr.inVals&&old.inVals)pr.inVals[i]=old.inVals[i];continue}const o=old.blocks.find(b=>b.raw===r),n=pr.blocks.find(b=>b.raw===r);if(o?.vals&&n?.vals&&o.id===n.id){n.vals[i]=o.vals[i];if(pr.par[k]&&pr.snap===old.snap)pr.par[k][pr.snap]=o.vals[i]}} // knobs turned while reading
  keepPend(pr);S.act={...a};S.pr=pr;S.need=false;if(!pr.blocks.some(b=>b.raw===S.sel))S.sel=pr.blocks.find(b=>!b.empty&&mdl(b)?.group==='Amp')?.raw??null;if(moved)newPreset();else if(!S.base)S.base=snapState(pr)}
async function pollLoop(pd){let bad=0;
  while(S.pd===pd){try{for(const e of await pd.poll())onEvent(e);bad=0}catch(e){if(++bad===5)log('live updates paused: '+e.message)}await sleep(S.busy?400:document.hidden?250:45)}}
/* What the pedal reports while we are busy changing it is kept here and compared once things are calm. */
const told={snap:0,val:new Map(),on:new Map()};
const nothing=()=>({load:null,snap:null,on:new Map(),val:new Map()});let seen=nothing(),rT,due=0;
const elsewhere=e=>!!e&&!!S.act&&(e.slot!==S.act.slot||e.setlist!==S.act.setlist);
function localSnap(i,p=S.pr){for(const[k,v]of Object.entries(p.par)){const[r,x]=unKey(k),b=p.blocks.find(b=>b.raw===r);if(!b?.vals)continue;v[p.snap]=b.vals[x];if(v[i]!=null)b.vals[x]=v[i]}p.snap=i;for(const b of p.blocks)if(!b.empty)b.on=p.snaps[i]?.on[b.raw]??b.on}
function later(ms=450){const at=performance.now()+ms;if(rT&&due>at&&ms>=100)return;due=at;clearTimeout(rT);rT=setTimeout(()=>{rT=0;if(!S.pd||!S.pr)return;const moved=elsewhere(seen.load);
  if(S.busy||S.applying||!moved&&(pumping||pend.size||S.drag||performance.now()<S.quiet)){later();return}
  const e=seen;seen=nothing();
  const foot=!moved&&e.snap!=null&&e.snap!==S.pr.snap;if(foot)S.need=true;
  for(const[r,on]of e.on){const b=S.pr.blocks.find(b=>b.raw===r);if(b&&!b.empty&&b.on!==on)S.need=true}
  for(const[k,v]of e.val){const[r,i]=k.split(':').map(Number),b=S.pr.blocks.find(b=>b.raw===r);if(b?.vals&&num(b.vals[i])!==num(v))S.need=true}
  if(!moved&&!foot&&(!S.need||!$('#stage').hidden))return; // on stage only a new preset is worth a read
  inLine(async()=>{if(!S.pd)return;const was=JSON.stringify([S.act,S.pr]),reset=S.reset;S.reset=false;await refresh();if(reset)newPreset();if(JSON.stringify([S.act,S.pr])!==was||reset)render()}).catch(e=>{if(S.pd)fail(e)})},ms)}
let dT;const drawSoon=()=>{dT??=setTimeout(()=>{dT=null;draw();btns()},30)};
function onEvent(e){
  if(!S.pr)return;const mid=S.busy||S.applying,hold=mid||performance.now()<S.quiet;
  if(e.t==='sync'){S.need=true;later();return}
  if(e.t==='loaded'){seen.load=e;if(elsewhere(e))later(40);else if(!mid&&performance.now()-(S.pd?.loadedAt||0)>2500){S.need=S.reset=true;later(40)}return}
  if(e.t==='snap'){const H=S.pd.hops,now=performance.now();while(H.length&&now-H[0].t>4000)H.shift();const x=H.findIndex(h=>h.i===e.i);if(x>=0){const own=H[x];H.splice(0,x);if(!mid&&told.snap>own.t&&e.i!==S.pr.snap){localSnap(e.i);draw()}return} // the echo of a step we took ourselves
    H.length=0;if(mid||S.lastGo&&now-S.lastGo.at<800)mend();
    if(mid){seen.snap=e.i;later()}else if(e.i!==S.pr.snap&&S.pr.snaps[e.i]){told.snap=now;localSnap(e.i);draw()}return}
  if(e.t==='tempo'){S.pr.tempo=e.v;const t=$('#bpm');if(t&&document.activeElement!==t)t.value=Math.round(e.v);return}
  if(e.t==='name'){if(e.setlist===1&&S.names.user[e.slot]!==e.name){S.names.user[e.slot]=e.name;drawList()}return}
  if(e.t==='chain'){if(!hold){S.need=true;later()}return}
  const b=e.raw===0?{raw:0,vals:S.pr.inVals,main:3}:S.pr.blocks.find(x=>x.raw===e.raw);if(!b)return;
  if(e.t==='param'&&b.vals){const i=e.extra?b.main+e.idx:e.idx,k=e.raw+':'+i;if(i>=b.vals.length||performance.now()-(recent.get(k)||0)<700)return;if(hold){seen.val.set(k,e.v);later();return}
    told.val.set(k,performance.now());if(!mid)S.lastGo=null;if(num(b.vals[i])!==num(e.v)){b.vals[i]=e.v;if(S.pr.par[k])S.pr.par[k][S.pr.snap]=e.v;const g=b.raw?mdl(b)?.group:'';if(!S.dirty&&g!=='Vol'&&g!=='Wah')S.dirty='pedal'; // a foot on the volume or wah is playing, not editing
      if(S.sel===e.raw&&S.view==='knobs'||!b.raw&&S.view==='knobs'||S.view==='pedals')drawSoon();else btns()}}
  if(e.t==='bypass'&&!b.empty&&b.raw){if(hold){seen.on.set(b.raw,e.on);if(!mid&&performance.now()-(S.hopAt||0)<600)S.need=true;later();return}told.on.set(b.raw,performance.now());S.lastGo=null;if(b.on!==e.on){b.on=e.on;if(S.pr.snaps[S.pr.snap])S.pr.snaps[S.pr.snap].on[b.raw]=e.on;drawSoon()}}
}
/* ---- edits ---- */
const recent=new Map(),pend=new Map();let pumping=false;
function setParam(b,i,v){if(b.turn){b.vals[i]=new Flt(+v);b.turn(i,+v);return}if(!S.pr)return;
  const c=b.raw?S.pr.blocks.find(x=>x.raw===b.raw):{raw:0,vals:S.pr.inVals,main:3};if(!c?.vals||b.raw&&c.id!==b.id)return; // the block was replaced meanwhile
  mark(b.raw+':'+i);const p=mdl(b).params[i],w=like(c.vals[i],v);put(c,i,w,pretty(p.key));b.vals[i]=w}
/** Set one knob here and on the pedal. With “Only this snapshot” on, the others first get to keep what they have. */
function put(c,i,w,name){S.lastGo=null;const k=keyOf(c.raw,i),P=S.pr.par;if(c.raw&&S.only&&!P[k]&&!sameVal(c.vals[i],w)&&canVary(S.pr,c.raw,i)){P[k]=S.pr.snaps.map(()=>c.vals[i]);vary(k)}c.vals[i]=w;if(c.raw&&P[k])P[k][S.pr.snap]=w;strips.get(k)?.();send(c,i,w,name)}
const toVary=new Set();
function vary(k){toVary.add(k);if(toVary.size>1)return;inLine(async()=>{await ready();const ks=[...toVary].filter(k=>S.pr?.par[k]);if(!S.pd||!ks.length){toVary.clear();return}
  const st={...snapState(S.pr),assign:ks};toVary.clear();if(!await go(st)&&S.pd){S.undo.pop();S.need=true;later(900);btns()}})}
function send(b,i,w,name){const k=b.raw+':'+i;recent.set(k,performance.now());pend.set(k,{raw:b.raw,i,main:b.main,w,name});S.dirty=true;btns();pump()}
async function pump(){if(pumping)return;pumping=true;while(pend.size&&S.pd){if(S.applying){await sleep(10);continue} // never in the middle of a walk through the snapshots
const[k,c]=pend.entries().next().value;pend.delete(k);try{const x=c.i>=c.main;await S.pd.param(c.raw,x?c.i-c.main:c.i,c.w,x);recent.set(k,performance.now())}catch(e){if(S.pd){fail(Error(c.name+' was not changed: '+e.message));S.need=true;later()}}}pumping=false}
/** Before changing anything: finish what is being sent, and hear what feet and hands just did on the pedal. */
const ready=async()=>{await settle();if(S.pd&&!S.busy)try{for(const e of await S.pd.poll())onEvent(e)}catch(e){if(e instanceof Gone)throw e}};
const settle=async()=>{while(S.pd&&!S.applying&&(pumping||pend.size))await sleep(15)};
const blk=raw=>S.pr?.blocks.find(x=>x.raw===raw);
const toggle=b=>inLine(async()=>{await ready();const c=blk(b.raw);if(!S.pd||!c||c.empty)return;mark();S.lastGo=null;const on=!c.on,put=x=>{c.on=x;if(S.pr.snaps[S.pr.snap])S.pr.snaps[S.pr.snap].on[c.raw]=x};put(on);S.dirty=true;draw();btns();try{await S.pd.bypass(c.raw,on)}catch(e){if(!S.pd)return;put(!on);S.undo.pop();fail(e);draw();btns()}});
async function setModel(b,m){S.sel=b.raw;const only=S.only,r=await change(pr=>{const t=snapState(pr),x=t.blocks.find(k=>k.raw===b.raw),was=x.empty;dropKeys(t,b.raw);Object.assign(x,{empty:false,id:m.id,main:m.main,on:was?true:x.on,vals:m.params.map(p=>wire(p,p.def??p.min??0))});if(was)t.snaps.forEach((s,i)=>s[b.raw]=!only||i===t.snap);return t});
  if(r)say(m.name+' loaded','ok');else if(r===false&&S.pd&&S.putBack)say('Could not load '+m.name+', so your sound was put back. The preset may be out of processing power.','bad');if(S.pr)render()}
function goSnap(i){if(S.busy||!S.pr?.snaps[i])return;S.want=i;return inLine(async()=>{if(S.want!==i||!S.pd)return;await settle();S.quiet=performance.now()+500;try{S.hopAt=performance.now();await S.pd.snapshot(i);localSnap(i);draw()}catch(e){if(S.pd){fail(e);S.need=true;later()}}})}
async function leaveOk(){if(!S.dirty)return true;return await ask('Leave without saving?','Changes to “'+S.act.name+'” have not been saved.',[['Stay',false],['Leave without saving',true,1]])===true}
async function openPreset(setlist,slot){if(!S.pd||S.busy||!await leaveOk())return;await work('Loading preset',async step=>{step(.3,slotName(slot));const a=await S.pd.load(setlist,slot);step(.6,'Reading the sound');await refresh(a);newPreset()});render()}
const wasUsed=n=>n&&!/^new preset$/i.test(n);
/** Keep the sound stored in a slot. Answers false if it could not be kept. */
async function keepCopy(slot,why){const b=await S.pd.stored(1,slot);if(!b)return false;const L=store.get('copies')||[];L.unshift({name:S.names.user[slot],slot,when:Date.now(),why,data:b64(b)});return store.set('copies',L.slice(0,40))||store.set('copies',L.slice(0,8))}
const risky=names=>ask('No safety copy',['A copy of '+names.join(', ')+' could not be kept. If you go on, what is there now is gone for good.'],[['Cancel',null,1],['Replace anyway',1]]);
async function save(){
  if(!S.pd||!S.act||S.busy)return;
  if(S.alt){const w=await ask('Which one do you want to save?','You are hearing the original. Your changes are set aside.',[['Cancel',null],['The original','o'],['My changes','m',1]]);if(!w)return;if(w==='m')await compare()}
  await inLine(settle);if(!S.pd||S.busy)return;const at={...S.act},N=S.names.user,blank=N.findIndex(n=>!wasUsed(n)),own=at.setlist===1&&!(S.suggest&&blank>=0&&wasUsed(N[at.slot])&&N[at.slot]!==S.suggest),first=own?at.slot:Math.max(0,blank);
  const sel=el('select',{id:'ss'},...N.map((n,i)=>el('option',{value:i,selected:i===first},slotName(i)+'  '+n))),nm=el('input',{id:'sn',maxlength:16,value:S.suggest||at.name}),note=el('p',{style:'margin-top:12px'}),tell=()=>{const n=N[+sel.value];note.textContent=wasUsed(n)?'This replaces “'+n+'”. A safety copy of its sound is kept in the Tones tab.':'This slot is empty, so nothing is replaced.'};sel.onchange=tell;tell();
  const r=await ask('Save to your POD Go',[el('label',{for:'sn'},'Name'),nm,el('label',{for:'ss'},'Slot'),sel,note],[['Cancel',null],['Save',()=>{const n=nm.value.replace(/[^\x20-\x7e]/g,'').trim();if(!wasUsed(n)){note.textContent='Give it a name of its own. “New Preset” marks an empty slot.';nm.focus();return}return{slot:+sel.value,n}},1]]);
  if(!r||!S.pd)return;
  if(wasUsed(N[r.slot])){const k=await work('Keeping a copy of '+slotName(r.slot),()=>keepCopy(r.slot,'replaced'));if(k===undefined)return;if(!k&&!await risky(['“'+N[r.slot]+'”']))return}
  const ok=await work('Saving',async step=>{step(.3,'Checking the pedal');const a=await S.pd.active();if(elsewhere(a)){seen.load=a;later(40);throw Error('The pedal moved to “'+a.name+'” in the meantime, so nothing was saved.')}
    step(.6,'Saving');await S.pd.save(r.slot,r.n);await sleep(300);step(.8,'Checking');S.names.user=await S.pd.names(1);if(S.names.user[r.slot]!==r.n)throw Error('The pedal did not show the new name in '+slotName(r.slot)+'. Check it before you rely on it.');await refresh();return true});
  if(ok){S.dirty=false;S.suggest=null;fresh_();say('Saved to '+slotName(r.slot),'ok')}render()}
/** Snapshot edits that vanish on every switch mean one setting on the pedal. */
const discards=bad=>bad.filter(x=>/ (on\/off|value) in /.test(x)).length>2?' Most per-snapshot settings did not stick. On the pedal, open Global Settings, then Preferences, set Snapshot Edits to Recall, and load it again.':'';
async function useTone(t,raw){if(!raw)t=fitTone(t,pref.pickup,pref.out);
  if(!S.pd){await ask('Connect your pedal first','Or start practice mode to look around.',[['OK',1,1]]);return}if(!await leaveOk()||!S.pd)return;
  const plan=planTone(t,S.pr),home={...S.act};let to=null;
  if(plan.missing.length||plan.extra.length){const blank=S.names.user.findIndex(n=>!wasUsed(n));if(blank>=0&&blank!==S.act.slot){if(!await ask('Start from a blank preset?','“'+S.act.name+'” is laid out differently from this tone. Starting from the blank slot '+slotName(blank)+' works best. Nothing is saved yet.',[['Cancel',null],['Use blank slot',1,1]]))return;to=blank}}
  const res=await work('Loading '+t.name,async step=>{
    try{if(to!=null)await refresh(await S.pd.load(1,to));const r=await applyTone(S.pd,t,S.pr,step);await refresh(S.act);r.bad=checkTone(t,r.plan,S.pr);return r}
    catch(e){if(!S.pd||e instanceof Gone)throw e;step(1,'Putting your preset back');let back=false;try{await refresh(await S.pd.load(home.setlist,home.slot));newPreset();back=true}catch(x){log(x.message)}throw Error(e.message+(back?' “'+home.name+'” was put back.':' Open your preset again before you play.'))}});
  if(!res){render();return}
  newPreset();S.dirty=true;S.suggest=t.name.slice(0,16);S.view='coach';render();const bpm=S.pr.tempo=t.tempo;if(S.demo)S.pd.link.dev.ed.tempo=bpm;else Midi.tempo(bpm).catch(e=>log(e.message));draw();
  const issues=[...new Set([...res.bad,...res.notes])],hint=discards(res.bad);
  if(issues.length)await ask('Loaded, with differences','The pedal did not accept everything: '+issues.slice(0,8).join(', ')+(issues.length>8?' and '+(issues.length-8)+' more':'')+'.'+hint,[['OK',1,1]]);
  say(t.name+' is playing now at '+Math.round(t.tempo)+' BPM. Save it if you like it.',issues.length?'':'ok')}
async function backup(){const lost=[],all=await work('Backing up your presets',async step=>{const out=[],N=S.names.user;for(let i=0;i<N.length;i++){step(i/N.length,slotName(i)+' '+N[i]);if(!wasUsed(N[i]))continue;let b=null;try{b=await S.pd.stored(1,i)}catch(e){if(e instanceof Gone)throw e}if(b)out.push({slot:i,name:N[i],data:b64(b)});else lost.push(slotName(i)+' '+N[i])}return out});
  if(!all)return;download('POD Go backup '+new Date().toLocaleDateString('en-CA')+'.json',JSON.stringify({type:'tone-bench-backup',made:new Date().toISOString(),presets:all}));
  if(lost.length){await ask('The backup is missing '+lost.length+(lost.length===1?' preset':' presets'),['The other '+all.length+' are in your Downloads folder. These could not be read: '+lost.join(', ')+'. Press Back up to try again.'],[['OK',1,1]]);return}say(all.length+' presets backed up to your Downloads folder','ok')}
/* ---- Claude ---- */
function describe(){const p=S.pr;return'My POD Go preset "'+S.act.name+'", '+p.tempo+' BPM, snapshot '+(p.snap+1)+' ('+(p.snaps[p.snap]?.name||'')+')\n'+p.blocks.map(b=>{if(b.empty)return'block '+b.raw+': empty';const m=mdl(b);if(!m)return'block '+b.raw+': unknown';return'block '+b.raw+': '+m.name+' ('+(KIND[m.cat]||m.cat)+', '+(b.on?'on':'off')+') '+m.params.slice(0,b.vals.length).map((q,i)=>q.key+'='+(b.vals[i]instanceof Flt?+b.vals[i].v.toFixed(4):b.vals[i])+' ['+show(q,b.vals[i])+']').join(', ')}).join('\n')+(Object.keys(p.par).length?'\n\nDifferent per snapshot ('+p.snaps.map(s=>s.name).join(', ')+'):\n'+Object.entries(p.par).map(([k,v])=>{const[r,i]=unKey(k);return'block '+r+' '+modelOf(blk(r))?.params[i]?.key+' = ['+v.map(x=>x==null?'?':x instanceof Flt?+x.v.toFixed(4):x).join(', ')+']'}).join('\n'):'')+'\n\nReply with changes as JSON like {"changes":[{"block":6,"param":"Drive","value":0.45},{"block":3,"model":"Minotaur"},{"block":9,"on":false},{"block":4,"param":"Gain","values":[0.3,0.4,0.6,0.2]}]}. "values" gives a knob its own value in each of the four snapshots. Use the raw values, not the ones in brackets.'}
async function claude(){
  const ta=el('textarea',{'aria-label':'Changes from Claude',placeholder:'{"changes":[...]}'}),c=el('button',{onclick:async()=>{const t=describe();try{await navigator.clipboard.writeText(t);c.textContent='Copied'}catch{ta.value=t;ta.select()}}},'Copy my sound');
  const r=await ask('Claude changes',['1. Copy your sound and paste it to Claude with what you want changed, such as “less harsh, more sustain”.',c,el('p',{style:'margin-top:14px'},'2. Paste Claude’s answer here.'),ta],[['Cancel',null],['Apply',()=>ta.value.trim()||undefined,1]]);if(!r)return;
  let d;try{d=JSON.parse(r.slice(r.indexOf('{'),r.lastIndexOf('}')+1))}catch{fail(Error('That was not readable. Paste only the part from { to }.'));return}
  if(d.data?.tone){try{await useTone(toneFromPgp(d),true)}catch(e){fail(e)}return}
  if(!Array.isArray(d.changes)){fail(Error('No list of changes was found in that text.'));return}
  const bad=[],each=[];let n=0;
  await work('Applying changes',async step=>{mark();for(const[i,ch]of d.changes.entries()){step(i/d.changes.length,'Change '+(i+1));const b=blk(ch?.block);
    try{if(!b)throw 0;
      if(ch.model){const m=[...MODELS.values()].find(m=>(m.name===ch.model||m.sym===ch.model)&&(b.empty?m.group==='Effect':m.group===mdl(b).group));if(!m)throw 0;await S.pd.model(b.raw,m.id);await sleep(120);await refresh(S.act);n++;continue}
      if(b.empty)throw 0;
      if('on'in ch){await S.pd.bypass(b.raw,!!ch.on);n++;continue}
      const m=mdl(b),k=m.params.findIndex(p=>p.key===ch.param||pretty(p.key)===ch.param),p=m.params[k];if(Array.isArray(ch.values)){if(k<0||ch.values.length!==4||!canVary(S.pr,b.raw,k)||!ch.values.every(x=>p.vt===2?typeof x==='boolean':Number.isFinite(x)&&x>=p.min&&x<=p.max))throw 0;each.push([keyOf(b.raw,k),ch.values.map(x=>like(b.vals[k],x))]);n++;continue}if(k<0||typeof ch.value!=='boolean'&&!Number.isFinite(ch.value)||typeof ch.value==='number'&&p.vt!==2&&(ch.value<p.min||ch.value>p.max))throw 0;
      const o=b.vals[k],w=typeof o==='boolean'?!!ch.value:o instanceof Flt?new Flt(+ch.value):Math.round(ch.value),x=k>=b.main;await S.pd.param(b.raw,x?k-b.main:k,w,x);n++}
    catch(e){if(e instanceof Gone)throw e;bad.push('#'+(i+1)+' '+(ch?.param||ch?.model||'on/off'))}}if(!n)S.undo.pop();await refresh(S.act);if(each.length){const t=snapState(S.pr);for(const[k,v]of each){const[r,i]=unKey(k);t.par[k]=v;t.blocks.find(x=>x.raw===r).vals[i]=v[t.snap]}await applyState(S.pd,S.pr,t);await refresh(S.act)}});
  if(n)S.dirty=true;render();say(n+' of '+d.changes.length+' changes applied'+(bad.length?'. Skipped: '+bad.join(', '):''),bad.length?'bad':'ok')}
function loadFile(f){f.text().then(async t=>{const d=JSON.parse(t);if(d.type==='tone-bench-pedal'){const p=revivePedal(d.pedal);mine=[p,...mine.filter(x=>x.id!==p.id)];keepMine();if(S.pr){S.view='pedals';draw()}say(p.name+' added to your pedals','ok');return}if(d.type==='tone-bench-backup'){S.bk=d.presets;S.tab='tones';drawList();say(d.presets.length+' presets from your backup are in the Tones tab','ok');return}const tn=toneFromPgp(d);tn.pickup='any';tn.file=true;const same=tones.findIndex(t=>t.file&&t.name===tn.name);if(same>=0)tones.splice(same,1);tones.unshift(tn);S.tab='tones';drawList();await useTone(tn,true)}).catch(e=>fail(Error('Could not open that file: '+e.message)))}

/* ---- drawing ---- */
function btns(){const on=!!S.pr;$('#bSave').disabled=$('#bClaude').disabled=$('#bBackup').disabled=!on;$('#bSave').className=S.dirty?'main':'';$('#bUndo').disabled=!on||!S.undo.length;$('#bRedo').disabled=!on||!S.redo.length;$('#bAB').disabled=!on||!S.base||(!S.undo.length&&!S.alt);$('#bAB').textContent=S.alt?'Back to my changes':'Hear original';$('#bAB').classList.toggle('on',!!S.alt);$('#bTalk').disabled=!on;$('#bStage').disabled=!S.pd||!songs.length||liveSlot(songs[0])==null;$('#bConn').textContent=S.pd?'Disconnect':'Connect pedal';$('#bConn').className=S.pd?'':'main'}
const noteOf=t=>t.file?null:NOTE[t.name];
function render(){btns();drawList();draw()}
function drawList(){const L=$('#list'),q=$('#q').value.toLowerCase();document.querySelectorAll('[data-t]').forEach(b=>b.setAttribute('aria-selected',b.dataset.t===S.tab));
  $('.search').hidden=S.tab==='tones'||S.tab==='songs';if(S.tab==='songs'){drawSongs(L);return}
  if(S.tab==='tones'){const card=(h,p,a,t)=>el('div',{class:'tone'},el('h3',{},h),el('p',{},p),el('button',{onclick:a},t));
    const back=(c,w)=>card(c.name,w,()=>{try{useTone(toneFromPreset(readPreset(unb64(c.data)),c.name),true)}catch(e){fail(e)}},'Bring back');
    const cp=store.get('copies')||[];
    const seg=(k,o)=>el('select',{'aria-label':k==='pickup'?'Pickup':'Playing through',onchange:e=>setPref(k,e.target.value)},...o.map(([v,t])=>el('option',{value:v,selected:pref[k]===v},t)));
    const styles=['All',...new Set(tones.map(t=>noteOf(t)?.[1]).filter(Boolean))];
    const list=tones.filter(t=>S.style==='All'||noteOf(t)?.[1]===S.style).sort((a,b)=>pref.pickup==='any'?0:(b.pickup===pref.pickup)-(a.pickup===pref.pickup));
    L.replaceChildren(...[el('div',{class:'fit'},el('span',{},'Fit tones to'),seg('pickup',[['any','Any pickup'],['hb','Bridge humbucker'],['ml','ML neck']]),seg('out',[['pa','PA'],['phones','Headphones']])),el('div',{class:'chips'},...styles.map(x=>el('button',{class:S.style===x?'on':'',onclick:()=>{S.style=x;drawList()}},x))),
      ...list.map(t=>el('div',{class:'tone'},el('h3',{},t.name),el('p',{},noteOf(t)?noteOf(t)[2]+'. '+PUN[t.pickup]+', '+Math.round(t.tempo)+' BPM.':'From a tone file'),el('button',{onclick:()=>useTone(t)},'Load on pedal'))),el('button',{class:'wide',onclick:()=>$('#file').click()},'Open a tone file'),(S.bk||cp).length?el('p',{class:'dim pad'},'Saved sounds from your pedal. Bringing one back restores its effects, knobs, snapshots and footswitches. Custom footswitch names and colours are not kept.'):null,...(S.bk||[]).map(c=>back(c,'From your backup, slot '+slotName(c.slot))),...cp.map(c=>back(c,'Safety copy of '+slotName(c.slot)+', '+new Date(c.when).toLocaleDateString()))].filter(Boolean));return}
  const names=S.names[S.tab],sl=S.tab==='user'?1:0;
  L.replaceChildren(...(names.length?names.map((n,i)=>!q||n.toLowerCase().includes(q)||slotName(i).toLowerCase().includes(q)?el('button',{class:'row'+(S.act&&S.act.setlist===sl&&S.act.slot===i?' on':''),onclick:()=>openPreset(sl,i)},el('b',{},slotName(i)),el('span',{},n)):null).filter(Boolean):[el('p',{style:'color:var(--dim);padding:0 9px'},'Your presets appear here once the pedal is connected.')]))}
const mdl=b=>b.m?b.m:b.raw===0?INPUT:MODELS.get(b.id);
function dial(b,i){const m=mdl(b),p=m.params[i],lo=+p.min,hi=+p.max,log_=/frequency|cut/i.test(Object.keys(CATALOG.c).find(k=>CATALOG.c[k]===p.ctl)||'')&&lo>0;
  const to=v=>log_?Math.log(v/lo)/Math.log(hi/lo):(v-lo)/(hi-lo),fr=f=>log_?lo*(hi/lo)**f:lo+f*(hi-lo);const int=!(b.vals[i]instanceof Flt);
  const g=sv('svg',{viewBox:'0 0 66 66',class:'dial',tabindex:0,role:'slider','aria-label':pretty(p.key),'aria-valuemin':lo,'aria-valuemax':hi}),val=el('div',{class:'v'});
  const pt=(f,r)=>{const a=(135+270*f)*Math.PI/180;return[33+r*Math.cos(a),33+r*Math.sin(a)]},arc=f=>{const[a,b_]=pt(0,29),[c,d]=pt(f,29);return`M${a} ${b_}A29 29 0 ${270*f>180?1:0} 1 ${c} ${d}`};
  const tr=sv('path',{d:arc(1),fill:'none',stroke:'#3d4247','stroke-width':4,'stroke-linecap':'round'}),ac=sv('path',{fill:'none',stroke:m.col||COL[m.cat]||'#f2b33d','stroke-width':4,'stroke-linecap':'round'}),ca=sv('circle',{cx:33,cy:33,r:21,fill:'#34393e'}),nd=sv('line',{stroke:'#f0ede6','stroke-width':3,'stroke-linecap':'round'});g.append(tr,ac,ca,nd);
  const paint=()=>{const v=num(b.vals[i]),f=Math.min(1,Math.max(0,to(v)));ac.setAttribute('d',arc(Math.max(f,.001)));const[x,y]=pt(f,9),[X,Y]=pt(f,18);nd.setAttribute('x1',x);nd.setAttribute('y1',y);nd.setAttribute('x2',X);nd.setAttribute('y2',Y);val.textContent=show(p,v);g.setAttribute('aria-valuenow',v);g.setAttribute('aria-valuetext',val.textContent)};
  const set=f=>{f=Math.min(1,Math.max(0,f));const v=int?Math.round(fr(f)):fr(f);if(v===num(b.vals[i]))return;setParam(b,i,v);paint()};let st=null;
  g.onpointerdown=e=>{g.setPointerCapture(e.pointerId);st={y:e.clientY,x:e.clientX,f:to(num(b.vals[i])),go:e.pointerType!=='touch'};S.drag=true;g.focus({preventScroll:true})};
  g.onpointermove=e=>{if(!st)return;const dx=e.clientX-st.x;if(!st.go){if(Math.abs(dx)<7)return;st.go=true;st.x=e.clientX;return} // a finger slides sideways, so up and down can scroll the page
    set(st.f+((e.pointerType==='touch'?0:st.y-e.clientY)+dx)/(e.shiftKey?900:190))};g.onpointerup=g.onpointercancel=()=>st=null;
  g.ondblclick=()=>{if(p.def!=null){setParam(b,i,p.def);paint()}};
  const nudge=d=>set(to(num(b.vals[i]))+(int?d*Math.max(1/(hi-lo),.0001):d*.01));
  g.addEventListener('wheel',e=>{if(document.activeElement!==g)return;e.preventDefault();nudge(e.deltaY<0?1:-1)},{passive:false});
  g.onkeydown=e=>{const k={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1,PageUp:10,PageDown:-10}[e.key];if(k){e.preventDefault();nudge(k)}};
  paint();return el('div',{class:'k'},el('span',{class:'n'},pretty(p.key)),g,val)}
function control(b,i){const p=mdl(b).params[i],v=b.vals[i];
  if(typeof v==='boolean'){const x=el('button',{class:'tg'+(v?' on':''),'aria-pressed':String(v)},show(p,v));x.onclick=()=>{setParam(b,i,!b.vals[i]);const n=b.vals[i];x.textContent=show(p,n);x.className='tg'+(n?' on':'');x.setAttribute('aria-pressed',String(n))};return el('div',{class:'k'},el('span',{class:'n'},pretty(p.key)),x)}
  if(!(v instanceof Flt)&&p.ctl?.l){const id='p'+i,base=+p.min||0;return el('div',{class:'k'},el('label',{for:id},pretty(p.key)),el('select',{id,onchange:e=>setParam(b,i,+e.target.value)},...p.ctl.l.map((t,j)=>el('option',{value:j+base,selected:j+base===v},t))))}
  return dial(b,i)}
const strips=new Map(),unify=k=>change(pr=>{const t=snapState(pr);if(!t.par[k])return null;delete t.par[k];return t}).then(r=>r&&say('That knob is the same in all four snapshots again.','ok'));
/** A knob, and under it four little bars if it differs between snapshots. */
function knob(b,i){const c=control(b,i),k=keyOf(b.raw,i);if(!b.raw||!S.pr.par[k])return c;const p=mdl(b).params[i],lo=+p.min,hi=+p.max,bar=el('button',{class:'vs',title:'Different in each snapshot. Press to make it the same everywhere.'}),paint=()=>{const v=S.pr.par[k];if(!v)return;bar.replaceChildren(...v.map((x,s)=>el('i',{class:s===S.pr.snap?'on':'',style:'--l:'+LIGHTS[S.pr.snaps[s].color||0][1]+';height:'+Math.round(4+16*Math.min(1,Math.max(0,((Number(num(x))||0)-(lo||0))/((hi||1)-(lo||0)))))+'px'})));bar.setAttribute('aria-label',pretty(p.key)+' differs by snapshot: '+v.map((x,s)=>snapName(s)+' '+(x==null?'not set':show(p,x))).join(', ')+'. Press to make it the same everywhere.')};
  bar.onclick=async()=>{if(await ask('Same in all four?',mdl(b).name+' '+pretty(p.key)+' will be '+show(p,S.pr.par[k][S.pr.snap])+' in every snapshot, as it is in '+snapName(S.pr.snap)+' now.',[['Keep them different',null],['Same in all',1,1]]))unify(k)};paint();strips.set(k,paint);c.append(bar);return c}
const release=e=>{if(!S.drag||e.type==='blur'&&e.target!==window)return;S.drag=false;if(S.late){S.late=false;setTimeout(draw)}};for(const k of['pointerup','pointercancel','blur'])addEventListener(k,release,true);
/** Remember what is being typed, ticked, opened or focused, and put it back after the page is redrawn. */
function hold(M){const a=document.activeElement,path=[],kept={},on=a&&a!==M&&M.contains(a);if(on)for(let n=a;n!==M;n=n.parentNode)path.unshift([...n.parentNode.children].indexOf(n));
  for(const e of M.querySelectorAll('[data-k]'))kept[e.dataset.k]=e.type==='checkbox'?e.checked:e.tagName==='DETAILS'?e.open:e.value;const at=on&&a.tagName==='INPUT'&&a.type==='text'?[a.selectionStart,a.selectionEnd]:null;
  return()=>{for(const e of M.querySelectorAll('[data-k]')){const k=e.dataset.k;if(!(k in kept)||k==='bpm'&&!(on&&a.dataset.k==='bpm'))continue;if(e.type==='checkbox')e.checked=kept[k];else if(e.tagName==='DETAILS')e.open=kept[k];else e.value=kept[k]}
    if(!on)return;let n=M;for(const i of path)n=n?.children[i];if(n&&n.tagName===a.tagName&&n.classList[0]===a.classList[0]){n.focus({preventScroll:true});if(at)n.setSelectionRange(...at)}}}
const DEEP=new Set(['Sag','Hum','Ripple','Bias','BiasX','@trails','Headroom','Scale','SyncSelect2','TempoSync2']);
function draw(){if(S.drag&&S.pr){S.late=true;return}strips.clear();const M=$('#main');
  if(!S.pr){M.replaceChildren(el('div',{class:'hello'},el('h2',{},PHONE?'Shape your POD Go from your phone':'Shape your POD Go from your computer'),el('p',{},'Turn amp and effect knobs on screen and hear them right away. Load the tones Claude built for you, then save the ones you like.'),
    el('div',{class:'go'},el('button',{class:'main',onclick:()=>connect()},'Connect pedal'),el('button',{onclick:()=>connect(true)},'Try it without a pedal')),
    el('ol',{},el('li',{},PHONE?'Connect the POD Go to this phone with a USB-C adapter and switch it on.':'Plug the POD Go into this computer by USB and switch it on.'),el('li',{},'Close POD Go Edit and any recording software.'),el('li',{},'Press Connect pedal and pick POD Go from the list.')),
    el('details',{},el('summary',{},'Pedal not in the list?'),el('p',{},'Windows needs Line 6’s POD Go driver. It comes with POD Go Edit, so if that has ever been installed here you already have it. Otherwise get it from line6.com/software, restart the pedal and try again. Also try another USB cable: some only charge.'))),foot());return}
  const p=S.pr,b=p.blocks.find(x=>x.raw===S.sel),left=M.querySelector('.chain')?.scrollLeft||0;
  const chain=el('div',{class:'chain'},...p.blocks.map(x=>{
    if(x.empty)return el('button',{class:'blk empty','aria-label':'Add an effect',onclick:()=>pick(x)},'+ Add');
    const m=MODELS.get(x.id),c='--c:'+(COL[m?.cat]||'#8a8f94');
    return el('div',{class:'wrap',style:c},el('button',{class:'blk'+(x.on?'':' off')+(x.raw===S.sel?' sel':''),style:c,onclick:()=>{S.sel=x.raw;S.view='knobs';draw();S.pd.focus(x.raw).catch(e=>log(e.message))}},el('small',{},x.looper?'Looper':KIND[m?.cat]||m?.cat||'Block'),el('strong',{},m?.name||'Looper')),el('button',{class:'sw','aria-pressed':String(x.on),'aria-label':(m?.name||'Block')+(x.on?' is on':' is off'),onclick:()=>toggle(x)},el('i',{class:'led'+(x.on?' on':'')}),x.on?'On':'Off'))}));
  const kids=[el('div',{class:'top'},el('div',{},el('h2',{},S.act.name),el('p',{},(S.act.setlist===1?'User ':'Factory ')+slotName(S.act.slot)+(S.dirty?', not saved':''))),el('div',{class:'tp'},el('label',{for:'bpm'},'BPM'),el('input',{id:'bpm','data-k':'bpm',type:'number',min:40,max:240,value:Math.round(p.tempo),onchange:e=>setTempo(+e.target.value)}),el('button',{onclick:()=>S.demo?say('The tuner needs a real pedal.'):Midi.tuner().then(()=>say('Tuner switched on the pedal')).catch(fail)},'Tuner'),el('button',{onclick:()=>{download(S.act.name.replace(/[^\w .-]/g,'_')+'.pgp',JSON.stringify(toPgp(S.pr,S.act.name,TONES[0]),null,1));say('Tone file saved to your Downloads folder','ok')}},'Export'))),
    el('div',{class:'snaps'},...p.snaps.map((s,i)=>el('button',{class:i===p.snap?'on':'','aria-pressed':String(i===p.snap),style:'--l:'+LIGHTS[s.color||0][1],onclick:()=>goSnap(i)},el('i',{class:'lt'}),s.name||'Snapshot '+(i+1))),el('button',{class:'sed',onclick:editSnaps},'Names and lights')),
    el('div',{class:'scope',role:'group','aria-label':'Which snapshots changes go to'},el('span',{},'Changes go to'),el('button',{class:S.only?'':'on','aria-pressed':String(!S.only),onclick:()=>{S.only=false;draw()}},'All snapshots'),el('button',{class:S.only?'on':'','aria-pressed':String(S.only),onclick:()=>{S.only=true;draw()}},'Only '+snapName(p.snap))),chain];
  const finds=inspect(p),warn=finds.filter(f=>f.level>0).length,box=[];
  kids.push(el('div',{class:'vtabs',role:'tablist'},...[['coach','Coach'+(warn?' ('+warn+')':'')],['pedals','Pedals'],['knobs','Knobs'],['snaps','Snapshots'],['listen','Listen']].map(([k,t])=>el('button',{role:'tab','aria-selected':String(S.view===k),onclick:()=>{S.view=k;draw()}},t))));
  if(S.view==='coach')box.push(coachPanel(finds));
  if(S.view==='listen')box.push(listenPanel());
  if(S.view==='pedals')box.push(pedalPanel());
  if(S.view==='snaps')box.push(snapPanel());
  if(S.view==='knobs'){
  if(b&&!b.empty&&MODELS.has(b.id)){const m=mdl(b),idx=b.vals.map((_,i)=>i).filter(i=>m.params[i]),a=idx.filter(i=>!DEEP.has(m.params[i].key)),d=idx.filter(i=>DEEP.has(m.params[i].key));
    box.push(el('section',{class:'edit'},el('div',{class:'hd'},el('h3',{},m.name),PHONE?el('span',{class:'dim'},'Slide a knob sideways to turn it'):null,b.looper?null:el('button',{onclick:()=>pick(b)},'Change model'),...(m.group==='Effect'&&!b.looper?[el('button',{onclick:()=>move(b,-1),disabled:!near(b,-1)},'Move earlier'),el('button',{onclick:()=>move(b,1),disabled:!near(b,1)},'Move later'),el('button',{onclick:()=>remove(b)},'Remove')]:[])),el('div',{class:'knobs'},...a.map(i=>knob(b,i))),d.length?el('details',{open:S.deep,ontoggle:e=>S.deep=e.target.open},el('summary',{},'More settings'),el('div',{class:'knobs'},...d.map(i=>knob(b,i)))):null))}
  if(p.inVals){const g=p.inVals;box.push(el('section',{class:'edit'},el('div',{class:'hd'},el('h3',{},'Noise gate')),el('div',{class:'knobs'},...g.map((_,i)=>control({raw:0,id:0,vals:g,main:3},i)))))}
  }
  kids.push(...box);
  kids.push(foot());const keep=M.scrollTop,back=hold(M);M.replaceChildren(...kids);back();chain.scrollLeft=left;M.scrollTop=keep;drawStage()}
const remove=b=>change(pr=>{const t=snapState(pr);clearSlot(t,b.raw);return t});const clearSlot=(t,r)=>dropKeys(t,r)||delete t.fs[r]&&Object.assign(t.blocks.find(x=>x.raw===r),{empty:true,id:undefined,vals:undefined});
function pick(b){const g=b.empty?'Effect':mdl(b).group,list=[...MODELS.values()].filter(m=>m.group===g&&!/^Mandatory/.test(m.sub));const box=el('div',{class:'pick'}),s=el('input',{type:'search',placeholder:'Search models','aria-label':'Search models'});let done;
  const fill=()=>{const q=s.value.toLowerCase(),by={};for(const m of list)if(m.name.toLowerCase().includes(q))(by[g==='Amp'||g==='Cab'?m.sub||m.cat:KIND[m.cat]||m.cat]??=[]).push(m);box.replaceChildren(...Object.entries(by).flatMap(([c,ms])=>[el('h4',{},c),...ms.sort((x,y)=>x.name.localeCompare(y.name)).map(m=>el('button',{onclick:()=>{done=m;$('#dlg').close()}},m.name))]))};s.oninput=fill;fill();
  ask(b.empty?'Add an effect':'Change model',[s,box],[['Cancel',null]]).then(()=>{if(done)setModel(b,done)})}
function coachPanel(finds){const q=el('input',{type:'text','data-k':'say','aria-label':'What would you change?',placeholder:'What would you change? Try “less harsh, more sustain”'}),go=()=>{const t=q.value.trim();if(t){q.value='';fixText(t)}};q.onkeydown=e=>{if(e.key==='Enter')go()};const L=S.last;
  return el('section',{class:'edit coach'},el('div',{class:'say'},q,el('button',{class:'main',onclick:go},'Fix it'),el('button',{onclick:()=>talk()},'Talk')),
    el('div',{class:'chips'},...Object.entries(GOALS).map(([k,g])=>el('button',{onclick:()=>fixGoal(k)},g.t))),
    el('div',{class:'str',role:'group','aria-label':'How big a change'},el('span',{},'Size of change'),...[[.5,'Small'],[1,'Normal'],[1.7,'Bold']].map(([v,t])=>el('button',{class:S.str===v?'on':'','aria-pressed':String(S.str===v),onclick:()=>{S.str=v;draw()}},t))),
    L&&L.notes.length?el('div',{class:'did'},el('h4',{},L.title),el('ul',{},...L.notes.map(n=>el('li',{},el('b',{},n.what),' ',n.from?n.from+' to '+n.to:n.to,n.why?el('span',{},n.why):null))),el('div',{class:'go'},el('button',{onclick:undo},'Undo'),L.again?el('button',{onclick:L.again},'More of this'):null)):null,
    el('h4',{},finds.length?'What I would change in this preset':'This preset checks out'),finds.length?el('div',{class:'finds'},...finds.map(f=>el('div',{class:'find l'+f.level},el('div',{},el('strong',{},f.title),el('p',{},f.text)),f.fix?el('button',{onclick:()=>runDraft(pr=>inspect(pr).find(k=>k.title===f.title)?.fix()||{notes:[]},f.title)},f.label):null))):el('p',{class:'dim'},'No problems found with filtering, effects, gate or snapshots. Use the buttons above to shape it by ear.'))}
/* what differs between snapshots */
const tailorNow=()=>runDraft(pr=>tailor(pr),'Tailored to each snapshot',tailorNow,'each');
function snapPanel(){const p=S.pr,ks=Object.keys(p.par).filter(k=>modelOf(blk(unKey(k)[0]))).sort((a,b)=>{const[x,i]=unKey(a),[y,j]=unKey(b);return x-y||i-j}),jobs=p.snaps.map(s=>roleOf(s.name)),L=S.last,JOB={lead:'louder, with more sustain and delay',drive:'a little more drive and less wash',clean:'cleaner and drier, so there is room to build',swell:'bigger and wetter'};
  return el('section',{class:'edit'},el('h4',{style:'margin-top:0'},'Tailor each snapshot'),
    jobs.some(Boolean)?el('ul',{class:'jobs'},...p.snaps.map((s,i)=>el('li',{},el('i',{class:'lt',style:'--l:'+LIGHTS[s.color||0][1]}),el('b',{},snapName(i)),' ',jobs[i]?JOB[jobs[i]]:'left as it is'))):el('p',{},'Give the snapshots names such as VERSE, CHORUS, LEAD and SWELL first, so the program knows what each one is for.'),
    el('div',{class:'go'},el('button',{class:jobs.some(Boolean)?'main':'',disabled:!jobs.some(Boolean),onclick:tailorNow},'Tailor them'),jobs.every(Boolean)?null:el('button',{onclick:editSnaps},'Names and lights')),
    L?.again===tailorNow&&L.notes.length?el('div',{class:'did'},el('h4',{},'What changed'),el('ul',{},...L.notes.map(n=>el('li',{},el('b',{},n.what),' ',n.from?n.from+' to '+n.to:n.to,n.why?el('span',{},n.why):null))),el('div',{class:'go'},el('button',{onclick:undo},'Undo'),el('button',{onclick:tailorNow},'More of this'))):null,
    el('h4',{},'Knobs that differ'),ks.length?el('div',{class:'dif'},el('div',{class:'dr dh'},el('span',{}),...p.snaps.map((s,i)=>el('button',{class:i===p.snap?'on':'',onclick:()=>goSnap(i)},/^snapshot/i.test(s.name)||!s.name?'ABCD'[i]:s.name)),el('span',{})),
      ...ks.map(k=>{const[r,i]=unKey(k),b=blk(r),m=modelOf(b),q=m.params[i];return el('div',{class:'dr'},el('span',{},el('b',{},m.name),' '+pretty(q.key)),...p.par[k].map((v,s)=>el('button',{class:s===p.snap?'on':'','aria-label':m.name+' '+pretty(q.key)+' in '+snapName(s)+', '+(v==null?'not set':show(q,v))+'. Press to change it.',onclick:async()=>{S.sel=r;S.view='knobs';S.only=true;if(s!==S.pr.snap)await goSnap(s);else draw()}},v==null?'?':show(q,s===p.snap?b.vals[i]:v))),el('button',{class:'un',onclick:()=>unify(k)},'Same in all'))})):
      el('p',{class:'dim'},'None yet: every knob is the same in all four snapshots. Choose “Only '+snapName(p.snap)+'” above, then turn a knob, use the Coach or a custom pedal. Or press Tailor them.'),
    ks.length?el('p',{class:'dim'},'Press a value to go there and change it. This needs Snapshot Edits set to Recall on the POD Go (Global Settings, Preferences).'):null)}
/* custom pedals */
let mine=(store.get('pedals')||[]).flatMap(p=>{try{return[revivePedal(p)]}catch{return[]}});const allPeds=()=>[...mine,...PEDALS],keepMine=()=>store.set('pedals',mine)||fail(Error('This browser would not store your pedal.')),blkName=b=>b.empty?'an empty slot':modelOf(b)?.name||'block';
function pedalBox(f){const{ped}=f,fake={raw:-1,m:{name:ped.name,col:'#f0ede6',params:ped.knobs.map(k=>({key:k.name,min:0,max:10,def:k.at,ctl:{s:1,f:[[-1e9,1e9,'%.1f',1]]}}))},vals:f.pos.map(x=>new Flt(x)),turn(i,v){turnPedal(f,i,v)}};
  return el('div',{class:'ped'+(f.on?' lit':''),style:'--p:'+ped.col,role:'group','aria-label':ped.name+' pedal'},el('div',{class:'kn'},...ped.knobs.map((_,i)=>dial(fake,i))),el('h4',{},ped.name),el('div',{class:'st'},el('i',{}),el('button',{class:'foot','aria-pressed':String(f.on),onclick:()=>stomp(f)},f.on?'On':'Off')),
    el('div',{class:'ins',role:'group','aria-label':'Snapshots that use '+ped.name},el('span',{},'On in these snapshots'),...S.pr.snaps.map((s,i)=>el('button',{class:f.snaps[i]?'on':'','aria-pressed':String(f.snaps[i]),onclick:()=>pedalSnap(f,i)},/^snapshot/i.test(s.name)||!s.name?'ABCD'[i]:s.name))),
    el('div',{class:'more'},el('button',{onclick:()=>{S.sel=f.raws[0];S.view='knobs';draw()}},'Look inside'),el('button',{onclick:()=>dropPedal(f)},'Take it out')))}
function turnPedal(f,n,v){const L=f.raws.map(blk);if(L.some((b,j)=>!b||b.empty||modelOf(b)?.sym!==f.ped.parts[j].sym))return;mark('ped'+f.raws[0]+n);f.pos[n]=v;for(const[j,key]of f.ped.knobs[n].map){const b=L[j],i=modelOf(b).params.findIndex(p=>p.key===key),w=pedalVals(f.ped,f.pos,j)[i];if(i<0||i>=b.vals.length)continue;put(b,i,w,f.ped.name+' '+f.ped.knobs[n].name)}}
async function pedalSnap(f,i,to=!f.snaps[i]){if(await change(pr=>{const t=snapState(pr);for(const r of f.raws){if(t.blocks.find(b=>b.raw===r)?.empty!==false&&!modelOf(blk(r)))return null;t.snaps[i][r]=to;if(i===t.snap)t.blocks.find(b=>b.raw===r).on=to}return t}))say(f.ped.name+(to?' on in ':' off in ')+(S.pr.snaps[i].name||'snapshot '+(i+1)),'ok')}
const stomp=(f,to=!f.on)=>pedalSnap(f,S.pr.snap,to);
async function dropPedal(f){if(await change(pr=>{const t=snapState(pr);for(const r of f.raws)clearSlot(t,r);return t}))say(f.ped.name+' taken out. Undo brings it back.','ok')}
async function addPedal(ped){await inLine(settle);if(S.busy||!S.pr)return;if(findPedals(S.pr,[ped]).length){S.view='pedals';draw();say(ped.name+' is already in this preset.');return}
  let picks=[],plan=planPedal(ped,S.pr);if(plan.error){say(plan.error,'bad');return}
  if(plan.gone.length){const note=el('p',{}),sel=ped.parts.map((pt,j)=>el('select',{id:'ps'+j,onchange:()=>{picks=sel.map(s=>+s.value);plan=planPedal(ped,S.pr,picks);tell()}},...plan.slots[j].map(b=>el('option',{value:b.raw,selected:b.raw===plan.chosen[j]},b.empty?'Use the empty slot':'Replace '+blkName(b)))));
    const tell=()=>note.textContent=plan.error||(plan.gone.length?plan.gone.map(blkName).join(' and ')+' will come out of all four snapshots. ':'Nothing is replaced. ')+ped.name+' will be on in '+S.pr.snaps.filter((_,i)=>plan.onIn[i]).map(s=>s.name).join(', ')+'. You can change that after.';tell();
    const ok=await ask('Add '+ped.name+'?',[...ped.parts.flatMap((pt,j)=>[el('label',{for:'ps'+j},ped.parts.length>1?(KIND[BYSYM.get(pt.sym).cat]||BYSYM.get(pt.sym).cat)+' part':'Where it goes'),sel[j]]),note],[['Cancel',null],['Add pedal',()=>plan.error?undefined:1,1]]);if(!ok)return}
  const was=S.act;let gone=null;S.view='pedals';const r=await change(pr=>{if(S.act.slot!==was.slot||S.act.setlist!==was.setlist)return null;const p=planPedal(ped,pr,picks);if(p.error){gone=p.error;return null}return p.t});
  if(r){render();$('#main').querySelector('.ped')?.scrollIntoView({block:'nearest'});say(ped.name+' is in. Play and turn its knobs.','ok')}
  else if(r===false&&S.pd){draw();if(S.putBack)say(ped.name+' did not go in, so your sound was put back. The pedal may be out of processing power. Try a preset with fewer effects.','bad')}
  else if(S.pd)say(gone||'The pedal moved to another preset, so '+ped.name+' was not added.','bad')}
function pedalPanel(){const on=findPedals(S.pr,allPeds()),has=new Set(on.map(f=>f.ped.id)),k=S.mk;
  const shop=ped=>el('div',{style:'--p:'+ped.col},el('div',{class:'tag','aria-hidden':'true'},ped.name),el('p',{},el('strong',{},ped.name),' ',ped.line),ped.good?el('p',{class:'hp'},'Helps with: '+ped.good.toLowerCase()):el('p',{}),el('div',{class:'go'},el('button',{class:has.has(ped.id)?'':'main',disabled:has.has(ped.id),onclick:()=>addPedal(ped)},has.has(ped.id)?'In this preset':'Add to preset'),...(ped.mine?[el('button',{onclick:()=>download(ped.name.replace(/[^\w .-]/g,'_')+'.json',JSON.stringify({type:'tone-bench-pedal',pedal:ped}))},'Save a copy'),el('button',{onclick:async()=>{if(await ask('Delete '+ped.name+'?','It leaves your pedal list. Presets that use it keep their sound.',[['Keep it',null],['Delete',1,1]])){mine=mine.filter(x=>x!==ped);keepMine();draw()}}},'Delete')]:[])));
  return el('section',{class:'edit'},on.length?el('h4',{style:'margin-top:0'},'On this preset'):null,on.length?el('div',{class:'pds'},...on.map(pedalBox)):null,el('h4',{style:on.length?'':'margin-top:0'},'Pedal shop'),el('div',{class:'shop'},...allPeds().map(shop)),makerPanel(k))}
function makerPanel(k){const fx=S.pr.blocks.filter(b=>!b.empty&&!b.looper&&modelOf(b)?.group==='Effect'),amp=S.pr.blocks.find(b=>modelOf(b)?.group==='Amp')?.raw??99;
  const grab_=rs=>rs.map(r=>{const b=S.pr.blocks.find(b=>b.raw===r);return b&&!b.empty?{id:b.id,vals:[...b.vals],pre:r<amp}:null});
  if(k)return el('div',{},el('h4',{},'Making '+k.name),el('div',{class:'mk'},el('p',{class:'dim',style:'margin:0'},'The low end is set. Open Knobs, turn '+k.raws.map(r=>blkName(S.pr.blocks.find(b=>b.raw===r)||{empty:true})).join(' and ')+' to how it should sound at full, then come back here.'),el('div',{class:'go'},el('button',{onclick:()=>{S.sel=k.raws[0];S.view='knobs';draw()}},'Open Knobs'),el('button',{class:'main',onclick:()=>{try{const hi=grab_(k.raws);if(hi.includes(null))throw Error('One of those effects is gone. Start again.');const p=revivePedal(makePedal(k.name,k.knob,k.col,k.low,hi));mine.unshift(p);keepMine();S.mk=null;draw();say(p.name+' is ready. Turn its '+k.knob+' knob.','ok')}catch(e){fail(e)}}},'Set the high end'),el('button',{onclick:()=>{S.mk=null;draw()}},'Cancel'))));
  const nm=el('input',{id:'mkn',type:'text','data-k':'mkn',maxlength:20,placeholder:'Name of your pedal'}),kn=el('input',{id:'mkk',type:'text','data-k':'mkk',maxlength:14,value:'More'}),cb=fx.map(b=>el('input',{type:'checkbox','data-k':'mkc'+b.raw+'-'+b.id,value:b.raw}));
  return el('details',{'data-k':'mk'},el('summary',{},'Make your own pedal'),el('div',{class:'mk'},el('p',{class:'dim',style:'margin:10px 0 0'},'Set one or two effects how they should sound at zero, then at full. One knob will sweep between them.'),el('div',{},el('label',{for:'mkn'},'Pedal name'),nm),el('div',{},el('label',{for:'mkk'},'Knob name'),kn),el('div',{},...fx.map((b,i)=>el('label',{class:'ck'},cb[i],blkName(b)))),fx.length?null:el('p',{class:'dim'},'Add an effect to this preset first.'),el('div',{},el('button',{disabled:!fx.length,onclick:()=>{const raws=cb.filter(c=>c.checked).map(c=>+c.value);if(!nm.value.trim()){say('Give your pedal a name first.','bad');nm.focus();return}if(!raws.length||raws.length>2){say('Tick one or two effects.','bad');return}S.mk={name:nm.value.trim(),knob:kn.value.trim()||'More',raws,low:grab_(raws),col:['#d8c9a3','#a8d48a','#f09a8a','#8fc4ef'][mine.length%4]};draw();say('Low end set. Now dial in the high end.','ok')}},'Set the low end'))))}
/* voice */
const WAKE=/^(?:hey |ok |okay )?(?:pedal|peddle|petal|paddle)s?[ ,.]+/i;let earNote='';
const ears=new Ears({heard(a){hearWords(a)},partial(t){$('#earS').textContent=t},state(quiet){const on=ears.live;$('#ear').hidden=!on;$('#bTalk').classList.toggle('on',on);$('#bTalk').setAttribute('aria-pressed',on);$('#earK').classList.toggle('on',ears.always);$('#earK').setAttribute('aria-pressed',ears.always);$('#earT').textContent=ears.always?'Start with “pedal”':'Listening';if(on)$('#earS').textContent=earNote||(ears.always?'“Pedal, next song” or “pedal, more sustain”':'“Less harsh”, “turn on the delay”, “drive to 6”, “go to lead”');earNote='';if(quiet)say('Nothing was heard. Check which microphone Chrome is using.')},
  fail(e){fail(Error({'not-allowed':'Allow the microphone for this page, then press Talk again.','service-not-allowed':'Voice is turned off in this browser. Use Chrome.','audio-capture':'No microphone was found.',network:'Voice needs an internet connection.'}[e]||'Voice stopped: '+e));$('#ear').hidden=true;$('#bTalk').classList.remove('on')}});
function talk(always=false){try{if(ears.live&&ears.always===always){ears.stop();return}ears.start(always)}catch(e){fail(e)}}
async function hearWords(alts){let list=alts;if(ears.always){list=alts.filter(a=>WAKE.test(a)).map(a=>a.replace(WAKE,''));if(!list.length){$('#earS').textContent='';return}}
  const ctx={peds:allPeds(),pr:S.pr,sel:S.sel,tones,songs};let c=null,t=list[0];for(const a of list){const r=understand(a,ctx);if(r&&r.do!=='unknown'){c=r;t=a;break}c=c||r}
  log('voice: '+t+' > '+(c?c.do:'none'));$('#earS').textContent='“'+t+'”';
  if(!c){say('Heard “'+t+'”, but did not know what to change. Try “less harsh” or “turn on the delay”.');return}if(c.do==='unknown'){say(c.why);return}
  if(c.do==='stop'){ears.stop();return}if(S.busy||$('#dlg').open){say('Finish what is on screen first.');return}
  try{await act(c,t)}catch(e){fail(e)}}
async function act(c,t){if(c.do==='in'){await goSnap(c.i);if(!S.pr)return;const was=S.only;S.only=true;try{await act(c.then,c.rest)}finally{S.only=was;draw()}return}
  if(c.do==='scope'){S.only=c.only;draw();say(c.only?'Changes go to '+snapName(S.pr.snap)+' only':'Changes go to all snapshots','ok')}
  if(c.do==='tailor'){S.view='snaps';await tailorNow()}
  const b=c.raw!=null&&S.pr.blocks.find(x=>x.raw===c.raw);
  if(c.do==='undo'){if(S.undo.length)await undo();else say('There is nothing to undo.')}
  if(c.do==='redo'){if(S.redo.length)await redo();else say('There is nothing to redo.')}
  if(c.do==='compare')await compare();
  if(c.do==='more'){if(S.last?.again)await S.last.again();else say('Ask for a change first, then say “more of this”.')}
  if(c.do==='save'){say('Check the name and slot, then press Save.');save()}
  if(c.do==='tuner'){if(S.demo)say('The tuner needs a real pedal.');else{await Midi.tuner();say('Tuner switched on the pedal')}}
  if(c.do==='tempo'){if(c.v<40||c.v>240)say('Tempo can be 40 to 240.');else{await setTempo(c.v);say('Tempo '+c.v,'ok')}}
  if(c.do==='snap'){await goSnap(c.i);say(S.pr.snaps[c.i].name,'ok')}
  if(c.do==='song'){const i=(S.song??(c.by>0?-1:0))+c.by;if(songs[i])await playSong(i);else say(songs.length?'That is the end of the song list.':'Add songs in the Songs tab first.')}
  if(c.do==='goto')await playSong(c.i);
  if(c.do==='tone')await useTone(tones[c.i]);
  if(c.do==='pedal')await addPedal(allPeds()[c.i]);
  if(c.do==='stomp'){const p=allPeds()[c.i],f=findPedals(S.pr,allPeds()).find(f=>f.ped===p);if(!f)say(p.name+' is not in this preset. Say “add '+p.name+'”.');else await stomp(f,c.on)}
  if(c.do==='coach'){S.view='coach';await fixText(c.text)}
  if(c.do==='toggle'){const n=mdl(b).name;if(b.on!==c.on)await toggle(b);say(n+(c.on?' on':' off'),'ok')}
  if(c.do==='gate'){if(S.pr.inVals){const g={raw:0,id:0,vals:S.pr.inVals,main:3};if(g.vals[0]!==c.on)setParam(g,0,c.on);say('Noise gate '+(c.on?'on':'off'),'ok');draw()}}
  if(c.do==='knob'){const p=mdl(b).params[c.i],lo=+p.min,hi=+p.max,now=num(b.vals[c.i]),sc=p.ctl?.s||1;let v=c.dir?now+(c.dir==='up'?1:-1)*(hi-lo)*.1*S.str:sc===100&&c.v<=10?c.v/10:c.v/sc;if(!Number.isFinite(v)){say('Say a number, such as “drive to 6”.');return}v=Math.min(hi,Math.max(lo,v));setParam(b,c.i,v);S.sel=b.raw;draw();say(mdl(b).name+' '+pretty(p.key)+' '+show(p,b.vals[c.i]),'ok')}}
/* listening */
async function grab(){if(S.demo)throw Error('Listening needs a real pedal connected by USB.');const C={echoCancellation:false,noiseSuppression:false,autoGainControl:false};let st;try{st=await navigator.mediaDevices.getUserMedia({audio:C})}catch{throw Error('Listening needs permission to use the audio input. Allow the microphone for this page and try again.')}
  const ds=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audioinput');S.ins=ds;const want=ds.find(d=>d.deviceId===S.inId)||ds.find(d=>/pod ?go/i.test(d.label));if(!want&&!S.inId)S.inWarn='The POD Go was not found as an audio input, so this used “'+(st.getAudioTracks()[0]?.label||'the default input')+'”.';else S.inWarn=null;
  if(want&&st.getAudioTracks()[0].getSettings().deviceId!==want.deviceId){st.getTracks().forEach(t=>t.stop());st=await navigator.mediaDevices.getUserMedia({audio:{...C,deviceId:{exact:want.deviceId},channelCount:{ideal:2}}})}return st}
async function hearNow(){const o=await work('Listening: play the way you would on stage',async step=>{const st=await grab();try{return{r:await listen(st,10,(v,l)=>step(v,l<-50?'Waiting to hear you play':'Hearing you, level '+l.toFixed(0)+' dB'))}}finally{st.getTracks().forEach(t=>t.stop())}});if(!o)return;if(!o.r){fail(Error('Not enough sound was heard. Check the input below and play for the full 10 seconds.'));draw();return}S.heard=o.r;draw()}
async function hearSnaps(){const cur=S.pr.snap,o=await work('Checking snapshot volumes: keep playing',async step=>{const st=await grab(),out=[];try{for(let i=0;i<4;i++){await S.pd.snapshot(i);await sleep(350);const r=await listen(st,6,v=>step((i+v)/4,(S.pr.snaps[i].name||'Snapshot '+(i+1))+': play the same part'));out.push(r?r.level:null)}return out}finally{st.getTracks().forEach(t=>t.stop());await S.pd?.snapshot(cur)}});if(o){S.levels=o;S.need=true;later();draw()}}
function listenPanel(){const h=S.heard,ref=S.pr&&store.get('ref'),x=h&&hear(h,ref?.bands),lv=S.levels?.filter(v=>v!=null);
  return el('section',{class:'edit'},el('p',{},'Play for 10 seconds and the program measures what comes out of your POD Go, then tells you what to fix. Save a tone you love as the reference, and it will steer other presets towards it.'),
    el('div',{class:'go'},el('button',{class:'main',onclick:hearNow},'Listen to me play'),el('button',{onclick:hearSnaps},'Compare snapshot volumes'),h?el('button',{onclick:()=>{store.set('ref',{name:S.act.name,bands:h.bands});draw();say('“'+S.act.name+'” is now your reference','ok')}},'Use as reference'):null,ref?el('button',{onclick:()=>{store.set('ref',null);draw()}},'Clear reference'):null),
    S.inWarn?el('p',{class:'warn'},S.inWarn):null,S.ins?.length>1?el('label',{},'Audio input',el('select',{onchange:e=>S.inId=e.target.value},...S.ins.map(d=>el('option',{value:d.deviceId,selected:d.deviceId===S.inId||(!S.inId&&/pod ?go/i.test(d.label))},d.label||'Input')))):null,
    h?el('div',{class:'bands'},...BANDS.map(([n],i)=>{const d=x.diff[i],w=Math.min(50,Math.abs(d)*3.3);return el('div',{},el('span',{},n),el('i',{class:'bar'},el('b',{style:(d<0?'right:50%':'left:50%')+';width:'+w+'%'})),el('span',{},(d>0?'+':'')+d.toFixed(1)+' dB'))})):null,
    h?el('p',{class:'dim'},'Compared with '+(ref?'your reference, “'+ref.name+'”':'a typical electric guitar in a mix, which is a rough guide')+'.'+(h.peak>-1?' The signal is clipping: turn down Ch Vol or the output.':'')):null,
    h?el('div',{class:'chips'},...(x.goals.length?x.goals.map(g=>el('button',{class:'on',onclick:()=>fixGoal(g)},'Fix: '+GOALS[g].t)):[el('span',{class:'dim'},'The balance is in a healthy range.')])):null,
    lv?.length?el('div',{class:'did'},el('h4',{},'Snapshot volumes'),lv.length>1?el('div',{class:'go',style:'margin-bottom:8px'},el('button',{onclick:()=>{const L=S.levels;runDraft(pr=>balance(pr,L),'Volumes evened out',null,'each').then(()=>{S.levels=null;draw()})}},'Even them out')):null,el('ul',{},...S.levels.map((v,i)=>{const mid=[...lv].sort((a,b)=>a-b)[lv.length>>1],d=v-mid,lead=/lead|solo|soar/i.test(S.pr.snaps[i].name);return el('li',{},el('b',{},S.pr.snaps[i].name),' ',v==null?'not heard':(d>0?'+':'')+d.toFixed(1)+' dB',v==null?null:el('span',{},lead?(d<2?'A lead usually wants about 3 dB more.':'Good lead level.'):Math.abs(d)>2.5?'Noticeably '+(d>0?'louder':'quieter')+' than the rest.':'In line with the rest.'))}))):null)}
/* names and lights shown on the pedal itself */
async function editSnaps(){await inLine(settle);if(!S.pr)return;const rows=S.pr.snaps.map((s,i)=>{const n=el('input',{value:s.name,maxlength:10,'aria-label':'Name of snapshot '+'ABCD'[i]}),c=el('select',{'aria-label':'Light for snapshot '+'ABCD'[i]},...LIGHTS.map(([t],k)=>el('option',{value:k,selected:k===(s.color||0)},t))),d=el('i',{class:'lt'});const p=()=>d.style.setProperty('--l',LIGHTS[+c.value][1]);c.onchange=p;p();return{n,c,p,row:el('div',{class:'nl'},el('b',{},'ABCD'[i]),n,c,d)}});
  const easy=el('button',{onclick:()=>{const nm=rows.map((r,i)=>/^snapshot \d$/i.test(r.n.value)?['CLEAN','DRIVE','LEAD','SWELL'][i]:r.n.value.toUpperCase());roleColors(nm).forEach((c,i)=>{rows[i].n.value=nm[i];rows[i].c.value=c;rows[i].p()})}},'Simplify for me');
  const r=await ask('Names and lights on the pedal',['These show on the POD Go in Snapshot mode. Short names and matching lights are easiest to read from standing height.',easy,el('div',{class:'nls'},...rows.map(r=>r.row)),el('p',{class:'dim'},'Green is clean, yellow is driven, red is lead and blue is swells, so every preset reads the same way.')],[['Cancel',null],['Put on pedal',()=>rows.map(r=>({name:r.n.value.replace(/[^\x20-\x7e]/g,'').trim(),color:+r.c.value})),1]]);
  if(!r)return;const ok=await work('Updating the pedal',async step=>{for(let i=0;i<4;i++){step(i/4,r[i].name);const s=S.pr.snaps[i];if(r[i].name&&r[i].name!==s.name)await S.pd.snapName(i,r[i].name);if(r[i].color!==(s.color||0))await S.pd.snapColor(i,r[i].color)}await sleep(100);await refresh(S.act);S.dirty=true;return true});
  if(ok)say('Names and lights updated. Press Save to keep them.','ok');else if(S.pd){S.need=true;later()}render()}
/* moving effects */
function near(b,dir){const ok=S.pr.blocks.filter(x=>x.empty||(!x.looper&&MODELS.get(x.id)?.group==='Effect')).map(x=>x.raw),i=ok.indexOf(b.raw);return ok[i+dir]}
async function move(b,dir){const to=near(b,dir);if(!to)return;S.sel=to;if(!await change(pr=>{const t=snapState(pr),a=b.raw,x=t.blocks.find(k=>k.raw===a),y=t.blocks.find(k=>k.raw===to);if(x.empty||x.id!==b.id)return null;t.blocks[t.blocks.indexOf(x)]={...y,raw:a};t.blocks[t.blocks.indexOf(y)]={...x,raw:to};for(const s of t.snaps)[s[a],s[to]]=[s[to],s[a]];swapKeys(t,a,to);return t}))S.sel=b.raw;if(S.pr)render()}
async function setTempo(v){if(!(v>=40&&v<=240)){draw();return}const was=S.pr.tempo;S.pr.tempo=v;S.dirty=true;btns();if(S.demo){S.pd.link.dev.ed.tempo=v;draw();return}try{if(await Midi.tempo(v))say('Tempo set to '+v+' BPM','ok')}catch(e){if(S.pr)S.pr.tempo=was;fail(e)}draw()}
/* songs and stage view */
const reSong=fn=>{const cur=songs[S.song];fn();const i=songs.indexOf(cur);S.song=i<0?null:i;keepSongs();drawList();btns()};
function drawSongs(L){const mv=(i,d)=>reSong(()=>{const[x]=songs.splice(i,1);songs.splice(i+d,0,x)});
  L.replaceChildren(...[el('button',{class:'wide',disabled:!S.act||S.act.setlist!==1,onclick:()=>editSong()},'Add a song'),songs.length?el('button',{class:'wide main',disabled:!S.pd,onclick:buildSet},'Put set on pedal'):null,songs.length&&songs.every((g,i)=>g.tone===SET[i]?.[1])?null:el('button',{class:'wide',onclick:loadSet},'Load Jan 2 and 3 set'),...(songs.length?songs.map((g,i)=>el('div',{class:'tone'},el('h3',{},g.title),el('p',{},(liveSlot(g)==null?'Tone: '+g.tone:slotName(liveSlot(g))+' '+(S.names.user[liveSlot(g)]||g.preset||''))+', '+g.bpm+' BPM'),el('div',{class:'mini'},el('button',{disabled:!S.pd,onclick:()=>playSong(i)},'Load'),el('button',{onclick:()=>editSong(i)},'Edit'),el('button',{'aria-label':'Move '+g.title+' up',disabled:!i,onclick:()=>mv(i,-1)},'↑'),el('button',{'aria-label':'Move '+g.title+' down',disabled:i===songs.length-1,onclick:()=>mv(i,1)},'↓')))):[el('p',{class:'dim pad'},'Line up the songs for a service or gig, each with its preset, snapshot and tempo. Then put the set on the pedal so one press moves to the next song, or press Stage for big buttons here.')]),songs.length?el('button',{class:'wide',onclick:sendSongs},'Send list to another device'):null,el('button',{class:'wide',onclick:()=>takeSongs()},'Bring in a list')].filter(Boolean))}
/* ---- the song list on another device ---- */
const copyText=async(t,box)=>{try{await navigator.clipboard.writeText(t);return true}catch{box?.select();try{return document.execCommand('copy')}catch{return false}}};
async function sendSongs(){const link=(location.protocol==='https:'?location.origin+location.pathname:SITE)+'#songs='+await packSongs(songs),box=el('input',{class:'link',type:'text',readonly:true,'aria-label':'Link to this song list',value:link,onfocus:e=>e.target.select()}),n=songs.length+(songs.length===1?' song':' songs');let code=null;
  if(link.length<=1200){const q=qrcode(0,'L');q.addData(link);q.make();const c=q.getModuleCount(),m=4,w=c+2*m;let p='';for(let y=0;y<c;y++)for(let x=0;x<c;x++)if(q.isDark(y,x))p+='M'+(x+m)+' '+(y+m)+'h1v1h-1z';code=sv('svg',{class:'qr',viewBox:'0 0 '+w+' '+w,role:'img','aria-label':'Code to scan with your phone'},sv('rect',{width:w,height:w,fill:'#fff'}),sv('path',{d:p,fill:'#000','shape-rendering':'crispEdges'}))}
  const hint=el('p',{class:'dim'},'The list is inside the link, so anyone you give it to can see it. Sounds are not: those stay on the POD Go.');
  await ask('Send '+n+' to another device',[...(PHONE?['Share the link with yourself, by email for example, and open it on the computer.']:code?['Point your phone’s camera at this code and open the link.',code]:['This list is too long for a code. Send yourself the link and open it on the other device.']),box,hint],
    [['Close',null],...(navigator.share&&PHONE?[['Share link',()=>{navigator.share({title:'Tone Bench songs',url:link}).catch(()=>{})},1]]:[]),['Copy link',()=>{copyText(link,box).then(ok=>hint.textContent=ok?'Link copied.':'Copying did not work here. Press and hold the link to copy it.')},navigator.share&&PHONE?0:1]])}
/** Add the songs in a link to this device. Without a link, ask for one. */
async function takeSongs(text){
  if(text==null){const box=el('input',{id:'sl',class:'link',type:'text',placeholder:'https://…#songs=…',autocomplete:'off'});text=await ask('Bring in a song list',['On the other device, open Songs and press “Send list to another device”. Scan the code with this device’s camera, or paste the link here.',el('label',{for:'sl'},'Link'),box],[['Cancel',null],['Open',()=>box.value.trim()||void box.focus(),1]]);if(!text)return}
  let got;try{got=await songsFrom(text,tones.filter(t=>!t.file).map(t=>t.name))}catch(e){fail(e);return}
  S.tab='songs';$('aside').classList.add('open');drawList();const n=got.length+(got.length===1?' song':' songs'),same=JSON.stringify(got)===JSON.stringify(songs);if(same){say('This device already has that list','ok');return}
  const other=/SamsungBrowser/.test(navigator.userAgent)?el('p',{class:'warn'},'This is Samsung Internet, and the list will only be kept here. If you use Tone Bench in Chrome, press Cancel, copy the link and open it in Chrome.'):null,have=new Set(songs.map(g=>g.title.toLowerCase())),more=got.filter(g=>!have.has(g.title.toLowerCase()));
  const r=await ask('Bring in '+n+'?',[el('ol',{class:'names'},...got.map(g=>el('li',{},g.title+', '+g.bpm+' BPM'))),...(songs.length?['You have '+songs.length+(songs.length===1?' song':' songs')+' here already.'+(more.length&&more.length<got.length?' Adding skips the '+(got.length-more.length)+' you already have by name.':'')]:[]),...(other?[other]:[])],[['Cancel',null],...(songs.length&&more.length?[['Add to my list','add']]:[]),[songs.length?'Replace my list':'Add songs','all',1]]);if(!r)return;
  reSong(()=>{if(r==='add')songs.push(...more);else songs=got});say((r==='add'?more.length+(more.length===1?' song':' songs'):n)+' added. '+(S.pd?'Press Load to play one.':'Connect the pedal to use them.'),'ok')}
function fromAddress(){if(!/^#songs=/.test(location.hash))return;const h=location.hash;try{history.replaceState(null,'',location.pathname+location.search)}catch{location.hash=''}if(S.busy||$('#dlg').open){say('Finish what is open first, then open the link again.','bad');return}closeStage();takeSongs(h)}
addEventListener('hashchange',fromAddress);
async function editSong(i){const g=songs[i]||{title:'',slot:S.act.slot,snap:S.pr.snap,bpm:Math.round(S.pr.tempo),notes:''},f={};const F=(k,l,e)=>{f[k]=e;e.id='g'+k;return[el('label',{for:'g'+k},l),e]};
  const names=S.names.user.length?S.names.user:Array.from({length:128},(_,n)=>n===g.slot?g.preset||'':'');
  const body=[...F('title','Song',el('input',{value:g.title,maxlength:60})),...F('slot','Preset',el('select',{},...(g.tone?[el('option',{value:'t',selected:true},'Built-in tone: '+g.tone)]:[]),...names.map((n,k)=>el('option',{value:k,selected:!g.tone&&k===g.slot},slotName(k)+'  '+n)))),...F('snap','Start on snapshot',el('select',{},...[0,1,2,3].map(k=>el('option',{value:k,selected:k===g.snap},String(k+1))))),...F('bpm','BPM',el('input',{type:'number',min:40,max:240,value:g.bpm})),...F('notes','Notes',el('input',{value:g.notes,placeholder:'Capo 2, swell into the bridge',maxlength:140}))];
  const x=await ask(songs[i]?'Edit song':'Add a song',body,[...(songs[i]?[['Delete','del']]:[]),['Cancel',null],['Save song',()=>{if(!f.title.value.trim()){f.title.focus();return}const kt=f.slot.value==='t',same=!kt&&!g.tone&&+f.slot.value===g.slot;return{title:f.title.value.trim(),...(kt?{tone:g.tone,name:g.name,dst:g.dst,dn:g.dn}:{slot:+f.slot.value,preset:names[+f.slot.value],...(same?{dst:g.dst,dn:g.dn}:{})}),snap:+f.snap.value,bpm:Math.min(240,Math.max(40,+f.bpm.value||120)),notes:f.notes.value.trim()}},1]]);
  if(!x)return;if(x==='del')reSong(()=>songs.splice(songs.indexOf(g),1));else if(songs.includes(g)){songs[songs.indexOf(g)]=x;keepSongs();drawList();btns()}else reSong(()=>songs.push(x))}
const pn=g=>short(g.name||g.title),toneOf=g=>g.tone?tones.find(t=>!t.file&&t.name===g.tone):null;
async function loadSet(){if(songs.length&&!await ask('Replace the song list?','Your current list of '+songs.length+' songs will be replaced. Presets on the pedal are not touched.',[['Cancel',null],['Replace list',1,1]]))return;S.song=null;songs=SET.map(([title,tone,bpm,notes])=>({title,name:tone,tone,bpm,snap:0,notes}));keepSongs();drawList();btns();say('Jan 2 and 3 set loaded. Connect the pedal, then press Put set on pedal.','ok')}
const short=t=>t.replace(/[^\x20-\x7e]/g,'').trim().slice(0,16)||'Song';
/** Where a song lives on the pedal now: its copy in the set, or else the preset it was made from, even if that has moved. */
const inSet=g=>g.dst!=null&&S.names.user[g.dst]===(g.dn||pn(g));
function liveSlot(g){if(inSet(g))return g.dst;if(g.slot==null)return g.slot;const N=S.names.user;if(!g.preset||!N.length||N[g.slot]===g.preset)return g.slot;const i=N.indexOf(g.preset);return i>=0&&N.lastIndexOf(g.preset)===i?i:g.slot}
/** Copy each song's preset into back-to-back slots, so the pedal's Up switch is "next song". */
async function buildSet(){
  if(!songs.length||!await leaveOk()||!S.pd)return;await inLine(settle);const list=[...songs],n=list.length,N=S.names.user,home={...S.act};
  const from=(g,fresh)=>!fresh&&inSet(g)?g.dst:toneOf(g)?null:fresh?liveSlot({...g,dst:null}):liveSlot(g); // the slot its sound comes from, null for a built-in tone
  const look=fresh=>{const src=list.map(g=>from(g,fresh)),fits=k=>k+n<=128&&list.every((_,j)=>src.every((x,i)=>i===j||x!==k+j)),blank=k=>fits(k)&&list.every((_,j)=>!wasUsed(N[k+j])),all=[...Array(128).keys()].filter(fits),prev=list.every((g,i)=>inSet(g)&&g.dst===list[0].dst+i)?list[0].dst:list.find(inSet)&&fresh?list.find(inSet).dst-list.findIndex(inSet):null;
    return{src,all,blank,pick:prev!=null&&all.includes(prev)?prev:all.find(k=>blank(k)&&k%4===0)??all.find(blank)??all[all.length-1]}};
  let plan=look(false);const had=list.some(inSet);if(!plan.all.length){fail(Error('There is no run of '+n+' slots free of the presets these songs use.'));return}
  const sel=el('select',{id:'bs'}),w=el('p',{class:'warn'}),how=had?el('select',{id:'bm'},el('option',{value:''},'Keep what I saved on the pedal'),el('option',{value:'1'},'Start again from the originals')):null;
  const warn=()=>{const k=+sel.value,same=[],u=[];for(let j=0;j<n;j++)if(wasUsed(N[k+j]))(plan.src[j]===k+j?same:u).push(N[k+j]);w.textContent=(u.length?'This replaces '+u.length+(u.length===1?' preset: ':' presets: ')+u.join(', ')+'. Safety copies go in the Tones tab.':same.length?'':'These slots are empty, so nothing is replaced.')+(same.length?(u.length?' ':'')+(same.length===n?'These songs are already here. Only their tempo and starting snapshot are updated.':same.join(', ')+' stays as you saved it.'):'')};
  const fill=()=>{sel.replaceChildren(...plan.all.map(k=>el('option',{value:k,selected:k===plan.pick},slotName(k)+' to '+slotName(k+n-1)+(plan.blank(k)?', empty':''))));warn()};sel.onchange=warn;if(how)how.onchange=()=>{const p=look(!!how.value);if(p.all.length){plan=p;fill()}};fill();
  const k=await ask('Put set on pedal',['Each song gets its own copy, named after the song and in order, starting on the right snapshot and tempo. Leave the footswitches alone while it runs.',...(how?[el('label',{for:'bm'},'Songs already on the pedal'),how]:[]),el('label',{for:'bs'},'Slots to use'),sel,w],[['Cancel',null],['Put on pedal',()=>({k:+sel.value}),1]]);if(!k||!S.pd)return;
  const risk=await work('Keeping safety copies',async step=>{const out=[];for(let j=0;j<n;j++){const d=k.k+j;step(j/n,slotName(d)+' '+N[d]);if(wasUsed(N[d])&&!await keepCopy(d,'set'))out.push(N[d])}return out});if(!risk)return;if(risk.length&&!await risky(risk))return;
  let midi=null;const diff=[],slow=[];let hint='';const ok=await work('Putting your set on the pedal',async step=>{try{
    for(let i=0;i<n;i++){const g=list[i],d=k.k+i,src=plan.src[i],msg=(i+1)+' of '+n+': '+g.title;step(i/n,msg);
      const tn=src==null?toneOf(g):null;if(src==null&&!tn)throw Error('The tone for '+g.title+' is missing.');
      const free=N.findIndex((x,j)=>!wasUsed(x)&&(j<k.k||j>=k.k+n)),base=src??(free>=0?free:d);await S.pd.load(1,base);let pr=readPreset(await S.pd.current());
      if(tn){const t=fitTone(tn,pref.pickup,pref.out),res=await applyTone(S.pd,t,pr,(v,m)=>step((i+v)/n,msg+'. '+m));pr=readPreset(await S.pd.current());const bad=checkTone(t,res.plan,pr);if(bad.length){log(g.title+': '+bad.join(', '));diff.push(g.title);hint=hint||discards(bad)}}
      await S.pd.snapshot(g.snap||0);await sleep(80);
      if(S.demo)S.pd.link.dev.ed.tempo=g.bpm;else if(!midi&&Math.abs(pr.tempo-g.bpm)>.5)try{await Midi.tempo(g.bpm);if(Math.abs(readPreset(await S.pd.current()).tempo-g.bpm)>1.5)slow.push(g.title+' ('+g.bpm+')')}catch(e){if(e instanceof Gone)throw e;midi=e.message}
      const a=await S.pd.active();if(a.setlist!==1||a.slot!==base)throw Error('The pedal was switched to another preset before '+g.title+' was saved. Try again and leave the footswitches alone.');
      await S.pd.save(d,pn(g));await sleep(250);N[d]=pn(g)}
    step(.95,'Checking');S.names.user=await S.pd.names(1);const bad=list.filter((g,i)=>S.names.user[k.k+i]!==pn(g));if(bad.length)throw Error('These songs did not save: '+bad.map(g=>g.title).join(', ')+'. Check the slots before you play.');
    list.forEach((g,i)=>{g.dst=k.k+i;g.dn=pn(g)});keepSongs();await refresh(await S.pd.load(1,k.k));newPreset();S.song=0;return true}
    catch(e){if(S.pd&&!(e instanceof Gone))try{S.names.user=await S.pd.names(1);await refresh(await S.pd.load(home.setlist,home.slot));newPreset()}catch(x){log(x.message)}throw e}});
  render();if(!ok)return;say('Set is on the pedal, '+slotName(k.k)+' to '+slotName(k.k+n-1),'ok');
  await ask('One-time setup on the POD Go',[el('p',{},'Press both PAGE buttons together, press Knob 5 (Global Settings), then open Switches/Pedals.'),el('ul',{},el('li',{},el('b',{},'Snapshot Mode: '),'Manual'),el('li',{},el('b',{},'Up/Down Switches: '),'Presets')),'Then go into Snapshot mode. A to D change parts of the song, and Up goes to the next song.'+(midi?' The tempos could not be set ('+midi+'), so tap them in.':slow.length?' The tempo did not take for '+slow.join(', ')+', so tap it in and save.':'')+(diff.length?' The pedal did not take every setting for '+diff.join(', ')+', so listen to those first.'+hint:'')],[['Done',1,1]])}
async function playSong(i){const g=songs[i];if(!g||!S.pd||S.busy)return;const slot=liveSlot(g);if(slot==null){closeStage();const t=toneOf(g);if(t)await useTone(t);return}
  if(!(S.dirty==='pedal'&&!$('#stage').hidden)&&!await leaveOk()||!S.pd||S.busy)return; // on stage, a knob nudged by foot or hand must not stop the next song
  S.busy='song';S.song=i;$('#stage').classList.add('load');drawStage();
  try{await inLine(async()=>{await settle();await refresh(await S.pd.load(1,slot,()=>S.pd.snapshot(g.snap||0)));newPreset();S.song=i});say(g.title+' is ready','ok');
    if(S.demo)S.pd.link.dev.ed.tempo=S.pr.tempo=g.bpm;else if(Math.abs(S.pr.tempo-g.bpm)>.5)Midi.tempo(g.bpm).then(done=>{if(done&&S.pr&&S.song===i)S.pr.tempo=g.bpm}).catch(e=>{log(e.message);say(g.title+' is ready. Tap in '+g.bpm+' BPM on the pedal.')});else if(Midi.run)Midi.run=null}
  catch(e){if(S.pd){fail(e);seen.load={slot:-1};later(40)}}finally{S.busy=null;S.quiet=performance.now()+500;$('#stage').classList.remove('load')}render()}
function closeStage(){$('#stage').hidden=true;if(S.need)later()}
function openStage(){$('#stage').hidden=false;drawStage();if(S.song==null||!songs[S.song])playSong(0);$('#stage').focus()}
function drawStage(){const s=$('#stage');if(s.hidden||!S.pr)return;const i=S.song??0,g=songs[i];if(!g)return;const off=S.busy!=='song'&&(S.act.setlist!==1||liveSlot(g)!==S.act.slot);
  s.replaceChildren(el('div',{class:'stop'},el('span',{},(i+1)+' of '+songs.length),el('span',{},el('button',{onclick:()=>talk(true)},'Voice'),' ',el('button',{onclick:closeStage},'Close'))),el('h2',{},off?S.act.name:g.title),el('p',{},off?'Not in your song list. Next goes on with the set.':g.bpm+' BPM'+(g.notes?'. '+g.notes:'')),el('div',{class:'sg'},...S.pr.snaps.map((n,k)=>el('button',{class:k===S.pr.snap?'on':'',onclick:()=>goSnap(k)},n.name))),el('div',{class:'snav'},el('button',{disabled:!i,onclick:()=>playSong(i-1)},i?'Back: '+songs[i-1].title:'Back'),el('button',{class:'main',disabled:i>=songs.length-1,onclick:()=>playSong(i+1)},songs[i+1]?'Next: '+songs[i+1].title:'Last song')),el('p',{class:'keys'},'Keys: 1 to 4 snapshots, left and right arrows songs, T tuner, Esc close'))}
function foot(){return el('footer',{},el('details',{'data-k':'about'},el('summary',{},'About and troubleshooting'),el('p',{},'Version '+VERSION+'. Independent project, not made or supported by Line 6. Edits play right away but are only kept when you press Save. USB notes and model data come from the open-source openpodgo and open-podgoedit projects (MIT License, © 2026 the OpenPODGo contributors and the Open POD Go Edit contributors). The software is provided “as is”, without warranty of any kind.'),el('button',{onclick:()=>download('Tone Bench log.json',JSON.stringify({version:VERSION,agent:navigator.userAgent,fw:S.pr?.fw,log:S.log},null,1))},'Save problem log')))}
let fixOff;$('#bTalk').onclick=()=>talk();$('#earX').onclick=()=>ears.stop();$('#earK').onclick=()=>talk(!ears.always);$('#bFix').onclick=()=>{$('#fixer').hidden=false;if(!fixOff){const h=el('div',{id:'fxh'}),r=h.attachShadow({mode:'open'});r.innerHTML=FIXER.html;$('#fixer').append(h);fixOff=FIXER.run(r)}$('#fClose').focus()};$('#fClose').onclick=()=>{fixOff?.();$('#fixer').hidden=true;$('#bFix').focus()};$('#bConn').onclick=()=>connect();$('#bSave').onclick=save;$('#bBackup').onclick=backup;$('#bClaude').onclick=claude;$('#bUndo').onclick=undo;$('#bRedo').onclick=redo;$('#bAB').onclick=compare;$('#bStage').onclick=openStage;$('#q').oninput=drawList;
document.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{const a=$('aside');if(a.classList.contains('open')&&S.tab===b.dataset.t)a.classList.remove('open');else a.classList.add('open');S.tab=b.dataset.t;drawList()});$('#file').onchange=e=>{if(e.target.files[0])loadFile(e.target.files[0]);e.target.value=''};
addEventListener('dragover',e=>{e.preventDefault();document.body.classList.add('drop')});addEventListener('dragleave',e=>{if(!e.relatedTarget)document.body.classList.remove('drop')});addEventListener('drop',e=>{e.preventDefault();document.body.classList.remove('drop');if(e.dataTransfer.files[0])loadFile(e.dataTransfer.files[0])});
addEventListener('beforeunload',e=>{if(S.dirty)e.preventDefault()});addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='s'){e.preventDefault();if(S.pr&&!S.busy)save();return}if($('#dlg').open)return;const typing=/INPUT|TEXTAREA|SELECT/.test(e.target.tagName);if((e.ctrlKey||e.metaKey)&&!typing&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo();return}if($('#stage').hidden)return;if(/^[1-4]$/.test(e.key))goSnap(+e.key-1);if(e.key==='ArrowRight'&&S.song<songs.length-1)playSong(S.song+1);if(e.key==='ArrowLeft'&&S.song>0)playSong(S.song-1);if(e.key==='Escape')closeStage();if(e.key.toLowerCase()==='t'&&!S.demo)Midi.tuner().catch(fail)});
render();
fromAddress();
