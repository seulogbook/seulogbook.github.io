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
    def gira_cam(s,graus,alvo='Spine',sobe=0.,ja=False):
        if s.c.get('enq') and not ja: return      # o giro já está na câmera do app (estudio.js, tabela ENQ)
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
    x.some(*some); mid=(x.osso('LeftHand')+x.osso('RightHand'))/2; dir_=(x.osso('LeftForeArm')+x.osso('RightForeArm'))/2; ponta=cabo; u=nrm(ponta-(mid+nrm(mid-dir_)*.075)); u[:,0]=0; u=nrm(u); fo=(mid-dir_)*[0,1,1]; u=nrm(u*(1-mistura)+nrm(fo)*mistura); lado=np.array([1.,0,0]); v=nrm(np.cross(u,np.broadcast_to(lado,u.shape))); o=mid*[0,1,1]+nrm(fo)*.100
    A=np.zeros((x.N,4,4)); A[:,3,3]=1; A[:,:3,0]=lado; A[:,:3,1]=v; A[:,:3,2]=np.cross(np.broadcast_to(lado,u.shape),v); A[:,:3,3]=o; sg=np.sign((A[0,:3,2]*u[0]).sum()); z=frente*sg
    for s_ in (1,-1): x.nova(cil([s_*abre,-comp/2,0],[s_*abre,comp/2,0],.0155),BORR,A)
    pl=[]
    for y in (-comp/2,comp/2): pl+=[cil([-abre,y,0],[abre,y,0],.006),cil([abre,y,0],[0,y*.25,z*.86],.0055),cil([-abre,y,0],[0,y*.25,z*.86],.0055)]
    x.nova(junta(*pl,esf([0,0,z*.93],.013),cil([0,0,z*.86],[0,0,z],.006)),ACO,A)
    for l,s_ in LR: x.barra(l,o+lado*s_*abre,v,.0155); x.aj.setdefault('palma',{})[l]=(-float(s_),0.,0.)
    return o+u*frente      # onde o cabo prende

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
    p=x.pontas(cb,(x.osso('LeftHand')+x.osso('RightHand'))/2); t=triangulo(x,(g,a),p); x.aj['tri']=1; segue_cabo(x,cb,p,t-p)
@para('puxada-triangulo')
def _(x):
    p=x.pontas(131,(x.osso('LeftHand')+x.osso('RightHand'))/2); t=triangulo(x,(128,129,130),p,frente=.12); segue_cabo(x,131,p,t-p)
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
    x.aj['th']=20.
    for l,s_ in LR: estica(x,l,18,(s_*.8,.35,-.6))
    x.move([100,101,137,138],(0,.35,0))
    x.move(paradas(x),(0,0,.28))      # torres mais à frente: o cabo cruza o peito sem entrar no antebraço
    for l,s_ in LR:
        h=x.osso(l+'Hand'); fa=x.osso(l+'ForeArm'); d=nrm(h-fa); pal=h+d*.085; k=162 if l=='Left' else 163      # cada mão com a roldana do lado oposto (antes as duas usavam a mesma e sobrava um cabo solto)
        pol=np.array([-1.055*s_,1.80,.77 if s_>0 else .89]); u=nrm(pol-pal); v=np.array([0,1.,0])-u*u[:,1:2]; v=nrm(v)
        A=np.zeros((x.N,4,4)); A[:,3,3]=1; A[:,:3,1]=v; A[:,:3,2]=u; A[:,:3,0]=np.cross(v,u); A[:,:3,3]=pal
        x.nova(cil([0,-.062,0],[0,.062,0],.0155),BORR,A); x.nova(junta(tubo([[0,-.064*np.cos(t),.095*np.sin(t)] for t in np.linspace(0,np.pi,25)],.0042)),ACO,A); cabo(x,k,np.broadcast_to(pol,(x.N,3)),pal+u*.095); x.barra(l,pal,v,.0155)
@para('elevacao-lateral-polia')
def _(x): pegador_fixo(x,'Right',(-.475,.975,.10),eixo=(0,0,1),comp=.19,base=(-.11,0,0)); ik(x,'Right',x.osso('RightHand')+[.0,-.165,0],polo=(-.35,0,-.9))
@para('aducao-polia')
def _(x): pegador_fixo(x,'Left',(.85,1.16,.05),comp=.17,base=(.06,0,0))
@para('panturrilha-em-pe')
def _(x):
    for l,s_ in LR: x.nova(junta(cil([s_*.19,1.665,.205],[s_*.42,1.665,.205],.0155)),BORR,x.com(88)); x.nova(junta(cil([s_*.13,1.67,.12],[s_*.13,1.665,.205],.011),cil([s_*.12,1.665,.205],[s_*.2,1.665,.205],.011)),FERRO,x.com(88)); A=x.com(88); x.barra(l,np.einsum('nij,j->ni',A[:,:3,:3],[s_*.33,1.665,.205])+A[:,:3,3],(1,0,0),.0155)
@para('flexora-em-pe')
def _(x):
    for l,s_ in LR: pegador_fixo(x,l,(s_*.275,1.2,.345),comp=.17,base=(-s_*.1,-.0,-.02))
    x.afasta(91,('LeftLeg','LeftFoot'),.047)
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
@para('rosca-barra-w')
def _(x):
    """a barra era reta; agora é a barra W, e cada mão segura na parte inclinada dela"""
    m=[(0,.022),(.045,.016),(.10,-.012),(.155,-.022),(.175,-.015),(.27,.030),(.292,.034),(.33,.012),(.365,0),(.40,0),(.45,0)]; P=np.array([(-a,h,0) for a,h in m[:0:-1]]+[(a,h,0) for a,h in m],float); t=np.arange(len(P)); 
    from scipy.interpolate import PchipInterpolator as Pc
    u=np.linspace(0,len(P)-1,150); C=np.stack([Pc(t,P[:,i])(u) for i in range(3)],1)
    f=nrm(sum(x.osso(l+'Hand')-x.osso(l+'ForeArm') for l,_s in LR)*[0,1,1]); X_=np.broadcast_to([1.,0,0],f.shape); h=np.cross(f,X_); c=x.centro(88); A=np.tile(np.eye(4),(x.N,1,1)); A[:,:3,0]=X_; A[:,:3,1]=h; A[:,:3,2]=np.cross(X_,h); A[:,:3,3]=c; A[:,0,3]=0
    x.nova(tubo(C,.0138),x.M[88]['mat'],A); x.some(88)
    for l,s_ in LR:
        g=np.array([s_*.2225,.0075,0]); d=nrm(np.array([.095*s_,.045,0])); x.barra(l,A[:,:3,3]+np.einsum('nij,j->ni',A[:,:3,:3],g),np.einsum('nij,j->ni',A[:,:3,:3],d),.0138)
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
    P=x.P(90); o=(P.max(0)+P.min(0))/2;      # o braço deita no apoio de 45 graus, como na barra (antes só a ponta do cotovelo encostava na quina)
    x.c['meshes'][90]['pos']=[round(float(v),5) for v in ((P-o)*[.62,1,1]+o).ravel()]
    c=x.centro(90)[0]; x.move([90],np.array([.17,.915,.129])-c); x.some(91,92); x.nova(cil([.045,-.02,.17],[.045,.835,.17],.030),FERRO); x.nova(cil([-.12,.0,.17],[.12,.0,.17],.024),FERRO); coxa(x,'Right',.10)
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
DESCE,FORA_=.020,.130      # a pegada da faixa fica por baixo da palma: sem isso o punho subia e o antebraço saía da linha do braço
@para('elevacao-lateral-faixa')
def _(x):
    x.aj['th']=20.; x.aj['punho']=-6
    for l,s_ in LR: estica(x,l,7,'cam')
    for l,s_ in LR:      # a faixa chega até dentro da mão, com uma pegada
        k=min((k for k in range(88,len(x.M)) if x.Q[0]['ap'][k] and x.M[k]['mat']['cor'] in('c8ff3d','9be22d') and np.sign(x.centro(k)[0,0])==s_),key=lambda k:-np.ptp(x.W(k)[:,1])); h=x.osso(l+'Hand'); fa=x.osso(l+'ForeArm'); f_=nrm(h-fa); bx=np.cross(np.broadcast_to([0,0,1.],f_.shape),f_)*s_; bx=nrm(bx)*-1; pal=h+f_*FORA_+bx*DESCE; p=x.pontas(k,h); q=x.pontas(k,h-[0,2,0]); u=nrm(q-pal); v=np.broadcast_to([0,0,1.],u.shape); v=nrm(v-u*(v*u).sum(1)[:,None]); mt=x.M[k]['mat']; r=float(np.sort(np.ptp(x.P(k),0))[:2].mean()/2)*np.linalg.norm(x.A(k)[0,:3,0])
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
        c=x.centro(k)[0]; x.some(k); x.nova(cil([c[0]-s_*.058,c[1],c[2]],[c[0]+s_*.102,c[1],c[2]],.0145),BORR); x.barra(l,c,(1,0,0),.0145); x.aj.setdefault('palma',{})[l]=(0.,.97,.25); e[s_]=c+[s_*.102,0,0]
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
    sup='sup' in x.slug; x.aj['cot']=(.25,-.85,.3) if sup else (.65,-.7,.1); x.move([88,89,90],(0,-.12,.30)); q=x.osso('Hips')[:,1]; p=(q-q.min())/np.ptp(q); gr=np.radians(-5.9*(1-p)-(2.6 if sup else 1.2)*p); o=np.array([0,.05,.97])
    for n,Q_ in enumerate(x.Q):
        a=-gr[n]*-1; c,s_=np.cos(a),np.sin(a); R=np.array([[1,0,0],[0,c,-s_],[0,s_,c]]); D=np.eye(4); D[:3,:3]=R; D[:3,3]=o-R@o
        for i in range(len(x.nm)): M=np.array(Q_['ossos'][i],float).reshape(4,4).T; Q_['ossos'][i]=[float(v) for v in (D@M).T.ravel()]
        for k in range(4): M=np.array(Q_['ap'][k],float).reshape(4,4).T; Q_['ap'][k]=[float(v) for v in (D@M).T.ravel()]      # olhos
    for l,s_ in LR: x.barra(l,(s_*(.23 if sup else .36),.880 if sup else .868,-.07),(1,0,0),.016)
@para('agachamento-pendular')
def _(x): x.some(109)      # friso do encosto que saía voando
@para('swing-kettlebell')
def _(x):
    # mãos por cima da alça, lado a lado; na volta o kettlebell passa entre os joelhos sem levar os antebraços para dentro das coxas
    k=89; P=x.P(k); A=x.A(k); topo=np.array([0,P[:,1].max()-.016,(P[:,2].max()+P[:,2].min())/2]); c=np.einsum('nij,j->ni',A[:,:3,:3],topo)+A[:,:3,3]; e=.03; d=e*np.log1p(np.exp((.135-c[:,2])/e))
    for j in (88,89,90,91,92): x.move([j],np.stack([0*d,-.32*d,d],1))
    A=x.A(k); c=np.einsum('nij,j->ni',A[:,:3,:3],topo)+A[:,:3,3]; S=(x.osso('LeftArm')+x.osso('RightArm'))/2; dx=np.abs(x.osso('LeftArm')[:,0]-S[:,0])-.043; v=(c-S)*[0,1,1]; L=np.linalg.norm(v,axis=1); q=np.minimum(1.25,np.sqrt(np.maximum(.01,.625**2-dx**2))/L)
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
def _(x): planta(x,alto=.22 if x.slug=='burpee' else .04)
@para('maior-alongamento','postura-crianca')
def _(x): planta(x,tronco=True)
COT_PONTE=.25
@para('ponte-gluteo','ponte-unilateral')
def _(x):      # palmas no chão ao lado do quadril e cotovelo encostado, sem afundar
    for l,s_ in LR: h=x.osso(l+'Hand'); f=nrm((x.osso(l+'HandMiddle1')-h)*[1,0,1]); x.poe(l,P=(h+f*.08)*[1,0,1]+[0,.005,0],f=f,m=(0,-1,0),curva=10.,cot=(s_*.85,COT_PONTE,0))
@para('gluteo-coice-solo','abdominal-reverso')
def _(x): planta(x,gira_=False)
@para('prancha-lateral')
def _(x): prancha_lado(x)
@para('elevacao-pernas-banco')
def _(x):      # as mãos seguram a borda do banco, ao lado da cabeça
    for l,s_ in LR: x.barra(l,(s_*.112,.349,-.50),(0,0,1),.040)
    x.aj['palma']={l:(-s_*.95,-.30,0.) for l,s_ in LR}
