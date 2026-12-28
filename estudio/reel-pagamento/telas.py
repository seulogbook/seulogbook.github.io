import sys
sys.argv=['x','nada']
exec(open('/home/claude/tnovo.py').read().split("with sync_playwright")[0])
T='/home/claude/reel/tel/'
import json,datetime
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader','--no-sandbox','--lang=pt-BR'],env={'LANG':'pt_BR.UTF-8','LANGUAGE':'pt_BR'})
    c0,p0,er=V.nova_pagina(br,390,844,V.SESSAO)
    c=br.new_context(viewport={'width':390,'height':844},device_scale_factor=3,has_touch=True,locale='pt-BR',timezone_id='America/Bahia'); c.route('**/*',V.rota); c.add_init_script(V.SESSAO+"localStorage.setItem('sl.prof',JSON.stringify({id:'p1',nome:'Sua consultoria',marca:'Sua consultoria'}));"); p=c.new_page(); p.on('pageerror',lambda e:er.append(str(e)))
    V.abrir_painel(p); p.wait_for_timeout(1500)
    p.evaluate("""(()=>{ALUNOS.length=0;const f=(n,v,d,per)=>{const a=novoAlunoObj(n);a.fin=Object.assign(novoFin(a),{valor:v,venc:maisDias(todayISO(),d),inicio:maisDias(todayISO(),d-30),per:per||'mensal'});a.dados.tel='71999999999';a.portal={t:'a'.repeat(32),pin:'1234',ativo:true};ALUNOS.push(a);return a};window._a=f('Ana Souza','200',3);f('Rafael Lima','200',6);f('Marina Alves','200',9);publicarPortal=async x=>{};saveCfg=async()=>{};flush=async()=>{};CFG.pag={};CFG.marca='Sua consultoria';window.toast0=toast;UI.tab='financeiro';UI.alunoId=null;render()})()"""); p.wait_for_timeout(700)
    def s(n): p.wait_for_timeout(450); p.screenshot(path=T+n+'.png'); print(n)
    def ir(sel,dy=90): p.evaluate("([s,d])=>{const e=[...document.querySelectorAll(s)].find(x=>x.offsetParent);scrollTo(0,e.getBoundingClientRect().top+scrollY-d)}",[sel,dy]); p.wait_for_timeout(500)
    def box(sel): return p.evaluate("s=>{const e=[...document.querySelectorAll(s)].filter(x=>x.offsetParent)[0];const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,r.width,r.height]}",sel)
    B={}
    ir('#pgaB',100); s('a0'); B['cad']=box('#pgaB [data-act=pagConfig]')
    p.evaluate("ACT.pagConfig()"); p.wait_for_timeout(700); p.fill('#pgcN','Seu nome'); p.evaluate("document.activeElement.blur()"); s('a1'); B['chave']=box('#pgcK')
    p.fill('#pgcK','voce@exemplo.com'); p.evaluate("document.activeElement.blur()"); s('a2'); B['salvar']=box('[data-act=pagSalvar]')
    p.evaluate("ACT.pagSalvar(document.querySelector('[data-act=pagSalvar]'))"); p.wait_for_timeout(3500)
    p.evaluate("CFG.pag.links={'200':'https://mpago.la/x'};render()"); ir('#pgaB',100); s('a3')
    p.evaluate("[...document.querySelectorAll('#view .sub-t')].find(x=>/Próximos/.test(x.textContent)).id='prox'"); ir('#prox',110); s('b0'); B['avisar']=box('[data-act=finMsg]')
    p.evaluate("abrirMsgFin(_a,'renovacao')"); p.wait_for_timeout(800); p.evaluate("const t=document.getElementById('fmM');t.style.minHeight='520px'"); s('b1'); B['zap']=box('#fmWa'); MSG=p.evaluate("document.getElementById('fmM').value"); p.evaluate("closeSheet()"); p.wait_for_timeout(600)
    p.evaluate("_a.pagInformado={id:'x',forma:'pix',data:todayISO(),valor:200,venc:_a.fin.venc};render();[...document.querySelectorAll('#view .sub-t')].find(x=>/Próximos/.test(x.textContent)).id='prox'"); ir('#prox',110); s('d0'); B['conf']=box('[data-act=finPagou]')
    p.evaluate("ACT.finPagou(document.querySelector('[data-act=finPagou]'))"); p.wait_for_timeout(900); s('d1'); B['pgOk']=box('#pgOk')
    p.click('#pgOk'); p.wait_for_timeout(700); s('d2'); p.wait_for_timeout(3200); p.evaluate("ACT.abrirPlano({dataset:{id:_a.id}})"); p.wait_for_timeout(900); s('d3')
    # página do aluno
    q=c.new_page(); q.goto(V.BASE+'/pagar/#exemplo'); q.wait_for_timeout(1300); q.evaluate("document.querySelector('.mk em').remove();document.querySelector('footer').textContent='O dinheiro vai direto para Seu nome. No banco, confira se o nome é o mesmo antes de confirmar.'")
    q.screenshot(path=T+'c0.png'); 
    def bq(sel): return q.evaluate("s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,r.width,r.height]}",sel)
    B['copiar']=bq('#cp'); q.click('#cp'); q.wait_for_timeout(300); q.screenshot(path=T+'c1.png'); B['jap']=bq('[data-av=pix] button'); q.click('[data-f=cartao]'); q.wait_for_timeout(200); q.screenshot(path=T+'c2.png'); B['tabc']=bq('[data-f=cartao]'); q.click('[data-f=pix]'); q.evaluate("document.querySelector('main').classList.add('foi')"); q.click('[data-av=pix] button'); q.wait_for_timeout(200); q.screenshot(path=T+'c3.png'); B['sim']=bq('[data-av=pix] .bt'); q.click('[data-av=pix] .bt'); q.wait_for_timeout(900); q.evaluate('scrollTo(0,0)'); q.wait_for_timeout(300); q.screenshot(path=T+'c4.png')
    json.dump({'B':B,'MSG':MSG},open(T+'b.json','w'),ensure_ascii=False); print(er, MSG[-330:])
