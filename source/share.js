/* ---------- Moving the song list between devices: the whole list travels inside the link ---------- */
// The part after # is never sent to the web server, so the list only goes where the link goes.
const SITE='https://luke-tones.github.io/Tone-Bench/';
const b64url=u=>{let s='';for(const x of u)s+=String.fromCharCode(x);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')},unB64url=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const squeeze=async(u,S,max=Infinity)=>{const r=new Blob([u]).stream().pipeThrough(new S('deflate-raw')).getReader(),out=[];let n=0;for(;;){const{done,value}=await r.read();if(done)break;n+=value.length;if(n>max){r.cancel();throw Error('too big')}out.push(value)}const o=new Uint8Array(n);n=0;for(const p of out){o.set(p,n);n+=p.length}return o};
const bit=x=>x??0;
async function packSongs(songs){const rows=songs.map(g=>{const r=[g.title,g.bpm,bit(g.snap),g.notes||'',g.slot??null,g.preset??null,g.tone??null,g.name??null,g.dst??null,g.dn??null];while(r.length>4&&r[r.length-1]==null)r.pop();return r}),u=new TextEncoder().encode(JSON.stringify(rows));
  return typeof CompressionStream==='undefined'?'1j'+b64url(u):'1z'+b64url(await squeeze(u,CompressionStream))}
/** The songs inside a link, checked and cleaned. tones: names of the built-in tones. Throws if there are none. */
async function songsFrom(text,tones){const bad=()=>Error('That link does not hold a song list.'),m=String(text).trim().match(/(?:#|^)songs=1([jz])([\w-]+)/);if(!m)throw bad();
  let rows;try{let u=unB64url(m[2]);if(m[1]==='z')u=await squeeze(u,DecompressionStream,200000);rows=JSON.parse(new TextDecoder().decode(u))}catch{throw Error('That link is damaged or was cut short. Copy it again.')}
  const str=(x,n)=>typeof x==='string'?x.replace(/[\u0000-\u001f]/g,' ').trim().slice(0,n):'',slot=x=>Number.isInteger(x)&&x>=0&&x<128?x:null,out=[];
  for(const r of Array.isArray(rows)?rows.slice(0,128):[]){if(!Array.isArray(r))continue;const title=str(r[0],60),tone=tones.includes(r[6])?r[6]:null,at=slot(r[4]);if(!title||!tone&&at==null)continue;
    const g={title,bpm:Math.min(240,Math.max(40,Number(r[1])||120)),snap:[0,1,2,3].includes(r[2])?r[2]:0,notes:str(r[3],140)};if(tone)Object.assign(g,{tone,name:str(r[7],16)||tone});else Object.assign(g,{slot:at,preset:str(r[5],32)});
    if(slot(r[8])!=null){g.dst=r[8];if(str(r[9],16))g.dn=str(r[9],16)}out.push(g)}
  if(!out.length)throw bad();return out}
