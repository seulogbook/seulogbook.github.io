# Mãos que seguram de verdade: acha a barra ou manopla que cada mão segura, encosta a palma nela, gira a mão em volta da barra até o punho
# ficar numa posição possível, e fecha cada dedo até tocar. Trabalha sobre as matrizes K (osso atual × repouso) de todos os quadros.
import numpy as np
from braco import nrm,dot,gira,ang,arco,ortog,ss,wrap,LIM_P,LIM_T,Braco
DED=('Index','Middle','Ring','Pinky'); ESP=(.0088,.0092,.0088,.0078)      # raio de cada dedo
def cilindros(meshes):
    """barras e manoplas da cena: malhas em forma de cilindro, no referencial da própria malha"""
    out=[]
    for k,G in enumerate(meshes):
        P=np.array(G['pos'],float).reshape(-1,3)
        if len(P)<12 or len(P)>6000: continue
        U=np.unique(P.round(5),axis=0); c=(U.max(0)+U.min(0))/2; best=None
        if len(U)<8: continue
        cand=[np.eye(3)[i] for i in range(3)]; w,v=np.linalg.eigh(np.cov((U-U.mean(0)).T)); cand+=[v[:,2],v[:,0]]
        for ax in cand:
            t=(U-c)@ax; r=np.linalg.norm((U-c)-t[:,None]*ax,axis=1); R=r.max(); L=t.max()-t.min(); lat=r>.5*R
            if L<.045 or not .007<R<.046 or L<1.4*R: continue
            if lat.mean()<.5 or r[lat].std()>.12*R: continue
            if best is None or L>best[2]: best=(c,ax,L,np.median(r[lat]))
        if best: out.append(dict(k=k,c=best[0],ax=best[1],L=best[2],r=float(best[3])))
    return out
