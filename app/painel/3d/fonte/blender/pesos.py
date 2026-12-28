# pesos da pele no quadril: alisa a passagem tronco-coxa, que vinha serrilhada e rasgava o short com o quadril dobrado
import numpy as np
def quadril(V,T,J,W,y0=-.30,y1=.36,it=60):
    """V em repouso (y=0 perto do umbigo). Devolve J,W com os pesos alisados na faixa do quadril; fora dela nada muda."""
    y=V[:,1]; ax=np.abs(V[:,0]); f=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); m=f(y0,y0+.10,y)*(1-f(y1-.10,y1,y))*(ax<.27)
    return difunde(V,T,J,W,m,it)
def ombros(V,T,J,W,it=90):
    """passagem tronco-ombro-braço: some a costura que aparecia ao lado da coluna e suaviza a dobra da axila com o braço no alto"""
    f=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); x,y,z=np.abs(V[:,0]),V[:,1],V[:,2]; m=f(.12,.26,y)*(1-f(.66,.74,y))*(1-f(.30,.37,x)); return difunde(V,T,J,W,m,it)
def punhos(V,J,W,nomes,INV,a=-.052,b=.036):
    """passagem antebraço-mão: a mão e o braço são malhas separadas; as duas recebem a mesma mistura, só pela altura no punho, e a emenda não abre nem faz degrau"""
    ix={n.replace('mixamorig',''):i for i,n in enumerate(nomes)}; P=np.array([np.linalg.inv(m)[:3,3] for m in INV]); V=np.asarray(V)[:,:3]; J=J.copy(); W=W.copy()
    for l in ('Left','Right'):
        iF,iH=ix[l+'ForeArm'],ix[l+'Hand']; E,H=P[iF],P[iH]; u=(H-E)/np.linalg.norm(H-E); t=(V-H)@u; r=np.linalg.norm((V-H)-t[:,None]*u,axis=1); s=(W*((J==iF)|(J==iH))).sum(1); q=np.where((t>a-.08)&(t<b+.05)&(r<.10)&(s>.02))[0]
        x=np.clip((t[q]-a)/(b-a),0,1); x=x*x*(3-2*x); Jq,Wq=J[q],W[q]; x0=(Wq*(Jq==iH)).sum(1)/s[q]; sm=lambda v:v*v*(3-2*v); mi=sm(np.clip((t[q]-(a-.075))/.05,0,1))*(1-sm(np.clip((t[q]-b)/.045,0,1))); x=x0*(1-mi)+x*mi; fora=~((Jq==iF)|(Jq==iH)); Wq=Wq*fora*sm(np.clip((t[q]+.004)/.050,0,1))[:,None];   # peso de dedo só começa depois do punho: na emenda ele fazia pregas
        o=np.argsort(-Wq,axis=1); Jq=np.take_along_axis(Jq,o,1); Wq=np.take_along_axis(Wq,o,1); Jq[:,-1]=iF; Jq[:,-2]=iH; res=1-Wq[:,:-2].sum(1); Wq[:,-1]=res*(1-x); Wq[:,-2]=res*x; J[q]=Jq; W[q]=Wq
    return J,W
def polegar(V,T,J,W,nomes,INV,it=30):
    """prega entre o polegar e a palma: alisa os pesos só na dobra (média entre vizinhos de verdade, não no espaço, para o polegar não grudar na palma)"""
    ix={n.replace('mixamorig',''):i for i,n in enumerate(nomes)}; P=np.array([np.linalg.inv(m)[:3,3] for m in INV]); V=np.asarray(V)[:,:3]; J=J.copy(); W=W.copy()
    for l in ('Left','Right'):
        a,b=P[ix[l+'HandThumb2']],P[ix[l+'HandIndex1']]; c=.55*a+.45*b; r=np.linalg.norm(V-c,axis=1); m=np.clip(1-(r-.022)/.020,0,1); m=m*m*(3-2*m); J,W=difunde(V,T,J,W,m,it,grade_=False)
    return J,W
