# emenda de verdade entre a mão e o antebraço do corpo esculpido: tira a sobreposição, fecha com anéis novos e alisa a volta
import numpy as np,sys
from scipy.spatial import cKDTree
def bordas(T):
    E=np.r_[T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]; k=np.sort(E,1); _,inv,c=np.unique(k,axis=0,return_inverse=True,return_counts=True); return E[c[inv.ravel()]==1]
def lacos(B):
    nx={}
    for a,b in B.tolist(): nx.setdefault(a,[]).append(b)
    L=[]
    while nx:
        a=next(iter(nx)); q=[]
        while a in nx: q.append(a); v=nx[a]; b=v.pop(); (nx.pop(a) if not v else None); a=b
        L.append(q)
    return L
def ponte(P,a,b):
    """triângulos entre dois laços já no mesmo sentido, começando próximos; escolhe sempre a diagonal mais curta"""
    a,b=list(a),list(b); i=j=0; n,m=len(a),len(b); F=[]
    while i<n or j<m:
        A,B_=P[a[i%n]],P[b[j%m]]; da=np.linalg.norm(P[a[(i+1)%n]]-B_)+max(0,(i+1)/n-(j)/m-.06)*1 if i<n else 9e9; db=np.linalg.norm(P[b[(j+1)%m]]-A)+max(0,(j+1)/m-(i)/n-.06)*1 if j<m else 9e9
        if da<=db: F.append([a[i%n],a[(i+1)%n],b[j%m]]); i+=1
        else: F.append([a[i%n],b[(j+1)%m],b[j%m]]); j+=1
    return np.array(F)
