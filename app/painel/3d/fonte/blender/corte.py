# corpo ou mãos fora do quadro na abertura, na atenção, no final e na execução
import sys; from cena import *; from multiprocessing import Pool
B=('Head','HeadTop_End','LeftHand','RightHand','LeftForeArm','RightForeArm','LeftFoot','RightFoot','LeftToeBase','RightToeBase','Hips')
def f(s):
    try:
        d='en/'+s; c=json.load(open(d+'/cena.json')); Q=[json.loads(l) for l in open(d+'/quadros.jsonl')]; ajusta(s,c,Q); nm=[q.replace('mixamorig','') for q in c['nomes']]; ix=[nm.index(b) for b in B if b in nm]; o={}
        t=np.array([q['t'] for q in Q])
        for tp,a,b in c['S']:
            if tp=='setup': continue
            for n in np.where((t>=a)&(t<=b))[0][::5]:
                q=Q[n]; M=np.linalg.inv(M4(q['cam']['m'])); F=960/np.tan(np.radians(q['cam']['fov'])/2)
                for C in(q.get('corpos') or [q]):
                    P=np.array([C['ossos'][i][12:15] for i in ix]); v=P@M[:3,:3].T+M[:3,3]; x=540+F*v[:,0]/-v[:,2]; y=960-q['cam']['off']-F*v[:,1]/-v[:,2]
                    fx=max(float((-x).max()),float((x-1080).max())); fy=float((40-y).max()); r=o.setdefault(tp,[0,0,'']); 
                    if fx>r[0]: r[0]=round(fx); r[2]=[B[i] for i in np.where((x<0)|(x>1080))[0]]
                    if fy>r[1]: r[1]=round(fy)
        return s,{k:v for k,v in o.items() if v[0]>5 or v[1]>0}
    except Exception as e: return s,repr(e)
if __name__=='__main__':
    S=sys.argv[1:] or [x.split('/')[1] for x in sorted(__import__('glob').glob('en/*/ok'))]
    with Pool(2) as p:
        for s,o in p.imap(f,S):
            if o: print(s,o,flush=True)
    print('fim',len(S))
