import sys
sys.argv=['x','nada']
exec(open('/home/claude/varre_ios.py').read().split("V.SITE=")[0])
V.RAIZ='/home/claude/seulogbook.github.io'; V.nova_pagina=np0
from playwright.sync_api import sync_playwright
s=V.servidor(); O='/home/claude/vi2/'
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader','--no-sandbox'])
    c,p,er=V.nova_pagina(br,393,852,V.SESSAO); V.abrir_painel(p); p.wait_for_timeout(1500)
    print('alunos',p.evaluate("ALUNOS.map(a=>[a.dados.nome,!!a.exemplo,!!a.fin])"),'sync',p.evaluate("syncAtivo()"))
    p.evaluate("UI.tab='alunos';UI.alunoId=null;render();scrollTo(0,0)"); p.wait_for_timeout(700); p.screenshot(path=O+'n1.png')
    p.evaluate("ACT.novoAluno()"); p.wait_for_timeout(700); p.fill('#naNome','Aluno Teste'); p.fill('#naTel','71999999999'); p.fill('#naValor','1'); p.screenshot(path=O+'n2.png')
    p.click('#naOk'); p.wait_for_timeout(1200); p.screenshot(path=O+'n3.png'); print(p.evaluate("[...document.querySelectorAll('#view .subnav .linkbtn,#view [data-v]')].filter(e=>e.offsetParent).map(e=>e.textContent.trim()+':'+e.dataset.v)"))
    p.evaluate("UI.sec='registros';render()"); p.wait_for_timeout(900); print('regs',p.evaluate("[...document.querySelectorAll('[data-act=criarPortal]')].map(e=>[e.textContent,!!e.offsetParent,(e.closest('details')||{}).outerHTML?.slice(0,120)])")); p.screenshot(path=O+'n4.png',full_page=True)
    p.evaluate("UI.sec='plano';render()"); p.wait_for_timeout(900); p.screenshot(path=O+'n5.png',full_page=True)
    p.evaluate("UI.tab='financeiro';UI.alunoId=null;render()"); p.wait_for_timeout(900); p.screenshot(path=O+'n6.png',full_page=True); print(er)
