# Correções de cena por exercício (Seu Logbook): peças que faltavam (triângulo, pegadores, anilhas, corda), aparelho no lugar certo, mãos apoiadas.
# Trabalha sobre o que exporta.js gravou (cena.json + quadros.jsonl), antes do corpo ser posado. Vale igual no conferidor rápido e no Blender.
import json,os,numpy as np
AQ=os.path.dirname(os.path.abspath(__file__)); nrm=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-12)
PRETO=dict(tipo='MeshStandardMaterial',cor='17191c',rough=.62,metal=.05,emis='000000',estr=False,map=None,lado=0,op=1); ACO=dict(PRETO,cor='dfe3e7',rough=.28,metal=.9); FERRO=dict(PRETO,cor='3b4149',rough=.42,metal=.6,estr=True); BORR=dict(PRETO,cor='202227',rough=.8,metal=0.)
def cil(p0,p1,r,n=28,ponta=True):
    p0,p1=np.array(p0,float),np.array(p1,float); a=nrm(p1-p0); u=nrm(np.cross(a,[1,0,0] if abs(a[0])<.8 else [0,1,0])); v=np.cross(a,u); t=np.linspace(0,2*np.pi,n+1); c=np.cos(t)[:,None]*u+np.sin(t)[:,None]*v; P=[p0+r*c,p1+r*c]; N=[c,c]; I=[]
    for i in range(n): I+=[[i,i+1,n+1+i],[i+1,n+2+i,n+1+i]]
    b=2*(n+1)
    if ponta:
        for p,s in ((p0,-1),(p1,1)):
            P+=[p[None],p+r*c]; N+=[s*a[None],np.repeat(s*a[None],n+1,0)]
            for i in range(n): I.append([b,b+1+i,b+2+i] if s>0 else [b,b+2+i,b+1+i])
            b+=n+2
    return np.concatenate(P),np.concatenate(N),np.array(I)
def tubo(pts,r,n=14):
    pts=np.array(pts,float); T=nrm(np.gradient(pts,axis=0)); u=nrm(np.cross(T[0],[1,0,0] if abs(T[0][0])<.8 else [0,1,0])); P,N=[],[]; t=np.linspace(0,2*np.pi,n+1)
    for p,a in zip(pts,T): u=nrm(u-a*(u@a)); v=np.cross(a,u); c=np.cos(t)[:,None]*u+np.sin(t)[:,None]*v; P.append(p+r*c); N.append(c)
    m=n+1; I=[]
    for j in range(len(pts)-1):
        for i in range(n): a=j*m+i; I+=[[a,a+1,a+m],[a+1,a+m+1,a+m]]
    return np.concatenate(P),np.concatenate(N),np.array(I)
def esf(c,r,n=20):
    t=np.linspace(0,np.pi,n//2+1); f=np.linspace(0,2*np.pi,n+1); T,F=np.meshgrid(t,f,indexing='ij'); N=np.stack([np.sin(T)*np.cos(F),np.cos(T),np.sin(T)*np.sin(F)],-1).reshape(-1,3); I=[]; m=n+1
    for j in range(n//2):
        for i in range(n): a=j*m+i; I+=[[a,a+1,a+m],[a+1,a+m+1,a+m]]
    return np.array(c)+r*N,N,np.array(I)
def junta(*g):
    P,N,I=[],[],[]; b=0
    for p,n,i in g: P.append(p); N.append(n); I.append(i+b); b+=len(p)
    return np.concatenate(P),np.concatenate(N),np.concatenate(I)
class X:
    def __init__(s,slug,c,Q):
        s.slug,s.c,s.Q,s.N=slug,c,Q,len(Q); s.M=c['meshes']; s.nm=[n.replace('mixamorig','') for n in c['nomes']]; s.aj={}; s.fps=1/max(1e-3,Q[1]['t']-Q[0]['t']); s.I=np.array([np.array(m,float).reshape(4,4).T for m in c['inv']])
    def A(s,k): return np.array([np.array(q['ap'][k],float).reshape(4,4).T if q['ap'][k] else np.full((4,4),np.nan) for q in s.Q])
    def poeA(s,k,A):
        for q,a in zip(s.Q,A): q['ap'][k]=[round(float(x),6) for x in a.T.ravel()] if not np.isnan(a[0,0]) else 0
    def osso(s,n,kc=None): i=s.nm.index(n); return np.array([(q['corpos'][kc] if kc is not None else q)['ossos'][i][12:15] for q in s.Q],float)
    def Kos(s,n,kc=None): i=s.nm.index(n); return np.array([np.array((q['corpos'][kc] if kc is not None else q)['ossos'][i],float).reshape(4,4).T for q in s.Q])@s.I[i]
    def P(s,k): return np.array(s.M[k]['pos'],float).reshape(-1,3)
    def W(s,k,n=0): A=s.A(k)[n]; return s.P(k)@A[:3,:3].T+A[:3,3]
    def centro(s,k,n=None):
        P=s.P(k); c=(P.max(0)+P.min(0))/2; A=s.A(k); return np.einsum('nij,j->ni',A[:,:3,:3],c)+A[:,:3,3]
    def some(s,*ks):
        for k in ks:
            for q in s.Q: q['ap'][k]=0
    def nova(s,g,mat,A=None,geo=None,nome=''):
        """malha nova; A: matriz por quadro (padrão: parada no mundo); geo: posições por quadro, para o que muda de forma"""
        P,N,I=g; k=len(s.M); s.M.append(dict(id=k,nome=nome,pos=[round(float(x),5) for x in P.ravel()],nor=[round(float(x),5) for x in N.ravel()],uv=None,idx=[int(i) for i in I.ravel()],mat=dict(mat)))
        A=np.broadcast_to(np.eye(4),(s.N,4,4)) if A is None else A
        for n,q in enumerate(s.Q):
            q['ap'].append([round(float(x),6) for x in A[n].T.ravel()])
            if geo is not None: q.setdefault('geo',None); q['geo']=q['geo'] or {}; q['geo'][str(k)]={'p':[round(float(x),5) for x in geo[n].ravel()]}
        return k
    def com(s,k): A=s.A(k); return A@np.linalg.inv(A[0])          # o que é desenhado no quadro 0 anda junto com a malha k
    def move(s,ks,d):
        d=np.broadcast_to(np.asarray(d,float),(s.N,3))
        for k in ks: A=s.A(k); A[:,:3,3]+=d; s.poeA(k,A)
    def roda(s,ks,o,eixo,graus,d=(0,0,0)):
        a=np.radians(graus); x=nrm(np.array(eixo,float)); C=np.array([[0,-x[2],x[1]],[x[2],0,-x[0]],[-x[1],x[0],0]]); R=np.eye(3)+np.sin(a)*C+(1-np.cos(a))*C@C; D=np.eye(4); D[:3,:3]=R; D[:3,3]=np.array(o)-R@np.array(o)+np.array(d)
        for k in ks: s.poeA(k,D@s.A(k))
    def junto_de(s,k,tol=2e-3):
        """tudo o que anda preso à malha k"""
        B=s.A(k); iB=np.linalg.inv(B); out=[]
        for j in range(len(s.M)):
            A=s.A(j)
            if np.isnan(A).any(): continue
            if np.abs((iB@A)-(iB[0]@A[0])).max()<tol: out.append(j)
        return out
    def barra(s,l,c,ax,r): s.aj.setdefault('barra',{})[l]=(np.broadcast_to(np.asarray(c,float),(s.N,3)).copy(),np.broadcast_to(np.asarray(ax,float),(s.N,3)).copy(),r)
    def poe(s,l,**k): s.aj.setdefault('poe',{})[l]=k
    def gira_cam(s,graus,alvo='Spine',sobe=0.):
        if s.c.get('enq'): return      # o giro já está na câmera do app (estudio.js, tabela ENQ)
        o=s.osso(alvo); a=np.radians(graus); R=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]]); m=o.mean(0)
        for q in s.Q: M=np.array(q['cam']['m'],float).reshape(4,4).T; M[:3,:3]=R@M[:3,:3]; M[:3,3]=R@(M[:3,3]-m)+m+[0,sobe,0]; q['cam']['m']=[float(x) for x in M.T.ravel()]
