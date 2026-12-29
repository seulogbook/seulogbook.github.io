import sys; from cena import *; from multiprocessing import Pool
def f(s):
    c=Cena(s); o=[]
    for k in range(c.nc):
        for R,l in zip(c.R[k],'ED'):
            fl=np.degrees(np.array(R['fl'])); o.append((l,int(fl.min()),int(fl.argmin()),int(fl.max()),int(fl.argmax())))
    return s,o
if __name__=='__main__':
    S=sys.argv[1:] or [x.strip() for x in open('todos213.txt') if x.strip()]
    import pickle; T={}
    with Pool(2) as p:
        for s,o in p.imap(f,S): T[s]=o
    pickle.dump(T,open('extensao.pkl','wb')); [print(s,o) for s,o in T.items() if len(S)<30]
