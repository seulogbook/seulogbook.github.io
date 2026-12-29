"""peça entrando na cabeça, no tronco, no quadril ou na coxa em QUALQUER quadro (o pene.py só olhava 3 instantes): cilindros e caixas"""
import sys,os; from cena import *; from multiprocessing import Pool
dom=J[np.arange(len(VH)),Wt.argmax(1)]
def f(s):
    out={}
    for pa in('ei','e30'):
        p=f'/home/claude/mov/{pa}/{s}'
        if not os.path.exists(p+'/quadros.jsonl'): continue
        try: c=Cena(s,pasta=p)
        except Exception: continue
        nm=[n.replace('mixamorig','') for n in c.c['nomes']]; ids=np.concatenate([np.where(np.isin(dom,[i for i,n in enumerate(nm) if n in g]))[0][::st] for g,st in((('Head','Neck'),9),(('Spine','Spine1','Spine2','Hips','LeftUpLeg','RightUpLeg'),23))]); reg=np.array([nm[d] for d in dom[ids]])
        for kc in range(c.nc):
            for n in range(0,c.N,3):
                C=c.corpo(n,kc,ids)
                for k,(P,T,_) in enumerate(c.G):
                    if k<88 or len(P)<20: continue
                    A=c.AP[n][k]
                    if A is None or c.c['meshes'][k]['mat']['tipo']=='MeshLambertMaterial' or (c.Q[n].get('geo') or {}).get(str(k)): continue
                    lo,hi=P.min(0),P.max(0); e=np.linalg.norm(A[:3,:3],axis=0); h=(hi-lo)/2; o=(hi+lo)/2; sz=h*e*2
                    if sz.max()<.05 or np.sort(sz)[1]<.012: continue
                    q=(C-A[:3,3])@np.linalg.inv(A[:3,:3]).T-o; den=(h-np.abs(q))*e
                    if np.sort(sz)[0]/np.sort(sz)[1]>.9 or len(P) in(100,124,172,196,220,66): ax=int(np.argmax(sz)) if np.sort(sz)[2]>1.3*np.sort(sz)[1] else int(np.argmin(sz)); r=[i for i in range(3) if i!=ax]; den=np.stack([den[:,ax],h[r].mean()*e[r].mean()-np.linalg.norm(q[:,r]*e[r],axis=1)],1)
                    dp=den.min(1); I=dp>.014
                    if I.any():
                        for g in set(reg[I]): v=float(dp[I&(reg==g)].max()); K=(k,g); 
                        for g in set(reg[I]):
                            v=float(dp[I&(reg==g)].max())
                            if v>out.get((k,g),(0,))[0]: out[(k,g)]=(v,pa,n,c.c['meshes'][k]['mat']['cor'],sz.round(2).tolist())
    return s,out
if __name__=='__main__':
    with Pool(2) as p:
        for s,o in p.imap(f,sys.argv[1:] or open('todos213.txt').read().split()):
            for (k,g),v in sorted(o.items(),key=lambda t:-t[1][0])[:6]: print(s,k,g,f'{v[0]*1000:.0f}mm',v[1],v[2],v[3],v[4],flush=True)
    print('FIM')
