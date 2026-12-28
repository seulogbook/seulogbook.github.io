# Estrutura das máquinas: toda peça precisa estar ligada ao chão. Aqui entram os eixos, colunas, suportes e carrinhos que faltavam na cena do app.
import numpy as np
nrm=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-12)
def caixa(c,t):
    c,t=np.array(c,float),np.array(t,float)/2; P,N,I=[],[],[]
    for a in range(3):
        for s in(1,-1):
            u,v=np.eye(3)[(a+1)%3],np.eye(3)[(a+2)%3]; n=np.eye(3)[a]*s; b=len(P)*4 if 0 else sum(len(p) for p in P); q=np.array([c+t*(n+u*i+v*j) for i,j in((-1,-1),(1,-1),(1,1),(-1,1))]); P.append(q); N.append(np.repeat(n[None],4,0)); I+=[[b,b+1,b+2],[b,b+2,b+3]] if s>0 else [[b,b+2,b+1],[b,b+3,b+2]]
    return np.concatenate(P),np.concatenate(N),np.array(I)
def amostra(P,T,h=.010):
    a,b,c=P[T[:,0]],P[T[:,1]],P[T[:,2]]; ar=np.linalg.norm(np.cross(b-a,c-a),axis=1)/2; n=np.minimum(np.ceil(ar/(h*h)).astype(int),400); q=np.repeat(np.arange(len(T)),n); r=np.random.RandomState(0).rand(len(q),2); f=r.sum(1)>1; r[f]=1-r[f]; return np.concatenate([P,a[q]+r[:,:1]*(b[q]-a[q])+r[:,1:]*(c[q]-a[q])])
class Maq:
    def __init__(s,x):
        import ajusta as aj; s.x=x; s.a=aj; s.F,s.B,s.ACO,s.P=aj.FERRO,aj.BORR,aj.ACO,aj.PRETO; s.novas=[]; s.seg={}
    def vis(s,k): return k<len(s.x.M) and bool(s.x.Q[0]['ap'][k])
    def W(s,k,n=0):
        q=s.x.Q[n]; g=(q.get('geo') or {}).get(str(k)); P=s.x.P(k)
        if g and len(g['p'])==P.size: P=np.array(g['p'],float).reshape(-1,3)
        A=np.array(q['ap'][k],float).reshape(4,4).T; return P@A[:3,:3].T+A[:3,3]
    def S(s,k,n=0,h=.010): return amostra(s.W(k,n),np.array(s.x.M[k]['idx'] or range(len(s.x.P(k)))).reshape(-1,3),h)
    def tubo(s,*pts,r=.02,mat=None,presa=None):
        g=[s.a.cil(p,q,r) for p,q in zip(pts[:-1],pts[1:])]+[s.a.esf(p,r) for p in pts[1:-1]]; k=s.x.nova(s.a.junta(*g),mat or s.F,None if presa is None else s.x.com(presa)); s.novas.append(k); C=np.broadcast_to(np.eye(4),(s.x.N,4,4)) if presa is None else s.x.com(presa); f=lambda p:np.einsum('nij,j->ni',C[:,:3,:3],np.array(p,float))+C[:,:3,3]; s.seg[k]=[(f(p),f(q),r) for p,q in zip(pts[:-1],pts[1:])]; return k
    def bloco(s,c,t,mat=None,presa=None): k=s.x.nova(caixa(c,t),mat or s.F,None if presa is None else s.x.com(presa)); s.novas.append(k); return k
    def pt(s,k,p): C=s.x.com(k); return np.einsum('nij,j->ni',C[:,:3,:3],np.array(p,float))+C[:,:3,3]      # ponto preso à peça k, por quadro
    def elo(s,a,b,r=.018,mat=None,sobra=.0):
        """tubo entre dois pontos que se mexem (N,3)"""
        a=np.broadcast_to(np.asarray(a,float),(s.x.N,3)); b=np.broadcast_to(np.asarray(b,float),(s.x.N,3)); d=nrm(b-a); a=a-d*sobra; b=b+d*sobra; L=np.linalg.norm(b-a,axis=1); u=np.cross(d,[0,0,1.]); m=np.linalg.norm(u,axis=1)<.2; u[m]=np.cross(d[m],[1.,0,0]); u=nrm(u); v=np.cross(u,d); A=np.tile(np.eye(4),(s.x.N,1,1)); A[:,:3,0]=u; A[:,:3,1]=d*L[:,None]; A[:,:3,2]=v; A[:,:3,3]=a; k=s.x.nova(s.a.cil([0,0,0],[0,1,0],r),mat or s.F,A); s.novas.append(k); s.seg[k]=[(a,b,r)]; return k
    def eixo_(s,k):
        """pontas do cilindro/barra k no quadro 0, pelo lado mais comprido da própria malha"""
        P=s.x.P(k); A=s.x.A(k); E=np.linalg.norm(A[0][:3,:3],axis=0); Z=(P-P.mean(0))*E; c=(P.max(0)+P.min(0))/2; t=np.ptp(P,0)*E; i=int(np.argmax(t)); u=np.linalg.svd(Z,full_matrices=False)[2][0]
        if abs(u[i])>.985: a_,b_=c-np.eye(3)[i]*np.ptp(P,0)[i]/2,c+np.eye(3)[i]*np.ptp(P,0)[i]/2
        else: h=Z@u; w=.02*np.ptp(h); a_,b_=P[h<h.min()+w].mean(0),P[h>h.max()-w].mean(0)      # cilindro inclinado na própria malha
        f=lambda p:np.einsum('nij,j->ni',A[:,:3,:3],p)+A[:,:3,3]; return f(a_),f(b_)
    def pivo(s,k):
        """ponto da linha da alavanca que menos se mexe"""
        a,b=s.eixo_(k); best=min(np.linspace(-.6,1.6,111),key=lambda t:np.ptp(a+(b-a)*t,0).max()+(.02*max(0,-t,t-1))); p=a+(b-a)*best; return p.mean(0),float(best),a,b
    def perto(s,p,ks,n=0):
        S=np.concatenate([s.S(k,n) for k in ks]); return S[np.linalg.norm(S-np.asarray(p),axis=1).argmin()]
