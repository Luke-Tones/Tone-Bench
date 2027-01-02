import json,copy,sys,glob,time
R='pod-go-presets/'  # clone of github.com/fargraph/pod-go-presets
O='../presets/'
M=json.load(open(R+'registry/model-catalog/podgo-edit-2.50.json'))['models']
base=json.load(open(R+'original/New-Preset-2_50_0.pgp'))
COL={'d':527360,'m':462860,'w':65408,'c':196619}
def load(t): return sum((M[v['@model']]['dsp_load'] or 0) for v in t['dsp0'].values() if isinstance(v,dict) and v.get('@model') in M)
def block(model,pos,**kw):
    ps={p['symbolicID']:p for p in M[model]['params']};b={k:p['default'] for k,p in ps.items()}
    cat=M[model]['category']
    b.update({'@model':model,'@position':pos,'@no_snapshot_bypass':False,'@enabled':True,'@type':5 if '@trails' in ps else 1 if cat=='amp' else 0})
    if '@trails' in ps:b['@trails']=True
    for k,v in kw.items():
        k=k.replace('__',' ')
        assert k in ps,(model,k);p=ps[k]
        assert p['min']<=v<=p['max'],(model,k,v);b[k]=v
    return b
def build(fn,name,bpm,blocks,snaps):
    d=copy.deepcopy(base);t=d['data']['tone'];d['data']['meta'].update(name=name,modifieddate=int(time.time()))
    assert len(name)<=16
    for i,(m,kw) in blocks.items(): t['dsp0'][f'block{i}']=block(m,i,**kw)
    t['dsp0']['block7']=block('HD2_EQ_STATIC_ParametricStereo',7,MidFreq=1200.0,MidGain=2.5,Level=2.5,LowCut=90.0)
    t['global']['@tempo']=bpm
    fs=t['footswitch']['dsp0']
    for n,i in enumerate([x for x in sorted(blocks) if x not in(5,6)]+[7],1):
        m=t['dsp0'][f'block{i}']['@model']
        col='w' if i>=8 else 'd'
        fs[f'block{i}']={'@fs_label':'Lead Boost' if i==7 else M[m]['name'],'@fs_enabled':False,'@fs_index':n,'@fs_ledcolor':COL[col],'@fs_primary':True,'@fs_momentary':False}
    del fs['block4']   # FX loop: no switch
    fx=[i for i in blocks if i not in(5,6)]+[7]
    for n,(sn,on) in enumerate(snaps):
        assert len(sn)<=16
        s=t[f'snapshot{n}'];st={f'block{i}':True for i in range(10)};st['block1']=False;st['block4']=False
        for i in fx: st[f'block{i}']=i in on
        s.update({'@name':sn,'@tempo':bpm,'@valid':True});s['blocks']={'dsp0':st}
        s['controllers']=copy.deepcopy(t['snapshot0']['controllers'])
    for k,v in t['snapshot0']['blocks']['dsp0'].items():
        if '@enabled' in t['dsp0'][k]: t['dsp0'][k]['@enabled']=v
        if k in fs and k!='block0': fs[k]['@fs_enabled']=v
    json.dump(d,open(O+fn+'.pgp','w'),indent=1);print(name,'load',load(t))
C='HD2_Compressor';D='HD2_Dist';A='HD2_Amp';K='HD2_CabMicIr_';Y='HD2_Delay';V='HD2_Reverb'
def beat(b,x):return round(60/b*x,4)
build('Brewster Lead','Brewster Lead',120,{
 2:(C+'DeluxeCompMono',dict(Threshold=-32.0,Level=4.0)),
 3:(D+'MinotaurMono',dict(Gain=.3,Tone=.5,Level=.66)),
 5:(A+'PlacaterDirty',dict(Drive=.42,Bass=.42,Mid=.62,Treble=.55,Presence=.48,ChVol=.75)),
 6:(K+'4x12Greenback25',dict(LowCut=90.0,HighCut=7500.0)),
 8:(Y+'SimpleDelayStereo',dict(Time=beat(120,1),Feedback=.3,Mix=.22,SyncSelect1=6,TempoSync1=True)),
 9:(V+'PlateStereo',dict(Decay=.45,Mix=.2))},
 [('CRUNCH',[]),('RHYTHM',[3]),('LEAD',[2,3,7,8,9]),('SWELL',[2,8,9])])
