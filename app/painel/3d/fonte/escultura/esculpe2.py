import numpy as np, json, scipy.sparse as sp, os, time
from scipy.sparse.csgraph import dijkstra
t0=time.time()
A='a2/'; f=lambda nm,k: np.fromfile(A+nm+'.f32',dtype=np.float32).reshape(-1,k).astype(np.float64)
P=f('POSITION',3); R=f('_REST',3); T=np.fromfile(A+'indices.u32',dtype=np.uint32).reshape(-1,3).astype(np.int64)
MI=f('_MUSI',4).astype(int); MW=f('_MUSW',4); CAV=f('_CAVITY',1)[:,0]; FIBK=f('_FIBK',1)[:,0].astype(int)
JN=f('JOINTS_0',4).astype(int); WT=f('WEIGHTS_0',4); WT/=WT.sum(1,keepdims=True)
info=json.load(open(A+'info.json')); body=[x for x in info['nodes'] if x['name']=='Atleta_Body'][0]; FIB=np.array(body['extras']['fib'])
NOMES=json.load(open('pose_pe.json'))['nomes']; n=len(P); NM=len(NOMES)
K=float(os.environ.get('ESC','1.0'))
def grupo(nm):
    for g in ['peitoral','gluteoMax','gluteoMedio','dorsal','trapezio','eretores','adutor','deltoide']:
        if nm.startswith(g): return g
    return nm
G=[grupo(x) for x in NOMES]; gnames=list(dict.fromkeys(G)); GI=np.array([gnames.index(g) for g in G]); lado=np.arange(NM)%2
AMP={'peitoral':.011,'deltoide':.010,'trapezio':.007,'dorsal':.008,'retoAbdominal':.0065,'obliquo':.004,'eretores':.007,'biceps':.009,'braquial':.005,'tricepsLongo':.008,'tricepsLat':.008,
     'braquiorradial':.006,'flexoresAnt':.005,'extensoresAnt':.005,'retoFemoral':.009,'vastoLateral':.010,'vastoMedial':.011,'gluteoMax':.008,'gluteoMedio':.0015,'bicepsFemoral':.008,'semitendinoso':.007,
     'gastrocnemio':.011,'tibialAnt':.006,'adutor':.005,'redondoMaior':.006,'romboides':.004,'tensorFascia':.004,'gluteoMinimo':0}
