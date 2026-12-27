import json,sys,numpy as np,glob,os,warnings; warnings.filterwarnings('ignore')
from braco import Braco; from maos import Maos,cilindros
M4=lambda e:np.array(e,float).reshape(4,4).T; ok=0; X=[]
for d in sorted(glob.glob('e/*')):
    s=os.path.basename(d); d2='e2/'+s if os.path.exists('e2/'+s+'/quadros.jsonl') else d
    try: c=json.load(open(d2+'/cena.json')); Q=[json.loads(l) for l in open(d2+'/quadros.jsonl')]
    except Exception: continue
    if len(Q)<30: continue
    INV=np.array([M4(m) for m in c['inv']]); K=np.array([np.array([M4(b) for b in q['ossos']])@INV for q in Q]); AP=[[M4(a) if a else None for a in q['ap']] for q in Q]; B=Braco(c['nomes'],INV); m=Maos(c['nomes'],INV,cilindros(c['meshes']))
    try: K2,rel=m.resolve(K,AP,3.,B)
    except Exception as e: X.append((s,'ERRO '+str(e)[:80])); continue
    R=B.resolve(K2,3.); p=[]
    for l,r,g in zip(('Left','Right'),rel.values(),R):
        psi=np.degrees(np.percentile(np.abs(g['psi']),97)); n=l[0]
        if r['pega']<.3 and r['fech']>55: p.append(f'{n} fechada sem barra ({r["fech"]:.0f}°)')
        if 'punho' in r and r['punho'][1]>62: p.append(f'{n} punho {r["punho"][0]:.0f}->{r["punho"][1]:.0f}')
        if psi>95: p.append(f'{n} giro {psi:.0f}')
        if r.get('falta',0)>.006: p.append(f'{n} não alcança {100*r["falta"]:.1f}cm')
        if r.get('mex',0)>.12: p.append(f'{n} mudou {100*r["mex"]:.0f}cm')
        if r.get('cot',0)>75: p.append(f'{n} cotovelo {r["cot"]:.0f}')
    if p: X.append((s,' · '.join(p)))
    else: ok+=1
print('sem pendência',ok,'| com pendência',len(X))
for s,t in X: print('%-28s %s'%(s,t))