build('Cory Wong Clean','Cory Wong Clean',110,{
 2:(C+'LAStudioCompMono',dict(PeakReduction=.68,Gain=.58)),
 3:(D+'TeemahMono',dict(Gain=.22,Bass=.45,Treble=.52,Level=.55)),
 5:(A+'USDoubleNrm',dict(Drive=.27,Bass=.34,Mid=.5,Treble=.62,Presence=.2,ChVol=.9)),
 6:(K+'2x12DoubleC12N',dict(LowCut=100.0,HighCut=10000.0)),
 8:('HD2_ChorusStereo',dict(Speed=.2,Depth=.45,Mix=.28)),
 9:(V+'PlateStereo',dict(Decay=.3,Mix=.14))},
 [('FUNK',[2]),('PUSHED',[2,3]),('CHORUS',[2,8,9]),('LEAD',[2,3,7,9])])
build('Hillsong United','Hillsong United',74,{
 2:(D+'TeemahMono',dict(Gain=.32,Bass=.45,Treble=.5,Level=.58)),
 3:(D+'HeirApparentMono',dict(Gain=.5,Tone=.48,Level=.58)),
 5:(A+'EssexA30',dict(Drive=.44,Bass=.42,Cut=.6,Treble=.52,ChVol=.78)),
 6:(K+'2x12BlueBell',dict(LowCut=100.0,HighCut=8500.0)),
 8:(Y+'VintageDigitalStereoV2',dict(Time=beat(74,.75),Feedback=.38,Mix=.32,SyncSelect1=8,TempoSync1=True)),
 9:(V+'GanymedeStereo',dict(Decay=.6,Tone=.55,Mix=.28))},
 [('VERSE',[8,9]),('CHORUS',[2,8,9]),('LEAD',[2,3,7,8,9]),('SWELL',[3,8,9])])
build('Bethel Ambient','Bethel Ambient',70,{
 2:(D+'HeirApparentMono',dict(Gain=.35,Tone=.45,Level=.58)),
 3:('HD2_ChorusStereo',dict(Speed=.12,Depth=.4,Mix=.3)),
 5:(A+'MatchstickCh1',dict(Ch1Drive=.38,Bass=.42,Cut=.62,Treble=.45,ChVol=.85)),
 6:(K+'2x12MatchH30',dict(LowCut=100.0,HighCut=8000.0)),
 8:(Y+'SimpleDelayStereo',dict(Time=beat(70,.75),Feedback=.48,Mix=.34,SyncSelect1=8,TempoSync1=True)),
 9:(V+'PlateauxStereo',dict(Decay=.68,Tone=.35,Mix=.38,Pitch1=12,Pitch2=7,PitchMix=.22))},
 [('VERSE',[8,9]),('CHORUS',[2,8,9]),('LEAD',[2,7,8,9]),('SWELL',[3,8,9])])

def std(name,bpm,pre1,pre2,amp,cab,post1,post2,snaps,gate=False):
    build(name,name,bpm,{2:pre1,3:pre2,5:amp,6:cab,8:post1,9:post2},snaps)
    if gate:
        p=O+name+'.pgp';d=json.load(open(p));i=d['data']['tone']['dsp0']['input'];i['noiseGate']=True;i['threshold']=-52.0;i['decay']=.3;json.dump(d,open(p,'w'),indent=1)
