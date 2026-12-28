# prova no render de verdade antes do lote: quadros mais diferentes do movimento + closes das mãos
# prova.py <quadros> slug...   (CORPO=... escolhe o corpo; SO=vistas só closes)
import sys,os,json,pickle,subprocess,shutil
from vistas import *
def prepara(s,nq,pasta='r/pv/'):
    d=pasta+s; shutil.rmtree(d,ignore_errors=True); os.makedirs(d); c=Cena(s); f=quadros(c,nq); V={}
    aps=[]
    for n,q in enumerate(c.Q):
        a={}
        for j,m in enumerate(c.AP[n]):
            if m is not None and q['ap'][j]:
                v=[float(x) for x in m.T.ravel()]
                if max(abs(x-y) for x,y in zip(v,q['ap'][j]))>1e-5: a[j]=v
        aps.append(a); q['i']=n
    for n in f: V[str(n)]=sum([[[('%d'%k if k else '')+x[0]]+x[1:] for x in vistas(c,n,k)] for k in range(c.nc)],[])
    json.dump(c.c,open(d+'/cena.json','w')); open(d+'/quadros.jsonl','w').write(''.join(json.dumps(q)+'\n' for q in c.Q)); pickle.dump((c.K,c.R,aps),open(d+'/solucao.pkl','wb'),4); json.dump(sorted(f),open(d+'/lista.json','w')); json.dump(V,open(d+'/vistas.json','w')); return d
if __name__=='__main__':
    for s in sys.argv[2:]:
        d=prepara(s,int(sys.argv[1])); r=subprocess.run(['python3','estudio_bl.py','dir='+d,'out='+d+'/q','spp='+os.environ.get('SPP','24'),'fmt=JPEG','corpo='+os.environ.get('CORPO','/home/claude/esc/corpo_esc.npz'),'esc='+os.environ.get('ESC','.4'),'sl=1','corte=1360','vistas=1','lado='+os.environ.get('LADO','300')]+(['so='+os.environ['SO']] if 'SO' in os.environ else []),capture_output=True); print(s,r.returncode,len(os.listdir(d+'/q')),flush=True)
