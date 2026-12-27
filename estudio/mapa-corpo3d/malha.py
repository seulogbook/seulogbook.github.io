# corpo anatômico em 3D para o mapa do app: músculos por grupo (mesma divisão do app), sombra de contato e coordenada da fibra em cada vértice
import json,re,numpy as np,trimesh,fast_simplification as fs,time,struct,sys
from scipy.spatial import cKDTree
T0=time.time();L='/home/claude/lib/';I=json.load(open(L+'i.json'));V=np.fromfile(L+'v.bin','<f4').reshape(-1,3);F=np.fromfile(L+'f.bin','<u4').reshape(-1,3)
G=['chest','shoulders','triceps','biceps','forearms','traps','lats','middle back','lower back','abdominals','glutes','quadriceps','hamstrings','calves','adductors','abductors']
# no arquivo do modelo os nomes ascendente e descendente do trapézio estão trocados: vale a posição (superior: y 1,42 a 1,58)
R=[('chest','pectoralis major|Abdominal part of pect'),('shoulders','deltoid muscle'),('triceps','triceps brachii|Anconeus'),('biceps','biceps brachii|Brachialis|Coracobrach'),
('forearms','Brachioradialis|carpi|Extensor digitorum$|Extensor digiti minimi|Extensor pollicis|Extensor indicis|Abductor pollicis longus|flexor digitorum superficialis|Flexor digitorum profundus|Flexor pollicis longus|Palmaris longus|pronator|Pronator|Supinator'),
('traps','Ascending part of trapezius'),('middle back','(Transverse|Descending) part of trapezius|Rhomboid'),('lats','Latissimus|Teres major'),('lower back','Iliocostalis (lum|thor)|Longissimus thor|Spinalis thor|Multifidus (lum|thor)|Quadratus lumborum'),
('abdominals','Rectus abdominis|oblique muscle|abdominal oblique|Pyramidalis'),('glutes','Gluteus maximus'),('abductors','Gluteus (medius|minimus)|Tensor|Iliotibial'),('quadriceps','Vastus|Rectus femoris'),('hamstrings','biceps femoris|Semitend|Semimemb'),
('calves','gastrocnemius|Soleus|Calcaneal tendon|Plantaris'),('adductors','Adductor (brevis|longus|magnus|minimus)|Gracilis|Pectineus')]
# fora: face e língua (a cabeça vem do escaneamento), parede interna, septos
FORA='HOW|yoid|bicularis oris|anguli oris|oculi|nasi|asalis|ygomat|Bucin|asseter|terygoid|emporal|rontalis|ccipitalis|rocerus|isorius|entalis|labi|anguli|glossus|digastric|igastric|haryng|rytenoid|cricoid|cricothy|epiglot|rectus muscle|superior oblique|Inferior oblique|tarsus|tendinous ring|palpebr|supercil|Epicran|Platysma|iaphragm|ntercost|sphincter|analis|coccyg|septum|Transversus (thor|abd)|HOW|palat|Levator nas'
OSS_FORA='tooth|incisor|canine|molar|andible|axilla|asal|arietal|rontal|ccipital|emporal|phenoid|thmoid|ygomatic|acrimal|omer|oncha|alleus|ncus|tapes|yoid|kull|orbit|inus of'
FIO='Iliotibial|Calcaneal|aponeur|Linea alba|ligament'
ob=[];n0=0
for o in I:
    n=re.sub(r'(\.[lr])?(\.\d+)?$','',o['n']).strip('()');lado=0 if '.l' in o['n'] else 1
    if o['k'] not in 'mo':continue
    if re.search(FORA if o['k']=='m' else OSS_FORA,n):
        if not re.search('Rectus femoris|abdominal oblique|Digitorum',n):continue
    v=V[o['v'][0]:sum(o['v'])].astype(float);f=F[o['f'][0]:sum(o['f'])]
    if v[:,1].min()>1.56:continue
    _,a,b=np.unique(np.round(v,5),axis=0,return_index=True,return_inverse=True);f=b.ravel()[f];v=v[a];f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])]
    g=0
    if o['k']=='m':
        for k,p in R:
            if re.search(p,n):g=G.index(k)+1;break
    if g==0 and lado is None:pass
    m=trimesh.Trimesh(v,f,process=False);
    if m.volume<0:f=f[:,::-1]
    ob.append(dict(n=n,g=g,s=lado,v=v,f=f,k=o['k'],liso=bool(re.search(FIO,n)) or o['k']=='o'))
