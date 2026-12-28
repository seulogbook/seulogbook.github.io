# Renderiza no Blender os quadros exportados do app: corpo esculpido + aparelhos + câmera igual à do app
import bpy, numpy as np, json, sys, os, math, time, base64, bmesh
from mathutils import Matrix, Vector
args=dict(a.split('=',1) for a in sys.argv[sys.argv.index('--')+1:]) if '--' in sys.argv else dict(a.split('=',1) for a in sys.argv[1:])
DIR=args['dir']; OUT=args.get('out',DIR+'/bl'); os.makedirs(OUT,exist_ok=True)
import atexit
_lf=open(OUT+'/log.txt','w',buffering=1); sys.stdout=_lf; sys.stderr=_lf
atexit.register(lambda: open(OUT+'/pronto.txt','w').write('ok'))
if args.get('modo')=='zip':
    # junta os quadros num arquivo só, para buscar de uma vez
    import zipfile, glob
    with zipfile.ZipFile(os.path.join(OUT,'quadros.zip'),'w',zipfile.ZIP_STORED) as z:
        for f in sorted(glob.glob(DIR+'/[0-9]*.jpg')): z.write(f, os.path.basename(f))
    print('zip pronto'); sys.exit(0)
if args.get('modo')=='compor':
    # junta os quadros renderizados (dir) com a camada de instruções (zip) num MP4, no editor de vídeo do Blender
    import zipfile, glob
    AQ=os.path.dirname(os.path.abspath(__file__)); FPS=int(args.get('fps','60'))
    cam_dir=os.path.join(AQ,'camada_'+os.path.basename(DIR)); os.makedirs(cam_dir,exist_ok=True)
    for z in sorted(glob.glob(os.path.join(AQ,args.get('camada','__nada__')+'*.zip'))):
        zipfile.ZipFile(z).extractall(cam_dir)
    base=sorted(os.path.basename(p) for p in glob.glob(DIR+'/[0-9]*.jpg')+glob.glob(DIR+'/[0-9]*.png'))
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
    sc.render.resolution_x=1080; sc.render.resolution_y=1920; sc.render.resolution_percentage=100; sc.render.fps=FPS
    sc.frame_start=1; sc.frame_end=len(base)
    se=sc.sequence_editor_create(); col=se.strips if hasattr(se,'strips') else se.sequences
    def faixa(nome,pasta,nomes,canal):
        s=col.new_image(name=nome,filepath=os.path.join(pasta,nomes[0]),channel=canal,frame_start=1)
        for n in nomes[1:]: s.elements.append(n)
        return s
    s1=faixa('base',DIR,base,1)
    cam=[n for n in (f"{os.path.splitext(b)[0]}.png" for b in base) if os.path.exists(os.path.join(cam_dir,n))]
    if len(cam)==len(base): s2=faixa('camada',cam_dir,cam,2); s2.blend_type='ALPHA_OVER'
    else: print('camada incompleta',len(cam),len(base))
    sc.view_settings.view_transform='Standard'
    ims=sc.render.image_settings
    try: ims.media_type='VIDEO'
    except Exception: pass
    ims.file_format='FFMPEG'; ff=sc.render.ffmpeg; ff.format='MPEG4'; ff.codec='H264'; ff.constant_rate_factor='HIGH'; ff.ffmpeg_preset='GOOD'
    sc.render.filepath=os.path.join(OUT,'video.mp4'); t0=time.time(); bpy.ops.render.render(animation=True)
    print('video pronto',round(time.time()-t0,1),'s'); sys.exit(0)
