import sys,os,cena; from cena import *; from multiprocessing import Pool; from PIL import Image,ImageDraw
def f(s):
    o=f'fo/in/{s}.jpg'
    if os.path.exists(o): return s,0
    try:
        c=Cena(s,pasta='en/'+s); t=np.array([q['t'] for q in c.Q]); L=[]
        for tp,a,b in c.c['S']:
            for u in ((.5,) if tp!='exec' else (.1,.22,.34,.5,.66,.82)):
                n=int(np.abs(t-(a+(b-a)*u)).argmin()); I=Image.fromarray(c.desenha(n,216,272)); ImageDraw.Draw(I).text((4,3),tp,fill=(255,255,0)); L.append(np.asarray(I))
        L=L[:14]+[L[0]*0]*(14-len(L)); I=Image.fromarray(np.concatenate(L,1)); ImageDraw.Draw(I).text((4,256),s,fill=(120,255,255)); I.save(o,quality=88)
        # saltos: mãos e cotovelos de um quadro para o outro no vídeo inteiro (10 por segundo)
        m=0
        for k in range(c.nc):
            for r in c.R[k]:
                for q in('E','W'): m=max(m,float(np.linalg.norm(np.diff(r[q],axis=0),axis=1).max()))
                m=max(m,.0)
        cm=np.array([q['cam']['m'][12:15] for q in c.Q]); j=float(np.linalg.norm(np.diff(cm,axis=0),axis=1).max())
        return s,(round(m*100),round(j*100))
    except Exception as e: return s,repr(e)
if __name__=='__main__':
    S=[x.strip() for x in open('todos213.txt') if x.strip() and os.path.exists('en/'+x.strip()+'/ok')]
    with Pool(2) as p:
        for s,r in p.imap_unordered(f,S): print(s,r,flush=True)
    print('FIM')
