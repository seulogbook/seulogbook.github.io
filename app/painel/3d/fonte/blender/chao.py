"""corpo abaixo do chão: qualquer parte do corpo com mais de 2 cm sob y=0, no trecho de execução e no começo (EI=1)"""
import sys,os; from cena import *; from multiprocessing import Pool
PA='ei' if os.environ.get('EI') else 'en' if os.environ.get('EN') else None
ID=np.arange(0,len(VH),23)
def f(s):
    try:
        c=Cena(s,pasta=f'/home/claude/mov/{PA}/{s}' if PA else None); r=[]
        nm=c.mm.nomes if hasattr(c.mm,'nomes') else None; dom=J[ID][np.arange(len(ID)),Wt[ID].argmax(1)]
        for k in range(len(c.K)):
            for n in range(0,c.N,1 if PA=='en' else 2):
                y=c.corpo(n,k,ID)[:,1]; i=int(y.argmin()); r.append((y[i],n,k,int(dom[i])))
        r.sort(); b=r[0]; q=sum(1 for v in r if v[0]<-.02); return f"{s} min {b[0]*100:.1f}cm q{b[1]} osso {c.c['nomes'][b[3]].replace('mixamorig','')} quadros {q}/{len(r)}",b[0]
    except Exception as e: return f'{s} ERRO {e!r}',-9
if __name__=='__main__':
    L=sys.argv[1:] or open('todos213.txt').read().split()
    with Pool(2) as p:
        for t,v in p.imap_unordered(f,L):
            if v<-.02: print(t,flush=True)
    print('FIM')
