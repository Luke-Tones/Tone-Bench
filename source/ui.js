loadCatalog(CATALOG);
const $=s=>document.querySelector(s),el=(t,a={},...c)=>{const e=document.createElement(t);for(const[k,v]of Object.entries(a)){if(k.startsWith('on')&&typeof v==='function')e[k]=v;else if(v===true)e.setAttribute(k,'');else if(v!==false&&v!=null)e.setAttribute(k,v)}e.append(...c.filter(x=>x!=null));return e};
const COL={Amp:'#e0a13a',Cab:'#b98a5a',Dist:'#e8684a',Dyn:'#d9cf4f',EQ:'#a9b3bb',Mod:'#5f9df0',Delay:'#5fc97a',Reverb:'#e87fae',Pitch:'#a884f0',Filter:'#a884f0',Wah:'#7f8ff2',Vol:'#4fc6b4','Send/Return':'#6ad3d0'};
const KIND={Dist:'Drive',Dyn:'Compressor',Mod:'Modulation',Vol:'Volume','Send/Return':'FX loop'};
const NOTE={'As It Is Heaven':['any','Sunday set','Bright, driving jangle'],'This I Believe':['any','Sunday set','Dotted-eighth chime that builds'],'How Great':['any','Sunday set','Wide and slow, with a singing hook'],'God With Us':['ml','Sunday set','Warm tape echo and soft swells'],'All Glory':['hb','Sunday set','Bare verses into a big finish'],'Brewster Lead':['hb','Lead','Singing lead with plate and delay'],'Cory Wong Clean':['any','Clean','Tight, squashed funk clean'],'Hillsong United':['any','Worship','Chime with dotted eighths'],'Bethel Ambient':['ml','Ambient','Soft swells and shimmer'],'Elevation Drive':['hb','Worship','Thick Marshall-style drive for big choruses'],'Edge Chime':['any','Worship','Ringing dotted-eighth riffs'],'Neo Soul Clean':['ml','Clean','Round, glassy chords with slow chorus'],'Blues Glass':['ml','Blues','Big Fender clean that bites when you dig in'],'Breakup Everyday':['any','Everyday','Edge of breakup that suits most songs'],'Tele Twang':['hb','Country','Snappy slapback for picking'],'Classic Rock':['hb','Rock','Cranked Plexi, rhythm to solo'],'Modern Heavy':['hb','Rock','Tight high gain with the gate on'],'Gospel Lead':['hb','Lead','Smooth, vocal Dumble-style lead'],'Pad Swells':['ml','Ambient','Hands-free swells, like a synth pad']};
const PUN={hb:'Bridge humbucker',ml:'ML neck',any:'Any pickup'};
const S={pd:null,demo:false,tab:'user',names:{user:[],fact:[]},act:null,pr:null,sel:null,dirty:false,busy:null,quiet:0,log:[],undo:[],redo:[],base:null,alt:null,view:'coach',str:1,last:null,style:'All'};
const tones=TONES.map(d=>{const t=toneFromPgp(d);t.pickup=NOTE[t.name]?.[0]||'any';return t});
const slotName=i=>String((i>>2)+1).padStart(2,'0')+'ABCD'[i&3];
const say=(m,c='')=>{const s=$('#status');s.textContent=m;s.className=c;const t=$('#toast');t.textContent=m;clearTimeout(say.t);say.t=setTimeout(()=>t.textContent='',5500)};const PHONE=/Android|iPhone|iPad/i.test(navigator.userAgent),shut=()=>$('aside').classList.remove('open');
const log=m=>{S.log.push(new Date().toLocaleTimeString()+' '+m);if(S.log.length>300)S.log.shift()};
const store={get(k){try{return JSON.parse(localStorage.getItem('tb_'+k))}catch{return null}},set(k,v){try{localStorage.setItem('tb_'+k,JSON.stringify(v));return true}catch{return false}}};
const b64=b=>{let s='';for(const x of b)s+=String.fromCharCode(x);return btoa(s)},unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function download(name,text){const a=el('a',{href:URL.createObjectURL(new Blob([text],{type:'application/json'})),download:name});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}

const pref=Object.assign({pickup:'any',out:'pa'},store.get('pref')||{}),setPref=(k,v)=>{pref[k]=v;store.set('pref',pref);drawList()};
let songs=store.get('songs')||[];const SET=[['As It Is In Heaven','As It Is Heaven',115,'Key G'],['This I Believe','This I Believe',71,'Key D'],['How Great Thou Art','How Great',58,'Key Bb. Hook on B'],['God With Us','God With Us',68,'Key D. Swells on D'],['All Glory Be To Christ','All Glory',94,'Key Bb. Swells on B']];
const keepSongs=()=>store.set('songs',songs)||fail(Error('This browser would not store the song list.'));
/* ---- history ---- */
function mark(key){const l=S.undo[S.undo.length-1],now=performance.now();if(key&&l&&l.key===key&&now-l.at<1300){l.at=now;return}S.undo.push({key,at:now,st:snapState(S.pr)});if(S.undo.length>80)S.undo.shift();S.redo=[];S.alt=null}
const fresh_=()=>{S.undo=[];S.redo=[];S.alt=null;S.last=null;S.base=S.pr?snapState(S.pr):null};
let applying=Promise.resolve();
function toState(st){const run=async()=>{await settle();S.quiet=performance.now()+9e5;try{if(await applyState(S.pd,S.pr,st)){await sleep(100);await refresh()}S.dirty=true;return true}catch(e){fail(e);try{await refresh()}catch{}return false}finally{S.quiet=performance.now()+900;draw();btns()}};const p=applying.then(run,run);applying=p;return p}
async function undo(){if(!S.undo.length||S.busy)return;const e=S.undo.pop();S.redo.push({st:snapState(S.pr)});S.last=null;if(await toState(e.st))say('Undone')}
async function redo(){if(!S.redo.length||S.busy)return;const e=S.redo.pop();S.undo.push({st:snapState(S.pr),at:0});if(await toState(e.st))say('Redone')}
async function compare(){if(!S.base||S.busy)return;if(S.alt){const t=S.alt;S.alt=null;if(await toState(t))say('Playing your changes')}else{const now=snapState(S.pr);if(await toState(S.base)){S.alt=now;say('Playing the original. Press again for your changes.');btns()}}}
async function runDraft(d,title,again){if(!d.notes.length){say('Nothing to change: this preset is already at that limit, or has no block for it. Add one or ask Claude.');S.last={title,notes:[],again:null};draw();return}
  const keep=S.pr;mark();const n=S.undo.length;if(await toState(d.t)){S.last={title,notes:d.notes,again};say(title+': '+d.notes.length+(d.notes.length===1?' change':' changes')+' made. Play and listen.','ok');draw()}else if(keep)S.undo.length=Math.min(S.undo.length,n-1)}
const fixGoal=(g,str=S.str)=>runDraft(coach(g,S.pr,str),GOALS[g].t,()=>fixGoal(g,str));
async function fixText(q){const g=goalsFrom(q);if(!g.length){await ask('Claude can take this one','The coach did not recognise that. Copy your sound to Claude and say what you want in your own words.',[['Not now',null],['Open Claude changes',1,1]]).then(x=>x&&claude());return}
  let pr=S.pr,notes=[],d;for(const k of g){d=coach(k,pr,S.str);notes.push(...d.notes);pr={...S.pr,...d.t}}d.notes=notes;await runDraft(d,g.map(k=>GOALS[k].t).join(' + '),()=>fixText(q))}
/* ---- dialogs ---- */
function ask(title,body,acts){return new Promise(r=>{const d=$('#dlg');d.replaceChildren(el('h3',{},title),...[].concat(body).map(b=>typeof b==='string'?el('p',{},b):b),el('div',{class:'act'},...acts.map(([t,v,m])=>el('button',{class:m?'main':'',onclick:()=>{const x=typeof v==='function'?v():v;if(x===undefined)return;r(x);d.close()}},t))));d.oncancel=e=>{if(S.busy)e.preventDefault()};d.onclose=()=>r(null);if(!d.open)d.showModal()})}
async function work(title,fn){
  if(S.busy)return;shut();S.busy=title;S.quiet=Infinity;const p=el('progress',{max:1}),t=el('p',{},'Starting');const d=$('#dlg');d.oncancel=e=>e.preventDefault();d.onclose=null;d.replaceChildren(el('h3',{},title),t,p);if(!d.open)d.showModal();
  try{return await fn((v,m)=>{p.value=v;if(m)t.textContent=m})}
  catch(e){log(title+': '+e.message);d.close();S.busy=null;fail(e);return undefined}
  finally{S.busy=null;S.quiet=performance.now()+1200;if(d.open)d.close()}
}
function fail(e){say(e.message,'bad');log('error '+e.message)}

