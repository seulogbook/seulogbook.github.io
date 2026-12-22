import json,numpy as np,glob
f=[g for g in glob.glob('/home/claude/rp/**/cena.json',recursive=True)][0]
c=json.load(open(f)); n=c['nomes']; INV=np.array([np.array(m).reshape(4,4).T for m in c['inv']]); B=np.array(c['bind']).reshape(4,4).T
G=np.linalg.inv(B)@np.linalg.inv(INV)  # ossos no espaço dos vértices V
P=G[:,:3,3]; np.savez('ossos.npz',nomes=np.array(n),P=P,G=G)
for a,p in zip(n,P): print(a.replace('mixamorig',''),p.round(3), end=' | ')
print(); print(B)
