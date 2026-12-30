#!/usr/bin/env python3
"""Seu Logbook · Vigia: varredura automática das telas.

Abre o site, o painel do profissional e o app do aluno em três tamanhos de tela (celular, tablet e computador),
com dados de exemplo e sem falar com o servidor de verdade, e anota o que encontrar:
  erro      · erro de JavaScript na página, arquivo do próprio site que não carrega, tela vazia
  layout    · página que rola para o lado (algo mais largo que a tela)
  link      · link interno que leva a página que não existe
  imagem    · imagem do próprio site quebrada
Saída: vigia-saida/relatorio.json, vigia-saida/relatorio.md e vigia-saida/telas/*.jpg
Uso: python3 .github/vigia/varrer.py            (na raiz do repositório)
Só uma parte: VIGIA_SO=aluno VIGIA_TAM=celular python3 .github/vigia/varrer.py   (partes: site, painel, aluno, seguranca)
"""
import json, os, re, sys, threading, time, functools, http.server, socketserver, urllib.request
from playwright.sync_api import sync_playwright

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
AQUI = os.path.dirname(os.path.abspath(__file__))
SAIDA = os.path.join(RAIZ, 'vigia-saida'); TELAS = os.path.join(SAIDA, 'telas')
PORTA = int(os.environ.get('VIGIA_PORTA', '8377')); BASE = f'http://127.0.0.1:{PORTA}'
CHROME = os.environ.get('VIGIA_CHROME') or None
TAMANHOS = [('celular', 390, 844), ('tablet', 820, 1180), ('computador', 1440, 900)]
SITE = ['/', '/termos/', '/privacidade/', '/excluir-conta/', '/manual/', '/pagar/', '/app/', '/app/painel/guia.html']
ABAS_ALUNO = [('treino', 'tb-t'), ('dieta', 'tb-d'), ('evolucao', 'tb-e'), ('feedback', 'tb-f'), ('protocolo', 'tb-p')]
SNAP = json.load(open(os.path.join(AQUI, 'aluno-exemplo.json'), encoding='utf8')); SNAP.pop('pin', None)
SNAP['chat'] = {'m': [{'i': 'p1', 'd': 'p', 't': 'Oi! Como foi o treino de ontem?', 'e': '2026-01-05T12:00:00.000Z'}, {'i': 'a1', 'd': 'a', 't': 'Foi bom, subi a carga.', 'e': '2026-01-05T12:05:00.000Z'}], 'v': '2026-01-05T12:06:00.000Z'}

achados = []; telas = []; faltando = set()

