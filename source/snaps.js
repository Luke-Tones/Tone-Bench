/* ---------- Per-snapshot knobs ---------- */
// pr.par: knobs that follow the snapshots, {"block:param": [value in A, B, C, D]}. The entry for the snapshot in use always equals the block's own value.
const keyOf=(raw,i)=>raw+':'+i,unKey=k=>k.split(':').map(Number),sameVal=(a,b)=>a!=null&&b!=null&&num(a)===num(b);
const dropKeys=(t,raw)=>{for(const o of[t.par,t.ctl])for(const k of Object.keys(o||{}))if(unKey(k)[0]===raw)delete o[k]};
/** Exchange everything that belongs to two slots: per-snapshot values, pedal and footswitch assignments. */
function swapKeys(t,a,b){for(const o of[t.par,t.ctl]){const m=Object.entries(o||{}).filter(([k])=>[a,b].includes(unKey(k)[0]));for(const[k]of m)delete o[k];for(const[k,v]of m){const[r,i]=unKey(k);o[keyOf(r===a?b:a,i)]=v}}if(t.fs){const x=t.fs[a],y=t.fs[b];delete t.fs[a];delete t.fs[b];if(y!=null)t.fs[a]=y;if(x!=null)t.fs[b]=x}}
/** Can this knob have its own value in each snapshot? Not if an expression pedal or switch already moves it. */
function canVary(pr,raw,i){const b=pr.blocks.find(b=>b.raw===raw),m=modelOf(b);return!!m&&!b.looper&&i<b.main&&i<b.vals.length&&!pr.ctl?.[keyOf(raw,i)]&&!(['Vol','Wah'].includes(m.group)&&m.params[i].key==='Pedal')}
/** The preset as it sounds in snapshot s. */
function viewSnap(pr,s){if(s===pr.snap)return pr;return{...pr,snap:s,blocks:pr.blocks.map(b=>{if(b.empty)return b;const vals=b.vals&&[...b.vals];for(const[k,v]of Object.entries(pr.par||{})){const[r,i]=unKey(k);if(r===b.raw&&v[s]!=null)vals[i]=v[s]}return{...b,vals,on:pr.snaps[s]?.on[b.raw]??b.on}})}}
const sameBlock=(a,b)=>a&&b&&!a.empty&&!b.empty&&a.id===b.id;
/** Keep a change to the snapshot in use: every other snapshot holds on to what it had. */
function scopeOnly(pr,t){const s=t.snap;
  for(const n of t.blocks){const o=pr.blocks.find(b=>b.raw===n.raw);if(n.empty)continue;if(!sameBlock(o,n)){if(o?.empty)t.snaps.forEach((x,j)=>x[n.raw]=j===s);continue}
    n.vals.forEach((v,i)=>{const k=keyOf(n.raw,i);if(sameVal(v,o.vals[i])||!canVary(pr,n.raw,i))return;(t.par[k]??=t.snaps.map(()=>o.vals[i]))[s]=v})}
  return t}
/** A change meant for every snapshot: knobs that differ move in each one from where they are there. */
function scopeAll(pr,t,make){const ks=Object.keys(t.par).filter(k=>{const[r,i]=unKey(k),n=t.blocks.find(b=>b.raw===r),o=pr.blocks.find(b=>b.raw===r);if(!sameBlock(o,n))return false;const ch=!sameVal(n.vals[i],o.vals[i]);t.par[k][t.snap]=n.vals[i];return ch});
  if(ks.length)for(let s=0;s<t.snaps.length;s++)if(s!==t.snap){const d=make(viewSnap(pr,s));if(d)for(const k of ks){const[r,i]=unKey(k),n=d.blocks.find(b=>b.raw===r),o=pr.blocks.find(b=>b.raw===r);if(sameBlock(o,n))t.par[k][s]=n.vals[i]}}
  return t}
