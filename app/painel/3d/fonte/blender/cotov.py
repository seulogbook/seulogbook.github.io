# pose final dos cotovelos: dobra máxima, e diferença entre os dois lados (espelho pelo plano do tronco)
import sys,cena; from cena import *; from multiprocessing import Pool
def n_(v): return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
def f(s):
    try:
        c=Cena(s); nm=[n.replace('mixamorig','') for n in c.c['nomes']]; o=[]
        for k in range(c.nc):
            L,R=c.R[k][0],c.R[k][1]; P=lambda b:np.array([(q['corpos'][k] if q.get('corpos') else q)['ossos'][nm.index(b)][12:15] for q in c.Q],float)
            X=n_(np.array(L['S'])-np.array(R['S'])); m=(np.array(L['S'])+np.array(R['S']))/2; esp=lambda p:p-2*X*((p-m)*X).sum(1)[:,None]
            dw=np.linalg.norm(esp(np.array(R['W']))-np.array(L['W']),axis=1); de=np.linalg.norm(esp(np.array(R['E']))-np.array(L['E']),axis=1); fl=[np.degrees(np.array(z['fl'])) for z in (L,R)]
            e=np.where(dw<.035,de,0); jl=[P(l+'Leg')-P(l+'UpLeg') for l in('Left','Right')]; js=[P(l+'Foot')-P(l+'Leg') for l in('Left','Right')]; kn=max(float(np.degrees(np.arccos(np.clip((n_(a)*n_(b)).sum(1),-1,1))).max()) for a,b in zip(jl,js))
            o.append((int(max(fl[0].max(),fl[1].max())),int(np.maximum(*fl).argmax()),round(float(e.max())*100,1),int(e.argmax()),int((dw<.035).sum()),c.N,int(kn)))
        return s,o
    except Exception as e: return s,repr(e)
if __name__=='__main__':
    S=sys.argv[1:] or [x.strip() for x in open('todos213.txt') if x.strip()]; import pickle; T={}
    with Pool(2) as p:
        for s,o in p.imap(f,S): T[s]=o; [print(s,k,x,flush=True) for k,x in enumerate(o) if isinstance(o,str) or x[0]>147 or x[2]>4 or x[6]>152]
    pickle.dump(T,open('cotov.pkl','wb'))
