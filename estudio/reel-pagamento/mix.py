import numpy as np, soundfile as sf, json, subprocess
sr=44100; D=json.load(open('tempos.json'))['dur']; n=int(D*sr); t=np.arange(n)/sr; rng=np.random.default_rng(3)
v,_=sf.read('v_fx.wav'); v=np.pad(v,(0,max(0,n-len(v))))[:n]
# cama: acordes largos e graves, bem baixos
def pad(f,a,b): 
    e=np.clip((t-a)/1.8,0,1)*np.clip((b-t)/1.8,0,1); return e*sum(np.sin(2*np.pi*f*k*t+.6*np.sin(2*np.pi*.11*t+k))/k**1.7 for k in (1,2,3))
P=np.zeros(n); AC=[(55,82.4,130.8,196),(43.65,87.3,130.8,164.8),(65.4,98,130.8,164.8),(49,98,123.5,146.8)]
i=0;a=0.
while a<D: 
    for f in AC[i%4]: P+=pad(f,a-.9,a+5.0)*.25
    a+=4.1;i+=1
# pulso discreto
for k in np.arange(5.9,24.4,.683):
    m=int(k*sr); L=int(.16*sr); x=np.arange(L)/sr; P[m:m+L]+=.5*np.sin(2*np.pi*(52+60*np.exp(-x*45))*x)*np.exp(-x*22)
F=np.zeros(n)
def poe(s,x): 
    m=int(s*sr); x=x[:max(0,n-m)]; F[m:m+len(x)]+=x
def tique(g=.5): x=np.arange(int(.09*sr))/sr; return g*(np.sin(2*np.pi*1750*x)*np.exp(-x*85)+.5*np.sin(2*np.pi*3100*x)*np.exp(-x*140))
def sopro(d=.55,g=.35):
    m=int(d*sr); r=rng.standard_normal(m); X=np.fft.rfft(r); f=np.fft.rfftfreq(m,1/sr); X*=np.exp(-((np.log(f+1)-np.log(1100))/.75)**2); r=np.fft.irfft(X,m); r/=np.abs(r).max(); return g*r*np.sin(np.linspace(0,np.pi,m))**2
def sino(fs,g=.35): x=np.arange(int(1.3*sr))/sr; return g*sum(np.sin(2*np.pi*f*x)*np.exp(-x*(4+i))*(x>i*.09) for i,f in enumerate(fs))
for k in (6.65,8.65,10.7,12.2,16.45,17.8,20.45,22.0,22.7): poe(k,tique())
for k in (5.6,9.5,15.05,21.25,24.25,28.7): poe(k,sopro())
for k in np.arange(7.35,8.2,.075): poe(k,tique(.10))
poe(9.0,sino((880,1318.5),.2)); poe(12.8,sino((987.8,),.2)); poe(20.8,sino((880,1108.7,1318.5),.24)); poe(21.55,sino((1174.7,1568),.24)); poe(23.5,sino((880,1318.5,1760),.24)); poe(28.95,sino((440,659.3,880),.3))
# a cama abaixa quando há fala
e=np.abs(v); w=int(.09*sr); e=np.convolve(e,np.ones(w)/w,'same'); duck=1-.55*np.clip(e/np.percentile(e,80),0,1); w2=int(.12*sr); duck=np.convolve(duck,np.ones(w2)/w2,'same')
P/=np.abs(P).max(); M=v/np.abs(v).max()*.88+P*.17*duck+F*.32; M[-int(.8*sr):]*=np.linspace(1,0,int(.8*sr)); M/=np.abs(M).max()/.93
sf.write('mix.wav',M,sr)