class Quieto(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
def servidor():
    class Srv(socketserver.ThreadingTCPServer):
        allow_reuse_address = True; daemon_threads = True
        def handle_error(self, *a): pass   # o navegador fecha conexões no meio; não é erro do site
    s = Srv(('127.0.0.1', PORTA), functools.partial(Quieto, directory=RAIZ))
    threading.Thread(target=s.serve_forever, daemon=True).start(); return s

def rota(r):
    u = r.request.url
    if u.startswith(BASE): return r.continue_()
    cors = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*'}
    if 'functions/v1/aluno' in u:
        if r.request.method != 'GET': return r.fulfill(body='ok', headers=cors)
        return r.fulfill(json={'ok': True, 'dados': SNAP} if 'acao=aluno' in u else {'ok': True, 'nome': 'Sua Marca', 'versao': 16}, headers=cors)
    if 'supabase.co' in u:
        if '/auth/' in u: return r.fulfill(json={'id': 'u1', 'email': 'vigia@exemplo.test'}, headers=cors)
        return r.fulfill(status=200, json=[] if '/rest/' in u else {}, headers=cors)
    return r.abort()   # nada sai para a internet: fontes, vídeos e serviços de fora ficam de fora da conferência

MEDIR = """(() => {
  const W = innerWidth, de = document.documentElement, o = { rola: Math.max(0, de.scrollWidth - W), largos: [], imgs: [], texto: (document.body.innerText || '').trim().length };
  if (o.rola > 3) {
    const preso = el => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(s.overflowX)) return true; } return false; };
    for (const el of document.querySelectorAll('body *')) { const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || r.right <= W + 3 || r.left >= W) continue; if (preso(el)) continue;
      o.largos.push((el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\\s+/).slice(0, 2).join('.') : '')) + ' passa ' + Math.round(r.right - W) + ' px'); if (o.largos.length >= 5) break; }
  }
  for (const im of document.images) { if (im.complete && im.naturalWidth === 0 && im.currentSrc && im.currentSrc.startsWith(location.origin)) o.imgs.push(im.currentSrc.replace(location.origin, '')); }
  /* texto sobre texto, ou sobre um botão de outro bloco: só o miolo das letras conta, dentro da mesma camada (o que é fixo na tela passa por cima de propósito) */
  o.sobre = []; const T = [], camada = new Map(), corte = new Map();
  const cam = e => { if (!e || e === document.documentElement) return null; if (camada.has(e)) return camada.get(e); const v = /fixed|sticky/.test(getComputedStyle(e).position) ? e : cam(e.parentElement); camada.set(e, v); return v; };
  const cl = e => { if (!e || e === document.body) return [-1e6, -1e6, 1e6, 1e6]; if (corte.has(e)) return corte.get(e); let v = cl(e.parentElement).slice(); const c = getComputedStyle(e); if (/(hidden|clip|auto|scroll)/.test(c.overflowX + c.overflowY)) { const r = e.getBoundingClientRect(); v = [Math.max(v[0], r.left), Math.max(v[1], r.top), Math.min(v[2], r.right), Math.min(v[3], r.bottom)]; } corte.set(e, v); return v; };
  const ve = e => !e.checkVisibility || e.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true });
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), rg = document.createRange();
  for (let n; (n = w.nextNode());) { const e = n.parentElement; if (!n.nodeValue.trim() || !e || /^(SCRIPT|STYLE|NOSCRIPT|OPTION|TITLE|TEXTAREA)$/.test(e.tagName) || !ve(e) || e.closest('svg,.sx-vh,[aria-hidden=true]')) continue; rg.selectNodeContents(n); const c = cl(e);
    for (const r of rg.getClientRects()) { const m = r.height * 0.24, x0 = Math.max(r.left + 1, c[0]), y0 = Math.max(r.top + m, c[1]), x1 = Math.min(r.right - 1, c[2]), y1 = Math.min(r.bottom - m, c[3]); if (x1 - x0 > 2 && y1 - y0 > 2) T.push({ e, n, x0, y0, x1, y1, l: cam(e), t: n.nodeValue.trim().replace(/\\s+/g, ' ').slice(0, 40) }); } }
  const B = [...document.querySelectorAll('button,select,input:not([type=radio]):not([type=checkbox]):not([type=file]):not([type=hidden]),textarea')].filter(ve).map(e => { const r = e.getBoundingClientRect(), c = cl(e); return { e, n: e, x0: Math.max(r.left, c[0]) + 3, y0: Math.max(r.top, c[1]) + 3, x1: Math.min(r.right, c[2]) - 3, y1: Math.min(r.bottom, c[3]) - 3, l: cam(e), t: 'botão ' + (e.textContent.trim().slice(0, 30) || e.getAttribute('aria-label') || e.id), b: 1 }; }).filter(r => (r.x1 - r.x0 < innerWidth * 0.95 || r.y1 - r.y0 < innerHeight * 0.6) && r.x1 - r.x0 > 4 && r.y1 - r.y0 > 4);
  const Q = T.concat(B).sort((a, b) => a.y0 - b.y0), vistos = new Set();
  for (let i = 0; i < Q.length && o.sobre.length < 6; i++) for (let j = i + 1; j < Q.length && Q[j].y0 < Q[i].y1; j++) { const a = Q[i], b = Q[j]; if (/^(INPUT|SELECT)$/.test(a.e.tagName) && b.e.closest('button') || /^(INPUT|SELECT)$/.test(b.e.tagName) && a.e.closest('button')) continue; /* botão dentro do campo, como Mostrar senha */
    if (a.l !== b.l || a.n === b.n || (a.b && b.b) || a.e.contains(b.e) && a.b || b.e.contains(a.e) && b.b) continue; if (Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 3 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 2) { const k = a.t + ' × ' + b.t; if (!vistos.has(k)) { vistos.add(k); o.sobre.push(k); } } }
  o.links = [...new Set([...document.querySelectorAll('a[href]')].map(a => a.href).filter(h => h.startsWith(location.origin)).map(h => h.replace(location.origin, '').split('#')[0]).filter(Boolean))];
  return o; })()"""

def anota(tipo, tela, tam, texto):
    achados.append({'tipo': tipo, 'tela': tela, 'tamanho': tam, 'o_que': str(texto)[:400]})

def conferir(p, er, tela, tam, min_texto=40):
    p.wait_for_timeout(700)
    try: m = p.evaluate(MEDIR)
    except Exception as e: anota('erro', tela, tam, 'a página não respondeu: ' + str(e)[:200]); return []
    nome = re.sub(r'[^a-z0-9]+', '-', (tela + '-' + tam).lower()).strip('-') + '.jpg'
    try: p.screenshot(path=os.path.join(TELAS, nome), type='jpeg', quality=55, scale='css')
    except Exception: nome = ''
    telas.append({'tela': tela, 'tamanho': tam, 'imagem': nome})
    for e in er: anota('erro', tela, tam, e)
    er.clear()
    if m['texto'] < min_texto: anota('erro', tela, tam, f"tela quase vazia ({m['texto']} letras)")
    if m['rola'] > 3: anota('layout', tela, tam, f"a página rola {m['rola']} px para o lado" + (': ' + '; '.join(m['largos']) if m['largos'] else ''))
    for i in m['sobre']: anota('layout', tela, tam, 'texto sobreposto: ' + i)
    for i in m['imgs'][:5]: anota('imagem', tela, tam, 'imagem quebrada: ' + i)
    return m.get('links', [])

def nova_pagina(br, w, h, inicio=''):
    c = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, service_workers='block', locale='pt-BR', timezone_id='America/Bahia', reduced_motion='reduce')
    c.route('**/*', rota)
    if inicio: c.add_init_script(inicio)
    p = c.new_page(); er = []
    p.on('pageerror', lambda e: er.append('erro de JavaScript: ' + str(e)[:300]))
    p.on('console', lambda m: er.append('erro no console: ' + m.text[:300]) if m.type == 'error' and 'ERR_' not in m.text and 'Failed to load resource' not in m.text else None)
    p.on('response', lambda r: faltando.add(r.url.replace(BASE, '').split('?')[0]) if r.url.startswith(BASE) and r.status >= 400 else None)
    return c, p, er

