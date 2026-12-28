# sentido das articulações: rotação do ombro e do quadril (giro em torno do próprio osso) e hiperextensão de cotovelo e joelho, em todos os quadros
import sys,cena; from cena import *; from multiprocessing import Pool
def n_(v): return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
def f(s):
    try:
        c=Cena(s); nm=[n.replace('mixamorig','') for n in c.c['nomes']]; o={}
        cs=range(c.nc)
        for k in cs:
            O=np.array([[ (q['corpos'][k] if q.get('corpos') else q)['ossos'][i][12:15] for i in range(len(nm))] for q in c.Q],float); P=lambda b:O[:,nm.index(b)]
            for tipo,(A,B,Cc,lim) in {'ombro':('Arm','ForeArm','Hand',None),'quadril':('UpLeg','Leg','Foot',None)}.items():
                if tipo=='ombro': X_=n_(P('LeftArm')-P('RightArm')); U=P('Neck')-P('Spine')
                else: X_=n_(P('LeftUpLeg')-P('RightUpLeg')); U=P('Spine1')-P('Hips')
                Y=n_(U-X_*(U*X_).sum(1)[:,None]); Z=np.cross(X_,Y); R=np.stack([X_,Y,Z],1)
                for l,sg in(('Left',1),('Right',-1)):
                    r=c.R[k][0 if sg==1 else 1]; pA,pB,pC=(np.array(r[z]) for z in 'SEW') if tipo=='ombro' else (P(l+A),P(l+B),P(l+Cc)); a=n_(np.einsum('nij,nj->ni',R,pB-pA))*[sg,1,1]; b=n_(np.einsum('nij,nj->ni',R,pC-pB))*[sg,1,1]
                    fl=np.degrees(np.arccos(np.clip((a*b).sum(1),-1,1))); d=n_(b-a*(a*b).sum(1)[:,None])
                    # referencia: levar o osso de "para baixo" ate a direcao dele pelo caminho mais curto
                    e=np.array([0,-1.,0]); r0=np.array([0,0,1.]) if tipo=='ombro' else np.array([0,0,-1.])
                    v=np.cross(e,a); cc=(a*e).sum(1); ref=r0+np.cross(v,r0)+np.cross(v,np.cross(v,r0))/np.maximum(1+cc,1e-3)[:,None]
                    tras=np.array([0,0,-1.])-a*(a@np.array([0,0,-1.]))[:,None]; el=np.degrees(np.arccos(np.clip(-a[:,1],-1,1)))
                    if tipo=='ombro': ref=np.where((el>125)[:,None],n_(tras),n_(ref))
                    tw=np.degrees(np.arctan2((np.cross(ref,d)*a).sum(1),(ref*d).sum(1)))
                    ok=(fl>12)&(np.abs(tw)>110); el=np.degrees(np.arccos(np.clip(-a[:,1],-1,1)))
                    if ok.any():
                        t=np.where(ok,tw,0); i=int(np.where(ok,fl,0).argmax()); o[(k,tipo,l[0])]=('flex',int(fl[i]),'quadro',i,'tw',int(tw[i]),'elev',int(np.degrees(np.arccos(np.clip(-a[i,1],-1,1)))),'n',int(ok.sum()),c.N)
        return s,o
    except Exception as e: return s,repr(e)
if __name__=='__main__':
    S=sys.argv[1:] or [x.strip() for x in open('todos213.txt') if x.strip()]
    import pickle; T={}
    with Pool(2) as p:
        for s,o in p.imap(f,S): T[s]=o; print(s,o if isinstance(o,str) or len(S)<9 else '',flush=True)
    pickle.dump(T,open('anatomia2.pkl','wb'))
