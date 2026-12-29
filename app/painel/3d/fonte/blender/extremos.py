"""as duas posições extremas de cada exercício (começo e fim do movimento), de lado e de frente, para conferir amplitude e técnica"""
import sys,os,json; from cena import *; from PIL import Image,ImageDraw; from multiprocessing import Pool
W,H=236,300
def f(s):
    try:
        M=None
        for pa in('ei/','e30/'):
            p='/home/claude/mov/'+pa+s
            if not os.path.exists(p+'/quadros.jsonl'): continue
            Q=[json.loads(l) for l in open(p+'/quadros.jsonl')]; S=json.load(open(p+'/cena.json'))['S']; t=np.array([q['t'] for q in Q]); a,b=[z[1:] for z in S if z[0]=='exec'][0]; i=np.where((t>=a)&(t<=b))[0]
            if len(i)<8: continue
            P=np.array([[o[12:15] for o in (q['corpos'][0] if q.get('corpos') else q)['ossos']] for q in Q]); X=P[i].reshape(len(i),-1); X=X-X.mean(0); u,sv,_=np.linalg.svd(X,full_matrices=False); y=u[:,0]*sv[0]
            if M is None or np.ptp(y)>1.1*M[0]: M=(np.ptp(y),p,i[y.argmin()],i[y.argmax()],P,t)
        _,p,n0,n1,P,t=M; c=Cena(s,pasta=p)
        if n0>n1: n0,n1=n1,n0
        e=P[[n0,n1]].reshape(-1,3); L=np.ptp(e,0)+[.25,.3,.25]; r=[]
        for az,h in((90,L[2]),(12,L[0])):
            d=max(1.7,L[1]/.80,h/.62)
            for n in(n0,n1): I=Image.fromarray(np.asarray(c.desenha(int(n),W,H,foco='Spine',az=float(az),el=8,dist=float(d)))); r.append(np.asarray(I))
        I=Image.fromarray(np.concatenate(r,1)); ImageDraw.Draw(I).text((4,3),f'{s}  {t[n0]:.1f}s {t[n1]:.1f}s',fill=(255,255,0)); I.save(f'fo/ex/{s}.png'); return s,'ok'
    except Exception as e: return s,repr(e)
if __name__=='__main__':
    import os; os.makedirs('fo/ex',exist_ok=True)
    with Pool(2) as p:
        for s,r in p.imap_unordered(f,sys.argv[1:] or open('todos213.txt').read().split()):
            if r!='ok': print(s,r,flush=True)
    print('FIM')
