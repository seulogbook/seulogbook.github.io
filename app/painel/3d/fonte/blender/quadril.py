# extensão máxima do quadril e inclinação do tronco (hiperextensão)
import sys; from cena import *; from multiprocessing import Pool
def f(s):
    c=Cena(s); nm=[q.replace('mixamorig','') for q in c.c['nomes']]; o=[]
    for k in range(c.nc):
        m={'L':[], 'R':[]}; co=[]
        for Q in c.Q:
            O=(Q['corpos'][k] if Q.get('corpos') else Q)['ossos']; P=lambda n:np.array(O[nm.index(n)][12:15],float)
            lu,ru=P('LeftUpLeg'),P('RightUpLeg'); h=(lu+ru)/2; lat=lu-ru; lat/=np.linalg.norm(lat)
            def ang(a,b):
                a=a-lat*(a@lat); b=b-lat*(b@lat); return np.degrees(np.arctan2(np.cross(a,b)@lat,a@b))
            t=(P('LeftArm')+P('RightArm'))/2-h; 
            for l,u in(('L','LeftUpLeg'),('R','RightUpLeg')):
                a=ang(-t,P(u.replace('Up',''))-P(u)); m[l].append(a)
            co.append(ang(P('Spine')-h,t))
        o.append({l:(round(min(v)),int(np.argmin(v)),round(max(v)),int(np.argmax(v))) for l,v in m.items()}|{'tr':(round(min(co)),round(max(co)))})
    return s,o
if __name__=='__main__':
    S=sys.argv[1:] or [x.strip() for x in open('todos213.txt') if x.strip()]
    with Pool(2) as p:
        for s,o in p.imap(f,S): print(s,o,flush=True)
