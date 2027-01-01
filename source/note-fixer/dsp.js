/* Note fixer: finds the note being played, and if it is outside the key, shifts it to the nearest note inside. */
class NoteFixer{
  constructor(fs){this.fs=fs;this.N=1<<15;this.buf=new Float32Array(this.N);this.w=0;this.dec=Math.max(1,Math.round(fs/24000));this.ds=fs/this.dec;this.maxLag=Math.ceil(this.ds/76);this.win=Math.round(this.ds*.0145);
    this.L=this.maxLag+this.win+2;this.d=new Float32Array(4096);this.dw=0;this.acc=0;this.an=0;this.lp=0;this.hop=Math.round(fs*.004);this.hc=0;this.min=fs*.0015;this.delay=this.min;this.old=0;this.xf=0;this.xn=1;
    this.ratio=1;this.target=1;this.period=fs/200;this.note=null;this.out=null;this.held=0;this.cand=null;this.env=0;this.fixed=0;this.allowed=new Array(12).fill(true);this.wait=.02;this.tune=0;this.on=true;this.miss=0;this.diff=new Float32Array(this.maxLag+2);this.active=false}
  setKey(pcs){this.allowed=Array.from({length:12},(_,i)=>pcs.includes(i))}
  nearest(m){if(this.allowed[((m%12)+12)%12])return m;for(let k=1;k<7;k++){const dn=this.allowed[(((m-k)%12)+12)%12],up=this.allowed[(((m+k)%12)+12)%12];if(dn&&up)return this.frac>=0?m+k:m-k;if(dn)return m-k;if(up)return m+k}return m}
  detect(){
    const W=this.win,M=this.maxLag,D=this.diff,d=this.d,mask=4095,s=this.dw-this.L;let e=0;for(let i=0;i<W;i++){const x=d[(s+M+i)&mask];e+=x*x}
    if(e/W<2e-6)return null;
    let run=0,best=-1,low=1;const min=Math.floor(this.ds/1400);D[0]=1;
    for(let t=1;t<=M;t++){let a=0;for(let i=0;i<W;i++){const x=d[(s+M+i)&mask]-d[(s+M+i-t)&mask];a+=x*x}run+=a;D[t]=a*t/(run+1e-12)}
    for(let t=min;t<M;t++)if(D[t]<.13){while(t+1<M&&D[t+1]<D[t])t++;best=t;low=D[t];break}
    if(best<0)return null;const a=D[best-1],b=D[best],c=D[best+1],q=a+c-2*b,p=best+(q?(a-c)/(2*q):0);return{hz:this.ds/p,clear:1-low};
  }
  step(){
    const r=this.detect();
    if(!r){if(++this.miss>5){this.note=null;this.out=null;this.cand=null;this.target=1;this.active=false}return}
    this.miss=0;this.period=this.fs/r.hz;const m=69+12*Math.log2(r.hz/440),n=Math.round(m);this.frac=m-n;
    if(n!==this.cand){this.cand=n;this.held=0}else this.held+=this.hop/this.fs;
    if(this.held>=(this.allowed[((n%12)+12)%12]?0:this.wait)){const to=n===this.note&&this.out!==null&&this.keyv===this.allowed?this.out:this.nearest(n),was=this.active;this.keyv=this.allowed;this.note=n;this.out=to;this.active=to!==n;if(this.active&&!was)this.fixed++;this.target=2**((to-n-this.frac*this.tune)/12)}
  }
  read(dl){let p=this.w-dl;const i=Math.floor(p),f=p-i,m=this.N-1,a=this.buf[(i-1)&m],b=this.buf[i&m],c=this.buf[(i+1)&m],d=this.buf[(i+2)&m];return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)))}
  jump(by){this.old=this.delay;this.delay+=by;this.xn=this.xf=Math.max(64,Math.min(this.fs*.006,Math.round(this.period*.9)))}
  run(x){
    this.buf[this.w&(this.N-1)]=x;this.w++;this.lp+=.55*(x-this.lp);this.acc+=this.lp;if(++this.an===this.dec){this.d[this.dw++&4095]=this.acc/this.dec;this.acc=0;this.an=0}
    if(++this.hc>=this.hop){this.hc=0;this.step()}
    const r=this.on?this.target:1;this.ratio+=(r-this.ratio)*.004;if(Math.abs(r-this.ratio)<1e-5)this.ratio=r;const k=1-this.ratio,P=this.period;
    this.delay+=k;if(this.xf)this.old+=k;
    if(!this.xf){const top=this.min+P*1.15;if(this.delay<this.min+2&&k<0)this.jump(P);else if(this.delay>top&&(k>0||this.delay>this.min+P))this.jump(-P*Math.max(1,Math.floor((this.delay-this.min)/P)))}
    if(this.delay<3)this.delay=3;
    let y=this.read(this.delay);if(this.xf){const g=this.xf/this.xn,h=.5-.5*Math.cos(Math.PI*g);y=y*(1-h)+this.read(Math.max(3,this.old))*h;this.xf--}return y;
  }
}
function pluck(out,fs,at,midi,len,amp=.35){const f=440*2**((midi-69)/12),n=Math.floor(len*fs),s=Math.floor(at*fs);for(let i=0;i<n&&s+i<out.length;i++){const t=i/fs;let v=0;for(let h=1;h<9&&h*f<fs/2.2;h++)v+=Math.sin(2*Math.PI*h*f*t+h)*Math.exp(-t*(1.4+h*1.1))/h**1.1;out[s+i]+=amp*v*Math.min(1,i/(fs*.002))*Math.min(1,(n-i)/(fs*.02))}}