comp=lambda th=-32.0,lv=4.0:(C+'DeluxeCompMono',dict(Threshold=th,Level=lv))
tee=lambda g=.3,l=.58:(D+'TeemahMono',dict(Gain=g,Bass=.45,Level=l))
mino=lambda g=.3,l=.62:(D+'MinotaurMono',dict(Gain=g,Tone=.5,Level=l))
dly=lambda b,x,sel,m=.25,f=.32:(Y+'SimpleDelayStereo',dict(Time=beat(b,x),Feedback=f,Mix=m,SyncSelect1=sel,TempoSync1=True))
plate=lambda d=.45,m=.2:(V+'PlateStereo',dict(Decay=d,Mix=m))
cab=lambda n,lo=95.0,hi=8000.0:(K+n,dict(LowCut=lo,HighCut=hi))
std('Elevation Drive',72,tee(.35),mino(.45),(A+'BritJ45Nrm',dict(Drive=.5,Bass=.42,Treble=.62,Mid=.7,ChVol=.6)),cab('4x12Greenback25'),dly(72,.75,8,.3,.38),plate(.6,.26),[('VERSE',[8,9]),('CHORUS',[2,8,9]),('BRIDGE',[2,3,8,9]),('LEAD',[2,3,7,8,9])])
std('Edge Chime',110,comp(-28.0,3.0),tee(.28),(A+'A30FawnBrt',dict(Drive=.5,Bass=.4,Treble=.55,ChVol=.78)),cab('2x12BlueBell',100.0,8500.0),(Y+'VintageDigitalStereoV2',dict(Time=beat(110,.75),Feedback=.42,Mix=.42,SyncSelect1=8,TempoSync1=True)),plate(.5,.18),[('CHIME',[2,8,9]),('DRIVE',[2,3,8,9]),('DRY',[2,9]),('LEAD',[2,3,7,8,9])])
std('Neo Soul Clean',84,(C+'LAStudioCompMono',dict(PeakReduction=.6,Gain=.56)),tee(.18,.54),(A+'JazzRivet120',dict(Drive=.26,Bass=.55,Mid=.42,Treble=.42,ChVol=.78)),cab('2x12JazzRivet',85.0,7000.0),('HD2_ChorusStereo',dict(Speed=.15,Depth=.5,Mix=.32)),plate(.5,.24),[('CLEAN',[2,9]),('CHORUS',[2,8,9]),('WARM',[2,3,9]),('SOLO',[2,3,7,8,9])])
std('Blues Glass',92,mino(.28),tee(.5,.6),(A+'USSuperNorm',dict(Drive=.44,Bass=.36,Mid=.56,Treble=.6,ChVol=.82)),cab('4x10USSuper',90.0,8000.0),dly(92,1,6,.16,.22),plate(.42,.2),[('CLEAN',[9]),('PUSH',[2,9]),('DRIVE',[2,3,9]),('SOLO',[2,3,7,8,9])])
std('Breakup Everyday',100,comp(-30.0,3.5),mino(.38),(A+'USDeluxeNrm',dict(Drive=.52,Bass=.4,Mid=.55,Treble=.56,ChVol=.88)),cab('1x12USDeluxe',90.0,8000.0),dly(100,1,6,.2,.28),plate(.4,.18),[('EDGE',[9]),('CLEAN',[2,9]),('CRUNCH',[3,9]),('LEAD',[2,3,7,8,9])])
std('Tele Twang',120,comp(-36.0,5.0),tee(.3,.57),(A+'USDeluxeVib',dict(Drive=.34,Bass=.34,Mid=.5,Treble=.5,ChVol=.92)),cab('1x12USDeluxe',100.0,8500.0),(Y+'SimpleDelayStereo',dict(Time=.115,Feedback=.1,Mix=.2)),plate(.32,.14),[('PICKIN',[2,8,9]),('RHYTHM',[9]),('GRIT',[2,3,9]),('LEAD',[2,3,7,8,9])])
std('Classic Rock',118,mino(.3),(D+'Scream808Mono',dict(Gain=.25,Level=.66)),(A+'BritPlexiBrt',dict(ChVol=.55)),cab('4x12Greenback25',90.0,7500.0),dly(118,1,6,.18,.25),plate(.4,.15),[('RHYTHM',[]),('CRUNCH',[2]),('HOT',[3]),('LEAD',[3,7,8,9])])
std('Modern Heavy',140,(D+'Scream808Mono',dict(Gain=.08,Level=.7)),comp(-30.0,3.0),(A+'PlacaterDirty',dict(Drive=.6,Bass=.5,Mid=.52,Treble=.6,Presence=.52,ChVol=.72,HBE=True)),cab('4x12CaliV30',100.0,7000.0),dly(140,1,6,.2,.28),plate(.4,.14),[('CHUG',[2]),('OPEN',[]),('LEAD',[2,7,8,9]),('SUSTAIN',[2,3,8,9])],True)
std('Gospel Lead',78,comp(-34.0,4.5),mino(.4,.64),(A+'Line6Litigator',dict(Drive=.52,Bass=.45,Mid=.64,Treble=.45,ChVol=.82)),cab('4x12Greenback25',90.0,7000.0),dly(78,1,6,.24,.32),plate(.52,.22),[('CLEAN',[2,9]),('RHYTHM',[9]),('LEAD',[2,3,8,9]),('SOAR',[2,3,7,8,9])])
std('Pad Swells',68,(C+'AutoSwellMono',dict(Attack=.45)),('HD2_ChorusStereo',dict(Speed=.1,Depth=.45,Mix=.35)),(A+'USDoubleNrm',dict(Drive=.3,Bass=.36,Treble=.5,ChVol=.88)),cab('2x12DoubleC12N',110.0,6500.0),dly(68,.75,8,.42,.55),(V+'PlateauxStereo',dict(Decay=.75,Tone=.32,Mix=.46,Pitch1=12,Pitch2=7,PitchMix=.25)),[('SWELL',[2,8,9]),('WIDE',[2,3,8,9]),('PLUCK',[8,9]),('DRY',[9])])

