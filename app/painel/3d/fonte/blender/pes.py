"""pés: calcanhar no alto (na ponta do pé) ou pé flutuando em quem está em pé. Mede a altura da sola no calcanhar e na ponta."""
import sys,os; from cena import *; from multiprocessing import Pool
PA='ei' if os.environ.get('EI') else 'en' if os.environ.get('EN') else None
def f(s):
    try:
        c=Cena(s,pasta=f'/home/claude/mov/{PA}/{s}' if PA else None); nm=[x.replace('mixamorig','') for x in c.c['nomes']]
        dom=J[np.arange(len(J)),Wt.argmax(1)]; o=[]
        for l in ('Left','Right'):
            F=[i for i,x in enumerate(nm) if x.startswith(l+'Foot') or x.startswith(l+'Toe')]; T=[i for i,x in enumerate(nm) if x.startswith(l+'Toe')]
            a=np.where(np.isin(dom,F))[0]; V=VH[a]
            z=V[:,2]; y=V[:,1]; h=a[(z<z.min()+.05)&(y<y.min()+.03)]; t=a[(z>z.max()-.06)&(y<y.min()+.03)]
            r=[]
            for k in range(len(c.K)):
                for n in range(0,c.N,3): r.append((c.corpo(n,k,h)[:,1].min(),c.corpo(n,k,t)[:,1].min()))
            r=np.array(r)*100; o.append((np.median(r[:,0]),r[:,0].min(),r[:,0].max(),np.median(r[:,1]),r[:,1].min(),r[:,1].max()))
        return s,o
    except Exception as e: return s,repr(e)
if __name__=='__main__':
    L=sys.argv[1:] or open('todos213.txt').read().split()
    with Pool(2) as p:
        for s,o in p.imap(f,L):
            if isinstance(o,str): print(s,o); continue
            print(s,' | '.join('calc %.1f (%.1f..%.1f) ponta %.1f (%.1f..%.1f)'%x for x in o),flush=True)
