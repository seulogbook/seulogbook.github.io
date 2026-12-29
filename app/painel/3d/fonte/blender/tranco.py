# tranco: maior giro da mão e do antebraço entre dois quadros (graus a 30 qps), fora de troca de tomada; e pior dobra do punho
import sys,cena; from cena import *; from braco import ortog; from multiprocessing import Pool
def f(s):
    try:
        c=Cena(s); r=[]
        for k in range(c.nc):
            for j,g in enumerate(c.B.L):
                R=ortog(c.K[k][:,g['iH'],:3,:3]); h=c.mm.H[g['l']]; d=np.degrees(np.arccos(np.clip((np.einsum('nij,nij->n',R[1:],R[:-1])-1)/2,-1,1))); R0=ortog(np.array([np.array((q['corpos'][k] if q.get('corpos') else q)['ossos'][g['iH']],float).reshape(4,4).T[:3,:3] for q in c.Q])); d0=np.degrees(np.arccos(np.clip((np.einsum('nij,nij->n',R0[1:],R0[:-1])-1)/2,-1,1))); W=c.R[k][j]['W']; v=np.linalg.norm(np.diff(W,axis=0),axis=1)*100; ct=[x-1 for x in c.mm.cortes if x]; e=np.ones(len(d),bool); e[ct]=False; d=d*e; v=v*e; a=np.degrees(np.arccos(np.clip(((R@h['f'])*c.R[k][j]['f']).sum(1),-1,1))); r.append(f"{g['l'][0]} giro {d.max():.0f}@{d.argmax()} (app {(d0*e).max():.0f}) passo {v.max():.1f}cm@{v.argmax()} punho {a.max():.0f}@{a.argmax()} vir {(c.rel[k] or {}).get(g['l'],{}).get('virou',0)}")
        return s,' | '.join(r)
    except Exception as e: return s,repr(e)
if __name__=='__main__':
    S=sys.argv[1:] or [x.strip() for x in open('todos213.txt') if x.strip()]
    with Pool(2) as p:
        for s,r in p.imap(f,S): print(s,r,flush=True)