/* ---- connection ---- */
async function connect(demo){
  if(S.pd){await disconnect();return}
  let dev;
  if(demo)dev=new MockDevice([blankPreset(),...tones.map(presetFromTone)]);
  else{
    if(!navigator.usb){await ask(PHONE?'This copy cannot use USB':'Open this in Chrome or Edge',PHONE?(/iPhone|iPad/i.test(navigator.userAgent)?'iPhones and iPads do not let web pages use USB. Use an Android phone or a computer.':'Android only allows USB when the program is opened in Chrome from a web address starting with https. A file opened from Downloads cannot connect.'):'This browser cannot talk to USB devices. Right-click the file, choose “Open with”, then pick Google Chrome or Microsoft Edge.',[['OK',1,1]]);return}
    try{dev=await navigator.usb.requestDevice({filters:[{vendorId:0x0e41}]})}catch(e){if(e.name!=='NotFoundError')fail(e);else say('No pedal chosen. If the list was empty, see “Pedal not in the list?” below.');return}
  }
  const pd=new Pedal(dev,log);S.demo=!!demo;
  const ok=await work(demo?'Starting practice mode':'Connecting to your POD Go',async step=>{
    step(.05,'Opening USB');
    try{await pd.connect()}catch(e){throw Error(/access|claim|denied/i.test(e.message)?'Another program is using the pedal. Close POD Go Edit and any recording software, then try again.':'Could not open the pedal: '+e.message)}
    S.pd=pd;pd.link.onGone=()=>{if(S.pd===pd)disconnect('The pedal was disconnected.')};
    step(.2,'Reading your presets');S.names.user=await pd.names(1);step(.5,'Reading factory presets');S.names.fact=await pd.names(0);
    step(.8,'Reading the current sound');await refresh();step(.95,'Starting live updates');S.live=await pd.openEvents();fresh_();return true});
  if(!ok){S.pd=null;try{await pd.link.close()}catch{}render();return}
  say((demo?'Practice mode: no pedal attached':'Connected to '+(dev.productName||'POD Go'))+(S.live?'':'. Knob turns on the pedal will not show here'),'ok');render();pollLoop(pd);
}
async function disconnect(msg){const p=S.pd;S.pd=null;S.pr=null;S.act=null;S.dirty=false;fresh_();closeStage();ears.stop();S.names={user:[],fact:[]};if(p)await p.link.close();say(msg||'Not connected',msg?'bad':'');render()}
async function refresh(){const a=await S.pd.active();const pr=readPreset(await S.pd.current());S.act=a;S.pr=pr;if(!pr.blocks.some(b=>b.raw===S.sel))S.sel=pr.blocks.find(b=>!b.empty&&mdl(b)?.group==='Amp')?.raw??null;if(!S.base)S.base=snapState(pr)}
async function pollLoop(pd){let bad=0;
  while(S.pd===pd){if(!S.busy){try{for(const e of await pd.poll())onEvent(e);bad=0}catch(e){if(++bad===5)log('live updates paused: '+e.message)}}await sleep(document.hidden?250:45)}}
let rT;function later(){clearTimeout(rT);rT=setTimeout(async()=>{if(!S.pd||S.busy)return;if(performance.now()<S.quiet){later();return}try{await refresh();render()}catch(e){fail(e)}},450)}
function onEvent(e){
  if(performance.now()<S.quiet&&e.t!=='tempo')return;const b=S.pr?.blocks.find(x=>x.raw===e.raw);
  if(e.t==='param'&&b&&b.vals){const i=e.extra?b.main+e.idx:e.idx;if(performance.now()-(recent.get(e.raw+':'+i)||0)<700)return;if(num(b.vals[i])!==num(e.v)){b.vals[i]=e.v;S.dirty=true;if(S.sel===e.raw)draw();btns()}}
  if(e.t==='bypass'&&b&&b.on!==e.on){b.on=e.on;if(S.pr.snaps[S.pr.snap])S.pr.snaps[S.pr.snap].on[e.raw]=e.on;draw()}
  if(e.t==='snap'&&e.i!==S.pr?.snap)later();
  if(e.t==='loaded'&&(e.slot!==S.act?.slot||e.setlist!==S.act?.setlist)){S.dirty=false;S.base=null;S.undo=[];S.redo=[];S.alt=null;S.last=null;later()}
  if(e.t==='chain')later();
  if(e.t==='name'&&e.setlist===1&&S.names.user[e.slot]!==e.name){S.names.user[e.slot]=e.name;drawList()}
  if(e.t==='tempo'&&S.pr){S.pr.tempo=e.v;draw()}
}

/* ---- edits ---- */
const recent=new Map(),pend=new Map();let pumping=false;
function setParam(b,i,v){if(b.turn){b.vals[i]=new Flt(+v);b.turn(i,+v);return}mark(b.raw+':'+i);const m=mdl(b),p=m.params[i],old=b.vals[i];
  const w=typeof old==='boolean'?!!v:old instanceof Flt?new Flt(+v):Math.round(+v);b.vals[i]=w;recent.set(b.raw+':'+i,performance.now());pend.set(b.raw+':'+i,{raw:b.raw,i,main:b.main,w,name:pretty(p.key)});S.dirty=true;btns();pump()}
async function pump(){if(pumping)return;pumping=true;while(pend.size&&S.pd){const[k,c]=pend.entries().next().value;pend.delete(k);try{const x=c.i>=c.main;await S.pd.param(c.raw,x?c.i-c.main:c.i,c.w,x);recent.set(k,performance.now())}catch(e){fail(Error(c.name+' was not changed: '+e.message));later()}}pumping=false}
const settle=async()=>{while(pumping||pend.size)await sleep(15)};
async function toggle(b){mark();const on=!b.on;b.on=on;if(S.pr.snaps[S.pr.snap])S.pr.snaps[S.pr.snap].on[b.raw]=on;S.dirty=true;draw();try{await S.pd.bypass(b.raw,on)}catch(e){fail(e);later()}}
async function setModel(b,m){mark();S.quiet=performance.now()+1500;try{await S.pd.model(b.raw,m.id);S.sel=b.raw;S.dirty=true;await sleep(120);await refresh();render();say(m.name+' loaded','ok')}catch(e){fail(Error('Could not load '+m.name+': '+e.message+'. The preset may be out of processing power.'))}}
async function goSnap(i){S.quiet=performance.now()+700;try{await settle();await S.pd.snapshot(i);S.pr.snap=i;S.pr.blocks.forEach(b=>{if(!b.empty)b.on=S.pr.snaps[i].on[b.raw]??b.on});S.quiet=performance.now()+2500;draw();await sleep(80);await refresh();draw()}catch(e){fail(e)}}
async function leaveOk(){if(!S.dirty)return true;return await ask('Leave without saving?','Changes to “'+S.act.name+'” have not been saved.',[['Stay',false],['Leave without saving',true,1]])===true}
async function openPreset(setlist,slot){if(!S.pd||S.busy||!await leaveOk())return;await settle();await work('Loading preset',async step=>{step(.3,slotName(slot));await S.pd.recall(setlist,slot);await sleep(150);step(.6,'Reading the sound');await refresh();S.dirty=false;fresh_()});render()}
const wasUsed=n=>n&&!/^new preset$/i.test(n);
async function keepCopy(slot,why){const b=await S.pd.stored(1,slot);if(!b)return;const L=store.get('copies')||[];L.unshift({name:S.names.user[slot],slot,when:Date.now(),why,data:b64(b)});store.set('copies',L.slice(0,40))||store.set('copies',L.slice(0,8))}
async function save(){
  if(!S.pd||!S.act)return;const first=S.act.setlist===1?S.act.slot:Math.max(0,S.names.user.findIndex(n=>!wasUsed(n)));
  const sel=el('select',{id:'ss'},...S.names.user.map((n,i)=>el('option',{value:i,selected:i===first},slotName(i)+'  '+n))),nm=el('input',{id:'sn',maxlength:16,value:S.suggest||S.act.name});
  const r=await ask('Save to your POD Go',[el('label',{for:'sn'},'Name'),nm,el('label',{for:'ss'},'Slot'),sel,el('p',{style:'margin-top:12px'},'This replaces what is in that slot. A safety copy of the old sound is kept in the Tones tab.')],[['Cancel',null],['Save',()=>{const n=nm.value.replace(/[^\x20-\x7e]/g,'').trim();if(!n){nm.focus();return}return{slot:+sel.value,n}},1]]);
  if(!r)return;await settle();
  const ok=await work('Saving',async step=>{step(.2,'Keeping a copy of '+slotName(r.slot));if(wasUsed(S.names.user[r.slot]))await keepCopy(r.slot,'replaced');step(.6,'Saving');await S.pd.save(r.slot,r.n);await sleep(300);step(.8,'Checking');S.names.user=await S.pd.names(1);if(S.names.user[r.slot]!==r.n)throw Error('The pedal did not show the new name in '+slotName(r.slot)+'. Check it before you rely on it.');await refresh();return true});
  if(ok){S.dirty=false;S.suggest=null;fresh_();say('Saved to '+slotName(r.slot),'ok')}render()}
async function useTone(t,raw){if(!raw)t=fitTone(t,pref.pickup,pref.out);
  if(!S.pd){await ask('Connect your pedal first','Or start practice mode to look around.',[['OK',1,1]]);return}if(!await leaveOk())return;
  const plan=planTone(t,S.pr);
  if(plan.missing.length||plan.extra.length){const blank=S.names.user.findIndex(n=>!wasUsed(n));if(blank>=0&&blank!==S.act.slot){const g=await ask('Start from a blank preset?','“'+S.act.name+'” is laid out differently from this tone. Starting from the blank slot '+slotName(blank)+' works best. Nothing is saved yet.',[['Cancel',null],['Use blank slot',1,1]]);if(!g)return;
    const o=await work('Loading blank preset',async()=>{await S.pd.recall(1,blank);await sleep(200);await refresh();return true});if(!o)return}}
  const res=await work('Loading '+t.name,async step=>{const r=await applyTone(S.pd,t,S.pr,step);await refresh();r.bad=checkTone(t,r.plan,S.pr);return r});
  if(!res){if(S.pd){try{await refresh()}catch{}S.dirty=true;render()}return}
  S.dirty=true;S.suggest=t.name.slice(0,16);fresh_();S.view='coach';render();if(!S.demo)Midi.tempo(t.tempo).then(()=>{S.pr.tempo=t.tempo;draw()}).catch(e=>log(e.message));else{S.pd.link.dev.ed.tempo=t.tempo;S.pr.tempo=t.tempo;draw()}
  const issues=[...new Set([...res.bad,...res.notes])];
  if(issues.length)await ask('Loaded, with differences','The pedal did not accept everything: '+issues.slice(0,8).join(', ')+(issues.length>8?' and '+(issues.length-8)+' more':'')+'.',[['OK',1,1]]);
  say(t.name+' is playing now at '+Math.round(t.tempo)+' BPM. Save it if you like it.',issues.length?'':'ok')}