SPP=int(args.get('spp','48')); ESC=float(args.get('esc','1')); I0=int(args.get('i0','0')); I1=int(args.get('i1','999999')); PASSO=int(args.get('passo','1'))
VISTAS=json.load(open(DIR+'/vistas.json')) if args.get('vistas')=='1' else None
SL=args.get('sl','0')=='1'   # estética Seu Logbook: roupa azul, bainhas limpas, pele acetinada, recorte azul e violeta
CORPO=args.get('corpo',os.path.join(os.path.dirname(os.path.abspath(__file__)),'corpo.npz'))
cena=json.load(open(DIR+'/cena.json')); Q=[json.loads(l) for l in open(DIR+'/quadros.jsonl')]
QT=Q; LISTA=set(json.load(open(DIR+'/lista.json'))) if os.path.exists(DIR+'/lista.json') else None
Q=[q for q in Q if I0<=q['i']<=I1 and (q['i']-I0)%PASSO==0 and (LISTA is None or q['i'] in LISTA)]
M4=lambda e: np.array(e,dtype=np.float64).reshape(4,4).T
C=np.array([[1,0,0,0],[0,0,-1,0],[0,1,0,0],[0,0,0,1]],dtype=np.float64)   # three (y para cima) -> blender (z para cima)
# ---------- corpo ----------
d=np.load(CORPO); V=d['V'].astype(np.float64); T=d['T']; R=d['R']; J=d['J'].astype(int); Wt=d['W'].astype(np.float64)
MI=d['MI'].astype(int); MW=d['MW'].astype(np.float64)
ESCU='CAV' in d.files; CAV=d['CAV'] if ESCU else None   # corpo esculpido: relevo fino por vértice
if ESCU and args.get('pesos','1')=='1':
    _aqui=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,_aqui); import pesos as PS_; _cp=os.path.splitext(CORPO)[0]+'_pesos.npz'      # conta uma vez e guarda ao lado do corpo
    if os.path.exists(_cp) and os.path.getmtime(_cp)>max(os.path.getmtime(CORPO),os.path.getmtime(os.path.join(_aqui,'pesos.py'))): _z=np.load(_cp); J,Wt=_z['J'],_z['W']
    else:
        J,Wt=PS_.quadril(V,T.astype(int),J,Wt.astype(np.float32)); J,Wt=PS_.ombros(V,T.astype(int),J,Wt); _i=np.array([M4(m) for m in cena['inv']]); _v=(np.c_[V,np.ones(len(V))]@M4(cena['bind']).T)[:,:3]; J,Wt=PS_.punhos(_v,J,Wt,cena['nomes'],_i); J,Wt=PS_.polegar(_v,T.astype(int),J.astype(int),np.asarray(Wt,np.float32),cena['nomes'],_i)
        try: np.savez(_cp+'.%d.npz'%os.getpid(),J=J,W=Wt); os.replace(_cp+'.%d.npz'%os.getpid(),_cp)
        except OSError: pass
    J=J.astype(int); Wt=Wt.astype(np.float64)
# tênis: casca lisa em volta de cada pé (fecho convexo dos vértices do pé, 1,9 mm para fora), com os pesos dos próprios vértices
TEN=os.path.join(os.path.dirname(os.path.abspath(__file__)),'tenis.npz')
if os.path.exists(TEN) and len(V)==371103:
    tn=np.load(TEN); U=tn['U']; n0=len(V)
    V=np.r_[V,V[U]+tn['N']*float(tn['off'])]; T=np.r_[T,tn['F']+n0]; R=np.r_[R,R[U]]; J=np.r_[J,J[U]]; Wt=np.r_[Wt,Wt[U]]; MI=np.r_[MI,MI[U]]; MW=np.r_[MW,MW[U]]
INV=np.array([M4(m) for m in cena['inv']]); B=M4(cena['bind']); Bi=M4(cena['bindInv'])
Vb=np.c_[V,np.ones(len(V))]@B.T
y,ax,z=R[:,1],np.abs(R[:,0]),R[:,2]; top=1.015-.018*np.clip(z/.1,0,1)
short=(y>.665)&(y<top)&(ax<.26); cos=short&(y>top-.038); meia=(y>.085)&(y<.21); tenis=y<=.085; sola=y<.024
cor=np.tile([.50,.50,.49],(len(R),1)); LIMA=np.array([.22,.45,.02]); cor[short]=LIMA; cor[cos]=.012; cor[meia]=.01; cor[tenis]=[.014,.014,.015]; cor[tenis&sola]=[.58,1.0,.05]
pano=(short|meia|tenis).astype(np.float32)
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
def malha(nome,P,T):
    me=bpy.data.meshes.new(nome); me.vertices.add(len(P)); me.vertices.foreach_set('co',P.astype(np.float32).ravel())
    me.loops.add(T.size); me.loops.foreach_set('vertex_index',T.astype(np.int32).ravel()); me.polygons.add(len(T)); me.polygons.foreach_set('loop_start',np.arange(0,T.size,3,dtype=np.int32)); me.polygons.foreach_set('loop_total',np.full(len(T),3,np.int32))
    me.update(); return me
