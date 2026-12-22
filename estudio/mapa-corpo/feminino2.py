import numpy as np
d=np.load('mf.npz'); Vm,Vf=d['Vm'],d['Vf']; chao=Vm[:,1].min(); conv=lambda p:(p-[0,chao,0])*.104
L=lambda s,k: np.fromfile('/home/claude/mp3d/d/%s.f32'%s,'<f4').reshape(-1,k).astype(np.float64)
R=L('_REST',3); JO=L('JOINTS_0',4).astype(int); W=L('WEIGHTS_0',4); W=W/np.maximum(W.sum(1,keepdims=True),1e-9)
idx=np.load('idx.npy'); Vm=Vm[idx]; Vf=Vf[idx]; A=conv(Vm); print('resíduo geral médio',np.linalg.norm(A-R,axis=1).mean().round(4))
dom=JO[np.arange(len(JO)),W.argmax(1)]
def kabsch(P,Q):
    pc,qc=P.mean(0),Q.mean(0); H=(P-pc).T@(Q-qc); U,S,Vt=np.linalg.svd(H); d=np.sign(np.linalg.det(Vt.T@U.T)); Rm=Vt.T@np.diag([1,1,d])@U.T; return Rm, np.linalg.norm((P-pc)@Rm.T-(Q-qc),axis=1).mean()
ROT={}
grupos={'tronco':[0,1,2,3,4,5,6,7,8],'pernaE':[57],'canelaE':[58],'peE':[59,60,61],'pernaD':[62],'canelaD':[63],'peD':[64,65,66],'ombE':[9],'bracoE':[10],'anteE':[11],'maoE':list(range(12,33)),'ombD':[33],'bracoD':[34],'anteD':[35],'maoD':list(range(36,57))}
for n,js in grupos.items():
    r=np.isin(dom,js)&(W.max(1)>.8)
    if r.sum()<10: r=np.isin(dom,js)
    Rm,res=kabsch(A[r],R[r]); ang=np.degrees(np.arccos(np.clip((np.trace(Rm)-1)/2,-1,1))); print(n,r.sum(),'ângulo %.1f'%ang,'resíduo %.4f'%res)
    for j in js: ROT[j]=Rm
Dm=(Vf-Vm)*.104; Dt=np.zeros_like(Dm)
for k in range(4): Dt+=W[:,k:k+1]*np.einsum('nij,nj->ni',np.array([ROT.get(j,np.eye(3)) for j in JO[:,k]]),Dm)
Rf=R+Dt; print('fem bbox',Rf.min(0).round(3),Rf.max(0).round(3))
# ombro: desloca o pivô com os vértices perto dele
piv=[]
for sg in (1,-1):
    p=np.array([0.206*sg,1.435,0.019]); r=(np.linalg.norm(R-p,axis=1)<0.10)&np.isin(dom,[0,1,2,3,4,9,33]); piv.append((p+Dt[r].mean(0)).round(4).tolist()); print('n',r.sum())
print('pivôs',piv); Rf.astype('<f4').tofile('/home/claude/mp3d/d/_REST_F.f32'); np.save('/home/claude/mp3d/pivf.npy',np.array(piv))
