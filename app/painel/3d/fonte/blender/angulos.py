"""menor e maior dobra de joelho, quadril e cotovelo na execução"""
import sys,os,json; from cena import *; from multiprocessing import Pool
def an(a,b,c): u,v=a-b,c-b; return 180-np.degrees(np.arccos(np.clip((u*v).sum(1)/np.linalg.norm(u,axis=1)/np.linalg.norm(v,axis=1),-1,1)))
def f(s):
    R={}
    for pa in('ei','e30'):
        p=f'/home/claude/mov/{pa}/{s}'
        if not os.path.exists(p+'/quadros.jsonl'): continue
        try: c=Cena(s,pasta=p)
        except Exception as e: continue
        S=[z for z in c.c['S'] if z[0]=='exec'][0]; t=np.array([q['t'] for q in c.Q]); i=np.where((t>=S[1])&(t<=S[2]))[0]; ix=c.mm.ix; P=np.array(c.mm.P); K=c.K[0]
        j=lambda b:np.array([(K[n][ix[b]]@np.r_[P[ix[b]][:3],1])[:3] for n in i])
        for l in('Left','Right'):
            for nome,a,b,d in(('jo',l+'UpLeg',l+'Leg',l+'Foot'),('co',l+'Arm',l+'ForeArm',l+'Hand')):
                v=an(j(a),j(b),j(d)); o=R.setdefault(nome+l[0],[v.min(),v.max()]); o[0]=min(o[0],v.min()); o[1]=max(o[1],v.max())
            up=j(l+'UpLeg'); v=an(j('Neck'),(up+j('Hips')*0),j(l+'Leg')); o=R.setdefault('qu'+l[0],[v.min(),v.max()]); o[0]=min(o[0],v.min()); o[1]=max(o[1],v.max())
    return s+' '+' '.join(f'{k}:{int(a)}-{int(b)}' for k,(a,b) in R.items())
if __name__=='__main__':
    with Pool(2) as p:
        for r in p.imap(f,sys.argv[1:] or open('todos213.txt').read().split()): print(r,flush=True)
    print('FIM')