async function backup(){const all=await work('Backing up your presets',async step=>{const out=[];for(let i=0;i<S.names.user.length;i++){step(i/128,slotName(i)+' '+S.names.user[i]);if(!wasUsed(S.names.user[i]))continue;const b=await S.pd.stored(1,i);if(b)out.push({slot:i,name:S.names.user[i],data:b64(b)})}return out});
  if(all){download('POD Go backup '+new Date().toISOString().slice(0,10)+'.json',JSON.stringify({type:'tone-bench-backup',made:new Date().toISOString(),presets:all}));say(all.length+' presets backed up to your Downloads folder','ok')}}

/* ---- Claude ---- */
function describe(){const p=S.pr;return'My POD Go preset "'+S.act.name+'", '+p.tempo+' BPM, snapshot '+(p.snap+1)+' ('+(p.snaps[p.snap]?.name||'')+')\n'+p.blocks.map(b=>{if(b.empty)return'block '+b.raw+': empty';const m=mdl(b);if(!m)return'block '+b.raw+': unknown';return'block '+b.raw+': '+m.name+' ('+(KIND[m.cat]||m.cat)+', '+(b.on?'on':'off')+') '+m.params.slice(0,b.vals.length).map((q,i)=>q.key+'='+(b.vals[i]instanceof Flt?+b.vals[i].v.toFixed(4):b.vals[i])+' ['+show(q,b.vals[i])+']').join(', ')}).join('\n')+'\n\nReply with changes as JSON like {"changes":[{"block":6,"param":"Drive","value":0.45},{"block":3,"model":"Minotaur"},{"block":9,"on":false}]}. Use the raw values, not the ones in brackets.'}
async function claude(){
  const ta=el('textarea',{'aria-label':'Changes from Claude',placeholder:'{"changes":[...]}'}),c=el('button',{onclick:async()=>{const t=describe();try{await navigator.clipboard.writeText(t);c.textContent='Copied'}catch{ta.value=t;ta.select()}}},'Copy my sound');
  const r=await ask('Claude changes',['1. Copy your sound and paste it to Claude with what you want changed, such as “less harsh, more sustain”.',c,el('p',{style:'margin-top:14px'},'2. Paste Claude’s answer here.'),ta],[['Cancel',null],['Apply',()=>ta.value.trim()||undefined,1]]);if(!r)return;
  let d;try{d=JSON.parse(r.slice(r.indexOf('{'),r.lastIndexOf('}')+1))}catch{fail(Error('That was not readable. Paste only the part from { to }.'));return}
  if(d.data?.tone){try{await useTone(toneFromPgp(d),true)}catch(e){fail(e)}return}
  if(!Array.isArray(d.changes)){fail(Error('No list of changes was found in that text.'));return}
  const bad=[];let n=0;mark();
  await work('Applying changes',async step=>{for(const[i,ch]of d.changes.entries()){step(i/d.changes.length,'Change '+(i+1));const b=S.pr.blocks.find(x=>x.raw===ch.block);
    try{if(!b)throw 0;
      if(ch.model){const m=[...MODELS.values()].find(m=>(m.name===ch.model||m.sym===ch.model)&&(b.empty?m.group==='Effect':m.group===mdl(b).group));if(!m)throw 0;await S.pd.model(b.raw,m.id);await sleep(120);await refresh();n++;continue}
      if(b.empty)throw 0;
      if('on'in ch){await S.pd.bypass(b.raw,!!ch.on);n++;continue}
      const m=mdl(b),k=m.params.findIndex(p=>p.key===ch.param||pretty(p.key)===ch.param),p=m.params[k];if(k<0||typeof ch.value!=='boolean'&&!Number.isFinite(ch.value)||typeof ch.value==='number'&&p.vt!==2&&(ch.value<p.min||ch.value>p.max))throw 0;
      const o=b.vals[k],w=typeof o==='boolean'?!!ch.value:o instanceof Flt?new Flt(+ch.value):Math.round(ch.value),x=k>=b.main;await S.pd.param(b.raw,x?k-b.main:k,w,x);n++}
    catch(e){if(e instanceof Gone)throw e;bad.push('#'+(i+1)+' '+(ch.param||ch.model||'on/off'))}}await refresh()});
  if(n)S.dirty=true;render();say(n+' of '+d.changes.length+' changes applied'+(bad.length?'. Skipped: '+bad.join(', '):''),bad.length?'bad':'ok')}
function loadFile(f){f.text().then(async t=>{const d=JSON.parse(t);if(d.type==='tone-bench-pedal'){const p=revivePedal(d.pedal);mine=[p,...mine.filter(x=>x.id!==p.id)];keepMine();if(S.pr){S.view='pedals';draw()}say(p.name+' added to your pedals','ok');return}if(d.type==='tone-bench-backup'){S.bk=d.presets;S.tab='tones';drawList();say(d.presets.length+' presets from your backup are in the Tones tab','ok');return}const tn=toneFromPgp(d);tones.unshift(tn);S.tab='tones';drawList();tn.pickup='any';await useTone(tn,true)}).catch(e=>fail(Error('Could not open that file: '+e.message)))}

/* ---- drawing ---- */
function btns(){const on=!!S.pr;$('#bSave').disabled=$('#bClaude').disabled=$('#bBackup').disabled=!on;$('#bSave').className=S.dirty?'main':'';$('#bUndo').disabled=!on||!S.undo.length;$('#bRedo').disabled=!on||!S.redo.length;$('#bAB').disabled=!on||!S.base||(!S.undo.length&&!S.alt);$('#bAB').textContent=S.alt?'Back to my changes':'Hear original';$('#bAB').classList.toggle('on',!!S.alt);$('#bTalk').disabled=!on;$('#bStage').disabled=!S.pd||!songs.length||liveSlot(songs[0])==null;$('#bConn').textContent=S.pd?'Disconnect':'Connect pedal';$('#bConn').className=S.pd?'':'main'}
function render(){btns();drawList();draw()}
function drawList(){const L=$('#list'),q=$('#q').value.toLowerCase();document.querySelectorAll('[data-t]').forEach(b=>b.setAttribute('aria-selected',b.dataset.t===S.tab));
  $('.search').hidden=S.tab==='tones'||S.tab==='songs';if(S.tab==='songs'){drawSongs(L);return}
  if(S.tab==='tones'){const card=(h,p,a,t)=>el('div',{class:'tone'},el('h3',{},h),el('p',{},p),el('button',{onclick:a},t));
    const back=(c,w)=>card(c.name,w,()=>{try{useTone(toneFromPreset(readPreset(unb64(c.data)),c.name),true)}catch(e){fail(e)}},'Bring back');
    const cp=store.get('copies')||[];
    const seg=(k,o)=>el('select',{'aria-label':k==='pickup'?'Pickup':'Playing through',onchange:e=>setPref(k,e.target.value)},...o.map(([v,t])=>el('option',{value:v,selected:pref[k]===v},t)));
    const styles=['All',...new Set(tones.map(t=>NOTE[t.name]?.[1]).filter(Boolean))];
    const list=tones.filter(t=>S.style==='All'||NOTE[t.name]?.[1]===S.style).sort((a,b)=>pref.pickup==='any'?0:(b.pickup===pref.pickup)-(a.pickup===pref.pickup));
    L.replaceChildren(el('div',{class:'fit'},el('span',{},'Fit tones to'),seg('pickup',[['any','Any pickup'],['hb','Bridge humbucker'],['ml','ML neck']]),seg('out',[['pa','PA'],['phones','Headphones']])),el('div',{class:'chips'},...styles.map(x=>el('button',{class:S.style===x?'on':'',onclick:()=>{S.style=x;drawList()}},x))),
      ...list.map(t=>el('div',{class:'tone'},el('h3',{},t.name),el('p',{},NOTE[t.name]?NOTE[t.name][2]+'. '+PUN[t.pickup]+', '+Math.round(t.tempo)+' BPM.':'From a tone file'),el('button',{onclick:()=>useTone(t)},'Load on pedal'))),el('button',{class:'wide',onclick:()=>$('#file').click()},'Open a tone file'),...(S.bk||[]).map(c=>back(c,'From your backup, slot '+slotName(c.slot))),...cp.map(c=>back(c,'Safety copy of '+slotName(c.slot)+', '+new Date(c.when).toLocaleDateString())));return}
  const names=S.names[S.tab],sl=S.tab==='user'?1:0;
  L.replaceChildren(...(names.length?names.map((n,i)=>!q||n.toLowerCase().includes(q)||slotName(i).toLowerCase().includes(q)?el('button',{class:'row'+(S.act&&S.act.setlist===sl&&S.act.slot===i?' on':''),onclick:()=>openPreset(sl,i)},el('b',{},slotName(i)),el('span',{},n)):null).filter(Boolean):[el('p',{style:'color:var(--dim);padding:0 9px'},'Your presets appear here once the pedal is connected.')]))}
