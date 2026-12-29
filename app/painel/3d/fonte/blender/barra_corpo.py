"""distância entre a barra (ou o pegador) e a pele do tronco no ponto mais perto, e altura do queixo em relação à barra"""
import sys,os,json; from cena import *; from multiprocessing import Pool
dom=J[np.arange(len(VH)),Wt.argmax(1)]
def f(s):
    try:
        r=[]
        for pa in(('ei','e30') if not os.environ.get('SO') else (os.environ['SO'],)):
            p=f'/home/claude/mov/{pa}/{s}'
            if not os.path.exists(p+'/quadros.jsonl'): continue
            c=Cena(s,pasta=p); nm=[n.replace('mixamorig','') for n in c.c['nomes']]; tr=[i for i,n in enumerate(nm) if n in('Spine','Spine1','Spine2','Neck','LeftShoulder','RightShoulder','Hips')]; cb=[i for i,n in enumerate(nm) if n=='Head']; ids=np.where(np.isin(dom,tr))[0][::7]; ih=np.where(np.isin(dom,cb))[0]
            h0=VH[ih]; q=h0[(h0[:,2]>np.percentile(h0[:,2],80))]; quei=ih[np.where((h0[:,2]>np.percentile(h0[:,2],88)))[0]]; quei=quei[np.argsort(VH[quei][:,1])[:60]]
            if c.fps and len(r)<0: pass
            hx=[c.mm.ix[l+'HandMiddle1'] for l in('Left','Right')]; b=None
            for n in range(0,c.N,3):
                X=c.corpo(n,0,ids); H=[(c.K[0][n][i]@np.r_[np.array(c.mm.P)[i][:3],1])[:3] for i in hx]; a,z=H; u=(z-a); t=np.clip((X-a)@u/(u@u),0,1); d=np.linalg.norm(X-a-t[:,None]*u,axis=1); k=d.argmin(); cq=c.corpo(n,0,quei).mean(0); m=(a+z)/2; v=(round(float(d[k])*100,1),n,round(float(m[1]-X[k,1])*100,1),round(float(cq[1]-m[1])*100,1),[int(q*100) for q in (X[k]-(a+t[k]*u))])
                if b is None or v[0]<b[0]: b=v
                if len(r)==0 or v[3]>r[-1][0]: r.append((v[3],n))
            print(s,pa,'perto',b,'queixo acima no máximo',r[-1],flush=True); r=[]
    except Exception as e: print(s,repr(e),flush=True)
if __name__=='__main__':
    L=[s for s in open('todos213.txt').read().split() if s.startswith(('supino','puxada','remada','barra-fixa','gravitron','desenv','push','rosca-drag','pulldown','agachamento-goblet'))]
    with Pool(2) as p: p.map(f,sys.argv[1:] or L,chunksize=1)