def abrir(p, caminho):
    try: p.goto(BASE + caminho, wait_until='domcontentloaded', timeout=30000)
    except Exception as e: return str(e)[:200]
    return ''

def varrer_site(br, tam, w, h, links):
    c, p, er = nova_pagina(br, w, h)
    for caminho in SITE:
        x = abrir(p, caminho)
        if x: anota('erro', 'site ' + caminho, tam, 'não abriu: ' + x); continue
        p.wait_for_timeout(1200)
        for l in conferir(p, er, 'site ' + caminho, tam): links.setdefault(l, caminho)
    c.close()

SESSAO = "localStorage.setItem('sb-qhtewuqonbqzbuwbgxgz-auth-token',%s);localStorage.setItem('sl.prof',%s);" % (
    json.dumps(json.dumps({'access_token': 'a.b.c', 'refresh_token': 'r', 'token_type': 'bearer', 'expires_in': 360000, 'expires_at': int(time.time()) + 360000, 'user': {'id': 'u1', 'email': 'vigia@exemplo.test'}})),
    json.dumps(json.dumps({'id': 'p1', 'nome': 'Vigia', 'marca': 'Sua Marca'})))

def abrir_painel(p):
    x = abrir(p, '/app/painel/index.html')
    try: p.wait_for_function("typeof ALUNOS!=='undefined' && !!document.querySelector('#view') && !!document.querySelector('#view').children.length", timeout=30000)
    except Exception as e: return x or str(e)[:160]
    p.wait_for_timeout(1200); return ''

