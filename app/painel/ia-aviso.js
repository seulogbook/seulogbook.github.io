/* Seu Logbook · pedido de permissão antes de mandar dados para a inteligência artificial.
   As lojas (Apple, regra 5.1.2) e a LGPD pedem que o app diga com clareza quando um dado pessoal vai para um serviço
   de IA de terceiros e peça permissão antes. Este arquivo vale para o app do aluno e para o painel, sem mexer neles:
   ele fica na frente das chamadas ao servidor que usam IA (estimativa da refeição, resumo da semana, importar plano)
   e pergunta uma vez por aparelho. Sem a permissão, a chamada não sai e o resto do app continua igual. */
(function () {
  'use strict';
  var CHAVE = 'sl.iaOk', f0 = window.fetch;
  if (!f0) return;
  var TXT = {
    ia: ['Estimar com inteligência artificial', 'Para estimar calorias e macros, a descrição ou a foto desta refeição é enviada a um serviço de inteligência artificial (Anthropic), que devolve a estimativa. Seu nome e seus outros dados não vão junto. Você também pode registrar a refeição pela busca, sem usar a estimativa.'],
    resumo: ['Resumo por inteligência artificial', 'Para escrever o resumo, os registros da semana deste aluno (treinos, dieta, peso e o que ele escreveu no feedback) são enviados a um serviço de inteligência artificial (Anthropic). O resumo é só um apoio: confira antes de usar.'],
    importar: ['Importar com inteligência artificial', 'Para ler o plano anterior, o arquivo, a foto ou o texto que você escolheu é enviado a um serviço de inteligência artificial (Anthropic), que devolve o treino e a dieta organizados. Confira o resultado antes de salvar.']
  };
  var ok = function (a) { try { var o = JSON.parse(localStorage.getItem(CHAVE) || '{}'); return !!o[a]; } catch (e) { return false; } };
  var grava = function (a) { try { var o = JSON.parse(localStorage.getItem(CHAVE) || '{}'); o[a] = new Date().toISOString(); localStorage.setItem(CHAVE, JSON.stringify(o)); } catch (e) {} };
  var qual = function (u, o) {
    var url = String((u && u.url) || u || ''); if (url.indexOf('/functions/v1/') < 0 || !o || typeof o.body !== 'string' || o.body.indexOf('"acao"') < 0) return '';
    try { var a = JSON.parse(o.body).acao; return TXT[a] ? a : ''; } catch (e) { return ''; }
  };
  var aberta = null;
  function perguntar(a) {
    if (aberta) return aberta;
    aberta = new Promise(function (resolve) {
      var antes = document.activeElement, v = document.createElement('div'), t = TXT[a];
      v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); v.setAttribute('aria-labelledby', 'slIaT'); v.setAttribute('aria-describedby', 'slIaP');
      v.style.cssText = 'position:fixed;inset:0;z-index:2147483600;display:flex;align-items:flex-end;justify-content:center;background:rgba(3,4,8,.72);padding:16px;padding-bottom:calc(16px + env(safe-area-inset-bottom,0px))';
      v.innerHTML = '<div style="width:100%;max-width:440px;border-radius:24px;padding:22px 20px 18px;background:#10131e;color:#f2f4f8;box-shadow:0 0 0 1px rgba(255,255,255,.14),0 30px 80px -20px #000;font:400 15px/1.5 \'Inter Tight\',system-ui,-apple-system,sans-serif">' +
        '<h2 id="slIaT" style="margin:0 0 8px;font:600 18px/1.25 \'Inter Tight\',system-ui,sans-serif;color:#f2f4f8">' + t[0] + '</h2>' +
        '<p id="slIaP" style="margin:0;color:#d5dbe8">' + t[1] + '</p>' +
        '<p style="margin:10px 0 0;font-size:13px;color:#aab3c5">Vale para este aparelho. Mais detalhes na <a href="https://seulogbook.com.br/privacidade/" target="_blank" rel="noopener" style="color:#a9c8ff">Política de Privacidade</a>.</p>' +
        '<div style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap">' +
        '<button type="button" data-r="0" style="flex:1 1 130px;min-height:48px;border:0;border-radius:24px;background:transparent;color:#f2f4f8;box-shadow:inset 0 0 0 1px rgba(255,255,255,.3);font:600 15px \'Inter Tight\',system-ui,sans-serif;cursor:pointer">Agora não</button>' +
        '<button type="button" data-r="1" style="flex:1 1 130px;min-height:48px;border:0;border-radius:24px;background:#f2f4f8;color:#06070a;font:600 15px \'Inter Tight\',system-ui,sans-serif;cursor:pointer">Permitir e continuar</button>' +
        '</div></div>';
      var fim = function (r) { document.removeEventListener('keydown', tecla, true); v.remove(); aberta = null; try { if (antes && antes.focus) antes.focus(); } catch (e) {} resolve(r); };
      var tecla = function (e) {
        if (e.key === 'Escape') { e.preventDefault(); fim(false); return; }
        if (e.key !== 'Tab') return; var B = v.querySelectorAll('a,button'), p = B[0], u = B[B.length - 1];
        if (e.shiftKey && document.activeElement === p) { e.preventDefault(); u.focus(); } else if (!e.shiftKey && document.activeElement === u) { e.preventDefault(); p.focus(); }
      };
      v.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('button[data-r]'); if (b) fim(b.getAttribute('data-r') === '1'); });
      document.addEventListener('keydown', tecla, true);
      document.body.appendChild(v); var bt = v.querySelector('button[data-r="1"]'); if (bt) bt.focus();
    });
    return aberta;
  }
  function avisar(t) {
    var n = document.createElement('div'); n.setAttribute('role', 'status'); n.textContent = t;
    n.style.cssText = 'position:fixed;left:16px;right:16px;bottom:calc(92px + env(safe-area-inset-bottom,0px));z-index:2147483600;max-width:440px;margin:0 auto;padding:12px 16px;border-radius:16px;background:#10131e;color:#f2f4f8;box-shadow:0 0 0 1px rgba(255,255,255,.18),0 20px 50px -20px #000;font:500 14px/1.4 \'Inter Tight\',system-ui,sans-serif';
    document.body.appendChild(n); setTimeout(function () { n.remove(); }, 6000);
  }
  window.fetch = function (u, o) {
    var a = qual(u, o), eu = this, args = arguments;
    if (!a || ok(a)) return f0.apply(eu, args);
    return perguntar(a).then(function (sim) {
      if (!sim) { avisar('Sem a permissão, a inteligência artificial não é usada. Se mudar de ideia, é só tentar de novo.'); return new Response(JSON.stringify({ erro: 'ia-sem-permissao' }), { status: 200, headers: { 'Content-Type': 'application/json' } }); }
      grava(a); return f0.apply(eu, args);
    });
  };
  window.SL_IA = { permitido: ok, esquecer: function () { try { localStorage.removeItem(CHAVE); } catch (e) {} } };
})();
