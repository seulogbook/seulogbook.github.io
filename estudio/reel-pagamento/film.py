import sys,os,time
sys.argv0=sys.argv[:]
import h1
from h1 import *
def main(q,saida):
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS); p=b.new_page(viewport={'width':1080,'height':1920}); p.on('console',lambda m:'GPU stall' in m.text or '404' in m.text or print(m.text[:300])); p.on('pageerror',lambda e:print('E',e))
        p.goto('http://127.0.0.1:%d/r/cena.html'%h1.PORTA); p.evaluate('pronto'); t0=time.time()
        for k,(f,t) in enumerate(q):
            n=saida%f
            if os.path.exists(n): continue
            p.evaluate('t=>vai(t)',t); p.screenshot(path=n,type='jpeg',quality=94,scale='css')
            if k%60==0: print(f,round(time.time()-t0),flush=True)
if __name__=='__main__':
    if sys.argv[1]=='prova': os.makedirs('pv',exist_ok=True); L=[float(x) for x in sys.argv[2].split(',')]; [os.path.exists('pv/%05.2f.jpg'%x) and os.remove('pv/%05.2f.jpg'%x) for x in L]; main([(x,x) for x in L],'pv/%05.2f.jpg')
    else:
        a,z,s=map(int,sys.argv[2].split(',')); os.makedirs('fr',exist_ok=True); main([(i,i/30) for i in range(a,z,s)],'fr/%04d.jpg')
