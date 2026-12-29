"""saltos: qualquer osso ou peça que pula de um quadro para o outro, com os vizinhos parados"""
import sys; from cena import *; from multiprocessing import Pool
def f(s):
    try:
        import os; en='EN' in os.environ; c=Cena(s,pasta='en/'+s if en else ('ei/'+s if 'EI' in os.environ else None)); f_=30/c.fps; lim,fa=(.15,3.) if en else (.03,2.2); tt=[q['t'] for q in c.Q]; bor=[v for z in c.c['S'] for v in z[1:]]; r=[]; X=[]; Pj=np.array([np.linalg.inv(m)[:3,3] for m in c.INV])
        for n in range(c.N if hasattr(c,'N') else len(c.Q)):
            v=[]
            for k in range(c.nc): v.append(np.einsum('nij,nj->ni',np.array(c.K[k][n])[:,:3,:3],Pj)+np.array(c.K[k][n])[:,:3,3])
            X.append(np.concatenate(v))
        X=np.array(X); d=np.linalg.norm(np.diff(X,axis=0),axis=2); m=d.max(1); 
        for i in range(1,len(m)-1):
            viz=max(m[i-1],m[i+1]); 
            if m[i]>lim and m[i]>fa*viz and not (en and any(tt[i]-.02<=v<=tt[i+1]+.02 for v in bor)): j=int(d[i].argmax()); r.append((i,round(m[i]*100),c.c['nomes'][j%len(c.c['nomes'])].replace('mixamorig',''),round(viz*100,1)))
        # peças
        P=[]
        for k in range(86,len(c.G)):
            if any(c.AP[n][k] is None for n in range(len(X))): 
                on=[c.AP[n][k] is not None for n in range(len(X))]
                t=[i for i in range(len(on)-1) if on[i]!=on[i+1]]
                if t and k not in(88,90): P.append(('some',k,t[:4]))
                continue
            C=np.array([(c.AP[n][k]@np.append(np.array(c.c['meshes'][k]['pos'] or [0,0,0]).reshape(-1,3).mean(0),1))[:3] for n in range(len(X))]); e=np.linalg.norm(np.diff(C,axis=0),axis=1)
            for i in range(1,len(e)-1):
                if e[i]>max(.05,lim) and e[i]>fa*max(e[i-1],e[i+1]) and not (en and any(tt[i]-.02<=v<=tt[i+1]+.02 for v in bor)): P.append((k,i,round(e[i]*100)))
        return s,r,P[:8],len(P)
    except Exception as e: return s,repr(e),[],0
if __name__=='__main__':
    S=sys.argv[1:] or [x.strip() for x in open('todos213.txt') if x.strip()]
    with Pool(2) as p:
        for s,r,P,m in p.imap(f,S):
            if r or P: print(s,r,'peças',m,P,flush=True)
    print('FIM')