def varrer_painel(br, tam, w, h):
    c, p, er = nova_pagina(br, w, h, SESSAO)
    x = abrir_painel(p)
    if x: anota('erro', 'painel', tam, 'o painel não terminou de abrir: ' + x); c.close(); return
    conferir(p, er, 'painel hoje', tam)
    n = p.evaluate("document.querySelectorAll('#sxAbas button').length")
    for i in range(1, n):
        try:
            rot = p.evaluate("(i)=>{const b=document.querySelectorAll('#sxAbas button')[i]; if(!b) return ''; b.click(); return b.textContent.trim().toLowerCase()}", i)
            p.wait_for_timeout(1200); conferir(p, er, 'painel ' + (rot or str(i)), tam)
            if '/app/painel/index.html' not in p.url: abrir_painel(p); er.clear()   # a aba levou a outra página (ex.: Admin)
            else: p.evaluate("typeof closeSheet==='function' && closeSheet()")
        except Exception as e: anota('erro', 'painel aba ' + str(i), tam, str(e)[:200])
    secs = p.evaluate("(typeof SECS!=='undefined' && typeof ALUNOS!=='undefined' && ALUNOS.length && typeof irAluno==='function') ? (Array.isArray(SECS)?SECS.map(s=>s.id||s.k||s[0]||s):Object.keys(SECS)) : []")
    if not secs: anota('erro', 'painel aluno', tam, 'não achei o aluno de exemplo para abrir as seções')
    for s in secs:
        try: p.evaluate("(s)=>{window.publicarPortal=async()=>{}; irAluno(ALUNOS[0], s)}", s); p.wait_for_timeout(900); conferir(p, er, 'painel aluno ' + str(s), tam)
        except Exception as e: anota('erro', 'painel aluno ' + str(s), tam, str(e)[:200])
    c.close()

def varrer_aluno(br, tam, w, h):
    c, p, er = nova_pagina(br, w, h)
    x = abrir(p, '/app/painel/aluno.html#t=' + 'a' * 32 + '&c=11111111-1111-1111-1111-111111111111')
    if x: anota('erro', 'aluno', tam, 'não abriu: ' + x); c.close(); return
    p.wait_for_timeout(2000); conferir(p, er, 'aluno codigo de acesso', tam, 10)
    try:
        campos = p.query_selector_all('input:visible')
        for i, cx in enumerate(campos[:4]): cx.fill(str(i + 1))
        p.keyboard.press('Enter'); p.wait_for_timeout(2500)
        if p.query_selector('.tela.cns:not(.trm)'):
            conferir(p, er, 'aluno consentimento', tam); p.check('.cns input[type=checkbox]'); p.click('.cns button'); p.wait_for_timeout(2500)
        p.evaluate("document.querySelectorAll('.nova-ov,.ov-nova').forEach(e=>e.remove())")
    except Exception as e: anota('erro', 'aluno entrada', tam, str(e)[:200])
    if not p.query_selector('#app .bar-in'): anota('erro', 'aluno', tam, 'o app do aluno não abriu depois do código'); c.close(); return
    for nome, rid in ABAS_ALUNO:
        try: p.evaluate("(id)=>{const r=document.getElementById(id); if(r){r.checked=true; r.dispatchEvent(new Event('change',{bubbles:true})); r.click();} scrollTo(0,0)}", rid); p.wait_for_timeout(1000); conferir(p, er, 'aluno ' + nome, tam)
        except Exception as e: anota('erro', 'aluno ' + nome, tam, str(e)[:200])
    try:
        p.evaluate("document.getElementById('tb-t') && document.getElementById('tb-t').click()"); p.click('#cvBt', timeout=5000); p.wait_for_timeout(900); conferir(p, er, 'aluno conversa', tam, 10)
    except Exception as e: anota('erro', 'aluno conversa', tam, 'a conversa não abriu: ' + str(e)[:160])
    c.close()