def some_se(m,k):
    if m.vis(k): m.x.some(k)
G={}
def para(*n):
    def d(f):
        for i in n: G[i]=(lambda a,b:(lambda m:(a(m),b(m))))(G[i],f) if i in G else f
        return f
    return d
def lados(): return (1,-1)
@para('abdominal-maquina')
def _(m):
    x=m.x
    for s,b,p in((1,104,106),(-1,105,107)):
        lo,hi=sorted(m.eixo_(b),key=lambda v:v[0,1]); base=lo.mean(0); m.tubo(base,[s*.30,.425,base[2]],[s*.19,.425,base[2]],r=.02)
        ph=max(m.eixo_(p),key=lambda v:v[0,0]*s); f=np.array([s*.05,0,0]); m.elo(hi,hi+f,r=.016,sobra=.01); m.elo(hi+f,ph+f,r=.014,sobra=.01); m.elo(ph+f,ph,r=.014,sobra=.01); sd=m.pt(103,[s*.19,.69,-.10]); m.elo(lo+(hi-lo)*.2,sd,r=.016,sobra=.004)
    for s in lados(): m.elo(m.pt(108,[s*.10,1.12,-.10]),m.pt(103,[s*.10,1.10,-.11 if 0 else -.06]),r=.014)
    m.tubo([0,.76,-.518],[0,.85,-.518],r=.008,mat=m.ACO)
