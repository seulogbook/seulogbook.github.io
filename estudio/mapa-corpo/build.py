import json, sys, numpy as np
FEM=len(sys.argv)>1 and sys.argv[1]=='f'   # 'f' = corpo feminino (precisa de d/_REST_F.f32 e pivf.npy, feitos por feminino.py)
rng=np.random.default_rng(7)
# antes: node dump.mjs ../../app/painel/3d/models/Atleta2.glb d   (precisa de @gltf-transform/core, @gltf-transform/extensions e meshoptimizer)
L=lambda s,k: np.fromfile('d/%s.f32'%s,'<f4').reshape(-1,k).astype(np.float64)
R=L('_REST_F' if FEM else '_REST',3); N=L('NORMAL',3); JO=L('JOINTS_0',4).astype(int); W=L('WEIGHTS_0',4); MI=L('_MUSI',4).astype(int); MW=L('_MUSW',4); F=np.fromfile('d/indices.u32','<u4').reshape(-1,3)
W=W/np.maximum(W.sum(1,keepdims=True),1e-9)
# braços para baixo: gira a cadeia do braço em torno do ombro (eixo frente-trás)
def rot(a): c,s=np.cos(a),np.sin(a); return np.array([[c,-s,0],[s,c,0],[0,0,1]])
V=np.zeros_like(R); Nn=np.zeros_like(N); ANG=np.radians(74)
esq=set(range(10,33)); dir_=set(range(34,57))
Re,Rd=rot(-ANG),rot(ANG); pe,pd=(np.load('pivf.npy') if FEM else np.array([[0.206,1.435,0.019],[-0.206,1.435,0.019]]))
for k in range(4):
    j=JO[:,k]; w=W[:,k:k+1]; e=np.isin(j,list(esq))[:,None]; d=np.isin(j,list(dir_))[:,None]
    ve=(R-pe)@Re.T+pe; vd=(R-pd)@Rd.T+pd
    V+=w*np.where(e,ve,np.where(d,vd,R)); Nn+=w*np.where(e,N@Re.T,np.where(d,N@Rd.T,N))
