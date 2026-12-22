import numpy as np, os, json
import corpo1 as c1
D=c1.D
def gera(R):
    V0,G=c1.carregar_obj(D+'3dobjs/base.obj'); n=len(V0); V=V0.copy()
    for k,w in R.items():
        assert os.path.exists(D+'targets/'+k+'.target.gz'),k
        V+=w*c1.alvo(k,n)
    Fb=G['body']; us=sorted({v for f in Fb for v in f}); mp=-np.ones(n,int); mp[us]=np.arange(len(us)); F=[[mp[v] for v in f] for f in Fb]
    S,Q=c1.catmull(len(us),F); return S@V[us]
def receita_f(musc=.5,peso=.42,prop=.8):
    R={}
    for e in ['african','asian','caucasian']: R[f'macrodetails/{e}-female-young']=1/3
    fm={'maxmuscle':max(0,2*musc-1),'averagemuscle':1-abs(2*musc-1),'minmuscle':max(0,1-2*musc)}
    fw={'maxweight':max(0,2*peso-1),'averageweight':1-abs(2*peso-1),'minweight':max(0,1-2*peso)}
    for a,wa in fm.items():
        for b,wb in fw.items():
            if wa*wb>0:
                R[f'macrodetails/universal-female-young-{a}-{b}']=wa*wb
                pi=max(0,2*prop-1); p=f'macrodetails/proportions/female-young-{a}-{b}-idealproportions'
                if pi>0 and os.path.exists(D+'targets/'+p+'.target.gz'): R[p]=pi*wa*wb
                q=f'breast/female-young-{a}-{b}-averagecup-maxfirmness'
                if os.path.exists(D+'targets/'+q+'.target.gz'): R[q]=wa*wb
    ex={k:v*.15 for k,v in c1.EXTRAS.items() if 'muscle' in k and 'pectoral' not in k}
    ex.update({'stomach/stomach-tone-incr':.6,'pelvis/pelvis-tone-incr':.4,'hip/hip-scale-horiz-incr':.35,'buttocks/buttocks-volume-incr':.3}); R.update(ex); return R
Vm=gera(c1.receita(extras=c1.EXTRAS)); Rf=receita_f(); print(json.dumps(Rf)[:900]); Vf=gera(Rf)
np.savez('mf.npz',Vm=Vm,Vf=Vf); print(len(Vm),'alt m',Vm[:,1].min().round(2),Vm[:,1].max().round(2),'f',Vf[:,1].min().round(2),Vf[:,1].max().round(2),'larg',np.ptp(Vm[:,0]).round(2),np.ptp(Vf[:,0]).round(2))
