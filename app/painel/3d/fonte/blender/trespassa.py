# barra, alavanca ou cabo saindo pelas costas da mão ou do pulso (a palma e a polpa dos dedos podem encostar)
import sys,cena; from cena import *; from multiprocessing import Pool
def nrm(v): return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-12)
fn=np.cross(V0[T0[:,1]]-V0[T0[:,0]],V0[T0[:,2]]-V0[T0[:,0]]); NV=np.zeros((len(V0),3)); [np.add.at(NV,T0[:,j],fn) for j in range(3)]; NV=nrm(NV)
def tubos(meshes):   # cilindros de qualquer comprimento, também quando a malha junta várias peças
    from maos import cilindros
    return cilindros(meshes)
def f(s):
    try:
        c=Cena(s); nm=[n.replace('mixamorig','') for n in c.c['nomes']]; cy=tubos(c.c['meshes']); dom=cena.J[np.arange(len(V0)),cena.Wt.argmax(1)]; r=[]
        for k in range(c.nc):
            for l in('Left','Right'):
                iH=nm.index(l+'Hand'); h=c.mm.H[l]; d=np.where((dom==iH)&(NV@h['m']<-.35))[0]; b=(0,0,0)
                for n in np.unique(np.linspace(0,c.N-1,7).astype(int)):
                    X=c.corpo(n,k,ids=d)
                    for y in cy:
                        A=c.AP[n][y['k']]
                        if A is None or y['c'] is None: continue
                        if (c.Q[n].get('geo') or {}).get(str(y['k'])): continue
                        I=np.linalg.inv(A); e=np.cbrt(abs(np.linalg.det(A[:3,:3]))); p=X@I[:3,:3].T+I[:3,3]-y['c']; t=p@y['ax']; q=np.linalg.norm(p-t[:,None]*y['ax'],axis=1); ins=(np.abs(t)<y['L']/2)&(q<y['r']); 
                        if ins.sum()>b[0]: b=(int(ins.sum()),int(n),y['k'],round(float((y['r']-q[ins]).max()*e*1000)),len(d))
                r.append((l[0]+(str(k) if k else ''),*b))
        return s,r
    except Exception as e: return s,repr(e)
if __name__=='__main__':
    S=sys.argv[1:] or [x.strip() for x in open('todos213.txt') if x.strip()]
    with Pool(2) as p:
        for s,r in p.imap(f,S):
            if isinstance(r,str): print(s,r,flush=True); continue
            r=[a for a in r if a[0:1] and a[1]>6]
            if r: print(s,r,flush=True)
    print('fim')
