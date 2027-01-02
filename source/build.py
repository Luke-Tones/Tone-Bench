import os;os.chdir(os.path.dirname(os.path.abspath(__file__)))
import glob,json
h=open('page.html').read();esc=lambda s:s.replace('</','<\\/')
t=[json.load(open('../presets/'+n+'.pgp')) for n in('As It Is Heaven','This I Believe','How Great','God With Us','All Glory','Brewster Lead','Cory Wong Clean','Hillsong United','Bethel Ambient','Elevation Drive','Edge Chime','Breakup Everyday','Gospel Lead','Pad Swells','Neo Soul Clean','Blues Glass','Tele Twang','Classic Rock','Modern Heavy')]
import re
F='note-fixer/';fp=open(F+'page.html').read();css=re.search('<style>(.*?)</style>',fp,re.S)[1].replace(':root{',':host{').replace('body{margin:0;background:var(--bg);color:var(--ink)}',':host{display:block;flex:1;overflow:auto;background:var(--bg);color:var(--ink)}')
body=re.search('<body>(.*?)<script>',fp,re.S)[1]
fu=open(F+'ui.js').read().replace("const $=i=>document.getElementById(i),","const $=i=>root.getElementById(i),",1)
FX='{html:'+esc(json.dumps('<style>'+css+'</style>'+body))+',run(root){const DSP='+esc(json.dumps(open(F+'dsp.js').read()))+';'+fu+'\nreturn()=>{try{src?.stop()}catch{}if(ctx)stop()}}}'
for k,v in{'CORE':open('core.js').read(),'MOCK':open('mock.js').read(),'COACH':open('coach.js').read(),'VOICE':open('voice.js').read(),'PEDALS':open('pedals.js').read(),'SNAPS':open('snaps.js').read(),'QR':open('qr.js').read(),'SHARE':open('share.js').read(),'MATCH':open('match.js').read(),'APP':open('app.js').read(),'CATALOG':esc(open('catalog.json').read()),'TONES':esc(json.dumps(t,separators=(',',':'))),'FIXER':FX,'UI':open('ui.js').read()}.items():h=h.replace('/*'+k+'*/',v)
open('../index.html','w').write(h);print(len(h))
open('../note-fixer.html','w').write(fp.replace('/*DSP*/',esc(json.dumps(open(F+'dsp.js').read()))).replace('/*UI*/',open(F+'ui.js').read()))
