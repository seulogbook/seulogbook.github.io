"""aparelho contra aparelho e contra o chão: (1) peça que anda abaixo do chão, (2) halter/anilha/barra que entra em peça parada (banco, torre), (3) um halter dentro do outro; (4) pé de apoio que escorrega"""
import sys; from cena import *; from multiprocessing import Pool
from scipy.spatial import cKDTree
def f(s):
    o=[]
    try:
        c=Cena(s); M=c.c['meshes']; nm=[x.replace('mixamorig','') for x in c.c['nomes']]; ns=list(range(0,c.N,max(1,c.N//24))); mov=[];par=[]
        for k in range(86 if len(M)>86 else 0,len(M)):
            if c.AP[0][k] is None or c.aparelho(0,k) is None: continue
            A=np.array([c.AP[n][k] if c.AP[n][k] is not None else np.full((4,4),np.nan) for n in ns])
            if np.isnan(A).any(): continue
            (mov if np.ptp(A,0).max()>.004 or (c.Q[0].get('geo') or {}).get(str(k)) else par).append(k)
        from maos import pontos
        def sup(n,k,passo=.012):
            W=c.aparelho(n,k); i,u,v,T=pontos(M[k],passo,6000); return W[T[i,0]]*(1-u-v)[:,None]+W[T[i,1]]*u[:,None]+W[T[i,2]]*v[:,None]
        y=[(min(c.aparelho(n,k)[:,1].min() for n in ns),k) for k in mov]
        if y and min(y)[0]<-.012: o.append(f'chao {min(y)[0]*100:.1f}cm malha {min(y)[1]}')
        # dentro de peça parada: caixa orientada do objeto parado (local), folga 8 mm
        for p in par:
            P=np.array(M[p]['pos'],float).reshape(-1,3); a,b=P.min(0),P.max(0); 
            vol=np.prod(np.maximum(b-a,1e-3))
            A0=c.AP[0][p]; sc=np.linalg.norm(A0[:3,:3],axis=0); d=(b-a)*sc
            if min(d)<.02 or max(d)>2.4: continue
            U=np.unique(P.round(4),axis=0)
            if len(U)>60 and len(U)<4000:
                ext=np.abs((U-(a+b)/2)/((b-a)/2+1e-9)); 
                if (ext>.8).sum(1).mean()<1.6: continue      # não é caixa
            Ai=np.linalg.inv(A0); pior=(0,)
            for k in mov:
                m=np.array(M[k]['pos'],float).reshape(-1,3); 
                if np.ptp(m,0).max()>.9 and np.sort(np.ptp(m,0))[1]<.02: continue      # cabo
                for n in ns[::2]:
                    W=sup(n,k); L=(W@Ai[:3,:3].T+Ai[:3,3]); g=np.minimum(L-a,b-L)*sc; q=g.min(1); e=q.max()
                    if e>pior[0]: pior=(e,k,n)
            if pior[0]>.012: o.append(f'dentro {pior[0]*100:.1f}cm malha {pior[1]} em {p} q{pior[2]}')
        # halteres um no outro
        g={}
        H=[k for k in mov if .05<np.ptp(np.array(M[k]['pos'],float).reshape(-1,3),0).max()<.45]
        cen=lambda n,k:c.aparelho(n,k).mean(0)
        E=[k for k in H if cen(ns[0],k)[0]>.03 and M[k]['mat']['cor'] not in('dfe3e7',)]; D=[k for k in H if cen(ns[0],k)[0]<-.03 and M[k]['mat']['cor'] not in('dfe3e7',)]
        pior=(0,)
        for n in ns:
            for a in E:
                for b in D:
                    if a==b or np.linalg.norm(cen(n,a)-cen(n,b))>.22: continue
                    r=np.linalg.inv(c.AP[n][a])@np.linalg.inv(c.AP[n][b]) if 0 else None
                    for u,v in((a,b),(b,a)):
                        P=np.array(M[v]['pos'],float).reshape(-1,3); lo,hi=P.min(0),P.max(0); Ai=np.linalg.inv(c.AP[n][v]); L=sup(n,u)@Ai[:3,:3].T+Ai[:3,3]; e=np.minimum(L-lo,hi-L).min(1).max()
                        if e>pior[0]: pior=(e,a,b,n)
        if pior[0]>.012: o.append(f'halteres {pior[0]*100:.1f}cm {pior[1:]}')
        for l in('Left','Right'):
            i=c.mm.ix[l+'ToeBase']; T=np.array([(c.K[0][n][i]@np.r_[c.mm.P[i][:3],1])[:3] for n in range(c.N)]); ap=T[:,1]<.034; e=0
            for n in range(1,c.N):
                if ap[n] and ap[n-1]: e=max(e,np.linalg.norm((T[n]-T[n-1])[[0,2]])*c.fps)
            sl=0; n0=None
            for n in range(c.N):
                if ap[n]: n0=n if n0 is None else n0; sl=max(sl,np.linalg.norm((T[n]-T[n0])[[0,2]]))
                else: n0=None
            if sl>.03: o.append(f'escorrega {l} {sl*100:.0f}cm')
    except Exception as e: o.append('ERRO '+repr(e))
    return s,o
if __name__=='__main__':
    with Pool(2) as p:
        for s,o in p.imap(f,sys.argv[1:] or open('todos213.txt').read().split()):
            if o: print(s,' | '.join(o),flush=True)
    print('FIM')