const mdl=b=>b.m?b.m:b.raw===0?INPUT:MODELS.get(b.id);
function dial(b,i){const m=mdl(b),p=m.params[i],lo=+p.min,hi=+p.max,log_=/frequency|cut/i.test(Object.keys(CATALOG.c).find(k=>CATALOG.c[k]===p.ctl)||'')&&lo>0;
  const to=v=>log_?Math.log(v/lo)/Math.log(hi/lo):(v-lo)/(hi-lo),fr=f=>log_?lo*(hi/lo)**f:lo+f*(hi-lo);const int=!(b.vals[i]instanceof Flt);
  const NS='http://www.w3.org/2000/svg',sv=(t,a)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);return e};
  const g=sv('svg',{viewBox:'0 0 66 66',class:'dial',tabindex:0,role:'slider','aria-label':pretty(p.key),'aria-valuemin':lo,'aria-valuemax':hi}),val=el('div',{class:'v'});
  const pt=(f,r)=>{const a=(135+270*f)*Math.PI/180;return[33+r*Math.cos(a),33+r*Math.sin(a)]},arc=f=>{const[a,b_]=pt(0,29),[c,d]=pt(f,29);return`M${a} ${b_}A29 29 0 ${270*f>180?1:0} 1 ${c} ${d}`};
  const tr=sv('path',{d:arc(1),fill:'none',stroke:'#3d4247','stroke-width':4,'stroke-linecap':'round'}),ac=sv('path',{fill:'none',stroke:m.col||COL[m.cat]||'#f2b33d','stroke-width':4,'stroke-linecap':'round'}),ca=sv('circle',{cx:33,cy:33,r:21,fill:'#34393e'}),nd=sv('line',{stroke:'#f0ede6','stroke-width':3,'stroke-linecap':'round'});g.append(tr,ac,ca,nd);
  const paint=()=>{const v=num(b.vals[i]),f=Math.min(1,Math.max(0,to(v)));ac.setAttribute('d',arc(Math.max(f,.001)));const[x,y]=pt(f,9),[X,Y]=pt(f,18);nd.setAttribute('x1',x);nd.setAttribute('y1',y);nd.setAttribute('x2',X);nd.setAttribute('y2',Y);val.textContent=show(p,v);g.setAttribute('aria-valuenow',v);g.setAttribute('aria-valuetext',val.textContent)};
  const set=f=>{f=Math.min(1,Math.max(0,f));const v=int?Math.round(fr(f)):fr(f);if(v===num(b.vals[i]))return;setParam(b,i,v);paint()};let st=null;
  g.onpointerdown=e=>{g.setPointerCapture(e.pointerId);st={y:e.clientY,x:e.clientX,f:to(num(b.vals[i]))};g.focus()};g.onpointermove=e=>{if(st)set(st.f+((st.y-e.clientY)+(e.clientX-st.x))/(e.shiftKey?900:190))};g.onpointerup=g.onpointercancel=()=>st=null;
  g.ondblclick=()=>{if(p.def!=null){setParam(b,i,p.def);paint()}};
  const nudge=d=>set(to(num(b.vals[i]))+(int?d*Math.max(1/(hi-lo),.0001):d*.01));
  g.addEventListener('wheel',e=>{e.preventDefault();nudge(e.deltaY<0?1:-1)},{passive:false});
  g.onkeydown=e=>{const k={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1,PageUp:10,PageDown:-10}[e.key];if(k){e.preventDefault();nudge(k)}};
  paint();return el('div',{class:'k'},el('span',{class:'n'},pretty(p.key)),g,val)}
function control(b,i){const p=mdl(b).params[i],v=b.vals[i];
  if(typeof v==='boolean'){const x=el('button',{class:'tg'+(v?' on':''),'aria-pressed':String(v)},show(p,v));x.onclick=()=>{setParam(b,i,!b.vals[i]);const n=b.vals[i];x.textContent=show(p,n);x.className='tg'+(n?' on':'');x.setAttribute('aria-pressed',String(n))};return el('div',{class:'k'},el('span',{class:'n'},pretty(p.key)),x)}
  if(!(v instanceof Flt)&&p.ctl?.l){const id='p'+i,base=+p.min||0;return el('div',{class:'k'},el('label',{for:id},pretty(p.key)),el('select',{id,onchange:e=>setParam(b,i,+e.target.value)},...p.ctl.l.map((t,j)=>el('option',{value:j+base,selected:j+base===v},t))))}
  return dial(b,i)}
const DEEP=new Set(['Sag','Hum','Ripple','Bias','BiasX','@trails','Headroom','Scale','SyncSelect2','TempoSync2']);
function draw(){const M=$('#main');
  if(!S.pr){M.replaceChildren(el('div',{class:'hello'},el('h2',{},PHONE?'Shape your POD Go from your phone':'Shape your POD Go from your computer'),el('p',{},'Turn amp and effect knobs on screen and hear them right away. Load the tones Claude built for you, then save the ones you like.'),
    el('div',{class:'go'},el('button',{class:'main',onclick:()=>connect()},'Connect pedal'),el('button',{onclick:()=>connect(true)},'Try it without a pedal')),
    el('ol',{},el('li',{},PHONE?'Connect the POD Go to this phone with a USB-C adapter and switch it on.':'Plug the POD Go into this computer by USB and switch it on.'),el('li',{},'Close POD Go Edit and any recording software.'),el('li',{},'Press Connect pedal and pick POD Go from the list.')),
    el('details',{},el('summary',{},'Pedal not in the list?'),el('p',{},'Windows needs Line 6’s POD Go driver. It comes with POD Go Edit, so if that has ever been installed here you already have it. Otherwise get it from line6.com/software, restart the pedal and try again. Also try another USB cable: some only charge.'))),foot());return}
  const p=S.pr,b=p.blocks.find(x=>x.raw===S.sel),left=M.querySelector('.chain')?.scrollLeft||0;
  const chain=el('div',{class:'chain'},...p.blocks.map(x=>{
    if(x.empty)return el('button',{class:'blk empty','aria-label':'Add an effect',onclick:()=>pick(x)},'+ Add');
    const m=MODELS.get(x.id),c='--c:'+(COL[m?.cat]||'#8a8f94');
    return el('div',{class:'wrap',style:c},el('button',{class:'blk'+(x.on?'':' off')+(x.raw===S.sel?' sel':''),style:c,onclick:()=>{S.sel=x.raw;S.view='knobs';draw();S.pd.focus(x.raw).catch(e=>log(e.message))}},el('small',{},x.looper?'Looper':KIND[m?.cat]||m?.cat||'Block'),el('strong',{},m?.name||'Looper')),el('button',{class:'sw','aria-pressed':String(x.on),'aria-label':(m?.name||'Block')+(x.on?' is on':' is off'),onclick:()=>toggle(x)},el('i',{class:'led'+(x.on?' on':'')}),x.on?'On':'Off'))}));
  const kids=[el('div',{class:'top'},el('div',{},el('h2',{},S.act.name),el('p',{},(S.act.setlist===1?'User ':'Factory ')+slotName(S.act.slot)+(S.dirty?', not saved':''))),el('div',{class:'tp'},el('label',{for:'bpm'},'BPM'),el('input',{id:'bpm',type:'number',min:40,max:240,value:Math.round(p.tempo),onchange:e=>setTempo(+e.target.value)}),el('button',{onclick:()=>S.demo?say('The tuner needs a real pedal.'):Midi.tuner().then(()=>say('Tuner switched on the pedal')).catch(fail)},'Tuner'),el('button',{onclick:()=>{download(S.act.name.replace(/[^\w .-]/g,'_')+'.pgp',JSON.stringify(toPgp(S.pr,S.act.name,TONES[0]),null,1));say('Tone file saved to your Downloads folder','ok')}},'Export'))),
    el('div',{class:'snaps'},...p.snaps.map((s,i)=>el('button',{class:i===p.snap?'on':'','aria-pressed':String(i===p.snap),style:'--l:'+LIGHTS[s.color||0][1],onclick:()=>goSnap(i)},el('i',{class:'lt'}),s.name||'Snapshot '+(i+1))),el('button',{class:'sed',onclick:editSnaps},'Names and lights')),chain];
  const finds=inspect(p),warn=finds.filter(f=>f.level>0).length,box=[];
  kids.push(el('div',{class:'vtabs',role:'tablist'},...[['coach','Coach'+(warn?' ('+warn+')':'')],['pedals','Pedals'],['knobs','Knobs'],['listen','Listen']].map(([k,t])=>el('button',{role:'tab','aria-selected':String(S.view===k),onclick:()=>{S.view=k;draw()}},t))));
  if(S.view==='coach')box.push(coachPanel(finds));
  if(S.view==='listen')box.push(listenPanel());
  if(S.view==='pedals')box.push(pedalPanel());
  if(S.view==='knobs'){
  if(b&&!b.empty&&MODELS.has(b.id)){const m=mdl(b),idx=b.vals.map((_,i)=>i).filter(i=>m.params[i]),a=idx.filter(i=>!DEEP.has(m.params[i].key)),d=idx.filter(i=>DEEP.has(m.params[i].key));
    box.push(el('section',{class:'edit'},el('div',{class:'hd'},el('h3',{},m.name),b.looper?null:el('button',{onclick:()=>pick(b)},'Change model'),...(m.group==='Effect'&&!b.looper?[el('button',{onclick:()=>move(b,-1),disabled:!near(b,-1)},'Move earlier'),el('button',{onclick:()=>move(b,1),disabled:!near(b,1)},'Move later'),el('button',{onclick:()=>remove(b)},'Remove')]:[])),el('div',{class:'knobs'},...a.map(i=>control(b,i))),d.length?el('details',{open:S.deep,ontoggle:e=>S.deep=e.target.open},el('summary',{},'More settings'),el('div',{class:'knobs'},...d.map(i=>control(b,i)))):null))}
  if(p.inVals){const g=p.inVals;box.push(el('section',{class:'edit'},el('div',{class:'hd'},el('h3',{},'Noise gate')),el('div',{class:'knobs'},...g.map((_,i)=>control({raw:0,id:0,vals:g,main:3},i)))))}
  }
  kids.push(...box);
  kids.push(foot());const keep=M.scrollTop;M.replaceChildren(...kids);chain.scrollLeft=left;M.scrollTop=keep;drawStage()}
