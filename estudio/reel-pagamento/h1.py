import http.server,functools,threading,sys
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def translate_path(self,p):
        p=p.split('?')[0]
        return '/home/claude/reel'+p[2:] if p.startswith('/r/') else '/home/claude/seulogbook.github.io'+p
import os
PORTA=int(os.environ.get('PORTA','8455'))
s=http.server.ThreadingHTTPServer(('127.0.0.1',PORTA),Q); threading.Thread(target=s.serve_forever,daemon=True).start()
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--ignore-gpu-blocklist']
if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS); p=b.new_page(viewport={'width':900,'height':900}); p.on('console',lambda m:print(m.text[:300])); p.on('pageerror',lambda e:print('E',e))
        p.goto('http://127.0.0.1:8455/r/holo.html'); print(p.evaluate('ini'))
        import time; t=time.time(); p.evaluate("q({W:900,H:900,c:[0,.62,0],D:3,F:2600,celula:3})"); p.screenshot(path='h_a.png'); print(time.time()-t)
        p.evaluate("q({W:900,H:900,c:[0,.80,0],D:3,F:9000,celula:1})"); p.screenshot(path='h_b.png')