@para('abdutora-frente','abdutora-reclinado','abdutora-bem-reclinado','cadeira-adutora')
def _(m):
    for s,arm,pad,pl,post,pp in((1,99,100,102,103,224),(-1,104,105,107,108,225)):
        a,b=m.eixo_(arm); 
        if a[0,2]>b[0,2]: a,b=b,a
        y=a[0,1]; m.elo(a,[s*.045,y,.0],r=.022,sobra=.004); m.tubo([s*.045,y-.05,0],[s*.045,y+.05,0],r=.03)
        lo=min(m.eixo_(post),key=lambda v:v[0,1]); m.elo(b,np.c_[lo[:,0],np.full(len(lo),min(y,.30)),lo[:,2]] if y>.2 else lo+[0,-.004,0],r=.014)
        pb=min(m.eixo_(pp),key=lambda v:v[0,1]); d=b-a; t=np.clip(((pb-a)*d).sum(1)/(d*d).sum(1),.1,1)[:,None]; m.elo(pb,(a+d*t) if m.x.slug!='cadeira-adutora' else [s*.03,y,.0],r=.02 if m.x.slug!='cadeira-adutora' else .018)
def trilhos(m,ks): return [sorted((e[0] for e in m.eixo_(k)),key=lambda v:v[1]) for k in ks]
@para('leg-press','leg-press-unilateral','panturrilha-leg-press','leg-press-horizontal')
def _(m):
    x=m.x; pl=98; rails=trilhos(m,(92,94)); up=nrm(rails[0][1]-rails[0][0])
    for lo,hi in rails:
        p=lo+up*.07; m.tubo([p[0],-.01,p[2]],p,r=.024); W=np.concatenate([m.W(k) for k in (98,99)]); W=W[W[:,0]*np.sign(lo[0])>.2]; t=((W-lo)@up)[:,None]; d=np.linalg.norm(W-lo-t*up,axis=1); q=W[d.argmin()]; f=lo+((q-lo)@up)*up
        m.tubo(f-up*.09,f+up*.09,r=.042,mat=m.P,presa=pl); m.tubo(q+[-np.sign(lo[0])*.03,0,0],f,r=.02,presa=pl); g=W[((W-q)@np.cross([1,0,0],up)*0+np.linalg.norm(W-q,axis=1)-abs(W[:,0]-q[0])).argmax()]; alvo=q+(g-q)*[0,.62,.62]; m.tubo(f+up*.07,[q[0]-np.sign(lo[0])*.05,alvo[1],alvo[2]],r=.016,presa=pl)
    # anilha dos dois lados, atrás da plataforma, sem tapar os pés
    n=np.array([0,-up[1]*0+0,0]); P8=m.W(98); _,_,vt=np.linalg.svd(P8-P8.mean(0),full_matrices=False); nn=vt[2]; nn=nn*np.sign(nn[2]); des=nn*.11+[0,.03,0]; x.move([100,101,102],des); A=x.A(102); 
    M=dict(x.M[102]); k=len(x.M); x.M.append(dict(M,id=k)); E=np.diag([-1.,1,1,1])
    for q,a in zip(x.Q,A): q['ap'].append([round(float(v),6) for v in (E@a@E).T.ravel()])
    c=(x.centro(100)[0]+x.centro(101)[0])/2; m.tubo(c+[-.31,0,0],c+[.31,0,0],r=.024,presa=pl)
    for s in lados(): m.tubo(c+[s*.2,0,0],c+[s*.2,0,0]-des-nn*.0-(c-des-P8.mean(0))@nn*nn+0,r=.018,presa=pl)
    for k in(96,97):
        e=min((v[0] for v in m.eixo_(k)),key=lambda v:v[2]); s=np.sign(e[0]); m.tubo(e+[0,0,.012],m.perto(e,[89])+[-s*.03,0,0],r=.013)
@para('hack-squat','hack-vertical')
def _(m):
    x=m.x; (lo,hi),=trilhos(m,(90,)); x.some(90); up=nrm(hi-lo); F=m.W(94); c=F.mean(0); n=np.cross([1.,0,0],up); n=n*np.sign((c-m.W(91).mean(0))@n); fundo=((F-c)@n).max(); o=c+n*(fundo+.045); t0,t1=(lo-o)@up,(hi-o)@up; o[0]=0
    for s in lados():
        a,b=o+up*t0+[s*.17,0,0],o+up*t1+[s*.17,0,0]
        if a[1]<.05: a=a+up*((.05-a[1])/up[1])
        m.tubo(a,b,r=.026); m.tubo([a[0],-.02,a[2]],a+up*.02,r=.026); m.tubo([b[0],-.02,b[2]],b,r=.028)
        if b[1]>1.2: q=a+(b-a)*.55; m.tubo([q[0],-.02,b[2]],q,r=.018)
        for d in(-.24,.22):
            q=o+up*d+[s*.17,0,0]; m.tubo(q-up*.05,q+up*.05,r=.042,mat=m.P,presa=91); m.tubo(q,q-n*.06,r=.022,presa=91)
    b=o+up*t1; m.tubo([-.28,.005,b[2]],[.28,.005,b[2]],r=.026); m.tubo([0,.0,b[2]],[0,.0,-1.2 if b[2]<-1.3 else -.1],r=.022)