async function remove(b){mark();S.quiet=performance.now()+1500;try{await S.pd.remove(b.raw);S.dirty=true;await sleep(120);await refresh();render()}catch(e){fail(e)}}
function pick(b){const g=b.empty?'Effect':mdl(b).group,list=[...MODELS.values()].filter(m=>m.group===g&&!/^Mandatory/.test(m.sub));const box=el('div',{class:'pick'}),s=el('input',{type:'search',placeholder:'Search models','aria-label':'Search models'});let done;
  const fill=()=>{const q=s.value.toLowerCase(),by={};for(const m of list)if(m.name.toLowerCase().includes(q))(by[g==='Amp'||g==='Cab'?m.sub||m.cat:KIND[m.cat]||m.cat]??=[]).push(m);box.replaceChildren(...Object.entries(by).flatMap(([c,ms])=>[el('h4',{},c),...ms.sort((x,y)=>x.name.localeCompare(y.name)).map(m=>el('button',{onclick:()=>{done=m;$('#dlg').close()}},m.name))]))};s.oninput=fill;fill();
  ask(b.empty?'Add an effect':'Change model',[s,box],[['Cancel',null]]).then(()=>{if(done)setModel(b,done)})}
function coachPanel(finds){const q=el('input',{'aria-label':'What would you change?',placeholder:'What would you change? Try “less harsh, more sustain”'}),go=()=>q.value.trim()&&fixText(q.value.trim());q.onkeydown=e=>{if(e.key==='Enter')go()};const L=S.last;
  return el('section',{class:'edit coach'},el('div',{class:'say'},q,el('button',{class:'main',onclick:go},'Fix it'),el('button',{onclick:()=>talk()},'Talk')),
    el('div',{class:'chips'},...Object.entries(GOALS).map(([k,g])=>el('button',{onclick:()=>fixGoal(k)},g.t))),
    el('div',{class:'str',role:'group','aria-label':'How big a change'},el('span',{},'Size of change'),...[[.5,'Small'],[1,'Normal'],[1.7,'Bold']].map(([v,t])=>el('button',{class:S.str===v?'on':'','aria-pressed':String(S.str===v),onclick:()=>{S.str=v;draw()}},t))),
    L&&L.notes.length?el('div',{class:'did'},el('h4',{},L.title),el('ul',{},...L.notes.map(n=>el('li',{},el('b',{},n.what),' ',n.from?n.from+' to '+n.to:n.to,n.why?el('span',{},n.why):null))),el('div',{class:'go'},el('button',{onclick:undo},'Undo'),L.again?el('button',{onclick:L.again},'More of this'):null)):null,
    el('h4',{},finds.length?'What I would change in this preset':'This preset checks out'),finds.length?el('div',{class:'finds'},...finds.map(f=>el('div',{class:'find l'+f.level},el('div',{},el('strong',{},f.title),el('p',{},f.text)),f.fix?el('button',{onclick:()=>runDraft(f.fix(),f.title)},f.label):null))):el('p',{class:'dim'},'No problems found with filtering, effects, gate or snapshots. Use the buttons above to shape it by ear.'))}
/* custom pedals */
let mine=(store.get('pedals')||[]).flatMap(p=>{try{return[revivePedal(p)]}catch{return[]}});const allPeds=()=>[...mine,...PEDALS],keepMine=()=>store.set('pedals',mine)||fail(Error('This browser would not store your pedal.')),blkName=b=>b.empty?'an empty slot':modelOf(b)?.name||'block';
function pedalBox(f){const{ped}=f,fake={raw:-1,m:{name:ped.name,col:'#f0ede6',params:ped.knobs.map(k=>({key:k.name,min:0,max:10,def:k.at,ctl:{s:1,f:[[-1e9,1e9,'%.1f',1]]}}))},vals:f.pos.map(x=>new Flt(x)),turn(i,v){turnPedal(f,i,v)}};
  return el('div',{class:'ped'+(f.on?' lit':''),style:'--p:'+ped.col,role:'group','aria-label':ped.name+' pedal'},el('div',{class:'kn'},...ped.knobs.map((_,i)=>dial(fake,i))),el('h4',{},ped.name),el('div',{class:'st'},el('i',{}),el('button',{class:'foot','aria-pressed':String(f.on),onclick:()=>stomp(f)},f.on?'On':'Off')),
    el('div',{class:'ins',role:'group','aria-label':'Snapshots that use '+ped.name},el('span',{},'On in these snapshots'),...S.pr.snaps.map((s,i)=>el('button',{class:f.snaps[i]?'on':'','aria-pressed':String(f.snaps[i]),onclick:()=>pedalSnap(f,i)},/^snapshot/i.test(s.name)||!s.name?'ABCD'[i]:s.name))),
    el('div',{class:'more'},el('button',{onclick:()=>{S.sel=f.raws[0];S.view='knobs';draw()}},'Look inside'),el('button',{onclick:()=>dropPedal(f)},'Take it out')))}
function turnPedal(f,n,v){mark('ped'+f.raws[0]+n);f.pos[n]=v;for(const[j,key]of f.ped.knobs[n].map){const b=S.pr.blocks.find(x=>x.raw===f.raws[j]),m=modelOf(b),i=m.params.findIndex(p=>p.key===key),w=pedalVals(f.ped,f.pos,j)[i];b.vals[i]=w;recent.set(b.raw+':'+i,performance.now());pend.set(b.raw+':'+i,{raw:b.raw,i,main:b.main,w,name:f.ped.name+' '+f.ped.knobs[n].name})}S.dirty=true;btns();pump()}
async function pedalSnap(f,i,to=!f.snaps[i]){if(S.busy)return;await settle();mark();const t=snapState(S.pr);for(const r of f.raws){t.snaps[i][r]=to;if(i===t.snap)t.blocks.find(b=>b.raw===r).on=to}if(await toState(t))say(f.ped.name+(to?' on in ':' off in ')+(S.pr.snaps[i].name||'snapshot '+(i+1)),'ok')}
const stomp=(f,to=!f.on)=>pedalSnap(f,S.pr.snap,to);
async function dropPedal(f){if(S.busy)return;await settle();mark();const t=snapState(S.pr);for(const r of f.raws)Object.assign(t.blocks.find(b=>b.raw===r),{empty:true,id:undefined,vals:undefined});if(await toState(t))say(f.ped.name+' taken out. Undo brings it back.','ok')}
async function addPedal(ped){if(S.busy)return;if(findPedals(S.pr,[ped]).length){S.view='pedals';draw();say(ped.name+' is already in this preset.');return}
  let plan=planPedal(ped,S.pr);if(plan.error){say(plan.error,'bad');return}
  if(plan.gone.length){const note=el('p',{}),sel=ped.parts.map((pt,j)=>el('select',{id:'ps'+j,onchange:()=>{plan=planPedal(ped,S.pr,sel.map(s=>+s.value));tell()}},...plan.slots[j].map(b=>el('option',{value:b.raw,selected:b.raw===plan.chosen[j]},b.empty?'Use the empty slot':'Replace '+blkName(b)))));
    const tell=()=>note.textContent=plan.error||(plan.gone.length?plan.gone.map(blkName).join(' and ')+' will come out of all four snapshots. ':'Nothing is replaced. ')+ped.name+' will be on in '+S.pr.snaps.filter((_,i)=>plan.onIn[i]).map(s=>s.name).join(', ')+'. You can change that after.';tell();
    const ok=await ask('Add '+ped.name+'?',[...ped.parts.flatMap((pt,j)=>[el('label',{for:'ps'+j},ped.parts.length>1?(KIND[BYSYM.get(pt.sym).cat]||BYSYM.get(pt.sym).cat)+' part':'Where it goes'),sel[j]]),note],[['Cancel',null],['Add pedal',()=>plan.error?undefined:1,1]]);if(!ok)return}
  await settle();mark();const old=snapState(S.pr);S.view='pedals';
  if(await toState(plan.t)){render();$('#main').querySelector('.ped')?.scrollIntoView({block:'nearest'});say(ped.name+' is in. Play and turn its knobs.','ok')}
  else if(S.pd){const back=await toState(old);S.undo.pop();btns();say(ped.name+' did not go in. '+(back?'Your preset was put back. The pedal may be out of processing power, so try a preset with fewer effects.':'Open the preset again to get the saved version back.'),'bad')}}
