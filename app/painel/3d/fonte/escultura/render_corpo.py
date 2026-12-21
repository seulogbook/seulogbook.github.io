import bpy, numpy as np, json, sys, os, math, time
args=dict(a.split('=') for a in sys.argv[1:]); qual=args.get('v','V'); vista=args.get('vista','frente'); out=args.get('out','r.png'); spp=int(args.get('spp','64'))
W_,H_=int(args.get('w','900')),int(args.get('h','1400'))
d=np.load(args.get('arq','corpo_hi.npz')); V=d[qual].astype(np.float64); T=d['T']; R=d['R']; J=d['J'].astype(int); Wt=d['W'].astype(np.float64)
r=json.load(open('pose_pe.json')); M=lambda e: np.array(e).reshape(4,4).T
S=np.array([M(b['m'])@M(i) for b,i in zip(r['bones'],r['inv'])]); B=M(r['bind']); Bi=M(r['bindInv']); MW=M(r['mw'])
Ph=np.c_[V,np.ones(len(V))]@B.T; out4=np.zeros((len(V),4))
for k in range(4): out4+=Wt[:,k:k+1]*np.einsum('nij,nj->ni',S[J[:,k]],Ph)
pw=((out4@Bi.T)@MW.T)[:,:3]
pw[:,0]-=np.median(pw[:,0]); pw[:,2]-=np.median(pw[:,2]); pw[:,1]-=pw[:,1].min()
X=np.c_[pw[:,0],-pw[:,2],pw[:,1]]          # three (y para cima) -> blender (z para cima)
# roupa pela posição de repouso
y,ax,z=R[:,1],np.abs(R[:,0]),R[:,2]
top=1.015-.018*np.clip(z/.1,0,1); hem=.665
short=(y>hem)&(y<top)&(ax<.26); cos=short&(y>top-.038)
meia=(y>.085)&(y<.21); tenis=y<=.085; sola=y<.024
cor=np.tile([.50,.50,.49],(len(R),1)); rough=np.full(len(R),.38); pano=np.zeros(len(R))
LIMA=np.array([.22,.45,.02]); cor[short]=LIMA; cor[cos]=[.012,.012,.012]; cor[meia]=[.01,.01,.01]; cor[tenis]=[.014,.014,.015]; cor[tenis&sola]=[.58,1.0,.05]
pano[short|meia|tenis]=1
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
me=bpy.data.meshes.new('corpo'); me.vertices.add(len(X)); me.vertices.foreach_set('co',X.astype(np.float32).ravel())
me.loops.add(T.size); me.loops.foreach_set('vertex_index',T.astype(np.int32).ravel()); me.polygons.add(len(T)); me.polygons.foreach_set('loop_start',np.arange(0,T.size,3,dtype=np.int32)); me.polygons.foreach_set('loop_total',np.full(len(T),3,np.int32))
me.update(); me.validate(); me.polygons.foreach_set('use_smooth',np.ones(len(T),bool))
at=me.attributes.new('cor','FLOAT_COLOR','POINT'); at.data.foreach_set('color',np.c_[cor,np.ones(len(cor))].astype(np.float32).ravel())
ap=me.attributes.new('pano','FLOAT','POINT'); ap.data.foreach_set('value',pano.astype(np.float32))
ob=bpy.data.objects.new('corpo',me); sc.collection.objects.link(ob)
m=bpy.data.materials.new('gesso'); m.use_nodes=True; nt=m.node_tree; bs=nt.nodes['Principled BSDF']
ca=nt.nodes.new('ShaderNodeAttribute'); ca.attribute_name='cor'; pa=nt.nodes.new('ShaderNodeAttribute'); pa.attribute_name='pano'
nt.links.new(ca.outputs['Color'],bs.inputs['Base Color'])
mr=nt.nodes.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value=.36; mr.inputs['To Max'].default_value=.78; nt.links.new(pa.outputs['Fac'],mr.inputs['Value']); nt.links.new(mr.outputs['Result'],bs.inputs['Roughness'])
mc=nt.nodes.new('ShaderNodeMapRange'); mc.inputs['To Min'].default_value=.45; mc.inputs['To Max'].default_value=0; nt.links.new(pa.outputs['Fac'],mc.inputs['Value']); nt.links.new(mc.outputs['Result'],bs.inputs['Coat Weight'])
bs.inputs['Coat Roughness'].default_value=.16; bs.inputs['Subsurface Weight'].default_value=.04; bs.inputs['Subsurface Radius'].default_value=(.02,.015,.012); bs.inputs['Subsurface Scale'].default_value=.01
ob.data.materials.append(m)
# piso preto brilhante
bpy.ops.mesh.primitive_plane_add(size=40); pl=bpy.context.object; pm=bpy.data.materials.new('piso'); pm.use_nodes=True; pb=pm.node_tree.nodes['Principled BSDF']
pb.inputs['Base Color'].default_value=(.004,.004,.005,1); pb.inputs['Roughness'].default_value=.14; pl.data.materials.append(pm)
# luz: principal lateral alta, dois contraluzes, preenchimento fraco
def luz(nome,loc,alvo,pot,tam,cor=(1,1,1)):
    l=bpy.data.lights.new(nome,'AREA'); l.energy=pot; l.size=tam; l.color=cor; o=bpy.data.objects.new(nome,l); sc.collection.objects.link(o); o.location=loc
    d=np.array(alvo)-np.array(loc); o.rotation_euler=(np.array(loc)*0).tolist(); o.rotation_mode='QUATERNION'
    from mathutils import Vector; o.rotation_quaternion=Vector(d).to_track_quat('-Z','Y'); return o
rot={'frente':0,'costas':180,'lado':90,'tres':30}[vista]
def gira(p):
    a=math.radians(rot); x,y,z=p; return (x*math.cos(a)-y*math.sin(a),x*math.sin(a)+y*math.cos(a),z)
luz('principal',gira((-2.6,-2.2,3.6)),(0,0,1.0),420,1.2,(1,.97,.93))
luz('contra1',gira((-2.6,2.4,2.6)),(0,0,1.1),700,.7,(.9,.95,1))
luz('contra2',gira((2.6,2.2,2.8)),(0,0,1.1),700,.7,(.9,.95,1))
luz('fill',gira((2.6,-3.0,1.2)),(0,0,1.0),40,2.5)
sc.world=bpy.data.worlds.new('w'); sc.world.use_nodes=True; sc.world.node_tree.nodes['Background'].inputs['Strength'].default_value=0
cam=bpy.data.cameras.new('c'); cam.lens=72; co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co
from mathutils import Vector
enq=args.get('enq','corpo'); dist,alt,alvo={'corpo':(5.2,1.0,.93),'torso':(2.3,1.35,1.3),'rosto':(1.0,1.62,1.6),'peito':(1.4,1.35,1.3)}[enq]
co.location=gira((0,-dist,alt)); co.rotation_mode='QUATERNION'; co.rotation_quaternion=(Vector((0,0,alvo))-Vector(co.location)).to_track_quat('-Z','Y')
sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=spp; sc.cycles.use_denoising=True
try: sc.cycles.denoiser='OPENIMAGEDENOISE'
except Exception: pass
sc.render.resolution_x=W_; sc.render.resolution_y=H_; sc.render.filepath=os.path.abspath(out); sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'
sc.render.threads_mode='FIXED'; sc.render.threads=2
t=time.time(); bpy.ops.render.render(write_still=True); print('render',vista,qual,round(time.time()-t),'s')
