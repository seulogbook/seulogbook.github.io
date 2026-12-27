import json,glob,numpy as np,os,sys
from braco import Braco
O=[]; M4=lambda e:np.array(e,float).reshape(4,4).T
for d in sorted(glob.glob('e/*')):
    try: Q=[json.loads(l) for l in open(d+'/quadros.jsonl')]; cj=json.load(open(d+'/cena.json'))
    except Exception: continue
    if len(Q)<20: continue
    INV=np.array([M4(m) for m in cj['inv']]); Bi=M4(cj['bindInv']); B=Braco(cj['nomes'],INV)
    K=np.array([(M4(q['mw'])@Bi)[None]@(np.array([M4(b) for b in q['ossos']])@INV) for q in Q])
    a=B.resolve(K,3,False); b=B.resolve(K,3,True); f=lambda x:np.degrees(np.percentile(np.abs(x),97))
    O.append((max(f(x['psi']) for x in b),os.path.basename(d),[(f(x['psi']),f(x['tau']),f(y['psi']),f(y['tau']),f(y['th'])) for x,y in zip(a,b)]))
print(len(O)); print('exercício: lado E/D  antes psi tau -> depois psi tau (cotovelo girou)')
for t,n,r in sorted(O,key=lambda x:-x[0]): print('%-26s'%n[:26],' | '.join('%4.0f %4.0f -> %4.0f %4.0f (%3.0f)'%x for x in r))