print(len(ob),'peças',sum(len(o['f']) for o in ob),'triângulos',{G[i-1]:sorted({o['n'] for o in ob if o['g']==i}).__len__() for i in range(1,17)})
print('sem grupo:',sorted({o['n'] for o in ob if o['g']==0 and o['k']=='m'}))
# cabeça do escaneamento, na mesma posição da abertura
d=np.load('/home/claude/v8/cab.npz');h=d['v'].astype(float);hf=d['f'];E_=.0509
hv=np.stack([(h[:,0]+.03)*E_,1.488+(h[:,2]+.43)*E_,-(h[:,1]*E_+.017)],1);_,a,b=np.unique(np.round(hv,5),axis=0,return_index=True,return_inverse=True);hf=b.ravel()[hf];hv=hv[a];ok=(hv[hf][:,:,1].max(1)>1.40);hf=hf[ok&(hf[:,0]!=hf[:,1])&(hf[:,1]!=hf[:,2])&(hf[:,0]!=hf[:,2])]
hv2,hf2=trimesh.remesh.subdivide(hv,hf);u=np.unique(hf2);mp=-np.ones(len(hv2),int);mp[u]=np.arange(len(u));hv2=hv2[u];hf2=mp[hf2]
# cena para a sombra de contato
AV=[];AF=[];k=0
for o in ob:AV.append(o['v']);AF.append(o['f']+k);k+=len(o['v'])
corpo=trimesh.Trimesh(np.vstack(AV),np.vstack(AF),process=False);RI=trimesh.ray.ray_pyembree.RayMeshIntersector(corpo)
hd=trimesh.Trimesh(hv2,hf2,process=False);RH=trimesh.ray.ray_pyembree.RayMeshIntersector(hd)
rng=np.random.default_rng(3)
def ao(v,n,K,RR,dist=.35):
    s=np.zeros(len(v),'f4')
    for i in range(K):
        r=rng.normal(size=v.shape);r/=np.linalg.norm(r,axis=1,keepdims=True);r=r+n*1.001;r/=np.linalg.norm(r,axis=1,keepdims=True)
        for a in range(0,len(v),400000):
            l=slice(a,a+400000);s[l]+=~RR.intersects_any(v[l]+n[l]*.0006,r[l])
    return s/K
P=[];N=[];A=[];GR=[];FB=[];Tn=[];k=0;tot=0
for o in ob:
    m=trimesh.Trimesh(o['v'],o['f'],process=False);cen=m.triangles_center;fn=m.face_normals
    vis=ao(cen,fn,40,RI);viz=vis>.06
    if not viz.any():continue
    # mantém vizinhas da parte visível
    vv=np.zeros(len(o['v']),bool);vv[o['f'][viz]]=True;fk=vv[o['f']].any(1);o['f']=o['f'][fk]
    u=np.unique(o['f']);mp=-np.ones(len(o['v']),int);mp[u]=np.arange(len(u));v=o['v'][u];f=mp[o['f']];area=trimesh.Trimesh(v,f,process=False).area
    alvo=int(max(60,min(len(f),area*(float(sys.argv[1]) if len(sys.argv)>1 else 1.05e5)*(1.25 if o['g'] else .8))))
    if alvo<len(f)*.97:v,f=fs.simplify(v.astype('f4'),f.astype('u4'),target_count=alvo);v=v.astype(float)
    m=trimesh.Trimesh(v,f,process=False);n=np.nan_to_num(m.vertex_normals)
    c=o['v']-o['v'].mean(0);_,_,E=np.linalg.svd(c[::max(1,len(c)//3000)],full_matrices=False);q=(v-o['v'].mean(0))@E.T
    P.append(v);N.append(n);A.append(ao(v,n,72,RI));GR.append(np.full(len(v),(o['g']<<1|o['s']) if o['g'] else (0 if not o['liso'] else 1)));FB.append(q);Tn.append(f+k);k+=len(v)
print('corpo',k,'vértices',sum(map(len,Tn)),'triângulos',round(time.time()-T0),'s')
n=np.nan_to_num(hd.vertex_normals);P.append(hv2);N.append(n);A.append(ao(hv2,n,72,RH));GR.append(np.full(len(hv2),62));FB.append(hv2*0);Tn.append(hf2+k)
P,N,A,GR,FB,Tn=map(np.concatenate,(P,N,A,GR,FB,Tn));fica=(A[Tn].max(1)>.05);Tn=Tn[fica];u=np.unique(Tn);mp=-np.ones(len(P),int);mp[u]=np.arange(len(u));Tn=mp[Tn];P,N,A,GR,FB=[x[u] for x in(P,N,A,GR,FB)];print('total',len(P),len(Tn),'y',P[:,1].min(),P[:,1].max(),'ao',np.percentile(A,[5,50,95]))
np.savez('/home/claude/v8/corpo3d.npz',P=P,N=N,A=A,G=GR,B=FB,T=Tn)

# arquivo: cabeçalho nv nt (u32), depois blocos por campo (melhor compressão): pos i16x3, normal i8x3, sombra u8, grupo u8, fibra i16x2, índices u32
alt=1.8/(P[:,1].max()-P[:,1].min());cy=(P[:,1].max()+P[:,1].min())/2
# ordena os vértices pela primeira aparição nos triângulos, para gravar índices como diferença
_,pri=np.unique(Tn.ravel(),return_index=True);ordem=Tn.ravel()[np.sort(pri)];mp=np.empty(len(P),int);mp[ordem]=np.arange(len(ordem));Tn=mp[Tn];P,N,A,GR,FB=[x[ordem] for x in(P,N,A,GR,FB)]
Q=np.round((P-[0,cy,0])*alt*32000).astype('<i2');B=np.round(np.clip(FB[:,1:3]*alt,-.99,.99)*32000).astype('<i2')
b=struct.pack('<II',len(P),len(Tn))
def dl(a):
    a=a.astype(a.dtype);d_=np.diff(a,prepend=a.dtype.type(0));return d_.astype(a.dtype).tobytes()
for i in range(3):b+=dl(Q[:,i])
for i in range(2):b+=dl(B[:,i])
for i in range(3):b+=np.round(N[:,i]*127).astype('i1').tobytes()
b+=np.round(A*255).astype('u1').tobytes()+GR.astype('u1').tobytes()
idx=Tn.ravel().astype('<i4');b+=b'\0'*((4-len(b)%4)%4);b+=dl(idx)
import gzip;open('/home/claude/v8/corpo3d.bin','wb').write(b);print('arquivo',len(b)//1024,'KB, comprimido',len(gzip.compress(b,6))//1024,'KB','escala',alt,cy)
