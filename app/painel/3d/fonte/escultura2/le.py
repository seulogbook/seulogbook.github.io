import numpy as np
V=[];F=[];o=[]
for l in open('/home/claude/esc/orig/full_body/body_obj.OBJ',errors='ignore'):
    if l.startswith('v '): V.append(l.split()[1:4])
    elif l.startswith('f '):
        i=[int(x.split('/')[0])-1 for x in l.split()[1:]]
        for k in range(1,len(i)-1): F.append((i[0],i[k],i[k+1]))
    elif l[0] in 'og': o.append(l.strip())
V=np.array(V,float);F=np.array(F,np.int32);np.savez('esc.npz',V=V,F=F)
print(V.shape,F.shape,V.min(0),V.max(0),o[:5])
c=np.load('/mnt/user-data/uploads/anabtech_render/corpo.npz')
for k in c: print(k,c[k].shape,c[k].dtype, c[k].min(0) if c[k].ndim==2 and c[k].shape[1]==3 else '', c[k].max(0) if c[k].ndim==2 and c[k].shape[1]==3 else '')
