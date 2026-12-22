import numpy as np, scipy.sparse as sp
from scipy.sparse.linalg import cg
from scipy.spatial import cKDTree
from ajusta import *
w_=np.load('wrap.npz'); X=w_['V'].astype(float); Ks=w_['Ks'].astype(float); R=d['R'].astype(float); MI=d['MI'].astype(int); MW=d['MW'].astype(float); n=len(V); m=len(S)
nb=len(nomes); nm=MI.max()+1
WD=sp.coo_matrix((W.ravel(),(np.repeat(np.arange(n),4),J.ravel())),(n,nb)).tocsr(); MD=sp.coo_matrix((MW.ravel(),(np.repeat(np.arange(n),4),MI.ravel())),(n,nm)).tocsr()
NX=normais(X,T); tr=cKDTree(np.c_[X,.02*NX]); dd,q=tr.query(np.c_[S,.02*NS],k=8,workers=2); iw=1/(dd+.0015)**2; iw/=iw.sum(1,keepdims=True)
I=sp.coo_matrix((iw.ravel(),(np.repeat(np.arange(m),8),q.ravel())),(m,n)).tocsr()
def lap_adj(F,n):
    i=np.r_[F[:,0],F[:,1],F[:,2]]; j=np.r_[F[:,1],F[:,2],F[:,0]]; A=sp.coo_matrix((np.ones(len(i)),(i,j)),(n,n)).tocsr(); return ((A+A.T)>0).astype(float)
A=lap_adj(FS,m); dg=np.asarray(A.sum(1)).ravel(); AD=sp.diags(1/dg)@A; ed=np.median(np.linalg.norm(S[FS[:,0]]-S[FS[:,1]],axis=1))
def difunde(D,it):
    for _ in range(it): D=.5*D+.5*(AD@D)
    return D

def impl(D,r):   # alisamento implícito (raio r) sobre a malha da escultura
    lam=(r/ed)**2; L_=sp.diags(dg)-A; B=(sp.diags(dg)+lam*L_).tocsr(); M=sp.diags(1/B.diagonal()); o_=np.zeros_like(D)
    for k in range(D.shape[1]):
        if np.abs(D[:,k]).max()>1e-6: o_[:,k]=cg(B,dg*D[:,k],x0=D[:,k],rtol=1e-6,M=M,maxiter=2000)[0]
    return o_
W0=np.asarray((I@WD).todense()); mm=W0[:,[i for i,a in enumerate(nomes) if 'Hand' in a]].sum(1); mm=np.clip(difunde(mm[:,None],30)*4,0,1)
# campo contínuo: médias em nós a cada ~1 cm e núcleo de suporte compacto (posição + normal alisada, para o braço não puxar o tronco)
Nl=difunde(NS,250); Nl/=np.linalg.norm(Nl,axis=1,keepdims=True); FE=np.c_[S,.05*Nl]
vx=np.unique(np.floor(np.c_[S/.011,Nl/.9]).astype(int),axis=0,return_index=True)[1]; trn=cKDTree(FE[vx]); print('nós',len(vx))
def campo(D,R,k=110):
    gr=trn.query(FE,k=1,workers=2)[1]; ct=np.bincount(gr,minlength=len(vx)); Dn=np.stack([np.bincount(gr,D[:,c],len(vx)) for c in range(D.shape[1])],1)/np.maximum(ct,1)[:,None]
    o_=np.zeros_like(D); 
    for i0 in range(0,m,60000):
        sl=slice(i0,min(m,i0+60000)); dd_,q_=trn.query(FE[sl],k=k,workers=2); t=np.clip(dd_/np.minimum(R,dd_[:,-1:]),0,1); g_=(1-t)**4*(4*t+1)*np.minimum(ct[q_],30); g_/=g_.sum(1,keepdims=True); o_[sl]=np.einsum('nk,nkc->nc',g_,Dn[q_])
    return o_
W1=campo(campo(W0,.04),.03); Ws=np.clip(W1*(1-mm.reshape(-1,1))+difunde(W0,10)*mm.reshape(-1,1),0,None)
Ms=difunde(np.asarray((I@MD).todense()),2); Rs=I@R; K00=I@Ks.reshape(n,12); mm=mm.reshape(-1,1); Kq=(campo(campo(K00,.07),.05)*(1-mm)+difunde(K00,60)*mm).reshape(m,3,4)
Y=np.einsum('nij,nj->ni',np.linalg.inv(Kq[:,:,:3]),S-Kq[:,:,3]); Vo=np.einsum('nij,nj->ni',np.linalg.inv(Ks[:,:,:3]),X-Ks[:,:,3])
def top4(D):
    k=np.argpartition(-D,3,axis=1)[:,:4]; v=np.take_along_axis(D,k,1); return k,v