tape=lambda b,x,sel,m,f:(Y+'TransistorTapeStereo',dict(Time=beat(b,x),Feedback=f,Mix=m,WowFlutter=.25,SyncSelect1=sel,TempoSync1=True))
swell=(C+'AutoSwellMono',dict(Attack=.45))
gany=lambda d,m:(V+'GanymedeStereo',dict(Decay=d,Tone=.5,Mix=m))
vdig=lambda b,m,f:(Y+'VintageDigitalStereoV2',dict(Time=beat(b,.75),Feedback=f,Mix=m,SyncSelect1=8,TempoSync1=True))
W='2x12BlueBell'
std('As It Is Heaven',115,comp(-30.0,3.5),tee(.36,.6),(A+'EssexA30',dict(Drive=.4,Bass=.4,Cut=.62,Treble=.54,ChVol=.8)),cab(W,105.0,7600.0),dly(115,.75,8,.2,.25),plate(.38,.16),[('VERSE',[2,9]),('CHORUS',[2,3,9]),('BRIDGE',[2,8,9]),('LEAD',[2,3,7,8,9])])
std('This I Believe',71,tee(.34,.58),mino(.45,.62),(A+'EssexA30',dict(Drive=.42,Bass=.42,Cut=.62,Treble=.5,ChVol=.78)),cab(W,105.0,7500.0),vdig(71,.34,.4),plate(.62,.26),[('VERSE',[8,9]),('RIFF',[2,7,8,9]),('CHORUS',[2,8,9]),('BRIDGE',[2,3,8,9])])
std('How Great',58,tee(.32,.58),mino(.48,.62),(A+'MatchstickCh1',dict(Ch1Drive=.42,Bass=.42,Cut=.62,Treble=.45,ChVol=.82)),cab('2x12MatchH30',105.0,7400.0),dly(58,.75,8,.28,.36),gany(.66,.3),[('VERSE',[8,9]),('HOOK',[2,7,8,9]),('CHORUS',[2,8,9]),('BIG',[2,3,8,9])])
std('God With Us',68,comp(-30.0,3.5),tee(.36,.6),(A+'EssexA30',dict(Drive=.4,Bass=.4,Cut=.62,Treble=.54,ChVol=.8)),cab(W,105.0,7600.0),tape(68,.75,8,.32,.44),gany(.74,.38),[('VERSE',[2,8,9]),('CHORUS',[2,3,8,9]),('BUILD',[2,3,7,8,9]),('MELODY',[2,7,8,9])])
std('All Glory',94,swell,mino(.46,.64),(A+'BritJ45Nrm',dict(Drive=.42,Bass=.4,Mid=.7,Treble=.58,ChVol=.64)),cab('4x12Greenback25',105.0,7300.0),dly(94,.75,8,.22,.3),plate(.58,.24),[('VERSE',[8,9]),('SWELL',[2,8,9]),('CHORUS',[3,9]),('BIG',[3,7,8,9])])
for n,c in(('As It Is Heaven',(6,5,8,2)),('This I Believe',(6,2,5,8)),('How Great',(6,2,5,8)),('God With Us',(6,5,2,8)),('All Glory',(6,8,5,2))):
    d=json.load(open(O+n+'.pgp'))
    for i,x in enumerate(c):d['data']['tone'][f'snapshot{i}']['@ledcolor']=x
    json.dump(d,open(O+n+'.pgp','w'),indent=1)
import jsonschema
sc=json.load(open(R+'registry/pgp.schema.json'))
for f in sorted(glob.glob(O+'*.pgp')):
    d=json.load(open(f));jsonschema.Draft202012Validator(sc).validate(d);print('valid',f.split('/')[-1],[d['data']['tone'][f'snapshot{i}']['@name'] for i in range(4)])
print('reference loads:')
L=[];idx=set();dev=set()
for f in glob.glob(R+'**/*.pgp',recursive=True):
    try:d=json.load(open(f));t=d['data']['tone']
    except Exception:continue
    dev.add(d['data']['device']);L.append((load(t),f.replace(R,'')))
    for b in t.get('footswitch',{}).get('dsp0',{}).values(): idx.add(b.get('@fs_index'))
print(sorted(L)[-8:],idx,dev)
