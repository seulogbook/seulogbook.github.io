# cena de um exercício exportado, já com braço e mãos corrigidos: pose do corpo, aparelhos, desenho rápido e medida do que entra no aparelho
import json,os,ctypes,numpy as np,warnings; warnings.filterwarnings('ignore')
from braco import Braco; from maos import Maos,cilindros; from ajusta import ajusta,grupo
AQ=os.path.dirname(os.path.abspath(__file__)); M4=lambda e:np.array(e,float).reshape(4,4).T
L_=ctypes.CDLL(AQ+'/rast.so'); fp=lambda a:a.ctypes.data_as(ctypes.c_void_p)
_d=np.load(os.environ.get('CORPO','/home/claude/esc/corpo_esc.npz')); V0=_d['V'].astype(np.float32); T0=_d['T'].astype(np.int32); J=_d['J'].astype(int); Wt=_d['W'].astype(np.float64); MI=_d['MI'].astype(int); MW=_d['MW'].astype(np.float32); VH=np.c_[V0,np.ones(len(V0),np.float32)].astype(np.float64)
y,z,ax_=V0[:,1],V0[:,2],np.abs(V0[:,0]); _tp=-.0859*z+.1083; COR=np.full((len(V0),3),205,np.uint8); sh=(y>-.2611)&(y<_tp)&(ax_<.26); COR[sh]=(52,62,120); COR[(y>-.8959)&(y<-.7595)]=(45,48,58); COR[y<=-.8959]=(80,84,100); COR[y<=-.967]=(150,165,240)
AJ=json.load(open(AQ+'/ajustes.json'))
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
_feito=[]
def alisa_pesos(nomes,INV):   # os mesmos pesos alisados do render (quadril e punhos)
    global J,Wt
    if _feito: return
    import pesos; cf=AQ+'/_pesos.npz'
    if os.path.exists(cf) and os.path.getmtime(cf)>os.path.getmtime(AQ+'/pesos.py'): z=np.load(cf); J,Wt=z['J'],z['W']
    else: J,Wt=pesos.quadril(V0.astype(float),T0,J,Wt); J,Wt=pesos.ombros(V0.astype(float),T0,J,Wt.astype(np.float32)); J,Wt=pesos.punhos(V0,J,Wt,nomes,INV); J,Wt=pesos.polegar(V0.astype(float),T0,J.astype(int),np.asarray(Wt,np.float32),nomes,INV); J=J.astype(int); np.savez(cf,J=J,W=Wt)
    _feito.append(1)