NB_=6
def topN(D,N):   # N maiores, descontando o N+1-ésimo: o conjunto de ossos muda sem degrau
    k=np.argpartition(-D,N,axis=1)[:,:N+1]; v=np.take_along_axis(D,k,1); o_=np.argsort(-v,1); k=np.take_along_axis(k,o_,1); v=np.take_along_axis(v,o_,1); v=v[:,:N]-v[:,N:N+1]; return k[:,:N],v/v.sum(1,keepdims=True)
Js,Wv=topN(Ws,NB_); J6=np.c_[J,J[:,:1].repeat(NB_-4,1)]; W6=np.c_[W,np.zeros((n,NB_-4))]; Mi,Mv=top4(Ms)
# short: tecido de compressão. Alisa a anatomia por baixo (mais na virilha) e dá espessura ao pano
y,ax,z=Y[:,1],np.abs(Y[:,0]),Y[:,2]; tp=-.0859*z+.1083; no=(ax<.26)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
sh=ss(-.2611,-.2611+.004,y)*(1-ss(-.007,-.003,y-tp))*no; dentro=ss(-.262,-.225,y)*(1-ss(-.03,0,y-tp))*no
Lz=sp.diags(dg)-A
def alisa(P,r):
    lam=(r/ed)**2; B=sp.eye(m)+lam*(sp.eye(m)-AD); 
    out=P.copy(); M=sp.diags(1/B.diagonal())
    from scipy.sparse.linalg import bicgstab
    for k in range(3): out[:,k]=bicgstab(B,P[:,k],x0=P[:,k],rtol=1e-8,M=M,maxiter=1500)[0]
    return out
idx=np.where((y>-.36)&(y<.2)&no)[0]
P1=alisa(Y,.012); P2=alisa(Y,.045); vir=np.exp(-(Y[:,0]/.055)**2-((y+.035)/.075)**2)*(z>-.16)
fend=np.exp(-(Y[:,0]/.03)**2)*(z<=-.16)*ss(-.12,-.02,y)*(1-ss(.0,.08,y))
g=np.clip(vir*1.6+fend*.9,0,1)[:,None]; al=(1-g)*P1+g*P2; Y2=Y+dentro[:,None]*(al-Y); NY=normais(Y2,FS)
# a frente da virilha não passa da linha das coxas/abdome
Y2=Y2+(sh*.0022)[:,None]*NY
# relevo fino: quanto a superfície sai da versão alisada (sulco < 0 < crista)
from ajusta import normais
def relevo(P,F,ADJ,ed,rs=(.006,.016)):
    N_=normais(P,F); r=0; Q=P.copy(); feito=0
    for q_ in rs:
        for _ in range(int((q_/ed)**2*2)-feito): Q=.5*Q+.5*(ADJ@Q); feito+=1
        h=((P-Q)*N_).sum(1); r=r+np.clip(h/(np.percentile(np.abs(h),93)+1e-9),-1.3,1.3)
    return np.clip(r/2,-1,1)
Cs=relevo(Y2,FS,AD,ed)*(1-.75*sh); Ao=lap_adj(T,n); ADo=sp.diags(1/np.asarray(Ao.sum(1)).ravel())@Ao; Co=relevo(Vo,T,ADo,.0032)*.7
wm_s=Ws[:,[i for i,a in enumerate(nomes) if 'Hand' in a]].sum(1); wm_o=(W*np.array(['Hand' in a for a in nomes])[J]).sum(1)
# pés: forma de repouso do corpo atual (a casca do tênis foi feita em volta dela)
f_=ss(-.94,-.885,Vo[:,1])[:,None]; Vo=V*(1-f_)+Vo*f_
# punho: a borda da mão encosta na escultura e o ajuste some ao longo da mão
Lo=sp.diags(np.asarray(Ao.sum(1)).ravel())-Ao; dgo=np.asarray(Ao.sum(1)).ravel(); NVo=normais(Vo,T); tY=cKDTree(np.c_[Y2,.02*NY]); fx=(wm_o>.2)&(wm_o<.5); liv=(wm_o>=.5)&(wm_o<.985)
q_=tY.query(np.c_[Vo[fx],.02*NVo[fx]],k=6)[1]
# o punho da escultura é mais fino que o da mão antiga: a mão afina do meio da palma até o punho (sem degrau de "luva")
for sd,sg in (('Left',1),('Right',-1)):
    Hj=P[ix[sd+'Hand']]; a_=P[ix[sd+'HandMiddle1']]-Hj; a_/=np.linalg.norm(a_); lado_=(Vo[:,0]*sg>0)
    def perp(X_): r_=X_-Hj; al=r_@a_; return al,r_-al[:,None]*a_
    fb=np.where(fx)[0]; fb_=lado_[fb]; r0=np.linalg.norm(perp(Vo[fb[fb_]])[1],axis=1); r1=np.linalg.norm(perp(Y2[q_[fb_]].mean(1))[1],axis=1); sc_=float(np.median(r1/r0)); print(sd,'punho: escultura/antigo',round(sc_,3))
    mz=np.where((wm_o>.12)&lado_)[0]; al,pp=perp(Vo[mz]); f_=sc_+(1-sc_)*ss(0.,.09,al); Vo[mz]=Hj+al[:,None]*a_+pp*f_[:,None]