@para('agachamento-goblet')
def _(x):      # palmas nas laterais da bola do kettlebell, dedos abraçando a curva
    e=nrm(x.osso('Neck')-x.osso('Hips')); fr=np.cross(nrm(x.osso('LeftArm')-x.osso('RightArm')),e); x.move([k for k in x.junto_de(88,.02) if k>=88],e*.125+fr*.012)      # peso no alto do peito, cotovelos para baixo (o app deixava na barriga)
    x.aj.pop('maos',None); P=x.W(88); C=x.centro(88); r=float(np.ptp(P[:,0])/2)
    for l,s_ in LR: d=nrm(np.array([s_*.93,.34,-.10])); f=np.array([-s_*.10,.42,.9]); f=nrm(f-d*(f@d)); B=np.broadcast_to; x.poe(l,P=C+d*r,f=B(f,C.shape).copy(),m=B(-d,C.shape).copy(),curva=None,cot=(s_*.45,-1.,-.05),bar=(C,B(np.cross(d,f),C.shape).copy(),r))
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
    if x.slug in('crossover-polia-baixa','crossover-polia-media'):      # nas mãos cruzadas o app tremia (5 cm de um quadro para o outro): só o começo de cada trecho é corte
        t=[q['t'] for q in x.Q]; T=sorted({0,x.N}|{int(np.searchsorted(t,z[1]-1e-3)) for z in x.c['S'] if t[0]<z[1]<t[-1]})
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
        S_=x.osso(l+'Arm'); al=(np.linalg.norm(x.osso(l+'ForeArm')-S_,axis=1)+np.linalg.norm(x.osso(l+'Hand')-x.osso(l+'ForeArm'),axis=1))*.995+.108; dc=np.linalg.norm(C-S_,axis=1); C=S_+(C-S_)*np.minimum(1,al/dc)[:,None]      # o pegador nunca fica além do alcance do braço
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
GIRO={'supino-maquina':-28,'supino-inclinado-maquina':28,'supino-declinado-maquina':-28,'afundo-smith':-20,'avanco-reverso-barra':-20,'bom-dia':-28,'desenvolvimento-barra-sentado':-30,'desenvolvimento-smith':-30,'desenvolvimento-militar':-30,'hip-thrust-barra':-50,'hip-thrust-smith':-48,'push-press':-24,'remada-smith':-20,'supino-barra':-20,'supino-declinado-barra':-20,'supino-inclinado-barra':20,'supino-inclinado-smith':-25,'supino-smith':-25,'pulldown-maquina':44}
GIRO2={'remada-alta-cabo':25,'remada-invertida-supinada':-30,'remada-invertida':-30}      # giro a mais, depois do que já vem na câmera do app
GIRO3={'triceps-corda':25,'triceps-pegada-v':25,'triceps-pulley-barra':25,'triceps-pulley-supinado':25,'gluteo-coice-polia-banco':25}      # giro só fora da execução (abertura, posicionamento, atenção e final), com passagem suave de 0,9 s: a torre escondia as mãos
def gira_fora(x,graus,pas=.9):
    ex=[z for z in x.c['S'] if z[0]=='exec']
    if not ex: return
    a,b=ex[0][1],ex[-1][2]; t=np.array([q['t'] for q in x.Q]); w=np.clip(np.maximum((a+pas-t)/pas,(t-b+pas)/pas),0,1); w=w*w*(3-2*w); m=x.osso('Spine').mean(0)
    for n,q in enumerate(x.Q):
        if w[n]<=0: continue
        g=np.radians(graus*w[n]); R=np.array([[np.cos(g),0,np.sin(g)],[0,1,0],[-np.sin(g),0,np.cos(g)]]); M=np.array(q['cam']['m'],float).reshape(4,4).T; M[:3,:3]=R@M[:3,:3]; M[:3,3]=R@(M[:3,3]-m)+m; q['cam']['m']=[float(v) for v in M.T.ravel()]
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
# corpo deitado ou sentado que ficava no ar: altura do osso do quadril -> quanto desce (m); quanto as costas descem a mais que o quadril; mãos no chão?
ASSENTA={'abdominal-reverso':([0,1],[.065,.065],0,False),'russian-twist':([0,1],[.033,.033],0,False),'abdominal-crunch':([.130,.154],[.012,.035],.027,False),**{s:([.183,.187,.297,.324],[.066,.065,.036,.037],0,True) for s in('ponte-gluteo','ponte-unilateral')}}
def assenta(x,h,d,costas,maos):
    """o corpo desce até encostar no chão; os pés (e as mãos, quando apoiadas) continuam onde estavam"""
    hy=x.osso('Hips')[:,1]; d=np.interp(hy,h,d); F={l:x.osso(l+'Foot').copy() for l,_ in LR if x.osso(l+'Foot')[:,1].max()<.12}; K0={l:x.osso(l+'Leg')-(x.osso(l+'UpLeg')+x.osso(l+'Foot'))/2 for l in F}; G={l:x.osso(l+'Hand').copy() for l,_ in LR}; H,S=x.osso('Hips'),x.osso('Spine2'); cam=float(d.max()+d.min())/2 if not F else 0.
    P0=[{i:list(q['ossos'][i]) for i,n in enumerate(x.nm) if 'Foot' in n or 'Toe' in n} for q in x.Q]; v=nrm(np.median((S-H)*[1,0,1],0)); L_=float(np.linalg.norm(np.median((S-H)*[1,0,1],0))); th=-np.arcsin(costas/L_) if costas else 0.; ax=np.cross(v,[0,1.,0]); R=rot_(ax,th)
    for n,q in enumerate(x.Q):
        q['cam']['m'][13]-=cam; D=np.eye(4); D[:3,:3]=R; D[:3,3]=H[n]-R@H[n]-[0,d[n],0]; q['ossos']=[[float(t) for t in (D@np.array(o,float).reshape(4,4).T).T.ravel()] for o in q['ossos']]
        for k in range(4):
            if q['ap'][k]: q['ap'][k]=[round(float(t),6) for t in (D@np.array(q['ap'][k],float).reshape(4,4).T).T.ravel()]
    for l,W in F.items():
        ik_perna(x,l,W,K0[l])
        for q,O in zip(x.Q,P0):
            for i,o in O.items():
                if x.nm[i].startswith((l+'Foot',l+'Toe')): q['ossos'][i]=o
    if maos:      # cotovelo aberto para o lado, encostado no chão
        la=nrm(x.osso('LeftArm')-x.osso('RightArm'))
        for l,s_ in LR: ik(x,l,G[l]+nrm((x.osso(l+'Arm')-G[l])*[1,0,1])*-.068,polo=la*s_+np.array([0,1.,0])*np.interp(d,[.037,.065],[2.2,.1])[:,None])
def ao_chao(x):
    """costas no chão: o app deixava o corpo de 2 a 7 cm no ar. Desce corpo e câmera juntos, para as marcas da tela continuarem no lugar"""
    if x.slug=='dead-bug': d=np.full(x.N,.067)
    elif x.slug=='bicicleta-solo': d=np.full(x.N,.013)
    elif x.slug=='v-up': d=np.interp(x.osso('Spine2')[:,1]-x.osso('Hips')[:,1],[-.061,-.050,-.031,-.012,.02],[.066,.061,.042,.022,.022])
    elif x.slug in ASSENTA: return assenta(x,*ASSENTA[x.slug])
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
    p=paradas(x); c={k:x.centro(k)[0,0] for k in p}
    for s_ in(1,-1): x.move([k for k in p if c[k]*s_>.05],(s_*.20,0,.25))
    x.move([k for k in(100,101,137,138)],(0,-.42,0))
    for k,l,s_ in((162,'Left',1),(163,'Right',-1)): reancora(x,k,x.osso(l+'Hand'),np.array([s_*.20,-.42,.25]))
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
    x.aj['th']=10.; pol=x.pontas(130,np.broadcast_to([.12,1.75,-.65],(x.N,3)))[0]; r0=x.centro(125); pals={}; dirs={}
    for l,s_ in LR:
        S,E,W=(x.osso(l+b) for b in('Arm','ForeArm','Hand')); a,f=nrm(E-S),nrm(W-E); fl=np.arccos(np.clip((a*f).sum(1),-1,1)); alvo=np.radians(14)+(np.clip(fl,np.radians(20),None)-np.radians(20))*np.radians(100)/(np.radians(118)-np.radians(20))
        X_=np.array([1.,0,0]); tr=nrm(np.cross(a,X_)); tr=tr*np.where(tr[:,2:3]>0,-1.,1.); lado=np.array([s_*.03,0,0]); d=nrm(a*np.cos(alvo)[:,None]+tr*np.sin(alvo)[:,None]+lado); L=np.linalg.norm(W-E,axis=1); W1=E+d*L[:,None]
        # a mão gira junto com o antebraço, no plano de lado
        an=np.arctan2(np.cross(f,d)@X_,(f*d).sum(1)-(f@X_)*(d@X_)); an=np.where(an>.2,an-2*np.pi,an); c,sn=np.cos(an),np.sin(an); R=np.zeros((x.N,3,3)); R[:,0,0]=1; R[:,1,1]=c; R[:,1,2]=-sn; R[:,2,1]=sn; R[:,2,2]=c
        ik(x,l,W1,polo=(E-S),R=R); pals[l]=W1+d*.104; dirs[l]=d
    M=(pals['Left']+pals['Right'])/2; u=nrm(pol-M); an=M+u*.21; x.move([125],an-r0); cabo(x,130,np.broadcast_to(pol,an.shape),an); mt=x.M[126]['mat']; x.some(126,128)      # palmas de frente uma para a outra; a corda entra por baixo da mão e a bola fica em cima
    for l,s_,b in(('Left',1,127),('Right',-1,129)):
        d=dirs[l]; k=-u+np.array([s_*.45,.75,0]); v=nrm(k-d*(k*d).sum(1)[:,None]); a_,z_=pals[l]-v*.07,pals[l]+v*.058; t=np.linspace(0,1,14)[:,None]; G=[]
        for n in range(x.N): p0,p3=an[n],a_[n]; p1=p0+(p3-p0)*.35; p2=p3-v[n]*.10; bz=(1-t)**3*p0+3*(1-t)**2*t*p1+3*(1-t)*t**2*p2+t**3*p3; G.append(tubo(np.concatenate([bz,[pals[l][n],z_[n]]]),.0125,12))
        x.nova(G[0],mt,None,[g[0] for g in G]); x.move([b],z_+v*.004-x.centro(b)); x.barra(l,pals[l],v,.0125); x.aj.setdefault('palma',{})[l]=(-float(s_),0.,0.)
@para('pulldown-bracos-barra','pulldown-bracos-corda','pulldown-bracos-comparacao')
def _(x):      # braço quase esticado o tempo todo, com a leve dobra dos cotovelos para os lados
    x.aj['th']=25.; dois=bool(x.Q[0].get('corpos')); FR=np.array([0,0,.17]); x.move(paradas(x),FR)      # torre um passo à frente: com o braço esticado, a barra não bate nela
    for kc in((0,1) if dois else (None,)):
        corda_=x.slug.endswith('corda') or kc==1; H=(x.osso('LeftHand',kc)+x.osso('RightHand',kc))/2; D=[]
        for l,s_ in LR:
            S,E,W=(x.osso(l+b,kc) for b in('Arm','ForeArm','Hand')); L=np.linalg.norm(E-S,axis=1)+np.linalg.norm(W-E,axis=1); v=W-S; d=np.linalg.norm(v,axis=1); al=np.maximum(d,L*(.980 if corda_ else .985)); D.append(v*(al/d-1)[:,None])
        dm=((D[0]+D[1])/2)*[0,1,1]; X_=nrm((x.osso('LeftArm',kc)-x.osso('RightArm',kc)).mean(0)); W={l:x.osso(l+'Hand',kc)+dm for l,_s in LR}; po=lambda s_:X_*s_*.9+np.array([0,-.25,-.35])
        cb=[k for k in range(120,len(x.M)) if x.Q[0]['ap'][k] and x.M[k]['mat']['cor']=='17191c' and len(x.P(k))==40]; cb=min(cb,key=lambda k:np.linalg.norm(x.pontas(k,H)-H,axis=1).mean()); p=x.pontas(cb,H); far=x.pontas(cb,p+(x.centro(cb)-p)*4).mean(0)+FR
        if corda_:      # as mãos nunca se cruzam (no app a corda dava meia volta no meio do caminho) e as palmas ficam uma de frente para a outra
            m=(W['Left']+W['Right'])/2; h=((W['Left']-W['Right'])*X_).sum(1)/2; h=.115+.03*np.log1p(np.exp((h-.115)/.03)); pals={}
            for l,s_ in LR: Wn=m+X_*(s_*h)[:,None]; S1=x.osso(l+'Arm',kc); v1=Wn-S1; vx=(v1*X_).sum(1); vp=v1-X_*vx[:,None]; vp=vp+np.array([0,0,1.])*(.065*np.clip((x.osso('Hips',kc)[:,1]+.16-Wn[:,1])/.25,0,1))[:,None]; La1=np.linalg.norm(x.osso(l+'ForeArm',kc)-S1,axis=1)+np.linalg.norm(x.osso(l+'Hand',kc)-x.osso(l+'ForeArm',kc),axis=1); Wn=S1+X_*vx[:,None]+vp*(np.sqrt(np.maximum(.01,(.985*La1)**2-vx**2))/np.linalg.norm(vp,axis=1))[:,None]; fo0=nrm(x.osso(l+'Hand',kc)-x.osso(l+'ForeArm',kc)); ik(x,l,Wn,polo=po(s_),kc=kc); pals[l]=x.osso(l+'Hand',kc)+nrm(x.osso(l+'Hand',kc)-x.osso(l+'ForeArm',kc))*.108-X_*s_*.012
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
    S,E,W=(x.osso('Left'+b) for b in('Arm','ForeArm','Hand')); d=np.linalg.norm(W-S,axis=1); q=np.clip((.30-d)/.17,0,1); q=q*q*(3-2*q); dl=q[:,None]*np.array([.04,-.01,.15]); H=W; p=x.pontas(128,H); far=x.pontas(128,p+(x.centro(128)-p)*4); ik(x,'Left',W+dl); x.move([129,130],dl); cabo(x,128,np.broadcast_to(far.mean(0),p.shape),p+dl)
@para('abdominal-maquina')
def _(x):      # pegadores um palmo mais à frente: o cotovelo não fecha além do limite
    A=x.com(104); T=np.eye(4); T[:3,3]=(0,-.085,.175)
    for k in(104,105,106,107): x.move([k],(np.sign(x.centro(k)[0,0])*(.034 if k>105 else .085),0,0))      # alavancas por fora dos braços
    x.aj['cot']=(.10,-1.,-.15)
    A=x.com(104)
    for k,j in((106,104),(107,105)): B=x.com(j); x.poeA(k,B@T@np.linalg.inv(B)@x.A(k))
    for k in(106,107):      # pegador mais comprido para dentro: antes ele acabava no meio da mão fechada
        i=int(np.ptp(x.P(k),0).argmax()); A=x.A(k); sg=-np.sign((A[0,:3,i]@[1.,0,0])*x.centro(k)[0,0]); L=np.ptp(x.P(k),0)[i]; o=(x.P(k).max(0)+x.P(k).min(0))/2; E=np.eye(4); E[i,i]=1.4; E[i,3]=o[i]*(1-1.4)+sg*.2*L; x.poeA(k,A@E)
    for l,k in(('Left',106),('Right',107)): x.barra(l,x.centro(k)+nrm(x.osso(l+'Arm')-x.osso({'Left':'Right','Right':'Left'}[l]+'Arm'))*.028,(x.osso('LeftArm')-x.osso('RightArm')),.0175)      # a mão vai junto com o pegador
@para('puxada-nuca')
def _(x):      # quando a barra desce atrás, a cabeça vai um pouco à frente e libera o cabo
    y=x.osso('LeftHand')[:,1]; q=np.clip((1.52-y)/.34,0,1); q=q*q*(3-2*q); cabeca(x,np.radians(17)*q)
# ---- braço de apoio de quem está deitado de lado ----
TRONCO=('Spine','Spine1','Spine2','Neck','Head','HeadTop_End','LeftEye','RightEye')
def dobra(x,base,nomes,ang,eixo=(0,0,1.)):
    """gira os ossos nomes em volta da junta base (ang em rad, número ou por quadro)"""
    o=x.osso(base).copy(); ang=np.broadcast_to(np.asarray(ang,float),(x.N,)); e=nrm(np.array(eixo,float)); ii=[i for i,n_ in enumerate(x.nm) if nomes(n_)]
    for n,q in enumerate(x.Q):
        R=rot_(e,ang[n]); D=np.eye(4); D[:3,:3]=R; D[:3,3]=o[n]-R@o[n]
        for i in ii: q['ossos'][i]=[float(t) for t in (D@np.array(q['ossos'][i],float).reshape(4,4).T).T.ravel()]
def coluna(x,ang):
    """inclina o tronco de lado, um terço em cada vértebra do boneco; cabeça e braços vão junto"""
    ns=[n for n in x.nm if n in TRONCO or n.startswith(('LeftShoulder','LeftArm','LeftForeArm','LeftHand','RightShoulder','RightArm','RightForeArm','RightHand'))]
    for i,b in enumerate(('Spine','Spine1','Spine2')): dobra(x,b,lambda n,i=i:n in ns and n not in('Spine','Spine1')[:i],np.asarray(ang,float)/3)
