#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Testes da fila de envio do app do aluno (Seu Logbook).
Abre o app do aluno com dados de exemplo e um servidor de mentira, e confere:
  - registrar sem internet guarda no celular e não se perde ao reabrir;
  - salvar de novo não duplica; quando a internet volta chega UM registro por treino e por dia de dieta;
  - resposta de erro do servidor mantém o registro na fila; registro recusado não some em silêncio;
  - treino completo é enviado sozinho; treino pela metade é enviado ao sair do app, marcado como em andamento;
  - o cronômetro do descanso continua depois de reabrir; o dia inteiro da dieta marca e desfaz.
Uso: python3 fila.py   (sai com código 1 se algum teste falhar)"""
import json, os, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
os.environ.setdefault('VIGIA_PORTA', '8379')
import varrer as V
from playwright.sync_api import sync_playwright

LINK = '/app/painel/aluno.html#t=' + 'a' * 32 + '&c=11111111-1111-1111-1111-111111111111'
RES = []   # (nome, passou, detalhe)

class Servidor:
    """Faz o papel do servidor do aluno: guarda o que chegou e responde o que o teste mandar."""
    def __init__(self): self.rede = True; self.resposta = 'ok'; self.chegou = []
    def rota(self, r):
        u = r.request.url
        if u.startswith(V.BASE): return r.continue_()
        cors = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*'}
        if 'functions/v1/aluno' in u:
            if r.request.method == 'OPTIONS': return r.fulfill(body='ok', headers=cors)
            if r.request.method != 'GET':
                if not self.rede: return r.abort()
                try: d = json.loads(r.request.post_data or '{}')
                except Exception: d = {}
                if d.get('acao') == 'registro':
                    if self.resposta == 'ok': self.chegou.append(d.get('reg') or {})
                    return r.fulfill(body=self.resposta, headers=cors)
                return r.fulfill(json={'ok': True}, headers=cors)
            if not self.rede: return r.abort()
            return r.fulfill(json={'ok': True, 'dados': V.SNAP} if 'acao=aluno' in u else {'ok': True, 'nome': 'Sua Marca', 'versao': 17}, headers=cors)
        return r.abort()
    def de(self, tipo): return [x for x in self.chegou if x.get('tipo') == tipo]

def abrir(br, srv, w=390, h=844):
    c = br.new_context(viewport={'width': w, 'height': h}, service_workers='block', locale='pt-BR', timezone_id='America/Bahia', reduced_motion='reduce')
    c.route('**/*', srv.rota)
    p = c.new_page(); p.erros = []; p.on('pageerror', lambda e: p.erros.append(str(e)[:200]))
    return c, p

def entrar(p):
    p.goto(V.BASE + LINK, wait_until='load'); p.wait_for_timeout(1500)
    if p.query_selector('.tela.pin, .pin-in, input[inputmode=numeric]:visible') and not p.query_selector('#app .sess'):
        for i, cx in enumerate(p.query_selector_all('input:visible')[:4]): cx.fill(str(i + 1))
        p.keyboard.press('Enter'); p.wait_for_timeout(1800)
    if p.query_selector('.tela.cns:not(.trm)'): p.check('.cns input[type=checkbox]'); p.click('.cns button'); p.wait_for_timeout(1800)
    p.wait_for_selector('.sess .lg-r', state='attached', timeout=15000)

JS_SESSAO = """() => { const s = [...document.querySelectorAll('.sess')].find(x => x.querySelector('.lg-fim') && x.querySelectorAll('.lg-r').length); window.__k = s.querySelector('.lg-fim').dataset.k; return { k: window.__k, linhas: s.querySelectorAll('.lg[data-k="' + window.__k + '"]:not(.cdlg) .lg-r').length, cardio: s.querySelectorAll('.cdlg').length }; }"""
JS_LINHAS = "[...document.querySelectorAll('.lg[data-k=\"' + window.__k + '\"]:not(.cdlg) .lg-r')]"
def marcar(p, n, de=0):
    """marca n séries a partir da de-ésima (preenche as repetições se a linha vier em branco)"""
    return p.evaluate("([n, de]) => { const L = " + JS_LINHAS + ".slice(de, de + n); L.forEach(r => { if (r.classList.contains('ok')) return; const rp = r.querySelector('.rp'), kg = r.querySelector('.kg'); if (!rp.value && !rp.dataset.u) rp.value = '8'; if (!kg.value && !kg.dataset.u) kg.value = '20'; r.querySelector('.lg-ok').click(); }); return " + JS_LINHAS + ".filter(r => r.classList.contains('ok')).length; }", [n, de])
def salvar(p): p.evaluate("document.querySelector('.lg-fim[data-k=\"' + window.__k + '\"] .bt').click()"); p.wait_for_timeout(500)
def fila(p): return p.evaluate("JSON.parse(localStorage.getItem('mgal.fila') || '[]')")
def fechar_resumo(p): p.evaluate("document.querySelectorAll('.ov .ov-x, .rs-x, [data-fechar]').forEach(b => b.click())"); p.wait_for_timeout(200)
def sair_do_app(p):
    p.evaluate("(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); })()"); p.wait_for_timeout(700)
def voltar_ao_app(p):
    p.evaluate("(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); })()"); p.wait_for_timeout(700)
def internet(p, srv, on):
    srv.rede = on
    if on: p.evaluate("window.dispatchEvent(new Event('online'))"); p.wait_for_timeout(900)

def teste(nome):
    def deco(f):
        def roda(br):
            srv = Servidor(); c, p = abrir(br, srv)
            try: ok, det = f(p, srv)
            except Exception as e: ok, det = False, 'erro no teste: ' + str(e).split('\n')[0][:220]
            if p.erros: ok, det = False, (det + ' | erro de código: ' + p.erros[0])
            RES.append((nome, bool(ok), det)); c.close()
        roda.nome = nome; return roda
    return deco

@teste('Sem internet: o treino salvo fica na fila e sobrevive a fechar e reabrir')
def t_offline(p, srv):
    entrar(p); p.evaluate(JS_SESSAO); marcar(p, 2); internet(p, srv, False); salvar(p)
    n1 = len(fila(p)); p.reload(); p.wait_for_timeout(1500); n2 = len(fila(p))
    return n1 == 1 and n2 == 1 and not srv.chegou, f'fila antes de reabrir {n1}, depois {n2}, chegou ao servidor {len(srv.chegou)}'

@teste('Salvar de novo não duplica; com a internet de volta chega um treino só')
def t_sem_duplicar(p, srv):
    entrar(p); p.evaluate(JS_SESSAO); marcar(p, 2); internet(p, srv, False); salvar(p); fechar_resumo(p)
    marcar(p, 1, 2); salvar(p); fechar_resumo(p); n = len(fila(p))
    internet(p, srv, True); p.wait_for_timeout(600)
    T = srv.de('treino'); ids = {x.get('id') for x in T}
    series = sum(len(x.get('sets') or []) for x in (T[-1].get('exs') or [])) if T else 0
    return n == 1 and len(ids) == 1 and len(fila(p)) == 0 and series >= 3, f'fila sem internet {n}; ids diferentes no servidor {len(ids)}; séries no último envio {series}; fila no fim {len(fila(p))}'

@teste('Dieta: duas marcações sem internet viram um registro só, com as duas refeições')
def t_dieta(p, srv):
    entrar(p); internet(p, srv, False)
    p.evaluate("(() => { const B = [...document.querySelectorAll('.ck')]; B[0].click(); })()"); p.wait_for_timeout(2900)
    p.evaluate("(() => { const B = [...document.querySelectorAll('.ck')]; B[1].click(); })()"); p.wait_for_timeout(2900)
    n = len([x for x in fila(p) if x.get('tipo') == 'dieta']); internet(p, srv, True); p.wait_for_timeout(600)
    D = srv.de('dieta'); feitas = len(D[-1].get('feitas') or []) if D else 0
    return n == 1 and len({x.get('id') for x in D}) == 1 and feitas == 2, f'na fila {n}; ids no servidor {len({x.get("id") for x in D})}; refeições no último envio {feitas}'

@teste('Erro do servidor: o registro continua na fila e vai na tentativa seguinte')
def t_erro(p, srv):
    entrar(p); p.evaluate(JS_SESSAO); marcar(p, 1); srv.resposta = 'erro'; salvar(p); fechar_resumo(p); n1 = len(fila(p))
    srv.resposta = 'ok'; p.evaluate("window.dispatchEvent(new Event('online'))"); p.wait_for_timeout(900)
    return n1 == 1 and len(fila(p)) == 0 and len(srv.de('treino')) == 1, f'fila com erro {n1}; fila depois {len(fila(p))}; chegou {len(srv.de("treino"))}'

@teste('Registro recusado pelo servidor não some em silêncio: fica guardado e o aluno é avisado')
def t_recusado(p, srv):
    entrar(p); p.evaluate(JS_SESSAO); marcar(p, 1); srv.resposta = 'invalido'; salvar(p); fechar_resumo(p); p.wait_for_timeout(400)
    rej = p.evaluate("JSON.parse(localStorage.getItem('mgal.rejeitados') || '[]').length")
    txt = p.evaluate("(document.querySelector('#filaAv') || {}).textContent || ''")
    vis = p.evaluate("(() => { const e = document.querySelector('#filaAv'); return !!e && !e.hidden; })()")
    return rej == 1 and vis and 'não' in txt.lower(), f'guardados como recusados {rej}; aviso visível {vis}: "{txt[:70]}"'

@teste('Treino completo vai para o coach sozinho, sem tocar em Salvar')
def t_auto_completo(p, srv):
    entrar(p); s = p.evaluate(JS_SESSAO); marcar(p, s['linhas']); p.wait_for_timeout(2600)
    T = srv.de('treino'); ult = T[-1] if T else {}
    return len(T) >= 1 and not ult.get('andamento') and len({x.get('id') for x in T}) == 1, f'séries da sessão {s["linhas"]}; envios {len(T)}; último em andamento: {bool(ult.get("andamento"))}'

@teste('Treino pela metade vai ao sair do app, marcado como em andamento, sem repetir envio igual')
def t_auto_parcial(p, srv):
    entrar(p); s = p.evaluate(JS_SESSAO); marcar(p, 1); sair_do_app(p); a = len(srv.de('treino')); voltar_ao_app(p)
    sair_do_app(p); b = len(srv.de('treino')); voltar_ao_app(p)
    marcar(p, 1, 1); sair_do_app(p); T = srv.de('treino'); c = len(T)
    ok = a == 1 and b == 1 and c == 2 and all(x.get('andamento') for x in T) and len({x.get('id') for x in T}) == 1
    return ok, f'envios: 1ª saída {a}, saída sem mudança {b}, depois de mais uma série {c}; ids {len({x.get("id") for x in T})}; todos em andamento {all(x.get("andamento") for x in T)}'

@teste('Depois do envio automático, Salvar usa o mesmo registro (o coach não vê treino dobrado)')
def t_auto_mesmo_id(p, srv):
    entrar(p); p.evaluate(JS_SESSAO); marcar(p, 2); sair_do_app(p); voltar_ao_app(p); salvar(p); fechar_resumo(p); p.wait_for_timeout(500)
    T = srv.de('treino')
    return len(T) == 2 and len({x.get('id') for x in T}) == 1 and T[0].get('andamento') and not T[1].get('andamento'), f'envios {len(T)}; ids {len({x.get("id") for x in T})}; 1º em andamento {bool(T and T[0].get("andamento"))}; 2º final {bool(len(T) > 1 and not T[1].get("andamento"))}'

@teste('Cronômetro do descanso continua depois de fechar e reabrir o app')
def t_cronometro(p, srv):
    entrar(p); p.evaluate(JS_SESSAO); marcar(p, 1); p.wait_for_timeout(1200)
    antes = p.evaluate("(() => { const e = document.querySelector('#tmr'); return e && !e.hidden ? document.querySelector('#tmrT').textContent : ''; })()")
    p.reload(); p.wait_for_timeout(2200)
    dep = p.evaluate("(() => { const e = document.querySelector('#tmr'); return e && !e.hidden ? document.querySelector('#tmrT').textContent : ''; })()")
    seg = lambda t: int(t.split(':')[0]) * 60 + int(t.split(':')[1]) if ':' in t else -1
    return seg(antes) > 0 and 0 < seg(dep) < seg(antes), f'antes de reabrir {antes or "sem cronômetro"}; depois {dep or "sem cronômetro"}'

@teste('Dieta: "Comi tudo como planejado" marca o dia inteiro, envia um registro e desfaz')
def t_dia_todo(p, srv):
    entrar(p)
    tot = p.evaluate("(() => { const b = [...document.querySelectorAll('.dia-todo')].find(x => !x.hidden); if (!b) return -1; const t = b.dataset.t; b.click(); return document.querySelectorAll('.ck[data-t=\"' + t + '\"]').length; })()")
    if tot < 0: return False, 'botão do dia não encontrado'
    on = p.evaluate("document.querySelectorAll('.ck.on').length"); p.wait_for_timeout(3000)
    D = srv.de('dieta'); feitas = len(D[-1].get('feitas') or []) if D else 0
    p.evaluate("(() => { const b = [...document.querySelectorAll('.dia-todo')].find(x => !x.hidden); if (b) b.click(); })()"); p.wait_for_timeout(300)
    volta = p.evaluate("document.querySelectorAll('.ck.on').length")
    return on == tot and feitas == tot and volta == 0, f'refeições do dia {tot}; marcadas {on}; no envio {feitas}; depois de desfazer {volta}'

@teste('Situação do envio aparece: sem internet, depois enviado')
def t_situacao(p, srv):
    entrar(p); p.evaluate(JS_SESSAO); marcar(p, 1); internet(p, srv, False); salvar(p); fechar_resumo(p); p.wait_for_timeout(300)
    t1 = p.evaluate("(() => { const e = document.querySelector('#filaAv'); return e && !e.hidden ? e.textContent : ''; })()")
    internet(p, srv, True); p.wait_for_timeout(500)
    t2 = p.evaluate("(() => { const e = document.querySelector('#filaAv'); return e && !e.hidden ? e.textContent : ''; })()")
    return 'internet' in t1.lower() and 'enviado' in t2.lower(), f'sem internet: "{t1[:60]}"; com internet: "{t2[:60]}"'

@teste('Rascunho gravado pela versão anterior abre na versão nova sem perder as séries')
def t_rascunho_antigo(p, srv):
    entrar(p); s = p.evaluate(JS_SESSAO)
    # formato do rascunho da versão publicada em 24/12/2026: { uid: { sets: [{kg, reps, ok}], nota, alt, rir }, _s: { pse, min } }
    n = p.evaluate("""() => { const d = dataReg(), k = window.__k, R = {}; let n = 0;
      document.querySelectorAll('.lg[data-k="' + k + '"]:not(.cdlg)').forEach((div, i) => { if (i > 1) return; R[div.dataset.uid] = { sets: [{ kg: '41.5', reps: '9', ok: 1 }, { kg: '41.5', reps: '8' }], nota: 'anotação antiga', alt: false, rir: '' }; n++; });
      R._s = { pse: '7', min: '' }; localStorage.setItem('mgal.rasc.' + d + '.' + k, JSON.stringify(R)); return n; }""")
    p.reload(); p.wait_for_timeout(2200); p.evaluate(JS_SESSAO)
    v = p.evaluate("(() => { const L = " + JS_LINHAS + "; return { kg: L[0].querySelector('.kg').value, rp: L[0].querySelector('.rp').value, ok: L[0].classList.contains('ok'), kg2: L[1].querySelector('.kg').value, ok2: L[1].classList.contains('ok'), nota: L[0].closest('.lg').querySelector('.lg-nota').value }; })()")
    ok = v['kg'].replace(',', '.') == '41.5' and v['rp'] == '9' and v['ok'] and v['kg2'].replace(',', '.') == '41.5' and not v['ok2'] and v['nota'] == 'anotação antiga'
    return ok, json.dumps(v, ensure_ascii=False)


JS_TEMPO = """([ini, ua]) => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); const h = d.toISOString().slice(0, 10), k = window.__k, t = Date.now();
  localStorage.setItem('mgal.ini.' + h + '.' + k, String(t - ini * 60000)); localStorage.setItem('mgal.ua.' + h + '.' + k, String(t - ua * 60000)); }"""

@teste('30 min sem registrar série: o treino salva sozinho, com a duração até a última série')
def t_parado(p, srv):
    entrar(p); p.evaluate(JS_SESSAO); marcar(p, 2); p.evaluate(JS_TEMPO, [58, 31]); n = p.evaluate("fecharParados()"); p.wait_for_timeout(1500)
    T = srv.de('treino'); u = T[-1] if T else {}
    feito = p.evaluate("JSON.parse(localStorage.getItem('mgal.feitos') || '[]').length"); txt = p.evaluate("document.querySelector('.lg-fim[data-k=\"' + window.__k + '\"] p').textContent")
    de_novo = p.evaluate("fecharParados()")
    ok = n == 1 and bool(u.get('parado')) and not u.get('andamento') and u.get('min') == 27 and feito == 1 and 'sozinho' in txt and de_novo == 0
    return ok, f'fechados {n}; salvo sozinho {bool(u.get("parado"))}; em andamento {bool(u.get("andamento"))}; duração {u.get("min")} min (esperado 27); treinos feitos no celular {feito}; repetiu {de_novo}'

@teste('Antes de 30 min parado, nada é salvo sozinho')
def t_nao_parado(p, srv):
    entrar(p); p.evaluate(JS_SESSAO); marcar(p, 2); p.evaluate(JS_TEMPO, [40, 29]); n = p.evaluate("fecharParados()"); p.wait_for_timeout(800)
    return n == 0 and not srv.de('treino'), f'fechados {n}; envios {len(srv.de("treino"))}'

@teste('Treino de ontem que ficou sem salvar é fechado ao abrir o app no dia seguinte')
def t_parado_ontem(p, srv):
    entrar(p); p.evaluate(JS_SESSAO); marcar(p, 2)
    ontem = p.evaluate("""() => { const iso = n => { const d = new Date(); d.setDate(d.getDate() - n); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
      const h = iso(0), o = iso(1), k = window.__k, t = Date.now() - 20 * 3600e3;
      localStorage.setItem('mgal.rasc.' + o + '.' + k, localStorage.getItem('mgal.rasc.' + h + '.' + k));
      ['rasc', 'ini', 'ua', 'rid', 'envT'].forEach(x => localStorage.removeItem('mgal.' + x + '.' + h + '.' + k));
      localStorage.setItem('mgal.ini.' + o + '.' + k, String(t - 45 * 60000)); localStorage.setItem('mgal.ua.' + o + '.' + k, String(t)); return o; }""")
    p.reload(wait_until='load'); p.wait_for_timeout(2500)
    T = [x for x in srv.de('treino') if x.get('data') == ontem]; u = T[-1] if T else {}   # ao recarregar, a página manda também o que estava na tela de hoje: aqui só conta o de ontem
    feitos = p.evaluate("JSON.parse(localStorage.getItem('mgal.feitos') || '[]')"); hist = p.evaluate("Object.keys(JSON.parse(localStorage.getItem('mgal.hist') || '{}')).length")
    ok = len(T) == 1 and u.get('data') == ontem and bool(u.get('parado')) and u.get('min') == 45 and any(f.get('data') == ontem for f in feitos) and hist > 0
    return ok, f'envios do treino de ontem {len(T)}; data {u.get("data")} (ontem {ontem}); salvo sozinho {bool(u.get("parado"))}; duração {u.get("min")} min; na lista de feitos {any(f.get("data") == ontem for f in feitos)}; cargas guardadas {hist}'

@teste('Depois de salvo, o que o aluno corrigir vai sem a marca de em andamento')
def t_corrige_depois(p, srv):
    entrar(p); p.evaluate(JS_SESSAO); marcar(p, 2); salvar(p); fechar_resumo(p); p.wait_for_timeout(600)
    marcar(p, 1, 2); sair_do_app(p); T = srv.de('treino')
    ok = len(T) == 2 and len({x.get('id') for x in T}) == 1 and not any(x.get('andamento') for x in T)
    return ok, f'envios {len(T)}; ids {len({x.get("id") for x in T})}; algum em andamento {any(x.get("andamento") for x in T)}'

@teste('A duração vai até a última série, não até a hora de salvar')
def t_duracao(p, srv):
    entrar(p); p.evaluate(JS_SESSAO); marcar(p, 2); p.evaluate(JS_TEMPO, [40, 10]); salvar(p); p.wait_for_timeout(900)
    T = srv.de('treino'); u = T[-1] if T else {}
    return u.get('min') == 30 and bool(u.get('ult')), f'duração enviada {u.get("min")} min (início há 40, última série há 10); hora da última ação enviada {bool(u.get("ult"))}'

# ---------- dor e recuperação (sinais.js) ----------
JS_DOR = """([qual, l, s, n, t]) => new Promise(ok => { document.querySelectorAll('.sn-dor')[qual].click(); const q = x => document.querySelector('.fbp.sn ' + x), prox = () => q('.fbp-n .bt').click();
  if (!q('[data-l="' + l + '"]')) q('[data-a=todos]').click(); q('[data-l="' + l + '"][data-s="' + s + '"]').click(); prox(); const i = q('input[type=range]'); i.value = n; i.dispatchEvent(new Event('input', { bubbles: true })); prox();
  t.forEach(k => q('[data-t="' + k + '"]').click()); prox(); setTimeout(() => { const f = (q('h2') || {}).innerText || ''; document.querySelector('.fbp.sn').remove(); ok(f.replace(/\\n/g, ' ')); }, 800); })"""
def dor(p, qual, l, s, n, t=None): r = p.evaluate(JS_DOR, [qual, l, s, n, t or []]); p.wait_for_timeout(400); return r
def so_dor(L): return [x for x in L if x.get('tipo') == 'dor']
def guardadas(p): return p.evaluate("JSON.parse(localStorage.getItem('mgal.dores') || '[]')")

@teste('Dor forte sem internet: fica no celular, não diz que avisou, e chega uma vez quando a internet volta')
def t_dor_offline(p, srv):
    entrar(p); internet(p, srv, False); f = dor(p, 0, 'ombro', 'd', 8, ['pontada']); n1 = len(so_dor(fila(p)))
    p.reload(); p.wait_for_timeout(1600); n2 = len(so_dor(fila(p))); internet(p, srv, True); p.wait_for_timeout(600); D = srv.de('dor')
    ok = 'internet' in f and n1 == 1 and n2 == 1 and len(D) == 1 and D[0].get('urg') == 1 and D[0]['dores'][0]['n'] == 8 and not fila(p)
    return ok, f'tela: "{f}"; na fila {n1}, depois de reabrir {n2}; chegou {len(D)}, urgente {bool(D and D[0].get("urg"))}'

@teste('Dor leve depois da forte não apaga o aviso que estava esperando internet')
def t_dor_duas(p, srv):
    entrar(p); internet(p, srv, False); dor(p, 0, 'ombro', 'd', 9); dor(p, 1, 'cotovelo', 'e', 2); F = so_dor(fila(p)); internet(p, srv, True); p.wait_for_timeout(700); D = srv.de('dor')
    return len(F) == 2 and len(D) == 2 and sum(1 for x in D if x.get('urg')) == 1 and len(D[-1]['dores']) == 2 and not fila(p), f'na fila {len(F)}; chegaram {len(D)}; urgentes {sum(1 for x in D if x.get("urg"))}; dores no último envio {len(D[-1]["dores"]) if D else 0}'

@teste('Dor com internet: avisa a equipe, e mudar a nota no mesmo dia não abre outra dor')
def t_dor_online(p, srv):
    entrar(p); f = dor(p, 0, 'ombro', 'd', 8); dor(p, 0, 'ombro', 'd', 5); D = srv.de('dor'); L = guardadas(p)
    return 'foi avisada' in f and len(L) == 1 and L[0]['n'] == 5 and len(L[0]['hist']) == 1 and len(D) == 2 and not D[-1].get('urg'), f'tela: "{f}"; dores guardadas {len(L)}, nota {L[0]["n"] if L else "-"}; envios {len(D)}'

@teste('A mesma dor em outro dia continua o histórico; sinal de alerta é urgente com nota baixa')
def t_dor_volta(p, srv):
    entrar(p); p.evaluate("(() => { const d = new Date(Date.now() - 3 * 864e5), i = d.toISOString().slice(0, 10); localStorage.setItem('mgal.dores', JSON.stringify([{ id: 'd1', l: 'joelho', s: 'e', n: 4, t: [], o: '', d: i, em: d.toISOString(), k: 'seg', uid: 'x', ex: 'Leg Press', nv: 1, hist: [[i, 4]] }])); })()")
    dor(p, 0, 'joelho', 'e', 3, ['formiga']); D = srv.de('dor'); L = guardadas(p)
    return len(L) == 1 and [h[1] for h in L[0]['hist']] == [4, 3] and L[0].get('ex0') == 'Leg Press' and D and D[-1].get('urg') == 1, f'dores {len(L)}; histórico {[h[1] for h in L[0]["hist"]]}; começou em {L[0].get("ex0")}; urgente {bool(D and D[-1].get("urg"))}'

TESTES = [t_offline, t_sem_duplicar, t_dieta, t_erro, t_recusado, t_auto_completo, t_auto_parcial, t_auto_mesmo_id, t_cronometro, t_dia_todo, t_situacao, t_rascunho_antigo,
          t_parado, t_nao_parado, t_parado_ontem, t_corrige_depois, t_duracao, t_dor_offline, t_dor_duas, t_dor_online, t_dor_volta]

def main():
    so = sys.argv[1:] ; V.servidor()
    with sync_playwright() as pw:
        br = pw.chromium.launch(executable_path=V.CHROME, args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
        for t in TESTES:
            if so and not any(s in t.nome.lower() for s in so): continue
            t(br)
        br.close()
    for nome, ok, det in RES: print(('PASSOU  ' if ok else 'FALHOU  ') + nome + '\n        ' + det)
    f = [r for r in RES if not r[1]]; print(f'\n{len(RES) - len(f)} de {len(RES)} passaram')
    sys.exit(1 if f else 0)

if __name__ == '__main__': main()
