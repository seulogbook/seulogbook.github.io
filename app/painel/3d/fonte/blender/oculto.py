"""quanto do corpo o aparelho esconde da câmera (abertura e execução)"""
import sys; from cena import *; from multiprocessing import Pool
def f(s):
    try:
        c=Cena(s,pasta='en/'+s); t=np.array([q['t'] for q in c.Q]); r=[]; G=c.G
        for tp,a,b in c.c['S']:
            if tp not in('intro','exec'): continue
            v=[]
            for u in ((.5,) if tp=='intro' else (.1,.25,.4,.55,.7,.85)):
                n=int(np.abs(t-(a+(b-a)*u)).argmin()); c.G=G; A=np.asarray(c.desenha(n,180,250)).astype(int)
                ap=c.aparelho; c.aparelho=lambda *z:None; B=np.asarray(c.desenha(n,180,250)).astype(int); c.aparelho=ap; m=np.abs(B-np.array([14,16,26])).sum(2)>12; v.append(1-(np.abs(A-B).sum(2)[m]<8).mean())
            r.append((round(100*np.mean(v)),round(100*max(v))))
        return s,r
    except Exception as e: return s,repr(e)
if __name__=='__main__':
    with Pool(2) as p:
        for s,r in p.imap_unordered(f,sys.argv[1:] or open('todos213.txt').read().split()): print(s,r,flush=True)
    print('FIM')
