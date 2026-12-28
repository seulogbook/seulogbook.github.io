import sys,os,re,json
sys.path.insert(0,'/home/claude/seulogbook.github.io/.github/vigia'); os.environ['VIGIA_PORTA']='8399'
import varrer as V
V.RAIZ='/home/claude/seulogbook.github.io/nativo/www'; V.SAIDA='/home/claude/vi'; V.TELAS='/home/claude/vi/telas'; os.makedirs(V.TELAS,exist_ok=True)
MOCK="""window.__ch=[];(()=>{const px=(n,o)=>new Proxy(o||{},{get:(t,k)=>k in t?t[k]:(...a)=>{window.__ch.push(n+'.'+String(k));return Promise.resolve({})}});
window.Capacitor={getPlatform:()=>'ios',isNativePlatform:()=>true,Plugins:{App:px('App',{addListener(){}}),Browser:px('Browser'),Share:px('Share'),Filesystem:px('Filesystem'),Haptics:px('Haptics'),StatusBar:px('StatusBar'),SplashScreen:px('Splash'),LocalNotifications:px('LN',{addListener(){}}),
PushNotifications:px('PN',{addListener(n,f){if(n==='registration')setTimeout(()=>f({value:'a'.repeat(64)}),50)},checkPermissions:()=>Promise.resolve({receive:'prompt'}),requestPermissions:()=>Promise.resolve({receive:'granted'}),register:()=>Promise.resolve()}),
SLNativo:px('SL',{lojaProdutos:({ids})=>Promise.resolve({produtos:ids.map((i,k)=>({id:i,preco:'R$ '+(16+k*10)+',90'}))}),lojaAtuais:()=>Promise.resolve({ok:true,recibos:[]})})}};})();"""
np0=V.nova_pagina
V.nova_pagina=lambda br,w,h,inicio='':np0(br,w,h,MOCK+inicio)
RUIM=re.compile(r'.{0,60}(anab\s?tech|mg coach|android|google|play store|asaas|github|script do|netlify|ambiente de teste|\bbeta\b|em breve|em defini|lorem|copia e cola|mercado pago|pelo site|no site|assine).{0,70}',re.I)
vis={}
c0=V.conferir
def conf(p,er,tela,tam,mt=40):
    r=c0(p,er,tela,tam,mt)
    try:
        for m in RUIM.finditer(p.evaluate("document.body.innerText")): vis.setdefault(m.group(0).strip(),set()).add(tela)
        for l in p.evaluate("[...document.querySelectorAll('a[href]')].filter(a=>a.offsetParent).map(a=>a.href)"):
            if re.search('anabtech|play.google|asaas|github.com',l): vis.setdefault('LINK '+l,set()).add(tela)
    except Exception as e: print('x',tela,e)
    return r
V.conferir=conf
V.SITE=['/index.html','/app/index.html','/app/painel/guia.html','/app/painel/fontes.html','/anamnese/index.html?c=11111111-1111-1111-1111-111111111111','/anamnese/index.html']
from playwright.sync_api import sync_playwright
s=V.servidor(); links={}
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader','--no-sandbox','--disable-dev-shm-usage'])
    for tam,w,h in [('iphone',393,759),('ipad',1024,1322)]:
        if len(sys.argv)>1 and tam not in sys.argv[1]: continue
        V.varrer_site(br,tam,w,h,links); V.varrer_painel(br,tam,w,h); V.varrer_aluno(br,tam,w,h)
print(len(V.telas),'telas'); 
for a in V.achados: print('ACHADO',a)
print('FALTA',V.faltando)
for k,v in vis.items(): print('TEXTO',repr(k),sorted(v)[:4])
