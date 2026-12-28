# cabo de polia que atravessa o corpo: pontos do cabo dentro da pele
import sys,cena; from cena import *; from multiprocessing import Pool; from scipy.spatial import cKDTree
def f(s):
    try:
        c=Cena(s); nm=[n.replace('mixamorig','') for n in c.c['nomes']]; dom=J[np.arange(len(V0)),Wt.argmax(1)]; o={}
        ks=[k for k in range(86,len(c.G)) if c.c['meshes'][k]['mat']['cor'] in('17191c','c8ff3d') and len(c.G[k][0]) and np.ptp(c.G[k][0],0)[0]<.03 and np.ptp(c.G[k][0],0)[1]>.4 and np.ptp(c.G[k][0],0)[2]<.03]
        if not ks: return s,None
        for n in np.linspace(0,c.N-1,21).astype(int):
            X=c.corpo(n); fn=np.cross(X[T0[:,1]]-X[T0[:,0]],X[T0[:,2]]-X[T0[:,0]]); N=np.zeros_like(X); [np.add.at(N,T0[:,i],fn) for i in range(3)]; N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12); T=cKDTree(X)
            for k in ks:
                A=c.AP[n][k]
                if A is None: continue
                P=c.G[k][0]; y=np.linspace(P[:,1].min(),P[:,1].max(),160); q=np.c_[0*y,y,0*y]@A[:3,:3].T+A[:3,3]; d,i=T.query(q); s_=((q-X[i])*N[i]).sum(1); de=(s_<-.004)&(d<.09)
                if de.any(): m=float(-s_[de].min()*1000); b=nm[np.bincount(dom[i[de]]).argmax()]; v=o.get((k,b)); o[(k,b)]=(round(m),int(n),1+(v[2] if v else 0)) if not v or m>v[0] else (v[0],v[1],v[2]+1)
        return s,o
    except Exception as e: return s,repr(e)
if __name__=='__main__':
    S=sys.argv[1:] or [x.strip() for x in open('todos213.txt') if x.strip()]
    with Pool(2) as p:
        for s,o in p.imap(f,S):
            if o: print(s,o,flush=True)
