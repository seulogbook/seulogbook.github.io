import json, sys, numpy as np
FEM=len(sys.argv)>1 and sys.argv[1]=='f'   # 'f' = corpo feminino (precisa de d/_REST_F.f32 e pivf.npy, feitos por feminino.py)
rng=np.random.default_rng(7)
# antes: node dump.mjs ../../app/painel/3d/models/Atleta2.glb d   (precisa de @gltf-transform/core, @gltf-transform/extensions e meshoptimizer)
L=lambda s,k: np.fromfile('d/%s.f32'%s,'<f4').reshape(-1,k).astype(np.float64)
R=L('_REST_F' if FEM else '_REST',3); N=L('NORMAL',3); JO=L('JOINTS_0',4).astype(int); W=L('WEIGHTS_0',4); MI=L('_MUSI',4).astype(int); MW=L('_MUSW',4); F=np.fromfile('d/indices.u32','<u4').reshape(-1,3)
W=W/np.maximum(W.sum(1,keepdims=True),1e-9)
# braços para baixo: gira a cadeia do braço em torno do ombro (eixo frente-trás)
def rot(a): c,s=np.cos(a),np.sin(a); return np.array([[c,-s,0],[s,c,0],[0,0,1]])
V=np.zeros_like(R); Nn=np.zeros_like(N); ANG=np.radians(74)
esq=set(range(10,33)); dir_=set(range(34,57))
Re,Rd=rot(-ANG),rot(ANG); pe,pd=(np.load('pivf.npy') if FEM else np.array([[0.206,1.435,0.019],[-0.206,1.435,0.019]]))
for k in range(4):
    j=JO[:,k]; w=W[:,k:k+1]; e=np.isin(j,list(esq))[:,None]; d=np.isin(j,list(dir_))[:,None]
    ve=(R-pe)@Re.T+pe; vd=(R-pd)@Rd.T+pd
    V+=w*np.where(e,ve,np.where(d,vd,R)); Nn+=w*np.where(e,N@Re.T,np.where(d,N@Rd.T,N))
Nn/=np.maximum(np.linalg.norm(Nn,axis=1,keepdims=True),1e-9)
print('bbox',V.min(0).round(2),V.max(0).round(2))
MUS=['quad','quad','quad','glute','glute','glute','gmed','gmed','gmed','gmin','tfl','add','add','ham','ham','calf','erect','abs','obl','chest','chest','chest','delt','delt','delt','trapS','trapM','trapI','rhomb','lats','lats','lats','teres','biceps','brach','triceps','triceps','brachiorad','forearm','forearm','tib']
MAPA={'quad':'quadriceps','glute':'glutes','gmed':'abductors','gmin':'abductors','tfl':'abductors','add':'adductors','ham':'hamstrings','calf':'calves','erect':'lower back','abs':'abdominals','obl':'abdominals','chest':'chest','delt':'shoulders','trapS':'traps','trapM':'middle back','trapI':'middle back','rhomb':'middle back','lats':'lats','teres':'lats','biceps':'biceps','brach':'biceps','triceps':'triceps','brachiorad':'forearms','forearm':'forearms','tib':''}
G=['chest','shoulders','triceps','biceps','forearms','traps','lats','middle back','lower back','abdominals','glutes','quadriceps','hamstrings','calves','adductors','abductors']
am=MW.argmax(1); mi=MI[np.arange(len(MI)),am]; mw=MW[np.arange(len(MI)),am]; mi=np.where(mw>=0.34,mi,-1)
# direção das fibras: eixo principal de cada músculo (por lado), na pose final; t = posição ao longo da fibra
fib=np.zeros((len(V),3)); tt=np.zeros(len(V))
for m in set(mi)-{-1}:
    r=np.where(mi==m)[0]
    if len(r)<6: continue
    P=V[r]-V[r].mean(0); u,s,vt=np.linalg.svd(P,full_matrices=False); ax=vt[0]
    if ax[1]<0: ax=-ax
    fib[r]=ax; t=P@ax; tt[r]=(t-t.min())/max(t.max()-t.min(),1e-6)
gid=np.zeros(len(V),int)
for i in range(len(V)):
    if mi[i]>=0:
        a=MAPA[MUS[mi[i]//2]]; gid[i]=G.index(a)+1 if a else 0
# amostra a superfície por área; músculo mais denso que pele
tri=V[F]; ar=0.5*np.linalg.norm(np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]),axis=1)
gt=gid[F]; mus=(gt>0).sum(1)>=2
peso=ar*np.where(mus,1.75,0.85); peso/=peso.sum(); NP=22000
ti=rng.choice(len(F),NP,p=peso); a=rng.random(NP); b=rng.random(NP); f=a+b>1; a[f]=1-a[f]; b[f]=1-b[f]; c=1-a-b; bc=np.stack([c,a,b],1)
P=(V[F[ti]]*bc[:,:,None]).sum(1); Np=(Nn[F[ti]]*bc[:,:,None]).sum(1); Np/=np.maximum(np.linalg.norm(Np,axis=1,keepdims=True),1e-9)
vmax=F[ti][np.arange(NP),bc.argmax(1)]
# grupo do ponto = maioria dos 3 vértices
g3=gid[F[ti]]; gp=np.where((g3[:,0]==g3[:,1])|(g3[:,0]==g3[:,2]),g3[:,0],np.where(g3[:,1]==g3[:,2],g3[:,1],gid[vmax]))
fb=fib[vmax]; tp=tt[vmax]; fb[gp==0]=0
lado=(P[:,0]<0).astype(int)   # 0 = x>0, 1 = x<0
chave=gp*2+lado; o=np.argsort(chave,kind='stable'); P,Np,fb,tp,chave=P[o],Np[o],fb[o],tp[o],chave[o]
cont=np.bincount(chave,minlength=(len(G)+1)*2).astype('<u2')
buf=bytearray(); buf+=np.array([len(cont)],'<u2').tobytes(); buf+=cont.tobytes()
rec=np.zeros(NP,dtype=[('p','<i2',3),('n','i1',3),('f','i1',3),('t','u1')])
rec['p']=np.round(np.stack([P[:,0],P[:,1]-(0.83 if FEM else 0.9),P[:,2]],1)*32000).astype('<i2'); rec['n']=np.round(Np*127); rec['f']=np.round(fb*127); rec['t']=np.round(tp*255)
buf+=rec.tobytes(); open('mapa-corpo-f.bin' if FEM else 'mapa-corpo.bin','wb').write(buf); print(len(buf),'bytes', NP,'pontos', dict(zip(['pele']+G,[int(cont[2*i]+cont[2*i+1]) for i in range(len(G)+1)])))
np.savez('pts_f.npz' if FEM else 'pts.npz',P=P,N=Np,f=fb,g=chave//2)
