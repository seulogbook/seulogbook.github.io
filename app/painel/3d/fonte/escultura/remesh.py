import bpy, numpy as np, bmesh, time, os
from scipy.spatial import cKDTree
d=np.load('corpo_hi.npz'); V=d['V'].astype(np.float64); T=d['T']; R=d['R']; J=d['J']; W=d['W']
s=(R[:,1].max()-R[:,1].min())/(V[:,1].max()-V[:,1].min())
VOX=float(os.environ.get('VOX','.0028'))/s
bpy.ops.wm.read_factory_settings(use_empty=True)
me=bpy.data.meshes.new('c'); me.vertices.add(len(V)); me.vertices.foreach_set('co',V.astype(np.float32).ravel())
me.loops.add(T.size); me.loops.foreach_set('vertex_index',T.astype(np.int32).ravel()); me.polygons.add(len(T)); me.polygons.foreach_set('loop_start',np.arange(0,T.size,3,dtype=np.int32)); me.polygons.foreach_set('loop_total',np.full(len(T),3,np.int32)); me.update()
ob=bpy.data.objects.new('c',me); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.objects.active=ob; ob.select_set(True)
t=time.time(); me.remesh_voxel_size=VOX; me.remesh_voxel_adaptivity=0; me.use_remesh_fix_poles=True
bpy.ops.object.voxel_remesh(); print('remesh',round(time.time()-t),'s', len(me.vertices))
# fica só a maior parte conectada (some o oco de dentro da boca)
bm=bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
comp=[]; vis=set()
for v in bm.verts:
    if v.index in vis: continue
    st=[v]; c=[]
    while st:
        x=st.pop()
        if x.index in vis: continue
        vis.add(x.index); c.append(x); st+= [e.other_vert(x) for e in x.link_edges]
    comp.append(c)
comp.sort(key=len); 
for c in comp[:-1]: bmesh.ops.delete(bm,geom=c,context='VERTS')
bmesh.ops.triangulate(bm,faces=bm.faces[:]); bm.to_mesh(me); bm.free()
NV=np.zeros(len(me.vertices)*3); me.vertices.foreach_get('co',NV); NV=NV.reshape(-1,3)
NT=np.zeros(len(me.polygons)*3,np.int32); me.polygons.foreach_get('vertices',NT); NT=NT.reshape(-1,3)
import scipy.sparse as sp
n=len(NV); E=np.concatenate([NT[:,[0,1]],NT[:,[1,2]],NT[:,[2,0]]]); B=sp.csr_matrix((np.ones(len(E)),(E[:,0],E[:,1])),shape=(n,n)); B=B+B.T; B.data[:]=1; L=sp.diags(1/np.asarray(B.sum(1)).ravel())@B
for _ in range(int(os.environ.get('TAUB','6'))): NV=NV+.5*((L@NV)-NV); NV=NV-.53*((L@NV)-NV)
dd,ii=cKDTree(V).query(NV)
np.savez_compressed('corpo_rm.npz',V=NV.astype(np.float32),T=NT,R=R[ii],J=J[ii],W=W[ii])
print('ok',len(NV),len(NT),'partes',len(comp),'dist max',dd.max()*s)
