import numpy as np
from scipy.spatial import cKDTree
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as Rt
def normais(V,F):
    n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); N=np.zeros_like(V)
    for k in range(3):
        for a in range(3): N[:,a]+=np.bincount(F[:,k],n[:,a],len(V))
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
e=np.load('esc.npz'); S=e['V']; FS=e['F']; lo,hi=S.min(0),S.max(0); c=(lo+hi)/2; S=(S-c)*(2/(hi[1]-lo[1])); NS=normais(S,FS)
# centro de simetria em x pela média das extremidades do tronco
S[:,0]-=np.median(S[np.abs(S[:,1]-.2)<.05][:,0])
np.savez('esc_n.npz',V=S.astype(np.float32),F=FS,N=NS.astype(np.float32))
d=np.load('corpo.npz'); V=d['V'].astype(float); T=d['T']; J=d['J'].astype(int); W=d['W'].astype(float); W/=W.sum(1,keepdims=True); N=normais(V,T)
o=np.load('ossos.npz'); nomes=[a.replace('mixamorig','') for a in o['nomes']]; P=o['P']; ix={a:i for i,a in enumerate(nomes)}
# segmentos: osso -> (início, fim)
seg={'Hips':('Hips','Spine'),'Spine':('Spine','Spine1'),'Spine1':('Spine1','Spine2'),'Spine2':('Spine2','Neck'),'Neck':('Neck','Head'),'Head':('Head','HeadTop_End')}
for s in ('Left','Right'):
    seg.update({s+'Shoulder':(s+'Shoulder',s+'Arm'),s+'Arm':(s+'Arm',s+'ForeArm'),s+'ForeArm':(s+'ForeArm',s+'Hand'),s+'UpLeg':(s+'UpLeg',s+'Leg'),s+'Leg':(s+'Leg',s+'Foot'),s+'Foot':(s+'Foot',s+'ToeBase'),s+'ToeBase':(s+'ToeBase',s+'Toe_End')})
def pai(n):
    if 'Hand' in n: return n[:4 if n[0]=='L' else 5]+'ForeArm'
    if n.startswith(('HeadTop','LeftEye','RightEye')): return 'Head'
    if 'Toe_End' in n: return n.replace('Toe_End','ToeBase')
    return n
mapa=np.array([ix[pai(n)] for n in nomes])
meio=['Hips','Spine','Spine1','Spine2','Neck','Head','HeadTop_End']; lat=['Shoulder','Arm','ForeArm','Hand','UpLeg','Leg','Foot','ToeBase','Toe_End']
ini={'Hips':(.09,-.05),'Spine':(.2,-.04),'Spine1':(.3,-.05),'Spine2':(.45,-.1),'Neck':(.69,-.1),'Head':(.760,.002),'HeadTop_End':(.996,.025)}
inl={'Shoulder':(.06,.66,-.08),'Arm':(.235,.57,-.12),'ForeArm':(.335,.29,-.12),'Hand':(.425,-.0,-.0),'UpLeg':(.115,.03,-.05),'Leg':(.135,-.44,-.05),'Foot':(.135,-.9,-.11),'ToeBase':(.17,-.97,.05),'Toe_End':(.18,-.985,.12)}
bones=['Hips','Spine','Spine1','Spine2','Neck','Head','Shoulder','Arm','ForeArm','UpLeg','Leg','Foot','ToeBase']
x0=np.r_[[v for m in meio for v in ini[m]],[v for m in lat for v in inl[m]],np.zeros(len(bones)),np.zeros(5)]   # posições, log-escala radial, torção (arm,forearm,upleg,leg,foot)
def alvo(x):
    Q=P.copy(); k=0
    for m in meio: Q[ix[m]]=(0,x[k],x[k+1]); k+=2
    for m in lat: Q[ix['Left'+m]]=x[k:k+3]; Q[ix['Right'+m]]=x[k:k+3]*[-1,1,1]; k+=3
    sr=dict(zip(bones,np.exp(x[k:k+len(bones)]))); sr['Shoulder']=sr['Spine2']; sr['Head']=1.0
    return Q,sr,dict(zip(('Arm','ForeArm','UpLeg','Leg','Foot'),x[k+len(bones):]))
def transf(x):
    Q,sr,tw=alvo(x); M=np.tile(np.eye(4),(len(nomes),1,1))
    for b,(a,f) in seg.items():
        base=b.replace('Left','').replace('Right',''); p0,p1=P[ix[a]],P[ix[f]]; q0,q1=Q[ix[a]],Q[ix[f]]
        u=(p1-p0); lu=np.linalg.norm(u); u/=lu; w=(q1-q0); lw=np.linalg.norm(w); w/=lw
        ax=np.cross(u,w); s_=np.linalg.norm(ax); R=Rt.from_rotvec(ax/max(s_,1e-9)*np.arctan2(s_,u@w)).as_matrix()
        t=tw.get(base,0)*(1 if b.startswith('Left') else -1); R=Rt.from_rotvec(w*t).as_matrix()@R
        A=R@(sr[base]*(np.eye(3)-np.outer(u,u))+lw/lu*np.outer(u,u)); M[ix[b],:3,:3]=A; M[ix[b],:3,3]=q0-A@p0
    return M[mapa]
def lbs(M,V,J,W):
    K=np.einsum('nk,nkij->nij',W,M[J]); return np.einsum('nij,nj->ni',K[:,:3,:3],V)+K[:,:3,3],K
if __name__=='__main__':
    mao=np.array(['Hand' in n for n in nomes]); wm=(W*mao[J]).sum(1)
    r=np.random.default_rng(1); cand=np.where((wm<.05)&(V[:,1]>-.9))[0]; id_=r.choice(cand,5000,replace=False)
    tr=cKDTree(S); x=x0.copy(); rg0=np.full(14,.15); rg0[10:14]=30; reg=np.r_[rg0,np.full(27,.15),np.full(len(bones),.12),np.full(5,.15)]
    for it in range(22):
        M=transf(x); X,K=lbs(M,V[id_],J[id_],W[id_]); Nn=np.einsum('nij,nj->ni',np.linalg.inv(K[:,:3,:3]).transpose(0,2,1),N[id_]); Nn/=np.linalg.norm(Nn,axis=1,keepdims=True)
        dd,q=tr.query(X,k=12); comp=(NS[q]*Nn[:,None]).sum(2); cst=dd+.12*(1-comp); b=q[np.arange(len(q)),cst.argmin(1)]; ok=(NS[b]*Nn).sum(1)>.5
        def res(x):
            X,_=lbs(transf(x),V[id_],J[id_],W[id_]); D=(X-S[b])*ok[:,None]; pl=(D*NS[b]).sum(1); h=.03
            r1=np.r_[pl,.35*D.ravel()]; r1=np.sign(r1)*np.sqrt(2*h*h*(np.sqrt(1+(r1/h)**2)-1))
            return np.r_[r1*10/np.sqrt(len(id_)/100),reg*(x-x0)*3]
        sol=least_squares(res,x,max_nfev=4); x=sol.x
        if it%3==0 or it==21: print(it,'dist média',dd[:,0][ok].mean().round(4),'ok',ok.mean().round(3),'custo',round(sol.cost,3),flush=True)
    np.save('x.npy',x); Q,sr,tw=alvo(x)
    for m in meio+['Left'+a for a in lat]: print(m,Q[ix[m]].round(3),end=' | ')
    print(); print({k:round(v,2) for k,v in sr.items()},{k:round(v,2) for k,v in tw.items()})
    X,_=lbs(transf(x),V,J,W); np.savez('pose.npz',V=X.astype(np.float32),F=T)
