# Braço anatômico: (1) escolhe, no vídeo inteiro, a posição do cotovelo que respeita os limites de giro do antebraço e do ombro, com a mão parada
# no lugar; (2) o cotovelo dobra como dobradiça e o giro da mão se espalha pelo antebraço (e o do úmero pelo braço). Mão e dedos não mudam.
import numpy as np
LIM_P=np.radians(80); LIM_T=np.radians(105)      # antebraço: 80° para cada lado do neutro; úmero: 105° em relação à clavícula
def dot(a,b): return (a*b).sum(-1)
def nrm(v): return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-12)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def gira(v,ax,t):   # v e ax (...,3), t (...)
    c=np.cos(t)[...,None]; s=np.sin(t)[...,None]; return v*c+np.cross(ax,v)*s+ax*(dot(ax,v)[...,None])*(1-c)
def ang(ax,a,b): a=a-ax*dot(a,ax)[...,None]; b=b-ax*dot(b,ax)[...,None]; return np.arctan2(dot(np.cross(a,b),ax),dot(a,b))
def arco(v,de,pa):  # gira v pelo menor arco que leva de -> pa
    c=np.cross(de,pa); s=np.linalg.norm(c,axis=-1); ax=c/np.maximum(s,1e-9)[...,None]; return gira(v,ax,np.arctan2(s,dot(de,pa)))
def base(a,h): h=nrm(h-a*dot(h,a)[...,None]); return np.stack([a,h,np.cross(a,h)],-1)
def ortog(M): u,_,w=np.linalg.svd(M); return u@w
wrap=lambda x:(x+np.pi)%(2*np.pi)-np.pi
def ramo(x,fps,lim=np.radians(205)):
    """o giro acumulado nunca passa de pouco mais de meia volta: além disso a pele torce como um pano; volta para o lado mais curto em 0,2 s"""
    if np.abs(x).max()<lim: return x
    y=x.copy(); k=-2*np.pi*np.round(x[0]/(2*np.pi)); troca=[]
    for n in range(len(x)):
        if abs(x[n]+k)>lim: k=-2*np.pi*np.round(x[n]/(2*np.pi)); troca.append(n)
        y[n]=x[n]+k
    if troca and len(x)>3: m=max(1,int(round(fps*.1))); w=np.hanning(2*m+3)[1:-1]; z=np.convolve(np.pad(y,m,'edge'),w/w.sum(),'valid'); q=np.zeros(len(x)); [q.__setitem__(slice(max(0,n-2*m),n+2*m+1),1.) for n in troca]; q=np.convolve(np.pad(q,m,'edge'),w/w.sum(),'valid'); y=y*(1-q)+z*q
    return y