dom=MI[np.arange(n),np.argmax(MW,1)]; cov=MW.sum(1); lab=np.where(cov>.4,dom,-1)
labG=np.where(lab>=0,GI[np.maximum(lab,0)]*2+lado[np.maximum(lab,0)],-1)
E=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); E=np.unique(np.sort(E,1),axis=0); L=np.linalg.norm(R[E[:,0]]-R[E[:,1]],axis=1)+1e-6
Adj=sp.csr_matrix((np.r_[L,L],(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(n,n)); Bin=(Adj>0).astype(float); deg=np.asarray(Bin.sum(1)).ravel(); Lm=sp.diags(1/deg)@Bin
def dist(mask):
    s=np.where(mask)[0]; D=dijkstra(Adj,indices=s,min_only=True,limit=.3); return np.where(np.isfinite(D),D,.3)
la,lb=lab[E[:,0]],lab[E[:,1]]
# sulcos: entre músculos diferentes (fundo), entre lados opostos do mesmo músculo (médio), entre partes do mesmo grupo (raso)
tipo=np.zeros(len(E))
ok=(la>=0)&(lb>=0)&(la!=lb); ga,gb=GI[np.maximum(la,0)],GI[np.maximum(lb,0)]
tipo[ok&(ga!=gb)]=1.0; tipo[ok&(ga==gb)&(lado[np.maximum(la,0)]!=lado[np.maximum(lb,0)])]=.8; tipo[ok&(ga==gb)&(lado[np.maximum(la,0)]==lado[np.maximum(lb,0)])]=.35
SUL=np.zeros(n)
for prof,w in [(1.0,.0065),(.8,.0055),(.35,.0045)]:
    m=np.zeros(n,bool); m[E[tipo==prof].ravel()]=True
    if m.any(): D=dist(m); SUL=np.maximum(SUL,prof*np.exp(-(D/w)**2))
# ventre: distância até a borda do grupo (ou região sem músculo)
lga,lgb=labG[E[:,0]],labG[E[:,1]]; m=np.zeros(n,bool); m[E[lga!=lgb].ravel()]=True; DG=dist(m)
tt=np.zeros(n); amp=np.zeros(n)
for g in np.unique(labG[labG>=0]):
    k=labG==g; dm=max(np.percentile(DG[k],96),.008); tt[k]=np.clip(DG[k]/dm,0,1); amp[k]=AMP.get(gnames[g//2],.005)
dome=1-(1-tt)**2
# abdômen: linha alba e três interseções tendíneas acima do umbigo
ra=np.isin(lab,[i for i,x in enumerate(NOMES) if x=='retoAbdominal'])
y0,y1=np.percentile(R[ra,1],2),np.percentile(R[ra,1],98)
ABD=np.zeros(n)
for fr in [.47,.64,.80]:
    yc=y0+fr*(y1-y0)+.012*np.abs(R[:,0])/.08; ABD=np.maximum(ABD,np.exp(-((R[:,1]-yc)/.0075)**2))
ABD*=ra
# máscara: sem escultura na cabeça, mãos e pés
jn=[info['nodes'][j]['name'].replace('mixamorig:','') for j in info['skin']['joints']]
jdom=np.array(jn)[JN[np.arange(n),np.argmax(WT,1)]]
fora=np.array([('Hand' in b) or ('Foot' in b) or ('Toe' in b) or b.startswith('Head') for b in jdom]).astype(float)
masc=1-fora
for _ in range(6): masc=.5*masc+.5*(Lm@masc)
cab=np.array([b.startswith('Head') for b in jdom]).astype(float)
for _ in range(4): cab=.5*cab+.5*(Lm@cab)
# ---------- subdivisão de Loop (2 níveis), levando os campos junto ----------
def loop(V,T,campos,skin):
    n=len(V); E=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); Es=np.sort(E,1); Eu,inv=np.unique(Es,axis=0,return_inverse=True); inv=inv.ravel(); ne=len(Eu)
    opp=np.concatenate([T[:,2],T[:,0],T[:,1]]); cnt=np.bincount(inv,minlength=ne)
    osum=np.zeros((ne,3)); np.add.at(osum,inv,V[opp])
    a,b=Eu[:,0],Eu[:,1]; ep=np.where(cnt[:,None]==2,.375*(V[a]+V[b])+.125*osum,.5*(V[a]+V[b]))
    Bn=sp.csr_matrix((np.ones(2*ne),(np.r_[a,b],np.r_[b,a])),shape=(n,n)); Bn.data[:]=1; k=np.asarray(Bn.sum(1)).ravel()
    bd=np.zeros(n,bool); bd[Eu[cnt==1].ravel()]=True
    beta=np.where(k>3,3/(8*np.maximum(k,1)),3/16); Vn=(1-k*beta)[:,None]*V+beta[:,None]*(Bn@V); Vn[bd]=V[bd]
    NV=np.vstack([Vn,ep]); NC={c:np.concatenate([x,.5*(x[a]+x[b])]) for c,x in campos.items()}
    J,W=skin; Jm=np.concatenate([J[a],J[b]],1); Wm=np.concatenate([W[a],W[b]],1)*.5
    # junta pesos repetidos e fica com os 4 maiores
    o=np.argsort(Jm,1); Jm=np.take_along_axis(Jm,o,1); Wm=np.take_along_axis(Wm,o,1)
    for i in range(1,8): s=Jm[:,i]==Jm[:,i-1]; Wm[s,i]+=Wm[s,i-1]; Wm[s,i-1]=0
    o=np.argsort(-Wm,1)[:,:4]; J2=np.take_along_axis(Jm,o,1); W2=np.take_along_axis(Wm,o,1); W2/=W2.sum(1,keepdims=True)
    e=n+inv.reshape(3,-1).T  # [e01,e12,e20] por triângulo
    t0,t1,t2=T[:,0],T[:,1],T[:,2]; e01,e12,e20=e[:,0],e[:,1],e[:,2]
    NT=np.vstack([np.c_[t0,e01,e20],np.c_[t1,e12,e01],np.c_[t2,e20,e12],np.c_[e01,e12,e20]])
    return NV,NT,NC,(np.vstack([J,J2]),np.vstack([W,W2]))
NG=len(gnames)*2; WG=np.zeros((n,NG))
for k in range(4): np.add.at(WG,(np.arange(n),GI[MI[:,k]]*2+lado[MI[:,k]]),MW[:,k])
for _ in range(int(os.environ.get('SUAVE','16'))): WG=.5*WG+.5*(Lm@WG)
# cabeça de manequim: suaviza a face já na malha base (some olho e boca, fica o volume)
wc=np.clip(cab*1.4,0,1)
# cabeça de manequim: preenche olhos e boca (o que está afundado em relação à superfície lisa sobe até ela), mantém nariz e testa
def nrm(V,T):
    fn=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]); N=np.zeros_like(V)
    for k in range(3): np.add.at(N,T[:,k],fn)
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
for rodada in range(8):
    S=P.copy()
    for _ in range(140): S=.5*S+.5*(Lm@S)
    nS=nrm(S,T); dd=np.einsum('ij,ij->i',P-S,nS); hm=cab>.6; ref=np.percentile(dd[hm],62)
    sobe=np.clip(ref-dd,0,None)*wc; P=P+nS*sobe[:,None]
    for _ in range(3): P=P+(.5*((Lm@P)-P))*wc[:,None]
# rosto de manequim: o que fica abaixo da superfície lisa sobe até ela (some fenda de olho e boca); o que sobressai (nariz, testa, queixo) fica, mais suave
S=P.copy()
for _ in range(220): S=S+.5*((Lm@S)-S); S=S-.53*((Lm@S)-S)
nS=nrm(S,T); dd=np.einsum('ij,ij->i',P-S,nS); hm=cab>.6; base=np.percentile(dd[hm],50)
novo=S+nS*(base+np.clip(dd-base,0,None)*.75)[:,None]
P=P+(novo-P)*wc[:,None]
# olhos e boca: tudo vai para a superfície lisa e os pontos que coincidem viram um só (somem pálpebras e lábios por dentro)
olhos=np.array([e['c'] for e in body['extras']['eyes']]); boca=np.array([0,olhos[:,1].mean()-.068,olhos[:,2].mean()+.004])
def bolha(c,rx,ry,rz): q=(R-c)/np.array([rx,ry,rz]); return np.clip(1.6-np.sqrt((q**2).sum(1)),0,1)
wf=np.maximum.reduce([bolha(olhos[0],.03,.022,.045),bolha(olhos[1],.03,.022,.045),bolha(boca,.042,.024,.05)])
P=P+((S+nS*base[None] if np.ndim(base) else S+nS*base)-P)*wf[:,None]
from scipy.spatial import cKDTree
sel=np.where(wf>9)[0]; s_=(R[:,1].max()-R[:,1].min())/(P[:,1].max()-P[:,1].min())
pares=cKDTree(P[sel]).query_pairs(float(os.environ.get('UNE','.0009'))/s_,output_type='ndarray')
rep=np.arange(len(P))
import scipy.sparse.csgraph as cg
if len(pares):
    g=sp.coo_matrix((np.ones(len(pares)),(pares[:,0],pares[:,1])),shape=(len(sel),len(sel))); nc,lb=cg.connected_components(g,directed=False)
    first={}; 
    for i,l in enumerate(lb): first.setdefault(l,sel[i])
    rep[sel]=[first[l] for l in lb]
T=rep[T]; ok=(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2]); T=T[ok]
key=np.sort(T,1); u,inv,cnt=np.unique(key,axis=0,return_inverse=True,return_counts=True); T=T[cnt[inv.ravel()]==1]
# reindexa (tira os pontos que ficaram sem triângulo)
usado=np.unique(T); novo_i=-np.ones(len(P),int); novo_i[usado]=np.arange(len(usado)); T=novo_i[T]
P,R,ABD,masc,WG,cab,JN,WT,MI,MW=P[usado],R[usado],ABD[usado],masc[usado],WG[usado],cab[usado],JN[usado],WT[usado],MI[usado],MW[usado]
wc=wc[usado]; n=len(P)
E_=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); Bn_=sp.csr_matrix((np.ones(len(E_)),(E_[:,0],E_[:,1])),shape=(n,n)); Bn_=Bn_+Bn_.T; Bn_.data[:]=1; Lm=sp.diags(1/np.maximum(np.asarray(Bn_.sum(1)).ravel(),1))@Bn_
for _ in range(6): P=P+(.5*((Lm@P)-P))*wc[:,None]
print('rosto: pontos unidos', len(rep)-n, 'triângulos', len(T))
# peito sem mamilo: alisa a superfície onde o peitoral domina (o volume vem depois, da escultura)
pec=WG[:,[gnames.index('peitoral')*2,gnames.index('peitoral')*2+1]].sum(1); wp=np.clip((pec-.3)/.4,0,1)[:,None]
for _ in range(30): P=P+.5*wp*((Lm@P)-P)
campos=dict(R=R,ABD=ABD,masc=masc,WG=WG)
V,TT,C,SK=P.copy(),T.copy(),campos,(JN,WT)
V0b=None
for it in range(2): V,TT,C,SK=loop(V,TT,C,SK); print('nível',it+1,len(V),len(TT),round(time.time()-t0,1),'s')
def normais(V,T):
    fn=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]); N=np.zeros_like(V)
    for k in range(3): np.add.at(N,T[:,k],fn)
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
# alisa o ruído miúdo da malha (dente de serra nas bordas antigas), sem encolher
nv=len(V); E2=np.concatenate([TT[:,[0,1]],TT[:,[1,2]],TT[:,[2,0]]]); Bh=sp.csr_matrix((np.ones(len(E2)),(E2[:,0],E2[:,1])),shape=(nv,nv)); Bh=Bh+Bh.T; Bh.data[:]=1; Lh=sp.diags(1/np.asarray(Bh.sum(1)).ravel())@Bh
mv=C['masc'][:,None]
for _ in range(int(os.environ.get('ALISA','8'))): V=V+.5*mv*((Lh@V)-V); V=V-.53*mv*((Lh@V)-V)
N=normais(V,TT)
s=(R[:,1].max()-R[:,1].min())/(P[:,1].max()-P[:,1].min())    # metros por unidade do espaço da malha
# ---------- relevo ----------
Rh=C['R']; mk=C['masc']
Rh=C['R']; axr=np.abs(Rh[:,0]); yy=Rh[:,1]
jan=np.clip((axr-.115)/.02,0,1)*np.clip((.195-axr)/.02,0,1)*np.clip((yy-1.12)/.03,0,1)*np.clip((1.30-yy)/.03,0,1)*np.clip((Rh[:,2]+.01)/.03,0,1)
ond=np.sin(2*np.pi*(yy+.55*axr)/.036)
SERR=.004*jan*np.clip(ond,0,1)**.7 - .0012*jan*np.clip(-ond,0,1)

