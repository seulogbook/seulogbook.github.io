# giro acumulado do braço e do antebraço no vídeo inteiro (torção de pele): graus por trecho
import sys,cena; from cena import *; from multiprocessing import Pool
def f(s):
    try:
        c=Cena(s,pasta='en/'+s); t=np.array([q['t'] for q in c.Q]); o=[]
        for k in range(c.nc):
            for l,r in zip('ED',c.R[k]):
                T,P=np.degrees(r['tau']),np.degrees(r['psi']); m=t<=c.c['S'][0][2]; o.append((l+str(k),[int(T.min()),int(T.max())],[int(P.min()),int(P.max())],'intro/fim',int(T[m][0]),int(T[-1]),int(P[m][0]),int(P[-1])))
        return s,o
    except Exception as e: return s,repr(e)
if __name__=='__main__':
    S=sys.argv[1:] or [x.strip() for x in open('todos213.txt') if x.strip()]
    with Pool(2) as p:
        for s,o in p.imap(f,S): print(s,o,flush=True)