class Braco:
    def __init__(s,nomes,INV,V=None,J=None,W=None):
        ix={n.replace('mixamorig',''):i for i,n in enumerate(nomes)}; s.L=[]; P=np.array([np.linalg.inv(m)[:3,3] for m in INV])
        for l in ('Left','Right'):
            iS,iA,iF,iH=(ix[l+k] for k in ('Shoulder','Arm','ForeArm','Hand')); S0,E0,W0=P[iA],P[iF],P[iH]; a0,f0=nrm(E0-S0),nrm(W0-E0); h0=nrm(np.cross(a0,f0))
            g=dict(iS=iS,iA=iA,iF=iF,iH=iH,S0=S0,E0=E0,W0=W0,a0=a0,f0=f0,h0=h0,fi0=float(ang(h0,a0,f0)),A0=base(a0,h0),l=l)
            if V is not None:
                wa=(W*(J==iA)).sum(1); wf=(W*(J==iF)).sum(1); id_=np.where(wa+wf>1e-4)[0]; v=V[id_,:3]
                wh=(W*(J==iH)).sum(1)[id_]; pu=np.where((wh>1e-4)&(wf[id_]>1e-4))[0]; g.update(pu=pu,wh=wh[pu],xh=wh[pu]/(wh[pu]+wf[id_][pu]))
                g.update(id=id_,v=v,wt=(wa+wf)[id_],w=(wf/(wa+wf+1e-12))[id_],ua=(v-S0)@a0/np.linalg.norm(E0-S0),uf=(v-E0)@f0/np.linalg.norm(W0-E0))
            s.L.append(g)
    def _geo(s,g,K):   # K (N,ossos,4,4)
        p=lambda i,x:np.einsum('nij,j->ni',K[:,i,:3,:3],x)+K[:,i,:3,3]
        S,E,W=p(g['iA'],g['S0']),p(g['iF'],g['E0']),p(g['iH'],g['W0']); RA,RH,RS=(ortog(K[:,i,:3,:3]) for i in (g['iA'],g['iH'],g['iS']))
        a,f=nrm(E-S),nrm(W-E); cr=np.cross(a,f); sn=np.linalg.norm(cr,axis=1); fl=np.arctan2(sn,dot(a,f)); ex=nrm(W-S)
        hb=RA@g['h0']; hb=nrm(hb-a*dot(hb,a)[:,None]); hc=np.where(sn[:,None]>1e-5,cr/np.maximum(sn,1e-9)[:,None],hb)
        d=ang(a,hb,hc); w=ss(np.radians(6),np.radians(22),fl); do=np.where(w>.6)[0]      # braço quase esticado: vale o plano em que ele dobra antes e depois; com o plano do osso a dobradiça às vezes virava ao contrário e torcia o antebraço inteiro
        di=np.interp(np.arange(len(d)),do,np.unwrap(d[do])) if len(do) else np.zeros(len(d)); h=gira(hb,a,di+wrap(d-di)*w)
        return dict(S=S,E=E,W=W,a=a,f=f,h=h,fl=fl,ex=ex,hH=RH@g['h0'],fH=nrm(RH@g['f0']),hS=RS@g['h0'],aS=nrm(RS@g['a0']),esc=np.cbrt(np.abs(np.linalg.det(K[:,g['iA'],:3,:3]))))
    @staticmethod
    def _giros(G,th):  # th (N,M): giro do cotovelo em torno da linha ombro-punho -> psi, tau
        u=lambda v:np.broadcast_to(v[:,None],(th.shape[0],th.shape[1],3)); ex=u(G['ex']); a,f,h=(gira(u(G[k]),ex,th) for k in 'afh')
        psi=ang(f,h,arco(u(G['hH']),u(G['fH']),f)); tau=ang(a,arco(u(G['hS']),u(G['aS']),a),h); return a,f,h,psi,tau
    def resolve(s,K,fps=30.,ligado=True):
        """K de todos os quadros: devolve por lado a sequência de giros do cotovelo (programação dinâmica, depois alisada)."""
        out=[]; N=len(K)
        for g in s.L:
            G=s._geo(g,K)
            if ligado:
                T=np.radians(np.arange(-150,151,5.)); th=np.broadcast_to(T,(N,len(T))); _,_,_,psi,tau=s._giros(G,th)
                ref=np.median(np.unwrap(psi[:,len(T)//2])); exc=lambda x,L:np.maximum(np.abs(x)-L,0)
                C=6*exc(psi,LIM_P)**2+3*exc(tau,LIM_T)**2+getattr(s,'peso',1.)*T**2*(.035+.065*ss(.15,.7,G['fl'])+1.1*ss(1.0,1.75,G['fl']))[:,None]   # braço bem dobrado quase não muda de lugar
                D=C[0].copy(); V=np.zeros((N,len(T)),int); kt=1.2*(fps/30.)
                for n in range(1,N):
                    dp=wrap(psi[n][None]-psi[n-1][:,None]); dt=wrap(tau[n][None]-tau[n-1][:,None]); A=D[:,None]+kt*(dp**2+dt**2+.5*(T[None]-T[:,None])**2*4); V[n]=A.argmin(0); D=A.min(0)+C[n]
                k=np.zeros(N,int); k[-1]=D.argmin()
                for n in range(N-1,0,-1): k[n-1]=V[n][k[n]]
                t=T[k]; m=max(1,int(round(fps*.18))); w=np.hanning(2*m+3)[1:-1]; t=np.convolve(np.pad(t,m,'edge'),w/w.sum(),'valid')
            else: t=np.zeros(N)
            a,f,h,psi,tau=(x[:,0] for x in s._giros(G,t[:,None])); q=G['S']+gira(G['E']-G['S'],G['ex'],t)
            out.append(dict(S=G['S'],E=q,a=a,f=f,h=h,fl=G['fl'],psi=np.unwrap(psi) if N>1 else psi,tau=np.unwrap(tau) if N>1 else tau,th=t,esc=G['esc'],W=G['W'],fH=G['fH'],aS=G['aS'],KH=K[:,g['iH'],:3,:]))
            o=out[-1]
            for k_,x_ in (('psi',psi),('tau',tau)):   # dentro do possível, vale o ângulo direto; só desenrola quando a pose passa de meia volta
                o[k_]=x_ if np.abs(x_).max()<np.radians(150) else o[k_]-2*np.pi*np.round(np.median(o[k_])/(2*np.pi))
                o[k_]=ramo(o[k_],fps)
        return out
    def aplica(s,R,n,X,Xsem):
        X0=X.copy()      # cada braço troca só a sua parte: antes o segundo refazia do zero a pele perto da coluna e deixava um risco nas costas
        for g,m in zip(s.L,R):
            A=base(m['a'][n],m['h'][n])@g['A0'].T*m['esc'][n]; S,E=m['S'][n],m['E'][n]; v=(g['v']-g['S0'])@A.T+S; ua,uf,w=g['ua'],g['uf'],g['w']
            r=lambda v,o,ax,t:o+gira(v-o,np.broadcast_to(ax,v.shape),np.broadcast_to(t,v.shape[:1]))
            v=r(v,S,m['a'][n],-m['tau'][n]*(1-(.12+.88*ss(.05,.85,ua))))      # o ombro recebe só parte do giro do úmero
            v=r(v,E,m['h'][n],w*(m['fl'][n]-g['fi0']))                          # dobradiça
            f1=gira(m['a'][n],m['h'][n],m['fl'][n]); cx=np.cross(f1,m['f'][n]); sx=np.linalg.norm(cx)      # braço quase esticado: a dobradiça não aponta bem para o punho e sobrava um degrau de até 4 cm na emenda; o que falta vai no cotovelo
            if sx>1e-6: v=r(v,E,cx/sx,w*np.arctan2(sx,f1@m['f'][n]))
            v=r(v,E,m['f'][n],m['psi'][n]*ss(.10,1.05,uf)*w)                    # giro da mão ao longo do antebraço
            pu=g['pu']; W=m['W'][n]; cx=np.cross(m['f'][n],m['fH'][n]); sx=np.linalg.norm(cx); X_=None
            if sx>.02 and len(pu):      # punho dobrado: a pele faz a curva por ângulo, como uma dobradiça larga; a média reta amassava a pele do dorso
                be=np.arctan2(sx,m['f'][n]@m['fH'][n]); ax=cx/sx; x=g['xh']; h=g['v'][pu]@m['KH'][n][:,:3].T+m['KH'][n][:,3]; X_=(r(h,W,ax,-be*(1-x))-h)*g['wh'][:,None]; v=v.copy(); v[pu]=r(v[pu],W,ax,be*x)
            base_=Xsem(g['id'],(g['iA'],g['iF'])); wt=g['wt']; aS=m.get('aS')
            if aS is not None:      # braço acima do ombro: a média reta entre tronco e braço amassava o deltoide numa dobra; aqui a pele acompanha o giro em volta da articulação e mantém o volume
                cx=np.cross(aS[n],m['a'][n]); sx=np.linalg.norm(cx); th=np.arctan2(sx,aS[n]@m['a'][n]); f_=float(ss(np.radians(82),np.radians(104),th)); q=np.where((wt>.004)&(wt<.996)&(g['ua']<.9)&(g['w']<.05))[0]
                if f_>0 and sx>1e-3 and len(q):
                    w_=wt[q]; r0=base_[q]/(1-w_)[:,None]-S; ax=cx/sx; p1=gira(r0,np.broadcast_to(ax,r0.shape),np.full(len(q),th)); pw=gira(r0,np.broadcast_to(ax,r0.shape),th*w_); alvo=S+pw+w_[:,None]*(v[q]-S-p1); reto=base_[q]+v[q]*w_[:,None]; lado=ss(-.03,.05,r0@np.cross(ax,aS[n])); base_=base_.copy(); base_[q]+=(f_*(.28+.72*lado))[:,None]*(alvo-reto)      # embaixo, na axila, a pele estica quase reta
            X[g['id']]+=base_-X0[g['id']]+v*wt[:,None]
            if X_ is not None: X[g['id'][pu]]+=X_
        return X