def difunde(V,T,J,W,m,it,grade_=True):
    reg=np.where(m>0)[0]; pos=np.full(len(V),-1); pos[reg]=np.arange(len(reg)); E=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); E=pos[E]; E=E[(E>=0).all(1)]; E=np.unique(np.sort(E,1),axis=0)
    # vértices duplicados na mesma posição andam juntos
    B=np.unique(J[reg]); ib=np.full(J.max()+1,-1); ib[B]=np.arange(len(B)); D=np.zeros((len(reg),len(B)),np.float32)
    for k in range(J.shape[1]): np.add.at(D,(np.arange(len(reg)),ib[J[reg,k]]),W[reg,k])
    a=np.r_[E[:,0],E[:,1]]; b=np.r_[E[:,1],E[:,0]]; o=np.argsort(a,kind='stable'); a,b=a[o],b[o]; gr=np.bincount(a,minlength=len(reg)); ini=np.r_[0,np.cumsum(gr)[:-1]]; tem=gr>0; S=D.copy(); mm=m[reg].astype(np.float32)[:,None]
    for _ in range(it):
        A=np.add.reduceat(S[b],ini[tem],axis=0)/gr[tem][:,None]; S[tem]+=.62*mm[tem]*(A-S[tem])
    # segunda passada, no espaço: uma grade de 14 mm desfocada tira o ruído de um vértice para o outro, que amassava a pele da virilha
    if grade_: P=V[reg]; Sg=grade(P,S,.014,1.5,P[:,0],P[:,1]); S=S*(1-mm**.5)+Sg*mm**.5
    n=max(8,J.shape[1]); J=np.pad(J,((0,0),(0,n-J.shape[1]))); W=np.pad(W,((0,0),(0,n-W.shape[1]))); S=np.pad(S,((0,0),(0,max(0,n-S.shape[1])))); B=np.pad(B,(0,max(0,n-len(B)))); o=np.argsort(-S,axis=1)[:,:n]; w=np.take_along_axis(S,o,1); w/=np.maximum(w.sum(1,keepdims=True),1e-9); J[reg]=B[o]; W[reg]=w; return J,W
def grade(P,S,h,sig,x,y,virilha=-.02):
    """média no espaço (grade desfocada + interpolação). Abaixo da virilha cada perna é tratada sozinha"""
    o=P.min(0)-4*h; dim=np.ceil((P.max(0)+4*h-o)/h).astype(int)+2; u=(P-o)/h; i0=np.floor(u).astype(int); f=u-i0; K=S.shape[1]; r=int(np.ceil(3*sig)); k=np.exp(-.5*(np.arange(-r,r+1)/sig)**2)
    cantos=[(a,b,c) for a in (0,1) for b in (0,1) for c in (0,1)]; pe=[np.prod([f[:,z] if q[z] else 1-f[:,z] for z in range(3)],axis=0) for q in cantos]; id_=[np.ravel_multi_index(tuple((i0+np.array(q)).T),dim) for q in cantos]; tam=int(np.prod(dim))
    def passa(m):
        num=[]; 
        def borra(g):
            g=g.reshape(dim)
            for a in range(3): g=np.apply_along_axis(lambda v:np.convolve(v,k,'same'),a,g)
            return g.ravel()
        den=borra(sum(np.bincount(i[m],w[m],tam) for i,w in zip(id_,pe))); D=sum(den[i]*w for i,w in zip(id_,pe)); out=np.empty_like(S)
        for c in range(K):
            if S[m,c].max(initial=0)<1e-4: out[:,c]=0; continue
            g=borra(sum(np.bincount(i[m],w[m]*S[m,c],tam) for i,w in zip(id_,pe))); out[:,c]=sum(g[i]*w for i,w in zip(id_,pe))/np.maximum(D,1e-9)
        return out
    tudo=passa(np.ones(len(P),bool)); e,d=passa(x>=0),passa(x<0); lado=np.where((x>=0)[:,None],e,d); t=np.clip((y-virilha)/.10,0,1)[:,None]; t=t*t*(3-2*t); return lado*(1-t)+tudo*t