def grupo(AP,k,tol=2e-3):
    """malhas presas à malha k (AP: por quadro, lista de matrizes ou None)"""
    ns=range(0,len(AP),max(1,len(AP)//20)); out=[]
    for j in range(len(AP[0])):
        r=None; ok=True
        for n in ns:
            a,b=AP[n][k],AP[n][j]
            if a is None or b is None: ok=False; break
            m=np.linalg.inv(a)@b
            if r is None: r=m
            elif np.abs(m-r).max()>tol: ok=False; break
        if ok: out.append(j)
    return out
F={}
def para(*n):
    def d(f):
        for x in n: F[x]=(lambda a,b:(lambda m:(a(m),b(m))))(F[x],f) if x in F else f      # duas regras para o mesmo exercício valem as duas (antes a segunda apagava a primeira)
        return f
    return d
LR=(('Left',1),('Right',-1))
# ---------- aparelhos ----------
def triangulo(x,some,cabo,abre=.062,comp=.115,frente=.13,mistura=.6):
    """puxador triângulo: duas pegadas paralelas, viradas uma para a outra, presas ao cabo"""
    x.some(*some); mid=(x.osso('LeftHand')+x.osso('RightHand'))/2; dir_=(x.osso('LeftForeArm')+x.osso('RightForeArm'))/2; ponta=cabo; u=nrm(ponta-(mid+nrm(mid-dir_)*.075)); u[:,0]=0; u=nrm(u); fo=(mid-dir_)*[0,1,1]; u=nrm(u*(1-mistura)+nrm(fo)*mistura); lado=np.array([1.,0,0]); v=nrm(np.cross(u,np.broadcast_to(lado,u.shape))); o=ponta-u*frente
    A=np.zeros((x.N,4,4)); A[:,3,3]=1; A[:,:3,0]=lado; A[:,:3,1]=v; A[:,:3,2]=np.cross(np.broadcast_to(lado,u.shape),v); A[:,:3,3]=o; sg=np.sign((A[0,:3,2]*u[0]).sum()); z=frente*sg
    for s_ in (1,-1): x.nova(cil([s_*abre,-comp/2,0],[s_*abre,comp/2,0],.0155),BORR,A)
    pl=[]
    for y in (-comp/2,comp/2): pl+=[cil([-abre,y,0],[abre,y,0],.006),cil([abre,y,0],[0,y*.25,z*.86],.0055),cil([-abre,y,0],[0,y*.25,z*.86],.0055)]
    x.nova(junta(*pl,esf([0,0,z*.93],.013),cil([0,0,z*.86],[0,0,z],.006)),ACO,A)
    for l,s_ in LR: x.barra(l,o+lado*s_*abre,v,.0155); x.aj.setdefault('palma',{})[l]=(-float(s_),0.,0.)

CINT=([.2365,.2205,-.1087],[-.28,-.151,.948],[-.96,.021,-.28])
def cintura(x,l,fora=0.):
    """mão apoiada na cintura (pose do vácuo abdominal, presa ao quadril)"""
    P,f,m=(np.array(v,float) for v in CINT); s_=1 if l=='Left' else -1; S=np.array([s_,1,1.]); H=x.Kos('Hips'); u,_,w=np.linalg.svd(H[:,:3,:3]); R=u@w
    x.poe(l,P=np.einsum('nij,j->ni',H[:,:3,:3],P*S)+H[:,:3,3]+R[:,:,0]*s_*fora,f=R@(f*S),m=R@(m*S),curva=26.,fundo=.0143)
COXA=([-.1714,-.3875,-.0088],[.139,-.988,.07],[-.029,-.075,-.997])
def coxa(x,l,desce=0.):
    """mão aberta apoiada na coxa, perto do joelho"""
    P,f,m=(np.array(v,float) for v in COXA); S=np.array([1 if l=='Right' else -1,1,1.]); H=x.Kos(l+'UpLeg'); u,_,w=np.linalg.svd(H[:,:3,:3]); R=u@w; x.poe(l,P=np.einsum('nij,j->ni',H[:,:3,:3],(P+[0,desce,0])*S)+H[:,:3,3],f=R@(f*S),m=R@(m*S),curva=26.,fundo=.0143)
def escora(x,k,post,apoio):
    """troca a escora solta por uma que liga a coluna do banco ao encosto"""
    x.some(k); x.nova(cil(post,apoio,.02),FERRO)
def escoras(x):
    """banco com encosto: a escora que vinha solta no ar passa a ligar a coluna do banco ao encosto"""
    vis=lambda k:x.Q[0]['ap'][k]; cor=lambda k:x.M[k]['mat']['cor']
    for k in range(88,min(len(x.M)-5,400)):
        if not all(vis(j) for j in range(k,k+6)) or [cor(j) for j in range(k,k+6)]!=['1d1f23','1d1f23','c8ff3d','3b4149','3b4149','3b4149']: continue
        s=np.ptp(x.W(k+3),0); b=np.ptp(x.W(k+5),0)
        if not(abs(s[0]-.06)<.015 and abs(s[2]-.06)<.015 and s[1]>.25 and abs(b[0]-.05)<.02): continue
        A=x.A(k+1)[0]; P=x.P(k+1); c=(P.max(0)+P.min(0))/2; t=np.ptp(P,0); i=int(np.argmin(t)); L=int(np.argmax(t)); tras=c.copy(); m=c.copy(); post=x.centro(k+3)[0]; w=lambda p:A[:3,:3]@p+A[:3,3]
        e=np.eye(3); d=max((tras+e[i]*t[i]/2*q for q in(1,-1)),key=lambda p:np.linalg.norm(w(p)-[post[0],post[1]+.4,.6])); base=min((e[L]*t[L]*q for q in(-.22,.22)),key=lambda p:w(c+p)[1]); alvo=w(d+base)
        if x.slug in F and any(vis(j) and len(x.P(j))==len(cil([0,0,0],[0,1,0],.02)[0]) and abs(np.ptp(x.W(j),0)[0]-.04)<.01 for j in range(k+6,len(x.M)) if cor(j)=='3b4149' and np.ptp(x.W(j),0)[2]>.2): continue
        x.some(k+5); x.nova(cil([post[0],post[1]+.02,post[2]],alvo,.02),FERRO)
def eixos(x):
    """máquinas articuladas: a alavanca ganha um eixo até a coluna (antes a ponta de cima ficava solta no ar)"""
    if x.slug not in('supino-maquina','supino-inclinado-maquina','supino-declinado-maquina','desenvolvimento-maquina','desenvolvimento-maquina-neutra','voador','voador-inverso','remada-articulada-neutra','remada-articulada-pronada'): return
    post=[k for k in range(88,len(x.M)) if x.Q[0]['ap'][k] and np.allclose(np.ptp(x.W(k),0),[.08,1.9,.08],atol=.02)]
    for k in range(88,len(x.M)):
        P=x.P(k)
        if not x.Q[0]['ap'][k] or abs(np.ptp(P[:,1])-1)>.02 or abs(np.ptp(P[:,0])-.04)>.006 or x.M[k]['mat']['cor']!='3b4149': continue
        A=x.A(k); e=[A[:,:3,3]+A[:,:3,1]*q for q in(.5,-.5)]; o=min(e,key=lambda v:np.ptp(v,0).max())[0]
        if not post: continue
        c=min((x.centro(j)[0] for j in post),key=lambda v:abs(v[0]-o[0])); s_=np.sign(c[0]-o[0]) or 1.; x.nova(junta(cil([o[0]-s_*.035,o[1],o[2]],[c[0],o[1],o[2]],.024),cil([c[0],o[1],o[2]],[c[0],o[1],c[2]],.024)),FERRO)
def pegador_fixo(x,l,p,eixo=(0,1,0),comp=.15,r=.0155,base=None,k=None):
    """pegada parada (ou presa à malha k), com hastes até a base"""
    p=np.array(p,float); e=nrm(np.array(eixo,float)); a,b=p-e*comp/2,p+e*comp/2; A=None if k is None else x.com(k); x.nova(cil(a,b,r),BORR,A)
    if base is not None:
        h=[]
        for q in (a+e*.008,b-e*.008): h.append(cil(q,q+np.array(base,float),.009))
        x.nova(junta(*h),FERRO,A)
    if A is None: x.barra(l,p,e,r)
    else: x.barra(l,np.einsum('nij,j->ni',A[:,:3,:3],p)+A[:,:3,3],A[:,:3,:3]@e,r)
@para('remada-sentada-polia')
def _(x): cabo_tri(x,157,158,159)
@para('remada-em-pe-polia')
def _(x): cabo_tri(x,125,126,127)
def cabo_tri(x,g,a,cb):
    p=x.pontas(cb,(x.osso('LeftHand')+x.osso('RightHand'))/2); triangulo(x,(g,a),p); x.aj['tri']=1
@para('puxada-triangulo')
def _(x):
    p=x.pontas(131,(x.osso('LeftHand')+x.osso('RightHand'))/2); triangulo(x,(128,129,130),p,frente=.12)
def capa(x,k):
    """o estofado e o que está colado nele (base e friso)"""
    t=np.sort(np.ptp(x.W(k),0))[1:]; c=x.centro(k)[0]; r=[k]
    for j in range(88,len(x.M)):
        if j!=k and x.Q[0]['ap'][j] and x.M[j]['mat']['cor'] in('343a41','c8ff3d'):
            u=np.sort(np.ptp(x.W(j),0))[1:]
            if (np.abs(u-t)<.06).all() and np.linalg.norm(x.centro(j)[0]-c)<.08: r.append(j)
    return r
X.capa=capa
def pontas(x,k,perto):
    """ponta do cabo mais perto do ponto dado, por quadro"""
    P=x.P(k); a=int(np.argmax(np.ptp(P,0))); lo,hi=P[P[:,a]<P[:,a].min()+1e-3].mean(0),P[P[:,a]>P[:,a].max()-1e-3].mean(0); A=x.A(k); g=x.Q[0].get('geo') or {}
    if str(k) in g:
        E=[]
        for n,q in enumerate(x.Q): V=np.array(q['geo'][str(k)]['p'],float).reshape(-1,3)@A[n,:3,:3].T+A[n,:3,3]; j=np.argmin(np.linalg.norm(V-perto[n],axis=1)); E.append(V[np.linalg.norm(V-V[j],axis=1)<.012].mean(0))
        return np.array(E)
    p,q=(np.einsum('nij,j->ni',A[:,:3,:3],v)+A[:,:3,3] for v in (lo,hi)); return p if np.linalg.norm(p-perto,axis=1).mean()<np.linalg.norm(q-perto,axis=1).mean() else q
X.pontas=pontas
def cabo(x,k,ancora,ponta,r=.003):
    """cabo novo, reto, da polia até o puxador"""
    x.some(k); d=ponta-ancora; L=np.linalg.norm(d,axis=1); a=d/L[:,None]; u=nrm(np.cross(a,np.where(np.abs(a[:,:1])<.8,[[1.,0,0]],[[0,1.,0]]))); A=np.zeros((x.N,4,4)); A[:,3,3]=1; A[:,:3,0]=u; A[:,:3,1]=a*L[:,None]; A[:,:3,2]=np.cross(u,a); A[:,:3,3]=ancora; return x.nova(cil([0,0,0],[0,1,0],r,10,False),dict(PRETO,cor='17191c'),A)
@para('crucifixo-inverso-polia')
def _(x):
    x.move(paradas(x),(0,0,.28))      # torres mais à frente: o cabo cruza o peito sem entrar no antebraço
    for l,s_ in LR:
        h=x.osso(l+'Hand'); fa=x.osso(l+'ForeArm'); d=nrm(h-fa); pal=h+d*.085; k=162 if np.linalg.norm(x.pontas(162,h)[-1 if False else x.N//2]-h[x.N//2])<np.linalg.norm(x.pontas(163,h)[x.N//2]-h[x.N//2]) else 163
        pol=np.array([-1.055 if x.centro(k)[0,0]<0 else 1.055,1.45,.77 if x.centro(k)[0,0]<0 else .89]); u=nrm(pol-pal); v=np.array([0,1.,0])-u*u[:,1:2]; v=nrm(v)
        A=np.zeros((x.N,4,4)); A[:,3,3]=1; A[:,:3,1]=v; A[:,:3,2]=u; A[:,:3,0]=np.cross(v,u); A[:,:3,3]=pal
        x.nova(cil([0,-.062,0],[0,.062,0],.0155),BORR,A); x.nova(junta(tubo([[0,-.062,0],[0,-.066,.03],[0,-.045,.075],[0,0,.095],[0,.045,.075],[0,.066,.03],[0,.062,0]],.0042)),ACO,A); cabo(x,k,np.broadcast_to(pol,(x.N,3)),pal+u*.095); x.barra(l,pal,v,.0155)
@para('elevacao-lateral-polia')
def _(x): pegador_fixo(x,'Right',(-.525,1.16,.10),comp=.17,base=(-.055,0,0))
@para('aducao-polia')
def _(x): pegador_fixo(x,'Left',(.85,1.16,.05),comp=.17,base=(.06,0,0))
@para('panturrilha-em-pe')
def _(x):
    for l,s_ in LR: x.nova(junta(cil([s_*.19,1.665,.205],[s_*.42,1.665,.205],.0155)),BORR,x.com(88)); x.nova(junta(cil([s_*.13,1.67,.12],[s_*.13,1.665,.205],.011),cil([s_*.12,1.665,.205],[s_*.2,1.665,.205],.011)),FERRO,x.com(88)); A=x.com(88); x.barra(l,np.einsum('nij,j->ni',A[:,:3,:3],[s_*.33,1.665,.205])+A[:,:3,3],(1,0,0),.0155)
@para('flexora-em-pe')
def _(x):
    for l,s_ in LR: pegador_fixo(x,l,(s_*.275,1.2,.345),comp=.17,base=(-s_*.1,-.0,-.02))
    x.afasta(91,('LeftLeg','LeftFoot'),.047)
@para('elevacao-pelvica-maquina')
def _(x):
    x.move([159],(0,.012,.0)); A=x.com(160); c=x.centro(159)[0]
    for l,s_ in LR: x.nova(cil([s_*.24,c[1],c[2]],[s_*.47,c[1],c[2]],.0155),BORR,A); x.barra(l,np.einsum('nij,j->ni',A[:,:3,:3],[s_*.40,c[1],c[2]])+A[:,:3,3],A[:,:3,0],.0155)
@para('panturrilha-sentado')
def _(x):
    for l,s_ in LR: A=x.com(88); c=x.centro(88)[0]; x.nova(cil([s_*.2,c[1],c[2]],[s_*.385,c[1],c[2]],.0155),BORR,A); x.barra(l,np.einsum('nij,j->ni',A[:,:3,:3],[s_*.325,c[1],c[2]])+A[:,:3,3],(1,0,0),.0155)
@para('coice-diagonal-cabo','abducao-cabo')
def _(x): cintura(x,'Left')
def afasta(x,k,ossos,membro,suave=True):
    """rolo que atravessa a perna: empurra para fora até encostar"""
    P=x.P(k); s=np.ptp(P,0); R=np.sort(s)[:2].mean()/2; c=x.centro(k); a,b=x.osso(ossos[0]),x.osso(ossos[1]); a,b,c0=a.copy(),b.copy(),c.copy(); a[:,0]=b[:,0]=c0[:,0]=0; d=b-a; t=np.clip(((c0-a)*d).sum(1)/(d*d).sum(1),0,1.12); v=c0-a-d*t[:,None]; L=np.linalg.norm(v,axis=1); x.move([k],nrm(v)*np.maximum(0,R+membro-L)[:,None])
X.afasta=afasta
@para('cadeira-extensora')
def _(x):
    x.afasta(98,('LeftLeg','LeftFoot'),.050); P=x.P(89); o=(P.max(0)+P.min(0))/2; x.c['meshes'][89]['pos']=[round(float(v),5) for v in ((P-o)*[.72,1,1]+o).ravel()]
@para('stiff-halteres','terra-romeno-halteres')
def _(x): separa(x,.045)
def halteres(x):
    """acha as malhas de cada halter: grupos que andam juntos, perto de cada mão"""
    AP=[[np.array(a,float).reshape(4,4).T if a else None for a in q['ap']] for q in x.Q[::max(1,x.N//16)]]; r={}
    for l,_ in LR:
        h=x.osso(l+'Hand'); f=x.osso(l+'ForeArm'); p=h+nrm(h-f)*.08; best=None
        for k in range(88,len(x.M)):
            if x.Q[0]['ap'][k] and x.M[k]['mat']['cor'] in('e3e7ea','191b1e','c8ff3d'):
                d=np.linalg.norm(x.centro(k)-p,axis=1).mean()
                if best is None or d<best[0]: best=(d,k)
        r[l]=grupo(AP,best[1])
    return r
def separa(x,d):
    g=halteres(x)
    for l,s_ in LR: x.move(g[l],(s_*d,0,0))
@para('bulgaro-gluteos','bulgaro-ajustes','bulgaro-quadriceps')
def _(x): separa(x,.03)
@para('supino-inclinado-barra')
def _(x):
    escora(x,93,(0,.2,-.02),(0,.62,-.36))
    for p in json.load(open(AQ+'/anilhas.json')): x.nova((np.array(p['pos']).reshape(-1,3),np.array(p['nor']).reshape(-1,3),np.array(p['idx'] if p['idx'] else np.arange(len(p['pos'])//3)).reshape(-1,3)),p['mat'],x.A(94)@np.array(p['rel']))
@para('supino-inclinado-halteres','crucifixo-inclinado','crucifixo-inclinado-polia')
def _(x): escora(x,93,(0,.2,-.02),(0,.62,-.36))
@para('supino-inclinado-smith')
def _(x): escora(x,140,(0,.2,.05),(0,.60,-.40))
@para('rosca-inclinada','rosca-martelo-inclinada','supino-inclinado-maquina')
def _(x): escora(x,93,(0,.2,-.02),(0,.62,-.3))
@para('volante-halteres')
def _(x):
    c0,c1=None,None; g=halteres(x)['Left']; hs=[k for k in g if x.M[k]['mat']['cor']=='191b1e']
    for l,s_ in LR:
        k=max(hs,key=lambda k:s_*x.centro(k)[0,0]); o=min(hs,key=lambda k:s_*x.centro(k)[0,0]); a=nrm(x.centro(k)-x.centro(o)); P=x.centro(k)+a*.040; h=x.osso(l+'Hand'); fa=x.osso(l+'ForeArm'); f=h-fa; f=nrm(f-a*(f*a).sum(1)[:,None]); x.poe(l,P=P,f=f,m=-a,curva=14.)
@para('prancha')
def _(x):      # antebraço no chão e a mão deitada na mesma linha
    for l,s_ in LR: h=x.osso(l+'Hand'); f=nrm((h-x.osso(l+'ForeArm'))*[1,0,1]); x.poe(l,P=(h+f*.08)*[1,0,1]+[0,.005,0],f=f,m=(0,-1,0),curva=10.)
def solta(x,l,max_=14.,curva=18.):
    """mão livre: fica quase na linha do antebraço, sem punho quebrado"""
    K=x.Kos(l+'Hand'); u,_,w=np.linalg.svd(K[:,:3,:3]); R=u@w; x.aj.setdefault('solta',{})[l]=(max_,curva)
@para('dead-bug','maior-alongamento')
def _(x):
    for l,_s in LR: solta(x,l,5. if x.slug=='dead-bug' else 14.)
@para('rosca-maquina','rosca-scott-barra')
def _(x): x.move([90],(0,-.140,-.139)); x.some(91,92); x.nova(cil([0,-.02,.2],[0,.83,.2],.035),FERRO)
@para('box-jump','polichinelo','skipping','step-up-joelho')
def _(x):      # mãos livres: acompanham o antebraço (no salto o punho chegava a dobrar 146 graus)
    for l,_s in LR: solta(x,l,14.)
def cabeca(x,rad,base='Neck'):
    """inclina pescoço e cabeça em torno da base do pescoço (rad por quadro; positivo = queixo para o peito)"""
    ii=[i for i,n_ in enumerate(x.nm) if n_ in(('Neck','Head','HeadTop_End') if base=='Neck' else ('Head','HeadTop_End'))]; o=x.osso(base); lat=nrm(x.osso('LeftArm')-x.osso('RightArm'))
    for n,q in enumerate(x.Q):
        a=rad[n]; v=lat[n]; S=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); R=np.eye(3)+np.sin(a)*S+(1-np.cos(a))*S@S; D=np.eye(4); D[:3,:3]=R; D[:3,3]=o[n]-R@o[n]
        for i in ii: q['ossos'][i]=[float(t) for t in (D@np.array(q['ossos'][i],float).reshape(4,4).T).T.ravel()]
PC=[34,26]
@para('postura-crianca')
def _(x):      # a testa encosta no chão (antes entrava 4 cm)
    h=x.osso('HeadTop_End')[:,1]; k=x.osso('Head')[:,1]; w=np.clip((.30-k)/.16,0,1); w=w*w*(3-2*w); cabeca(x,-np.radians(PC[0])*w); cabeca(x,np.radians(PC[1])*w,'Head')
@para('gravitron')
def _(x):      # a barra passava pela boca no alto do movimento
    x.move([88],(0,.0,.095)); x.nova(junta(*[cil([q*.70,2.30,.05],[q*.70,2.30,.145],.02) for q in(1,-1)]),FERRO)
@para('elevacao-pelvica-maquina')
def _(x):      # braços da máquina por fora dos antebraços
    for k in(160,161): x.move([k],(np.sign(x.centro(k)[0,0])*.135,.032,.012))
    x.move([161],np.array([0,1.,0])*(x.centro(160)-x.centro(161))[:,1:2])      # a da direita estava 10 cm mais baixa que o pegador
@para('elevacao-lateral-deitado')
def _(x): x.move([88,89,90,91],(0,-.016,0))
@para('abdominal-polia')
def _(x):      # torre um palmo mais longe da cabeça; o cabo continua saindo da roldana
    d=np.array([0,0,.10]); pa=[k for k in range(88,len(x.M)) if x.Q[0]['ap'][k] and k not in(125,126,127,128,129,130) and np.ptp(x.centro(k),0).max()<1e-3]; x.move(pa,d); A=x.A(130); y=x.P(130)[:,1]; a,b=(A[:,:3,3]+A[:,:3,1]*t for t in(y.min(),y.max())); lo,hi=(a,b) if a[0,1]<b[0,1] else (b,a); hi=hi+d; v=hi-lo; L=np.linalg.norm(v,axis=1); u=v/L[:,None]; r=nrm(np.cross(u,[1.,0,0])); h=np.ptp(y); B=np.tile(np.eye(4),(x.N,1,1)); B[:,:3,0]=np.cross(u,r); B[:,:3,1]=u*(L/h)[:,None]; B[:,:3,2]=r; B[:,:3,3]=lo-u*(L/h*y.min())[:,None]; x.poeA(130,B)
@para('rosca-concentrada','rosca-concentrada-polia')
def _(x):      # mão livre apoiada em cima da outra coxa (antes sumia dentro dela)
    h,k=x.osso('RightUpLeg'),x.osso('RightLeg'); d=nrm(k-h); up=np.array([0,1.,0])-d*d[:,1:2]; up=nrm(up); x.poe('Right',P=h+(k-h)*.74+up*.086+[-.006,0,0],f=d*.75+np.array([.62,-.10,0]),m=-up,curva=20.,cot=(-.9,-.1,-.3))
@para('rosca-scott-unilateral')
def _(x):
    arco_braco(x,'Left',-13); P=x.P(90); o=(P.max(0)+P.min(0))/2; x.c['meshes'][90]['pos']=[round(float(v),5) for v in ((P-o)*[.62,1,1]+o).ravel()]
    c=x.centro(90)[0]; x.roda([90],c,(1,0,0),12); x.move([90],np.array([.17,.924,.231])-c); x.some(91,92); x.nova(cil([.17,-.02,.21],[.17,.90,.21],.035),FERRO); x.nova(cil([.0,.0,.21],[.34,.0,.21],.03),FERRO); coxa(x,'Right',.10)
def arco_braco(x,l,graus):
    """gira o braço inteiro (e o que a mão segura) em torno do ombro, no plano de lado"""
    g=halteres(x)[l]; o=x.osso(l+'Arm'); a=np.radians(graus); R=np.array([[1,0,0],[0,np.cos(a),-np.sin(a)],[0,np.sin(a),np.cos(a)]]); D=np.zeros((x.N,4,4)); D[:,3,3]=1; D[:,:3,:3]=R; D[:,:3,3]=o-o@R.T
    ix=[i for i,n in enumerate(x.nm) if n.startswith(l) and ('Arm' in n or 'Hand' in n)]
    for n,q in enumerate(x.Q):
        for i in ix: M=np.array(q['ossos'][i],float).reshape(4,4).T; q['ossos'][i]=[float(v) for v in (D[n]@M).T.ravel()]
    for k in g: x.poeA(k,D@x.A(k))
@para('hiperextensao-45')
def _(x):
    x.some(88,90); x.nova(junta(cil([0,-.02,-.55],[0,.765,.215],.034),cil([0,0,.245],[0,.79,.245],.034)),FERRO)      # trave e coluna param no apoio das coxas (antes entravam no quadril)
    for s_ in (1,-1):
        pad=cil([s_*.05,0,0],[s_*.2,0,0],.055); A=np.broadcast_to(np.eye(4),(x.N,4,4)).copy(); A[:,:3,3]=(0,.80,.245); x.nova(pad,PRETO,A)
    x.nova(cil([-.2,.80,.245],[.2,.80,.245],.02),FERRO)
@para('hack-reverso')
def _(x): x.move([91,92],(0,.0,.028))
@para('remada-articulada-neutra','remada-articulada-pronada','voador-inverso')
def _(x): P=x.P(89); o=P.max(0); x.c['meshes'][89]['pos']=[round(float(v),5) for v in ((P-o)*[1,.62,1]+o).ravel()]; [x.move([k],(np.sign(x.centro(k)[0,0])*.10,0,0)) for k in (94,95)]
@para('triceps-frances-unilateral')
def _(x):
    b=x.W(89)[:,1].min()
    for k in x.capa(89): x.encurta(k,b,.72)
def encurta(x,k,base,f):
    A=x.A(k); D=np.diag([1,f,1,1.]); D[1,3]=base*(1-f); x.poeA(k,D@A)
X.encurta=encurta
@para('elevacao-lateral-faixa')
def _(x):
    for l,s_ in LR:      # a faixa chega até dentro da mão, com uma pegada
        k=min((k for k in range(88,len(x.M)) if x.Q[0]['ap'][k] and x.M[k]['mat']['cor'] in('c8ff3d','9be22d') and np.sign(x.centro(k)[0,0])==s_),key=lambda k:-np.ptp(x.W(k)[:,1])); h=x.osso(l+'Hand'); fa=x.osso(l+'ForeArm'); pal=h+nrm(h-fa)*.082; p=x.pontas(k,h); q=x.pontas(k,h-[0,2,0]); u=nrm(q-pal); v=np.broadcast_to([0,0,1.],u.shape); v=nrm(v-u*(v*u).sum(1)[:,None]); mt=x.M[k]['mat']; r=float(np.sort(np.ptp(x.P(k),0))[:2].mean()/2)*np.linalg.norm(x.A(k)[0,:3,0])
        x.some(k); d=q-pal; L=np.linalg.norm(d,axis=1); A=np.zeros((x.N,4,4)); A[:,3,3]=1; A[:,:3,0]=v; A[:,:3,1]=u*L[:,None]; A[:,:3,2]=np.cross(v,u); A[:,:3,3]=pal; A2=A.copy(); A2[:,:3,3]=pal+u*.19; A2[:,:3,1]=u*(L-.19)[:,None]; x.nova(cil([0,0,0],[0,1,0],max(.006,min(r,.012)),14),mt,A2)
        B=A.copy(); B[:,:3,1]=u; x.nova(junta(cil([-.06,0,0],[.06,0,0],.0155)),BORR,B); x.nova(junta(cil([-.062,0,0],[0,.13,0],.007),cil([.062,0,0],[0,.13,0],.007),cil([0,.12,0],[0,.2,0],.010)),mt,B); x.barra(l,pal,v,.0155)
@para('abdutora-bem-reclinado','abdutora-frente','abdutora-reclinado','cadeira-adutora')
def _(x):      # a haste sobe da alavanca até o apoio do joelho
    for pad in [k for k in range(88,len(x.M)) if len(x.P(k))==124 and x.M[k]['mat']['cor']=='1d1f23']:
        c=x.centro(pad); h=min((k for k in range(88,len(x.M)) if len(x.P(k))==1764 and .08<np.ptp(x.W(k)[:,1])<.16 and np.ptp(x.W(k)[:,0])<.07),key=lambda k:np.linalg.norm(x.centro(k)[0]-c[0]),default=None)
        if h is None: continue
        b=x.centro(h); x.some(h); y0=b[0,1]-.08; A=np.zeros((x.N,4,4)); A[:]=np.eye(4); t=c-np.stack([b[:,0],np.full(x.N,y0),b[:,2]],1); L=np.linalg.norm(t,axis=1); u=t/L[:,None]; v=nrm(np.cross(u,[0,0,1.])); A[:,:3,0]=v; A[:,:3,1]=u*L[:,None]; A[:,:3,2]=np.cross(v,u); A[:,:3,3]=c-t; x.nova(cil([0,0,0],[0,1,0],.017),FERRO,A)
@para('sumo-comparacao','sumo-tronco-vertical','sumo-quadril-tras')
def _(x):      # halter na vertical: palmas nas laterais da cabeça de cima e dedos por baixo dela, com o punho reto (antes as mãos iam no cabo e o punho dobrava 70 graus para o lado)
    dois=bool(x.Q[0].get('corpos')); cab=[k for k in range(88,len(x.M)) if x.Q[0]['ap'][k] and len(x.P(k))==348]
    for kc in range(2 if dois else 1):
        kk=kc if dois else None; hx=(x.osso('LeftHand',kk)+x.osso('RightHand',kk))/2; L=sorted(cab,key=lambda k:np.linalg.norm((x.centro(k)-hx)[0,[0,2]]))[:2]; hi=max(L,key=lambda k:x.centro(k)[0,1]); lo=min(L,key=lambda k:x.centro(k)[0,1]); g=[k for k in range(88,len(x.M)) if x.Q[0]['ap'][k] and np.linalg.norm((x.centro(k)-x.centro(hi))[0,[0,2]])<.06 and x.centro(lo)[0,1]-.06<x.centro(k)[0,1]<x.centro(hi)[0,1]+.06]
        c0=x.centro(hi)[0]; x.roda(g,c0,(0,1,0),30 if abs(((x.osso('LeftHand',kk)-x.osso('RightHand',kk))[0])[0])>.1 else 0); x.move(g,(0,-.115,0)); c=x.centro(hi); d={}; e=nrm(((x.osso('LeftHand',kk)-x.osso('RightHand',kk))*[1,0,1]).mean(0)); fr=np.cross(e,[0,1.,0]); b=np.ptp(x.W(hi)@e)/2
        for l,s_ in LR: d[l]=dict(P=c+e*s_*b+[0,.012,0],f=fr*.17+[0,-.985,0],m=-s_*e,curva=None,bar=(c+e*s_*(b-.047)+[0,.012,0],np.tile(fr,(x.N,1)),.047))
        if dois: x.aj.setdefault('corpos',{})[kc]={'poe':d}
        else: x.aj.setdefault('poe',{}).update(d)
@para('pular-corda')
def _(x):
    x.some(89,91); e={}
    for l,s_,k in (('Left',1,88),('Right',-1,90)):
        c=x.centro(k)[0]; x.some(k); x.nova(cil([c[0]-s_*.075,c[1],c[2]],[c[0]+s_*.085,c[1],c[2]],.0145),BORR); x.barra(l,c,(1,0,0),.0145); e[s_]=c+[s_*.085,0,0]
    pe=np.minimum(x.osso('LeftToeBase')[:,1],x.osso('RightToeBase')[:,1]); t=np.arange(x.N)/x.fps; f=pe-pe.min(); w=max(1,int(.08*x.fps)); f=np.convolve(np.pad(f,w,'edge'),np.ones(2*w+1)/(2*w+1),'valid'); pic=[n for n in range(1,x.N-1) if f[n]>=f[n-1] and f[n]>f[n+1] and f[n]>.45*f.max()]
    o=(e[1]+e[-1])/2; R=o[1]-.012; F0=np.arcsin(np.clip((o[2]-.06)/R,-1,1)); T=np.median(np.diff(t[pic])) if len(pic)>1 else .5; ph=np.interp(t,t[pic],np.arange(len(pic))*2*np.pi) if len(pic)>1 else 2*np.pi*(t-t[len(t)//2])/T
    if len(pic)>1: ph=np.where(t<t[pic[0]],(t-t[pic[0]])/T*2*np.pi,np.where(t>t[pic[-1]],(len(pic)-1+(t-t[pic[-1]])/T)*2*np.pi,ph))
    u=np.linspace(-1,1,61); X_=np.sign(u)*(.385+.035*np.sin(np.pi*np.abs(u)))*np.minimum(1,np.abs(u)*1.35)**.85; X_=np.where(np.abs(u)>.99,np.sign(u)*abs(e[1][0]),X_); rr=R*np.sqrt(np.maximum(0,1-np.abs(u)**3.2)); G=[]
    for a in ph+F0: G.append(tubo(np.stack([X_,o[1]-rr*np.cos(a),o[2]-rr*np.sin(a)],1),.0045,8))
    x.nova(G[0],dict(PRETO,cor='8fa6ff',rough=.45),None,[g[0] for g in G])
@para('battle-rope')
def _(x):
    for l,s_,c0,tag,cp in (('Left',1,89,91,90),('Right',-1,92,94,93)):
        h=x.osso(l+'Hand'); fo=nrm(h-x.osso(l+'ForeArm')); w=h+fo*.08; up=np.broadcast_to([0,1.,0],fo.shape); up=nrm(up-fo*(up*fo).sum(1)[:,None]); v=nrm(fo*.50+up*.866); G,C,B=[],[],[]; P0=x.P(c0); A=x.A(c0); x.some(c0,tag,cp)
        for n,q in enumerate(x.Q):
            g=(q.get('geo') or {}).get(str(c0)); V=(np.array(g['p'],float).reshape(-1,3) if g else P0)@A[n,:3,:3].T+A[n,:3,3]; an=V.reshape(-1,11,3)[:,:10].mean(1); an=an if an[0,2]<an[-1,2] else an[::-1]; an=an-np.linspace(1,0,len(an))[:,None]**3*(an[0]-(w[n]+[0,-.05,.18])); a,b=w[n]+v[n]*.075,an[14]; t=np.linspace(0,1,26)[1:,None]; c1=a+v[n]*.10+[0,0,.05]; c2=b-(an[17]-b)/np.linalg.norm(an[17]-b)*.16; bz=(1-t)**3*a+3*(1-t)**2*t*c1+3*(1-t)*t*t*c2+t**3*b
            pts=np.concatenate([np.linspace(w[n]-v[n]*.075,a,6),bz,an[15:]]); G.append(tubo(pts,.0185,12)); 
        k=x.nova(G[0],dict(x.M[c0]['mat'],map=None),None,[g[0] for g in G]); M=np.zeros((x.N,4,4)); M[:,3,3]=1; M[:,:3,1]=v; M[:,:3,2]=nrm(np.cross([1.,0,0],v)); M[:,:3,0]=np.cross(v,M[:,:3,2]); M[:,:3,3]=w
        x.nova(cil([0,-.082,0],[0,-.060,0],.0215),dict(PRETO,cor='8fa6ff',rough=.5),M); x.barra(l,w,v,.0185)
@para('agachamento-frontal')
def _(x):      # pegada cruzada: braços cruzados, mãos por cima da barra no ombro do outro lado, cotovelos altos e punho reto
    k=next(k for k in range(88,len(x.M)) if len(x.P(k))==196); c=x.centro(k); f=nrm(np.array([-.80,.05,-.55]))
    for l,s_ in LR: x.poe(l,P=c+[-s_*.15,.014,0],f=f*[s_,1,1],m=(0,-1,0),curva=None,bar=(c,np.broadcast_to([1.,0,0],c.shape).copy(),.014),cot=np.array([.10,-.38,1.] if l=='Left' else [-.10,.26,1.]))
@para('pullover-halter','triceps-frances-em-pe','triceps-frances-sentado')
def _(x):
    """halter pendurado na vertical, com as palmas por baixo da cabeça de cima"""
    if x.slug=='triceps-frances-sentado':
        b=x.W(89)[:,1].min()
        for k in x.capa(89): x.encurta(k,b,.72)
    g=halteres(x)['Left']; hs=sorted([k for k in g if len(x.P(k))==348],key=lambda k:x.centro(k)[0,1]); lo,hi=hs[0],hs[-1]; T=x.centro(hi); a=nrm(T-x.centro(lo)); y=np.array([0,1.,0]); c=np.cross(a,np.broadcast_to(y,a.shape)); sn=np.linalg.norm(c,axis=1); an=np.arctan2(sn,a[:,1]); u=np.where(sn[:,None]>1e-4,c/np.maximum(sn,1e-9)[:,None],[1.,0,0])
    D=np.zeros((x.N,4,4)); D[:,3,3]=1; C=np.zeros((x.N,3,3)); C[:,0,1],C[:,0,2],C[:,1,0],C[:,1,2],C[:,2,0],C[:,2,1]=-u[:,2],u[:,1],u[:,2],-u[:,0],-u[:,1],u[:,0]; R=np.eye(3)+np.sin(an)[:,None,None]*C+(1-np.cos(an))[:,None,None]*C@C; D[:,:3,:3]=R; D[:,:3,3]=T-np.einsum('nij,nj->ni',R,T)
    for k in g: x.poeA(k,D@x.A(k))
    for l,s_ in LR: fo=nrm(x.osso(l+'Hand')-x.osso(l+'ForeArm')); fh=fo*[1,0,1]; x.poe(l,P=T+[s_*.055,-.037,.012],f=nrm(fh*1.5+np.array([-s_*.30,0,-.6])),m=(0,1,0),curva=14.)
@para('hip-thrust-halter')
def _(x):
    h=x.osso('Hips')[:,1]; w=np.clip((h-.50)/.16,0,1); w=w*w*(3-2*w)*np.radians(14); ii=[i for i,n_ in enumerate(x.nm) if n_ in('Neck','Head','HeadTop_End')]; o=x.osso('Neck')      # no jeito errado a cabeça cai para trás, mas não entra no banco
    for n,q in enumerate(x.Q):
        c,s1=np.cos(w[n]),np.sin(w[n]); D=np.eye(4); D[:3,:3]=[[1,0,0],[0,c,-s1],[0,s1,c]]; D[:3,3]=o[n]-D[:3,:3]@o[n]
        for i in ii: q['ossos'][i]=[float(v) for v in (D@np.array(q['ossos'][i],float).reshape(4,4).T).T.ravel()]
    g=halteres(x)['Left']; hs=[k for k in g if len(x.P(k))==348]
    for l,s_ in LR:
        k=max(hs,key=lambda k:s_*x.centro(k)[0,0]); o=min(hs,key=lambda k:s_*x.centro(k)[0,0]); a=nrm(x.centro(k)-x.centro(o)); fo=nrm(x.osso(l+'Hand')-x.osso(l+'ForeArm')); f=fo*[.2,1,1]; f=nrm(f-a*(f*a).sum(1)[:,None]); x.poe(l,P=x.centro(k)+a*.040+[0,.0,-.02],f=f,m=-a,curva=16.)
@para('remada-invertida','remada-invertida-supinada')
def _(x):
    sup='sup' in x.slug; x.aj['cot']=(.25,-.85,.3) if sup else (.65,-.7,.1); x.move([88,89,90],(0,-.20,.30)); q=x.osso('Hips')[:,1]; p=(q-q.min())/np.ptp(q); gr=np.radians(-5.9*(1-p)-(2.6 if sup else 1.2)*p); o=np.array([0,.05,.97])
    for n,Q_ in enumerate(x.Q):
        a=-gr[n]*-1; c,s_=np.cos(a),np.sin(a); R=np.array([[1,0,0],[0,c,-s_],[0,s_,c]]); D=np.eye(4); D[:3,:3]=R; D[:3,3]=o-R@o
        for i in range(len(x.nm)): M=np.array(Q_['ossos'][i],float).reshape(4,4).T; Q_['ossos'][i]=[float(v) for v in (D@M).T.ravel()]
        for k in range(4): M=np.array(Q_['ap'][k],float).reshape(4,4).T; Q_['ap'][k]=[float(v) for v in (D@M).T.ravel()]      # olhos
    for l,s_ in LR: x.barra(l,(s_*(.23 if sup else .36),.80,-.07),(1,0,0),.016)
@para('agachamento-pendular')
def _(x): x.some(109)      # friso do encosto que saía voando
@para('swing-kettlebell')
def _(x):
    # mãos por cima da alça, lado a lado; na volta o kettlebell passa entre os joelhos sem levar os antebraços para dentro das coxas
    k=89; P=x.P(k); A=x.A(k); topo=np.array([0,P[:,1].max()-.016,(P[:,2].max()+P[:,2].min())/2]); c=np.einsum('nij,j->ni',A[:,:3,:3],topo)+A[:,:3,3]; e=.03; d=e*np.log1p(np.exp((.135-c[:,2])/e))
    for j in (88,89,90,91,92): x.move([j],np.stack([0*d,-.32*d,d],1))
    A=x.A(k); c=np.einsum('nij,j->ni',A[:,:3,:3],topo)+A[:,:3,3]; S=(x.osso('LeftArm')+x.osso('RightArm'))/2; dx=np.abs(x.osso('LeftArm')[:,0]-S[:,0])-.043; v=(c-S)*[0,1,1]; L=np.linalg.norm(v,axis=1); q=np.minimum(1,np.sqrt(np.maximum(.01,.585**2-dx**2))/L)
    for j in (88,89,90,91,92): x.move([j],v*(q-1)[:,None])
    A=x.A(k); c=np.einsum('nij,j->ni',A[:,:3,:3],topo)+A[:,:3,3]
    for l,s_ in LR:
        a=c-x.osso(l+'Arm'); f=nrm(a*[.45,1,1]); m=nrm(np.stack([0*d,-f[:,2],f[:,1]],1)); p=c+A[:,:3,0]*s_*.045; x.poe(l,P=p-m*.016,f=f,m=m,curva=None,bar=(p,A[:,:3,0],.016))
@para('russian-twist-polia')
def _(x):      # uma mão no pegador e a outra por cima dela
    k=125; A=x.A(k); c=x.centro(k); ax=nrm(A[:,:3,1]); x.barra('Left',c,ax,.0155); x.barra('Right',c,ax,.034)
@para('bird-dog')
def _(x):      # a mão que levanta volta para o chão embaixo do ombro, na mesma linha da outra
    h=x.osso('RightHand'); o=x.osso('LeftHand'); q=1-np.clip((h[:,1]-.065)/.10,0,1); q=q*q*(3-2*q); s=nrm((x.osso('LeftHandMiddle1')-o)*[1,0,1]) if 'LeftHandMiddle1' in x.nm else np.array([0,0,1.]); f=s*[-1,1,1]; fim=(o+s*.08)*[-1,0,1]; z=h[:,2]+f[:,2]*.08; z=z-np.median((z-fim[:,2])[q>.95]) if (q>.95).any() else z; d=np.abs(z-fim[:,2]); P=np.stack([fim[:,0],np.minimum(.10,.32*np.maximum(0,d-.008)),z],1); x.poe('Right',P=P,f=f,m=(0,-1,0),curva=10.,peso=q); planta(x,('Left',),gira_=False)
@para('puxada-unilateral')
def _(x): x.poe('Right',P=(-.17,.797,.26),f=(.25,-.12,.95),m=(0,-1,-.12),curva=26.,fundo=.0143)
@para('hip-thrust-smith')
def _(x): pass

def planta(x,lados=('Left','Right'),gira_=True,y0=.005,alto=.04,tronco=False):
    """mão no chão de verdade: a palma encosta (o app deixava uns 3 a 5 cm de ar, só com a ponta dos dedos no chão). Com o braço esticado, o corpo inteiro gira um pouco em volta da ponta dos pés; com folga no cotovelo, só a mão desce"""
    ALT=y0+.031; w={l:x.osso(l+'Hand') for l in lados}; base=np.median(np.concatenate([w[l][:,1] for l in lados])) if x.slug!='burpee' else min(w[l][:,1].min() for l in lados); q={l:1-np.clip((w[l][:,1]-base-.012)/alto,0,1) for l in lados}; q={l:v*v*(3-2*v) for l,v in q.items()}
    if gira_:
        qq=np.max([q[l] for l in lados],0); cai=np.mean([w[l][:,1] for l in lados],0)-ALT; pe=(x.osso('LeftToeBase')+x.osso('RightToeBase'))/2 if not tronco else x.osso('Hips'); fixo=[] if not tronco else [i for i,n_ in enumerate(x.nm) if n_=='Hips' or 'Leg' in n_ or 'Foot' in n_ or 'Toe' in n_]; hz=np.mean([w[l] for l in lados],0)-pe; dist=np.linalg.norm(hz[:,[0,2]],axis=1); ang_=np.where(dist>.2,np.arcsin(np.clip(cai/np.maximum(dist,.2),0,.2)),0)*qq*(np.clip((dist-.45)/.25,0,1) if not tronco else 1.)
        for n,Q_ in enumerate(x.Q):
            if abs(ang_[n])<1e-6: continue
            d=np.array([hz[n,0],0,hz[n,2]]); d/=np.linalg.norm(d); eixo=np.cross([0,1.,0],d); a=ang_[n]; S=np.array([[0,-eixo[2],eixo[1]],[eixo[2],0,-eixo[0]],[-eixo[1],eixo[0],0]]); R=np.eye(3)+np.sin(a)*S+(1-np.cos(a))*S@S; o=np.array([pe[n,0],pe[n,1]*tronco,pe[n,2]]); D=np.eye(4); D[:3,:3]=R; D[:3,3]=o-R@o
            for i in range(len(x.nm)):
                if i not in fixo: M=np.array(Q_['ossos'][i],float).reshape(4,4).T; Q_['ossos'][i]=[float(v) for v in (D@M).T.ravel()]
            for k in range(4):
                if Q_['ap'][k]: M=np.array(Q_['ap'][k],float).reshape(4,4).T; Q_['ap'][k]=[float(v) for v in (D@M).T.ravel()]
    for l in lados:
        h=x.osso(l+'Hand'); f=nrm((x.osso(l+'HandMiddle1')-h)*[1,0,1]); x.poe(l,P=(h+f*.08)*[1,0,1]+[0,y0,0],f=f,m=(0,-1,0),curva=10.,peso=q[l])
@para('flexao-braco','escalador','burpee','spider-crawl')
def _(x): planta(x)
@para('maior-alongamento','postura-crianca')
def _(x): planta(x,tronco=True)
@para('gluteo-coice-solo')
def _(x): planta(x,gira_=False)
@para('prancha-lateral')
def _(x): planta(x,('Left',),gira_=False)
@para('elevacao-pernas-banco')
def _(x):      # as mãos seguram a borda do banco, ao lado da cabeça
    for l,s_ in LR: x.barra(l,(s_*.112,.349,-.50),(0,0,1),.040)
    x.aj['palma']={l:(-s_*.95,-.30,0.) for l,s_ in LR}
@para('agachamento-goblet')
def _(x):      # palmas nas laterais da bola do kettlebell, dedos abraçando a curva
    x.aj.pop('maos',None); P=x.W(88); C=x.centro(88); r=float(np.ptp(P[:,0])/2)
    for l,s_ in LR: d=nrm(np.array([s_*.93,.34,-.10])); f=np.array([-s_*.10,.42,.9]); f=nrm(f-d*(f@d)); B=np.broadcast_to; x.poe(l,P=C+d*r,f=B(f,C.shape).copy(),m=B(-d,C.shape).copy(),curva=None,bar=(C,B(np.cross(d,f),C.shape).copy(),r))
@para('gluteo-coice-polia-banco')
def _(x): planta(x,gira_=False,y0=x.W(127)[:,1].max()-.004)
@para('mergulho-banco')
def _(x):      # mãos na beirada, com os dedos descendo pela frente do banco (antes a palma ficava no meio do assento e o punho dobrava 130 graus)
    k=88; W=x.W(k); top=W[:,1].max(); fr=W[:,2].max()
    for l,s_ in LR: h=x.osso(l+'Hand'); x.poe(l,P=np.stack([np.full(x.N,np.median(h[:,0])),np.full(x.N,top-.012),np.full(x.N,fr-.016)],1),f=(0,-.62,.78),m=(0,-.78,-.62),curva=26.)
@para('supino-maquina','supino-inclinado-maquina','supino-declinado-maquina')
def _(x):      # pegador atravessado na direção de empurrar (antes apontava para a frente e torcia o punho)
    for k in range(88,len(x.M)):
        if not x.Q[0]['ap'][k] or x.M[k]['mat']['cor']!='202227' or abs(np.ptp(x.P(k),0)[1]-.13)>.01: continue
        A=x.A(k); l=min(('Left','Right'),key=lambda l:np.linalg.norm(x.osso(l+'Hand')-A[:,:3,3],axis=1).mean()); s_=1. if l=='Left' else -1.; f=nrm(nrm(x.osso(l+'Hand')-x.osso(l+'ForeArm')).mean(0)); a=nrm(np.cross(f,[0,1.,0])); a=a*np.sign(a[0]*s_); a=nrm(a+np.array([0,-.22,0])); R=A[x.N//2,:3,:3]; y=R.T@a; z=np.cross([1.,0,0] if abs(y[0])<.8 else [0,0,1.],y); z=nrm(z); L=np.eye(4); L[:3,1]=y; L[:3,2]=z; L[:3,0]=np.cross(y,z); x.poeA(k,A@L)
@para('hack-squat','hack-vertical')
def _(x):      # punho de borracha mais comprido: cabe a mão inteira
    for k in(95,96,99,100): A=x.A(k); e=A[:,:3,1].copy(); L=np.ptp(x.P(k),0)[1]; q=1+.05/L; sg=1. if e[0,1]>0 else -1.; A[:,:3,3]+=e*sg*.025; A[:,:3,1]*=q; x.poeA(k,A)
@para('hiperextensao-45')
def _(x):      # braços cruzados: cada mão deitada no ombro do outro lado
    K=x.Kos('Spine2'); u,_,w=np.linalg.svd(K[:,:3,:3]); R=u@w
    for l,s_ in LR:
        o=x.osso(('Right' if l=='Left' else 'Left')+'Arm'); v=lambda a:R@nrm(np.array(a,float)*[s_,1,1]); m=v([.42,-.05,-.9]); x.poe(l,P=o-m*(.100 if l=='Left' else .088)+R@np.array([s_*.03,-.045 if l=='Left' else -.02,0]),f=v([-.86,.46,-.12]),m=m,curva=26.,cot=v([.40,-.60,.85]))
@para('pulldown-maquina')
def _(x): pass      # a coluna da máquina não cruza mais as costas
def tomadas(x):
    """quadros em que o corpo inteiro muda de lugar de uma vez (começo de cada tomada)"""
    p=np.array([[b[12:15] for c in (q.get('corpos') or [q]) for b in c['ossos']] for q in x.Q],float); d=np.linalg.norm(np.diff(p,axis=0),axis=-1).mean(1); r=[0]
    for n in range(1,x.N):
        v=max(d[n-2] if n>1 else 0,d[n] if n<len(d) else 0)
        if d[n-1]>.02 and d[n-1]>4*v+.01: r.append(n)
    return r+[x.N]
def joelhos(x):
    """o joelho só dobra para um lado: se o app dobrou ao contrário (ou o jogou de lado de repente), o plano da perna volta para o lado certo"""
    I=x.I; ix=x.nm.index
    for q_c in range(max(len(q.get('corpos') or [1]) for q in x.Q)):
        C=[(q['corpos'][q_c] if q.get('corpos') else q)['ossos'] for q in x.Q]; G=lambda n:np.array([np.array(o[ix(n)],float).reshape(4,4).T for o in C]); lat=nrm((G('Hips')@I[ix('Hips')])[:,:3,0])
        for l,s_ in LR:
            H,K,A=(G(l+n)[:,:3,3] for n in ('UpLeg','Leg','Foot')); ex=nrm(A-H); nat=nrm(np.cross(ex,lat)); la=nrm(np.cross(nat,ex)); q=(K-H)-ex*((K-H)*ex).sum(1)[:,None]; y=np.linalg.norm(q,axis=1); u=nrm(q); an=np.arctan2((u*la).sum(1),(u*nat).sum(1)); ruim=(np.abs(an)>np.radians(22 if x.slug=='burpee' else 62))&(y>.03)
            if not ruim.any(): continue
            w=int(max(1,round(.12*x.fps))); g=np.convolve(np.pad(ruim.astype(float),w,'edge'),np.ones(2*w+1),'valid')>0; bom=~g; t=np.arange(x.N); base=np.interp(t,t[bom],an[bom]) if bom.any() else an*0; alvo=np.where(g,np.clip(base,-.3 if x.slug=='burpee' else -.6,.3 if x.slug=='burpee' else .6),an)
            m=max(1,w//2); k=np.hanning(2*m+3)[1:-1]; al=np.convolve(np.pad(alvo,m,'edge'),k/k.sum(),'valid'); alvo=np.where(np.convolve(np.pad(g.astype(float),m,'edge'),np.ones(2*m+1),'valid')>0,al,an); K2=H+ex*((K-H)*ex).sum(1)[:,None]+(nat*np.cos(alvo)[:,None]+la*np.sin(alvo)[:,None])*y[:,None]
            baixo=K2[:,1]<.065       # joelho não entra no chão: abre a perna para o lado o quanto precisar
            for n in np.where(baixo&g)[0]:
                for e in np.radians(np.arange(5,95,5)):
                    a=alvo[n]+s_*e*np.sign((la[n]*lat[n]).sum() or 1); k_=H[n]+ex[n]*((K[n]-H[n])@ex[n])+(nat[n]*np.cos(a)+la[n]*np.sin(a))*y[n]
                    if k_[1]>=.065: break
                K2[n]=k_
            for nome,p0,p1,q0,q1 in ((l+'UpLeg',H,K2,H,K),(l+'Leg',K2,A,K,A)):
                a_,b_=nrm(q1-q0),nrm(p1-p0); c=np.cross(a_,b_); sn=np.linalg.norm(c,axis=1); eixo=np.where(sn[:,None]>1e-6,c/np.maximum(sn,1e-9)[:,None],[1.,0,0]); th=np.arctan2(sn,(a_*b_).sum(1))
                for n in np.where(np.linalg.norm(K2-K,axis=1)>1e-4)[0]:
                    v=eixo[n]; S=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); R=np.eye(3)+np.sin(th[n])*S+(1-np.cos(th[n]))*S@S; M=np.array(C[n][ix(nome)],float).reshape(4,4).T; D=np.eye(4); D[:3,:3]=R; D[:3,3]=p0[n]-R@q0[n]; C[n][ix(nome)]=[float(v) for v in (D@M).T.ravel()]
            x.aj['joelho']=x.aj.get('joelho',0)+int(ruim.sum())
def alisa(x,jan=.085):
    """tira pulos de um quadro para o outro: média curta (85 ms) das matrizes dentro de cada tomada. Só na exportação de verdade (acima de 25 quadros por segundo)"""
    m=int(round(jan*x.fps/2))
    if x.fps<25 or m<1: return
    k=np.hanning(2*m+3)[1:-1]; k/=k.sum(); T=tomadas(x)
    def media(A,fila):       # A (N,16) com nan onde não aparece
        B=A.copy()
        for a,z in fila:
            if z-a<3 or np.isnan(A[a:z]).any(): continue
            S=A[a:z]; Z=np.stack([np.convolve(np.pad(S[:,i],m,'edge'),k,'valid') for i in range(S.shape[1])],1)
            if S.shape[1]==16 and np.abs(S-S[:1]).max()>1e-6:
                O=S.reshape(-1,4,4); F=Z.reshape(-1,4,4); e=np.linalg.norm(O[:,:3,:3],axis=2,keepdims=True); f=np.linalg.norm(F[:,:3,:3],axis=2,keepdims=True); F[:,:3,:3]*=e/np.maximum(f,1e-9); Z=F.reshape(-1,16)
            B[a:z]=Z
        return B
    fila=list(zip(T[:-1],T[1:])); NC=max(len(q.get('corpos') or [1]) for q in x.Q)
    for c in range(NC):
        C=[(q['corpos'][c] if q.get('corpos') else q)['ossos'] for q in x.Q]; O=np.array(C,float)
        for i in range(O.shape[1]): O[:,i]=media(O[:,i],fila)
        for n in range(x.N):
            for i in range(O.shape[1]): C[n][i]=[round(float(v),6) for v in O[n,i]]
    for j in range(len(x.M)):
        A=np.array([q['ap'][j] if q['ap'][j] else [np.nan]*16 for q in x.Q],float)
        if np.isnan(A).all() or np.nanmax(np.abs(A-A[~np.isnan(A[:,0])][:1]),initial=0)<1e-6: continue
        v=~np.isnan(A[:,0]); lim=[n for n in range(1,x.N) if v[n]!=v[n-1]]; L=sorted(set(T+lim)); B=media(A,[(a,z) for a,z in zip(L[:-1],L[1:]) if v[a]])
        for n in range(x.N):
            if v[n]: x.Q[n]['ap'][j]=[round(float(z),6) for z in B[n]]
AJ=json.load(open(AQ+'/ajustes.json'))
def eixo_pega(v,a0,sn,fps):
    o=int(np.argmax(sn)); ref=v[o]*(np.sign(v[o]@a0[o]) or 1.); v=v*np.where((v@ref)>=0,1.,-1.)[:,None]; w=np.clip((sn-.15)/.35,0,1); w=(w*w*(3-2*w))[:,None]; a1=nrm(v*w+a0*np.where((a0@ref)>=0,1.,-1.)[:,None]*(1-w)); m=min(max(1,int(round(fps*.25))),max(1,len(v)//2)); k=np.hanning(2*m+3)[1:-1]; k/=k.sum(); return nrm(np.stack([np.convolve(np.pad(a1[:,j],m,'edge'),k,'valid') for j in range(3)],1))
def estribos(x):
    """puxador de polia (estribo): a alça fica do lado do cabo e o cabo sai da ponta dela; o pegador fica de través com o antebraço, como na mão de verdade, em vez de torcer o punho.
    O app deixava a alça nas costas da mão e o cabo passando por dentro dos dedos."""
    an=[k for k in range(86,len(x.M)) if x.M[k]['mat']['cor']=='dfe3e7' and len(x.M[k]['pos'])==525 and x.Q[0]['ap'][k] and np.allclose(np.ptp(x.P(k),0),[.166,.083,.014],atol=.004)]
    cab=[k for k in range(86,len(x.M)) if x.M[k]['mat']['cor'] in('17191c','c8ff3d') and x.M[k]['pos'] and x.Q[0]['ap'][k] and abs(np.ptp(x.P(k),0)[1]-1)<.01 and np.ptp(x.P(k),0)[0]<.03]
    for k in an:
        A=x.A(k); C=A[:,:3,3]; hs=[h for h in range(86,len(x.M)) if x.Q[0]['ap'][h] and x.M[h]['mat']['cor']=='202227' and np.linalg.norm(x.A(h)[:,:3,3]-C,axis=1).max()<.02]
        best=None
        for c in cab:
            Ac=x.A(c); e=[Ac[:,:3,:3]@np.array([0,t,0.])+Ac[:,:3,3] for t in(-.5,.5)]
            for i in(0,1):
                d=np.linalg.norm(e[i]-C,axis=1).max()
                if d<.13 and (best is None or d<best[0]): best=(d,c,i,e[1-i])
        if best is None or not hs: print('estribo sem cabo',x.slug,k); continue
        _,c,i,F=best; dm={l:np.linalg.norm(x.osso(l+'Hand')-C,axis=1).mean() for l,_ in LR}; l=min(dm,key=dm.get)
        S_=x.osso(l+'Arm'); al=(np.linalg.norm(x.osso(l+'ForeArm')-S_,axis=1)+np.linalg.norm(x.osso(l+'Hand')-x.osso(l+'ForeArm'),axis=1))+.045; dc=np.linalg.norm(C-S_,axis=1); C=S_+(C-S_)*np.minimum(1,al/dc)[:,None]      # o pegador nunca fica além do alcance do braço
        u=nrm(F-C); a=nrm(A[:,:3,0]); a0=nrm(a-u*(a*u).sum(1)[:,None])
        if max(dm.values())>.2:      # uma mão só: o pegador gira
            f=nrm(x.osso(l+'Hand')-x.osso(l+'ForeArm')); v=np.cross(u,f); sn=np.linalg.norm(v,axis=1); v=nrm(v); v=v*np.where((v*a0).sum(1)>=0,1.,-1.)[:,None]
            a1=np.empty_like(a0); tc=tomadas(x)
            for i0,i1 in zip(tc[:-1],tc[1:]): a1[i0:i1]=eixo_pega(v[i0:i1],a0[i0:i1],sn[i0:i1],x.fps)
            a1=nrm(a1-u*(a1*u).sum(1)[:,None])
        else: a1=a0
        z=np.cross(a1,u); P=C+u*.083
        for n in range(x.N):
            M=np.eye(4); M[:3,0]=a1[n]; M[:3,1]=u[n]; M[:3,2]=z[n]; M[:3,3]=C[n]; x.Q[n]['ap'][k]=[float(t) for t in M.T.ravel()]
            for h in hs: H=np.eye(4); H[:3,1]=a1[n]; H[:3,0]=u[n]; H[:3,2]=np.cross(u[n],a1[n]); H[:3,3]=C[n]; x.Q[n]['ap'][h]=[float(t) for t in H.T.ravel()]
            L=np.linalg.norm(F[n]-P[n]); d=u[n]*(1 if i==0 else -1); r=np.cross(d,[0,0,1.]); r=r/np.linalg.norm(r) if np.linalg.norm(r)>.2 else np.cross(d,[1.,0,0])/np.linalg.norm(np.cross(d,[1.,0,0])); K=np.eye(4); K[:3,0]=r; K[:3,1]=d*L; K[:3,2]=np.cross(r,d); K[:3,3]=(F[n]+P[n])/2; x.Q[n]['ap'][c]=[float(t) for t in K.T.ravel()]
# a câmera gira para o aparelho não ficar na frente do rosto, do peito e das mãos (medido com tapa.py). O mesmo giro vai para a tabela ENQ do app (tabela.py)
GIRO={'afundo-smith':-20,'avanco-reverso-barra':-20,'bom-dia':-28,'desenvolvimento-barra-sentado':-30,'desenvolvimento-smith':-30,'desenvolvimento-militar':-30,'hip-thrust-barra':-50,'hip-thrust-smith':-48,'push-press':-24,'remada-smith':-20,'supino-barra':-20,'supino-declinado-barra':-20,'supino-inclinado-barra':20,'supino-inclinado-smith':-25,'supino-smith':-25,'pulldown-maquina':44}
GIRO_POS={'supino-inclinado-barra':-20}      # giro só no posicionamento, quando o da execução não serve
def sobe_banco(x,dy,dz=0.,ks=None):
    """o banco inteiro anda dz e o estofado sobe dy até encostar no corpo; os pés de apoio esticam, continuam no chão"""
    for k in range(88,118) if ks is None else ks:
        if k>=len(x.M) or not x.Q[0]['ap'][k] or not x.M[k]['pos']: continue
        W=x.W(k); a,b=W[:,1].min(),W[:,1].max()
        if np.ptp(x.centro(k),0).max()>1e-3 or b>.52: continue
        if a>.17: x.move([k],(0,dy,dz))
        elif b-a>.18: q=(b-a+dy)/(b-a); S=np.diag([1.,q,1.,1.]); S[1,3]=a*(1-q); x.poeA(k,S@x.A(k)); x.move([k],(0,0,dz))
        elif dz: x.move([k],(0,0,dz))
BANCO={'hip-thrust-barra':(.04,.02),'hip-thrust-smith':(.04,.02),'hip-thrust-halter':(.055,.03),'elevacao-pelvica-maquina':(.04,.02),'pullover-halter':(.034,0),'elevacao-pernas-banco':(.022,0)}
def olhos(x):
    """os olhos do boneco do app (duas bolinhas) não fazem parte do corpo esculpido: ficavam escondidos dentro da cabeça e, com o corpo descendo ao chão, sobravam no ar"""
    h=x.osso('Head')[0] if not x.Q[0].get('corpos') else None
    for k in range(len(x.M)):
        m=x.M[k]
        if m['mat']['cor'] in('c9cbcd','55595e') and m['pos'] and len(m['pos']) in(945,561) and x.Q[0]['ap'][k] and np.ptp(x.P(k),0).max()<.03 and (k<8 or h is None or np.linalg.norm(np.array(x.Q[0]['ap'][k][12:15])-h)<.25): x.some(k)
def ao_chao(x):
    """costas no chão: o app deixava o corpo de 2 a 7 cm no ar. Desce corpo e câmera juntos, para as marcas da tela continuarem no lugar"""
    if x.slug=='dead-bug': d=np.full(x.N,.067)
    elif x.slug=='bicicleta-solo': d=np.full(x.N,.013)
    elif x.slug=='v-up': d=np.interp(x.osso('Spine2')[:,1]-x.osso('Hips')[:,1],[-.061,-.050,-.031,-.012,.02],[.066,.061,.042,.022,.022])
    else: return
    cam=(d.max()+d.min())/2
    for q,v in zip(x.Q,d):
        q['cam']['m'][13]-=cam
        for o in q['ossos']: o[13]-=v
# ---- sentido e limite das articulações (medido com anatomia2.py e cotov.py) ----
def ik(x,l,W=None,polo=None,kc=None,R=None,dmax=None):
    """leva o punho do lado l para W (padrão: onde está) com o cotovelo no lado indicado por polo; R (N,3,3) gira a mão além do giro do antebraço. Devolve quanto o punho andou"""
    S,E,W0=(x.osso(l+b,kc) for b in('Arm','ForeArm','Hand')); La,Lf=np.linalg.norm(E-S,axis=1),np.linalg.norm(W0-E,axis=1); W=W0 if W is None else np.asarray(W,float); v=W-S; d=np.linalg.norm(v,axis=1); ex=v/d[:,None]; d=np.minimum(d,(La+Lf)*.996); W=S+ex*d[:,None]
    q=(E-S if polo is None else np.broadcast_to(np.asarray(polo,float),S.shape)); q=nrm(q-ex*(q*ex).sum(1)[:,None]); u=(La**2-Lf**2+d**2)/(2*d); E1=S+ex*u[:,None]+q*np.sqrt(np.maximum(0,La**2-u**2))[:,None]
    def arc(a,b):
        a,b=nrm(a),nrm(b); c=np.cross(a,b); w=(a*b).sum(1); K=np.zeros((x.N,3,3)); K[:,0,1],K[:,0,2],K[:,1,0],K[:,1,2],K[:,2,0],K[:,2,1]=-c[:,2],c[:,1],c[:,2],-c[:,0],-c[:,1],c[:,0]; return np.eye(3)+K+K@K/np.maximum(1+w,1e-3)[:,None,None]
    Ra,Rf=arc(E-S,E1-S),arc(W0-E,W-E1); Rh=Rf if R is None else R; iA,iF=x.nm.index(l+'Arm'),x.nm.index(l+'ForeArm'); mao=[i for i,n in enumerate(x.nm) if n.startswith(l+'Hand')]
    for n,Q_ in enumerate(x.Q):
        O=(Q_['corpos'][kc] if kc is not None else Q_)['ossos']
        def leva(i,R_,de,pa): M=np.array(O[i],float).reshape(4,4).T; D=np.eye(4); D[:3,:3]=R_; D[:3,3]=pa-R_@de; O[i]=[float(t) for t in (D@M).T.ravel()]
        leva(iA,Ra[n],S[n],S[n]); leva(iF,Rf[n],E[n],E1[n])
        for i in mao: leva(i,Rh[n],W0[n],W[n])
    return W-W0
def reancora(x,k,perto,d):
    """a outra ponta do cabo (a da roldana) muda de lugar"""
    P=x.P(k); A=x.A(k); lo,hi=P[:,1].min(),P[:,1].max(); a,b=(A[:,:3,3]+A[:,:3,1]*t for t in(lo,hi)); tr=np.linalg.norm(a-perto,axis=1).mean()<np.linalg.norm(b-perto,axis=1).mean()
    if tr: b=b+d
    else: a=a+d
    v=b-a; L=np.linalg.norm(v,axis=1); u=v/L[:,None]; r=np.cross(u,[0,0,1.]); r=nrm(np.where(np.linalg.norm(r,axis=1)[:,None]>.2,r,np.cross(u,[1.,0,0]))); B=np.tile(np.eye(4),(x.N,1,1)); B[:,:3,0]=r; B[:,:3,1]=u*(L/(hi-lo))[:,None]; B[:,:3,2]=np.cross(r,u); B[:,:3,3]=a-B[:,:3,1]*lo; x.poeA(k,B)
def paradas(x,a=88,b=9999): return [k for k in range(a,min(b,len(x.M))) if x.Q[0]['ap'][k] and x.M[k]['pos'] and x.M[k]['mat']['cor']!='030304' and np.ptp(x.A(k)[:,:3,3],0).max()<1e-3]
ANTES={}      # mudanças que precisam vir antes dos estribos
def _sp(x):      # roldanas mais baixas: o cabo passa por baixo do antebraço, não por dentro
    x.move([k for k in(100,101,137,138)],(0,-.42,0))
    for k,l in((162,'Left'),(163,'Right')): reancora(x,k,x.osso(l+'Hand'),np.array([0,-.42,0]))
ANTES['supino-polia']=_sp
def _efp(x):      # torre no meio do corpo: o cabo passa entre as pernas
    x.move(paradas(x),(-.06,0,0)); reancora(x,128,(x.osso('LeftHand')+x.osso('RightHand'))/2,np.array([-.06,0,0]))
ANTES['elevacao-frontal-polia']=_efp
def corda(x,pals,pol,anel,cab,tiras,pontas_):
    """corda de duas pontas: o anel fica na linha da roldana, cada tira passa reta pela palma e termina na bola"""
    M=(pals['Left']+pals['Right'])/2; h=np.linalg.norm(pals['Left']-pals['Right'],axis=1)/2; u=nrm(pol-M); an=M+u*np.sqrt(np.maximum(.10**2,.315**2-h**2))[:,None]
    x.move([anel],an-x.centro(anel)); cabo(x,cab,np.broadcast_to(pol,an.shape),an); mt=x.M[tiras[0]]['mat']; x.some(*tiras); V={}
    for (l,s_),b in zip(LR,pontas_):
        v=nrm(pals[l]-an); L=np.maximum(.385,np.linalg.norm(pals[l]-an,axis=1)+.07); G=[tubo(np.stack([an[n]+v[n]*t for t in np.linspace(0,L[n],8)]),.0125,12) for n in range(x.N)]; x.nova(G[0],mt,None,[g[0] for g in G]); x.move([b],an+v*(L+.005)[:,None]-x.centro(b)); V[l]=v
    return V
@para('triceps-frances-polia')
def _(x):      # o cotovelo dobrava para a frente do rosto; agora as mãos descem atrás da cabeça, com a corda abrindo para os lados
    x.aj['th']=10.; pol=x.pontas(130,np.broadcast_to([.12,1.75,-.65],(x.N,3)))[0]; r0=x.centro(125); pals={}
    for l,s_ in LR:
        S,E,W=(x.osso(l+b) for b in('Arm','ForeArm','Hand')); a,f=nrm(E-S),nrm(W-E); fl=np.arccos(np.clip((a*f).sum(1),-1,1)); alvo=np.radians(14)+(np.clip(fl,np.radians(20),None)-np.radians(20))*np.radians(94)/(np.radians(118)-np.radians(20))
        X_=np.array([1.,0,0]); tr=nrm(np.cross(a,X_)); tr=tr*np.where(tr[:,2:3]>0,-1.,1.); lado=np.array([s_*.10,0,0]); d=nrm(a*np.cos(alvo)[:,None]+tr*np.sin(alvo)[:,None]+lado); L=np.linalg.norm(W-E,axis=1); W1=E+d*L[:,None]
        # a mão gira junto com o antebraço, no plano de lado
        an=np.arctan2(np.cross(f,d)@X_,(f*d).sum(1)-(f@X_)*(d@X_)); an=np.where(an>.2,an-2*np.pi,an); c,sn=np.cos(an),np.sin(an); R=np.zeros((x.N,3,3)); R[:,0,0]=1; R[:,1,1]=c; R[:,1,2]=-sn; R[:,2,1]=sn; R[:,2,2]=c
        ik(x,l,W1,polo=(E-S),R=R); pals[l]=W1+d*.080
    V=corda(x,pals,pol,125,130,(126,128),(127,129))
    for l,s_ in LR: x.barra(l,pals[l],V[l],.0125)
@para('pulldown-bracos-barra','pulldown-bracos-corda','pulldown-bracos-comparacao')
def _(x):      # braço quase esticado o tempo todo, com a leve dobra dos cotovelos para os lados
    x.aj['th']=25.; dois=bool(x.Q[0].get('corpos')); FR=np.array([0,0,.17]); x.move(paradas(x),FR)      # torre um passo à frente: com o braço esticado, a barra não bate nela
    for kc in((0,1) if dois else (None,)):
        corda_=x.slug.endswith('corda') or kc==1; H=(x.osso('LeftHand',kc)+x.osso('RightHand',kc))/2; D=[]
        for l,s_ in LR:
            S,E,W=(x.osso(l+b,kc) for b in('Arm','ForeArm','Hand')); L=np.linalg.norm(E-S,axis=1)+np.linalg.norm(W-E,axis=1); v=W-S; d=np.linalg.norm(v,axis=1); al=np.maximum(d,L*(.972 if corda_ else .965)); D.append(v*(al/d-1)[:,None])
        dm=((D[0]+D[1])/2)*[0,1,1]; X_=nrm((x.osso('LeftArm',kc)-x.osso('RightArm',kc)).mean(0)); W={l:x.osso(l+'Hand',kc)+dm for l,_s in LR}; po=lambda s_:X_*s_*.9+np.array([0,-.25,-.35])
        cb=[k for k in range(120,len(x.M)) if x.Q[0]['ap'][k] and x.M[k]['mat']['cor']=='17191c' and len(x.P(k))==40]; cb=min(cb,key=lambda k:np.linalg.norm(x.pontas(k,H)-H,axis=1).mean()); p=x.pontas(cb,H); far=x.pontas(cb,p+(x.centro(cb)-p)*4).mean(0)+FR
        if corda_:      # as mãos nunca se cruzam (no app a corda dava meia volta no meio do caminho) e as palmas ficam uma de frente para a outra
            m=(W['Left']+W['Right'])/2; h=((W['Left']-W['Right'])*X_).sum(1)/2; h=.115+.03*np.log1p(np.exp((h-.115)/.03)); pals={}
            for l,s_ in LR: Wn=m+X_*(s_*h)[:,None]; fo0=nrm(x.osso(l+'Hand',kc)-x.osso(l+'ForeArm',kc)); ik(x,l,Wn,polo=po(s_),kc=kc); pals[l]=x.osso(l+'Hand',kc)+nrm(x.osso(l+'Hand',kc)-x.osso(l+'ForeArm',kc))*.080-X_*s_*.012
            g=sorted([k for k in range(120,len(x.M)) if x.Q[0]['ap'][k] and x.M[k]['mat']['cor'] in('dfe3e7','1d1f23','c8ff3d') and len(x.P(k)) in(117,172) and np.ptp(x.A(k)[:,:3,3],0).max()>.05 and np.linalg.norm(x.centro(k)-H,axis=1).max()<.5]); cr=lambda c:[k for k in g if x.M[k]['mat']['cor']==c]
            V=corda(x,pals,far,cr('dfe3e7')[0],cb,cr('1d1f23')[:2],sorted(cr('c8ff3d')[:2],key=lambda k:-(x.centro(k)[108]@X_)))
            aj=x.aj if kc is None else x.aj.setdefault('corpos',{}).setdefault(kc,{}); aj['palma']={l:tuple(-s_*X_) for l,s_ in LR}; aj['barra']={l:(pals[l],V[l],.0125) for l,_s in LR}
        else:
            for l,s_ in LR: ik(x,l,W[l],polo=po(s_),kc=kc)
            ks=[k for k in range(120,len(x.M)) if x.Q[0]['ap'][k] and x.M[k]['mat']['cor'] in('dfe3e7','202227') and np.ptp(x.A(k)[:,:3,3],0).max()>.05 and np.linalg.norm(x.centro(k)-H,axis=1).max()<.42]; x.move(ks,dm); cabo(x,cb,np.broadcast_to(far,p.shape),p+dm)
@para('pullover-barra')
def _(x):
    x.aj['th']=25.
    for l,s_ in LR: ik(x,l,polo=(s_*.85,.55,0))
@para('puxada-unilateral')
def _(x):      # no fim do movimento o pegador para na frente do ombro (antes o antebraço fechava em cima do braço)
    S,E,W=(x.osso('Left'+b) for b in('Arm','ForeArm','Hand')); d=np.linalg.norm(W-S,axis=1); q=np.clip((.30-d)/.20,0,1); q=q*q*(3-2*q); dl=q[:,None]*np.array([.03,.0,.115]); H=W; p=x.pontas(128,H); far=x.pontas(128,p+(x.centro(128)-p)*4); ik(x,'Left',W+dl); x.move([129,130],dl); cabo(x,128,np.broadcast_to(far.mean(0),p.shape),p+dl)
@para('abdominal-maquina')
def _(x):      # pegadores um palmo mais à frente: o cotovelo não fecha além do limite
    A=x.com(104); T=np.eye(4); T[:3,3]=(0,-.03,.115)
    for k,j in((106,104),(107,105)): B=x.com(j); x.poeA(k,B@T@np.linalg.inv(B)@x.A(k))
@para('puxada-nuca')
def _(x):      # quando a barra desce atrás, a cabeça vai um pouco à frente e libera o cabo
    y=x.osso('LeftHand')[:,1]; q=np.clip((1.52-y)/.34,0,1); q=q*q*(3-2*q); cabeca(x,np.radians(17)*q)
@para('elevacao-lateral-deitado')
def _(x):      # braço de baixo dobrado à frente, com a mão embaixo da cabeça (antes o cotovelo ficava no ar, atrás do banco)
    c=(x.osso('Head')+x.osso('HeadTop_End'))/2; x.poe('Left',P=c+[-.045,-.105,.03],f=(.35,.12,-.93),m=(.10,.99,.05),curva=14.,cot=(.55,-.25,.9))
def ajusta(slug,c,Q):
    """muda cena e quadros no lugar; devolve as opções das mãos"""
    x=X(slug,c,Q); j=AJ.get(slug,{}); alisa(x); joelhos(x); ao_chao(x); ANTES.get(slug,lambda x:0)(x); estribos(x)
    for k,d in j.get('desloca',{}).items(): x.move(x.capa(int(k)),d)
    e=j.get('encosto')
    if e: x.roda(e['ks'],e['piv'],(1,0,0),e['graus'],e['d'])
    for k,(fx,fy,fz) in j.get('escala',{}).items():      # peça mais estreita ou mais curta, no referencial dela, em torno do próprio centro
        k=int(k); P=x.P(k); o=(P.max(0)+P.min(0))/2; c['meshes'][k]['pos']=[round(float(v),5) for v in ((P-o)*[fx,fy,fz]+o).ravel()]
    if slug in F: F[slug](x)
    olhos(x)
    if slug in BANCO: sobe_banco(x,*BANCO[slug])
    if slug in GIRO: x.gira_cam(GIRO[slug])
    escoras(x); eixos(x)
    import maquinas; maquinas.aplica(x)
    import enquadra_cam; enquadra_cam.enquadra(x)
    r={k:v for k,v in j.items() if k not in('desloca','encosto','escala')}; r.update(x.aj); return r

def arquivo(d,slug):
    """corrige a exportação da pasta d (cena.json e quadros.jsonl) e guarda as opções das mãos em aj.pkl. Só uma vez por exportação."""
    import pickle
    if os.path.exists(d+'/aj.pkl'): return
    c=json.load(open(d+'/cena.json',encoding='utf-8')); Q=[json.loads(l) for l in open(d+'/quadros.jsonl',encoding='utf-8')]; aj=ajusta(slug,c,Q)
    json.dump(c,open(d+'/cena.json','w',encoding='utf-8'))
    with open(d+'/quadros.jsonl','w',encoding='utf-8') as f: f.write('\n'.join(json.dumps(q,separators=(',',':')) for q in Q)+'\n')
    pickle.dump(aj,open(d+'/aj.pkl','wb'))
def iguais(Q,passo=1):
    """quadros que repetem outro (corpo, câmera, músculos, aparelhos e malhas que mudam de forma, dentro de 2 mm) reaproveitam o render dele: lista dos que se renderizam e o mapa de todos"""
    def vec(q):
        g=q.get('geo') or {}; return (np.array([o for b in (q.get('corpos') or [q]) for o in b['ossos']],np.float32).ravel(),np.array(q['cam']['m'],np.float32),np.array([v for m in q['ap'] for v in (m if m else [0]*16)],np.float32),np.array([v for k in sorted(g) for v in g[k]['p'][::7]],np.float32),np.array(q['act'] or [0],np.float32))
    TOL=(2e-3,2e-3,2e-3,4e-3,.02); esc,V,H,mapa=[],[],[],[]
    for i in range(0,len(Q),passo):
        v=vec(Q[i]); h=np.concatenate([v[0][12::160],v[1]]); hit=None
        if H:
            for k in np.where(np.abs(np.array(H)-h).max(1)<2e-3)[0]:
                if all(len(a)==len(b) and (not len(a) or np.abs(a-b).max()<t) for a,b,t in zip(v,V[k],TOL)): hit=esc[k]; break
        if hit is None: esc.append(i); V.append(v); H.append(h); hit=i
        mapa.append(hit)
    return esc,mapa
