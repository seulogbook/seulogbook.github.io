"""mão que passa da ponta do pegador: a barra acaba dentro da mão fechada. Mede ao longo do eixo do pegador quanto da mão (dedos e polegar) fica além do fim dele"""
import sys; from cena import *; from multiprocessing import Pool
def f(s):
    o=[]
    try:
        c=Cena(s); nm=[x.replace('mixamorig','') for x in c.c['nomes']]; dom=J[np.arange(len(J)),Wt.argmax(1)]
        for k in range(len(c.K)):
            for l,r in (c.rel[k] or {}).items():
                if not isinstance(r,dict) or 'cil' not in r or r.get('pega',0)<.5: continue
                ids=np.where(np.isin(dom,[i for i,n in enumerate(nm) if n.startswith(l+'Hand')]))[0][::3]; C=c.cil[r['cil']]; pior=None
                for n in range(0,c.N,max(1,c.N//6)):
                    A=c.AP[n][C['k']]
                    if A is None: continue
                    o0=A[:3,:3]@C['c']+A[:3,3]; ax=A[:3,:3]@C['ax']; ax/=np.linalg.norm(ax); H=c.corpo(n,k,ids); rd=np.linalg.norm((H-o0)-((H-o0)@ax)[:,None]*ax,axis=1); h=(H[rd<C['r']+.022]-o0)@ax
                    if len(h)<20: continue
                    a,b=np.percentile(h,1),np.percentile(h,99); m=(a+b)/2; T=[]
                    for j in range(86 if len(c.c['meshes'])>86 else 0,len(c.c['meshes'])):
                        W=c.aparelho(n,j)
                        if W is None: continue
                        t=(W-o0)@ax; q=np.linalg.norm((W-o0)-t[:,None]*ax,axis=1)
                        if (q<C['r']*2.2).any(): T.append((t[q<C['r']*2.2].min(),t[q<C['r']*2.2].max()))
                    T=[t for t in T if t[1]>a and t[0]<b]
                    if not T: continue
                    e=max(min(t[0] for t in T)-a,b-max(t[1] for t in T))
                    if pior is None or e>pior[0]: pior=(e,n)
                if pior and pior[0]>.004: o.append(f"{l} {pior[0]*100:.1f}cm q{pior[1]} malha {C['k']} L {C['L']:.2f}")
    except Exception as e: o.append('ERRO '+repr(e))
    return s,o
if __name__=='__main__':
    with Pool(2) as p:
        for s,o in p.imap(f,sys.argv[1:] or open('todos213.txt').read().split()):
            if o: print(s,' | '.join(o),flush=True)
    print('FIM')
