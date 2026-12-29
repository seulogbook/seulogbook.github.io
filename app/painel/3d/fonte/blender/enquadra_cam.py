# câmera: na execução, cabeça e mãos sempre dentro do quadro; pés também quando se mexem ou quando o exercício é de perna, glúteo, abdômen ou corpo todo
import re,numpy as np
PE=re.compile('agach|hack|leg-press|afundo|avanco|bulgaro|step|panturr|terra|stiff|bom-dia|abdut|adut|flexora|extensora|gluteo|hip-thrust|ponte|coice|abducao|aducao|prancha|flexao|escalador|burpee|spider|along|postura|abdominal|elevacao-pern|elevacao-pelv|v-up|dead-bug|bird|bicicleta|polichinelo|skipping|jump|corda|hiperext|sumo|levantamento|kettlebell|swing|enrolador')
ESQ,DIR,CIMA,BAIXO=40,975,232,1325
def quadro(x):
    m=lambda e:np.array(e,float).reshape(4,4).T; C=np.array([m(q['cam']['m']) for q in x.Q]); off=np.array([q['cam']['off'] for q in x.Q],float); F=960/np.tan(np.radians(np.array([q['cam']['fov'] for q in x.Q],float))/2); return C,off,F
def enquadra(x):
    if x.c.get('enq'): return      # a câmera já veio certa do app (estudio.js, tabela ENQ)
    C,off,F=quadro(x); N=x.N; nc=max(len(q.get('corpos') or [1]) for q in x.Q); quad=np.mean([x.osso('Hips',k if nc>1 else None) for k in range(nc)],0); D=np.linalg.norm(C[:,:3,3]-quad,axis=1); ref=np.median(D[int(N*.6):max(int(N*.95),int(N*.6)+1)]); ex=np.where((D>.9*ref)&(D<1.12*ref)&(np.arange(N)>N*(.45 if N*1/x.fps>14 else 0)))[0]
    if len(ex)<5: return
    P=[]
    for k in range(nc):
        o=lambda n:x.osso(n,k if nc>1 else None); h=o('Head'); t=o('HeadTop_End') if 'HeadTop_End' in x.nm else h+(h-o('Neck'))*2; P+=[h+(t-h)*1.05]
        for l in ('Left','Right'):
            w,mm=o(l+'Hand'),o(l+'HandMiddle3' if l+'HandMiddle3' in x.nm else l+'HandMiddle1'); P+=[mm]
            f,tb=o(l+'Foot'),o(l+'ToeBase')
            if not x.slug.startswith(('triceps','pulldown','vacuo','extensao-ombro')) and (PE.search(x.slug) or np.ptp(tb[ex],0).max()>.06): P+=[tb+(tb-f)*.6,f+(f-tb)*.45+[0,-.03,0]]
    P=np.array(P); R=C[:,:3,:3]; v=np.einsum('nji,pnj->pni',R,P-C[None,:,:3,3]); px,py=v[...,0]/-v[...,2]*F,-v[...,1]/-v[...,2]*F      # em relação ao centro óptico (540, 960-off)
    cx,cy=540.,960-off[ex].mean(); X,Y=px[:,ex],py[:,ex]; x0,x1,y0,y1=X.min(),X.max(),Y.min(),Y.max()
    if cx+x0>=20 and cx+x1<=1012 and cy+y0>=200 and cy+y1<=1345: return
    z=max(1.,(x1-x0)/(DIR-ESQ),(y1-y0)/(BAIXO-CIMA)); a0,a1,b0,b1=cx+x0/z,cx+x1/z,cy+y0/z,cy+y1/z; dx=max(0,ESQ-a0)-max(0,a1-DIR); dy=max(0,CIMA-b0)-max(0,b1-BAIXO)
    w=np.clip((D/ref-.72)/.2,0,1); w=w*w*(3-2*w); 
    for n in range(N):
        zn=1+(z-1)*w[n]; d=D[n]*zn; c=quad[n]+(C[n,:3,3]-quad[n]); fw=-R[n][:,2]; prof=(quad[n]-C[n,:3,3])@fw; M=C[n].copy(); M[:3,3]=C[n,:3,3]-fw*prof*(zn-1); k=prof*zn/F[n]*w[n]; M[:3,3]+=-R[n][:,0]*dx*k+R[n][:,1]*dy*k; x.Q[n]['cam']['m']=[float(u) for u in M.T.ravel()]
    x.aj['enq']=(round(float(z),3),round(float(dx)),round(float(dy)))
def aberta(x,E=34,D=1046):
    """abertura, atenção e final: a pessoa inteira na largura do quadro (deitado, a cabeça ou os pés ficavam de fora)"""
    S=x.c.get('S') or []; t=np.array([q['t'] for q in x.Q]); G=[]
    for tp,a,b in S:
        if tp=='intro' or (tp=='exec' and x.slug in('v-up','maior-alongamento')): G.append([a,b])
        elif tp in('erros','chave'):
            if G and abs(G[-1][1]-a)<.6 and len(G)>1: G[-1][1]=b
            else: G.append([a,b])
    nc=max(len(q.get('corpos') or [1]) for q in x.Q)
    for a,b in G:
        ab=1.3 if x.slug=='v-up' and b-a>8 else 0.; i=np.where((t>=a+ab)&(t<=b))[0]
        if len(i)<2: continue
        C,off,F=quadro(x); P=[]
        for k in range(nc):
            o=lambda n:x.osso(n,k if nc>1 else None); h=o('Head'); T=o('HeadTop_End') if 'HeadTop_End' in x.nm else h+(h-o('Neck'))*2; P+=[h+(T-h)*1.1]
            for l in('Left','Right'): f,tb=o(l+'Foot'),o(l+'ToeBase'); P+=[o(l+'HandMiddle3') if x.slug=='v-up' else o(l+'Hand'),o(l+'ForeArm'),tb+(tb-f)*.5,f+(f-tb)*.4]
        P=np.array(P); R=C[:,:3,:3]; v=np.einsum('nji,pnj->pni',R,P-C[None,:,:3,3]); px=v[...,0]/-v[...,2]*F; X=px[:,i]; x0,x1=540+X.min(),540+X.max()
        if x0>=8 and x1<=1072: continue
        z=max(1.,(x1-x0)/(D-E)); a0,a1=540+(x0-540)/z,540+(x1-540)/z; dx=max(0,E-a0)-max(0,a1-D); quad=np.mean([x.osso('Hips',k if nc>1 else None) for k in range(nc)],0); d0=np.where(t<a,a-t,np.where(t>b,t-b,0)); w=np.clip(1-d0/.7,0,1); w=w*w*(3-2*w)
        for n in np.where(w>0)[0]:
            fw=-R[n][:,2]; prof=(quad[n]-C[n,:3,3])@fw; zn=1+(z-1)*w[n]; M=C[n].copy(); M[:3,3]=C[n,:3,3]-fw*prof*(zn-1)-R[n][:,0]*dx*w[n]*prof*zn/F[n]; x.Q[n]['cam']['m']=[float(u) for u in M.T.ravel()]