@para('hack-reverso')
def _(m):
    y,z=m.W(95).mean(0)[1:]
    for s in lados(): m.elo(m.pt(95,[s*.09,y,z]),m.pt(92,[s*.09,y,m.perto([s*.09,y,z],[92])[2]+.012]),r=.018); p=m.W(93 if s<0 else 94).mean(0); m.elo(m.pt(95,[s*.16,y,z]),m.pt(93 if s<0 else 94,[s*.16,p[1]-.03,p[2]]),r=.02)
@para('flexora-em-pe')
def _(m):
    m.tubo([.0,.62,.25],[.0,.62,.42],r=.022); p,t,a,b=m.pivo(92); q=np.array([p[0]+.06,p[1],p[2]]); m.tubo(p-[.01,0,0],q,r=.024); m.tubo(q,[q[0],p[1],.42],[0,p[1],.42],r=.02)
@para('gluteo-maquina')
def _(m):
    p,t,a,b=m.pivo(91); q=p+[.035,0,0]; m.tubo(p-[.02,0,0],q,r=.024); e=(a if np.linalg.norm(a[0]-p)>np.linalg.norm(b[0]-p) else b)[0]; c_=np.array([p[0],e[1],e[2]])+(p-e)*[0,-.06,-.06]; m.tubo(p,c_,[e[0]+.02,c_[1],c_[2]],r=.02,presa=91); m.x.some(91);      # a alavanca contorna o pé por fora (antes atravessava o tênis)
    m.tubo(q,[q[0],p[1],.5],[.01,p[1],.5],r=.02)
@para('mesa-flexora')
def _(m):
    p,t,a,b=m.pivo(96); m.tubo([-.32,.64,-.46],p,r=.024); m.tubo(p-[.04,0,0],p+[.04,0,0],r=.03)
    for k in(94,95): e=max((v[0] for v in m.eixo_(k)),key=lambda v:v[1]); s=np.sign(e[0]); m.tubo(e-[0,.012,0],[s*.14,.565,e[2]],r=.014)
@para('gravitron')
def _(m):
    p=min((v for v in m.eixo_(92)),key=lambda v:v[0,1]).mean(0); m.tubo([-.70,.03,.05],[p[0],.03,p[2]],[.70,.03,.05],r=.026); m.tubo([p[0]-.06,.05,p[2]],[p[0]+.06,.05,p[2]],r=.032)
@para('panturrilha-em-pe')
def _(m):
    for s in lados():
        k=88 if s>0 else 89; m.bloco([s*.325,1.735,-.36],[.105,.13,.18],mat=m.P,presa=91); m.tubo([s*.14,1.735,-.30],[s*.14,1.75,.03],r=.02,presa=91); m.tubo([s*.150,1.666,.15],[s*.150,1.735,.15],r=.011,presa=k)
@para('panturrilha-sentado')
def _(m):
    a=min((v for v in m.eixo_(89)),key=lambda v:v[0,2]); m.elo([.25,-.02,a[0,2]],a,r=.022); m.tubo([.25,0,a[0,2]],[0,0,a[0,2]],r=.022)
@para('hiperextensao-45')
def _(m):
    for s in lados(): m.tubo([s*.205,.30,-.392],[s*.205,.445,-.465],[s*.15,.445,-.465],r=.016)