def pontos(G,passo=.005,mx=60000):
    """pontos espalhados na superfície da malha (referencial da malha) + baricentro, para reconhecer corda, estribo e pegadas que não são cilindros inteiros"""
    P=np.array(G['pos'],float).reshape(-1,3); T=np.array(G['idx'],int).reshape(-1,3) if G.get('idx') else np.arange(len(P)//3*3).reshape(-1,3)
    A,B,C=P[T[:,0]],P[T[:,1]],P[T[:,2]]; ar=np.linalg.norm(np.cross(B-A,C-A),axis=1)/2; n=np.clip(np.ceil(ar/passo**2),1,4000).astype(int)
    if n.sum()>mx: n=np.maximum(1,(n*mx/n.sum()).astype(int))
    i=np.repeat(np.arange(len(T)),n); g=np.random.default_rng(1); u,v=g.random(len(i)),g.random(len(i)); q=u+v>1; u[q],v[q]=1-u[q],1-v[q]; return i,u,v,T
class Maos:
    def __init__(s,nomes,INV,cyl):
        s.ix={n.replace('mixamorig',''):i for i,n in enumerate(nomes)}; P=np.array([np.linalg.inv(m)[:3,3] for m in INV]); s.P=P; s.cyl=cyl; s.H={}
        for l in ('Left','Right'):
            w=P[s.ix[l+'Hand']]; k=[P[s.ix[l+'Hand'+d+'1']] for d in DED]; f=nrm(k[1]-w); lat=k[0]-k[3]; lat=nrm(lat-f*(lat@f)); m=np.cross(lat,f)*(1 if l=='Left' else -1)
            tip=P[s.ix[l+'HandMiddle3']]-k[1]; m=nrm(m); th=P[s.ix[l+'HandThumb3']]-w
            if th@m<0: m=-m      # o polegar de repouso fica do lado da palma
            s.H[l]=dict(w=w,f=f,lat=lat,m=m,HL=np.linalg.norm(k[1]-w),k=k,ch=[i for n,i in s.ix.items() if n.startswith(l+'Hand')],dedos=[[s.ix[f'{l}Hand{d}{j}'] for j in (1,2,3,4)] for d in DED],pol=[s.ix[f'{l}HandThumb{j}'] for j in (1,2,3,4)])
    def locais(s,l,K,AP,meshes,geo=None,raio=.052):
        """corda, estribo ou pegada soldada na máquina: olha só o pedaço de malha que passa pela palma e tira dele um cilindro curto.
        Malha rígida: um cilindro só, no referencial dela (mediana dos quadros). Malha que muda de forma (geo): um por quadro."""
        h=s.H[l]; N=len(K); KH=K[:,s.ix[l+'Hand']]; q=h['w']+h['f']*(h['HL']-.018)+h['m']*.022; pal=np.einsum('nij,j->ni',KH[:,:3,:3],q)+KH[:,:3,3]; lat=nrm(KH[:,:3,:3]@h['lat']); best=None
        for k,G in enumerate(meshes):
            if G['mat']['tipo']=='MeshLambertMaterial' or len(G['pos'])<36: continue
            vis=[n for n in range(N) if AP[n][k] is not None]
            if len(vis)<.3*N: continue
            muda=geo is not None and any(geo[n] and str(k) in geo[n] for n in vis); P=np.array(G['pos'],float).reshape(-1,3)
            if not muda:   # longe da mão o tempo todo: pula
                lo,hi=P.min(0),P.max(0); pl=np.array([np.linalg.inv(AP[n][k])@np.r_[pal[n],1] for n in vis])[:,:3]; e=np.cbrt(np.abs(np.linalg.det(AP[vis[0]][k][:3,:3]))); d=np.linalg.norm(np.maximum(0,np.maximum(lo-pl,pl-hi)),axis=1)*e
                if np.median(d)>.05: continue
            i,u,v,T=pontos(G); ach=[]; C=np.full((N,3),np.nan); A=np.full((N,3),np.nan); Rr=np.full(N,np.nan)
            for n in (vis if muda else vis[::max(1,len(vis)//24)]):
                Pn=P; g=geo[n].get(str(k)) if muda and geo[n] else None
                if g and len(g['p'])==P.size: Pn=np.array(g['p'],float).reshape(-1,3)
                S=Pn[T[i,0]]*(1-u-v)[:,None]+Pn[T[i,1]]*u[:,None]+Pn[T[i,2]]*v[:,None]; M=AP[n][k]; W=S@M[:3,:3].T+M[:3,3]; d=W-pal[n]; near=(np.linalg.norm(d,axis=1)<raio)
                if near.sum()<40: continue
                Z=W[near]; o=Z.mean(0); w,V=np.linalg.eigh(np.cov((Z-o).T)); ax=V[:,2]
                for _ in range(3): t=(Z-o)@ax; rr=(Z-o)-t[:,None]*ax; o=o+np.median(rr,0)*.0+rr.mean(0); r=np.linalg.norm(rr,axis=1)
                R=np.median(r)
                if not .004<R<.034 or r.std()>.42*R or w[2]<2.2*w[1] or abs(ax@lat[n])<.5: continue
                ach.append((n,o,ax,R)); C[n],A[n],Rr[n]=o,ax,R
            if len(ach)<(.3*len(vis) if muda else 4): continue
            if muda:
                bom=~np.isnan(Rr); idx=np.arange(N); C=np.stack([np.interp(idx,idx[bom],C[bom,z]) for z in range(3)],1); A0=A[bom]; A0=A0*np.where(dot(A0,A0[:1])<0,-1,1)[:,None]; A=nrm(np.stack([np.interp(idx,idx[bom],A0[:,z]) for z in range(3)],1)); cy=dict(k=k,c=None,ax=None,L=.12,r=float(np.nanmedian(Rr)),cf=C,af=A); nt=bom.sum()/len(vis)
            else:
                cs,as_=[],[]
                for n,o,ax,R in ach: I=np.linalg.inv(AP[n][k]); cs.append(I[:3,:3]@o+I[:3,3]); a=nrm(I[:3,:3]@ax); as_.append(a if a@nrm(I[:3,:3]@ach[0][2])>0 else -a)
                e=np.cbrt(np.abs(np.linalg.det(AP[ach[0][0]][k][:3,:3]))); cs=np.array(cs); cm=np.median(cs,0); am=nrm(np.median(as_,0))
                cy=dict(k=k,c=cm,ax=am,L=.12/e,r=float(np.median([x[3] for x in ach]))/e); nt=len(ach)/len(vis[::max(1,len(vis)//24)])
            if best is None or nt>best[0]+.1: best=(nt,cy)
        return best[1] if best else None
    def achar(s,l,K,AP):
        """por quadro: índice do cilindro que a mão segura (-1 se nenhum) e o cilindro no mundo. AP: (N,malhas) lista de matrizes ou None"""
        h=s.H[l]; N=len(K); KH=K[:,s.ix[l+'Hand']]; pt=lambda q:np.einsum('nij,j->ni',KH[:,:3,:3],q)+KH[:,:3,3]; R=ortog(KH[:,:3,:3]); lat=R@h['lat']; m=R@h['m']; f=R@h['f']
        # fechada? dobra média dos dedos em relação à mão
        fe=[]; 
        for d in h['dedos']:
            RD=ortog(K[:,d[1],:3,:3]); v0=nrm(s.P[d[2]]-s.P[d[1]]); fe.append(np.degrees(np.arccos(np.clip(dot(RD@v0,R@v0),-1,1))))
        fech=np.median(fe,0); esc=np.cbrt(np.abs(np.linalg.det(KH[:,:3,:3]))); palma=pt(h['w']+h['f']*(h['HL']-.018)+h['m']*.03)
        C=np.full((N,len(s.cyl)),9.); W=[]
        for j,cy in enumerate(s.cyl):
            M=np.array([a[cy['k']] if a[cy['k']] is not None else np.full((4,4),np.nan) for a in AP]); sc=np.cbrt(np.abs(np.linalg.det(M[:,:3,:3]))); c,ax,L,r=(cy['cf'],cy['af'],np.full(N,cy['L']),np.full(N,cy['r'])) if 'cf' in cy else (np.einsum('nij,j->ni',M[:,:3,:3],cy['c'])+M[:,:3,3],nrm(M[:,:3,:3]@cy['ax']),cy['L']*np.linalg.norm(M[:,:3,:3]@cy['ax'],axis=1),cy['r']*sc)
            t=dot(palma-c,ax); tc=np.clip(t,-L/2,L/2); d=np.linalg.norm(palma-c-ax*tc[:,None],axis=1); al=np.abs(dot(ax,lat)); C[:,j]=np.where(np.isnan(d),9,d+np.where(fech>50,.02,.12)*np.maximum(0,.85-al)-.15*r+.02*(np.abs(t)>L/2-.02)); W.append((c,ax,L,r,al))
        if not len(s.cyl): return np.full(N,-1),fech,None
        j=C.argmin(1); d=C[np.arange(N),j]; al=np.array([W[a][4][n] for n,a in enumerate(j)]); ok=((d<.062)&(al>.6)&(fech>22))|((d<.085)&(fech>50))|((d<.15)&(fech>50)&(al>.9))
        return np.where(ok,j,-1),fech,W
    def resolve(s,K,AP,fps=30.,bra=None,quais=None,meshes=None,geo=None,aj=None):
        aj=aj or {}; quais=aj.get('maos',quais)      # ajustes por exercício (ajustes.json)
        """devolve K novo (mãos e dedos) e um relato por mão"""
        K=K.copy(); N=len(K); T=np.arange(N); rel={}; s.cortes=s._cortes(K,fps); s._cotovelo(K,fps,bra,s.cortes)
        for g in bra.L:
            l=g['l']; h=s.H[l]
            if l in aj.get('poe',{}):
                o=dict(aj['poe'][l]); bar=o.pop('bar',None); s._poe(l,g,K,fps,**o)
                if bar is not None: s._dedos(l,K,np.asarray(bar[0],float),nrm(np.asarray(bar[1],float)),np.full(N,float(bar[2])),np.ones(N))
                rel[l]=dict(pega=0. if bar is None else 1.,fech=0.,posta=1); continue
            if l in aj.get('solta',{}):
                mx,cv=aj['solta'][l]; KH=K[:,g['iH']]; R=ortog(KH[:,:3,:3]); W0=np.einsum('nij,j->ni',KH[:,:3,:3],h['w'])+KH[:,:3,3]; E=np.einsum('nij,j->ni',K[:,g['iF'],:3,:3],g['E0'])+K[:,g['iF'],:3,3]; fo=nrm(W0-E); f=R@h['f']; an=np.arccos(np.clip(dot(fo,f),-1,1)); ex=nrm(np.cross(f,fo)); q=ss(.10,.26,W0[:,1]); al=np.maximum(0,an-np.radians(mx))*q
                Q=np.stack([gira(np.broadcast_to(np.eye(3)[i],(N,3)),ex,al) for i in range(3)],-1); D=np.zeros((N,4,4)); D[:,3,3]=1; D[:,:3,:3]=Q; D[:,:3,3]=W0-np.einsum('nij,nj->ni',Q,W0)
                for i in h['ch']: K[:,i]=D@K[:,i]
                rel[l]=dict(pega=0.,fech=0.,solta=float(np.degrees(al.max()))); continue
            if l in aj.get('abrir',{}): s._abre(l,K,aj['abrir'][l]); rel[l]=dict(pega=0.,fech=0.,aberta=1); continue
            if l in aj.get('barra',{}):      # barra dada pela cena: a mão vai até ela, esteja onde estiver
                b=aj['barra'][l]; fech=np.full(N,99.); j=np.zeros(N,int); W=[(np.broadcast_to(b[0],(N,3)).copy(),nrm(np.broadcast_to(b[1],(N,3)).copy()),np.full(N,.3),np.full(N,float(b[2])),np.ones(N))]
            else: j,fech,W=s.achar(l,K,AP)
            if aj.get('fechar'): fech=np.full(N,99.)
            pega=j>=0; rel[l]=dict(pega=float(pega.mean()),fech=float(np.median(fech)))
            if pega.mean()<.3 and np.median(fech)>50 and meshes is not None:      # mão fechada sem barra reconhecida: procura corda, estribo ou pegada
                cy=s.locais(l,K,AP,meshes,geo)
                if cy: guarda=s.cyl; s.cyl=guarda+[cy]; j,fech,W=s.achar(l,K,AP); s.cyl=guarda; pega=j>=0; rel[l]=dict(pega=float(pega.mean()),fech=float(np.median(fech)),local=cy['k'])
            if pega.mean()<.3 or (quais is not None and l not in quais): continue
            # um cilindro só por trecho: quem mais aparece na vizinhança de meio segundo
            jj=j.copy(); m=int(fps*.5)+1
            for n in range(N):
                q=j[max(0,n-m):n+m+1]; q=q[q>=0]; jj[n]=np.bincount(q).argmax() if len(q) else -1
            for n in range(1,N): jj[n]=jj[n] if jj[n]>=0 else jj[n-1]
            jj[jj<0]=jj[jj>=0][0]
            if pega.mean()>.6: pega=np.ones(N,bool)      # segurou a maior parte do vídeo: segura sempre
            g_=np.convolve(np.pad(pega.astype(float),m,'edge'),np.ones(m)/m,'same')[m:-m]; g_=ss(.25,.75,g_)
            c,ax,r=(np.array([W[a][i][n] for n,a in enumerate(jj)]) for i in (0,1,3)); r=np.nan_to_num(r,nan=.015); c=np.where(np.isnan(c),0,c); ax=np.where(np.isnan(ax),1,ax); bom=~np.isnan(np.array([W[a][0][n,0] for n,a in enumerate(jj)])); g_=g_*bom
            iH=g['iH']; KH=K[:,iH]; R=ortog(KH[:,:3,:3]); e=np.cbrt(np.abs(np.linalg.det(KH[:,:3,:3]))); lat=R@h['lat']
            for n in range(N):      # sentido da barra: o da mão original no começo de cada tomada; daí em diante, o do quadro anterior
                z=ax[n]@lat[n]
                if n in s.cortes or (fps<8 and abs(z)>.6): ax[n]=ax[n]*(np.sign(z) or 1.)
                elif ax[n]@ax[n-1]<0: ax[n]=-ax[n]
            q=dot(ax,lat); md=np.median(q[g_>.5]) if (g_>.5).any() else np.median(q); ax=ax if md>=0 else -ax; fechou=np.median(fech)>50; ax_=ax
            def tenta(ax):
                # alinha a mão com a barra (até 25° de diagonal some; mais que isso, corrige só parte) e encosta a palma
                an=np.arccos(np.clip(dot(ax,lat),-1,1)); eixo=nrm(np.cross(lat,ax)); al=an*(1. if fechou else np.where(an<np.radians(35),1.,.6))*g_
                G=lambda v:gira(v,eixo,al); f1,m1,l1=G(R@h['f']),G(R@h['m']),G(lat); W0=np.einsum('nij,j->ni',KH[:,:3,:3],h['w'])+KH[:,:3,3]
                pal=W0+f1*((h['HL']-.018)*e)[:,None]; tcen=dot(pal-c,ax); alvo=c+ax*tcen[:,None]      # ponto da barra na altura da mão
                S=np.einsum('nij,j->ni',K[:,g['iA'],:3,:3],g['S0'])+K[:,g['iA'],:3,3]; E=np.einsum('nij,j->ni',K[:,g['iF'],:3,:3],g['E0'])+K[:,g['iF'],:3,3]; La=np.linalg.norm(E-S,axis=1); Lf=np.linalg.norm(W0-E,axis=1)
                RS=ortog(K[:,g['iS'],:3,:3]); hS=RS@g['h0']; aS=nrm(RS@g['a0']); Hp=K[:,s.ix['Hips'],:3,:3]@s.P[s.ix['Hips']]+K[:,s.ix['Hips'],:3,3]; Nk=K[:,s.ix['Neck'],:3,:3]@s.P[s.ix['Neck']]+K[:,s.ix['Neck'],:3,3]
                prof=r+.0165*e/.9; B=np.radians(np.arange(-120,121,10.)); TH=np.radians(np.arange(-150,151,10.)); nb,nt=len(B),len(TH)
                def mao(b,I=slice(None)):     # b (N,M): mão girada em volta da barra -> punho e eixos
                    u=lambda v:np.broadcast_to(v[I][:,None],b.shape+(3,)); A=u(ax); f=gira(u(f1),A,b); m_=gira(u(m1),A,b); w=u(alvo)-m_*np.broadcast_to(prof[I][:,None,None],b.shape+(1,))-f*np.broadcast_to(((h['HL']-.018)*e)[I][:,None,None],b.shape+(1,)); return w,f,m_
                def braco(w,th,I=slice(None)):   # cotovelo: duas barras (La, Lf) com o plano original girado de th
                    S_,E0_,La_,Lf_=S[I],E[I],La[I],Lf[I]; v=w-S_[:,None]; d=np.linalg.norm(v,axis=-1); Lm=(La_+Lf_)[:,None]*.998; dd=np.clip(d,np.abs(La_-Lf_)[:,None]*1.02,Lm); ex=v/np.maximum(d,1e-9)[...,None]; x=(La_[:,None]**2-Lf_[:,None]**2+dd**2)/(2*dd); y=np.sqrt(np.maximum(La_[:,None]**2-x**2,0))
                    q=(E0_-S_)[:,None]-ex*dot((E0_-S_)[:,None],ex)[...,None]; q=nrm(q); q=gira(q,ex,th); return S_[:,None]+ex*x[...,None]+q*y[...,None],np.maximum(0,d-Lm),q,ex
                def custo(b,th,I=slice(None)):
                    w,f,m_=mao(b,I); E_,falta,q,ex=braco(w,th,I); a=nrm(E_-S[I][:,None]); fo=nrm(w-E_); cr=np.cross(a,fo); h_=np.where(np.linalg.norm(cr,axis=-1,keepdims=True)>1e-3,nrm(cr),np.cross(ex,q)*-1)
                    dob=np.arccos(np.clip(dot(fo,f),-1,1)); u=lambda v:np.broadcast_to(v[I][:,None],b.shape+(3,)); lt=u(l1); lt=arco(gira(lt,u(ax),b),f,fo)
                    # giro do antebraço: mão de repouso levada para o antebraço, comparada com a dobradiça
                    c0=ang(g['f0'],g['h0'],arco(h['lat'],h['f'],g['f0'])); psi=wrap(ang(fo,h_,lt)-c0); tau=ang(a,arco(u(hS),u(aS),a),h_)
                    # corpo: cotovelo e meio do antebraço fora do tronco
                    Hp_=Hp[I]; eT=Nk[I]-Hp_; LT=np.linalg.norm(eT,axis=1); eT=eT/LT[:,None]
                    def dtr(p): t=np.clip(dot(p-Hp_[:,None],eT[:,None]),0,LT[:,None]); return np.linalg.norm(p-Hp_[:,None]-eT[:,None]*t[...,None],axis=-1)
                    col=np.maximum(0,.17-dtr(E_))+np.maximum(0,.13-dtr((E_+w)/2))
                    fl=np.arccos(np.clip(dot(a,fo),-1,1)); ex_=lambda x,L:np.maximum(np.abs(x)-L,0)
                    if 'cot' in aj: tg=nrm(np.array(aj['cot'],float)*[1. if l=='Left' else -1.,1,1]); pq=1.6*(1-dot(nrm(E_-S[I][:,None]),np.broadcast_to(tg,E_.shape)))**2*9
                    else: pq=0.
                    pm=0. if l not in aj.get('palma',{}) else aj.get('ppalma',3.5)*(1-dot(m_,np.broadcast_to(np.asarray(aj['palma'][l],float),(N,3))[I][:,None]))**2
                    return pq+pm+5*ex_(psi,LIM_P)**2+3*ex_(tau,LIM_T)**2+2.2*ex_(dob if 'punho' not in aj else dob*np.sign(dot(fo,m_))-np.radians(aj['punho']),np.radians(28 if 'punho' not in aj else 10))**2+260*col**2+9000*falta**2+.10*b**2+(1. if l not in aj.get('palma',{}) and 'cot' not in aj else .3)*th**2*(.05+.06*ss(.15,.7,fl)+.25*ss(1.0,1.75,fl)),(w,f,m_,E_,psi,tau,dob)
                bb=np.repeat(B,nt)[None].repeat(N,0); tt=np.tile(TH,nb)[None].repeat(N,0); C=np.concatenate([custo(bb[q:q+160],tt[q:q+160],slice(q,q+160))[0] for q in range(0,N,160)]).reshape(N,nb,nt)
                def dp(C,x,k):
                    D=C[0].copy(); V=np.zeros(C.shape,int); t2=k*(x[None]-x[:,None])**2
                    for n in range(1,N): A=D[:,None]+t2; V[n]=A.argmin(0); D=A.min(0)+C[n]
                    o=np.zeros(N,int); o[-1]=D.argmin()
                    for n in range(N-1,0,-1): o[n-1]=V[n][o[n]]
                    return o
                q_=aj.get('rapido',1.); ib=dp(C.min(2),B,6*fps/3*q_); it=dp(C[T,ib],TH,3*fps/3*q_); mm=max(1,int(round(fps*.2))); ww=np.hanning(2*mm+3)[1:-1]; al_=lambda x:np.convolve(np.pad(x,mm,'edge'),ww/ww.sum(),'valid')
                return C[T,ib].min(1).mean() if False else float(np.mean(C[T,ib,it])),dict(ax=ax,al=al,eixo=eixo,alvo=alvo,custo=custo,braco=braco,ib=ib,it=it,al_=al_,W0=W0,S=S,E=E,La=La,Lf=Lf,R=R,B=B,TH=TH)
            op=[tenta(ax)]
            if (abs(md)<.5 or l in aj.get('palma',{})) and fechou: op.append(tenta(-ax)); 
            if len(op)>1: op[0]=(op[0][0]+(0 if md>.2 else -.0),op[0][1])
            Z=min(op,key=lambda o:o[0]) if 'lado' not in aj else op[min(aj['lado'],len(op)-1)]; ax,al,eixo,alvo,custo,braco,ib,it,al_,W0,S,E,La,Lf,R,B,TH=(Z[1][k] for k in ('ax','al','eixo','alvo','custo','braco','ib','it','al_','W0','S','E','La','Lf','R','B','TH')); rel[l]['lados']=[round(o[0],2) for o in op]
            b,th=al_(B[ib]),al_(TH[it]); b0=b*g_; th0=th*g_
            _,(w,f,m_,E_,psi,tau,dob)=custo(b0[:,None],th0[:,None]); w,f,m_,E_=w[:,0],f[:,0],m_[:,0],E_[:,0]
            w=W0+(w-W0)*g_[:,None]; E2=braco(w[:,None],th0[:,None])[0][:,0]; v=w-S; d=np.linalg.norm(v,axis=1); Lm=(La+Lf)*.998; wq=w; w=S+v*np.minimum(1,Lm/d)[:,None]; pux=al_(np.minimum(1,1.)*0+w[:,0]-wq[:,0]),al_(w[:,1]-wq[:,1]),al_(w[:,2]-wq[:,2]); pux=np.stack(pux,1)
            if l not in aj.get('barra',{}) and np.linalg.norm(pux,axis=1).max()>.003 and jj.max()<len(s.cyl): rel[l]['pux']=(s.cyl[int(np.bincount(jj).argmax())]['k'],pux); c=c+pux
            # matriz nova da mão: gira (alinhamento + volta na barra) e leva o punho ao lugar
            RT=lambda v:gira(gira(v,eixo,al),ax,b0); Q=np.stack([RT(np.broadcast_to(np.eye(3)[i],(N,3))) for i in range(3)],-1)     # (N,3,3)
            D=np.zeros((N,4,4)); D[:,3,3]=1; D[:,:3,:3]=Q; D[:,:3,3]=w-np.einsum('nij,nj->ni',Q,W0)
            for i in h['ch']: K[:,i]=D@K[:,i]
            # braço e antebraço só levam a posição do cotovelo e do punho; o giro sai de braco.py
            def leva(i,p0,p1,q0,q1):   # leva o osso i do segmento q0->q1 (atual) para p0->p1
                a_,b_=nrm(q1-q0),nrm(p1-p0); M=np.stack([arco(np.broadcast_to(np.eye(3)[k],(N,3)),a_,b_) for k in range(3)],-1); D=np.zeros((N,4,4)); D[:,3,3]=1; D[:,:3,:3]=M; D[:,:3,3]=p0-np.einsum('nij,nj->ni',M,q0); K[:,i]=D@K[:,i]
            leva(g['iA'],S,E2,S,E); leva(g['iF'],E2,w,E,W0)
            s._dedos(l,K,c,ax,r,g_)
            gd=np.degrees; rel[l].update(cil=int(np.bincount(jj).argmax()),raio=float(np.median(r)),punho=(float(np.percentile(gd(np.arccos(np.clip(dot(nrm(W0-E),R@h['f']),-1,1))),97)),float(np.percentile(gd(dob),97))),volta=float(gd(np.abs(b0).max())),cot=float(gd(np.abs(th0).max())),psi=float(np.percentile(np.abs(gd(psi)),97)),mex=float(np.linalg.norm(w-W0,axis=1).max()),falta=float(np.maximum(0,d-Lm).max()))
        return K,rel
    def _cortes(s,K,fps):
        """começo de cada tomada: quadros em que o corpo inteiro muda de lugar de uma vez"""
        p=np.einsum('nkij,kj->nki',K[:,:,:3,:3],np.array(s.P))+K[:,:,:3,3]; d=np.linalg.norm(np.diff(p,axis=0),axis=-1).mean(1); r=[0]
        for n in range(1,len(p)):
            v=max(d[n-2] if n>1 else 0,d[n] if n<len(d) else 0)
            if d[n-1]>.02 and d[n-1]>4*v+.01: r.append(n)
        return r
    def _cotovelo(s,K,fps,bra,cortes,jan=.30):
        """tira os pulos do cotovelo que vêm do app: o plano do braço passa a mudar aos poucos dentro de cada tomada"""
        if fps<8: return
        m=max(1,int(round(jan*fps/2))); ww=np.hanning(2*m+3)[1:-1]; ww/=ww.sum(); lim=list(cortes)+[len(K)]
        for g in bra.L:
            iA,iF=g['iA'],g['iF']; S=np.einsum('nij,j->ni',K[:,iA,:3,:3],g['S0'])+K[:,iA,:3,3]; E=np.einsum('nij,j->ni',K[:,iF,:3,:3],g['E0'])+K[:,iF,:3,3]; W=np.einsum('nij,j->ni',K[:,g['iH'],:3,:3],s.H[g['l']]['w'])+K[:,g['iH'],:3,3]; W=np.einsum('nij,j->ni',K[:,iF,:3,:3],g['W0'])+K[:,iF,:3,3] if 'W0' in g else W
            v=W-S; ex=nrm(v); x=dot(E-S,ex); q=(E-S)-ex*x[:,None]; y=np.linalg.norm(q,axis=1); Q=np.empty_like(q)
            for a,z in zip(lim[:-1],lim[1:]): Q[a:z]=np.stack([np.convolve(np.pad(q[a:z,i],m,'edge'),ww,'valid') for i in range(3)],1)
            Q=Q-ex*dot(Q,ex)[:,None]; n_=np.linalg.norm(Q,axis=1); ok=(n_>.15*np.maximum(y,1e-6))&(y>1e-4); E2=np.where(ok[:,None],S+ex*x[:,None]+Q/np.maximum(n_,1e-9)[:,None]*y[:,None],E); N=len(K)
            def leva(i,p0,p1,q0,q1):
                a_,b_=nrm(q1-q0),nrm(p1-p0); M=np.stack([arco(np.broadcast_to(np.eye(3)[z],(N,3)),a_,b_) for z in range(3)],-1); D=np.zeros((N,4,4)); D[:,3,3]=1; D[:,:3,:3]=M; D[:,:3,3]=p0-np.einsum('nij,nj->ni',M,q0); K[:,i]=D@K[:,i]
            leva(iA,S,E2,S,E); leva(iF,E2,W,E,W)
    def _abre(s,l,K,curva=18.,g=None):
        '''dedos quase esticados, como numa mão apoiada ou solta; a mão não sai do lugar'''
        h=s.H[l]; N=len(K); KH=K[:,s.ix[l+'Hand']]; x=h['lat']*(1. if np.cross(h['lat'],h['f'])@h['m']>0 else -1.)
        def Rm(o,ang_): Q=np.stack([gira(np.eye(3)[i],x,np.float64(ang_)) for i in range(3)],-1); M=np.eye(4); M[:3,:3]=Q; M[:3,3]=o-Q@o; return M
        for k,d in enumerate(h['dedos']):
            Lk=np.eye(4)
            for j,i in enumerate(d[:3]): Lk=Lk@Rm(s.P[i],np.radians(curva*(.7,1.,.6)[j])); K[:,i]=KH@Lk if g is None else KH@Lk*g[:,None,None]+K[:,i]*(1-g[:,None,None])
            K[:,d[3]]=K[:,d[2]]
        for i in h['pol']: K[:,i]=KH if g is None else KH*g[:,None,None]+K[:,i]*(1-g[:,None,None])
    def _poe(s,l,g,K,fps,P,f,m,curva=18.,peso=None,cot=None,fecha=None):
        '''leva a palma ao ponto P (superfície), com os dedos em f e a palma virada para m; o cotovelo se ajeita dentro dos limites'''
        h=s.H[l]; N=len(K); B3=lambda v:np.broadcast_to(np.asarray(v,float),(N,3)).copy(); P,f,m=B3(P),nrm(B3(f)),B3(m); m=nrm(m-f*dot(m,f)[:,None]); iH=g['iH']; KH=K[:,iH].copy(); e=np.cbrt(np.abs(np.linalg.det(KH[:,:3,:3])))
        sg=np.sign(np.cross(h['f'],h['m'])@h['lat']); lat=np.cross(f,m)*sg; R0=np.stack([h['lat'],h['f'],h['m']],-1); Rn=np.stack([lat,f,m],-1)@R0.T
        W0=np.einsum('nij,j->ni',KH[:,:3,:3],h['w'])+KH[:,:3,3]; w=P-m*(.0165*e/.9)[:,None]-f*((h['HL']-.018)*e)[:,None]
        if peso is not None: q=peso[:,None]; w=W0+(w-W0)*q; Rn=ortog(ortog(KH[:,:3,:3])*(1-q[...,None])+Rn*q[...,None])
        S=np.einsum('nij,j->ni',K[:,g['iA'],:3,:3],g['S0'])+K[:,g['iA'],:3,3]; E=np.einsum('nij,j->ni',K[:,g['iF'],:3,:3],g['E0'])+K[:,g['iF'],:3,3]; La=np.linalg.norm(E-S,axis=1); Lf=np.linalg.norm(W0-E,axis=1)
        RS=ortog(K[:,g['iS'],:3,:3]); hS=RS@g['h0']; aS=nrm(RS@g['a0']); v=w-S; d=np.linalg.norm(v,axis=1); Lm=(La+Lf)*.998; w=S+v*np.minimum(1,Lm/d)[:,None]; v=w-S; d=np.linalg.norm(v,axis=1); ex=v/d[:,None]
        x=(La**2-Lf**2+d**2)/(2*d); y=np.sqrt(np.maximum(La**2-x**2,0)); q0=(E-S)-ex*dot(E-S,ex)[:,None]
        if cot is not None: q0=B3(cot)-ex*dot(B3(cot),ex)[:,None]
        q0=nrm(q0); TH=np.radians(np.arange(-150,151,5.)); M_=len(TH); u=lambda z:np.broadcast_to(z[:,None],(N,M_,3)); q=gira(u(q0),u(ex),np.broadcast_to(TH,(N,M_))); E_=S[:,None]+ex[:,None]*x[:,None,None]+q*y[:,None,None]
        a=nrm(E_-S[:,None]); fo=nrm(w[:,None]-E_); cr=np.cross(a,fo); h_=np.where(np.linalg.norm(cr,axis=-1,keepdims=True)>1e-3,nrm(cr),-np.cross(u(ex),q)); ff,ll=Rn@h['f'],Rn@h['lat']; dob=np.arccos(np.clip(dot(fo,u(ff)),-1,1)); lt=arco(u(ll),u(ff),fo)
        c0=ang(g['f0'],g['h0'],arco(h['lat'],h['f'],g['f0'])); psi=wrap(ang(fo,h_,lt)-c0); tau=ang(a,arco(u(hS),u(aS),a),h_); exc=lambda z,L:np.maximum(np.abs(z)-L,0)
        Hp=K[:,s.ix['Hips'],:3,:3]@s.P[s.ix['Hips']]+K[:,s.ix['Hips'],:3,3]; Nk=K[:,s.ix['Neck'],:3,:3]@s.P[s.ix['Neck']]+K[:,s.ix['Neck'],:3,3]; eT=Nk-Hp; LT=np.linalg.norm(eT,axis=1); eT=eT/LT[:,None]
        def dtr(p): t=np.clip(dot(p-Hp[:,None],eT[:,None]),0,LT[:,None]); return np.linalg.norm(p-Hp[:,None]-eT[:,None]*t[...,None],axis=-1)
        C=5*exc(psi,LIM_P)**2+3*exc(tau,LIM_T)**2+2.2*exc(dob,np.radians(65))**2+260*(np.maximum(0,.17-dtr(E_))+np.maximum(0,.12-dtr((E_+w[:,None])/2)))**2+(.12 if cot is None else .5)*TH**2
        D=C[0].copy(); V=np.zeros((N,M_),int); t2=fps*(TH[None]-TH[:,None])**2
        for n in range(1,N): A=D[:,None]+t2; V[n]=A.argmin(0); D=A.min(0)+C[n]
        k=np.zeros(N,int); k[-1]=D.argmin()
        for n in range(N-1,0,-1): k[n-1]=V[n][k[n]]
        th=TH[k]; mm=max(1,int(round(fps*.2))); ww=np.hanning(2*mm+3)[1:-1]; th=np.convolve(np.pad(th,mm,'edge'),ww/ww.sum(),'valid'); q=gira(q0,ex,th); E2=S+ex*x[:,None]+q*y[:,None]
        D=np.zeros((N,4,4)); D[:,3,3]=1; D[:,:3,:3]=Rn@np.swapaxes(ortog(KH[:,:3,:3]),1,2); D[:,:3,3]=w-np.einsum('nij,nj->ni',D[:,:3,:3],W0)
        for i in h['ch']: K[:,i]=D@K[:,i]
        def leva(i,p0,p1,q0,q1):
            a_,b_=nrm(q1-q0),nrm(p1-p0); M=np.stack([arco(np.broadcast_to(np.eye(3)[z],(N,3)),a_,b_) for z in range(3)],-1); D=np.zeros((N,4,4)); D[:,3,3]=1; D[:,:3,:3]=M; D[:,:3,3]=p0-np.einsum('nij,nj->ni',M,q0); K[:,i]=D@K[:,i]
        leva(g['iA'],S,E2,S,E); leva(g['iF'],E2,w,E,W0)
        if curva is not None: s._abre(l,K,curva,peso)
    def _dedos(s,l,K,c,ax,r,g_):
        """fecha cada dedo, falange por falange, até tocar o cilindro"""
        h=s.H[l]; N=len(K); KH=K[:,s.ix[l+'Hand']]; e=np.cbrt(np.abs(np.linalg.det(KH[:,:3,:3]))); I=np.linalg.inv(KH); cl=np.einsum('nij,nj->ni',I[:,:3,:3],c)+I[:,:3,3]; al=nrm(np.einsum('nij,nj->ni',I[:,:3,:3],ax)); rl=r/e
        lat,f,m=h['lat'],h['f'],h['m']; pas=np.radians(3.)
        def mover(p,o,x,t): return o+gira(p-o,np.broadcast_to(x,p.shape),t)
        def dist(p,q):   # menor distância do segmento p-q ao eixo do cilindro (linha)
            best=np.full(N,9.)
            for u in (.15,.4,.65,.9): z=p+(q-p)*u; w=z-cl; best=np.minimum(best,np.linalg.norm(w-al*dot(w,al)[:,None],axis=1))
            return best
        # sentido: girar em torno de x leva f para a palma m
        sg=1. if np.cross(lat,f)@m>0 else -1.; x=lat*sg
        for d,es in zip(h['dedos'],ESP):
            p=[np.broadcast_to(s.P[i],(N,3)).copy() for i in d]; v=nrm(s.P[d[1]]-s.P[d[0]]); ab=float(ang(m,v-0*m,f))*.85; ms=[]          # dedos paralelos
            for k in range(1,4): p[k]=mover(p[k],p[0],m,np.full(N,ab))
            tot=[]; lim=(92,112,70)
            for j in range(3):
                t=np.zeros(N); viva=np.ones(N,bool)
                for _ in range(int(lim[j]/3)):
                    n_=[mover(p[k],p[j],x,np.where(viva,pas,0.)) if k>j else p[k] for k in range(4)]; dd=dist(n_[j],n_[j+1]); antes=dist(p[j],p[j+1]); toca=(dd<rl+es)&(dd<antes+1e-5); viva&=~toca
                    if not viva.any(): break
                    for k in range(j+1,4): p[k]=np.where(viva[:,None],n_[k],p[k])
                    t+=np.where(viva,pas,0.)
                tot.append(t)
            # matrizes: K do dedo = K da mão ∘ giros no repouso
            def Rm(o,xx,t):
                o=np.broadcast_to(o,(N,3)); M=np.zeros((N,4,4)); M[:,3,3]=1; Q=np.stack([gira(np.broadcast_to(np.eye(3)[i],(N,3)),np.broadcast_to(xx,(N,3)),t) for i in range(3)],-1); M[:,:3,:3]=Q; M[:,:3,3]=o-np.einsum('nij,nj->ni',Q,o); return M
            L=[Rm(p[0],x,tot[0])@Rm(s.P[d[0]],m,np.full(N,ab))]
            for j in (1,2): L.append(Rm(p[j],x,tot[j])@L[-1])
            for j,i in enumerate(d[:3]):
                Kn=KH@L[j]; w=g_[:,None,None]; Z=K[:,i]*(1-w)+Kn*w; esc=np.cbrt(np.abs(np.linalg.det(KH[:,:3,:3]))); O=Z[:,:3,:3]; Oo=ortog(O)*esc[:,None,None]; pj=np.einsum('nij,j->ni',Z[:,:3,:3],s.P[i])+Z[:,:3,3]; Z[:,:3,:3]=Oo; Z[:,:3,3]=pj-np.einsum('nij,j->ni',Oo,s.P[i]); K[:,i]=Z
            K[:,d[3]]=K[:,d[2]]
