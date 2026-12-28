# escolhe os quadros mais diferentes do movimento e os closes das mãos; grava lista.json e vistas.json na pasta do exercício
import sys,json,numpy as np
from cena import *
def quadros(c,n):
    ix=[c.c['nomes'].index('mixamorig'+x) for x in ('Hips','Head','LeftHand','RightHand','LeftForeArm','RightForeArm','LeftFoot','RightFoot','LeftLeg','RightLeg')]; P=np.array([[(q['corpos'][0] if q.get('corpos') else q)['ossos'][i][12:15] for i in ix] for q in c.Q]).reshape(c.N,-1)
    s=[int(np.linalg.norm(P-P.mean(0),axis=1).argmax())]
    while len(s)<n: d=np.min([np.linalg.norm(P-P[k],axis=1) for k in s],axis=0); s.append(int(d.argmax()))
    return s
def vistas(c,n,k=0,dist=.62):
    o=[]
    for l in ('Left','Right'):
        i=c.mm.ix[l+'Hand']; M=c.K[k][n][i]; h=c.mm.H[l]; m,la=M[:3,:3]@h['m'],M[:3,:3]@h['lat']; w=M[:3,:3]@h['w']+M[:3,3]; f=np.array(c.c['nomes'].index('mixamorig'+l+'HandMiddle1')); P=(M4(c.c['bind'])if 0 else None); al=w+.055*(M[:3,:3]@h.get('f',-np.cross(h['m'],h['lat'])))
        for nome,v in (('p',m*.8+la*.7),('d',-m*.8+la*.35),('u',m*.55-la*.85)):
            v=v/np.linalg.norm(v); ol=al+v*dist; ol[1]=max(ol[1],.03); o.append([l[0]+nome,al.round(4).tolist(),ol.round(4).tolist(),24])
    return o