def prancha_lado(x):
    """o cotovelo de apoio fica plantado embaixo do ombro o tempo todo: quando o quadril desce, o ombro continua em cima do cotovelo e quem cede é a cintura (antes o corpo descia inteiro e o cotovelo escorregava 20 cm para fora)"""
    A=x.osso('LeftArm').copy(); S1=x.osso('Spine1'); W=x.osso('RightHand').copy(); alto=float(np.percentile(A[:,1],98)); alto=max(alto,.318)-.009; r=np.linalg.norm((A-S1)[:,:2],axis=1); a0=np.arctan2(A[:,1]-S1[:,1],A[:,0]-S1[:,0]); f=np.arcsin(np.clip((alto-S1[:,1])/r,-.9,.9))-a0
    for _ in range(3):
        coluna(x,f); f=np.arcsin(np.clip((alto-x.osso('LeftArm')[:,1])/r,-.5,.5))
    ang=np.arctan2(*(x.osso('Neck')-x.osso('Spine2'))[:,[1,0]].T); fa=ang-np.median(ang[A[:,1]>alto-.02]) if (A[:,1]>alto-.02).any() else 0*ang
    dobra(x,'Neck',lambda n:n in('Neck','Head','HeadTop_End','LeftEye','RightEye'),-fa*.6)
    A=x.osso('LeftArm'); E=np.array([float(np.median(A[:,0])),.041,float(np.median(A[:,2]))]); H=E+np.array([.0,-.010,.268]); ik(x,'Left',np.broadcast_to(H,(x.N,3)).copy(),E-A); u=np.clip(np.abs(fa)/.30,0,1); W[:,1]-=.034*u; W[:,2]+=.012*u; ik(x,'Right',W,R=np.tile(np.eye(3),(x.N,1,1)))
    x.poe('Left',P=np.broadcast_to(H+np.array([0,0,.08]),(x.N,3))*[1,0,1]+[0,.005,0],f=(0,0,1),m=(0,-1,0),curva=10.,cot=E-A)
TOPO_COXA=.755
def travesseiro(x,piso,desce,cab,dw=(.035,.055),punho=.085,cot_=.075):
    """deitado de lado: o quadril encosta (flutuava 7 cm), o ombro de baixo apoia em cima do colchonete em vez de afundar nele, e a cabeça descansa na mão, com o cotovelo no chão à frente do rosto"""
    mv=[k for k in range(len(x.M)) if x.Q[0]['ap'][k] and (k<4 or np.ptp(x.A(k),0).max()>1e-3)]; x.move(mv,(0,-desce,0))
    for q in x.Q:
        for o in q['ossos']: o[13]-=desce
    W=x.osso('RightHand').copy(); S1,A=x.osso('Spine1'),x.osso('LeftArm'); f=float(np.arcsin(np.clip((piso+.072-A[:,1].mean())/np.linalg.norm((A-S1).mean(0)[:2]),-.5,.5))); M0=[np.array(q['ossos'][x.nm.index('RightArm')],float).reshape(4,4).T for q in x.Q]
    coluna(x,f)
    if x.slug=='elevacao-lateral-deitado':      # o halter gira junto com o tronco
        for k in halteres(x)['Right']:
            B=x.A(k)
            for n in range(x.N): B[n]=np.array(x.Q[n]['ossos'][x.nm.index('RightArm')],float).reshape(4,4).T@np.linalg.inv(M0[n])@B[n]
            x.poeA(k,B)
        g=halteres(x)['Right']; S,H=x.osso('RightArm'),x.osso('RightHand'); L_=sum(np.linalg.norm(x.osso(a)-x.osso(b),axis=1) for a,b in(('RightArm','RightForeArm'),('RightForeArm','RightHand')))*.997; v=nrm(H-S); o_=np.mean([x.centro(k) for k in g],0)[:,1]-H[:,1]; y=S[:,1]+L_*v[:,1]+o_; m=TOPO_COXA; alvo=m+.03*np.log1p(np.exp(np.clip((y-m)/.03,-40,40)))      # embaixo, o braço chega esticado e o halter para logo acima da coxa
        th=np.arcsin(np.clip((alvo-o_-S[:,1])/L_,-1,1))-np.arcsin(v[:,1]); hz=nrm(v*[1,0,1]); ax=np.cross(hz,[0,1.,0]); D=np.tile(np.eye(4),(x.N,1,1)); br=[k for k,n in enumerate(x.nm) if n.startswith(('RightArm','RightForeArm','RightHand'))]
        for n in range(x.N): R=rot_(ax[n],th[n]); D[n,:3,:3]=R; D[n,:3,3]=S[n]-R@S[n]
        for q,T in zip(x.Q,D):
            for k in br: q['ossos'][k]=[float(u) for u in (T@np.array(q['ossos'][k],float).reshape(4,4).T).T.ravel()]
        for k in g: x.poeA(k,D@x.A(k))
        x.move(g,estica(x,'Right',8,'cam'))
    else: ik(x,'Right',W,R=np.tile(np.eye(3),(x.N,1,1)))
    dobra(x,'Neck',lambda n:n in('Neck','Head','HeadTop_End','LeftEye','RightEye'),-f*.6-cab*.5); dobra(x,'Head',lambda n:n in('Head','HeadTop_End','LeftEye','RightEye'),-f*.4-cab*.5)
    A=x.osso('LeftArm'); H=x.osso('Head'); E=A+.268*nrm(np.array([.78,0,.62]))*[1,0,1]; E[:,1]=piso+cot_; Wl=H+np.array([dw[0],0,dw[1]]); Wl[:,1]=piso+punho; ik(x,'Left',Wl,E-A); x.poe('Left',P=Wl+np.array([.035,.012,-.075]),f=(.38,.16,-.91),m=(.10,.98,.10),curva=22.,cot=tuple(nrm((E-(A+Wl)/2)[0])))
@para('abducao-deitado')
def _(x): travesseiro(x,.003,.060,.20,(.035,.050),.085,.060)
@para('elevacao-lateral-deitado')
def _(x):
    ks=paradas(x); b=(88,89,90,91,116,117,118); m=x.W(88)[:,0]; c0=(m.min()+m.max())/2; e=1.15
    for k in ks:      # banco 20 cm mais comprido, também embaixo da cabeça
        cx=x.centro(k)[0,0]
        if k in(88,89,90,91):
            P=x.P(k); j=int(np.ptp(P,0).argmax()); f_=np.ones(3); f_[j]=e; o=(P.max(0)+P.min(0))/2; x.c['meshes'][k]['pos']=[round(float(v),5) for v in ((P-o)*f_+o).ravel()]
        else: x.move([k],(np.sign(cx-c0)*(e-1)*.65 if abs(cx-c0)>.3 else 0,0,0))
    x.move(ks,(1.17-(c0+.65*e),0,0)); travesseiro(x,.323,.05,.33,(.055,-.045),.098,.078)
# ---- técnica das elevações: braço quase esticado, cotovelo na altura da mão ou acima dela ----
def para_longe(x,l):
    """direção da câmera para o cotovelo: a dobra leve do cotovelo fica no sentido da profundidade e o braço aparece reto na tela durante o movimento inteiro"""
    c=np.array([q['cam']['m'][12:15] for q in x.Q],float); v=nrm(x.osso(l+'Arm')-c); v[:,1]*=.8; return nrm(v)
def estica(x,l,graus,polo,kc=None):
    """abre o cotovelo do lado l até 'graus' de dobra sem mudar a direção ombro-mão; o cotovelo aponta para polo. Devolve quanto a mão andou"""
    if isinstance(polo,str): polo=para_longe(x,l)
    S,E,W=(x.osso(l+b,kc) for b in('Arm','ForeArm','Hand')); La,Lf=np.linalg.norm(E-S,axis=1),np.linalg.norm(W-E,axis=1); d=np.sqrt(La**2+Lf**2+2*La*Lf*np.cos(np.radians(graus))); v=W-S; return ik(x,l,S+nrm(v)*d[:,None],polo=polo,kc=kc)
def segue_cabo(x,k,perto,dl):
    """a ponta do cabo que está na mão acompanha a mão"""
    P=x.P(k); A=x.A(k); lo,hi=P[:,1].min(),P[:,1].max(); a,b=(A[:,:3,3]+A[:,:3,1]*t for t in(lo,hi)); tr=np.linalg.norm(a-perto,axis=1).mean()>np.linalg.norm(b-perto,axis=1).mean()
    if tr: b=b+dl
    else: a=a+dl
    v=b-a; L=np.linalg.norm(v,axis=1); u=v/L[:,None]; r=np.cross(u,[0,0,1.]); r=nrm(np.where(np.linalg.norm(r,axis=1)[:,None]>.2,r,np.cross(u,[1.,0,0]))); B=np.tile(np.eye(4),(x.N,1,1)); B[:,:3,0]=r; B[:,:3,1]=u*(L/(hi-lo))[:,None]; B[:,:3,2]=np.cross(r,u); B[:,:3,3]=a-B[:,:3,1]*lo; x.poeA(k,B)
def _est(lados,graus,polo,dl_=None):
    """exercício de polia com estribo: abre o cotovelo e leva o puxador para o meio da palma"""
    def f(x):
        x.aj['th']=20.; T=[]
        for l,s_ in LR:
            if l not in lados: continue
            W=x.osso(l+'Hand'); g=[k for k in range(86,len(x.M)) if x.Q[0]['ap'][k] and x.M[k]['mat']['cor'] in('dfe3e7','202227') and np.ptp(x.A(k)[:,:3,3],0).max()>.02 and np.linalg.norm(x.A(k)[:,:3,3]-W,axis=1).max()<.2]; o=x.osso({'Left':'Right','Right':'Left'}[l]+'Hand'); g=[k for k in g if np.linalg.norm(x.A(k)[:,:3,3]-W,axis=1).mean()<np.linalg.norm(x.A(k)[:,:3,3]-o,axis=1).mean()]; C=x.A(g[0])[:,:3,3].copy()
            cb=[k for k in range(86,len(x.M)) if x.Q[0]['ap'][k] and x.M[k]['mat']['cor'] in('17191c','c8ff3d') and abs(np.ptp(x.P(k),0)[1]-1)<.01 and np.ptp(x.P(k),0)[0]<.03]; ds={}
            for k in cb: A=x.A(k); ds[k]=min(np.linalg.norm(A[:,:3,3]+A[:,:3,1]*t-C,axis=1).max() for t in(-.5,.5))
            T.append((l,s_,W,g,C,min(ds,key=ds.get)))
        for l,s_,W,g,C,cb in T:
            (ik(x,l,x.osso(l+'Hand')+dl_(x,l)) if dl_ else estica(x,l,graus,polo if isinstance(polo,str) else np.array(polo)*[s_,1,1])); W1=x.osso(l+'Hand'); C1=W1+nrm(W1-x.osso(l+'ForeArm'))*.108; dl=C1-C; x.move(g,dl); segue_cabo(x,cb,C,dl)
    return f
def _elp(x,f=_est(('Left',),7,'cam')):      # em cima: ombro, cotovelo e punho na mesma linha, mão na altura do ombro
    S,W=x.osso('LeftArm'),x.osso('LeftHand'); w=np.clip((W[:,1]-S[:,1]+.34)/.30,0,1); w=w*w*(3-2*w); b=np.clip((S[:,1]-.25-W[:,1])/.25,0,1); b=b*b*(3-2*b); ik(x,'Left',W+np.array([0,.055,0])*w[:,None]+np.array([.01,.02,.055])*b[:,None]); f(x)      # embaixo, a mão passa pela frente da coxa
ANTES['elevacao-lateral-polia']=_elp
ANTES['crossover-polia-baixa']=_est(('Left','Right'),28,(.9,-.15,-.4))
ANTES['crossover-polia-media']=ANTES['crossover-alturas']=_est(('Left','Right'),26,(.85,.25,-.45))
def _halt(graus,polo):
    def f(x):
        x.aj['th']=20.; g=halteres(x)
        for l,s_ in LR: x.move(g[l],estica(x,l,graus,polo if isinstance(polo,str) else np.array(polo)*[s_,1,1]))
    return f
para('elevacao-lateral')(_halt(7,'cam')); para('elevacao-lateral-apoiada')(_halt(10,(.2,.75,-.6)))
for s_ in('crucifixo-invertido','crucifixo-inverso-sentado'): para(s_)(_halt(11,(.4,.85,-.1)))
para('elevacao-frontal-halteres')(_halt(12,(.9,.15,-.3)))
def _ulat(x): x.aj['th']=20.; x.move(halteres(x)['Left'],estica(x,'Left',7,'cam'))
para('elevacao-lateral-unilateral')(_ulat)
# ---- alcance: a palma encaixa na barra sem encurtar o braço. A correção das mãos leva o punho para trás (a barra do app ficava em cima do punho); sem isto o cotovelo dobrava de 20 a 70 graus a mais ----
def _dist(La,Lf,g): return np.sqrt(La**2+Lf**2+2*La*Lf*np.cos(np.radians(g)))
def falta_(x,l,ext,flex):
    """quanto a mão precisa andar na linha do ombro: ext e flex = (dobra medida, dobra certa) com o braço mais aberto e mais fechado"""
    S,E,W=(x.osso(l+b) for b in('Arm','ForeArm','Hand')); La,Lf=np.linalg.norm(E-S,axis=1),np.linalg.norm(W-E,axis=1); v=W-S; d=np.linalg.norm(v,axis=1); lo,hi=np.percentile(d,1),np.percentile(d,99); w=np.clip((d-lo)/max(1e-6,hi-lo),0,1); w=w*w*(3-2*w); e=_dist(La,Lf,ext[1])-_dist(La,Lf,ext[0]); f=_dist(La,Lf,flex[1])-_dist(La,Lf,flex[0]); return v/d[:,None]*(f+(e-f)*w)[:,None]