function pedalPanel(){const on=findPedals(S.pr,allPeds()),has=new Set(on.map(f=>f.ped.id)),k=S.mk;
  const shop=ped=>el('div',{style:'--p:'+ped.col},el('div',{class:'tag','aria-hidden':'true'},ped.name),el('p',{},el('strong',{},ped.name),' ',ped.line),ped.good?el('p',{class:'hp'},'Helps with: '+ped.good.toLowerCase()):el('p',{}),el('div',{class:'go'},el('button',{class:has.has(ped.id)?'':'main',disabled:has.has(ped.id),onclick:()=>addPedal(ped)},has.has(ped.id)?'In this preset':'Add to preset'),...(ped.mine?[el('button',{onclick:()=>download(ped.name.replace(/[^\w .-]/g,'_')+'.json',JSON.stringify({type:'tone-bench-pedal',pedal:ped}))},'Save a copy'),el('button',{onclick:async()=>{if(await ask('Delete '+ped.name+'?','It leaves your pedal list. Presets that use it keep their sound.',[['Keep it',null],['Delete',1,1]])){mine=mine.filter(x=>x!==ped);keepMine();draw()}}},'Delete')]:[])));
  return el('section',{class:'edit'},on.length?el('h4',{style:'margin-top:0'},'On this preset'):null,on.length?el('div',{class:'pds'},...on.map(pedalBox)):null,el('h4',{style:on.length?'':'margin-top:0'},'Pedal shop'),el('div',{class:'shop'},...allPeds().map(shop)),makerPanel(k))}
function makerPanel(k){const fx=S.pr.blocks.filter(b=>!b.empty&&!b.looper&&modelOf(b)?.group==='Effect'),amp=S.pr.blocks.find(b=>modelOf(b)?.group==='Amp')?.raw??99;
  const grab_=rs=>rs.map(r=>{const b=S.pr.blocks.find(b=>b.raw===r);return b&&!b.empty?{id:b.id,vals:[...b.vals],pre:r<amp}:null});
  if(k)return el('div',{},el('h4',{},'Making '+k.name),el('div',{class:'mk'},el('p',{class:'dim',style:'margin:0'},'The low end is set. Open Knobs, turn '+k.raws.map(r=>blkName(S.pr.blocks.find(b=>b.raw===r)||{empty:true})).join(' and ')+' to how it should sound at full, then come back here.'),el('div',{class:'go'},el('button',{onclick:()=>{S.sel=k.raws[0];S.view='knobs';draw()}},'Open Knobs'),el('button',{class:'main',onclick:()=>{try{const hi=grab_(k.raws);if(hi.includes(null))throw Error('One of those effects is gone. Start again.');const p=revivePedal(makePedal(k.name,k.knob,k.col,k.low,hi));mine.unshift(p);keepMine();S.mk=null;draw();say(p.name+' is ready. Turn its '+k.knob+' knob.','ok')}catch(e){fail(e)}}},'Set the high end'),el('button',{onclick:()=>{S.mk=null;draw()}},'Cancel'))));
  const nm=el('input',{id:'mkn',maxlength:20,placeholder:'Name of your pedal'}),kn=el('input',{id:'mkk',maxlength:14,value:'More'}),cb=fx.map(b=>el('input',{type:'checkbox',value:b.raw}));
  return el('details',{},el('summary',{},'Make your own pedal'),el('div',{class:'mk'},el('p',{class:'dim',style:'margin:10px 0 0'},'Set one or two effects how they should sound at zero, then at full. One knob will sweep between them.'),el('div',{},el('label',{for:'mkn'},'Pedal name'),nm),el('div',{},el('label',{for:'mkk'},'Knob name'),kn),el('div',{},...fx.map((b,i)=>el('label',{class:'ck'},cb[i],blkName(b)))),fx.length?null:el('p',{class:'dim'},'Add an effect to this preset first.'),el('div',{},el('button',{disabled:!fx.length,onclick:()=>{const raws=cb.filter(c=>c.checked).map(c=>+c.value);if(!nm.value.trim()){say('Give your pedal a name first.','bad');nm.focus();return}if(!raws.length||raws.length>2){say('Tick one or two effects.','bad');return}S.mk={name:nm.value.trim(),knob:kn.value.trim()||'More',raws,low:grab_(raws),col:['#d8c9a3','#a8d48a','#f09a8a','#8fc4ef'][mine.length%4]};draw();say('Low end set. Now dial in the high end.','ok')}},'Set the low end'))))}
/* voice */
const WAKE=/^(?:hey |ok |okay )?(?:pedal|peddle|petal|paddle)s?[ ,.]+/i;let earNote='';
const ears=new Ears({heard(a){hearWords(a)},partial(t){$('#earS').textContent=t},state(quiet){const on=ears.live;$('#ear').hidden=!on;$('#bTalk').classList.toggle('on',on);$('#bTalk').setAttribute('aria-pressed',on);$('#earK').classList.toggle('on',ears.always);$('#earK').setAttribute('aria-pressed',ears.always);$('#earT').textContent=ears.always?'Start with “pedal”':'Listening';if(on)$('#earS').textContent=earNote||(ears.always?'“Pedal, next song” or “pedal, more sustain”':'“Less harsh”, “turn on the delay”, “drive to 6”, “go to lead”');earNote='';if(quiet)say('Nothing was heard. Check which microphone Chrome is using.')},
  fail(e){fail(Error({'not-allowed':'Allow the microphone for this page, then press Talk again.','service-not-allowed':'Voice is turned off in this browser. Use Chrome.','audio-capture':'No microphone was found.',network:'Voice needs an internet connection.'}[e]||'Voice stopped: '+e));$('#ear').hidden=true;$('#bTalk').classList.remove('on')}});
function talk(always=false){try{if(ears.live&&ears.always===always){ears.stop();return}ears.start(always)}catch(e){fail(e)}}
async function hearWords(alts){let list=alts;if(ears.always){list=alts.filter(a=>WAKE.test(a)).map(a=>a.replace(WAKE,''));if(!list.length){$('#earS').textContent='';return}}
  const ctx={peds:allPeds(),pr:S.pr,sel:S.sel,tones,songs};let c=null,t=list[0];for(const a of list){const r=understand(a,ctx);if(r&&r.do!=='unknown'){peds:allPeds(),c=r;t=a;break}c=c||r}
  log('voice: '+t+' > '+(c?c.do:'none'));$('#earS').textContent='“'+t+'”';
  if(!c){say('Heard “'+t+'”, but did not know what to change. Try “less harsh” or “turn on the delay”.');return}if(c.do==='unknown'){say(c.why);return}
  if(c.do==='stop'){ears.stop();return}if(S.busy||$('#dlg').open){say('Finish what is on screen first.');return}
  try{await act(c,t)}catch(e){fail(e)}}