/** Different changes in different snapshots at once. edit(draft, s) works on snapshot s as it sounds. */
function editEach(pr,edit){const t=snapState(pr),notes=[];
  for(let s=0;s<pr.snaps.length;s++){const v=viewSnap(pr,s),d=new Draft(v,1);edit(d,s);if(!d.notes.length)continue;notes.push(...d.notes.map(n=>({...n,what:(pr.snaps[s].name||'ABCD'[s])+': '+n.what})));
    for(const n of d.t.blocks){const o=v.blocks.find(b=>b.raw===n.raw);if(!sameBlock(o,n))continue;if(n.on!==o.on)t.snaps[s][n.raw]=n.on;
      n.vals.forEach((x,i)=>{if(sameVal(x,o.vals[i])||!canVary(pr,n.raw,i))return;const k=keyOf(n.raw,i);(t.par[k]??=pr.snaps.map(()=>pr.blocks.find(b=>b.raw===n.raw).vals[i]))[s]=x})}}
  for(const b of t.blocks)if(!b.empty)b.on=t.snaps[t.snap][b.raw]??b.on;for(const[k,v]of Object.entries(t.par)){const[r,i]=unKey(k);t.blocks.find(b=>b.raw===r).vals[i]=v[t.snap]}
  return{t,notes}}
const ROLE=[['lead',/lead|solo|soar|riff|hook/i],['swell',/swell|pad|wide|ambient/i],['clean',/clean|verse|funk|dry|edge|warm|pluck|pickin|rhythm|chime/i],['drive',/chorus|drive|crunch|push|grit|hot|bridge|chug|open|sustain|big/i]],roleOf=n=>ROLE.find(r=>r[1].test(n||''))?.[0]||null;
/** Set each snapshot up for the job its name gives it. */
const tailor=pr=>editEach(pr,(d,s)=>{const r=roleOf(pr.snaps[s].name),dl=d.delays.filter(b=>b.on),rv=d.revs.filter(b=>b.on),dr=d.liveDrives[0];
  if(r==='lead'){d.add(d.cab,'Level',2,'Solos sit above the band');if(dr)d.add(dr,DRV,.07,'Notes hold longer');else d.add(d.amp,DRV,.05);for(const b of dl)d.add(b,MIX,.06)}
  if(r==='drive'){if(dr)d.add(dr,DRV,.05);else d.add(d.amp,DRV,.05);for(const b of rv)d.mul(b,MIX,.85,'Keeps big chords clear')}
  if(r==='clean'){if(dr)d.mul(dr,DRV,.75,'Leaves room to build');else d.mul(d.amp,DRV,.88,'Leaves room to build');for(const b of dl)d.mul(b,MIX,.75)}
  if(r==='swell'){for(const b of rv){d.add(b,MIX,.12,'Washes into a pad');d.mul(b,'Decay',1.15)}for(const b of dl)d.add(b,MIX,.07)}});
/** Even out measured snapshot volumes: everything level, leads 3 dB above. levels: dB per snapshot, null if not heard. */
function balance(pr,levels){const at=(s,x)=>x-(roleOf(pr.snaps[s].name)==='lead'?3:0),L=levels.map((x,s)=>x==null?null:at(s,x)),h=L.filter(x=>x!=null).sort((a,b)=>a-b),mid=h.length%2?h[h.length>>1]:(h[h.length/2-1]+h[h.length/2])/2;
  return editEach(pr,(d,s)=>{if(L[s]==null)return;const x=Math.max(-6,Math.min(6,mid-L[s]));if(Math.abs(x)>=.7)d.set(d.cab,'Level',d.get(d.cab,'Level')+Math.round(x*2)/2)})}
/** "more delay in the lead" or "on swell, less bright": which snapshot, and the rest of the words. */
function whereIn(text,snaps){const s=String(text).trim().replace(/[.!?]+$/,'');
  for(const[i,x]of snaps.entries()){const n=String(x.name||'').toLowerCase().replace(/[^a-z0-9 ]/g,'');if(!n||/^snapshot/.test(n))continue;const w='(?:just |only )?(?:in|on|for|during) (?:the |my )?'+n+'(?: (?:snapshot|sound|part))?';
    let m=s.match(new RegExp('^'+w+'(?: only)?[, ]+(.+)$','i'))||s.match(new RegExp('^(.+?),? '+w+'(?: only)?$','i'));if(m)return{i,rest:m[1]}}return null}