@para('remada-cavalinho')
def _(m):
    for k in(95,96):
        for z in(.255,.355): c=m.W(k).mean(0); m.tubo([c[0],c[1],z],[0,.685,z],r=.008,mat=m.ACO,presa=94)
@para('puxada-aberta','puxada-bem-aberta','puxada-fechada','puxada-nuca','puxada-supinada','puxada-triangulo','puxada-unilateral','pulldown-maquina')
def _(m):
    x=m.x; ks=[k for k in range(88,min(len(x.M),140)) if m.vis(k) and x.M[k]['mat']['cor']=='1d1f23' and np.allclose(np.sort(np.ptp(m.W(k),0)),[.11,.11,.20],atol=.02)]
    for k in range(88,140):
        if m.vis(k) and max(abs(m.x.A(k)[:,1,3]))>5: x.some(k)
    if len(ks)<2: print('sem rolos',x.slug); return
    c=np.mean([m.W(k).mean(0) for k in ks],0); col=max((k for k in range(88,140) if m.vis(k) and np.ptp(m.W(k)[:,1])>1.8 and abs(m.W(k).mean(0)[0])<.05),key=lambda k:np.ptp(m.W(k)[:,1])); z=m.W(col).mean(0)[2]; m.tubo([-.2,c[1],c[2]],[.2,c[1],c[2]],r=.014); m.tubo([0,c[1],c[2]],[0,c[1],z],r=.024)
@para('pulldown-maquina')
def _(m):      # colunas mais abertas: nunca passam na frente dos braços nem das costas
    x=m.x; P=[k for k in range(120,150) if m.vis(k) and np.ptp(m.W(k)[:,1])>1.8 and abs(abs(m.W(k).mean(0)[0])-.52)<.03]
    for k in P: x.move([k],[np.sign(m.W(k).mean(0)[0])*.19,0,0])
    v=[k for k in range(120,150) if m.vis(k) and np.ptp(m.W(k)[:,0])>1.1 and m.W(k)[:,1].min()>2][0]; c=m.W(v).mean(0); s_=np.ptp(m.W(v),0); mat=dict(x.M[v]['mat']); x.some(v); m.bloco(c,[s_[0]+.38,s_[1],s_[2]],mat=mat)
    for s in lados(): m.tubo([s*.50,2.16,-.62],[s*.70,2.16,-.62],r=.018)
@para('abdominal-na-barra','elevacao-pernas-suspenso')
def _(m):
    m.x.some(89)
    for s in lados(): m.bloco([s*.70,1.18,-.55],[.08,2.36,.06],mat=dict(m.F,cor='4a4f55')); m.tubo([s*.70,2.30,.05],[s*.70,2.30,-.55],r=.022); m.tubo([s*.70,1.95,-.55],[s*.70,2.30,-.20],r=.016); m.tubo([s*.70,.02,-.85],[s*.70,.02,.05],r=.026)
@para('enrolador-punho','enrolador-punho-invertido')
def _(m):
    W=np.array([m.W(92,n) for n in range(m.x.N)]); topo=np.c_[W[:,:,0].mean(1),np.array([max(m.W(k,n)[:,1].max() for k in range(92,101)) for n in range(m.x.N)]),W[:,:,2].mean(1)]; a,b=m.eixo_(91); lo=np.where((a[:,1]<b[:,1])[:,None],a,b); m.elo(lo+[0,.01,0],topo-[0,.006,0],r=.006)
@para('cadeira-extensora','cadeira-flexora')
def _(m):
    ks=(93,94,95,96) if m.x.slug=='cadeira-extensora' else (95,96)
    for s in lados():
        L=[k for k in ks if m.W(k).mean(0)[0]*s>0]; W=np.concatenate([m.W(k) for k in L]); W0=W[W[:,2]<W[:,2].min()+.004].mean(0); z=min(W0[2]-.02,-.05); m.tubo(W0+[0,0,.006],[W0[0],W0[1],z],[s*.19,m.W(88)[:,1].mean(),z],r=.013)
    c=m.W(98).mean(0); m.tubo([-.295,c[1],c[2]],[-.33,c[1],c[2]],r=.02,presa=98)
