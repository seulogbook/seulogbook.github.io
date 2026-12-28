# pacote da prova: só os quadros escolhidos (já com mãos, braços e estrutura resolvidos) para o notebook renderizar em minutos. pacote.py destino nquadros slug...
import sys,os,json,pickle,zipfile
from vistas import *
from multiprocessing import Pool
def faz(a):
    dest,nq,s=a
    try:
        o=f'{dest}/{s}.zip'; c=Cena(s); f=sorted(quadros(c,nq)); V={}; aps=[]; Q=[]
        for j,n in enumerate(f):
            q=dict(c.Q[n]); q['i']=j; ap={}
            for m_,m in enumerate(c.AP[n]):
                if m is not None and q['ap'][m_]:
                    v=[float(x) for x in m.T.ravel()]
                    if max(abs(x-y) for x,y in zip(v,q['ap'][m_]))>1e-5: ap[m_]=v
            aps.append(ap); Q.append(q)
            if j in (0,nq-1): V[str(j)]=sum([[[('%d'%k if k else '')+x[0]]+x[1:] for x in vistas(c,n,k) if x[0][1] in 'pd'] for k in range(c.nc)],[])
        R=[[{k:(np.asarray(v)[f] if np.ndim(v)>=1 and len(v)==c.N else v) for k,v in l.items()} for l in r] for r in c.R]; K=[np.asarray(k)[f] for k in c.K]; us={k for q in Q for k,a_ in enumerate(q['ap']) if a_}; cc=dict(c.c); cc['meshes']=[m if k in us else dict(m,pos=[],nor=None,uv=None,idx=[]) for k,m in enumerate(c.c['meshes'])]
        for q in Q:
            if q.get('geo'): q['geo']={k:v for k,v in q['geo'].items() if int(k) in us}
        with zipfile.ZipFile(o,'w',zipfile.ZIP_DEFLATED) as z: z.writestr('cena.json',json.dumps(cc)); z.writestr('quadros.jsonl',''.join(json.dumps(q)+'\n' for q in Q)); z.writestr('solucao.pkl',pickle.dumps((K,R,aps),4)); z.writestr('vistas.json',json.dumps(V))
        return s,os.path.getsize(o)
    except Exception as e: return s,repr(e)
if __name__=='__main__':
    dest,nq,*S=sys.argv[1:]; os.makedirs(dest,exist_ok=True); S=S or [x.strip() for x in open('todos213.txt') if x.strip()]; t=0
    with Pool(2) as p:
        for s,b in p.imap(faz,[(dest,int(nq),s) for s in S]):
            if isinstance(b,str): print(s,b,flush=True)
            else: t+=b
    print('total MB',round(t/1e6,1))
