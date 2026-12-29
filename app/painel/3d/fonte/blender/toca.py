"""chão: a parte do corpo que fica parada perto do chão encosta mesmo? altura (mm) da pele; aponta o que para de 7 a 110 mm no ar (mãos, joelhos, pés e, com o corpo deitado, cabeça, costas e quadril) e o que entra mais de 14 mm"""
import sys; from cena import *; from multiprocessing import Pool
def f(s):
    try:
        c=Cena(s); P=c.mm.P; o=[]; ns=np.unique(np.linspace(0,c.N//2,7).astype(int)); Xs=[c.corpo(n) for n in ns]; G=lambda n,b:(c.K[0][n][c.mm.ix[b]]@np.r_[P[c.mm.ix[b]][:3],1])[:3]
        baixo=min(X[:,1].min() for X in Xs)*1000; hy=np.median([G(n,'Hips')[1] for n in ns])
        if baixo>7 and not any(c.c['meshes'][k]['mat']['cor']=='1d1f23' for k in range(86,len(c.G)) if len(c.G[k][0])): o.append(f'corpo inteiro {baixo:.0f}')
        if hy<.5:
            for b,r in(('LeftHand',.1),('RightHand',.1),('LeftLeg',.09),('RightLeg',.09),('LeftToeBase',.1),('RightToeBase',.1),('Spine2',.2),('Hips',.2)):
                q=np.array([G(n,b) for n in ns]); y=np.array([X[np.linalg.norm(X-j,axis=1)<r][:,1].min()*1000 for X,j in zip(Xs,q)]); m=y.min()
                if (7<m<110 and (np.abs(y-m)<6).sum()>=3) or m<-14: o.append(f'{b} {m:.0f}')
        return s,o
    except Exception as e: return s,[repr(e)[:80]]
if __name__=='__main__':
    with Pool(2) as p:
        for s,o in p.imap(f,sys.argv[1:] or open('todos213.txt').read().split()):
            if o: print(s,o,flush=True)
    print('FIM')
