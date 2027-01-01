import sys
from playwright.sync_api import sync_playwright
import os;U='file://'+os.path.abspath(os.path.join(os.path.dirname(__file__),'..','index.html'))
JS=r"""
window.fuzz=async(seed,n,foot)=>{let x=seed;const R=k=>{x=(x*1103515245+12345)&0x7fffffff;return Math.floor(x/65536)%k},D=()=>S.pd.link.dev,truth=()=>readPreset(D().blob(D().ed)),log=[];S.demo=true;
 const calm=async()=>{let ok=0;for(let i=0;i<400;i++){await sleep(40);ok=(!S.busy&&!S.applying&&!pumping&&!pend.size&&!toVary.size&&!(D().evq||[]).length&&!S.need&&!rT)?ok+1:0;if(ok>=8)return true}return false};
 const same=()=>{const J=p=>{const t=snapState(p);for(const b of t.blocks)b.empty?Object.keys(b).forEach(k=>k==='raw'||k==='empty'||delete b[k]):delete b.empty;return JSON.stringify({...t,blocks:t.blocks.map(b=>Object.fromEntries(Object.entries(b).sort()))})},a=J(S.pr),b=J(truth());return a===b?null:[a,b]};
 const norm=()=>{const t=snapState(viewSnap(S.pr,0));return JSON.stringify({...t,blocks:t.blocks.map(b=>b.empty?{raw:b.raw}:{raw:b.raw,id:b.id,on:b.on,vals:b.vals})})},first=norm(),G=Object.keys(GOALS);let bad=null;
 for(let i=0;i<n&&!bad;i++){const fx=S.pr.blocks.filter(b=>!b.empty&&modelOf(b)?.group==='Effect'),any=S.pr.blocks.filter(b=>!b.empty&&modelOf(b)),b=any[R(any.length)],nowait=R(3)===0;let what,p;
  const ops=[()=>{S.only=!S.only;draw();return'only '+S.only},()=>{const k=R(4);p=goSnap(k);return'snap '+k},()=>{const g=G[R(G.length)];p=fixGoal(g,[.5,1,1.7][R(3)]);return'coach '+g},()=>{const k=R(b.main);const q=mdl(b).params[k];setParam(b,k,q.vt===2?!b.vals[k].valueOf():+q.min+(+q.max-q.min)*R(100)/100);return'knob '+b.raw+':'+k},()=>{p=toggle(b);return'toggle '+b.raw},()=>{p=undo();return'undo'},()=>{p=redo();return'redo'},()=>{p=compare();return'compare'},
   ()=>{if(!fx.length)return'-';const f=fx[R(fx.length)],d=R(2)?1:-1;p=move(f,d);return'move '+f.raw+' '+d},()=>{if(!fx.length||R(3))return'-';const f=fx[R(fx.length)];p=remove(f);return'remove '+f.raw},()=>{p=tailorNow();return'tailor'},()=>{const k=Object.keys(S.pr.par);if(!k.length)return'-';const q=k[R(k.length)];p=unify(q);return'unify '+q},
   ()=>{const e=S.pr.blocks.find(b=>b.empty);if(!e)return'-';p=setModel(e,BYSYM.get(['HD2_DistTeemahMono','HD2_ChorusStereo','HD2_ReverbPlateStereo'][R(3)]));return'add '+e.raw},()=>{const q=allPeds()[R(7)];p=addPedal(q);{const go=p;let done=0;go.finally(()=>done=1);(async()=>{while(!done){await sleep(30);const a=$('#dlg .act .main');if($('#dlg').open&&!S.busy&&a)a.click()}})()};return'pedal '+q.name},
   ()=>{const f=findPedals(S.pr,allPeds())[0];if(!f)return'-';const k=R(f.ped.knobs.length);turnPedal(f,k,R(11));return'pedal knob'}];
  const feet=[()=>{const k=R(4);D().run(88,mp(92,k));return'FOOT snap '+k},()=>{const d=truth().blocks.filter(b=>!b.empty&&modelOf(b)?.group==='Amp')[0];D().turn(d.raw,R(4),new Flt(R(100)/100));return'HAND knob'},()=>{const d=truth(),b=d.blocks.find(b=>!b.empty&&modelOf(b)?.group==='Effect');if(!b)return'-';D().run(41,mp(98,b.raw,59,!b.on));D().event(49,mp(98,b.raw,59,!b.on));return'FOOT switch '+b.raw}];
  try{const L=foot&&R(4)===0?feet:ops;what=L[R(L.length)]();log.push(what+(nowait?' &':''));if(nowait&&L===feet)await sleep(350);if(!nowait){await p;await calm();const d=same();if(d)bad=['after '+what,d]}}catch(e){bad=['threw on '+what,e.stack]}}
 await calm();bad=bad||(same()?['at the end',same()]:null);let back=null;if(!bad&&!foot){while(S.undo.length){const k=S.undo.length;await undo();if(S.undo.length>=k){back='stuck';break}}await calm();const now=norm();back=back||(log.length>=75?'(history is longer than 80)':now===first?'start restored':'DIFFERENT '+now+'\n'+first)}
 return{bad,back,log,err:S.log.filter(x=>/crash|error|failed/.test(x)).slice(-4),undo:S.undo.length}}
"""
def diff(a,b):
    import json
    A,B=json.loads(a),json.loads(b);o=[]
    for k in A:
        if A[k]!=B[k]:
            if k=='blocks':
                for x,y in zip(A[k],B[k]):
                    if x!=y:o.append(('block',x.get('raw'),[ (q,x.get(q),y.get(q)) if q!='vals' else ('vals',[(i,m,n) for i,(m,n) in enumerate(zip(x.get('vals')or[],y.get('vals')or[])) if m!=n]) for q in set(x)|set(y) if x.get(q)!=y.get(q)]))
            else:o.append((k,A[k],B[k]))
    return o
with sync_playwright() as p:
    b=p.chromium.launch();fails=0
    seeds=[int(s) for s in sys.argv[3:]] or range(1,9)
    for s in seeds:
        g=b.new_page(viewport={'width':1360,'height':900});e=[];g.on('pageerror',lambda x:e.append(str(x)));g.goto(U);g.evaluate(JS+';0');g.click('text=Try it without a pedal');g.wait_for_selector('.snaps');g.wait_for_timeout(1200);g.evaluate("openPreset(1,%d)"%(1+s%15));g.wait_for_timeout(1500)
        try:r=g.evaluate("([a,b,c])=>fuzz(a,b,c)",[s*7919,int(sys.argv[1]),sys.argv[2]=='foot'])
        except Exception as x:print(s,'EXC',str(x)[:300]);fails+=1;continue
        ok=not r['bad'] and not e and (r['back'] or '').find('DIFF')<0 and r['back']!='stuck';fails+=not ok
        print(s,'ok' if ok else 'FAIL',len(r['log']),'moves',(r['back'] or '')[:30],r['err'],e[:2])
        if not ok:
            print('   last:',r['log'][-9:])
            if r['bad']:print('  ',r['bad'][0],str(diff(*r['bad'][1]))[:900] if isinstance(r['bad'][1],list) else r['bad'][1][:600])
            elif 'DIFF' in (r['back'] or ''):x=r['back'][10:].split('\n');print('  back',str(diff(*x))[:900],r['log'])
        g.close()
    print('fails',fails);b.close()
