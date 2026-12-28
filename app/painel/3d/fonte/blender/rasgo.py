# pele esticada ou amassada demais: aresta da malha na pose / em repouso, e giro acumulado do braço
import sys,cena; from cena import *; from multiprocessing import Pool
E_=np.unique(np.sort(np.concatenate([T0[:,[0,1]],T0[:,[1,2]],T0[:,[0,2]]]),1),axis=0); L0=np.linalg.norm(V0[E_[:,0]]-V0[E_[:,1]],axis=1); ok=L0>.002; E_,L0=E_[ok],L0[ok]
def f(s):
    try:
        c=Cena(s); nm=[n.replace('mixamorig','') for n in c.c['nomes']]; dom=J[np.arange(len(V0)),Wt.argmax(1)]; o=[]
        for k in range(c.nc):
            b=(0,0,'')
            for n in np.unique(np.linspace(0,c.N-1,17).astype(int)):
                X=c.corpo(n,k); r=np.linalg.norm(X[E_[:,0]]-X[E_[:,1]],axis=1)/L0; q=np.sort(r)[-40]
                if q>b[0]: i=np.argsort(r)[-40:]; b=(round(float(q),2),int(n),nm[np.bincount(dom[E_[i,0]]).argmax()])
            g=[(int(np.degrees(np.abs(R['psi']).max())),int(np.degrees(np.abs(R['tau']).max()))) for R in c.R[k]]; o.append((b,g))
        return s,o
    except Exception as e: return s,repr(e)
if __name__=='__main__':
    S=sys.argv[1:] or [x.strip() for x in open('todos213.txt') if x.strip()]
    with Pool(2) as p:
        for s,o in p.imap(f,S): print(s,o,flush=True)