me=malha('corpo',np.zeros_like(V),T); me.polygons.foreach_set('use_smooth',np.ones(len(T),bool))
a=me.attributes.new('cor','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.c_[cor,np.ones(len(cor))].astype(np.float32).ravel())
a=me.attributes.new('pano','FLOAT','POINT'); a.data.foreach_set('value',pano)
me.attributes.new('tinta','FLOAT','POINT'); me.attributes.new('quente','FLOAT','POINT')
if SL:
    for nm,val in (('vy',V[:,1]),('vz',V[:,2]),('lado',(ax<.26).astype(np.float32))):
        a=me.attributes.new(nm,'FLOAT','POINT'); a.data.foreach_set('value',np.asarray(val,np.float32))
if ESCU:
    a=me.attributes.new('cav','FLOAT','POINT'); a.data.foreach_set('value',CAV.astype(np.float32))
corpo=bpy.data.objects.new('corpo',me); sc.collection.objects.link(corpo)
def no(nt,t,**kw):
    n=nt.nodes.new(t)
    for k,v in kw.items(): n.inputs[k].default_value=v
    return n
m=bpy.data.materials.new('gesso'); m.use_nodes=True; nt=m.node_tree; bs=nt.nodes['Principled BSDF']; L=nt.links.new
ac=nt.nodes.new('ShaderNodeAttribute'); ac.attribute_name='cor'; ap=nt.nodes.new('ShaderNodeAttribute'); ap.attribute_name='pano'
at=nt.nodes.new('ShaderNodeAttribute'); at.attribute_name='tinta'; aq=nt.nodes.new('ShaderNodeAttribute'); aq.attribute_name='quente'
quente=nt.nodes.new('ShaderNodeMix'); quente.data_type='RGBA'; quente.inputs['A'].default_value=(.92,.30,.08,1); quente.inputs['B'].default_value=(.66,.05,.02,1); L(aq.outputs['Fac'],quente.inputs['Factor'])
semp=nt.nodes.new('ShaderNodeMath'); semp.operation='MULTIPLY'; L(at.outputs['Fac'],semp.inputs[0]); inv=nt.nodes.new('ShaderNodeMath'); inv.operation='SUBTRACT'; inv.inputs[0].default_value=1; L(ap.outputs['Fac'],inv.inputs[1]); L(inv.outputs[0],semp.inputs[1])
mix=nt.nodes.new('ShaderNodeMix'); mix.data_type='RGBA'; L(semp.outputs[0],mix.inputs['Factor']); L(ac.outputs['Color'],mix.inputs['A']); L(quente.outputs['Result'],mix.inputs['B']); L(mix.outputs['Result'],bs.inputs['Base Color'])
mr=nt.nodes.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value=.36; mr.inputs['To Max'].default_value=.78; L(ap.outputs['Fac'],mr.inputs['Value']); L(mr.outputs['Result'],bs.inputs['Roughness'])
mc=nt.nodes.new('ShaderNodeMapRange'); mc.inputs['To Min'].default_value=.45; mc.inputs['To Max'].default_value=0; L(ap.outputs['Fac'],mc.inputs['Value']); L(mc.outputs['Result'],bs.inputs['Coat Weight'])
bs.inputs['Coat Roughness'].default_value=.16; bs.inputs['Subsurface Weight'].default_value=.04; bs.inputs['Subsurface Radius'].default_value=(.02,.015,.012); bs.inputs['Subsurface Scale'].default_value=.01
if SL:
    # cor e "pano" calculados por pixel a partir da altura de repouso: bainha do short, cós, meia e tênis com borda reta e nítida
    def atr(nome): n=nt.nodes.new('ShaderNodeAttribute'); n.attribute_name=nome; return n.outputs['Fac']
    def passo(v,a,b):
        n=nt.nodes.new('ShaderNodeMapRange'); n.interpolation_type='SMOOTHSTEP'
        L(v,n.inputs['Value']) if not isinstance(v,float) else None
        for k_,x_ in (('From Min',a),('From Max',b)):
            if isinstance(x_,float): n.inputs[k_].default_value=x_
            else: L(x_,n.inputs[k_])
        return n.outputs['Result']
    def op(o,a,b):
        n=nt.nodes.new('ShaderNodeMath'); n.operation=o
        for i_,x_ in enumerate((a,b)):
            if isinstance(x_,float): n.inputs[i_].default_value=x_
            else: L(x_,n.inputs[i_])
        return n.outputs[0]
    def misc(a,b,f):
        n=nt.nodes.new('ShaderNodeMix'); n.data_type='RGBA'
        for k_,x_ in (('A',a),('B',b)):
            if isinstance(x_,tuple): n.inputs[k_].default_value=(*x_,1)
            else: L(x_,n.inputs[k_])
        L(f,n.inputs['Factor']); return n.outputs['Result']
    # alturas medidas na malha do corpo (a malha de referência das cores é a do corpo antigo e deixava a bainha serrilhada)
    vy,vz,ld=atr('vy'),atr('vz'),atr('lado'); E=.0015
    lin_=lambda a_,b_: op('ADD',op('MULTIPLY',vz,a_),b_)   # a*vz + b
    tp=lin_(-.0859,.1083); tpm=lin_(-.0665,.0679)
    sh=op('MULTIPLY',op('MULTIPLY',passo(vy,-.2611-E,-.2611+E),op('SUBTRACT',1.,passo(vy,op('SUBTRACT',tp,E),op('ADD',tp,E)))),ld)
    cs=op('MULTIPLY',sh,passo(vy,op('SUBTRACT',tpm,E),op('ADD',tpm,E)))
    me_=op('MULTIPLY',passo(vy,-.8959-E,-.8959+E),op('SUBTRACT',1.,passo(vy,-.7595-E,-.7595+E)))
    te=op('SUBTRACT',1.,passo(vy,-.8959-E,-.8959+E)); so=op('SUBTRACT',1.,passo(vy,-.9672-E,-.9672+E))
    PELE=(.56,.555,.54) if not ESCU else (.40,.392,.376); SHORT=(.006,.010,.060); COS=(.008,.009,.014); MEIA=(.009,.010,.014); TENIS=(.013,.014,.018); SOLA=(.30,.38,1.0)
    c=misc(PELE,SHORT,sh); c=misc(c,COS,cs); c=misc(c,MEIA,me_); c=misc(c,TENIS,te); c=misc(c,SOLA,op('MULTIPLY',te,so))
    L(c,mix.inputs['A'])
    pano_=op('MAXIMUM',op('MAXIMUM',sh,me_),te)
    for n_ in (mr,mc,inv): L(pano_,n_.inputs['Value'] if n_ is not inv else n_.inputs[1])
    mr.inputs['To Min'].default_value=.40; mr.inputs['To Max'].default_value=.62   # pele acetinada, tecido com leve brilho
    mc.inputs['To Min'].default_value=.22                                           # menos verniz: tira o ar de plástico
    bs.inputs['Coat Roughness'].default_value=.22; bs.inputs['Subsurface Weight'].default_value=.10; bs.inputs['Subsurface Radius'].default_value=(.035,.022,.018)
if SL and ESCU:
    # sulcos entre os músculos mais escuros e cristas mais claras (também sobre o laranja), como numa escultura polida
    cv=atr('cav'); som=nt.nodes.new('ShaderNodeMapRange'); som.inputs['From Min'].default_value=-1; som.inputs['From Max'].default_value=1; som.inputs['To Min'].default_value=.50; som.inputs['To Max'].default_value=1.22; L(cv,som.inputs['Value'])
    ao=nt.nodes.new('ShaderNodeAmbientOcclusion'); ao.samples=12; ao.inputs['Distance'].default_value=.05
    aom=nt.nodes.new('ShaderNodeMapRange'); aom.inputs['To Min'].default_value=.45; aom.inputs['To Max'].default_value=1; L(ao.outputs['AO'],aom.inputs['Value'])
    mu=nt.nodes.new('ShaderNodeVectorMath'); mu.operation='SCALE'; L(mix.outputs['Result'],mu.inputs[0]); L(op('MULTIPLY',som.outputs['Result'],aom.outputs['Result']),mu.inputs['Scale']); L(mu.outputs[0],bs.inputs['Base Color'])
    mr.inputs['To Min'].default_value=.36; mc.inputs['To Min'].default_value=.18
corpo.data.materials.append(m)
# ---------- aparelhos ----------
usados=sorted({k for q in Q for k,a in enumerate(q['ap']) if a and cena['meshes'][k]['mat']['tipo']!='MeshLambertMaterial'})
def lin(h): c=[int(h[i:i+2],16)/255 for i in (0,2,4)]; return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]
def mat_aparelho(M,idx):
    k=json.dumps({x:M[x] for x in ('cor','rough','metal','estr')})+str(bool(M['map']))+(str(idx) if M['map'] else '')
    if k in matc: return matc[k]
    mm=bpy.data.materials.new('ap%d'%len(matc)); mm.use_nodes=True; nt=mm.node_tree; b=nt.nodes['Principled BSDF']; c=lin(M['cor'])
    b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=M['rough']; b.inputs['Metallic'].default_value=M['metal']
    lum=.2126*c[0]+.7152*c[1]+.0722*c[2]
    if M['cor'] in ('c9cbcd','e3e7ea','b6bbc0','d0d4d8'):   # aço/cromo: brilho forte e reflexo
        b.inputs['Metallic'].default_value=1; b.inputs['Roughness'].default_value=.16 if M['cor']=='c9cbcd' else .24
    elif M['cor']=='c8ff3d':                                  # verde da marca: acetinado com leve brilho próprio (no Seu Logbook, o azul do LB)
        if SL: c=lin('8fa6ff'); b.inputs['Base Color'].default_value=(*c,1)
        b.inputs['Roughness'].default_value=.32; b.inputs['Emission Color'].default_value=(*c,1); b.inputs['Emission Strength'].default_value=.35 if not SL else .6
    elif lum<.05:                                             # borracha / pintura escura: borda arredondada pega a luz
        b.inputs['Roughness'].default_value=.42; b.inputs['Coat Weight'].default_value=.25; b.inputs['Coat Roughness'].default_value=.3
        bv=nt.nodes.new('ShaderNodeBevel'); bv.inputs['Radius'].default_value=.004; nt.links.new(bv.outputs['Normal'],b.inputs['Normal'])
    if M['estr']:
        b.inputs['Metallic'].default_value=.7; b.inputs['Roughness'].default_value=.3; bv=nt.nodes.new('ShaderNodeBevel'); bv.inputs['Radius'].default_value=.006; nt.links.new(bv.outputs['Normal'],b.inputs['Normal'])
    if M['map']:
        fn=f"{OUT}/tex{idx}.png"; open(fn,'wb').write(base64.b64decode(M['map']['url'].split(',')[1]))
        im=bpy.data.images.load(fn); tx=nt.nodes.new('ShaderNodeTexImage'); tx.image=im; tx.interpolation='Cubic'
        if SL:   # verde-lima das texturas (anel e número do halter, anilhas) vira o azul do LB
            px=np.empty(len(im.pixels),np.float32); im.pixels.foreach_get(px); px=px.reshape(-1,4); r_,g_,b_=px[:,0],px[:,1],px[:,2]
            ver=(g_>r_*1.08)&(g_>b_*1.6)&(g_>.12)
            if ver.any():
                lv=g_[ver]; px[ver,0]=lv*.56; px[ver,1]=lv*.65; px[ver,2]=lv*1.0; im.pixels.foreach_set(px.ravel()); im.update()
        if M['map']['rep']!=[1,1]:
            mp=nt.nodes.new('ShaderNodeMapping'); tc=nt.nodes.new('ShaderNodeTexCoord'); mp.inputs['Scale'].default_value=(M['map']['rep'][0],M['map']['rep'][1],1); nt.links.new(tc.outputs['UV'],mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'],tx.inputs['Vector'])
        mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs['Factor'].default_value=1; mx.inputs['A'].default_value=(*c,1); nt.links.new(tx.outputs['Color'],mx.inputs['B']); nt.links.new(mx.outputs['Result'],b.inputs['Base Color'])
        nt.links.new(tx.outputs['Alpha'],b.inputs['Alpha'])
    matc[k]=mm; return mm
matc={}; obs={}
for k in usados:
    G=cena['meshes'][k]; P=np.array(G['pos']).reshape(-1,3); Tt=np.array(G['idx']).reshape(-1,3) if G['idx'] else np.arange(len(P)).reshape(-1,3)
    me2=malha('ap%d'%k,P,Tt)
    if G['uv']:
        uv=np.array(G['uv']).reshape(-1,2); ul=me2.uv_layers.new(); ul.data.foreach_set('uv',uv[Tt.ravel()].astype(np.float32).ravel())
    if G['nor']:
        nn=np.array(G['nor']).reshape(-1,3); me2.polygons.foreach_set('use_smooth',np.ones(len(Tt),bool))
        try: me2.normals_split_custom_set_from_vertices(nn.astype(np.float32).tolist())
        except Exception: pass
    me2.materials.append(mat_aparelho(G['mat'],k)); o=bpy.data.objects.new('ap%d'%k,me2); sc.collection.objects.link(o); obs[k]=o
print('aparelhos usados',len(usados))
# ---------- piso, luzes, câmera ----------
bpy.ops.mesh.primitive_plane_add(size=60,location=(0,0,-.002)); pl=bpy.context.object; pm=bpy.data.materials.new('piso'); pm.use_nodes=True; pb=pm.node_tree.nodes['Principled BSDF']
pb.inputs['Base Color'].default_value=(.004,.004,.005,1); pb.inputs['Roughness'].default_value=.16; pl.data.materials.append(pm)
rig=bpy.data.objects.new('rig',None); sc.collection.objects.link(rig)
def luz(nome,loc,alvo,pot,tam,cor=(1,1,1)):
    l=bpy.data.lights.new(nome,'AREA'); l.energy=pot; l.size=tam; l.color=cor; o=bpy.data.objects.new(nome,l); sc.collection.objects.link(o); o.parent=rig; o.location=loc
    o.rotation_mode='QUATERNION'; o.rotation_quaternion=(Vector(alvo)-Vector(loc)).to_track_quat('-Z','Y'); return o
luz('principal',(-2.6,-2.2,3.6),(0,0,1.0),420,1.2,(1,.97,.93)); luz('contra1',(-2.6,2.4,2.6),(0,0,1.1),700 if not SL else 820,.7,(.9,.95,1) if not SL else (.62,.72,1)); luz('contra2',(2.6,2.2,2.8),(0,0,1.1),700 if not SL else 820,.7,(.9,.95,1) if not SL else (.82,.72,1)); luz('fill',(2.6,-3.0,1.2),(0,0,1.0),40,2.5)
sc.world=bpy.data.worlds.new('w'); sc.world.use_nodes=True; sc.world.node_tree.nodes['Background'].inputs['Strength'].default_value=0
cam=bpy.data.cameras.new('c'); cam.sensor_fit='VERTICAL'; co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co
W,H=1080,1920; sc.render.resolution_x=W; sc.render.resolution_y=H; sc.render.resolution_percentage=int(100*ESC)
ENG=args.get('eng','CYCLES')
if ENG=='EEVEE':
    sc.render.engine='BLENDER_EEVEE' if 'BLENDER_EEVEE' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE_NEXT'
    ee=sc.eevee; ee.taa_render_samples=SPP
    for k_,v_ in (('use_raytracing',True),('use_shadows',True),('use_gtao',True),('shadow_ray_count',2),('shadow_step_count',8)):
        try: setattr(ee,k_,v_)
        except Exception: pass
    try: ee.ray_tracing_options.resolution_scale='1'; ee.ray_tracing_method='SCREEN'
    except Exception: pass
sc.cycles.device=args.get('dev','CPU'); sc.cycles.samples=SPP; sc.cycles.adaptive_threshold=float(args.get('limiar','0.02')); sc.cycles.use_denoising=True
if ENG!='EEVEE': sc.render.engine='CYCLES'
try: sc.cycles.denoiser='OPENIMAGEDENOISE'
except Exception: pass
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; CORTE=int(args.get('corte','0'))
if CORTE:   # renderiza só a faixa de cima (o cartão de texto cobre o resto)
    sc.render.use_border=True; sc.render.use_crop_to_border=True
    sc.render.border_min_x=0; sc.render.border_max_x=1; sc.render.border_max_y=1; sc.render.border_min_y=1-CORTE/1920
FMT=args.get('fmt','PNG'); EXT='.jpg' if FMT=='JPEG' else '.png'; sc.render.image_settings.file_format=FMT;
if FMT=='JPEG': sc.render.image_settings.quality=93
sc.render.use_persistent_data=True
if args.get('dev','CPU')=='CPU': sc.render.threads_mode='FIXED'; sc.render.threads=int(args.get('thr','2'))
else:
    pr=bpy.context.preferences.addons['cycles'].preferences
    for tipo in ('OPTIX','CUDA'):
        try: pr.compute_device_type=tipo; pr.get_devices(); ds=[d_ for d_ in pr.devices if d_.type==tipo]
        except Exception: ds=[]
        if ds:
            for d_ in pr.devices: d_.use=(d_.type==tipo)
            print('placa:',tipo,[d_.name for d_ in ds],flush=True); break
    if args.get('den','oidn')=='optix':
        try: sc.cycles.denoiser='OPTIX'
        except Exception: pass
    else:   # OIDN na placa: não deixa os pontinhos que o da OPTIX deixava em alguns quadros
        for k_,v_ in (('denoiser','OPENIMAGEDENOISE'),('denoising_use_gpu',True),('denoising_input_passes','RGB_ALBEDO_NORMAL'),('denoising_prefilter','ACCURATE'),('denoising_quality','HIGH')):
            try: setattr(sc.cycles,k_,v_)
            except Exception as e_: print('denoiser',k_,e_)
def smooth(e0,e1,x): t=np.clip((x-e0)/(e1-e0),0,1); return t*t*(3-2*t)
NC=max([len(q_.get('corpos') or [1]) for q_ in Q] or [1]); CORPOS=[(0,me,corpo)]
for kc in range(1,NC):   # segundo boneco das comparações
    m2_=me.copy(); o2_=bpy.data.objects.new('corpo%d'%kc,m2_); sc.collection.objects.link(o2_); CORPOS.append((kc,m2_,o2_))
BRACO=None
if args.get('braco','1')=='1' and ESCU:
    sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from braco import Braco
    import pickle; AJ_=pickle.load(open(DIR+'/aj.pkl','rb')) if os.path.exists(DIR+'/aj.pkl') else {}
    BRACO=Braco(cena['nomes'],INV,Vb,J,Wt); BR_N={q_['i']:n_ for n_,q_ in enumerate(QT)}
    _fps=1/max(1e-3,(QT[1]['t']-QT[0]['t']) if len(QT)>1 else 1/30)
    SOL=DIR+'/solucao.pkl'; _parte=int(args['parte'].split('/')[0]) if args.get('parte') else 0
    if _parte:   # os outros processos esperam o primeiro terminar a conta
        _t=time.time()
        while not os.path.exists(SOL) and time.time()-_t<1800: time.sleep(2)
    if os.path.exists(SOL):
        with open(SOL,'rb') as f_: KTOD,BR_R,_aps=pickle.load(f_)
        for i_,ap_ in zip(range(len(QT)),_aps):
            for j_,v_ in ap_.items(): QT[i_]['ap'][j_]=v_
    else:
        _t=time.time(); _ap0=[list(q_['ap']) for q_ in QT]
        BR_R=[]; KTOD=[]
        for kc in range(NC):
            C_=[(q_['corpos'][kc] if q_.get('corpos') else q_) for q_ in QT]
            K_=np.array([np.array([M4(b_) for b_ in q_['ossos']])@INV for q_ in C_])
            if args.get('maos','1')=='1':
                from maos import Maos,cilindros
                if kc==0: CY=cilindros(cena['meshes']); AP_=[[M4(a_) if a_ else None for a_ in q_['ap']] for q_ in QT]
                MM_=Maos(cena['nomes'],INV,CY); MM_.malha(Vb,J,Wt); K_,REL=MM_.resolve(K_,AP_,_fps,BRACO,meshes=cena['meshes'],geo=[q_.get('geo') for q_ in QT],aj={**AJ_,**AJ_.get('corpos',{}).get(kc,{})}); print('mãos',{l_:{a_:b_ for a_,b_ in r_.items() if a_!='pux'} for l_,r_ in REL.items()},flush=True)
                # halter que a mão não alcança acompanha a mão
                from ajusta import grupo
                for r_ in REL.values():
                    if 'pux' in r_ and sum(1 for w_ in REL.values() if w_.get('pux',[None])[0]==r_['pux'][0])==1:
                        k_,d_=r_['pux']
                        for j_ in grupo(AP_,k_):
                            for q_,dd_ in zip(QT,d_):
                                if q_['ap'][j_]: q_['ap'][j_]=list(q_['ap'][j_]); q_['ap'][j_][12]+=dd_[0]; q_['ap'][j_][13]+=dd_[1]; q_['ap'][j_][14]+=dd_[2]
            KTOD.append(K_); BR_R.append(BRACO.resolve(K_,fps=_fps))
        _aps=[{j_:v_ for j_,(v_,w_) in enumerate(zip(q_['ap'],p_)) if v_ is not w_} for q_,p_ in zip(QT,_ap0)]
        with open(SOL+'.tmp','wb') as f_: pickle.dump((KTOD,BR_R,_aps),f_,4)
        os.replace(SOL+'.tmp',SOL); print('braços e mãos resolvidos em',round(time.time()-_t),'s',flush=True)
    del QT
pts=[]; W32=Wt.astype(np.float32); V32=Vb.astype(np.float32); MW32=MW.astype(np.float32)
# parte=k/N: este processo faz só os quadros de posição k (mod N) da lista; vários processos dividem a mesma placa (o gargalo é o processador)
if args.get('parte'):
    _k,_n=map(int,args['parte'].split('/')); Q=[q for j,q in enumerate(Q) if j%_n==_k]
if args.get('rev')=='1': Q=Q[::-1]
for q in Q:
    if os.path.exists(f"{OUT}/{q['i']:05d}{EXT}"): continue   # retoma de onde parou
    t0=time.time()
    for kc,(cb,mec,obc) in enumerate(CORPOS):
      q_=(q['corpos'][kc] if q.get('corpos') else q); obc.hide_render=not q_.get('vis',1)
      if obc.hide_render: continue
      MW_=M4(q_['mw']); S=np.array([M4(b) for b in q_['ossos']])@INV; K=KTOD[kc][BR_N[q['i']]] if BRACO else S   # malha presa ao próprio objeto: o three desfaz a matriz dela em todo quadro (com dois bonecos, usar a do primeiro tirava o segundo de cena)
      # pele: mistura as matrizes dos ossos por vértice (12 números, precisão simples) e aplica de uma vez; era o gargalo do lote (3 a 5 s por quadro)
      K12=(C@K)[:,:3,:].reshape(len(K),12).astype(np.float32); Mb=W32[:,0:1]*K12[J[:,0]]
      for k in range(1,J.shape[1]): Mb+=W32[:,k:k+1]*K12[J[:,k]]
      X=np.empty((len(Vb),3),np.float32)
      for i_ in range(3): X[:,i_]=Mb[:,4*i_]*V32[:,0]+Mb[:,4*i_+1]*V32[:,1]+Mb[:,4*i_+2]*V32[:,2]+Mb[:,4*i_+3]*V32[:,3]
      if BRACO and BR_R[kc]:   # braço anatômico: cotovelo em dobradiça e giro da mão espalhado pelo antebraço
          def _sem(id_,fora):
              r=np.zeros((len(id_),3)); Jj,Ww=J[id_],W32[id_]; vv=V32[id_]
              for k in range(J.shape[1]):
                  w_=Ww[:,k]*~np.isin(Jj[:,k],fora); sel=w_>0
                  if sel.any(): KK=K[Jj[sel,k]][:,:3,:]; r[sel]+=w_[sel,None]*np.einsum('nij,nj->ni',KK,vv[sel])
              return r
          Y=(X@C[:3,:3].astype(np.float32)).astype(np.float64); Y=BRACO.aplica(BR_R[kc],BR_N[q['i']],Y,_sem); X=(Y@C[:3,:3].T).astype(np.float32)
      mec.vertices.foreach_set('co',X.ravel()); mec.update()
      if q_['act']:
          A=np.array(q_['act'],np.float32); a_=A[MI]; s1_=MW32*smooth(.27,.42,a_); tin=s1_.sum(1); qu=(s1_*smooth(.42,.85,a_)).sum(1)/np.maximum(tin,1e-4)
          mec.attributes['tinta'].data.foreach_set('value',np.clip(tin*.95,0,1).astype(np.float32)); mec.attributes['quente'].data.foreach_set('value',qu.astype(np.float32))
    for k,o in obs.items():
        a=q['ap'][k]
        if a and q.get('geo') and str(k) in q['geo']: P_=np.array(q['geo'][str(k)]['p'],np.float32); (len(P_)==3*len(o.data.vertices)) and (o.data.vertices.foreach_set('co',P_), o.data.update())
        if a: o.hide_render=False; o.matrix_world=Matrix((C@M4(a)).tolist())
        else: o.hide_render=True
    Mc=C@M4(q['cam']['m']); co.matrix_world=Matrix(Mc.tolist()); cam.angle_y=math.radians(q['cam']['fov']); cam.shift_y=-q['cam']['off']/H; cam.clip_start=.05; cam.clip_end=60
    if args.get('foco'):
        P_=(C@M4(q['mw'])@Bi@M4(cena['bind'])) if 0 else None; ib=cena['nomes'].index('mixamorig'+args['foco']); pb_=(C@M4(q['ossos'][ib]))[:3,3]; az_,el_,di_=(math.radians(float(args.get('az','40'))),math.radians(float(args.get('el','15'))),float(args.get('dist','.9')))
        ol_=Vector(pb_)+Vector((math.sin(az_)*math.cos(el_)*di_,-math.cos(az_)*math.cos(el_)*di_,math.sin(el_)*di_)); co.matrix_world=Matrix.Translation(ol_)@(Vector(pb_)-ol_).to_track_quat('-Z','Y').to_matrix().to_4x4(); cam.shift_y=-.146; Mc=np.array(co.matrix_world)
    yaw=math.atan2(Mc[0,2],-Mc[1,2]); rig.rotation_euler=(0,0,yaw)   # luzes giram com a câmera (como no app)
    if VISTAS is not None:   # prova: vários closes por quadro, com a luz do vídeo; cada vista = [nome, alvo, olho, abertura] em coordenadas do app
        for nome_,al_,ol_,fo_ in VISTAS.get(str(q['i']),[]):
            fn_=f"{OUT}/{q['i']:05d}_{nome_}{EXT}"
            if os.path.exists(fn_): continue
            al_,ol_=(Vector((C[:3,:3]@np.array(p_)).tolist()) for p_ in (al_,ol_)); co.matrix_world=Matrix.Translation(ol_)@(al_-ol_).to_track_quat('-Z','Y').to_matrix().to_4x4(); cam.angle_y=math.radians(fo_); cam.shift_y=0; cam.clip_start=.01
            sc.render.use_border=False; sc.render.resolution_x=sc.render.resolution_y=int(args.get('lado','420')); sc.render.resolution_percentage=100; sc.render.filepath=fn_; bpy.ops.render.render(write_still=True)
        sc.render.resolution_x=W; sc.render.resolution_y=H; sc.render.resolution_percentage=int(100*ESC); sc.render.use_border=bool(CORTE); co.matrix_world=Matrix(Mc.tolist()); cam.angle_y=math.radians(q['cam']['fov']); cam.shift_y=-q['cam']['off']/H; cam.clip_start=.05
        if args.get('so')=='vistas': continue
    tp=time.time()-t0; sc.render.filepath=f"{OUT}/{q['i']:05d}{EXT}"; bpy.ops.render.render(write_still=True)
    print('quadro',q['i'],round(time.time()-t0,1),'s',flush=True)
    open(OUT+'/progresso.txt','a').write(f"{q['i']} {time.time()-t0:.1f} prep {tp:.1f}\n")