class Cena:
    def __init__(s,slug,pasta=None,corrige=True):
        s.slug=slug; d=pasta or next(p+slug for p in (AQ+'/e60/',AQ+'/e30/',AQ+'/e20/',AQ+'/e3/',AQ+'/e2/',AQ+'/e/') if os.path.exists(p+slug+'/quadros.jsonl') and (os.path.exists(p+slug+'/ok') or '/e3/' in p or '/e2/' in p or p.endswith('/e/'))); s.c=json.load(open(d+'/cena.json')); s.Q=[json.loads(l) for l in open(d+'/quadros.jsonl')]; s.AJ=ajusta(slug,s.c,s.Q) if corrige else {}; s.INV=np.array([M4(m) for m in s.c['inv']]); alisa_pesos(s.c['nomes'],s.INV)
        s.N=len(s.Q); s.fps=1/max(1e-3,s.Q[1]['t']-s.Q[0]['t']); nc=max(len(q.get('corpos') or [1]) for q in s.Q); s.K=[]; s.R=[]; s.rel=[]; s.B=Braco(s.c['nomes'],s.INV,VH,J,Wt); s.AP=[[M4(a) if a else None for a in q['ap']] for q in s.Q]; s.cil=cilindros(s.c['meshes']); s.mm=Maos(s.c['nomes'],s.INV,s.cil); s.mm.malha(VH,J,Wt)
        for k in range(nc):
            C=[(q['corpos'][k] if q.get('corpos') else q) for q in s.Q]; K=np.array([np.array([M4(b) for b in q['ossos']])@s.INV for q in C]); rel={}
            if corrige: K,rel=s.mm.resolve(K,s.AP,s.fps,s.B,meshes=s.c['meshes'],geo=[q.get('geo') for q in s.Q],aj={**s.AJ,**s.AJ.get('corpos',{}).get(k,{})})
            s.K.append(K); s.rel.append(rel); s.R.append(s.B.resolve(K,s.fps,corrige)); 
        s.puxa(); s.nc=nc; s.G=[]
        for m in s.c['meshes']:
            P=np.array(m['pos'],np.float32).reshape(-1,3); T=(np.array(m['idx'],np.int32) if m['idx'] else np.arange(len(P),dtype=np.int32)).reshape(-1,3); h=m['mat']['cor']; c=np.array([int(h[i:i+2],16) for i in (0,2,4)]); c=np.maximum(c,58) if not (m['mat']['map']) else np.array([120,124,134]); s.G.append((P,T,np.broadcast_to(np.uint8(c),(len(P),3)).copy()))
    def puxa(s):   # halter que a mão não alcança vai junto com a mão
        for r in s.rel:
            for v in list((r or {}).values()):
                if 'pux' in v and sum(1 for w in r.values() if w.get('pux',[None])[0]==v['pux'][0])==1:
                    k,d=v['pux']
                    for j in grupo(s.AP,k):
                        for n in range(s.N):
                            if s.AP[n][j] is not None: s.AP[n][j]=s.AP[n][j].copy(); s.AP[n][j][:3,3]+=d[n]
    def corpo(s,n,k=0,ids=None):
        K=s.K[k][n]; v=VH if ids is None else VH[ids]; Jj=J if ids is None else J[ids]; Ww=Wt if ids is None else Wt[ids]; X=np.zeros((len(v),3))
        for j in range(J.shape[1]): X+=Ww[:,j:j+1]*np.einsum('nij,nj->ni',K[Jj[:,j]][:,:3,:],v)
        def sem(id_,fora):
            r=np.zeros((len(id_),3)); Jj,Ww=J[id_],Wt[id_]; vv=VH[id_]
            for j in range(J.shape[1]):
                w=Ww[:,j]*~np.isin(Jj[:,j],fora); q=w>0
                if q.any(): r[q]+=w[q,None]*np.einsum('nij,nj->ni',K[Jj[q,j]][:,:3,:],vv[q])
            return r
        if ids is None: X=s.B.aplica(s.R[k],n,X,sem)
        return X
    def aparelho(s,n,k):
        a=s.AP[n][k]
        if a is None or s.c['meshes'][k]['mat']['tipo']=='MeshLambertMaterial': return None
        P=s.G[k][0]; g=(s.Q[n].get('geo') or {}).get(str(k))
        if g and len(g['p'])==3*len(P): P=np.array(g['p'],np.float32).reshape(-1,3)
        return (P@a[:3,:3].T+a[:3,3]).astype(np.float32)
    def desenha(s,n,w=360,h=453,foco=None,az=0,el=10,dist=.9,X=None,TT=None,zoom=1.):
        q=s.Q[n]; W,H=w,h; I=np.zeros((H,W,3),np.uint8); I[:]=(14,16,26); Z=np.zeros((H,W),np.float32); M=M4(q['cam']['m']); f=(1920/1080*w)/2/np.tan(np.radians(q['cam']['fov'])/2); cy=(1920/1080*w)/2+q['cam']['off']*(w/1080)*-1
        if foco is not None:
            p=foco if not isinstance(foco,str) else s.Q[n]['ossos'][s.c['nomes'].index('mixamorig'+foco)][12:15]; p=np.array(p,float); a,e=np.radians(az),np.radians(el); o=p+dist*np.array([np.sin(a)*np.cos(e),np.sin(e),np.cos(a)*np.cos(e)]); zz=(o-p)/np.linalg.norm(o-p); xx=np.cross([0,1,0],zz); xx/=np.linalg.norm(xx); M=np.eye(4); M[:3,:3]=np.c_[xx,np.cross(zz,xx),zz]; M[:3,3]=o; f=W*1.5*zoom; cy=H/2
        Mi=np.linalg.inv(M)
        def bota(P,T,C):
            v=P@Mi[:3,:3].T+Mi[:3,3]; zc=-v[:,2]; S=np.empty((len(P),3),np.float32); S[:,2]=zc; zc=np.maximum(zc,.03); S[:,0]=W/2+f*v[:,0]/zc; S[:,1]=cy-f*v[:,1]/zc
            vv=np.ascontiguousarray(np.stack([v[:,0],-v[:,1],-v[:,2]],1),np.float32); N=np.empty((len(P),3),np.float32); T=np.ascontiguousarray(T,np.int32); C=np.ascontiguousarray(C,np.uint8); L_.normais(fp(vv),len(P),fp(T),len(T),fp(N)); L_.rast(fp(S),fp(N),fp(C),fp(T),len(T),W,H,fp(Z),fp(I))
        for k in range(len(s.G)):
            P=s.aparelho(n,k)
            if P is not None: bota(P,s.G[k][1],s.G[k][2])
        for k in range(s.nc):
            qq=q['corpos'][k] if q.get('corpos') else q; C=COR
            if qq.get('act'): A=np.array(qq['act'],np.float32); a_=A[MI]; t=np.clip((MW*ss(.27,.42,a_)).sum(1)*.95,0,1)[:,None]; t=t*(~sh[:,None])*(V0[:,1:2]>-.75); C=(COR*(1-t)+np.array([238,140,80])*t).astype(np.uint8)
            bota((s.corpo(n,k) if X is None else X).astype(np.float32),T0 if TT is None else TT,C)
        return I
