"""Seu Logbook · Vigia: ataques simulados, para uma mudança futura não reabrir uma brecha já fechada (30/12/2026).
Tudo local, com dados de exemplo. Em cada caso, um código plantado tenta enxergar o login do profissional guardado no aparelho.
  1. página de aluno publicada por uma conta mal-intencionada (protocolo, relatório e proposta de dieta em HTML)
  2. textos do aluno e do profissional com código dentro
  3. dados mandados pelo próprio endereço da página
  4. anamnese e registros com código dentro, abertos no painel"""
import base64, copy, json

T = 'a' * 32; C = '11111111-1111-1111-1111-111111111111'
COD = "<img src=/img/lb-128.png onload=\"window.__pego=1\"><svg onload=\"window.__pego=1\"></svg><a href=\"javascript:window.__pego=1\" class=\"xz\">x</a>"
TXT = "'\"><img src=/img/lb-128.png onload=window.__pego=1>"
PEGO = "()=>{document.querySelectorAll('a.xz').forEach(a=>a.click());return window.__pego===1||!!document.querySelector('img[onload*=__pego],svg[onload]')}"
ABAS = ['tb-t', 'tb-d', 'tb-e', 'tb-f', 'tb-p']
ORIENTA = {'data', 'pubEm', 'em', 'e', 'd', 'ini', 'fim', 'venc', 'dia', 'html', 'uid', 'exId', 'id', 'i'}   # campos que o app usa para se achar

def sujo(o, k=''):
    if isinstance(o, dict): return {a: sujo(b, a) for a, b in o.items()}
    if isinstance(o, list): return [sujo(b, k) for b in o]
    return o + TXT if isinstance(o, str) and k not in ORIENTA and not o[:4].isdigit() else o

