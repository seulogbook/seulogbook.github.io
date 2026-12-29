# a mão larga o que segura? pega parcial, braço que não alcança, cotovelo esticado além do natural
import sys; from cena import *; from multiprocessing import Pool
def f(s):
    try:
        c=Cena(s); o=[]
        for k in range(c.nc):
            for i,l in enumerate(('Left','Right')):
                r=c.rel[k].get(l,{}); fl=np.degrees(np.array(c.R[k][i]['fl'])); p=round(r.get('pega',0),2); ft=round(r.get('falta',0)*100,1); t=round(100*float((fl<8.5).mean()))
                if (0<p<.985 and r.get('fech',0)>40) or ft>1.2 or (t>8 and p>.3): o.append((l[0]+str(k),'pega',p,'falta_cm',ft,'esticado_%',t,'dobra',int(fl.min()),int(fl.max())))
        return s,o
    except Exception as e: return s,repr(e)
if __name__=='__main__':
    S=sys.argv[1:] or [x.strip() for x in open('todos213.txt') if x.strip()]
    with Pool(2) as p:
        for s,o in p.imap(f,S):
            if o: print(s,o,flush=True)