@para('rosca-maquina')
def _(m):
    for k in(97,98):
        p=min(m.eixo_(k),key=lambda v:np.ptp(v,0).max()).mean(0); s=np.sign(p[0]); q=m.perto(p,[j for j in range(88,97) if m.vis(j) and m.x.M[j]['mat']['cor']=='1d1f23']); d=nrm(q-p); m.tubo(p+[s*.02,0,0],p-[s*.02,0,0],r=.028); m.tubo(p,q+d*.025,r=.018)
@para('box-jump')
def _(m): a,b=m.W(88),m.W(89); m.x.move([88],[0,b[:,1].min()-a[:,1].max()+.001,(b[:,2].max()+b[:,2].min()-a[:,2].max()-a[:,2].min())/2])
def escora_banco(m):
    """escora do banco inclinado: vai da coluna até as costas do encosto"""
    x=m.x; enc=[k for k in range(88,len(x.M)) if m.vis(k) and x.M[k]['mat']['cor'] in('1d1f23','343a41','c8ff3d') and np.ptp(m.W(k)[:,1])>.35 and np.ptp(m.W(k)[:,0])>.2 and np.ptp(m.W(k)[:,0])<.6 and np.ptp(m.W(k)[:,2])>.15]
    for k in range(150,len(x.M)):
        if not m.vis(k) or x.M[k]['mat']['cor']!='3b4149' or not enc: continue
        t=np.ptp(m.W(k),0); a,b=(v[0] for v in m.eixo_(k))
        if not(abs(t[0]-.04)<.012 and .3<t[1]<.7 and .12<t[2]<.7 and abs(a[0])<.03): continue
        lo,hi=(a,b) if a[1]<b[1] else (b,a); S=np.concatenate([m.S(j) for j in enc]); S=S[np.abs(S[:,0])<.03]; y0,y1=S[:,1].min(),S[:,1].max(); s=np.sign(hi[2]-lo[2]); q=S[np.abs(S[:,1]-(y0+.36*(y1-y0)))<.02]; f=q[(q[:,2]*s).argmax()]; ini=np.array([0,lo[1],.05 if abs(lo[2]-.05)<.11 else lo[2]-s*.05]); d=nrm(f-ini); x.some(k); m.tubo(ini,f+d*.012,r=.02)