NVo=normais(Vo,T); q_=tY.query(np.c_[Vo[fx],.02*NVo[fx]],k=6)[1]; D_=np.zeros((n,3)); D_[fx]=Y2[q_].mean(1)-Vo[fx]; wf=np.where(liv,0.,1.); 
for r_ in (.02,.012):
    B_=(sp.diags(dgo*(wf+1e-7))+(r_/.0032)**2*Lo).tocsr(); M_=sp.diags(1/B_.diagonal()); D_=np.stack([cg(B_,dgo*wf*D_[:,k],x0=D_[:,k],rtol=1e-6,M=M_,maxiter=2000)[0] for k in range(3)],1); wf=np.where(liv,.3,1.)
zona=(wm_o>.2)[:,None]; print('ajuste do punho (mm)',(np.linalg.norm(D_[fx],axis=1).mean()*900).round(2)); Vo=Vo+D_*zona
# emenda do punho: na faixa de sobreposição a mão usa os mesmos pesos e o mesmo relevo da escultura e passa 0,4 mm por baixo dela
zb=np.where((wm_o>.15)&(wm_o<.8))[0]; qz=cKDTree(Y2).query(Vo[zb],k=6,workers=2)[1]; bz=(1-ss(.5,.78,wm_o[zb]))[:,None]
Wz=Ws[qz].mean(1)*bz+np.asarray(WD[zb].todense())*(1-bz); kz,vz_=topN(Wz,NB_); J6[zb]=kz; W6[zb]=vz_
Co=Co*.3; Co[zb]=Cs[qz].mean(1)*bz[:,0]+Co[zb]*(1-bz[:,0])
Vo=Vo-normais(Vo,T)*(.00045*(1-ss(.55,.75,wm_o)))[:,None]*(wm_o>.1)[:,None]
# a escultura termina onde a mão começa, medido pela própria mão (antes sobrava uma "manga" aberta por cima da mão)
cz=np.where(wm_s>.03)[0]; hz=np.where(wm_o>.01)[0]; wm_s=wm_s.copy(); wm_s[cz]=wm_o[hz[cKDTree(Vo[hz]).query(Y2[cz],workers=2)[1]]]
ps=(wm_s<.40)&(Y2[:,1]>-.875); po=(wm_o>.3)|(Vo[:,1]<-.868)
fs=FS[ps[FS].all(1)]; fo=T[po[T].all(1)]
us,fs_=np.unique(fs,return_inverse=True); uo,fo_=np.unique(fo,return_inverse=True)
partes=[(Y2[us],fs_.reshape(-1,3),Rs[us],Js[us],Wv[us],Mi[us],Mv[us],Cs[us]),(Vo[uo],fo_.reshape(-1,3),R[uo],J6[uo],W6[uo],MI[uo],MW[uo],Co[uo])]
tn=np.load('/home/claude/site/app/painel/3d/fonte/blender/tenis.npz'); U=tn['U']; partes.append((V[U]+tn['N']*float(tn['off']),tn['F'],R[U],J6[U],W6[U],MI[U],MW[U],np.zeros(len(U))))
of=0; ac=[[] for _ in range(8)]
for p in partes:
    for k,a in enumerate(p): ac[k].append(a+of if k==1 else a)
    of+=len(p[0]); print(len(p[0]),len(p[1]))
nome=dict(zip('VTRJ',ac)); out=dict(V=np.concatenate(ac[0]).astype(np.float32),T=np.concatenate(ac[1]).astype(np.int32),R=np.concatenate(ac[2]).astype(np.float32),J=np.concatenate(ac[3]).astype(np.int16),W=np.concatenate(ac[4]).astype(np.float32),MI=np.concatenate(ac[5]).astype(np.int16),MW=np.concatenate(ac[6]).astype(np.float32))
out['CAV']=np.concatenate(ac[7]).astype(np.float32)
np.savez_compressed('corpo_esc.npz',**out); print({k:v.shape for k,v in out.items()},nm)
