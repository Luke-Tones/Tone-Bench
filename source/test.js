const fs=require('fs'),vm=require('vm'),assert=require('assert');
const src=fs.readFileSync('core.js','utf8')+fs.readFileSync('mock.js','utf8')+fs.readFileSync('coach.js','utf8')+fs.readFileSync('voice.js','utf8')+fs.readFileSync('pedals.js','utf8')+fs.readFileSync('snaps.js','utf8')+`
;globalThis.X={like,keyOf,canVary,viewSnap,scopeOnly,scopeAll,editEach,tailor,balance,whereIn,swapKeys,modelOf,roleOf,coachAll,withState,scanNames,Midi,Draft,PEDALS,findPedals,planPedal,makePedal,pedalVals,understand,loadCatalog,MODELS,BYSYM,toneFromPgp,toneFromPreset,readPreset,applyTone,checkTone,planTone,Pedal,MockDevice,blankPreset,presetFromTone,frame,mp,Flt,pack,unpack,show,wire,HS,WS,ES,OPEN_PRESETS,openObj,readEvent,GOALS,coach,inspect,goalsFrom,applyState,snapState,toPgp,fitTone,num};`;
vm.runInThisContext(src);const X=globalThis.X;X.loadCatalog(JSON.parse(fs.readFileSync('catalog.json')));
const h=b=>Buffer.from(b).toString('hex'),{mp,Flt}=X;
(async()=>{
 {const T=fs.readdirSync('../presets').map(f=>X.toneFromPgp(JSON.parse(fs.readFileSync('../presets/'+f)))),pr=X.readPreset(new X.MockDevice([X.presetFromTone(T.find(t=>t.name==='All Glory'))]).blob(X.presetFromTone(T.find(t=>t.name==='All Glory')))),c={pr,sel:6,tones:T,songs:[{title:'How Great Thou Art'},{title:'God With Us'}]},U=s=>{const r=X.understand(s,c);return r?[r.do,r.i,r.raw,r.on,r.dir,r.v,r.by].filter(x=>x!=null).join(' '):'none'};
 for(const[s,w]of Object.entries({'Less harsh':'coach','more sustain please':'coach','it sounds muddy':'coach','lead louder':'coach','more reverb':'coach','less delay':'coach','Undo that.':'undo','next song':'song 1','previous song':'song -1','go to swell':'snap 1','Big':'snap 3','snapshot two':'snap 1','snapshot C':'snap 2','Turn on the delay':'toggle 9 true','turn the reverb off':'toggle 10 false','Minotaur on':'toggle 4 true','turn off the noise gate':'gate false','drive to 6':'knob 0 6 6','set drive to 6':'knob 0 6 6','turn up the bass':'knob 1 6 up','treble down a bit':'knob 3 6 down','turn the reverb up':'knob 4 10 up','set the delay to five':'knob 2 9 5','tempo 72':'tempo 72','set the tempo to 115':'tempo 115','load Brewster lead':'tone '+T.findIndex(t=>t.name==='Brewster Lead'),'play How Great Thou Art':'goto 0','save it':'save','stop listening':'stop','turn on the flanger':'unknown','what time is lunch':'none','amazing grace how sweet the sound':'none'}))if(U(s)!==w)console.log('VOICE',s,'| got',U(s),'| want',w)}

 // recorded frames from the published protocol notes
 assert.equal(h(X.frame('write',6,5,4,0x105b,mp(102,2001,100,30,101,mp(98,6,29,true,26,0,28,0,119,new Flt(.9))))),'27000018 8010ed03 00050004 5b100000 01000600 17000000 8366cd07d1641e65856206 1dc31a001c0077ca3f66666600'.replace(/ /g,''));
 assert.equal(h(X.frame('write',6,0x3e,4,0x1fe8,mp(102,1016,100,71,101,mp(107,1,108,36,109,'New Preset\0')))),'2a0000188010ed03003e0004e81f0000010006001a0000008366cd03f8644765836b016c246dab4e6577205072657365740000 00'.replace(/ /g,''));
 assert.equal(h(X.frame('write',6,0x77,4,0x458b,mp(102,0x456,100,77,101,new Map()))),'190000188010ed03007700048b45000001000600090000008366cd0456644d6580000000');
 assert.deepEqual(X.HS.map(x=>x.length),[20,28,16,36,16]);assert.deepEqual(X.WS.map(x=>x.length),[20,28,16,36]);assert.deepEqual(X.ES.map(x=>x.length),[20,28,16]);assert.equal(X.OPEN_PRESETS.length,36);
 console.log('recorded frames match');
 const tones=fs.readdirSync('../presets').map(f=>X.toneFromPgp(JSON.parse(fs.readFileSync('../presets/'+f))));
 const pres=[X.blankPreset(),X.presetFromTone(tones[0])];const dev=new X.MockDevice(pres);
 const logs=[];const pd=new X.Pedal(dev,m=>logs.push(m));await pd.connect();
 const names=await pd.names(1);assert.equal(names.length,128);assert.equal(names[1],tones[0].name);
 assert.equal((await pd.names(0))[127],'Factory 128');
 const act=await pd.active();assert.equal(act.name,'New Preset');
 await pd.openEvents();
 for(const t of tones){
  const pr=X.readPreset(await pd.current());const t0=Date.now();const r=await X.applyTone(pd,t,pr);assert.deepEqual(r.notes,[]);
  const after=X.readPreset(await pd.current());assert.deepEqual(X.checkTone(t,r.plan,after),[]);assert.equal(new Set(after.snaps.map(s=>s.color)).size,4);assert.deepEqual(after.snaps.map(s=>s.name),t.snaps.map(s=>s.name.slice(0,10)));
  console.log('applied + verified',t.name,Date.now()-t0,'ms');
 }
 // every coach goal, on every tone, at every size: pedal accepts it, and undo restores it exactly
 let cn=0,empty=[];for(const t of tones){await pd.recall(1,0);let p=X.readPreset(await pd.current());await X.applyTone(pd,t,p);p=X.readPreset(await pd.current());const b0=JSON.stringify(X.snapState(p));for(const g in X.GOALS)for(const s of[.5,1.7]){const was=X.snapState(p),d=X.coach(g,p,s);if(!d.notes.length)empty.push(t.name+'/'+g);await X.applyState(pd,p,d.t);const live=X.readPreset(await pd.current());assert.deepEqual(X.snapState(live),X.snapState(p));await X.applyState(pd,p,was);cn++}assert.equal(JSON.stringify(X.snapState(X.readPreset(await pd.current()))),b0);const f=X.inspect(p);for(const k of f)if(k.fix)assert(k.fix().notes.length,k.title);console.log(t.name,'| check:',f.map(k=>k.title).join('; ')||'clean');const rt=X.toneFromPgp(X.toPgp(p,t.name,JSON.parse(fs.readFileSync('../presets/Brewster Lead.pgp'))));assert.deepEqual(rt.blocks.map(b=>b.m.sym),t.blocks.map(b=>b.m.sym));for(const o of['hb','ml'])X.fitTone({...t,pickup:o==='hb'?'ml':'hb'},o,'pa')}
 console.log(cn,'coach runs applied and undone; no effect:',empty);const blank=X.blankPreset(),bp=X.readPreset(dev.blob(blank));console.log('blank:',X.inspect(bp).map(k=>k.title));assert.deepEqual(X.goalsFrom('less harsh, more sustain'),['harsh','sustain']);console.log(X.goalsFrom('warmer and wider'),X.goalsFrom('too much reverb'),X.goalsFrom('less gain'),X.goalsFrom('more bass'));await pd.recall(1,0);
 // custom pedals: every one, on every tone, goes in, is recognised after a round trip, turns, and undoes exactly
 {let n=0;for(const ped of X.PEDALS)for(const[j,pt]of ped.parts.entries()){const m=X.BYSYM.get(pt.sym);assert(m,pt.sym);for(const[k,v]of[...Object.entries(pt.set),...ped.knobs.flatMap(q=>q.map.filter(r=>r[0]===j).flatMap(r=>[[r[1],r[2]],[r[1],r[3]]]))]){const q=m.params.find(p=>p.key===k);assert(q,pt.sym+' '+k);if(typeof v==='number')assert(v>=q.min&&v<=q.max,pt.sym+' '+k+' '+v);assert.equal(typeof v==='boolean',q.vt===2,k)}}
  for(const t of tones){await pd.recall(1,0);let p=X.readPreset(await pd.current());await X.applyTone(pd,t,p);for(const ped of X.PEDALS){p=X.readPreset(await pd.current());const b0=JSON.stringify(X.snapState(p)),old=X.snapState(p),plan=X.planPedal(ped,p);assert(!plan.error,t.name+' '+ped.name+' '+plan.error);await X.applyState(pd,p,plan.t);
    let q=X.readPreset(await pd.current()),f=X.findPedals(q,X.PEDALS).find(f=>f.ped===ped);assert(f,'not recognised '+ped.name+' in '+t.name);assert.deepEqual(f.snaps,plan.onIn);f.pos.forEach((x,i)=>assert(Math.abs(x-ped.knobs[i].at)<.01));assert(f.on);assert.equal(X.findPedals(q,X.PEDALS).length,1);
    const to=ped.knobs.map((_,i)=>[9.3,.4,7.7][i]),st=X.snapState(q);f.raws.forEach((r,j)=>st.blocks.find(b=>b.raw===r).vals=X.pedalVals(ped,to,j));await X.applyState(pd,q,st);f=X.findPedals(X.readPreset(await pd.current()),X.PEDALS)[0];f.pos.forEach((x,i)=>assert(Math.abs(x-to[i])<.01));
    q=X.readPreset(await pd.current());await X.applyState(pd,q,old);assert.equal(JSON.stringify(X.snapState(X.readPreset(await pd.current()))),b0,'undo '+ped.name+' '+t.name);n++}
    const fp=X.findPedals(X.readPreset(await pd.current()),X.PEDALS);assert.equal(fp.length,0,t.name+' falsely shows '+fp[0]?.ped.name)}
  const a=X.BYSYM.get('HD2_DistTeemahMono'),v=x=>({id:a.id,pre:true,vals:a.params.map(p=>X.wire(p,p.key==='Gain'?x:p.def))}),mk=X.makePedal('Mine','More','#ffffff',[v(.2)],[v(.8)]);assert(Math.abs(X.num(X.pedalVals(mk,[5],0)[0])-.5)<1e-6);assert.throws(()=>X.makePedal('x','y','#fff',[v(.2)],[v(.2)]));
  const V=s=>{const r=X.understand(s,{pr:X.readPreset(await0),tones,songs:[],peds:X.PEDALS});return r.do+r.i+(r.on??'')},await0=await pd.stored(1,1);assert.equal(V('add the long note pedal'),'pedal1');assert.equal(V('turn off soft landing'),'stomp3false');assert.equal(V('Anthem on'),'stomp2true');console.log(n,'custom pedal runs passed')}
 await pd.save(5,'Test Save');assert.equal((await pd.names(1))[5],'Test Save');
 assert.equal(await pd.stored(1,90),null);
 const back=X.toneFromPreset(X.readPreset(await pd.stored(1,5)),'x');await pd.recall(1,0);let pr=X.readPreset(await pd.current());let r=await X.applyTone(pd,back,pr);assert.deepEqual(X.checkTone(back,r.plan,X.readPreset(await pd.current())),[]);
 dev.turn(6,0,new Flt(.77));let ev=[];for(let i=0;i<20;i++){ev.push(...await pd.poll())}assert(ev.some(e=>e.t==='param'&&e.raw===6&&Math.abs(e.v.v-.77)<1e-6));
 // several wishes at once build on each other, at every pairing
 {const p=X.readPreset(dev.blob(dev.ed)),K=Object.keys(X.GOALS);for(const a of K)for(const b of K){const d=X.coachAll([a,b],p,1,'');assert.equal(d.t.snaps.length,4);assert(d.t.snaps.every(s=>Array.isArray(s)&&s.length>10),a+b)}
  const P={'less harsh, more sustain':'harsh,sustain','on the humbucker':'hb','brighter':'dull','make everything brighter':'dull','make it bright':'dull','too bright':'harsh','less bright':'harsh','not bright enough':'dull','less sustain':'','more sustain':'sustain','make it sing':'sustain','single coil':'tele','less aggressive':'lessgain','more aggressive':'moregain','too heavy':'lessgain','heavier':'moregain','too warm':'muddy','warmer':'thin','too thin':'thin','something is off':'','less volume':'','more volume':'louder','lead louder':'louder','too loud':'','humming':'noisy','it hums':'noisy','too much hiss':'noisy','less delay':'wet','more reverb':'dry','too much echo':'wet','too muddy':'muddy','too dark':'dull','clean it up':'lessgain','ready for the PA':'pa','lost in the mix':'lost','neck pickup':'tele'};
  for(const[q,w]of Object.entries(P))assert.equal(X.goalsFrom(q).join(),w,q);
  for(const[k,g]of Object.entries(X.GOALS))assert(X.goalsFrom(g.t).includes(k),'button words: '+g.t);
  const wet=X.coach('wet',p,1,'less delay');assert(wet.notes.every(n=>!/Plate|Ganymede|Plateaux|Searchlights|Reverb/i.test(n.what)),JSON.stringify(wet.notes));console.log('wording ok')}
 // the real pedal: channels dropped after 4 s, and a preset change it only claims to make
 {const d=new X.MockDevice([...tones.map(X.presetFromTone)]);d.quirk={idle:900};const q=new X.Pedal(d,()=>{});await q.connect();await q.names(1);await q.active();await q.openEvents();await q.bypass(6,true);
  const P=performance.now;let skew=0;performance.now=()=>P.call(performance)+skew;const quiet=async()=>{skew+=5000};await quiet();let t0=P.call(performance);await q.bypass(6,false);assert(P.call(performance)-t0<700,'write after silence took '+(P.call(performance)-t0));assert.equal(X.readPreset(await q.current()).blocks[5].on,false);
  await quiet();let got=await q.poll();assert(got.some(e=>e.t==='sync'),'asks for a fresh look');d.turn(6,0,new Flt(.33));got=[];for(let i=0;i<30&&!got.length;i++){skew+=50;got.push(...await q.poll())}assert(got.some(e=>e.t==='param'),'live updates work again');
  d.quirk={stick:2};assert.equal((await q.load(1,3)).slot,3);d.quirk={stick:9};await assert.rejects(()=>q.load(1,5),/did not switch/);d.quirk={};performance.now=P;console.log('bad-day pedal ok')}
 {const part=X.pack(new Map());assert.deepEqual(X.scanNames(Uint8Array.from(part)),[])}
 // ---- per-snapshot knobs ----
 {const g=(s,f)=>assert.equal(h(f),s.replace(/ /g,'')); // frames captured from POD Go Edit 2.50
  g('25000018 8010ed03 00380004 3d2d0000 01000600 15000000 8366cd03f064256586 6203 1dc3 1a00 1c00 4a0b 4700 000000',X.frame('write',6,0x38,4,0x2d3d,mp(102,1008,100,37,101,mp(98,3,29,true,26,0,28,0,74,11,71,0))));
  g('21000018 8010ed03 0039000c 6c2d0000 01000600 11000000 8366cd03f164246584 6203 1dc3 1a00 1c00 000000',X.frame('write',6,0x39,0x0c,0x2d6c,mp(102,1009,100,36,101,mp(98,3,29,true,26,0,28,0))));
  await pd.recall(1,0);const body=op=>{const f=dev.sent.filter(f=>f[6]===0xed&&f.length>30).map(f=>[f[11],X.unpack(f,24).value]).filter(x=>x[1].get(100)===op).pop();return[f[0],h(X.pack(f[1].get(101)))]};
  await pd.assign(6,2);assert.deepEqual(body(37),[4,'8662061dc31a001c024a0b4702']);await pd.unassign(6,2);assert.deepEqual(body(36),[12,'8462061dc31a001c02'])}
 {for(const f of fs.readdirSync('fixtures').filter(f=>f.endsWith('.bin'))){const b=new Uint8Array(fs.readFileSync('fixtures/'+f)),p=X.readPreset(b.slice(Buffer.from(b).indexOf('l6-helix')-1));assert.equal(p.snaps.length,4);assert.deepEqual(p.par,{});assert(Object.values(p.ctl).some(c=>c.num===1)&&Object.values(p.ctl).some(c=>c.num===2),f);
   for(const k of p.blocks.filter(b=>!b.empty)){const m=X.modelOf(k);assert(m,f);assert.equal(k.main,m.main,m.name);assert.equal(k.vals.length,m.params.length,m.name)}const vol=p.blocks.find(b=>X.modelOf(b)?.group==='Vol');assert(!X.canVary(p,vol.raw,0));assert(Object.keys(p.fs).length>0,f);
   const t=X.toneFromPreset(p,'real');for(const t2 of[t,X.toneFromPgp(X.toPgp(p,'real',JSON.parse(fs.readFileSync('../presets/All Glory.pgp'))))])for(const b of t2.blocks)if(p.fs[b.pos+1]<6)assert.equal(b.fs,p.fs[b.pos+1],f+' switch')}
  console.log('real presets read')}
 {let n=0;const V=p=>Object.fromEntries(Object.entries(p.par).map(([k,v])=>[k,v.map(X.num)])),now=async()=>X.readPreset(await pd.current());
  for(const t of tones){await pd.recall(1,0);await X.applyTone(pd,t,await now());let p=await now();const b0=JSON.stringify(X.snapState(p)),start=X.snapState(p);assert.deepEqual(p.par,{},t.name+' left something behind');
   for(const s of[0,2])for(const g of['harsh','moregain','sustain','dry','louder']){ // only this snapshot
    await pd.snapshot(s);p=await now();const was=[0,1,2,3].map(i=>X.viewSnap(p,i)),d=X.coach(g,p,1);if(!d.notes.length)continue;const st=X.scopeOnly(p,d.t);await X.applyState(pd,p,st);const q=await now();assert.equal(q.snap,s);assert.deepEqual(V(q),V(st),t.name+' '+g);
    for(let i=0;i<4;i++){await pd.snapshot(i);const r=await now(),w=i===s?X.viewSnap({...p,...st,snaps:p.snaps},s):was[i];for(const b of was[i].blocks){if(b.empty)continue;const c=r.blocks.find(x=>x.raw===b.raw);if(i!==s){assert.equal(c.on,b.on,t.name+' '+g+' on in '+i);c.vals.forEach((v,x)=>{if(x<c.main)assert.equal(X.num(v),X.num(b.vals[x]),t.name+' '+g+' changed '+X.modelOf(c).name+' '+X.modelOf(c).params[x].key+' in snapshot '+i)})}}}n++}
   await pd.snapshot(1);p=await now();const d=X.tailor(p);assert(d.notes.length,t.name);await X.applyState(pd,p,d.t);let q=await now();assert.deepEqual(V(q),V(d.t),t.name+' tailor');
   const lead=q.snaps.findIndex(s=>X.roleOf(s.name)==='lead'),cab=q.blocks.find(b=>X.modelOf(b)?.group==='Cab'),lv=X.keyOf(cab.raw,X.modelOf(cab).params.findIndex(x=>x.key==='Level'));if(lead>=0)assert(X.num(q.par[lv][lead])>Math.min(...q.par[lv].map(X.num)),t.name+' lead louder');
   // a copy of it, loaded over another tone, and an exported file, carry the same values
   const copy=X.toneFromPreset(q,'copy'),file=X.toneFromPgp(JSON.parse(JSON.stringify(X.toPgp(q,'file',JSON.parse(fs.readFileSync('../presets/All Glory.pgp'))))));
   for(const c of[copy,file]){await pd.recall(1,1);p=await now();await X.applyTone(pd,tones[3],p);p=await now();const r=await X.applyTone(pd,c,p);assert.deepEqual(r.notes,[]);const z=await now();assert.deepEqual(X.checkTone(c,r.plan,z),[],t.name);const names=(pr)=>Object.entries(pr.par).map(([k,v])=>{const[a,i]=k.split(':').map(Number),b=pr.blocks.find(b=>b.raw===a);return X.modelOf(b).name+X.modelOf(b).params[i].key+v.map(x=>X.num(x).toFixed(4))}).sort();assert.deepEqual(names(z),names(q),t.name)}
   // a plain tone loaded over it leaves no per-snapshot values behind
   p=await now();await X.applyTone(pd,t,p);p=await now();assert.deepEqual(p.par,{},t.name+' leftovers');
   await pd.recall(1,0);await X.applyTone(pd,t,await now());p=await now();assert.equal(JSON.stringify(X.snapState(p)),b0);await X.applyState(pd,p,d.t);p=await now();await X.applyState(pd,p,start);assert.equal(JSON.stringify(X.snapState(await now())),b0,t.name+' undo')}
  // all snapshots, when one knob already differs: each moves from where it is
  let p=await now();const amp=p.blocks.find(b=>X.modelOf(b)?.group==='Amp').raw,ti=X.modelOf(p.blocks[amp-1]).params.findIndex(x=>x.key==='Treble'),k=X.keyOf(amp,ti);let st=X.snapState(p);st.par[k]=[.2,.4,.6,.8].map(x=>new Flt(x));st.blocks.find(b=>b.raw===amp).vals[ti]=st.par[k][p.snap];await X.applyState(pd,p,st);p=await now();
  const d=X.coach('harsh',p,1),all=X.scopeAll(p,d.t,v=>X.coach('harsh',v,1).t);assert.deepEqual(all.par[k].map(x=>+X.num(x).toFixed(3)),[.13,.33,.53,.73]);await X.applyState(pd,p,all);p=await now();assert.deepEqual(p.par[k].map(x=>+X.num(x).toFixed(3)),[.13,.33,.53,.73]);
  // same everywhere again
  st=X.snapState(p);delete st.par[k];await X.applyState(pd,p,st);p=await now();assert.deepEqual(p.par,{});for(let i=0;i<4;i++){await pd.snapshot(i);assert.equal(+X.num((await now()).blocks[amp-1].vals[ti]).toFixed(3),.13)}
  // swapping two effects takes values, pedal and switch assignments along
  await pd.snapshot(0);p=await now();const di=p.blocks.filter(b=>X.modelOf(b)?.cat==='Dist'||X.modelOf(b)?.cat==='Dyn')[0].raw;await pd.footswitch(di,4);await pd.assign(di,1,2,.2,.7);p=await now();st=X.snapState(p);st.par[X.keyOf(di,0)]=[.1,.2,.3,.4].map(x=>X.like(p.blocks[di-1].vals[0],x));st.blocks[di-1].vals[0]=st.par[X.keyOf(di,0)][0];await X.applyState(pd,p,st);p=await now();const orig=JSON.stringify(X.snapState(p)),o=X.snapState(p);
  const sw=X.snapState(p),to=di===3?4:3,a=sw.blocks[di-1],b=sw.blocks[to-1];sw.blocks[di-1]={...b,raw:di};sw.blocks[to-1]={...a,raw:to};for(const s of sw.snaps)[s[di],s[to]]=[s[to],s[di]];X.swapKeys(sw,di,to);await X.applyState(pd,p,sw);p=await now();assert.equal(p.fs[to],4);assert.notEqual(p.fs[di],4);assert.equal(p.ctl[X.keyOf(to,1)].num,2);assert(Math.abs(p.ctl[X.keyOf(to,1)].max-.7)<1e-6);assert.equal(p.par[X.keyOf(to,0)].length,4);await X.applyState(pd,p,o);assert.equal(JSON.stringify(X.snapState(await now())),orig,'swap undone');
  // volumes: everything level, lead 3 dB up
  {const L=tones.find(t=>t.name==='Brewster Lead');await pd.recall(1,0);await X.applyTone(pd,L,await now());p=await now();const lv=[-20,-26,-20,null],b2=X.balance(p,lv),c=p.blocks.find(b=>X.modelOf(b)?.group==='Cab'),ck=X.keyOf(c.raw,X.modelOf(c).params.findIndex(x=>x.key==='Level')),b0=X.num(c.vals[X.modelOf(c).params.findIndex(x=>x.key==='Level')]),after=lv.map((x,i)=>x==null?null:x+X.num(b2.t.par[ck][i])-b0);assert(Math.abs(after[2]-after[0]-3)<=.5&&Math.abs(after[1]-after[0])<=.5,after.join())}
  const sn=['VERSE','CHORUS','LEAD','Big'].map(name=>({name}));for(const[q,w]of Object.entries({'more delay in the lead':'2 more delay','on lead, less harsh':'2 less harsh','less harsh only on the chorus':'1 less harsh','more sustain':'none','on the ml neck':'none','just in the verse more reverb':'0 more reverb','bigger':'none'})){const r=X.whereIn(q,sn);assert.equal(r?r.i+' '+r.rest:'none',w,q)}
  console.log(n,'per-snapshot runs passed')}
 // a refused setting on a new effect is noted, not fatal
 {await pd.recall(1,0);let p=X.readPreset(await pd.current());dev.quirk={refuse:a=>a.get(98)===3&&a.get(28)===1};const pl=X.planPedal(X.PEDALS[0],p);await X.applyState(pd,p,pl.t);assert.equal(pl.t.refused.length,1);dev.quirk={}}
 // taps of an older tempo stop when a newer one starts
 {const sent=[];X.Midi.out={state:'connected',send:(m,t)=>sent.push(t)};const a=X.Midi.tempo(200);await new Promise(r=>setTimeout(r,330));const b=X.Midi.tempo(240);assert.equal(await a,false);assert.equal(await b,true);assert(sent.length>=7&&sent.length<=9,'taps '+sent.length);X.Midi.out=null}
 // channel out of step -> recovers
 dev.wcur+=5;await pd.bypass(6,false);assert.equal(X.readPreset(await pd.current()).blocks[5].on,false);
 // pedal refuses a model -> clear failure
 await pd.recall(1,0);dev.failModel=X.BYSYM.get('HD2_AmpEssexA30').id;await assert.rejects(()=>X.applyTone(pd,tones.find(t=>/Hill/.test(t.name)),X.readPreset(pres&&dev.blob(dev.ed))),/would not load Essex A30/);
 // every model and default can be displayed
 let n=0;for(const m of X.MODELS.values())for(const p of m.params){if(p.def==null)continue;const s=X.show(p,X.wire(p,p.def));assert(s&&!/NaN|undefined|%[^ ]*[fd]/.test(s),m.sym+' '+p.key+' '+s);n++}
 const dl=X.BYSYM.get('HD2_DelaySimpleDelayStereo');console.log(n,'displays ok;',dl.params.map((p,i)=>p.key+'='+X.show(p,X.wire(p,p.def))).join(', '));
 for(const t of tones)for(const b of t.blocks)if('SyncSelect1'in b.params&&b.params.TempoSync1)console.log(t.name,b.m.name,X.show(b.m.params.find(p=>p.key==='SyncSelect1'),b.params.SyncSelect1),b.params.Time,'s @',t.tempo);
 dev.transferIn=()=>Promise.reject(Error('unplugged'));
 console.log('log:',logs);process.exit(0)
})().catch(e=>{console.error(e);process.exit(1)});
