# pesos da pele no quadril: alisa a passagem tronco-coxa, que vinha serrilhada e rasgava o short com o quadril dobrado
import numpy as np
def quadril(V,T,J,W,y0=-.30,y1=.22,it=380):
    """V em repouso (y=0 perto do umbigo). Devolve J,W com os pesos alisados na faixa do quadril; fora dela nada muda."""
    y=V[:,1]; ax=np.abs(V[:,0]); f=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); m=f(y0,y0+.10,y)*(1-f(y1-.08,y1,y))*(ax<.27)
    reg=np.where(m>0)[0]; pos=np.full(len(V),-1); pos[reg]=np.arange(len(reg)); E=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); E=pos[E]; E=E[(E>=0).all(1)]; E=np.unique(np.sort(E,1),axis=0)
    # vértices duplicados na mesma posição andam juntos
    B=np.unique(J[reg]); ib=np.full(J.max()+1,-1); ib[B]=np.arange(len(B)); D=np.zeros((len(reg),len(B)),np.float32)
    for k in range(J.shape[1]): np.add.at(D,(np.arange(len(reg)),ib[J[reg,k]]),W[reg,k])
    a=np.r_[E[:,0],E[:,1]]; b=np.r_[E[:,1],E[:,0]]; o=np.argsort(a,kind='stable'); a,b=a[o],b[o]; gr=np.bincount(a,minlength=len(reg)); ini=np.r_[0,np.cumsum(gr)[:-1]]; tem=gr>0; S=D.copy(); mm=m[reg].astype(np.float32)[:,None]
    for _ in range(it):
        A=np.add.reduceat(S[b],ini[tem],axis=0)/gr[tem][:,None]; S[tem]+=.62*mm[tem]*(A-S[tem])
    n=J.shape[1]; o=np.argsort(-S,axis=1)[:,:n]; w=np.take_along_axis(S,o,1); w/=np.maximum(w.sum(1,keepdims=True),1e-9); J=J.copy(); W=W.copy(); J[reg]=B[o]; W[reg]=w; return J,W