WGh=C['WG'].astype(np.float32)
for _ in range(int(os.environ.get('SUAVEH','70'))): WGh=.5*WGh+.5*(Lh@WGh)
o=np.argsort(-WGh,1); g1,g2=o[:,0],o[:,1]; w1=WGh[np.arange(nv),g1]; w2=WGh[np.arange(nv),g2]; mg=w1-w2; tot=np.clip(w1+w2,0,1)
mesmo=(g1//2==g2//2)
gn1=np.array([gnames[g//2] for g in range(len(gnames)*2)])[g1]; gn2=np.array([gnames[g//2] for g in range(len(gnames)*2)])[g2]
COSTAS=np.array(['trapezio','dorsal','romboides','redondoMaior','eretores','gluteoMedio','gluteoMinimo','obliquo'])
costas=np.isin(gn1,COSTAS)&np.isin(gn2,COSTAS)
meio_raso=mesmo&np.isin(gn1,['trapezio','peitoral','gluteoMax'])
prof=np.where(meio_raso,.3,np.where(mesmo,.6,np.where(costas,.55,1.0)))
LARG=float(os.environ.get('LARG','.36'))
SULh=prof*np.exp(-(mg/LARG)**2)*np.clip((w1+w2-.35)/.4,0,1)
ampg=np.array([AMP.get(gnames[g//2],.005) for g in range(len(gnames)*2)])
domeh=np.sin(np.pi/2*np.clip(mg/float(os.environ.get('DOMEW','.8')),0,1))
CIMA=np.array(['peitoral','deltoide','trapezio','biceps','tricepsLongo','tricepsLat','braquial','dorsal','braquiorradial'])
volg=np.where(np.isin(gn1,CIMA),float(os.environ.get('VOLC','1.5')),float(os.environ.get('VOL','1.25')))
h = volg*ampg[g1]*domeh*tot - float(os.environ.get('PSUL','.0045'))*SULh - .0036*C['ABD'] + SERR
# estrias finas no peitoral e deltoide (direção das fibras)

h=h*mk*K
# suaviza o campo uma vez na malha fina (tira serrilhado das bordas da malha grossa)
for _ in range(6): h=.5*h+.5*(Lh@h)
Vd=V+N*(h/s)[:,None]
# cabeça de manequim: suaviza a face (some olho e boca, fica o volume)
np.savez_compressed('corpo_hi.npz',V0=V.astype(np.float32),V=Vd.astype(np.float32),T=TT.astype(np.int32),R=C['R'].astype(np.float32),J=SK[0].astype(np.int16),W=SK[1].astype(np.float32),h=h.astype(np.float32))
print('pronto',len(Vd),'h min/max mm',round(h.min()*1000,1),round(h.max()*1000,1),round(time.time()-t0,1),'s')
