# corpo atravessando colunas e travessas retas (caixas alinhadas) do aparelho
import sys,cena; from cena import *; from multiprocessing import Pool
def f(s):
    try:
        c=Cena(s); nm=[n.replace('mixamorig','') for n in c.c['nomes']]; dom=J[np.arange(len(V0)),Wt.argmax(1)]; o={}
        for n in np.linspace(0,c.N-1,13).astype(int):
            for kc in range(c.nc):
                X=c.corpo(n,kc)
                for k in range(8,len(c.G)):
                    m=c.c['meshes'][k]['mat']
                    if m['cor'] not in('3b4149','4a4f55','343a41','0f1117','191b1e','c9cbcd','8a9099'): continue
                    P=c.aparelho(n,k)
                    if P is None or len(P)<8: continue
                    A=c.AP[n][k][:3,:3]; L=c.G[k][0]; e=np.ptp(L,0)
                    if np.sort(e)[2]<.5 or len(L)>400 and np.sort(e)[1]>.3: continue
                    x=(X-c.AP[n][k][:3,3])@np.linalg.inv(A).T; lo,hi=L.min(0),L.max(0); es=np.linalg.norm(A,axis=0); i=((x>lo)&(x<hi)).all(1)
                    if np.sort(e*es)[1]>.14 or not i.any(): continue
                    d=(np.minimum(x[i]-lo,hi-x[i])*es).min(1).max()
                    if d>.008:
                        q=nm[np.bincount(dom[i]).argmax()]; v=o.get(k); 
                        if v is None or d>v[0]: o[k]=(round(float(d),3),q,int(n),(e*es).round(2).tolist())
        return s,o
    except Exception as e: return s,repr(e)
if __name__=='__main__':
    S=sys.argv[1:] or [x.strip() for x in open('todos213.txt') if x.strip()]
    with Pool(2) as p:
        for s,o in p.imap(f,S):
            if o: print(s,o,flush=True)