def estrutura(m):
    """o que sobrar solto e parado ganha um apoio curto até a peça vizinha que chega ao chão"""
    from scipy.spatial import cKDTree; x=m.x; H=[i for i,n in enumerate(x.nm) if n in('LeftHand','RightHand','LeftHandMiddle1','RightHandMiddle1')]; fr=[0,x.N//4,x.N//2,3*x.N//4]
    ks=[k for k in range(6,len(x.M)) if all(x.Q[n]['ap'][k] for n in fr) and x.M[k]['mat']['tipo']!='MeshLambertMaterial']; par={k:max(np.ptp([m.W(k,n)[::max(1,len(x.P(k))//60)] for n in fr],0).max(),0)<.004 for k in ks}; ks=[k for k in ks if par[k]]
    if not ks: return
    S={k:m.S(k) for k in ks}; T={k:cKDTree(S[k]) for k in ks}; bb={k:(S[k].min(0)-.008,S[k].max(0)+.008) for k in ks}; pai={k:k for k in ks}
    def r(k):
        while pai[k]!=k: k=pai[k]
        return k
    for i,a in enumerate(ks):
        for b in ks[i+1:]:
            if r(a)==r(b) or (bb[a][0]>bb[b][1]).any() or (bb[b][0]>bb[a][1]).any(): continue
            p,q=(a,b) if len(S[a])<len(S[b]) else (b,a); c=(bb[p][0]+bb[p][1])/2; dentro=((c>bb[q][0])&(c<bb[q][1])).all() and np.prod(bb[q][1]-bb[q][0])<.02
            if dentro or T[q].query(S[p],distance_upper_bound=.006)[0].min()<.006: pai[r(a)]=r(b)
    gr={}
    for k in ks: gr.setdefault(r(k),[]).append(k)
    y0=lambda g:min(S[k][:,1].min() for k in g); chao=[g for g in gr.values() if y0(g)<=.03]; solto=[g for g in gr.values() if y0(g)>.03]
    # pilha de anilhas: base até o chão
    for g in list(solto):
        P=np.concatenate([S[k] for k in g]); t=np.ptp(P,0)
        if len(g)>=7 and t[1]>.5 and P[:,1].min()<.12 and t[0]<.35: c=(P.max(0)+P.min(0))/2; y=P[:,1].min(); L=P[P[:,1]<y+.1]; c=(L.max(0)+L.min(0))/2; m.bloco([c[0],y/2-.01,c[2]],[np.ptp(L[:,0])*.86,y+.03,np.ptp(L[:,2])*.86],mat=m.P); solto.remove(g); chao.append(g)
    for _ in range(4):
        if not chao: return
        B=np.concatenate([S[k] for g in chao for k in g]); tb=cKDTree(B); resto=[]
        for g in solto:
            P=np.concatenate([S[k] for k in g]); d,i=tb.query(P); v=d.min()
            if v>.105: resto.append(g); continue
            J=np.array([q['ossos'][j][12:15] for q in(x.Q[0].get('corpos') or [x.Q[0]]) for j in H])
            if len(g)>=9 and cKDTree(P).query(J)[0].min()<.13: continue      # peso na mão, parado
            sel=d<v+.006; X_=P[sel]; grupos=[sel&(P[:,0]>.08),sel&(P[:,0]<-.08)] if (X_[:,0]>.08).any() and (X_[:,0]<-.08).any() and not(np.abs(X_[:,0])<.05).any() else [sel]
            for q in grupos:
                a,b=P[q].mean(0),B[i[q]].mean(0); e=nrm(b-a) if np.linalg.norm(b-a)>1e-4 else np.array([0,-1.,0]); esp=np.percentile(np.linalg.norm(P[q]-a-((P[q]-a)@e)[:,None]*e,axis=1),60); t=np.ptp(P,0); m.tubo(a-e*.012,b+e*.012,r=float(np.clip(esp*.8,.009,min(.034,max(.012,np.sort(t)[1]*.42)))))
            chao.append(g)
        if len(resto)==len(solto): break
        solto=resto
def pontas_trilho(m):
    """trilho vertical (polia e Smith): as duas pontas presas na coluna"""
    from scipy.spatial import cKDTree; x=m.x; col=[k for k in range(88,len(x.M)) if m.vis(k) and k not in m.novas and (np.ptp(m.W(k)[:,1])>1.6 or np.ptp(m.W(k),0).max()>.3) and np.sort(np.ptp(m.W(k),0))[1]>.05 and np.ptp(x.A(k)[:,:3,3],0).max()<.004]
    if not col: return
    S={k:m.S(k) for k in col}
    for k in range(88,len(x.M)):
        if not m.vis(k) or k in m.novas: continue
        t=np.ptp(m.W(k),0)
        if not(1.85<t[1]<2.3 and t[0]<.045 and t[2]<.045 and x.M[k]['mat']['cor'] in('dfe3e7','3b4149','e3e7ea','c9cbcd')): continue
        a,b=sorted((v[0] for v in m.eixo_(k)),key=lambda v:v[1]); r=t[0]/2; P=np.concatenate([S[j] for j in col if j!=k])
        for p,s in((a,1),(b,-1)):
            p=p+[0,s*.035,0]; q=P[np.abs(P[:,1]-p[1])<.012]
            if not len(q): continue
            q=q[np.linalg.norm(q-p,axis=1).argmin()]; d=np.linalg.norm(q-p)
            if d<.30: m.tubo(p,q+nrm(q-p)*.015,r=r*.8); m.tubo(p-[0,.018,0],p+[0,.018,0],r=r*1.7,mat=m.P)
def aplica(x):
    m=Maq(x)
    if x.slug in G: G[x.slug](m)
    escora_banco(m); pontas_trilho(m); estrutura(m); return m