async function act(c,t){const b=c.raw!=null&&S.pr.blocks.find(x=>x.raw===c.raw);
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
async function hearSnaps(){const cur=S.pr.snap,o=await work('Checking snapshot volumes: keep playing',async step=>{const st=await grab(),out=[];try{for(let i=0;i<4;i++){await S.pd.snapshot(i);await sleep(350);const r=await listen(st,6,v=>step((i+v)/4,(S.pr.snaps[i].name||'Snapshot '+(i+1))+': play the same part'));out.push(r?r.level:null)}return out}finally{st.getTracks().forEach(t=>t.stop());await S.pd.snapshot(cur)}});if(o){S.levels=o;await refresh();draw()}}
function listenPanel(){const h=S.heard,ref=S.pr&&store.get('ref'),x=h&&hear(h,ref?.bands),lv=S.levels?.filter(v=>v!=null);
  return el('section',{class:'edit'},el('p',{},'Play for 10 seconds and the program measures what comes out of your POD Go, then tells you what to fix. Save a tone you love as the reference, and it will steer other presets towards it.'),
    el('div',{class:'go'},el('button',{class:'main',onclick:hearNow},'Listen to me play'),el('button',{onclick:hearSnaps},'Compare snapshot volumes'),h?el('button',{onclick:()=>{store.set('ref',{name:S.act.name,bands:h.bands});draw();say('“'+S.act.name+'” is now your reference','ok')}},'Use as reference'):null,ref?el('button',{onclick:()=>{store.set('ref',null);draw()}},'Clear reference'):null),
    S.inWarn?el('p',{class:'warn'},S.inWarn):null,S.ins?.length>1?el('label',{},'Audio input',el('select',{onchange:e=>S.inId=e.target.value},...S.ins.map(d=>el('option',{value:d.deviceId,selected:d.deviceId===S.inId||(!S.inId&&/pod ?go/i.test(d.label))},d.label||'Input')))):null,
    h?el('div',{class:'bands'},...BANDS.map(([n],i)=>{const d=x.diff[i],w=Math.min(50,Math.abs(d)*3.3);return el('div',{},el('span',{},n),el('i',{class:'bar'},el('b',{style:(d<0?'right:50%':'left:50%')+';width:'+w+'%'})),el('span',{},(d>0?'+':'')+d.toFixed(1)+' dB'))})):null,
    h?el('p',{class:'dim'},'Compared with '+(ref?'your reference, “'+ref.name+'”':'a typical electric guitar in a mix, which is a rough guide')+'.'+(h.peak>-1?' The signal is clipping: turn down Ch Vol or the output.':'')):null,
    h?el('div',{class:'chips'},...(x.goals.length?x.goals.map(g=>el('button',{class:'on',onclick:()=>fixGoal(g)},'Fix: '+GOALS[g].t)):[el('span',{class:'dim'},'The balance is in a healthy range.')])):null,
    lv?.length?el('div',{class:'did'},el('h4',{},'Snapshot volumes'),el('ul',{},...S.levels.map((v,i)=>{const mid=[...lv].sort((a,b)=>a-b)[lv.length>>1],d=v-mid,lead=/lead|solo|soar/i.test(S.pr.snaps[i].name);return el('li',{},el('b',{},S.pr.snaps[i].name),' ',v==null?'not heard':(d>0?'+':'')+d.toFixed(1)+' dB',v==null?null:el('span',{},lead?(d<2?'A lead usually wants 2 to 4 dB more. Switch to it and use “Lead not loud enough”.':'Good lead level.'):Math.abs(d)>2.5?'Noticeably '+(d>0?'louder':'quieter')+' than the rest. Adjust the Level of a drive or compressor used only here.':'In line with the rest.'))}))):null)}
/* names and lights shown on the pedal itself */
async function editSnaps(){await settle();const rows=S.pr.snaps.map((s,i)=>{const n=el('input',{value:s.name,maxlength:10,'aria-label':'Name of snapshot '+'ABCD'[i]}),c=el('select',{'aria-label':'Light for snapshot '+'ABCD'[i]},...LIGHTS.map(([t],k)=>el('option',{value:k,selected:k===(s.color||0)},t))),d=el('i',{class:'lt'});const p=()=>d.style.setProperty('--l',LIGHTS[+c.value][1]);c.onchange=p;p();return{n,c,p,row:el('div',{class:'nl'},el('b',{},'ABCD'[i]),n,c,d)}});
  const easy=el('button',{onclick:()=>{const nm=rows.map((r,i)=>/^snapshot \d$/i.test(r.n.value)?['CLEAN','DRIVE','LEAD','SWELL'][i]:r.n.value.toUpperCase());roleColors(nm).forEach((c,i)=>{rows[i].n.value=nm[i];rows[i].c.value=c;rows[i].p()})}},'Simplify for me');
  const r=await ask('Names and lights on the pedal',['These show on the POD Go in Snapshot mode. Short names and matching lights are easiest to read from standing height.',easy,el('div',{class:'nls'},...rows.map(r=>r.row)),el('p',{class:'dim'},'Green is clean, yellow is driven, red is lead and blue is swells, so every preset reads the same way.')],[['Cancel',null],['Put on pedal',()=>rows.map(r=>({name:r.n.value.replace(/[^\x20-\x7e]/g,'').trim(),color:+r.c.value})),1]]);
  if(!r)return;const ok=await work('Updating the pedal',async step=>{for(let i=0;i<4;i++){step(i/4,r[i].name);const s=S.pr.snaps[i];if(r[i].name&&r[i].name!==s.name)await S.pd.snapName(i,r[i].name);if(r[i].color!==(s.color||0))await S.pd.snapColor(i,r[i].color)}await sleep(100);await refresh();S.dirty=true;return true});
  if(ok)say('Names and lights updated. Press Save to keep them.','ok');else if(S.pd)try{await refresh()}catch{}render()}
/* moving effects */
function near(b,dir){const ok=S.pr.blocks.filter(x=>x.empty||(!x.looper&&MODELS.get(x.id)?.group==='Effect')).map(x=>x.raw),i=ok.indexOf(b.raw);return ok[i+dir]}
async function move(b,dir){const to=near(b,dir);if(!to||S.busy)return;await settle();mark();const a=b.raw,all=S.pr.snaps.map(s=>[s.on[a],s.on[to]]),cur=S.pr.snap,t={...snapState(S.pr),snaps:null},x=t.blocks.find(k=>k.raw===a),y=t.blocks.find(k=>k.raw===to);t.blocks[t.blocks.indexOf(x)]={...y,raw:a};t.blocks[t.blocks.findIndex(k=>k.raw===to)]={...x,raw:to};
  await work('Moving '+mdl(b).name,async step=>{await applyState(S.pd,S.pr,t);for(let i=0;i<4;i++)if(i!==cur){step((i+1)/5,'Snapshot '+(i+1));await S.pd.snapshot(i);await sleep(50);await S.pd.bypass(to,all[i][0]);if(!y.empty)await S.pd.bypass(a,all[i][1])}await S.pd.snapshot(cur);await sleep(80);await refresh();S.sel=to;S.undo=[];S.redo=[];S.dirty=true});render()}
async function setTempo(v){if(!(v>=40&&v<=240)){draw();return}if(S.demo){S.pd.link.dev.ed.tempo=v;S.pr.tempo=v;S.dirty=true;draw();return}try{await Midi.tempo(v);S.pr.tempo=v;S.dirty=true;say('Tempo set to '+v+' BPM','ok')}catch(e){fail(e)}draw()}
/* songs and stage view */
function drawSongs(L){const mv=(i,d)=>{const[x]=songs.splice(i,1);songs.splice(i+d,0,x);keepSongs();drawList()};
  L.replaceChildren(...[el('button',{class:'wide',disabled:!S.act||S.act.setlist!==1,onclick:()=>editSong()},'Add a song'),songs.length?el('button',{class:'wide main',disabled:!S.pd,onclick:buildSet},'Put set on pedal'):null,songs.length&&songs.every((g,i)=>g.tone===SET[i]?.[1])?null:el('button',{class:'wide',onclick:loadSet},'Load Jan 2 and 3 set'),...(songs.length?songs.map((g,i)=>el('div',{class:'tone'},el('h3',{},g.title),el('p',{},(liveSlot(g)==null?'Tone: '+g.tone:slotName(liveSlot(g))+' '+(S.names.user[liveSlot(g)]||g.preset||''))+', '+g.bpm+' BPM'),el('div',{class:'mini'},el('button',{disabled:!S.pd,onclick:()=>playSong(i)},'Load'),el('button',{onclick:()=>editSong(i)},'Edit'),el('button',{'aria-label':'Move '+g.title+' up',disabled:!i,onclick:()=>mv(i,-1)},'↑'),el('button',{'aria-label':'Move '+g.title+' down',disabled:i===songs.length-1,onclick:()=>mv(i,1)},'↓')))):[el('p',{class:'dim pad'},'Line up the songs for a service or gig, each with its preset, snapshot and tempo. Then put the set on the pedal so one press moves to the next song, or press Stage for big buttons here.')])].filter(Boolean))}
async function editSong(i){const g=songs[i]||{title:'',slot:S.act.slot,snap:S.pr.snap,bpm:Math.round(S.pr.tempo),notes:''},f={};const F=(k,l,e)=>{f[k]=e;e.id='g'+k;return[el('label',{for:'g'+k},l),e]};
  const names=S.names.user.length?S.names.user:Array.from({length:128},(_,n)=>n===g.slot?g.preset||'':'');
  const body=[...F('title','Song',el('input',{value:g.title,maxlength:60})),...F('slot','Preset',el('select',{},...(g.tone?[el('option',{value:'t',selected:true},'Built-in tone: '+g.tone)]:[]),...names.map((n,k)=>el('option',{value:k,selected:!g.tone&&k===g.slot},slotName(k)+'  '+n)))),...F('snap','Start on snapshot',el('select',{},...[0,1,2,3].map(k=>el('option',{value:k,selected:k===g.snap},String(k+1))))),...F('bpm','BPM',el('input',{type:'number',min:40,max:240,value:g.bpm})),...F('notes','Notes',el('input',{value:g.notes,placeholder:'Capo 2, swell into the bridge',maxlength:140}))];
  const x=await ask(songs[i]?'Edit song':'Add a song',body,[...(songs[i]?[['Delete','del']]:[]),['Cancel',null],['Save song',()=>{if(!f.title.value.trim()){f.title.focus();return}const kt=f.slot.value==='t';return{title:f.title.value.trim(),...(kt?{tone:g.tone,name:g.name,dst:g.dst}:{slot:+f.slot.value,preset:names[+f.slot.value]}),snap:+f.snap.value,bpm:Math.min(240,Math.max(40,+f.bpm.value||120)),notes:f.notes.value.trim()}},1]]);
  if(!x)return;if(x==='del')songs.splice(i,1);else if(songs[i])songs[i]=x;else songs.push(x);keepSongs();drawList();btns()}
const pn=g=>short(g.name||g.title),toneOf=g=>g.tone?tones.find(t=>t.name===g.tone):null;
async function loadSet(){if(songs.length&&!await ask('Replace the song list?','Your current list of '+songs.length+' songs will be replaced. Presets on the pedal are not touched.',[['Cancel',null],['Replace list',1,1]]))return;songs=SET.map(([title,tone,bpm,notes])=>({title,name:tone,tone,bpm,snap:0,notes}));keepSongs();drawList();btns();say('Jan 2 and 3 set loaded. Connect the pedal, then press Put set on pedal.','ok')}
const short=t=>t.replace(/[^\x20-\x7e]/g,'').trim().slice(0,16)||'Song';
const liveSlot=g=>g.dst!=null&&S.names.user[g.dst]===pn(g)?g.dst:g.slot;
/** Copy each song's preset into back-to-back slots, so the pedal's Up switch is "next song". */
async function buildSet(){
  if(!await leaveOk())return;await settle();const n=songs.length,N=S.names.user,src=new Set(songs.filter(g=>!toneOf(g)).map(g=>g.slot)),prev=songs[0].dst;
  const fits=k=>k+n<=128&&songs.every((_,j)=>!src.has(k+j)),blank=k=>fits(k)&&songs.every((_,j)=>!wasUsed(N[k+j]));
  const all=[...Array(128).keys()].filter(fits);if(!all.length){fail(Error('There is no run of '+n+' slots free of the presets these songs use.'));return}
  const pickd=prev!=null&&fits(prev)&&liveSlot(songs[0])===prev?prev:all.find(k=>blank(k)&&k%4===0)??all.find(blank)??all[all.length-1];
  const sel=el('select',{id:'bs'},...all.map(k=>el('option',{value:k,selected:k===pickd},slotName(k)+' to '+slotName(k+n-1)+(blank(k)?', empty':'')))),w=el('p',{class:'warn'}),warn=()=>{const k=+sel.value,u=N.slice(k,k+n).filter(wasUsed);w.textContent=u.length?'This replaces '+u.length+(u.length===1?' preset: ':' presets: ')+u.join(', ')+'. Safety copies go in the Tones tab.':'These slots are empty, so nothing is replaced.'};sel.onchange=warn;warn();
  const k=await ask('Put set on pedal',['Each song gets its own copy, named after the song and in order, starting on the right snapshot and tempo. Your original presets stay where they are.',el('label',{for:'bs'},'Slots to use'),sel,w],[['Cancel',null],['Put on pedal',()=>({k:+sel.value}),1]]);if(!k)return;
  let midi=null;const diff=[];const ok=await work('Putting your set on the pedal',async step=>{
    for(let i=0;i<n;i++){const g=songs[i],d=k.k+i;step(i/n,(i+1)+' of '+n+': '+g.title);if(wasUsed(N[d]))await keepCopy(d,'set');
      const tn=toneOf(g);if(g.tone&&!tn)throw Error('The tone for '+g.title+' is missing.');
      if(tn){const free=N.findIndex((x,j)=>!wasUsed(x)&&(j<k.k||j>=k.k+n));await S.pd.recall(1,free>=0?free:d);await sleep(250);const t=fitTone(tn,pref.pickup,pref.out),res=await applyTone(S.pd,t,readPreset(await S.pd.current()),(v,m)=>step((i+v)/n,(i+1)+' of '+n+': '+g.title+'. '+m)),bad=checkTone(t,res.plan,readPreset(await S.pd.current()));if(bad.length){log(g.title+': '+bad.join(', '));diff.push(g.title)}}
      else{await S.pd.recall(1,g.slot);await sleep(250)}
      await S.pd.snapshot(g.snap);await sleep(80);
      if(S.demo)S.pd.link.dev.ed.tempo=g.bpm;else if(!midi)try{await sleep(await Midi.tempo(g.bpm))}catch(e){midi=e.message}
      await S.pd.save(d,pn(g));await sleep(250)}
    step(.95,'Checking');S.names.user=await S.pd.names(1);const bad=songs.filter((g,i)=>S.names.user[k.k+i]!==pn(g));if(bad.length)throw Error('These songs did not save: '+bad.map(g=>g.title).join(', ')+'. Check the slots before you play.');
    songs.forEach((g,i)=>g.dst=k.k+i);keepSongs();await S.pd.recall(1,k.k);await sleep(200);await refresh();fresh_();S.dirty=false;return true});
  if(!ok){if(S.pd)try{S.names.user=await S.pd.names(1);await refresh()}catch{}render();return}render();say('Set is on the pedal, '+slotName(k.k)+' to '+slotName(k.k+n-1),'ok');
  await ask('One-time setup on the POD Go',[el('p',{},'Press both PAGE buttons together, press Knob 5 (Global Settings), then open Switches/Pedals.'),el('ul',{},el('li',{},el('b',{},'Snapshot Mode: '),'Manual'),el('li',{},el('b',{},'Up/Down Switches: '),'Presets')),'Then go into Snapshot mode. A to D change parts of the song, and Up goes to the next song.'+(midi?' The tempos could not be set ('+midi+'), so tap them in.':'')+(diff.length?' The pedal did not take every setting for '+diff.join(', ')+', so listen to those first.':'')],[['Done',1,1]])}
async function playSong(i){const g=songs[i];if(!g||!S.pd||S.busy)return;if(liveSlot(g)==null){closeStage();const t=toneOf(g);if(t)await useTone(t);return}if(!await leaveOk())return;await settle();S.song=i;S.quiet=Infinity;S.busy='song';$('#stage').classList.add('load');
  try{await S.pd.recall(1,liveSlot(g));await sleep(150);if(g.snap)await S.pd.snapshot(g.snap);await sleep(60);await refresh();fresh_();S.dirty=false;if(S.demo){S.pd.link.dev.ed.tempo=S.pr.tempo=g.bpm}else Midi.tempo(g.bpm).then(()=>{if(S.pr)S.pr.tempo=g.bpm}).catch(fail);say(g.title+' is ready','ok')}catch(e){fail(e)}finally{S.busy=null;S.quiet=performance.now()+800;$('#stage').classList.remove('load')}render();drawStage()}
function closeStage(){$('#stage').hidden=true}
function openStage(){$('#stage').hidden=false;drawStage();if(S.song==null||!songs[S.song])playSong(0);$('#stage').focus()}
function drawStage(){const s=$('#stage');if(s.hidden||!S.pr)return;const i=S.song??0,g=songs[i];if(!g)return;
  s.replaceChildren(el('div',{class:'stop'},el('span',{},(i+1)+' of '+songs.length),el('span',{},el('button',{onclick:()=>talk(true)},'Voice'),' ',el('button',{onclick:closeStage},'Close'))),el('h2',{},g.title),el('p',{},g.bpm+' BPM, '+S.act.name+(g.notes?'. '+g.notes:'')),el('div',{class:'sg'},...S.pr.snaps.map((n,k)=>el('button',{class:k===S.pr.snap?'on':'',onclick:()=>goSnap(k)},n.name))),el('div',{class:'snav'},el('button',{disabled:!i,onclick:()=>playSong(i-1)},i?'Back: '+songs[i-1].title:'Back'),el('button',{class:'main',disabled:i>=songs.length-1,onclick:()=>playSong(i+1)},songs[i+1]?'Next: '+songs[i+1].title:'Last song')),el('p',{class:'keys'},'Keys: 1 to 4 snapshots, left and right arrows songs, T tuner, Esc close'))}
function foot(){return el('footer',{},el('details',{},el('summary',{},'About and troubleshooting'),el('p',{},'Independent project, not made or supported by Line 6. Edits play right away but are only kept when you press Save. USB notes and model data come from the open-source openpodgo and open-podgoedit projects (MIT License, © 2026 the OpenPODGo contributors and the Open POD Go Edit contributors). The software is provided “as is”, without warranty of any kind.'),el('button',{onclick:()=>download('Tone Bench log.json',JSON.stringify({agent:navigator.userAgent,fw:S.pr?.fw,log:S.log},null,1))},'Save problem log')))}
let fixOff;$('#bTalk').onclick=()=>talk();$('#earX').onclick=()=>ears.stop();$('#earK').onclick=()=>talk(!ears.always);$('#bFix').onclick=()=>{$('#fixer').hidden=false;if(!fixOff){const h=el('div',{id:'fxh'}),r=h.attachShadow({mode:'open'});r.innerHTML=FIXER.html;$('#fixer').append(h);fixOff=FIXER.run(r)}$('#fClose').focus()};$('#fClose').onclick=()=>{fixOff?.();$('#fixer').hidden=true;$('#bFix').focus()};$('#bConn').onclick=()=>connect();$('#bSave').onclick=save;$('#bBackup').onclick=backup;$('#bClaude').onclick=claude;$('#bUndo').onclick=undo;$('#bRedo').onclick=redo;$('#bAB').onclick=compare;$('#bStage').onclick=openStage;$('#q').oninput=drawList;
document.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{const a=$('aside');if(a.classList.contains('open')&&S.tab===b.dataset.t)a.classList.remove('open');else a.classList.add('open');S.tab=b.dataset.t;drawList()});$('#file').onchange=e=>{if(e.target.files[0])loadFile(e.target.files[0]);e.target.value=''};
addEventListener('dragover',e=>{e.preventDefault();document.body.classList.add('drop')});addEventListener('dragleave',e=>{if(!e.relatedTarget)document.body.classList.remove('drop')});addEventListener('drop',e=>{e.preventDefault();document.body.classList.remove('drop');if(e.dataTransfer.files[0])loadFile(e.dataTransfer.files[0])});
addEventListener('beforeunload',e=>{if(S.dirty)e.preventDefault()});addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='s'){e.preventDefault();if(S.pr&&!S.busy)save();return}if($('#dlg').open)return;const typing=/INPUT|TEXTAREA|SELECT/.test(e.target.tagName);if((e.ctrlKey||e.metaKey)&&!typing&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo();return}if($('#stage').hidden)return;if(/^[1-4]$/.test(e.key))goSnap(+e.key-1);if(e.key==='ArrowRight'&&S.song<songs.length-1)playSong(S.song+1);if(e.key==='ArrowLeft'&&S.song>0)playSong(S.song-1);if(e.key==='Escape')closeStage();if(e.key.toLowerCase()==='t'&&!S.demo)Midi.tuner().catch(fail)});
render();
