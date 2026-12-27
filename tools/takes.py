# makes the recorded players: trims each note, evens it out, finds a loop that cannot be heard, and lays the notes of a player one after the other in one mp3
import sys,glob,os,json,re,subprocess,numpy as np
SR=32000; S='/home/claude/samples/'; V=S+'VSCO-2-CE/'; O=S+'sso/Sonatina Symphonic Orchestra/Samples/'
def load(p):
    r=subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True).stdout
    return np.frombuffer(r,np.float32).reshape(-1,2).T.astype(np.float64)
def pitch(x,lo=30,hi=2400):
    R=[]
    for q in (.2,.3,.4,.5,.6):
        a=int(len(x)*q); w=x[a:a+12000]; w=w-w.mean(); N=len(w)
        if N<4000: continue
        f=np.fft.rfft(w*np.hanning(N),4*N); c=np.fft.irfft(np.abs(f)**2)[:N]; c=c/(c[0]+1e-12)/(1-np.arange(N)/N+1e-3); i0=int(SR/hi); d=c[i0:min(int(SR/lo),N//2)]; m=d.max(); k=next((i for i in range(1,len(d)-1) if d[i]>.86*m and d[i]>=d[i-1] and d[i]>=d[i+1]),int(d.argmax())); i=i0+k; y0,y1,y2=c[i-1],c[i],c[i+1]; R.append(SR/(i+.5*(y0-y2)/(y0-2*y1+y2+1e-12)))
    return 69+12*np.log2(np.median(R)/440)
def env(x,w=.01):
    n=int(w*SR); e=np.sqrt(np.convolve((x**2).mean(0),np.ones(n)/n,'same')); return e
def box(e,s):
    n=int(s*SR)|1; k=np.ones(n)/n; p=np.pad(e,(n,n),'edge'); return np.convolve(p,k,'same')[n:-n]
def start(x,th,ref): 
    e=env(x,.012); i=int((e>th*ref).argmax()); return max(0,i-int(.006*SR))
def sustained(p,th=.35,flat=.8,loop=2.4,a0=.9,bite=None,m0=None,F=.16,lv=-15.5,hp=None):
    x=load(p); mono=x.mean(0); m=pitch(mono) if m0 is None else m0
    if hp: 
        X=np.fft.rfft(x,axis=1); f=np.fft.rfftfreq(x.shape[1],1/SR); X*=(f/hp)**2/(1+(f/hp)**2); x=np.fft.irfft(X,x.shape[1],axis=1); mono=x.mean(0)
    e=env(x,.02); sus=np.median(e[int(.8*SR):int(min(4.5*SR,len(e)*.8))]); i=start(x,th,sus); x=x[:,i:].copy()
    e=box(env(x,.05),.35); g=(sus/np.maximum(e,sus*.25))**flat; r=np.clip(np.arange(x.shape[1])/SR/.5,0,1); x*=1+(g-1)*r   # evened out, but not its beginning
    n=x.shape[1]; mono=x.mean(0); W=int(.05*SR); best=(-9,0,0); end=min(n-int(.9*SR),int((a0+.7+loop+.9)*SR)); 
    for a in range(int(a0*SR),int((a0+.6)*SR),int(.075*SR)):
        w=mono[a-W:a+W]; b0=a+int(loop*.8*SR); seg=mono[b0-W:end+W]
        if len(seg)<3*W: continue
        c=np.fft.irfft(np.fft.rfft(seg,2*len(seg))*np.conj(np.fft.rfft(w,2*len(seg))))[:len(seg)-2*W]; cs=np.concatenate([[0],np.cumsum(seg**2)]); en=np.sqrt((cs[2*W:2*W+len(c)]-cs[:len(c)])*(w**2).sum())+1e-9; c=c/en; k=int(c.argmax())
        if c[k]>best[0]: best=(c[k],a,b0+k)
    q,a,z=best; f=int(F*SR); t=np.linspace(0,1,f); u,v=(1-t,t) if q>.7 else (np.cos(t*np.pi/2),np.sin(t*np.pi/2)); y=x[:,:z].copy(); y[:,z-f:z]=x[:,z-f:z]*u+x[:,a-f:a]*v; y=np.concatenate([y,y[:,a:a+int(.1*SR)]],1)
    k=10**(lv/20)/np.sqrt((y[:,a:z]**2).mean()); y*=k
    if bite is not None:
        s,g=bite; s=s*(np.abs(y[:,a:z]).max()*g/np.abs(s).max()); L=min(s.shape[1],y.shape[1]); y[:,:L]+=s[:,:L]
    h=int(.004*SR); y[:,:h]*=np.linspace(0,1,h); pk=np.abs(y).max(); y=np.where(np.abs(y)>.8,np.sign(y)*(.8+.18*np.tanh((np.abs(y)-.8)/.18)),y)
    print('   %-34s m %.2f loop %.2f-%.2f match %.2f peak %.2f'%(os.path.basename(p),m,a/SR,z/SR,q,pk)); return dict(y=y,m=round(float(m),2),a=a/SR,z=z/SR)
def shot(p,d,th=.12,pk=.75,m0=None,rat=1,lim=1.0):
    x=load(p); 
    if rat!=1: n=int(x.shape[1]/rat); T=np.arange(n)*rat; x=np.stack([np.interp(T,np.arange(x.shape[1]),c) for c in x])
    e=env(x,.004); i=start(x,th,e.max()); m=pitch(x[:,i:i+int(.5*SR)].mean(0)) if m0 is None else m0; y=x[:,i:i+int(d*SR)].copy(); L=y.shape[1]; f=int(min(.35*d,1.2)*SR); y[:,-f:]*=np.linspace(1,0,f)**1.5; h=int(.0015*SR); y[:,:h]*=np.linspace(0,1,h); k=pk/np.abs(y).max()*lim; y*=k; y=np.where(np.abs(y)>.7,np.sign(y)*(.7+.27*np.tanh((np.abs(y)-.7)/.27)),y); print('   %-34s m %.2f'%(os.path.basename(p),m)); return dict(y=y,m=round(float(m),2))
def onset(y):
    x=y[0]; w=int(SR*.006); n=int(min(len(x),SR*.4)/w); E=np.array([np.sqrt((x[i*w:(i+1)*w]**2).mean()) for i in range(n)]); return round(max(0,int((E>=E.max()*.42).argmax())*w/SR-.002),3)
def lay(name,N,rel=None,st=0,kb=80,dr=0):
    N=sorted(N,key=lambda q:q['m']); C=2 if st else 1; out=[np.zeros((C,int(.3*SR)))]; out[0][:,int(.1*SR)]=.95; t=.3; T=[]
    for q in N:
        y=q['y'] if st else q['y'].mean(0,keepdims=True)*(1.0 if dr or 'a' not in q else 10**(-15.5/20)/np.sqrt((q['y'].mean(0)[int(q['a']*SR):int(q['z']*SR)]**2).mean())); pk=np.abs(y).max(); y=y*min(1,.98/pk); d=y.shape[1]/SR; T.append([round(t,4),round(d,4),0 if dr else q['m'],onset(y)]+([round(q['a'],5),round(q['z'],5)] if 'a' in q else [])); out+= [y,np.zeros((C,int(.12*SR)))]; t+=y.shape[1]/SR+int(.12*SR)/SR
    x=np.concatenate(out,1).astype(np.float32); w=f'/home/claude/work/wv/{name}.wav'; f=f'/home/claude/game/snd/{name}.mp3'; subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac',str(C),'-ar',str(SR),'-i','-',w],input=x.T.tobytes(),check=True); subprocess.run(['ffmpeg','-v','error','-y','-i',w,'-c:a','libmp3lame','-b:a',f'{kb}k','-map_metadata','-1','-id3v2_version','0',f],check=True); print(name,len(N),'notes',round(t,1),'s',os.path.getsize(f)//1000,'KB  on',[q[3] for q in T]); return dict(r=rel,d=dr,n=T)
G=lambda p:sorted(glob.glob(glob.escape(V)+p)); 
def near(L,m): return min(L,key=lambda q:abs(q['m']-m))
if __name__=='__main__':
    J='/home/claude/work/wv/takes.json'; R=json.load(open(J)) if os.path.exists(J) else {}; W=sys.argv[1:] or ['fiddle','vsp','violins','cellos','spic','solo','pizz','cho','horn','brass','timp','bdr','gong','cym']
    for n in W:
        if n=='fiddle': R[n]=lay(n,[sustained(p,.30,.7,2.6,1.1,F=.12) for p in G('Strings/Solo Violin/Arco Vib/*_f.wav')],.09,0,96)
        if n=='vsp': R[n]=lay(n,[shot(p,.55) for p in G('Strings/Solo Violin/spic/*_v2_rr[12].wav')],None,0,96)
        if n in('violins','cellos'):
            sp=[shot(p,.5) for p in (G('Strings/Violin Section/Spic/*_v2_rr1.wav') if n=='violins' else G('Strings/Cello Section/spic/*_v2_RR1.wav'))]; L=[]
            for p in (G('Strings/Violin Section/susVib/*_v2.wav') if n=='violins' else G('Strings/Cello Section/susvib/*_v3_1.wav')):
                q=sustained(p,.45,.9); s=[c for c in sp if abs(c['m']-q['m'])<.6]
                if s: q=sustained(p,.45,.9,bite=(s[0]['y'],.55))
                L.append(q)
            R[n]=lay(n,L,.28 if n=='violins' else .26,1,128)
        if n=='spic':
            a=[q for q in (shot(p,.55) for p in G('Strings/Cello Section/spic/*_v2_RR1.wav')) if q['m']<58]; b=[q for q in (shot(p,.55) for p in G('Strings/Violin Section/Spic/*_v2_rr1.wav')) if q['m']>58]; R[n]=lay(n,a+b,None,1,112)
        if n=='pizz':
            a=[q for q in (shot(p,.9) for p in G('Strings/Cello Section/pizzT/*_v2_[Rr][Rr]1.wav')) if q['m']<58]; b=[q for q in (shot(p,.8) for p in G('Strings/Violin Section/Pizz/*_v2_rr1.wav')) if q['m']>58]; R[n]=lay(n,a+b,None,0,80)
        if n=='solo': R[n]=lay(n,[sustained(p,.30,.7,1.7,.7,F=.12) for p in sorted(glob.glob(glob.escape(O)+'Cello/cello-[a-g]*')) if re.search(r'cello-[a-g]#?\d\.',p) and not p.endswith('a5.flac')],.16,0,88)
        if n=='cho':
            M=[sustained(p,.30,.8,2.8,1.0,F=.25) for q in ('g2','a#2','c#3','e3','g3','a#3','c#4','e4','f#4') for p in [O+f'Chorus/chorus-male-{q}.wav']]; F=[sustained(p,.30,.8,2.8,1.0,F=.25) for q in ('g4','a4','c5','d#5','f#5','a5','c6') for p in [O+f'Chorus/chorus-female-{q}.wav']]; R[n]=lay(n,M+F,.30,1,144)
        if n=='horn': R[n]=lay(n,[sustained(p,.30,.7,1.7 if re.search('_C1|_D#1|_G1',p) else 2.2,.7,hp=30) for p in G('Brass/F Horn/sus/*.wav') if 'F4' not in p],.13,0,80)
        if n=='brass': R[n]=lay(n,[sustained(p,.30,.7,1.0,.6,hp=30) for p in G('Brass/Tuba/sus/*_[A-F]*_v3*') if re.search('A#0|D#1',p)]+[sustained(p,.30,.7,1.8,.7,hp=35) for p in G('Brass/Tenor Trombone/sus/*_v3_1.wav') if '_D#1' not in p],.10,0,88)
        if n=='timp': R[n]=lay(n,[shot(G('Percussion/Timpani/Timpani3_Hit_v4_rr1_Sum.wav')[0],2.8,m0=0,rat=2**((43-44.45)/12),lim=1.9)],None,0,96,1)
        if n=='bdr': R[n]=lay(n,[shot(G('VSCO 1 Percussion/drums/bass/bdrum_fff_1.wav')[0],3.2,m0=0,lim=2.2)],None,1,128,1)
        if n=='gong': R[n]=lay(n,[shot(G('Percussion/gongHit_fff.wav')[0],8,m0=0,th=.05)],None,1,112,1)
        if n=='cym': R[n]=lay(n,[shot(G('*/*/crash*/cymbal-crash1_ff_rr1.wav')[0] if G('*/*/crash*/cymbal-crash1_ff_rr1.wav') else subprocess.run(['find',V,'-name','cymbal-crash1_ff_rr1.wav'],capture_output=True,text=True).stdout.split('\n')[0],4.5,m0=0)],None,1,112,1)
        json.dump(R,open(J,'w'))
    s='// where each note lies in the recordings in snd/, made by takes.py (see licenses/SOUNDS.txt). r: how long it rings on, d: a drum, n: [start, length, pitch, when it is heard, loop from, to]\nexport const TAKES = '+json.dumps(R,separators=(',',':'))+';\n'; open('/home/claude/game/js/takes.js','w').write(s); print(len(s),'bytes of table;',sum(os.path.getsize(f) for f in glob.glob('/home/claude/game/snd/*.mp3'))//1000,'KB of sound')