def segura(x,l):
    """tudo o que a mão segura: a malha mais perto da palma e o que anda preso nela; e o cabo ligado a isso"""
    W=x.osso(l+'Hand'); p=W+nrm(W-x.osso(l+'ForeArm'))*.07; n=x.N//2; b=None
    for k in range(86,len(x.M)):
        if not x.Q[0]['ap'][k] or not x.M[k]['pos'] or x.M[k]['mat']['cor'] in('030304','17191c') or np.ptp(x.A(k)[:,:3,3],0).max()<.02: continue
        d=max(np.linalg.norm(x.W(k,q)-p[q],axis=1).min() for q in(0,n))
        if b is None or d<b[0]: b=(d,k)
    AP=[[np.array(a,float).reshape(4,4).T if a else None for a in q['ap']] for q in x.Q[::max(1,x.N//16)]]; g=[k for k in grupo(AP,b[1]) if k>=86]; o=x.centro(b[1]); cb=[]
    for k in range(86,len(x.M)):
        if k not in g and x.Q[0]['ap'][k] and x.M[k]['mat']['cor']=='17191c' and np.ptp(x.A(k)[:,:3,3],0).max()>.01:
            P=x.P(k); 
            if np.ptp(P,0).max()>.3 and np.sort(np.ptp(P,0))[1]<.05: cb.append(k)
    return g,o,cb
def objeto(ext,flex,lados=('Left','Right'),junto=True):
    def f(x):
        D={l:falta_(x,l,ext,flex) for l in lados}; H={l:segura(x,l) for l in lados}
        if junto: m=sum(D.values())/len(D); D={l:m for l in D}
        feito=set()
        for l in lados:
            g,o,cb=H[l]; x.move([k for k in g if k not in feito],D[l]); feito|=set(g)
            for k in cb:
                if k in feito: continue
                feito.add(k); segue_cabo(x,k,o,D[l])
    return f
def corpo_(ext,flex,junto=()):
    """mãos presas (paralelas, barra fixa, banco): quem anda é o corpo"""
    def f(x):
        d=-(falta_(x,'Left',ext,flex)+falta_(x,'Right',ext,flex))/2*[0,1,1]; W0={l:x.osso(l+'Hand') for l,_s in LR}
        for n,q in enumerate(x.Q):
            for o in q['ossos']:
                for i in range(3): o[12+i]=float(o[12+i]+d[n,i])
        x.move([k for k in range(4) if x.Q[0]['ap'][k]]+list(junto),d)
        for l,_s in LR: ik(x,l,W0[l])      # a mão continua onde estava
    return f
def braco_maq(d,ks=(105,106,107,108,94,95,96)):
    """máquina de empurrar ou puxar: a alavanca e a coluna dela ficam mais longe do banco"""
    return lambda x: x.move(ks,d)
AL={'puxada-nuca':objeto((40,14),(130,130)),'puxada-aberta':objeto((29,12),(120,120)),'puxada-bem-aberta':objeto((33,14),(106,106)),'puxada-supinada':objeto((32,12),(122,122)),'push-press':objeto((50,8),(153,140)),'supino-fechado':objeto((44,14),(125,125)),
 'desenvolvimento-halteres':objeto((38,14),(99,99),junto=False),'desenvolvimento-arnold':objeto((38,14),(103,103),junto=False),'remada-curvada-halteres':objeto((31,12),(88,88),junto=False),'rosca-alternada-sentado':objeto((30,14),(137,137),junto=False),'rosca-drag':objeto((55,20),(93,93)),
 'gravitron':corpo_((67,14),(141,122),(91,92)),'barra-fixa':corpo_((31,10),(113,113)),'barra-fixa-supinada':corpo_((37,12),(115,115)),'paralelas-peito':corpo_((79,22),(132,108)),'paralelas-triceps':corpo_((81,10),(142,112)),'mergulho-banco':corpo_((51,14),(117,96)),
 'supino-maquina':braco_maq((0,0,.070)),'supino-declinado-maquina':braco_maq((0,-.035,.108)),'supino-inclinado-maquina':braco_maq((0,.009,.022)),'remada-articulada-neutra':braco_maq((0,0,-.028)),'remada-articulada-pronada':braco_maq((0,0,-.021)),'desenvolvimento-maquina':braco_maq((0,.02,0)),'desenvolvimento-maquina-neutra':braco_maq((0,.02,0))}
AL['crucifixo-declinado']=objeto((8,22),(9,22),junto=False); AL['voador']=lambda x: [x.move([k],(np.sign(x.centro(k)[0,0])*-.018,0,-.014)) for k in(105,106,107,108)]
AL.update({'triceps-pulley-barra':objeto((20,10),(102,102)),'triceps-pulley-supinado':objeto((26,11),(102,102)),'triceps-testa':objeto((20,10),(108,108)),'triceps-testa-declinado':objeto((19,10),(108,108)),'triceps-testa-polia':objeto((20,10),(108,108)),'triceps-frances-unilateral':objeto((33,12),(133,133),lados=('Left',))})      # braço estendido de verdade no fim
for s_,f_ in AL.items(): ANTES[s_]=f_
ANTES['crucifixo-inclinado-polia']=_est(('Left','Right'),22,(0,0,0),dl_=lambda x,l:falta_(x,l,(23,22),(23,22)))
def _spm(x):
    _sp(x); _est(('Left','Right'),0,(0,0,0),dl_=lambda x,l:falta_(x,l,(78,14),(148,128)))(x)
ANTES['supino-polia']=_spm
def _fundo(alt,frente,base=None):
    """desenvolvimento com barra: embaixo a barra para na altura da clavícula, perto do corpo (antes descia até o meio do peito, longe do tronco)"""
    def f(x):
        if base: base(x)
        S=(x.osso('LeftArm')+x.osso('RightArm'))/2; W=(x.osso('LeftHand')+x.osso('RightHand'))/2; H=segura(x,'Left'); c=H[1]; h=c[:,1]-S[:,1]; lo,hi=np.percentile(h,1),np.percentile(h,99); w=np.clip((h-lo)/(hi-lo),0,1); w=1-np.clip(w/.75,0,1); w=w*w*(3-2*w); p=S+[0,alt,frente]; n=int(h.argmin()); d=(p[n]-c[n])*[0,1,1]
        x.move(H[0],w[:,None]*d)
    return f
for s_ in('desenvolvimento-militar','desenvolvimento-barra-sentado','desenvolvimento-smith'): ANTES[s_]=_fundo(.015,.175)
ANTES['push-press']=_fundo(.015,.165,AL['push-press'])
def frente(d):
    """barra embaixo passa pela frente da coxa, sem entrar nela"""
    def f(x):
        H=segura(x,'Left'); w=np.clip((x.osso('Hips')[:,1]+.06-H[1][:,1])/.16,0,1); w=w*w*(3-2*w); x.move(H[0],w[:,None]*np.array([0,0,d]))
    return f
ANTES['rosca-barra-w']=frente(.055); ANTES['terra-sumo']=frente(.018)
def rente(x):
    """barra acima da cabeça: no app ela subia por dentro do rosto. Agora passa rente a ele e só volta para cima da cabeça depois da testa"""
    H=segura(x,'Left'); r=H[1]-x.osso('Head'); d=np.maximum(0,np.interp(r[:,1],[-.09,-.05,0,.18,.22,.27,.33,.40,.46],[0,.19,.212,.218,.205,.16,.10,.045,0])-r[:,2])
    if x.fps>=8: m=max(1,int(round(.05*x.fps))); k=np.hanning(2*m+3)[1:-1]; d=np.convolve(np.pad(d,m,'edge'),k/k.sum(),'valid')
    x.move(H[0],np.stack([d*0,d*0,d],1))
for s_ in('desenvolvimento-militar','desenvolvimento-barra-sentado','push-press'): ANTES[s_]=(lambda f:lambda x:(f(x),rente(x)))(ANTES[s_])
def _arnold(x,f=objeto((38,14),(103,112),junto=False)):
    """o halter girava pelo lado de fora (a palma dava 250 graus para trás); agora gira por dentro, com as palmas uma de frente para a outra no meio do caminho"""
    f(x)
    for l,s_ in LR:
        g=halteres(x)[l]; k=max(g,key=lambda k:np.ptp(x.P(k),0).max()); hs=[k for k in g]; C=np.stack([x.centro(k) for k in hs]); j=int(np.linalg.norm(C-C.mean(0),axis=2).mean(1).argmax()); v=C[j]-C.mean(0); ph=np.unwrap(np.arctan2(v[:,0],v[:,2])); fim=ph[np.argmax(x.osso(l+'Hand')[:,1])]; ini=ph[np.abs(ph-fim).argmax()]; q=np.clip((ph-fim)/(ini-fim),0,1); a=-2*np.pi*np.sign(ini-fim)*q
        o=x.osso(l+'Hand'); e=nrm(o-x.osso(l+'ForeArm')); e=e*np.sign(e[:,1:2]); D=np.tile(np.eye(4),(x.N,1,1)); ix=[i for i,n in enumerate(x.nm) if n.startswith(l+'Hand')]
        for n in range(x.N):
            K=np.array([[0,-e[n,2],e[n,1]],[e[n,2],0,-e[n,0]],[-e[n,1],e[n,0],0]]); R=np.eye(3)+np.sin(a[n])*K+(1-np.cos(a[n]))*K@K; D[n,:3,:3]=R; D[n,:3,3]=o[n]-R@o[n]
            for i in ix: M=np.array(x.Q[n]['ossos'][i],float).reshape(4,4).T; x.Q[n]['ossos'][i]=[float(u) for u in (D[n]@M).T.ravel()]
        for k in g: x.poeA(k,D@x.A(k))
ANTES['desenvolvimento-arnold']=_arnold
def pelvica(x):
    """o rolo subia sozinho, 25 cm acima do quadril; agora ele fica sempre na dobra do quadril, preso a braços que giram num mancal atrás do banco"""
    h=x.osso('Hips'); w=np.clip((h[:,1]-.209)/(.547-.209),0,1); c=h+np.stack([-h[:,0],.232+(.187-.232)*w,.072+(.106-.072)*w],1); piv=np.array([0,.88,-.55]); k=159; A=x.A(k); A[:,:3,3]+=c-x.centro(k); x.poeA(k,A); x.some(160,161)
    v=c-piv; L=np.linalg.norm(v,axis=1); L0=float(np.median(L)); u=v/L[:,None]
    for l,s_ in LR:
        B=np.tile(np.eye(4),(x.N,1,1)); B[:,:3,1]=u*(L/L0)[:,None]; B[:,:3,2]=np.cross([1.,0,0],u); B[:,:3,3]=piv+[s_*.462,0,0]
        x.nova(junta(cil([0,-.05,0],[0,L0,0],.021),esf([0,L0,0],.026),esf([0,0,0],.034)),FERRO,B)
        G=np.tile(np.eye(4),(x.N,1,1)); G[:,:3,3]=c; x.nova(cil([s_*.24,0,0],[s_*.475,0,0],.0155),BORR,G); x.barra(l,c+[s_*.36,0,0],np.broadcast_to([1.,0,0],c.shape),.0155)
        x.nova(junta(cil([s_*.53,0,-.55],[s_*.53,.90,-.55],.030),cil([s_*.53,.88,-.55],[s_*.44,.88,-.55],.020),cil([s_*.53,.02,-.95],[s_*.53,.02,-.15],.026)),FERRO)
    x.nova(cil([-.53,.02,-.93],[.53,.02,-.93],.026),FERRO)
def almofada(x,k,r=.043,meio=.21):
    """rolo de espuma em volta da barra, na dobra do quadril (o texto manda usar e ele não aparecia)"""
    c=x.centro(k); A=np.tile(np.eye(4),(x.N,1,1)); A[:,:3,3]=c*[0,1,1]; x.nova(cil([-meio,0,0],[meio,0,0],r),PRETO,A)
def trechos(x):
    """só o começo de cada parte do vídeo conta como corte"""
    t=[q['t'] for q in x.Q]; return sorted({0,x.N}|{int(np.searchsorted(t,z[1]-1e-3)) for z in x.c['S'] if t[0]<z[1]<t[-1]})
def filhos(x,osso_):
    """índices do osso e de tudo o que pende dele"""
    if osso_ in('Spine','Spine1','Spine2'): f=[n for n in x.nm if n in('Spine','Spine1','Spine2','Neck','Head','HeadTop_End') or 'Shoulder' in n or 'Arm' in n or 'Hand' in n]; f=[n for n in f if not(osso_!='Spine' and n=='Spine') and not(osso_=='Spine2' and n=='Spine1')]
    elif osso_ in('Neck','Head'): f=[n for n in x.nm if n in(('Neck','Head','HeadTop_End') if osso_=='Neck' else ('Head','HeadTop_End'))]
    else: l='Left' if osso_.startswith('Left') else 'Right'; f=[n for n in x.nm if n in(l+'UpLeg',l+'Leg',l+'Foot',l+'ToeBase',l+'Toe_End')]
    return [i for i,n in enumerate(x.nm) if n in f]
def gira_em(x,osso_,eixo,rad,o=None):
    """gira o osso e o que pende dele em torno da própria junta: eixo (N,3) e rad (N) por quadro"""
    o=x.osso(osso_) if o is None else o; ix=filhos(x,osso_); e=nrm(np.broadcast_to(np.asarray(eixo,float),(x.N,3))); r=np.broadcast_to(rad,(x.N,)); R=np.zeros((x.N,3,3))
    for n in range(x.N):
        v=e[n]; K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); R[n]=np.eye(3)+np.sin(r[n])*K+(1-np.cos(r[n]))*K@K; D=np.eye(4); D[:3,:3]=R[n]; D[:3,3]=o[n]-R[n]@o[n]; O=x.Q[n]['ossos']
        for i in ix: O[i]=[float(v_) for v_ in (D@np.array(O[i],float).reshape(4,4).T).T.ravel()]
    return R
def _maior(x):
    """o app abria o braço com o tronco girando para o lado contrário (o ombro do braço que sobe descia até o chão) e a mão aparecia de um lugar em outro. Refeito: cotovelo por dentro do pé da frente, depois o tronco gira para o lado da perna da frente e o braço abre até o teto"""
    from scipy.spatial.transform import Rotation as Ro
    S,H=x.osso('LeftArm'),x.osso('LeftHand'); ur=np.clip((.55-S[:,1])/.36,0,1); ar=np.where(ur>.0,1.,np.clip((H[:,1]-.045)/.145,0,1)); ar=np.where((H[:,2]>.60)&(ur<=0),1.,ar)
    m=max(1,int(round(.66*x.fps))); k=np.hanning(2*m+3)[1:-1]; k/=k.sum(); T=trechos(x); q_=lambda v:np.concatenate([np.convolve(np.pad(v[a:z],m,'edge'),k,'valid') for a,z in zip(T[:-1],T[1:])]) if x.fps>=8 else v
    u,a=q_(ur),q_(ar); u=u*u*(3-2*u); a=np.maximum(a,np.minimum(1,u*6)); boa=(ur<=0)&(H[:,1]>.185); ref=int(np.where(boa)[0][len(np.where(boa)[0])//2]) if boa.any() else int(np.argmin(ur)); O0=[list(v) for v in x.Q[ref]['ossos']]
    for n in range(x.N):      # corpo parado na posição do alongamento enquanto o braço abre
        w=min(1.,max(ur[n]*12,float(H[n,2]>.60),u[n]*8))
        if w>0:
            for i in range(len(O0)):
                A,B=(np.array(v,float).reshape(4,4) for v in(x.Q[n]['ossos'][i],O0[i])); C=A*(1-w)+B*w; e=np.linalg.norm(B[:3,:3],axis=1); C[:3,:3]=nrm(C[:3,:3])*e[:,None]; x.Q[n]['ossos'][i]=[float(v) for v in C.ravel()]
    WR=x.osso('RightHand').copy(); P0=x.osso('LeftHand').copy()
    gira_em(x,'LeftUpLeg',(0,0,1.),np.radians(np.full(x.N,7.)))      # pé da frente mais para fora: cabe a mão do lado de dentro
    tr=nrm(x.osso('Neck')-x.osso('Spine')); lat=nrm(x.osso('LeftArm')-x.osso('RightArm')); RT=np.tile(np.eye(3),(x.N,1,1))
    for b in('Spine','Spine1','Spine2'): RT=gira_em(x,b,lat,np.radians(4.5)*a*(1-.75*u))@RT
    tr=nrm(x.osso('Neck')-x.osso('Spine')); 
    for b,g in(('Spine',14.),('Spine1',20.),('Spine2',22.)): RT=gira_em(x,b,tr,np.radians(-g)*u)@RT if _sinal(x,tr) else gira_em(x,b,tr,np.radians(g)*u)@RT
    ik(x,'Right',WR,np.array([-.55,-.1,-.8]),R=np.swapaxes(RT,1,2))
    S=x.osso('LeftArm'); L=np.linalg.norm(x.osso('LeftForeArm')-S,axis=1)+np.linalg.norm(x.osso('LeftHand')-x.osso('LeftForeArm'),axis=1); pa=np.array([.058,.075,.60]); base=P0*[0,1,1]+[.105,0,0]; base[:,1]=.045; base[:,2]=.50
    A=base*(1-a[:,None])+pa*a[:,None]; dirs=np.array([[-.25,-.62,.60],[.10,-.30,.95],[.62,.25,.72],[.42,.85,.25],[.22,.97,.0]]); cp=np.array([0,.3,.55,.8,1.]); dv=nrm(np.stack([np.interp(u,cp,dirs[:,i]) for i in range(3)],1)); f=np.interp(u,cp,[.86,.80,.90,.96,.985]); B=S+dv*(L*f)[:,None]; sob=np.clip(q_((u>.002).astype(float))*2,0,1); sob=sob*sob*(3-2*sob); w=np.clip(u/.22,0,1); w=(w*w*(3-2*w))[:,None]; W=A*(1-w)+B*w; W[:,1]=np.maximum(W[:,1],.075+.19*sob*(1-w[:,0])+.10*w[:,0])
    po=nrm(np.array([-.25,.0,-1.])*(1-u[:,None])+np.array([.9,-.2,-.5])*u[:,None]); ik(x,'Left',W,po)
    # o olhar acompanha a mão
    lat=nrm(x.osso('LeftArm')-x.osso('RightArm')); ex=nrm(x.osso('HeadTop_End')-x.osso('Neck'))
    for b,g in(('Neck',12.),('Head',20.)): gira_em(x,b,ex,np.radians((-g if _sinal(x,tr) else g))*u)
def _sinal(x,tr):
    """verdadeiro quando o giro positivo em torno do tronco faz o ombro esquerdo descer"""
    v=x.osso('LeftArm')-x.osso('Spine'); return np.cross(tr,v)[:,1].mean()<0
ANTES['maior-alongamento']=_maior
def ik_perna(x,l,W,polo):
    """leva o tornozelo do lado l para W, com o joelho apontando para polo; o pé anda junto sem mudar de direção"""
    H,K,A=(x.osso(l+b).copy() for b in('UpLeg','Leg','Foot')); La,Lf=np.linalg.norm(K-H,axis=1),np.linalg.norm(A-K,axis=1); v=W-H; d=np.linalg.norm(v,axis=1); ex=v/d[:,None]; d=np.minimum(d,(La+Lf)*.997); W=H+ex*d[:,None]
    q=np.broadcast_to(np.asarray(polo,float),H.shape); q=nrm(q-ex*(q*ex).sum(1)[:,None]); u=(La**2-Lf**2+d**2)/(2*d); K1=H+ex*u[:,None]+q*np.sqrt(np.maximum(0,La**2-u**2))[:,None]
    def arc(a,b):
        a,b=nrm(a),nrm(b); c=np.cross(a,b); w=(a*b).sum(1); S=np.zeros((x.N,3,3)); S[:,0,1],S[:,0,2],S[:,1,0],S[:,1,2],S[:,2,0],S[:,2,1]=-c[:,2],c[:,1],c[:,2],-c[:,0],-c[:,1],c[:,0]; return np.eye(3)+S+S@S/np.maximum(1+w,1e-3)[:,None,None]
    Rc,Rp=arc(K-H,K1-H),arc(A-K,W-K1); I=np.eye(3)
    for n,Q_ in enumerate(x.Q):
        O=Q_['ossos']
        def leva(i,R_,de,pa): M=np.array(O[i],float).reshape(4,4).T; D=np.eye(4); D[:3,:3]=R_; D[:3,3]=pa-R_@de; O[i]=[float(t) for t in (D@M).T.ravel()]
        leva(x.nm.index(l+'UpLeg'),Rc[n],H[n],H[n]); leva(x.nm.index(l+'Leg'),Rp[n],K[n],K1[n])
        for i in[i for i,m in enumerate(x.nm) if m.startswith((l+'Foot',l+'Toe'))]: leva(i,I,A[n],W[n])
    return K1
def _escal(x):
    """no app o joelho nunca chegava ao peito: ia e voltava raspando (e entrando) no chão. Refeito: a perna passa por cima do chão, o joelho chega embaixo do peito e os lados se alternam"""
    t=np.array([q['t'] for q in x.Q]); p={}
    for l in('Left','Right'): z=x.osso(l+'Foot')[:,2]; p[l]=np.clip((z+.742)/(.560 if x.slug=='escalador' else .480),0,1)
    p['Left']=np.where((t>14.80)&(t<15.38) if x.slug=='escalador' else (t>15.04)&(t<15.80),0,p['Left'])      # depois da repetição lenta, a troca começa pelo outro lado (o app repetia o mesmo e dava um salto)
    if x.fps>=8:
        m=max(1,int(round(.07*x.fps))); k=np.hanning(2*m+3)[1:-1]; k/=k.sum(); p={l:np.convolve(np.pad(v,m,'edge'),k,'valid') for l,v in p.items()}
    R0={l:np.array([(-.105 if l=='Right' else .105),.190,-.745]) for l in p}; piv=(x.osso('LeftArm')+x.osso('RightArm'))/2; a=np.radians(4.2); Rx=np.array([[1,0,0],[0,np.cos(a),-np.sin(a)],[0,np.sin(a),np.cos(a)]])
    if (Rx@(x.osso('Hips')[0]-piv[0]))[1]<(x.osso('Hips')[0]-piv[0])[1]: Rx=Rx.T
    for n,Q_ in enumerate(x.Q):      # quadril um pouco mais alto, com ombros e braços no lugar
        D=np.eye(4); D[:3,:3]=Rx; D[:3,3]=piv[n]-Rx@piv[n]
        for i,b in enumerate(x.nm):
            if b in('Hips','Spine','Spine1','Spine2','LeftShoulder','RightShoulder') or 'Leg' in b: Q_['ossos'][i]=[float(v) for v in (D@np.array(Q_['ossos'][i],float).reshape(4,4).T).T.ravel()]
    for l,s_ in LR:
        q=p[l][:,None]; arco=np.sin(np.pi*q[:,0]); W=R0[l]*(1-q)+np.array([s_*.105,.215,.03] if x.slug=='escalador' else [s_*.40,.250,.02])*q; W[:,1]+=.085*arco
        po=np.stack([s_*(.10+.62*arco),-.45-.35*(1-q[:,0]),.9*np.ones(x.N)],1); po=po if x.slug=='escalador' else np.stack([s_*(.10+.80*q[:,0]+.45*arco),-.45-.35*(1-q[:,0])+.25*q[:,0],.9*np.ones(x.N)],1); K1=ik_perna(x,l,W,po); x.aj['_jo'+l]=float(K1[:,1].min())
ANTES['escalador']=ANTES['spider-crawl']=_escal
def _burp(x):
    """ao levantar do agachamento os pés escorregavam para os lados e entravam no chão: ficam plantados"""
    for l,s_ in LR:
        A,T=x.osso(l+'Foot').copy(),x.osso(l+'ToeBase').copy(); H=x.osso('Hips'); ok=(np.abs(A[:,0]*s_-.11)<.012)&(np.abs(A[:,1]-.07)<.012)&(np.abs(A[:,2])<.02)
        if not ok.any(): continue
        ref=int(np.where(ok)[0][0]); W=A.copy(); mexe=np.zeros(x.N,bool)
        for n in range(x.N):
            d=np.where(ok[max(0,n-int(.4*x.fps)-1):n+int(.4*x.fps)+2])[0]
            if ok[n] or not len(d): continue
            a_=np.where(ok[:n])[0]; b_=np.where(ok[n:])[0]
            if len(a_) and len(b_) and (n-a_[-1]+b_[0])<.45*x.fps+1 and H[n,1]>.33: mexe[n]=True; W[n]=A[ref]
        if not mexe.any(): continue
        K=x.osso(l+'Leg'); m_=K-(x.osso(l+'UpLeg')+A)/2; m_[:,2]=np.maximum(m_[:,2],.05); ik_perna(x,l,W,m_)
        for i,b in enumerate(x.nm):
            if b.startswith((l+'Foot',l+'Toe')):
                R=np.array(x.Q[ref]['ossos'][i],float)
                for n in np.where(mexe)[0]: x.Q[n]['ossos'][i]=[float(v) for v in R]
        x.aj['_pes'+l]=int(mexe.sum())
ANTES['burpee']=_burp
def _vup(x):
    """no app as pernas ficavam sempre em pé e só os ombros subiam; o abdominal em V sai do corpo estendido no chão, braços atrás da cabeça, e fecha com mãos e pés juntos no alto"""
    dy=x.osso('Spine2')[:,1]-x.osso('Hips')[:,1]; b=np.array([.0,.0]); r=np.clip((dy+.055)/.062,0,1); m=max(1,int(round(.36*x.fps))); k=np.hanning(2*m+3)[1:-1]; k/=k.sum(); T=trechos(x); u=np.concatenate([np.convolve(np.pad(r[a:z],m,'edge'),k,'valid') for a,z in zip(T[:-1],T[1:])]) if x.fps>=8 else r
    X_=np.array([1.,0,0]); H=x.osso('Hips'); O=[q['ossos'] for q in x.Q]; n0=int(np.argmin(r)) ; n1=int(np.argmax(r)); 
    def gira(ix,o,rad):
        for n in range(x.N):
            c,s=np.cos(rad[n]),np.sin(rad[n]); D=np.eye(4); D[1,1]=c; D[1,2]=-s; D[2,1]=s; D[2,2]=c; D[:3,3]=o[n]-D[:3,:3]@o[n]
            for i in ix: O[n][i]=[float(v) for v in (D@np.array(O[n][i],float).reshape(4,4).T).T.ravel()]
    tudo=range(len(x.nm)); gira(tudo,H,np.radians(36.)*u)      # a bacia rola junto com o tronco
    for q,d in zip(x.Q,.009*(1-u)+.012*np.sin(np.pi*u)+.008*u):
        for o in q['ossos']: o[13]+=d
    gira(filhos(x,'Spine1'),x.osso('Spine1'),np.radians(9.)*u); gira(filhos(x,'Spine2'),x.osso('Spine2'),np.radians(9.)*u)
    for l,s_ in LR:
        # joelho quase reto o tempo todo
        A,K,F=(x.osso(l+n) for n in('UpLeg','Leg','Foot')); cv=np.arctan2(*(F-K)[:,[1,2]].T)-np.arctan2(*(K-A)[:,[1,2]].T); gira([i for i,n in enumerate(x.nm) if n in(l+'Leg',l+'Foot',l+'ToeBase',l+'Toe_End')],K,cv+np.radians(4.))
        A,F=x.osso(l+'UpLeg'),x.osso(l+'Foot'); at=np.arctan2(*(F-A)[:,[1,2]].T); al=np.radians(1.2+(68.-1.2)*u); gira(filhos(x,l+'UpLeg'),A,-(al-at))
        S=x.osso(l+'Arm'); Lb=np.linalg.norm(x.osso(l+'ForeArm')-S,axis=1)+np.linalg.norm(x.osso(l+'Hand')-x.osso(l+'ForeArm'),axis=1); an=np.radians(171.-(171.-47.)*u); W=S+np.stack([-s_*(.05+.055*u),np.sin(an),np.cos(an)],1)*(Lb*.985)[:,None]; ik(x,l,W,np.stack([s_*np.ones(x.N),0*u,-.6*np.ones(x.N)],1))
    for l,s_ in LR: solta(x,l,10.)
ANTES['v-up']=_vup
def _pullover(x):
    """os braços desciam 33 graus além da linha do corpo (o ombro não faz isso) e a mão direita cruzava o meio; param pouco abaixo da linha do tronco, como no pullover com barra"""
    g=halteres(x)['Left']; T=x.centro(max(g,key=lambda k:len(x.P(k)))) if 0 else np.mean([x.centro(k) for k in g],0); S=(x.osso('LeftArm')+x.osso('RightArm'))/2; W=(x.osso('LeftHand')+x.osso('RightHand'))/2; v=W-S; th=np.arctan2(v[:,1],-v[:,2]); L,s_=np.radians(-4.),np.radians(12.); nv=np.where(th>L+s_,th,L+s_-s_*(1-np.exp(-(L+s_-th)/s_)))-th
    D=np.zeros((x.N,4,4)); D[:,3,3]=1; c,s=np.cos(-nv),np.sin(-nv); D[:,0,0]=1; D[:,1,1]=c; D[:,1,2]=s; D[:,2,1]=-s; D[:,2,2]=c
    R=D[:,:3,:3]; W2=S+np.einsum('nij,nj->ni',R,v); 
    if (np.linalg.norm(W2-S,axis=1)-np.linalg.norm(v,axis=1)).max()>1e-6 or (np.arctan2((W2-S)[:,1],-(W2-S)[:,2])-th-nv).__abs__().max()>.02: R=np.swapaxes(R,1,2); D[:,:3,:3]=R
    D[:,:3,3]=S-np.einsum('nij,nj->ni',R,S)
    for i,n in enumerate(x.nm):
        if n[:4] in('Left','Righ') and ('Arm' in n or 'Hand' in n):
            for q,M in zip(x.Q,D): q['ossos'][i]=[float(t) for t in (M@np.array(q['ossos'][i],float).reshape(4,4).T).T.ravel()]
    E=np.tile(np.eye(4),(x.N,1,1)); E[:,0,3]=-(T[:,0]-S[:,0])
    for k in g: x.poeA(k,E@D@x.A(k))
ANTES['pullover-halter']=_pullover
def _htc(x):
    """abertura, preparo e chave do vídeo mostravam a posição do jeito errado (cabeça jogada para trás): passam a usar a do jeito certo"""
    a,b=next((s[1],s[2]) for s in x.c['S'] if s[0]=='exec'); t=np.array([q['t'] for q in x.Q]); v=x.osso('HeadTop_End')-x.osso('Neck'); an=np.degrees(np.arctan2(v[:,1],-v[:,2])); y=x.osso('Hips')[:,1]; ex=(t>=a)&(t<=b)&(an>80); fo=(t<a)|(t>b)
    if not ex.any() or not fo.any(): return
    r=int(np.where(ex)[0][np.argmin(y[ex])])
    for n in np.where(fo)[0]:
        if y[n]<.35: x.Q[n]['ossos']=[list(o) for o in x.Q[r]['ossos']]; x.Q[n]['ap']=[(list(o) if o else o) for o in x.Q[r]['ap']]
ANTES['hip-thrust-halter']=_htc
@para('paralelas-peito','paralelas-triceps')
def _(x):      # a mão nunca larga a barra
    for l,s_ in LR: c=x.centro(88 if s_>0 else 91); c[:,2]=x.osso(l+'Hand')[:,2].mean(); x.barra(l,c,(0,0,1),.022)
def _eqp(x):      # torre 4 cm mais perto: as mãos alcançam a barra de apoio com folga no cotovelo
    ps=paradas(x); x.move(ps,(-.15,0,-.045)); x.move([k for k in ps if k not in(102,103,104)],(0,0,.075)); x.move([103,104],(0,0,.018)); reancora(x,212,x.osso('LeftFoot') if np.linalg.norm(x.osso('LeftFoot')-x.centro(125),axis=1).mean()<np.linalg.norm(x.osso('RightFoot')-x.centro(125),axis=1).mean() else x.osso('RightFoot'),np.array([-.15,0,.03]))
ANTES['extensao-quadril-polia']=_eqp
@para('gluteo-maquina')
def _(x):      # antebraços e mãos deitados no apoio (o apoio era torto, estreito e ficava 5 cm abaixo dos braços)
    P=x.P(88); c=x.centro(88)[0]; x.roda([88],c,(1,0,0),-28); W=x.W(88); A=x.A(88); D=np.diag([1.38,1.,1.12,1.]); D[:3,3]=np.array([0,0,.43])-np.array([1.38*(W[:,0].min()+W[:,0].max())/2,0,1.12*(W[:,2].min()+W[:,2].max())/2]); x.poeA(88,D@A); W=x.W(88); x.move([88],(0,.976-W[:,1].max(),0)); b=x.W(88)[:,1].min(); x.encurta(89,x.W(89)[:,1].min(),(b+.03-x.W(89)[:,1].min())/np.ptp(x.W(89)[:,1]))
    for l,s_ in LR: h=x.osso(l+'Hand'); fo=nrm((h-x.osso(l+'ForeArm'))*[1,0,1]); p=h+fo*.08; p[:,1]=.978; x.poe(l,P=p,f=fo,m=(0,-1,0),curva=13.)
@para('supino-polia')
def _(x):      # pegador atravessado na palma, com a mão de frente para onde empurra
    for l,s_ in LR:
        W=x.osso(l+'Hand'); k=min((k for k in range(86,len(x.M)) if x.Q[0]['ap'][k] and x.M[k]['mat']['cor']=='202227' and np.ptp(x.A(k)[:,:3,3],0).max()>.02),key=lambda k:np.linalg.norm(x.A(k)[:,:3,3]-W,axis=1).max()); A=x.A(k); x.barra(l,A[:,:3,3],nrm(A[:,:3,1]),.0155); x.aj.setdefault('palma',{})[l]=(0,0,1.)
@para('panturrilha-burrinho')
def _(x):      # apoio de carga na lombar, preso às duas colunas (elas ficavam soltas atrás do corpo, sem função)
    import maquinas; y=x.osso('Hips')[:,1]+.095+.046; A=np.tile(np.eye(4),(x.N,1,1)); A[:,1,3]=y; z=.135
    x.nova(cil([-.19,0,z],[.19,0,z],.048),PRETO,A); x.nova(junta(cil([-.23,0,z],[.23,0,z],.016),*[cil([s_*.23,0,z],[s_*.32,.10,-.395],.02) for s_ in(1,-1)],*[cil([s_*.23,-.0,z-.001],[s_*.23,.0,z+.001],.022) for s_ in(1,-1)],cil([-.32,.10,-.395],[.32,.10,-.395],.022)),FERRO,A)
    for s_ in(1,-1): x.nova(maquinas.caixa([s_*.32,.10,-.395],[.115,.15,.10]),PRETO,A)
    x.nova(cil([-.32,1.94,-.395],[.32,1.94,-.395],.03),FERRO)
def alca(x,fora=.088,sobra=.024):
    """máquinas de alavanca: a alavanca chegava no meio do pegador, atravessando as costas da mão. Agora ela prende na ponta do pegador e a mão fica livre no resto dele"""
    if x.slug not in('supino-maquina','supino-inclinado-maquina','supino-declinado-maquina','desenvolvimento-maquina','desenvolvimento-maquina-neutra','voador','voador-inverso','remada-articulada-neutra','remada-articulada-pronada','pulldown-maquina'): return
    fora=.108 if 'supino' in x.slug or 'voador' in x.slug or x.slug=='remada-articulada-neutra' else fora
    mov=lambda k:x.Q[0]['ap'][k] and np.ptp(x.A(k)[:,:3,:4].reshape(x.N,-1),0).max()>.02
    H=[k for k in range(88,len(x.M)) if x.M[k]['mat']['cor']=='202227' and mov(k) and abs(np.ptp(x.P(k),0).max()-.145)<.035]; V=[k for k in range(88,len(x.M)) if x.M[k]['mat']['cor']=='3b4149' and mov(k)]
    if x.slug=='voador-inverso':      # pegador em pé (pegada neutra): deitado, a alavanca cruzava por cima da mão com os braços à frente
        for h in H: i=int(np.ptp(x.P(h),0).argmax()); C=x.centro(h); Ah=x.A(h); y=nrm(Ah[:,:3,i]); c_=np.cross(y,[0,1.,0]); s_=np.linalg.norm(c_,axis=1); R=np.array([np.eye(3)+K+K@K/(1+w) for K,w in((np.array([[0,-c[2],c[1]],[c[2],0,-c[0]],[-c[1],c[0],0]]),v[1]) for c,v in zip(c_,y))]); D=np.tile(np.eye(4),(x.N,1,1)); D[:,:3,:3]=R; D[:,:3,3]=C-np.einsum('nij,nj->ni',R,C); x.poeA(h,D@Ah)
    for h in H:
        C=x.centro(h); v=min(V,key=lambda k:np.linalg.norm(x.centro(k)-C,axis=1).mean()); P=x.P(v); A=x.A(v); j=int(np.ptp(P,0).argmax()); e=[]
        for lado in(P[:,j].min(),P[:,j].max()): q=(P.max(0)+P.min(0))/2; q=q.copy(); q[j]=lado; e.append(np.einsum('nij,j->ni',A[:,:3,:3],q)+A[:,:3,3])
        O=max(e,key=lambda p:np.linalg.norm(p-C,axis=1).mean()); B=min(e,key=lambda p:np.linalg.norm(p-C,axis=1).mean()); Ah=x.A(h); i=int(np.ptp(x.P(h),0).argmax()); L=np.ptp(x.P(h),0)[i]; ax=nrm(Ah[:,:3,i]); sg=np.sign(((O-C)*ax).sum(1).mean()); ax=ax*sg
        N_=B+ax*fora; u,w=B-O,N_-O; lu,lw=np.linalg.norm(u,axis=1),np.linalg.norm(w,axis=1); D=np.tile(np.eye(4),(x.N,1,1))
        for n in range(x.N):      # leva a alavanca do lugar antigo para a ponta do pegador, presa no mesmo pino
            a_,b_=u[n]/lu[n],w[n]/lw[n]; c_=np.cross(a_,b_); K=np.array([[0,-c_[2],c_[1]],[c_[2],0,-c_[0]],[-c_[1],c_[0],0]]); R=np.eye(3)+K+K@K/(1+a_@b_); S=np.eye(3)+(lw[n]/lu[n]-1)*np.outer(a_,a_); D[n,:3,:3]=R@S; D[n,:3,3]=O[n]-D[n,:3,:3]@O[n]
        x.poeA(v,D@A); novo=L/2+fora+sobra; f=novo/L; o=(x.P(h).max(0)+x.P(h).min(0))/2; E=np.eye(4); E[i,i]=f; E[i,3]=o[i]*(1-f)+sg*(novo-L)/2; x.poeA(h,Ah@E)
        l=min(('Left','Right'),key=lambda l:np.linalg.norm(x.osso(l+'Hand')-C,axis=1).mean()); x.barra(l,C,ax,.0205)
        if x.slug=='voador-inverso': fo=nrm(x.osso(l+'Hand')-x.osso(l+'Arm')); x.aj.setdefault('palma',{})[l]=nrm(np.cross(fo,[0,1.,0]))*(1 if l=='Left' else -1)
        if 'supino' in x.slug: x.aj['punho']=20
        if 'supino' in x.slug: fo=nrm(x.osso(l+'Hand')-x.osso(l+'ForeArm')); de=np.array([0,-1.,0]); de=nrm(de-fo*(fo@de)[:,None]); x.aj.setdefault('palma',{})[l]=nrm(fo*.34+de*.94)      # punho quase reto: a palma empurra com 20 graus de extensão
# (segundos antes, segundos depois) do pulo; 'cai': corpo desce depressa e os braços vêm depois
EMENDA={'step-up-joelho':(.18,.18),'escalador':(.27,0.),'burpee':(0.,.44),'skipping':(.22,0.),'spider-crawl':(.30,0.),'hip-thrust-halter':(.22,.22)}
def emendas(x):
    """o app trocava de posição de um quadro para o outro (joelho que aparecia em cima, mão que aparecia no chão, salto sem aterrissagem). Aqui o corpo passa de uma posição para a outra pelas juntas"""
    if x.slug not in EMENDA or x.fps<7: return
    from scipy.spatial.transform import Rotation as Ro, Slerp
    an,de=EMENDA[x.slug]; nm=x.nm; O=np.array([q['ossos'] for q in x.Q],float).reshape(x.N,-1,4,4).transpose(0,1,3,2); p=O[:,:,:3,3]; t=np.array([q['t'] for q in x.Q]); d=np.linalg.norm(np.diff(p,axis=0),axis=2).max(1); d=np.r_[0,d,0]; J=[n for n in range(1,x.N) if d[n]>.15 and d[n]>3*max(d[n-1],d[n+1]) and t[n]-t[n-1]<1.5/x.fps and not np.linalg.norm(p[n,nm.index('Hips')]-p[n-1,nm.index('Hips')])>.6]
    pai={}
    for i,n in enumerate(nm):
        for c,f in(('Spine','Hips'),('Spine1','Spine'),('Spine2','Spine1'),('Neck','Spine2'),('Head','Neck'),('HeadTop_End','Head')):
            if n==c: pai[i]=nm.index(f)
        for l in('Left','Right'):
            for c,f in((l+'Shoulder','Spine2'),(l+'Arm',l+'Shoulder'),(l+'ForeArm',l+'Arm'),(l+'Hand',l+'ForeArm'),(l+'UpLeg','Hips'),(l+'Leg',l+'UpLeg'),(l+'Foot',l+'Leg'),(l+'ToeBase',l+'Foot'),(l+'Toe_End',l+'ToeBase')):
                if n==c: pai[i]=nm.index(f)
            if n.startswith(l+'Hand') and n!=l+'Hand': pai[i]=nm.index(l+'Hand') if n[-1]=='1' else nm.index(n[:-1]+str(int(n[-1])-1))
    ordem=[]; falta=list(range(len(nm)))
    while falta:
        for i in list(falta):
            if i not in pai or pai[i] in ordem: ordem.append(i); falta.remove(i)
    for n in J:
        T0=max(t[0],(t[n-1]+t[n])/2-an); T1=min(t[-1],(t[n-1]+t[n])/2+de); a=max(0,min(n-1,int(np.searchsorted(t,T0)))); b=min(x.N-1,max(n,int(np.searchsorted(t,T1)))); T0,T1=(t[a],t[b])
        if T1<=T0: continue
        L={}
        for i in ordem:
            A,B=(O[k,i] if i not in pai else np.linalg.inv(O[k,pai[i]])@O[k,i] for k in(a,b)); ea,eb=np.linalg.norm(A[:3,:3],axis=0),np.linalg.norm(B[:3,:3],axis=0); L[i]=(Slerp([0,1],Ro.from_matrix(np.stack([A[:3,:3]/ea,B[:3,:3]/eb]))),A[:3,3],B[:3,3],ea,eb)
        for k in range(a+1,b):
            u=(t[k]-T0)/(T1-T0); w=u*u*(3-2*u); W={}
            for i in ordem:
                q=w
                if x.slug=='burpee' and not any(z in nm[i] for z in('Arm','Hand','Shoulder')): q=min(1.,((t[k]-T0)/.19)**2)
                S,ta,tb,ea,eb=L[i]; M=np.eye(4); M[:3,:3]=S(q).as_matrix()*(ea*(1-q)+eb*q); M[:3,3]=ta*(1-q)+tb*q; W[i]=M if i not in pai else W[pai[i]]@M
            for i in ordem: x.Q[k]['ossos'][i]=[round(float(v),6) for v in W[i].T.ravel()]
def _mergulho(x,base=ANTES['mergulho-banco']):
    """mergulho no banco: descia até o ombro passar 13 cm abaixo do cotovelo e os pés subiam junto. Agora para com o braço na horizontal (90 graus), costas perto do banco e calcanhares parados no chão"""
    base(x); h=x.osso('Hips')[:,1]; w=np.clip((x.osso('LeftUpLeg')[:,1]-.473)/(.153-.473),0,1)[:,None]; d=w*np.array([0,.122,-.05]); W0={l:x.osso(l+'Hand') for l,_ in LR}
    for n,q in enumerate(x.Q):
        for o in q['ossos']:
            for i in range(3): o[12+i]=float(o[12+i]+d[n,i])
    for l,s_ in LR:
        ik(x,l,W0[l]); F=np.tile([s_*.119,.104,.92],(x.N,1)); T=x.osso(l+'ToeBase')-x.osso(l+'Foot'); ik_perna(x,l,F,(0,1.,.25))
ANTES['mergulho-banco']=_mergulho
def proj_(x,modo,v):
    """onde o movimento está, medido na direção de v (barra, corpo ou alavanca)"""
    u=np.array(v,float); u/=np.linalg.norm(u)
    if modo in('corpo','deita'): return x.osso('Hips' if modo=='corpo' else 'Spine2')@u
    return np.mean([segura(x,l)[1] for l,_ in LR],0)@u if modo!='lados' else None
def ampl(x,modo,v,pmin,pmax,ks=(),piv=None):
    """amplitude: o app parava antes do fim (barra longe do peito, queixo abaixo da barra). O caminho é esticado aos poucos até chegar em v a mais no ponto final; o começo não muda"""
    v=np.array(v,float)
    if modo=='lados':      # halteres: cada mão com o seu
        for i,(l,s_) in enumerate(LR): u=v*[s_,1,1]; H=segura(x,l); w=np.clip((H[1]@(u/np.linalg.norm(u))-pmin[i])/(pmax[i]-pmin[i]),0,1)[:,None]; x.move(H[0],w*u)
        return
    w=np.clip((proj_(x,modo,v)-pmin)/(pmax-pmin),0,1)[:,None]
    if modo=='maos' and x.slug.startswith('puxada'): w0=w[:,0]; w=np.stack([w0,w0,w0**4-4*w0*(1-w0)*.045/abs(v[2])*(v[2]<0)],1)      # só chega para perto do peito no fim, longe do rosto no caminho
    if modo=='maos':
        feito=set()
        for l,_ in LR:
            g,o,cb=segura(x,l)
            if 'smith' in x.slug: y0=np.ptp(o[:,1]); g=list(g)+[k for k in range(88,len(x.M)) if k not in g and x.Q[0]['ap'][k] and x.M[k]['pos'] and abs(np.ptp(x.A(k)[:,1,3])-y0)<.05 and y0>.1]
            x.move([k for k in g if k not in feito],w*v); feito|=set(g)
            for k in cb:
                if k not in feito: feito.add(k); segue_cabo(x,k,o,w*v)
        if x.slug in('puxada-triangulo','remada-sentada-polia','remada-em-pe-polia'):      # o triângulo novo nasce das mãos
            for l,_ in LR: ik(x,l,x.osso(l+'Hand')+w*v)
    elif modo=='corpo':
        W0={l:x.osso(l+'Hand') for l,_ in LR}
        for n,q in enumerate(x.Q):
            for o in q['ossos']:
                for i in range(3): o[12+i]=float(o[12+i]+w[n,0]*v[i])
        x.move([k for k in range(4) if x.Q[0]['ap'][k]]+[k for k in ks if k>=0],w*v)
        for k in ks:
            if k<0: segue_cabo(x,-k,x.osso('Hips'),w*v)
        for l,_ in LR: ik(x,l,W0[l])
    elif modo in('gira','deita'):      # v diz para onde a ponta anda; o giro é em torno do pino (ou dos calcanhares)
        o=np.array(piv,float) if piv is not None else (x.osso('LeftFoot')+x.osso('RightFoot'))/2*[0,1,1]; o=np.broadcast_to(o,(x.N,3)); W0={l:x.osso(l+'Hand') for l,_ in LR}; pt=(np.mean([segura(x,l)[1] for l,_ in LR],0) if modo=='gira' else x.osso('Spine2')); r=(pt-o)*[0,1,1]; g=(np.cross(r,np.broadcast_to(v,r.shape))[:,0]/(r*r).sum(1))*w[:,0]
        for n,q in enumerate(x.Q):
            D=np.eye(4); c_,s_=np.cos(g[n]),np.sin(g[n]); D[1:3,1:3]=[[c_,-s_],[s_,c_]]; D[:3,3]=o[n]-D[:3,:3]@o[n]
            if modo=='deita': q['ossos'][:]=[[float(t) for t in (D@np.array(m,float).reshape(4,4).T).T.ravel()] for m in q['ossos']]
            for k in(ks if modo=='gira' else [k for k in range(4) if q['ap'][k]]): q['ap'][k]=[round(float(t),6) for t in (D@np.array(q['ap'][k],float).reshape(4,4).T).T.ravel()]
        if modo=='deita':
            for l,_ in LR: ik(x,l,W0[l])
        if x.slug=='remada-cavalinho': u=nrm(x.centro(90)-x.centro(94)); x.move([89,90,91,92],u*.025)      # anilhas na ponta da barra: não encostam no peito
AFASTA={'caminhada-fazendeiro':(.03,0,0),'afundo-estatico':(.038,0,0),'afundo-reverso':(.05,0,0),'avanco-halteres':(.05,0,0),'bulgaro-ajustes':(.034,0,0),'bulgaro-gluteos':(.02,0,0),'bulgaro-quadriceps':(.038,0,0),'step-up-halteres':(.038,0,0),'extensao-ombro-curvada':(.028,0,0),'remada-curvada-halteres':(.045,0,0),'remada-serrote':(.055,0,0),'triceps-coice':(.048,0,0),
 'rosca-alternada-sentado':(.050,0,0),'rosca-direta-halteres':(.032,0,0),'rosca-inclinada':(.036,0,0),'rosca-martelo-inclinada':(.038,0,0),'rosca-martelo':(.028,0,0),'elevacao-lateral-unilateral':(.022,0,0),'stiff-halteres':(.008,0,.028),'terra-romeno-halteres':(.008,0,.028),'supino-halteres-preparo':(0,.026,0),'elevacao-lateral-deitado':(0,.014,0)}
def afasta(x):
    """halter entrando de 2 a 3 cm na coxa: passa por fora (ou pela frente) enquanto está na altura da perna"""
    v=np.array(AFASTA[x.slug]); G=halteres(x)
    for l,s_ in LR:
        g=G[l]; o=np.mean([x.centro(k) for k in g],0); hp=x.osso(l+'UpLeg')
        if np.linalg.norm(x.osso(l+'Hand')-o,axis=1).mean()>.25: continue
        w=np.clip((hp[:,1]+.24-o[:,1])/.14,0,1); w=w*w*(3-2*w)
        if x.slug=='supino-halteres-preparo': k=max(g,key=lambda k:np.ptp(x.centro(k)[:,1])); C=np.stack([x.centro(k) for k in g]); e=C[-1]-C[1]; w=np.clip((np.abs(nrm(e)[:,1])-.5)/.4,0,1)      # em pé sobre as coxas
        x.move(g,w[:,None]*v*[s_,1,1])
        o=np.mean([x.centro(k) for k in g],0); S=x.osso(l+'Arm'); R=np.linalg.norm(x.osso(l+'ForeArm')-S,axis=1)+np.linalg.norm(x.osso(l+'Hand')-x.osso(l+'ForeArm'),axis=1)+.086; r=o-S; d=np.linalg.norm(r,axis=1); x.move(g,-r/d[:,None]*np.maximum(0,d-R)[:,None])      # nunca mais longe do que o braço alcança
# ---- pés no chão (medido com pes.py): em pé, o app deixava a bacia de 4 a 7 cm alta demais, e o boneco ficava na ponta dos pés ou com o pé no ar ----
PE0={"LeftFoot":[0.009883,0.00027,-0.001501,0.0,-0.000268,0.009996,3.7e-05,0.0,0.001501,4e-06,0.009887,0.0,0.12,0.074048,0.0,1.0],"LeftToeBase":[0.00996,8.8e-05,-0.000892,0.0,-8.7e-05,0.01,1.5e-05,0.0,0.000892,-7e-06,0.00996,0.0,0.140735,0.030391,0.147538,1.0],"LeftToe_End":[0.00996,8.8e-05,-0.000892,0.0,-8.7e-05,0.01,1.5e-05,0.0,0.000892,-7e-06,0.00996,0.0,0.148446,0.013969,0.202406,1.0],"RightFoot":[0.009883,-0.000269,0.001501,0.0,0.000266,0.009996,3.7e-05,0.0,-0.001502,4e-06,0.009887,0.0,-0.12,0.074048,0.0,1.0],"RightToeBase":[0.00996,-8.7e-05,0.000892,0.0,8.6e-05,0.01,1.5e-05,0.0,-0.000892,-7e-06,0.00996,0.0,-0.140735,0.030391,0.147538,1.0],"RightToe_End":[0.00996,-8.7e-05,0.000892,0.0,8.6e-05,0.01,1.5e-05,0.0,-0.000892,-7e-06,0.00996,0.0,-0.148446,0.013969,0.202406,1.0]}
def chapa(x,l,W=None):
    """pé l inteiro no chão: tornozelo na altura certa, sola na horizontal, sem mudar para onde ele aponta"""
    A,T=x.osso(l+'Foot').copy(),x.osso(l+'ToeBase').copy(); W=np.c_[A[:,0],np.full(x.N,PE0[l+'Foot'][13]),A[:,2]] if W is None else W; K=x.osso(l+'Leg'); m=K-(x.osso(l+'UpLeg')+A)/2; h=T-A; h[:,1]=0; m=nrm(h)+.0*m; ik_perna(x,l,W,m); a0,t0=np.array(PE0[l+'Foot'][12:15]),np.array(PE0[l+'ToeBase'][12:15]); W=x.osso(l+'Foot').copy()
    for n in range(x.N):
        g=np.arctan2(h[n,0],h[n,2])-np.arctan2(t0[0]-a0[0],t0[2]-a0[2]); c,s=np.cos(g),np.sin(g); D=np.eye(4); D[:3,:3]=[[c,0,s],[0,1,0],[-s,0,c]]; D[:3,3]=W[n]-D[:3,:3]@a0
        for b in PE0:
            if b.startswith(l): x.Q[n]['ossos'][x.nm.index(b)]=[float(v) for v in (D@np.array(PE0[b]).reshape(4,4).T).T.ravel()]
def pisa(x,frente,pes=('Left','Right'),maos=(),livre=(),polia=()):
    """desce o corpo, a câmera e o que está na mão até o pé da frente assentar; torre, polia e a mão que segura a torre ficam no lugar; o pé livre (com a caneleira) também"""
    d=float(np.percentile(x.osso(frente+'Foot')[:,1],99)-PE0[frente+'Foot'][13])+.004; G={l:x.osso(l+'Hand').copy() for l in maos}; V={l:x.osso(l+'Foot').copy() for l in livre}; H=[x.osso(l+'Hand').copy() for l,_ in LR if l not in maos]
    for k in range(len(x.M)):
        A=x.A(k); ok=~np.isnan(A).any((1,2))      # há peças que só existem em parte do vídeo
        if not ok.any(): continue
        if k<4 or k in polia: x.move([k],(0,-d,0)); continue      # polia que corre na torre desce junto: o cabo e o braço ficam iguais
        P=x.P(k); parado=np.ptp(A[ok],0).max()<1e-3; perto=lambda C:min(np.linalg.norm((h-C)[ok],axis=1).max() for h in H)
        if abs(np.ptp(P,0)[1]-1)<.01 and np.ptp(P,0)[0]<.03:      # cabo: a ponta da mão desce, a da polia fica
            if livre: continue
            e=[A[:,:3,:3]@np.array([0,s,0.])+A[:,:3,3] for s in(-.5,.5)]; i=int(perto(e[1])<perto(e[0]))
            if perto(e[i])>.45: continue
            if polia: x.move([k],(0,-d,0)); continue
            e[i]=e[i]-[0,d,0]; u=e[1]-e[0]; L=np.linalg.norm(u,axis=1); u/=L[:,None]
            for n in np.where(ok)[0]:
                r=np.cross(u[n],[0,0,1.]); r=r if np.linalg.norm(r)>.2 else np.cross(u[n],[1.,0,0]); r/=np.linalg.norm(r); A[n,:3,0]=r*np.linalg.norm(A[n,:3,0]); A[n,:3,1]=u[n]*L[n]; A[n,:3,2]=np.cross(r,u[n])*np.linalg.norm(A[n,:3,2]); A[n,:3,3]=(e[0][n]+e[1][n])/2
            x.poeA(k,A)
        elif perto(x.centro(k))<(.2 if parado else .62): x.move([k],(0,-d,0))
    for q in x.Q:
        q['cam']['m'][13]-=d
        for o in q['ossos']: o[13]-=d
    for l in pes: chapa(x,l)
    for l,W in V.items(): K=x.osso(l+'Leg'); m=x.osso(l+'ToeBase')-x.osso(l+'Foot'); m[:,1]=0; ik_perna(x,l,W,nrm(m))
    for l,W in G.items(): ik(x,l,W)
    x.aj['_desceu']=round(d,3)
def abre(x,extra,eixo=0,tau=.02):
    """halteres que entravam um no outro no alto (ou no chão embaixo): param um pouco antes, sem tranco"""
    g=halteres(x)
    for l,s_ in LR:
        o=np.mean([x.centro(k) for k in g[l]],0)[:,eixo]*(s_ if eixo==0 else 1); m=o.min()+extra; v=m+tau*np.log1p(np.exp(np.clip((o-m)/tau,-40,40)))-o; d=np.zeros((x.N,3)); d[:,eixo]=v*(s_ if eixo==0 else 1)
        if eixo==1: S=x.osso(l+'Arm'); C=np.mean([x.centro(k) for k in g[l]],0); r0=C-S; r1=r0+d; d[:,0]=np.where(np.abs(v)>1e-4,s_*np.sqrt(np.maximum(0,(r0**2).sum(1)-r1[:,1]**2-r1[:,2]**2))-r0[:,0],0)      # sobe pelo arco, com o braço do mesmo comprimento
        x.move(g[l],d)
for s_,e_ in {'crucifixo-reto':.010,'crucifixo-inclinado':.014,'crucifixo-declinado':.012}.items(): para(s_)(lambda x,e=e_: abre(x,e))
para('crucifixo-inverso-sentado')(lambda x: abre(x,.008,1,.012))
para('rosca-spider')(lambda x: separa(x,.05))
def leva_tudo(x,d):
    """corpo e o que está na mão andam d (N,3) juntos; aparelho parado e câmera ficam"""
    H=[x.osso(l+'Hand').copy() for l,_ in LR]
    for k in range(len(x.M)):
        if not x.Q[0]['ap'][k]: continue
        A=x.A(k)
        if np.isnan(A).any(): continue
        if k<4 or (np.ptp(A,0).max()>1e-3 and min(np.linalg.norm(h-x.centro(k),axis=1).max() for h in H)<.62): x.move([k],d)
    for q,v in zip(x.Q,d):
        for o in q['ossos']: o[12]+=float(v[0]); o[13]+=float(v[1]); o[14]+=float(v[2])
def _avanco(x):
    """o pé de trás deslizava 10 cm para a frente enquanto o outro voltava: fica plantado e quem anda é o corpo"""
    z=x.osso('RightToeBase')[:,2]; d=np.zeros((x.N,3)); d[:,2]=np.median(z[z<z.min()+.01])-z; d[:,2]=np.where(x.osso('RightToeBase')[:,1]<.05,d[:,2],0); leva_tudo(x,d); x.aj['_plantado']=round(float(np.abs(d).max()),3)
def _limpa(x,l='Right',alto=.022):
    """a ponta do pé raspava no chão ao sair e ao chegar: sobe um pouco antes de andar"""
    A,T=x.osso(l+'Foot').copy(),x.osso(l+'ToeBase').copy(); v=np.abs(np.gradient(T[:,2]))*x.fps; w=np.clip((v-.08)/.5,0,1); m=max(1,int(round(.05*x.fps)))
    if x.fps>=8: k=np.hanning(2*m+3)[1:-1]; k/=k.sum(); w=np.convolve(np.pad(w,m,'edge'),k,'valid')
    W=A.copy(); W[:,1]+=alto*w*np.clip((.10-T[:,1])/.05,0,1); h=T-A; h[:,1]=0; K=x.osso(l+'Leg'); p=K-(x.osso(l+'UpLeg')+A)/2; p=np.where(np.linalg.norm(p,axis=1)[:,None]>.02,p,nrm(h)); ik_perna(x,l,W,p)
def _faz(x):
    """a perna ia para a frente e voltava pelo mesmo caminho, arrastando o pé de apoio. Refeito como caminhada: o pé pisa na frente, vai para trás apoiado e volta pelo ar"""
    z={l:x.osso(l+'Foot').copy() for l,_ in LR}; b0=float(np.median((z['Left']+z['Right'])[:,2]/2)); u=np.clip((z['Left'][:,2]-z['Right'][:,2])/.232,-1,1); m=max(1,int(round(.06*x.fps))); du=np.gradient(u)*x.fps
    if x.fps>=8: k=np.hanning(2*m+3)[1:-1]; k/=k.sum(); du=np.convolve(np.pad(du,m,'edge'),k,'valid')
    hy=x.osso('Hips')[:,1]; q0=float(np.percentile(hy,3)); d=np.zeros((x.N,3)); d[:,1]=q0-.004-.013*u*u-hy; leva_tudo(x,d)
    for l,s_ in LR:
        sobe=np.tanh(np.maximum(0,s_*du)/.6)*(1-u*u)*.085; W=np.c_[np.full(x.N,np.median(z[l][:,0])),PE0[l+'Foot'][13]+sobe,np.full(x.N,0.)+s_*u*.125]; chapa(x,l,W)
def _flex(x):
    """a ponta do pé ia e vinha 5 cm no chão: fica parada; quem anda é o corpo"""
    z=(x.osso('LeftToeBase')+x.osso('RightToeBase'))[:,2]/2; G={l:x.osso(l+'Hand').copy() for l,_ in LR}; d=np.zeros((x.N,3)); d[:,2]=np.percentile(z,20)-z; leva_tudo(x,d)
    for l,W in G.items(): ik(x,l,W)
def _joelho(lados,dy):
    """ajoelhado: o joelho ficava quase 2 cm no ar. O corpo desce e as mãos e os pés continuam onde estavam"""
    def f(x):
        G={l:x.osso(l+'Hand').copy() for l,_ in LR}; T={l:x.osso(l+'Foot').copy() for l in lados}
        for k in range(4):
            if x.Q[0]['ap'][k]: x.move([k],(0,-dy,0))
        for q in x.Q:
            for o in q['ossos']: o[13]-=dy
        for l,W in T.items():
            w=np.clip((.24-W[:,1])/.10,0,1); w=w*w*(3-2*w); W[:,1]-=dy*(1-w); K=x.osso(l+'Leg'); ik_perna(x,l,W,K-(x.osso(l+'UpLeg')+x.osso(l+'Foot'))/2)
        for l,W in G.items(): ik(x,l,W)
    return f
ANTES['bird-dog']=(lambda f,g:lambda x:(g(x),f(x)))(ANTES.get('bird-dog',lambda x:0),_joelho(('Left','Right'),.017)); ANTES['abdominal-polia']=(lambda f,g:lambda x:(g(x),f(x)))(ANTES.get('abdominal-polia',lambda x:0),_joelho(('Left','Right'),.016))
for s_,f_ in (('avanco-halteres',_avanco),('avanco-caminhando',_avanco),('afundo-reverso',_limpa),('avanco-reverso-barra',_limpa),('caminhada-fazendeiro',_faz),('flexao-braco',_flex)): ANTES[s_]=(lambda f,g:lambda x:(g(x),f(x)))(ANTES.get(s_,lambda x:0),f_)
ANTES['gluteo-coice-solo']=(lambda f,g:lambda x:(g(x),f(x)))(ANTES.get('gluteo-coice-solo',lambda x:0),_joelho(('Left','Right'),.015))
def _calcanhar(x):
    for l,_ in LR: pe_solto(x,l,-.016)
for s_ in('remada-invertida','remada-invertida-supinada'): ANTES[s_]=(lambda f,g:lambda x:(g(x),f(x)))(ANTES.get(s_,lambda x:0),_calcanhar)
for s_ in('escalador','spider-crawl'): ANTES[s_]=(lambda f:lambda x:(f(x),pe_solto(x,'Right',-.009)))(ANTES[s_])
PISA={'elevacao-lateral-polia':dict(frente='Left',maos=('Right',)),'coice-diagonal-cabo':dict(frente='Right',pes=('Right',),maos=('Right',),livre=('Left',)),'crossover-polia-media':dict(frente='Left'),'crossover-polia-baixa':dict(frente='Left'),'crossover-alturas':dict(frente='Left',polia=(96,97,106,107)),'remada-unilateral-polia':dict(frente='Right'),'rosca-bayesian':dict(frente='Right'),'supino-polia':dict(frente='Left'),'triceps-frances-polia':dict(frente='Left')}
@para('triceps-pulley-barra','triceps-pulley-supinado')
def _(x):      # a barra acabava no meio da mão: mais comprida, com as borrachas embaixo das mãos
    P=x.P(125); o=(P.max(0)+P.min(0))/2; x.c['meshes'][125]['pos']=[round(float(v),5) for v in ((P-o)*[1,1.32,1]+o).ravel()]
    for k in (126,127): x.move([k],(np.sign(x.centro(k)[0,0])*.098,0,0))
@para('coice-diagonal-cabo')
def _(x): ik(x,'Right',x.osso('RightHand')+[0,0,-.10])      # a mão segura a barra da torre antes do suporte, não a ponta dela
def pe_solto(x,l,dy): W=x.osso(l+'Foot').copy(); W[:,1]+=dy; m=x.osso(l+'ToeBase')-x.osso(l+'Foot'); m[:,1]=.15; ik_perna(x,l,W,nrm(m))
# ---- cintura escapular: acima da cabeça o ombro sobe com o braço (ritmo escapuloumeral). Sem isso o ombro ficava lá embaixo, o deltoide sumia numa dobra e o braço parecia nascer do pescoço ----
CLAV=(65.,150.,23.)      # começa a subir com o braço a 65 graus, termina em 150; a clavícula sobe até 23 graus
def sobe_ombro(x,graus=None,kc=None):
    """gira a clavícula e leva o braço inteiro junto (translação); devolve por lado quanto o ombro andou"""
    D={}
    for l,s_ in LR:
        o,A,E=(x.osso(l+b,kc) for b in('Shoulder','Arm','ForeArm')); up=nrm(x.osso('Neck',kc)-x.osso('Spine1',kc)); la=x.osso('LeftArm',kc)-x.osso('RightArm',kc); la=nrm(la-up*(la*up).sum(1)[:,None])*s_; fr=np.cross(la,up)*1.
        el=np.degrees(np.arccos(np.clip((nrm(E-A)*-up).sum(1),-1,1))); a,b,g=CLAV; w=np.clip((el-a)/(b-a),0,1); w=w*w*(3-2*w); t=np.radians(g if graus is None else graus)*w; ax=nrm(np.cross(la,up)); dA=np.zeros((x.N,3)); br=[i for i,n in enumerate(x.nm) if n.startswith((l+'Arm',l+'ForeArm',l+'Hand'))]; iS=x.nm.index(l+'Shoulder')
        for n in range(x.N):
            R=rot_(ax[n],t[n]); O=(x.Q[n]['corpos'][kc] if kc is not None else x.Q[n])['ossos']; M=np.array(O[iS],float).reshape(4,4).T; T=np.eye(4); T[:3,:3]=R; T[:3,3]=o[n]-R@o[n]; O[iS]=[float(v) for v in (T@M).T.ravel()]; dA[n]=T[:3,:3]@A[n]+T[:3,3]-A[n]
            for i in br: O[i][12]+=float(dA[n,0]); O[i][13]+=float(dA[n,1]); O[i][14]+=float(dA[n,2])
        D[l]=dA
    return D
def haste_gravitron(x):
    """haste da plataforma: base parada no chão, a parte de cima acompanha a plataforma (antes a ponta de baixo entrava no chão)"""
    y=x.P(92)[:,1]; A=x.A(92); a,b=(A[:,:3,3]+A[:,:3,1]*q for q in(y.min(),y.max())); hi=np.where((a[:,1]>b[:,1])[:,None],a,b); lo=np.where((a[:,1]>b[:,1])[:,None],b,a)
    lo=np.tile([lo[:,0].mean(),.05,lo[:,2].mean()],(x.N,1)); v=hi-lo; L=np.linalg.norm(v,axis=1); u=v/L[:,None]; r=nrm(np.cross(u,[1.,0,0])); h=np.ptp(y); B=np.tile(np.eye(4),(x.N,1,1))
    B[:,:3,0]=np.cross(u,r); B[:,:3,1]=u*(L/h)[:,None]; B[:,:3,2]=r; B[:,:3,3]=lo-u*(L/h*y.min())[:,None]; x.poeA(92,B)
def ritmo(x,modo,extra=()):
    """ombro que sobe com o braço, sem tirar a mão do lugar certo. cada: cada mão leva o seu peso; junto: barra ou peso para as duas mãos; corpo: barra fixa, quem desce é o corpo; livre: mão solta; fixa: mão parada, só o cotovelo se ajeita; piso: a mão desliza no chão; gira: alavanca da máquina (extra = peças, pino)"""
    W0={l:x.osso(l+'Hand').copy() for l,_ in LR}; seg={l:segura(x,l) for l,_ in LR} if modo in('cada','junto') else {}; D=sobe_ombro(x); m=(D['Left']+D['Right'])/2; m=m*[0,1,1]
    if modo=='cada':
        for l,_ in LR:
            g,o,cb=seg[l]
            if 'maquina' in x.slug: g=[{'Left':106,'Right':108}[l]]; o=x.centro(g[0])
            if l=='Right' and set(g)&set(seg['Left'][0]): continue
            if x.slug=='triceps-frances-unilateral' and l=='Right': ik(x,l,W0[l]+D['Left']); continue      # a mão de apoio acompanha o cotovelo que ela segura
            x.move(g,D[l])
            for k in list(cb)+[k for k in extra if np.sign(x.centro(k)[0,0])==(1 if l=='Left' else -1)]: segue_cabo(x,k,o,D[l])
    elif modo=='junto':
        feito=set(); sm='smith' in x.slug; m=m*[0,1,0] if sm else m
        for l,_ in LR:
            g,o,cb=seg[l]
            if sm: y0=np.ptp(o[:,1]); g=list(g)+[k for k in range(88,len(x.M)) if k not in g and x.Q[0]['ap'][k] and x.M[k]['pos'] and abs(np.ptp(x.A(k)[:,1,3])-y0)<.05]
            x.move([k for k in g if k not in feito],m); feito|=set(g)
            for k in list(cb)+list(extra):
                if k not in feito: feito.add(k); segue_cabo(x,k,o,m)
        for l,_ in LR: ik(x,l,W0[l]+m)
    elif modo=='corpo':
        for n,q in enumerate(x.Q):
            for o in q['ossos']: o[13]-=float(m[n,1]); o[14]-=float(m[n,2])
        x.move([k for k in range(4) if x.Q[0]['ap'][k]]+list(extra),-m)
        for l,_ in LR: ik(x,l,W0[l])
    elif modo=='fixa':
        for l,_ in LR: ik(x,l,W0[l])
    elif modo=='piso':
        for l,_ in LR: W=x.osso(l+'Hand').copy(); W[:,1]=W0[l][:,1]; ik(x,l,W)
    elif modo=='gira':
        ks,piv=extra; o=np.array(piv,float); pt=(W0['Left']+W0['Right'])/2; r=(pt-o)*[0,1,1]; g=np.cross(r,m)[:,0]/(r*r).sum(1)
        for n,q in enumerate(x.Q):
            T=np.eye(4); c_,s_=np.cos(g[n]),np.sin(g[n]); T[1:3,1:3]=[[c_,-s_],[s_,c_]]; T[:3,3]=o-T[:3,:3]@o
            for k in ks: q['ap'][k]=[round(float(t),6) for t in (T@np.array(q['ap'][k],float).reshape(4,4).T).T.ravel()]
            for l in W0: W0[l][n]=T[:3,:3]@W0[l][n]+T[:3,3]
        for l,_ in LR: ik(x,l,W0[l])
RITMO={**{s:('cada',) for s in('desenvolvimento-halteres','desenvolvimento-arnold','volta-ao-mundo','puxada-unilateral')},'desenvolvimento-maquina':('cada',(105,107)),'desenvolvimento-maquina-neutra':('cada',(105,107)),
 **{s:('junto',) for s in('push-press','desenvolvimento-militar','desenvolvimento-barra-sentado','desenvolvimento-smith','pullover-halter','pullover-barra','triceps-frances-em-pe','triceps-frances-sentado','triceps-frances-polia','puxada-nuca','puxada-fechada','puxada-aberta','puxada-bem-aberta','puxada-supinada','puxada-triangulo','pulldown-bracos-barra','pulldown-bracos-corda','pulldown-bracos-comparacao')},
 **{s:('corpo',) for s in('barra-fixa','barra-fixa-supinada','abdominal-na-barra','elevacao-pernas-suspenso')},'gravitron':('corpo',(91,92)),**{s:('livre',) for s in('polichinelo','v-up','dead-bug','bird-dog','burpee')},'postura-crianca':('piso',),
 **{s:('fixa',) for s in('elevacao-pernas-banco','abdominal-crunch','abdominal-declinado','bicicleta-solo','crossover-alturas')},'supino-inclinado-halteres':('cada',),'supino-inclinado-barra':('junto',),'supino-inclinado-smith':('junto',),'maior-alongamento':('livre',),'triceps-frances-unilateral':('cada',),'pulldown-maquina':('gira',((135,137,138,139,140,141,142,144,145,146,147,148),(0,2.16,-.62)))}
def rot_(a,t):
    K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]); return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
def ajusta(slug,c,Q):
    """muda cena e quadros no lugar; devolve as opções das mãos"""
    x=X(slug,c,Q); j=AJ.get(slug,{}); emendas(x); alisa(x,.32 if slug in('crossover-polia-baixa','crossover-polia-media') else .085); joelhos(x); ao_chao(x); pisa(x,**PISA[slug]) if slug in PISA else 0; [pe_solto(x,l,.022) for l,_ in LR] if slug=='prancha-lateral' else 0; ANTES.get(slug,lambda x:0)(x)
    if slug in AFASTA: afasta(x)
    if 'ampl' in j:
        try: ampl(x,*j['ampl'])
        except TypeError:
            if x.fps>50 or x.N>280: raise      # trecho curto de conferência, sem movimento: nada a esticar
    estribos(x)
    for k,d in j.get('desloca',{}).items(): x.move(x.capa(int(k)),d)
    e=j.get('encosto')
    if e: x.roda(e['ks'],e['piv'],(1,0,0),e['graus'],e['d'])
    for k,(fx,fy,fz) in j.get('escala',{}).items():      # peça mais estreita ou mais curta, no referencial dela, em torno do próprio centro
        k=int(k); P=x.P(k); o=(P.max(0)+P.min(0))/2; c['meshes'][k]['pos']=[round(float(v),5) for v in ((P-o)*[fx,fy,fz]+o).ravel()]
    if slug in F: F[slug](x)
    if slug in RITMO:
        if Q[0].get('corpos'):      # dois bonecos: um de cada vez
            for kc in range(len(Q[0]['corpos'])):
                g_=[(q['ossos'],q.pop('corpos')) for q in Q]
                for q,(_,cs) in zip(Q,g_): q['ossos']=cs[kc]['ossos']
                ritmo(x,*RITMO[slug])
                for q,(o_,cs) in zip(Q,g_): cs[kc]['ossos']=q['ossos']; q['ossos']=o_; q['corpos']=cs
        else: ritmo(x,*RITMO[slug])
        if slug=="gravitron": haste_gravitron(x)
    olhos(x)
    if slug in BANCO: sobe_banco(x,*BANCO[slug])
    if slug=='elevacao-pelvica-maquina': pelvica(x)
    if slug=='hip-thrust-smith': almofada(x,165)
    if slug in GIRO: x.gira_cam(GIRO[slug])
    if slug in GIRO2: x.gira_cam(GIRO2[slug],ja=True)
    if slug in GIRO3: gira_fora(x,GIRO3[slug])
    if slug=='voador-inverso':      # estrutura mais larga: os braços abriam por dentro das colunas
        for k in[k for k in range(88,len(x.M)) if x.Q[0]['ap'][k] and np.allclose(np.ptp(x.W(k),0),[.08,1.9,.08],atol=.02)]: x.move([k],(np.sign(x.centro(k)[0,0])*.27,0,0))
        for k,f_ in((96,1.5),(97,1.45)): x.poeA(k,np.diag([f_,1.,1.,1.])@x.A(k))
    alca(x); escoras(x); eixos(x)
    import maquinas; maquinas.aplica(x)
    import enquadra_cam; enquadra_cam.enquadra(x); enquadra_cam.aberta(x)
    r={k:v for k,v in j.items() if k not in('desloca','encosto','escala','ampl')}; r.update(x.aj); return r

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
