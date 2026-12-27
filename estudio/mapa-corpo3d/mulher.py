# corpo feminino: a mesma anatomia real (cada músculo no lugar) levada a proporções femininas, por região
import numpy as np,trimesh,struct,gzip,sys
from scipy.ndimage import gaussian_filter1d as gf
d=np.load('corpo3d.npz');P=d['P'].astype(float);G=d['G'];A=d['A'];FB=d['B'];T=d['T'];y0,y1=P[:,1].min(),P[:,1].max();H=y1-y0;f=(P[:,1]-y0)/H;x,y,z=P.T;ax=np.abs(x);sg=np.where(x<0,-1.,1.)
ss=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1));tab=lambda q,v:np.interp(v,[a for a,_ in q],[b for _,b in q])
cab=G==62
# braço ou tronco
xb=(.090+(.66-np.minimum(f,.72))*.145)*H;lg=np.where(f<.70,.012,.012+.13*(np.minimum(f,.80)-.70)*2.6);wa=ss(-1,1,(ax-xb)/lg)*(1-ss(.80,.835,f)*0)*(f>.30);wa=np.where(cab,0,wa)
wl=(1-ss(.43,.53,f))*(1-wa)
bins=np.linspace(0,1,201);cen=.5*(bins[1:]+bins[:-1])
def eixo(m,q,modo='meio'):
    o=[]
    for a,b in zip(bins[:-1],bins[1:]):
        s=q[m&(f>=a)&(f<b)];o.append(np.nan if len(s)<12 else (np.percentile(s,2)+np.percentile(s,98))/2)
    o=np.array(o);k=~np.isnan(o);return gf(np.interp(cen,cen[k],o[k]),3)
