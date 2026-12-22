import bpy,numpy as np,sys,math
from mathutils import Vector
# ver.py saida.jpg res spp  arquivo:chaveV:chaveF:rotY ...
out,res,spp=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); itens=sys.argv[4:]
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
m=bpy.data.materials.new('g');m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(.56,.555,.54,1);b.inputs['Roughness'].default_value=.45
zoom=float(__import__('os').environ.get('ZOOM','1')); cy=float(__import__('os').environ.get('CY','0'))
n=len(itens); passo=1.25
for k,it in enumerate(itens):
    a,kv,kf,rot=it.split(':'); d=np.load(a); V=d[kv].astype(np.float64).copy(); F=d[kf]
    lo,hi=V.min(0),V.max(0); c=(lo+hi)/2; V=(V-c)*(2/(hi[1]-lo[1])); r=math.radians(float(rot)); x,z=V[:,0].copy(),V[:,2].copy(); V[:,0]=x*math.cos(r)+z*math.sin(r); V[:,2]=-x*math.sin(r)+z*math.cos(r)
    P=np.c_[V[:,0]+(k-(n-1)/2)*passo,-V[:,2],V[:,1]]
    me=bpy.data.meshes.new('m');me.vertices.add(len(P));me.vertices.foreach_set('co',P.astype(np.float32).ravel());me.loops.add(F.size);me.loops.foreach_set('vertex_index',F.astype(np.int32).ravel());me.polygons.add(len(F));me.polygons.foreach_set('loop_start',np.arange(0,F.size,3,dtype=np.int32));me.polygons.foreach_set('loop_total',np.full(len(F),3,np.int32));me.polygons.foreach_set('use_smooth',np.ones(len(F),bool));me.update();me.materials.append(m)
    sc.collection.objects.link(bpy.data.objects.new('o',me))
def luz(loc,e,s,c=(1,1,1)):
    l=bpy.data.lights.new('l','AREA');l.energy=e;l.size=s;l.color=c;o=bpy.data.objects.new('l',l);sc.collection.objects.link(o);o.location=loc;o.rotation_mode='QUATERNION';o.rotation_quaternion=(-Vector(loc)).to_track_quat('-Z','Y')
luz((-5,-5,5),900,1.5,(1,.97,.93));luz((-5,5,3),500,1.5,(.62,.72,1));luz((5,4,3),600,1.5,(.82,.72,1));luz((5,-5,1),90,4)
sc.world=bpy.data.worlds.new('w');sc.world.use_nodes=True;sc.world.node_tree.nodes['Background'].inputs['Strength'].default_value=0
cam=bpy.data.cameras.new('c');cam.type='ORTHO';cam.ortho_scale=max(n*passo,2.1)/zoom if n*passo>2.1*0+n*passo else 2.1;co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co;co.location=(0,-10,cy);co.rotation_euler=(math.pi/2,0,0)
W=int(res*n*passo/2.1);sc.render.resolution_x=W;sc.render.resolution_y=res if zoom==1 else W;cam.sensor_fit='HORIZONTAL';cam.ortho_scale=n*passo/zoom
sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=spp;sc.cycles.use_denoising=True;sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
sc.render.image_settings.file_format='JPEG';sc.render.image_settings.quality=92;sc.render.filepath=out;bpy.ops.render.render(write_still=True)
