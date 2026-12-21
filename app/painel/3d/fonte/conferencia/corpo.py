import json, sys, time, os
from playwright.sync_api import sync_playwright
so=sys.argv[1].split(',') if len(sys.argv)>1 and sys.argv[1] else None
N=int(os.environ.get('N','24')); SAI=os.environ.get('SAIDA','corpo.json')
R=json.load(open(SAI)) if os.path.exists(SAI) and os.environ.get('CONT') else {}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    pg=b.new_page(); er=[]; pg.on("pageerror",lambda e:er.append(str(e)))
    pg.goto("http://localhost:8766/app/3d/estudio.html?ex=prancha&tema=claro"); pg.evaluate("window.__pronto")
    pg.add_script_tag(path='corpo.js')
    slugs=so or pg.evaluate("Object.keys(window.CONTEUDO).filter(s=>window.__EX[s])"); t0=time.time()
    for s in slugs:
        if s in R: continue
        try: R[s]=pg.evaluate("([s,n])=>window.__corpo(s,{n})",[s,N])
        except Exception as e: R[s]={'erro':str(e)[:300]}
        json.dump(R,open(SAI,'w'),ensure_ascii=False)
        a=R[s].get('achados',[]); print(s, round(time.time()-t0), len(a), json.dumps(a[:5],ensure_ascii=False)[:500], flush=True)
    b.close()