def costura(d,vao=.006,K=150,NR=3,alcance=.016,it=40):
    D={k:d[k] for k in d.files}; V=D['V'].astype(float); T=D['T'].astype(int); L=[np.array(q) for q in lacos(bordas(T))]; mao=[q for q in L if .1<V[q][:,1].mean()<.3]
    for s in (1,-1):
        hd,br=sorted([q for q in mao if V[q][:,0].mean()*s>0],key=len); 
        # peça da mão: componente ligada ao laço menor
        ch,cb=V[hd].mean(0),V[br].mean(0); perto=np.linalg.norm(V-ch,axis=1); 
        from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
        _,lab=connected_components(coo_matrix((np.ones(len(T)*2),(np.r_[T[:,0],T[:,1]],np.r_[T[:,1],T[:,2]])),shape=(len(V),)*2)); LH,LB=lab[hd[0]],lab[br[0]]
        # eixo: do antebraço para a mão, medido nas duas peças
        fa=V[(lab==LB)&(perto<.09)&(V[:,0]*s>0)].mean(0); fh=V[(lab==LH)].mean(0); u=(fh-fa)/np.linalg.norm(fh-fa)
        tB=(V[br]-ch)@u; tH=(V[hd]-ch)@u; corte_b=min(tB.min(),tH.max()+.0005-vao+.002)-.0005; corte_h=max(tH.max()+.0005,corte_b+vao); print('lado',s,'braço termina',tB.min().round(4),tB.max().round(4),'mão começa',tH.min().round(4),tH.max().round(4),'cortes',round(corte_b,4),round(corte_h,4))
        t=(V-ch)@u; zona=(perto<.10); fora=((lab==LB)&(t>corte_b)&zona&(V[:,0]*s>0))|((lab==LH)&(t<corte_h)); T=T[~fora[T].any(1)]
        # sobras soltas
        _,l2=connected_components(coo_matrix((np.ones(len(T)*2),(np.r_[T[:,0],T[:,1]],np.r_[T[:,1],T[:,2]])),shape=(len(V),)*2)); cnt=np.bincount(l2[T[:,0]],minlength=l2.max()+1); T=T[cnt[l2[T[:,0]]]>400]
        LL=[np.array(q) for q in lacos(bordas(T))]; LL=[q for q in LL if np.linalg.norm(V[q].mean(0)-ch)<.03 and len(q)>30]; A=[q for q in LL if lab[q[0]]==LB]; H=[q for q in LL if lab[q[0]]==LH]; print('laços',[len(q) for q in A],[len(q) for q in H]); A=max(A,key=len); H=max(H,key=len)
        c0=(V[A].mean(0)+V[H].mean(0))/2; e1=np.cross(u,[0,0,1.]); e1/=np.linalg.norm(e1); e2=np.cross(u,e1); ang=lambda P:np.arctan2((P-c0)@e2,(P-c0)@e1)
        def anel(q):      # raio e altura por ângulo, em K amostras
            P=V[q]; a=ang(P); o=np.argsort(a); a=a[o]; r=np.hypot((P-c0)@e1,(P-c0)@e2)[o]; h=((P-c0)@u)[o]; g=np.linspace(-np.pi,np.pi,K,endpoint=False); aa=np.r_[a-2*np.pi,a,a+2*np.pi]; f=lambda y:np.interp(g,aa,np.r_[y,y,y]); return g,f(r),f(h)
        sm=lambda y,w=4:np.convolve(np.r_[y[-20:],y,y[:20]],np.ones(2*w+1)/(2*w+1),'same')[20:-20]
        g,ra,ha=anel(A); _,rh,hh=anel(H); ha=sm(ha,8); hh=sm(hh,8); ra,rh=sm(ra,2),sm(rh,2); novos=[]
        for k in range(1,NR+1):
            x=k/(NR+1); r=ra*(1-x)+rh*x; h=ha*(1-x)+hh*x; novos.append(c0+(r*np.cos(g))[:,None]*e1+(r*np.sin(g))[:,None]*e2+h[:,None]*u)
        n0=len(V); N=np.concatenate(novos); viz=np.unique(np.r_[A,H]); _,iv=cKDTree(V[viz]).query(N); iv=viz[iv]
        for k in D:
            if k in ('V','T'): continue
            if len(D[k])==n0: D[k]=np.concatenate([D[k],D[k][iv]])
        # R (malha de referência): interpola a posição, não copia
        V=np.r_[V,N]; an=[np.arange(n0+k*K,n0+(k+1)*K) for k in range(NR)]
        def orienta(q): a=ang(V[q]); da=np.diff(np.unwrap(a)); q=q if da.sum()>0 else q[::-1]; return np.roll(q,-int(np.argmin(np.abs(np.angle(np.exp(1j*(ang(V[q])+np.pi)))))))
        A_,H_=orienta(A),orienta(H); seq=[A_]+an+[H_]; F=np.concatenate([ponte(V,x,y) for x,y in zip(seq[:-1],seq[1:])])
        n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); m=V[F].mean(1); rad=(m-c0)-((m-c0)@u)[:,None]*u; F=F if (n*rad).sum()>0 else F[:,::-1]; T=np.r_[T,F]
        b=bordas(T); resto=[q for q in lacos(b) if np.linalg.norm(V[q].mean(0)-ch)<.03]; print('bordas que sobraram no punho',[len(q) for q in resto])
        # alisa só a volta da emenda (Taubin), com peso que cai com a distância
        tt=(V-c0)@u; us=np.unique(T); reg=us[(np.linalg.norm(V[us]-c0,axis=1)<.07)&(np.abs(tt[us])<alcance)]; pos=np.full(len(V),-1); pos[reg]=np.arange(len(reg)); E=np.r_[T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]; E=np.unique(np.sort(E,1),axis=0); E=E[(pos[E]>=0).any(1)]; E=np.r_[E,E[:,::-1]]; E=E[pos[E[:,0]]>=0]; w=np.clip(1-np.abs(tt[reg])/alcance,0,1); w=(w*w*(3-2*w))[:,None]; gr=np.bincount(pos[E[:,0]],minlength=len(reg))[:,None]
        for i in range(it):
            for lam in (.55,-.57):
                S=np.zeros((len(reg),3)); np.add.at(S,pos[E[:,0]],V[E[:,1]]); V[reg]+=lam*w*(S/gr-V[reg])
        if 'CAV' in D:
            C=D['CAV'].astype(float)
            for i in range(it): S=np.zeros(len(reg)); np.add.at(S,pos[E[:,0]],C[E[:,1]]); C[reg]+=.6*w[:,0]*(S/gr[:,0]-C[reg])
            D['CAV']=C.astype(D['CAV'].dtype)
    # joga fora os vértices que ficaram sem uso
    us=np.unique(T); nv=np.full(len(V),-1); nv[us]=np.arange(len(us)); n=len(V)
    for k in D:
        if k not in('V','T') and len(D[k])==n: D[k]=D[k][us]
    D['V']=V[us].astype(d['V'].dtype); D['T']=nv[T].astype(d['T'].dtype); return D
if __name__=='__main__':
    d=np.load(sys.argv[1]); D=costura(d); np.savez_compressed(sys.argv[2],**D); print({k:v.shape for k,v in D.items()})