def links_quebrados(links):
    for l, origem in sorted(links.items()):
        if re.search(r'\.(pdf|zip|apk|aab|mp4|png|jpg|jpeg|webp|svg|ico|json|xml|txt)$', l.split('?')[0]): continue
        try:
            req = urllib.request.Request(BASE + l, method='GET'); urllib.request.urlopen(req, timeout=15).read(64)
        except Exception as e: anota('link', 'site ' + origem, 'todos', f'link para {l} não abre ({str(e)[:60]})')

def relatorio(seg):
    por = {}
    for a in achados: por.setdefault((a['tipo'], a['tela'], a['o_que']), []).append(a['tamanho'])
    juntos = [{'tipo': k[0], 'tela': k[1], 'o_que': k[2], 'tamanhos': sorted(set(v))} for k, v in por.items()]
    ordem = {'erro': 0, 'layout': 1, 'link': 2, 'imagem': 3}; juntos.sort(key=lambda x: (ordem.get(x['tipo'], 9), x['tela']))
    cont = {t: sum(1 for j in juntos if j['tipo'] == t) for t in ordem}
    rel = {'quando': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'commit': os.environ.get('GITHUB_SHA', '')[:7], 'segundos': round(seg), 'telas_abertas': len(telas), 'total': len(juntos), 'por_tipo': cont, 'achados': juntos, 'telas': telas}
    json.dump(rel, open(os.path.join(SAIDA, 'relatorio.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    L = ['# Vigia do Seu Logbook', '', f"Varredura de {rel['quando']} · commit `{rel['commit'] or 'local'}` · {len(telas)} telas abertas em {rel['segundos']} s.", '']
    if not juntos: L.append('**Nada encontrado.**')
    else:
        L += [f"**{len(juntos)} achados:** " + ', '.join(f'{n} de {t}' for t, n in cont.items() if n), '', '| Tipo | Tela | Tamanhos | O que |', '| --- | --- | --- | --- |']
        L += [f"| {j['tipo']} | {j['tela']} | {', '.join(j['tamanhos'])} | {j['o_que'].replace('|', '/')} |" for j in juntos]
    open(os.path.join(SAIDA, 'relatorio.md'), 'w', encoding='utf8').write('\n'.join(L) + '\n')
    return rel

def main():
    os.makedirs(TELAS, exist_ok=True); t0 = time.time(); srv = servidor(); links = {}
    with sync_playwright() as pw:
        br = pw.chromium.launch(executable_path=CHROME, args=['--use-gl=swiftshader', '--disable-dev-shm-usage'])
        so = [x for x in os.environ.get('VIGIA_SO', 'site,painel,aluno,seguranca').split(',') if x]; tams = os.environ.get('VIGIA_TAM', '')   # para conferir só uma parte: VIGIA_SO=aluno VIGIA_TAM=celular
        for tam, w, h in TAMANHOS:
            if tams and tam not in tams.split(','): continue
            partes = {'site': lambda: varrer_site(br, tam, w, h, links), 'painel': lambda: varrer_painel(br, tam, w, h), 'aluno': lambda: varrer_aluno(br, tam, w, h)}
            for f in [partes[k] for k in so if k in partes]:
                try: f()
                except Exception as e: anota('erro', 'varredura', tam, 'a varredura parou nesta parte: ' + str(e)[:200])
        if 'seguranca' in so:
            try:
                import seguranca
                for f in seguranca.conferir(sys.modules[__name__], br): anota('erro', 'segurança', 'celular', f)
            except Exception as e: anota('erro', 'segurança', 'celular', 'o teste de segurança parou: ' + str(e)[:200])
        br.close()
    links_quebrados(links)
    for f in sorted(faltando): anota('erro', 'arquivos', 'todos', 'arquivo do site que não carrega: ' + f)
    rel = relatorio(time.time() - t0); srv.shutdown()
    print(open(os.path.join(SAIDA, 'relatorio.md'), encoding='utf8').read())
    sys.exit(1 if rel['por_tipo'].get('erro') and os.environ.get('VIGIA_FALHAR') == '1' else 0)

if __name__ == '__main__': main()
