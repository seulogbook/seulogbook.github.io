"""em quais exercícios o braço passa do ombro o bastante para mudar a pele do deltoide (braco.py, 55 a 85 graus do repouso)"""
import sys; from cena import *; from multiprocessing import Pool
def f(s):
    c=Cena(s); v=0
    for r in c.R:
        for m in r: t=np.arctan2(np.linalg.norm(np.cross(m['aS'],m['a']),axis=1),(m['aS']*m['a']).sum(1)); v=max(v,np.degrees(t.max()))
    return s,round(v)
if __name__=='__main__':
    with Pool(2) as p: r=list(p.imap(f,sys.argv[1:] or open('todos213.txt').read().split()))
    for s,o in sorted(r,key=lambda t:-t[1]): print(s,o)
