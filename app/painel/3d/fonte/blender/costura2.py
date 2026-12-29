# costura da virilha: a escultura traz uma dobra rasgada na parte de dentro das coxas; aqui ela é alisada (posição, repouso e pesos)
import numpy as np,sys
from scipy.sparse import coo_matrix,diags
E0='/home/claude/esc/corpo_esc.npz' if len(sys.argv)<2 else sys.argv[1]; SAI=sys.argv[2] if len(sys.argv)>2 else '/tmp/corpo_n.npz'
d=dict(np.load(E0)); V=d['V'].astype(float).copy(); T=d['T']; n=len(V)
E=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); A=coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(n,n)).tocsr(); A.data[:]=1; A=diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
reg=(np.abs(V[:,0])<.13)&(V[:,1]<.06)&(V[:,1]>-.45)&(V[:,2]<.06)
f=T[reg[T].any(1)]
def dobra(P):   # quanto cada vértice foge da vizinhança e quão viradas estão as faces ao redor
    nf=np.cross(P[f[:,1]]-P[f[:,0]],P[f[:,2]]-P[f[:,0]]); nf/=np.maximum(np.linalg.norm(nf,axis=1),1e-14)[:,None]; s=np.zeros((n,3)); q=np.zeros(n)
    for j in range(3): np.add.at(s,f[:,j],nf); np.add.at(q,f[:,j],1)
    return 1-np.linalg.norm(s,axis=1)/np.maximum(q,1)
r=dobra(V)*reg; ruim=r>.12; print('vértices dobrados',ruim.sum(), 'y',V[ruim,1].min(),V[ruim,1].max())
m=ruim.astype(float)
for _ in range(7): m=np.maximum(m,(A@m>0).astype(float))
w=m.copy()
for _ in range(12): w=A@w
w=np.clip(w*1.35,0,1)*reg; w=np.maximum(w,ruim*1.); i=np.where(w>1e-3)[0]; Ai=A[i]
def alisa(X,k,uni=.5):
    X=X.copy()
    for _ in range(k): X[i]+= (w[i,None]*uni)*(Ai@X-X[i])
    return X
print('mexidos',len(i)); V2=alisa(V,160); print('maior passo mm',1e3*np.linalg.norm(V2-V,axis=1).max(), 'sobram',((dobra(V2)*reg)>.12).sum())
R2=alisa(d['R'].astype(float),160)
# pesos: densos na região
nb=int(max(d['J'].max(),0))+1; Wd=np.zeros((n,nb),np.float32); 
for j in range(d['J'].shape[1]): np.add.at(Wd,(np.arange(n),d['J'][:,j]),d['W'][:,j])
Wd=alisa(Wd,60); Jn,Wn=d['J'].copy(),d['W'].copy(); o=np.argsort(-Wd[i],1)[:,:d['J'].shape[1]]; ww=np.take_along_axis(Wd[i],o,1); Jn[i]=o; Wn[i]=ww/ww.sum(1,keepdims=True)
d['V']=V2.astype(np.float32); d['R']=R2.astype(np.float32); d['J']=Jn; d['W']=Wn.astype(np.float32); np.savez_compressed(SAI,**d) if 0 else np.savez(SAI,**d); np.save('/tmp/mexidos.npy',i)
