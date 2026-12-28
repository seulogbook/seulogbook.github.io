# acha quadros com pontinhos (falha do redutor de ruído). Ponto = pixel que difere de pelo menos 7 dos 8 vizinhos para o mesmo lado.
# Compara com os quadros vizinhos: o que é do próprio desenho (furo, letra, brilho) aparece em todos; a falha aparece em um ou dois.
import subprocess,numpy as np
def pontos(g,dif=7):
    g=g.astype(np.int16); c=g[1:-1,1:-1]; a=np.zeros(c.shape,np.int8); b=np.zeros(c.shape,np.int8)
    for y in (0,1,2):
        for x in (0,1,2):
            if (y,x)==(1,1): continue
            d=c-g[y:y+c.shape[0],x:x+c.shape[1]]; a+=d>dif; b+=d<-dif
    return np.pad((a>=7)|(b>=7),1)
def acha(entrada,ff='ffmpeg',W=810,H=1020,B=24,minimo=13,excesso=8,**kw):
    p=subprocess.Popen([ff,'-v','error',*entrada,'-vf',f'scale={W}:{H}:flags=area,format=gray','-pix_fmt','gray','-f','rawvideo','-'],stdout=subprocess.PIPE,bufsize=W*H*4,**kw); K=[]; h,w=H//B*B,W//B*B
    while True:
        b=p.stdout.read(W*H)
        if len(b)<W*H: break
        K.append(pontos(np.frombuffer(b,np.uint8).reshape(H,W))[:h,:w].reshape(h//B,B,w//B,B).sum((1,3)))
    K=np.array(K,np.int16); M=np.pad(K,((0,0),(2,2),(2,2)),mode='edge'); M=np.max([M[:,i:i+K.shape[1],j:j+K.shape[2]] for i in range(5) for j in range(5)],0); o=[]
    for n in range(len(K)):
        v=np.sort([M[k] for k in (n-4,n-3,n-2,n+2,n+3,n+4) if 0<=k<len(K)],0); v=v[len(v)//2-1] if len(v)>1 else v[0]; d=np.where(K[n]>=minimo,K[n]-v,-99); y,x=np.unravel_index(d.argmax(),d.shape)
        if d[y,x]>=excesso: o.append((n,int(K[n,y,x]),int(d[y,x]),int(x*B+B//2),int(y*B+B//2)))
    return o
if __name__=='__main__':
    import sys
    for a in sys.argv[1:]: r=acha(['-i',a]); print(a.split('/')[-1],len(r),sorted(r,key=lambda z:-z[2])[:40])
