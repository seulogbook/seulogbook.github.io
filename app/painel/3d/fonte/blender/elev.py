"""quanto o braço sobe em relação ao tronco (0 = ao lado do corpo, 90 = horizontal, 180 = acima da cabeça), na pose final"""
import sys; from cena import *; from multiprocessing import Pool
def f(s):
    c=Cena(s); P=c.mm.P; o={}
    for l in('Left','Right'):
        v=[]
        for n in range(0,c.N,max(1,c.N//40)):
            g=lambda b:(c.K[0][n][c.mm.ix[b]]@np.r_[P[c.mm.ix[b]][:3],1])[:3]; u=g('Spine')-g('Spine2'); e=g(l+'ForeArm')-g(l+'Arm'); v.append(np.degrees(np.arccos(u@e/np.linalg.norm(u)/np.linalg.norm(e))))
        o[l[0]]=(round(min(v)),round(max(v)))
    return s,o
if __name__=='__main__':
    with Pool(2) as p:
        r=list(p.imap(f,sys.argv[1:] or open('todos213.txt').read().split()))
    for s,o in sorted(r,key=lambda t:-max(t[1]['L'][1],t[1]['R'][1])): print(s,o)