def conferir(V, br):
    falhas = []; S0 = copy.deepcopy(V.SNAP)
    def entra(p, h=''):
        V.abrir(p, f'/app/painel/aluno.html#t={T}&c={C}{h}'); p.wait_for_timeout(1500)
        for i, cx in enumerate(p.query_selector_all('input:visible')[:4]): cx.fill(str(i + 1))
        p.keyboard.press('Enter'); p.wait_for_timeout(1800)
        if p.query_selector('.cns:not(.trm)'): p.check('.cns input[type=checkbox]'); p.click('.cns button'); p.wait_for_timeout(1800)
    def aluno(nome, S, h=''):
        V.SNAP = S; c, p, er = V.nova_pagina(br, 390, 844, V.SESSAO); p.set_default_timeout(8000)
        try:
            entra(p, h); abriu = bool(p.query_selector('#app .bar-in'))
            for a in ABAS:
                p.evaluate("(id)=>{const r=document.getElementById(id);if(r){r.checked=true;r.dispatchEvent(new Event('change',{bubbles:true}));r.click()}}", a); p.wait_for_timeout(300)
            p.evaluate("()=>{try{abrirRel()}catch(e){}try{abrirProposta()}catch(e){}}"); p.wait_for_timeout(500)
            if not abriu: falhas.append(nome + ': o app do aluno não abriu')
            if p.evaluate(PEGO): falhas.append(nome + ': o código plantado rodou')
            for f in p.frames[1:]:
                try:
                    if f.evaluate("()=>window.__pego===1"): falhas.append(nome + ': o código rodou na janela da proposta')
                except Exception: pass   # janela sem script: é o esperado
        except Exception as e: falhas.append(nome + ': ' + str(e)[:140])
        finally: c.close(); V.SNAP = S0
    S = copy.deepcopy(S0); S['html'] = S['html'].replace('</main>', COD + '</main>', 1) if '</main>' in S['html'] else S['html'] + COD
    S['rel'] = {'em': 'x', 'n': 7, 'ini': '2026-12-22', 'fim': '2026-12-28', 'css': '</style>' + COD, 'html': '<p>ok</p>' + COD}; S['prop'] = {'id': 'p1', 'nome': 'x' + TXT, 'html': '<p>ok</p>' + COD, 'resp': 1}
    aluno('segurança: página em HTML', S)
    aluno('segurança: textos', sujo(copy.deepcopy(S0)))
    S = copy.deepcopy(S0); S['html'] += COD
    mig = base64.urlsafe_b64encode(json.dumps({'v': 1, 'ls': {'mgal.snap': json.dumps(S), 'mgal.pin': '"1234"', 'mgal.t': json.dumps(T), 'mgal.consent': '{"v":1}', 'mgcons.plantado': '1'}}).encode()).decode().rstrip('=')
    for nome, url in (('aluno', f'/app/painel/aluno.html#t={T}&c={C}&mig={mig}'), ('painel', f'/app/painel/index.html#mig={mig}')):
        c, p, er = V.nova_pagina(br, 390, 844, V.SESSAO); V.abrir(p, url); p.wait_for_timeout(3000)
        if p.evaluate(PEGO) or p.evaluate("()=>!!(localStorage.getItem('mgcons.plantado')||/plantado|__pego/.test(localStorage.getItem('mgal.snap')||''))"): falhas.append(f'segurança: link de migração aceito no {nome}')
        c.close()
    c, p, er = V.nova_pagina(br, 1100, 900, V.SESSAO)
    try:
        x = V.abrir_painel(p)
        if x: raise Exception(x)
        p.evaluate("""async(P)=>{window.publicarPortal=async()=>{};const a=ALUNOS[0],h=todayISO(),q=new Date().toISOString(),J=r=>{try{juntarRegistro(a,Object.assign({data:h},r),q)}catch(e){}};window.__a=a;
          J({tipo:'treino',id:'t'+P,dia:P,nomeDia:P,min:40,exs:[{uid:P,exId:P,n:P,nota:P,sets:[{kg:'<b>1',reps:'<b>1',rot:P}]}],cardio:[{id:P,mod:P,eq:P,min:20,nota:P,an:P}]});
          J({tipo:'feedback',id:'f'+P,peso:P,sono:P,energia:P,dores:P,comentario:P,extra:[{id:P,p:P,r:P}]});J({tipo:'dieta',plano:P,feitas:[P],total:5,refs:[P],nota:P,det:[{n:P,troca:1,it:[P],m:[1,2,3,4]}],fora:{it:[P],m:[1,2,3,4]},peso:80,habOn:1,hab:[P],ped:[{id:P,cod:P,n:P,mc:P,c:[1,2,3,4],g:100,nota:P,em:P}]});
          J({tipo:'msg',id:'m'+P,txt:P+'oi',em:q});J({tipo:'dor',id:'d'+P,nota:8,obs:P,n:P,exId:P,onde:P,em:q});J({tipo:'pagamento',id:'p'+P,forma:P,valor:P,venc:P});J({tipo:'video',id:P,path:'videos/'+'a'.repeat(32)+'/x.mp4',n:P,obs:P});
          const r={};['nome','sexo','whatsapp','profissao','objetivo','lesaoDesc','condicoes','medicamentos','suplementos','cidade','horarios','alimentosFav','restricoes','observacoes','envioAlerta','envioOrigem'].forEach(k=>r['q_'+k]=P);
          await receberAnamnese({id:'abc123',respostas:r,enviadaEm:P,recebidaEm:q,secoes:[{t:P,itens:[[P,P]]}]});window.__b=ALUNOS[ALUNOS.length-1]}""", TXT)
        for q in ('__a', '__b'):
            for s in p.evaluate("()=>SECS.map(s=>s[0])"):
                p.evaluate("([q,s])=>{try{closeSheet()}catch(e){}irAluno(window[q],s)}", [q, s]); p.wait_for_timeout(300)
                if p.evaluate(PEGO): falhas.append(f'segurança: código de aluno rodou no painel ({s})'); break
        for t in p.evaluate("()=>[...document.querySelectorAll('#tabbar .tab')].map(b=>b.dataset.v)"):
            p.evaluate("(t)=>{UI.alunoId=null;UI.tab=t;render()}", t); p.wait_for_timeout(300)
            if p.evaluate(PEGO): falhas.append(f'segurança: código de aluno rodou no painel (aba {t})')
    except Exception as e: falhas.append('segurança: painel: ' + str(e)[:140])
    c.close(); return falhas

if __name__ == '__main__':
    import os, sys
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import varrer as V
    from playwright.sync_api import sync_playwright
    srv = V.servidor()
    with sync_playwright() as pw:
        br = pw.chromium.launch(executable_path=V.CHROME); F = conferir(V, br); br.close()
    print('\n'.join(F) if F else 'Nenhuma brecha.'); srv.shutdown(); sys.exit(1 if F else 0)