br=wa>.95;pe=(wl>.95)&(f>.03);tr=(wa<.05)&(f>.42)&(f<.9)&~cab
Bx,Bz=eixo(br,ax),eixo(br,z);Lx,Lz=eixo(pe,ax),eixo(pe,z);Tz=eixo(tr,z);e=lambda E:np.interp(f,cen,E)
sx=tab([(.40,1.04),(.47,1.075),(.51,1.09),(.545,1.06),(.58,.945),(.62,.845),(.66,.845),(.70,.87),(.76,.895),(.80,.91),(.83,.90),(.86,.86),(.90,.88),(.93,.95)],f)
sz=tab([(.40,1.03),(.47,1.07),(.51,1.06),(.55,.99),(.60,.90),(.66,.875),(.72,.875),(.80,.90),(.84,.87),(.88,.88),(.93,.95)],f)
tx=x*sx;tz=e(Tz)+(z-e(Tz))*sz
# braço: acompanha o ombro mais estreito, fica mais fino, ângulo de carregamento um pouco maior
rb=tab([(.38,.90),(.46,.90),(.52,.86),(.60,.83),(.66,.81),(.72,.80),(.78,.84)],f);dx=.0195-.009*ss(.62,.46,f);bx=sg*(e(Bx)-dx+(ax-e(Bx))*rb);bz=e(Bz)*.96+(z-e(Bz))*rb
# perna: quadril mais largo e joelho mais para dentro (ângulo Q maior)
cl=tab([(.02,.96),(.10,.95),(.27,.90),(.36,.97),(.46,1.06),(.52,1.08)],f);rl=tab([(.0,.90),(.06,.89),(.12,.88),(.20,.93),(.27,.92),(.36,.985),(.46,1.03)],f);lx=sg*(e(Lx)*cl+(ax-e(Lx))*rl);lz=e(Lz)+(z-e(Lz))*rl
N=np.stack([tx*(1-wa-wl)+bx*wa+lx*wl,y,tz*(1-wa-wl)+bz*wa+lz*wl],1)
# glúteo mais alto e cheio, lombar um pouco mais curva
N[:,2]-=.007*np.exp(-((f-.515)/.035)**2)*ss(-.01,-.06,z)*(1-wa);N[:,2]+=.006*np.exp(-((f-.60)/.05)**2)*(1-wa)
# cabeça: mandíbula e pescoço finos, testa lisa, nariz menor, lábios cheios
h=cab;X,Y,Z=x[h],y[h],z[h];S=.985;cy=1.60;k=ss(1.556,1.495,Y);X2=X*(1-.115*k*ss(-.02,.05,Z));X2*=1-.05*ss(1.60,1.55,Y)
n=np.exp(-((X/.017)**2+((Y-1.562)/.022)**2))*ss(.09,.105,Z);X2*=1-.16*n;Zn=Z-.0045*n
Zn-=.0042*np.exp(-(((np.abs(X)-.018)/.026)**2+((Y-1.612)/.011)**2))*ss(.05,.08,Z)          # arco da sobrancelha
Zn+=.0036*np.exp(-((X/.019)**2+((Y-1.529)/.0085)**2))*ss(.07,.09,Z)                        # lábios
Zn-=.0040*np.exp(-((X/.022)**2+((Y-1.497)/.012)**2))*ss(.06,.08,Z)                         # queixo
Y2=np.where(Y<1.53,1.53+(Y-1.53)*.93,Y);pn=ss(1.50,1.47,Y);X2=X2*(1-pn)+X*np.interp((Y-y0)/H,[.80,.83,.86,.90],[.90,.88,.85,.87])*pn
N[h]=np.stack([X2*S,cy+(Y2-cy)*S,-.005+(Zn+.005)*S*np.where(Y<1.47,.93,1)],1)
m=trimesh.Trimesh(N,T,process=False);nn=np.nan_to_num(m.vertex_normals);np.savez('corpo3df.npz',P=N,N=nn,A=A,G=G,B=FB,T=T)
print('ombro',np.abs(N[(f>.77)&(f<.8)][:,0]).max().round(3),'era',ax[(f>.77)&(f<.8)].max().round(3),'quadril',np.abs(N[(f>.49)&(f<.52)&(wa<.05)][:,0]).max().round(3),'era',ax[(f>.49)&(f<.52)&(wa<.05)].max().round(3),'cintura',np.abs(N[(f>.61)&(f<.64)&(wa<.05)][:,0]).max().round(3))
def grava(P,N,A,GR,FB,Tn,altura,saida):
    alt=altura/(P[:,1].max()-P[:,1].min());cy=(P[:,1].max()+P[:,1].min())/2
    _,pri=np.unique(Tn.ravel(),return_index=True);o=Tn.ravel()[np.sort(pri)];mp=np.empty(len(P),int);mp[o]=np.arange(len(o));Tn=mp[Tn];P,N,A,GR,FB=[v[o] for v in(P,N,A,GR,FB)]
    Q=np.round((P-[0,cy,0])*alt*32000).astype('<i2');B=np.round(np.clip(FB[:,1:3]*alt,-.99,.99)*32000).astype('<i2');b=struct.pack('<II',len(P),len(Tn))
    dl=lambda a:np.diff(a,prepend=a.dtype.type(0)).astype(a.dtype).tobytes()
    for i in range(3):b+=dl(Q[:,i])
    for i in range(2):b+=dl(B[:,i])
    for i in range(3):b+=np.round(np.clip(N[:,i],-1,1)*127).astype('i1').tobytes()
    b+=np.round(A*255).astype('u1').tobytes()+GR.astype('u1').tobytes();b+=b'\0'*((4-len(b)%4)%4);b+=dl(Tn.ravel().astype('<i4'));c=gzip.compress(b,9);open(saida,'wb').write(c);print(saida,len(c)//1024,'KB')
al_=1.8/H;ya=(y-(y0+y1)/2)*al_;FB=FB.copy();FB[cab]=0;FB[cab,1]=np.clip((ya+.45*z*al_-.625)/(.70-.625),0,1)[cab]*.9
FBf=FB.copy();FBf[cab,1]*=1.8/1.66
grava(N,nn,A,G,FBf,T,1.66,'bin/corpo3df.bin');FBm=FB.copy();grava(P,d['N'],A,G,FBm,T,1.8,'bin/corpo3d.bin')
