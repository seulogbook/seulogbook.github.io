import numpy as np, scipy.sparse as sp, time
from scipy.sparse.linalg import cg
from scipy.spatial import cKDTree
from ajusta import *
x=np.load('x.npy'); K0=transf(x); X,K=lbs(K0,V,J,W); n=len(V)
def lap(F,n):
    i=np.r_[F[:,0],F[:,1],F[:,2]]; j=np.r_[F[:,1],F[:,2],F[:,0]]; A=sp.coo_matrix((np.ones(len(i)),(i,j)),(n,n)).tocsr(); A=((A+A.T)>0).astype(float); return sp.diags(np.asarray(A.sum(1)).ravel())-A
L=lap(T,n); ed=np.median(np.linalg.norm(V[T[:,0]]-V[T[:,1]],axis=1)); print('aresta',ed)
def suaviza(D,w,r,tol=1e-3):
    lam=(r/ed)**2; A=sp.diags(w+1e-6)+lam*L; Mi=1/A.diagonal(); M=sp.diags(Mi); out=np.empty_like(D)
    for k in range(D.shape[1]): out[:,k]=cg(A,w*D[:,k],rtol=tol,M=M,maxiter=400)[0]
    return out
# transformação suavizada (sem vincos entre ossos) -> pose inicial lisa
one=np.ones(n); Kf=K[:,:3,:].reshape(n,12); Ks=suaviza(Kf,one,.03).reshape(n,3,4); X=np.einsum('nij,nj->ni',Ks[:,:,:3],V)+Ks[:,:,3]
mao=np.array(['Hand' in a for a in nomes]); wm=(W*mao[J]).sum(1); pe=V[:,1]<-.93; rig=(wm>.5)|pe
def curv(P,F,N,L,ed,rs):   # relevo em várias escalas: quanto a superfície sai da versão alisada
    fs=[]; Q=P.copy(); deg=1/L.diagonal(); 
    for r in rs:
        k=max(1,int((r/ed)**2*1.0))
        for _ in range(min(k,150)): Q=Q-.5*(deg[:,None]*(L@Q))
        h=((P-Q)*N).sum(1); s=np.percentile(np.abs(h),90)+1e-9; fs.append(np.clip(h/s,-1.5,1.5))
    return np.stack(fs,1)
LS=lap(FS,len(S)); eS=np.median(np.linalg.norm(S[FS[:,0]]-S[FS[:,1]],axis=1)); print('aresta esc',eS)
cS=curv(S,FS,NS,LS,eS,(.008,.02)); t0=time.time()
cX=curv(X,T,normais(X,T),L,ed,(.008,.02))
for it,(r,lc) in enumerate([(.10,.008),(.08,.010),(.06,.012),(.05,.012),(.04,.012),(.03,.010),(.025,.008),(.02,.006),(.015,.004),(.012,.002),(.010,0),(.008,0)]):
    N_=normais(X,T); ln=.03 if it<8 else .015
    tr=cKDTree(np.c_[S,ln*NS,lc*cS]); dd,q=tr.query(np.c_[X,ln*N_,lc*cX],workers=2)
    D=S[q]-X; dn=np.linalg.norm(D,axis=1); w=((NS[q]*N_).sum(1)>.4)*np.exp(-(dn/.05)**2); w=np.where(rig,.02 if it<9 else 0.,w); D=np.where(rig[:,None],0,D)
    X=X+suaviza(D,w,r); print(it,r,'dist',np.median(cKDTree(S).query(X[~rig][::20])[0]).round(5),round(time.time()-t0),'s',flush=True)
np.savez('wrap.npz',V=X.astype(np.float32),F=T,Ks=Ks.astype(np.float32),rig=rig)