Nn/=np.maximum(np.linalg.norm(Nn,axis=1,keepdims=True),1e-9)
print('bbox',V.min(0).round(2),V.max(0).round(2))
MUS=['quad','quad','quad','glute','glute','glute','gmed','gmed','gmed','gmin','tfl','add','add','ham','ham','calf','erect','abs','obl','chest','chest','chest','delt','delt','delt','trapS','trapM','trapI','rhomb','lats','lats','lats','teres','biceps','brach','triceps','triceps','brachiorad','forearm','forearm','tib']
MAPA={'quad':'quadriceps','glute':'glutes','gmed':'abductors','gmin':'abductors','tfl':'abductors','add':'adductors','ham':'hamstrings','calf':'calves','erect':'lower back','abs':'abdominals','obl':'abdominals','chest':'chest','delt':'shoulders','trapS':'traps','trapM':'middle back','trapI':'middle back','rhomb':'middle back','lats':'lats','teres':'lats','biceps':'biceps','brach':'biceps','triceps':'triceps','brachiorad':'forearms','forearm':'forearms','tib':''}
G=['chest','shoulders','triceps','biceps','forearms','traps','lats','middle back','lower back','abdominals','glutes','quadriceps','hamstrings','calves','adductors','abductors']
am=MW.argmax(1); mi=MI[np.arange(len(MI)),am]; mw=MW[np.arange(len(MI)),am]; mi=np.where(mw>=0.34,mi,-1)
# ---- fibras organizadas: cada músculo é cortado por planos paralelos à sua fibra, a cada ESP metros; o corte de cada
# triângulo dá um pedaço de linha exato sobre a superfície. Pele (cabeça, mãos, pés, joelhos, canela): curvas de nível.
# Contornos: arestas entre músculos diferentes. Registro: meio do pedaço, direção, meia-largura, normal, posição na fibra.
gid=np.zeros(len(V),int)
for i in range(len(V)):
    if mi[i]>=0:
        a=MAPA[MUS[mi[i]//2]]; gid[i]=G.index(a)+1 if a else 0
mi=np.where(gid>0,mi,-1)
tm=mi[F]; tmus=np.where((tm[:,0]==tm[:,1])|(tm[:,0]==tm[:,2]),tm[:,0],np.where(tm[:,1]==tm[:,2],tm[:,1],-1))
TN=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); TN/=np.maximum(np.linalg.norm(TN,axis=1,keepdims=True),1e-12)
def cortar(tris, f, esp, niveis=None):
    """tris: índices dos triângulos; f: valor por vértice; devolve (p, q, tri, plano) dos pedaços onde f = k*esp (ou f = nível)"""
    P=V[F[tris]]; fv=f[F[tris]]; out=[]
    if niveis is not None: k0=np.zeros(len(tris),int); k1=np.zeros(len(tris),int); nd=1
    else: k0=np.floor(fv.min(1)/esp).astype(int)+1; k1=np.floor(fv.max(1)/esp).astype(int); nd=int((k1-k0).max())+1 if len(tris) else 0
    for dk in range(nd):
        k=k0+dk; ok=(k<=k1) if niveis is None else (fv.min(1)<niveis)&(fv.max(1)>=niveis)
        if not ok.any(): continue
        lv=(k*esp)[ok] if niveis is None else np.full(ok.sum(),niveis); Pk=P[ok]; fk=fv[ok]; cnt=np.zeros(ok.sum(),int); A=np.zeros((ok.sum(),2,3))
        for a_,b_ in ((0,1),(1,2),(2,0)):
            fa,fb=fk[:,a_],fk[:,b_]; cr=((fa<lv)&(fb>=lv))|((fb<lv)&(fa>=lv)); t=np.where(cr,(lv-fa)/np.where(fb-fa==0,1,fb-fa),0)
            pt=Pk[:,a_]+t[:,None]*(Pk[:,b_]-Pk[:,a_]); idx=np.where(cr&(cnt<2))[0]; A[idx,cnt[idx]]=pt[idx]; cnt[idx]+=1
        g=cnt==2; out.append((A[g,0],A[g,1],tris[ok][g],k[ok][g]))
    if not out: return np.zeros((0,3)),np.zeros((0,3)),np.zeros(0,int),np.zeros(0,int)
    return tuple(np.concatenate([o[i] for o in out]) for i in range(4))
def juntar(p, q, nrm, tol=0.00045, maxl=0.03):
    """liga os pedaços que se tocam em linhas e troca cada trecho quase reto por um pedaço só: mesma imagem, bem menos traços"""
    if not len(p): return p, q, nrm
    key=lambda v: tuple(np.round(v*20000).astype(int)); adj={}
    for i in range(len(p)):
        adj.setdefault(key(p[i]),[]).append(i); adj.setdefault(key(q[i]),[]).append(i)
    usado=np.zeros(len(p),bool); P2=[];Q2=[];N2=[]
    def cadeia(i0):
        ch=[p[i0],q[i0]]; ns=[nrm[i0]]; usado[i0]=True
        for lado in (1,0):
            while True:
                ponta=ch[-1] if lado else ch[0]; nx=[j for j in adj.get(key(ponta),[]) if not usado[j]]
                if not nx: break
                j=nx[0]; usado[j]=True; outro=q[j] if key(p[j])==key(ponta) else p[j]
                if lado: ch.append(outro); ns.append(nrm[j])
                else: ch.insert(0,outro); ns.insert(0,nrm[j])
        return np.array(ch),np.array(ns)
    ordem=sorted(range(len(p)),key=lambda i: len(adj[key(p[i])])+len(adj[key(q[i])]))   # começa pelas pontas soltas
    for i0 in ordem:
        if usado[i0]: continue
        ch,ns=cadeia(i0); a=0
        while a<len(ch)-1:
            b=a+1
            while b+1<len(ch):
                c=ch[b+1]-ch[a]; L=np.linalg.norm(c)
                if L>maxl: break
                d=ch[a+1:b+1]-ch[a]; dist=np.linalg.norm(np.cross(d,c/max(L,1e-9)),axis=1).max()
                if dist>tol or (ns[a]@ns[min(b,len(ns)-1)])<0.9: break
                b+=1
            P2.append(ch[a]); Q2.append(ch[b]); n=ns[a:b].mean(0); N2.append(n/max(np.linalg.norm(n),1e-9)); a=b
    return np.array(P2),np.array(Q2),np.array(N2)
ESP=float(sys.argv[2]) if len(sys.argv)>2 else 0.0065
segs=[]   # (p, q, normal, chave, t)
for m in sorted(set(tmus)-{-1}):
    tr=np.where(tmus==m)[0]; vs=np.unique(F[tr])
    if len(vs)<8: continue
    c=V[vs].mean(0); u,sv,vt=np.linalg.svd(V[vs]-c,full_matrices=False); a1=vt[0]*(1 if vt[0][1]>=0 else -1)
    nm=TN[tr].mean(0); a2=np.cross(nm,a1); a2/=max(np.linalg.norm(a2),1e-9)      # atravessa a fibra, sobre a superfície
    p,q,ti,pl=cortar(tr,(V-c)@a2,ESP)
    if not len(p): continue
    pj=[juntar(p[pl==k_],q[pl==k_],TN[ti[pl==k_]]) for k_ in np.unique(pl)]; p=np.concatenate([x[0] for x in pj]); q=np.concatenate([x[1] for x in pj]); tnn=np.concatenate([x[2] for x in pj])
    mid=(p+q)/2; t=(mid-c)@a1; t=(t-t.min())/max(np.ptp(t),1e-6); d=q-p; sg=np.sign(d@a1); sg[sg==0]=1; p2=np.where(sg[:,None]>0,p,q); q2=np.where(sg[:,None]>0,q,p)
    g=G.index(MAPA[MUS[m//2]])+1; segs.append((p2,q2,tnn,np.full(len(p),g*2)+(mid[:,0]<0),t))
tr=np.where(tmus==-1)[0]; p,q,ti,pl=cortar(tr,V[:,1],0.0125); pj=[juntar(p[pl==k_],q[pl==k_],TN[ti[pl==k_]]) for k_ in np.unique(pl)]; p=np.concatenate([x[0] for x in pj]); q=np.concatenate([x[1] for x in pj]); tnn=np.concatenate([x[2] for x in pj]); mid=(p+q)/2; segs.append((p,q,tnn,(mid[:,0]<0).astype(int),np.zeros(len(p))))
# contornos entre músculos: a fronteira de cada grupo vira um campo suave (alguns passos de média com os vizinhos)
# e o contorno é a linha onde esse campo vale meio. Sai liso, sem o zigue-zague das arestas da malha.
import scipy.sparse as sp
EE=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); A_=sp.coo_matrix((np.ones(len(EE)*2),(np.r_[EE[:,0],EE[:,1]],np.r_[EE[:,1],EE[:,0]])),shape=(len(V),len(V))).tocsr(); A_.data[:]=1; A_=A_+sp.eye(len(V)); A_=sp.diags(1/np.asarray(A_.sum(1)).ravel())@A_
KB=(len(G)+1)*2; feito=np.zeros(len(F),bool); todos=np.arange(len(F))
for g in range(1,len(G)+1):
    f=(gid==g).astype(float)
    for _ in range(5): f=A_@f
    tr=todos[~feito]; p,q,ti,pl=cortar(tr,f,None,niveis=0.5)
    if not len(p): continue
    feito[ti]=True; p,q,tnn=juntar(p,q,TN[ti],tol=0.0006,maxl=0.02); mid=(p+q)/2; segs.append((p,q,tnn,KB+(mid[:,0]<0),np.zeros(len(p))))
P0=np.concatenate([s_[0] for s_ in segs]); Q0=np.concatenate([s_[1] for s_ in segs]); NO=np.concatenate([s_[2] for s_ in segs]); CH=np.concatenate([s_[3] for s_ in segs]).astype(int); TT=np.concatenate([s_[4] for s_ in segs])
MID=(P0+Q0)/2; DD=Q0-P0; HL=np.linalg.norm(DD,axis=1)/2; DD/=np.maximum(HL[:,None]*2,1e-12); ok=HL>0.0004
MID,DD,HL,NO,CH,TT=MID[ok],DD[ok],HL[ok],NO[ok],CH[ok],TT[ok]
o=np.argsort(CH,kind='stable'); MID,DD,HL,NO,CH,TT=MID[o],DD[o],HL[o],NO[o],CH[o],TT[o]; NP=len(MID)
cont=np.bincount(CH,minlength=KB+2).astype('<u4')
buf=bytearray(); buf+=np.array([len(cont)],'<u2').tobytes(); buf+=cont.tobytes()
rec=np.zeros(NP,dtype=[('p','<i2',3),('d','i1',3),('n','i1',2),('h','u1'),('t','u1')])
rec['p']=np.round(np.stack([MID[:,0],MID[:,1]-(0.83 if FEM else 0.9),MID[:,2]],1)*32000).astype('<i2'); rec['d']=np.round(DD*127); rec['n']=np.round(NO[:,[0,2]]*127); rec['h']=np.clip(np.round(HL*5000),1,255); rec['t']=np.round(TT*255)
buf+=rec.tobytes(); open('mapa-corpo-f.bin' if FEM else 'mapa-corpo.bin','wb').write(buf)
print(len(buf),'bytes',NP,'pedaços; músculos',int(cont[2:KB].sum()),'pele',int(cont[:2].sum()),'contornos',int(cont[KB:].sum()))
np.savez('pts_f.npz' if FEM else 'pts.npz',P=P0[ok][o],Q=Q0[ok][o],N=NO,g=CH)
