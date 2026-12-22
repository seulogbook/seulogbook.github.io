/* Seu Logbook · Meu plano: o próprio profissional como aluno.
   Cada pessoa da consultoria (dono, administrador ou equipe) pode ter um perfil seu, montar o próprio treino e a
   própria dieta no painel e abrir o app do aluno já dentro, sem link nem código.
   Não conta no limite de alunos do plano, não entra em cobranças nem em pedidos de feedback, e segue o formato
   do plano assinado (completa, só treino, só nutrição), como qualquer página de aluno. */
(function () {
  'use strict';
  if (!window.SL || typeof ALUNOS === 'undefined' || typeof ACT === 'undefined') return;
  var EU = String((SL.prof && SL.prof.email) || '').trim().toLowerCase();
  if (!EU) return;

  function meu() { try { return ALUNOS.find(function (a) { return a.meu === EU; }) || null; } catch (e) { return null; } }
  window.SL_meuPlano = meu;

  function nomeInicial() {
    var n = EU.split('@')[0].replace(/[._-]+/g, ' ').replace(/\d+/g, ' ').trim();
    return n ? n.replace(/\b\w/g, function (c) { return c.toUpperCase(); }) : 'Meu plano';
  }

  ACT.meuPlanoCriar = function () {
    if (meu()) return ACT.meuPlanoMontar();
    openSheet({
      title: 'Meu plano',
      body: '<p>Um perfil seu, para você montar e seguir o próprio treino' + (document.documentElement.dataset.plano === 'treino' ? '' : document.documentElement.dataset.plano === 'nutricao' ? ' (aqui, a própria dieta)' : ' e a própria dieta') + ' pelo app, como os seus alunos fazem.</p>' +
        '<p class="note" style="margin-top:8px">Não conta no limite de alunos do plano e não entra em cobranças nem em pedidos de feedback.</p>' +
        '<label class="campo" style="margin-top:14px">Seu nome<input id="mpNome" maxlength="60" autocomplete="name" value="' + esc(nomeInicial()) + '"></label>',
      foot: '<button class="btn btn-line" type="button" data-act="closeSheet">Agora não</button><button class="btn btn-ink" type="button" id="mpOk">Criar meu plano</button>',
      onMount: function () {
        var b = document.getElementById('mpOk');
        b.onclick = async function () {
          var nome = (document.getElementById('mpNome').value || '').trim() || 'Meu plano';
          b.disabled = true; b.textContent = 'Criando…';
          try {
            var a = novoAlunoObj(nome); a.proprio = true; a.meu = EU;
            var t = hexAleatorio(16), pin = pinAleatorio();
            a.portal = { t: t, pin: pin, h: await sha256hex(t + ':' + pin), ativo: true, criadoEm: Date.now() };
            ALUNOS.push(a); await dbPut('alunos', a);
            try { await flush(); await publicarPortal(a); } catch (e) {}
            closeSheet(); toast('Meu plano criado');
            irAluno(a, document.documentElement.dataset.plano === 'nutricao' ? 'dieta' : 'treino');
          } catch (e) { b.disabled = false; b.textContent = 'Criar meu plano'; toast('Não deu para criar agora. Tente de novo.'); }
        };
      }
    });
  };

  ACT.meuPlanoMontar = function () { var a = meu(); if (!a) return ACT.meuPlanoCriar(); irAluno(a, document.documentElement.dataset.plano === 'nutricao' ? 'dieta' : 'treino'); };

  ACT.meuPlanoAbrir = async function (el) {
    var a = meu(); if (!a) return ACT.meuPlanoCriar();
    if (el) { el.disabled = true; }
    try {
      if (!a.portal) {
        var t = hexAleatorio(16), pin = pinAleatorio();
        a.portal = { t: t, pin: pin, h: await sha256hex(t + ':' + pin), ativo: true, criadoEm: Date.now() }; touch(a);
      }
      if (!a.portal.ativo) { a.portal.ativo = true; touch(a); }
      try { await flush(); await publicarPortal(a); } catch (e) {}
      /* o app do aluno e o painel moram no mesmo endereço: o código entra direto, sem digitar */
      var T = a.portal.t, P = JSON.stringify(String(a.portal.pin)), atual = '';
      try { atual = JSON.parse(localStorage.getItem('mgal.t') || '""'); } catch (e) {}
      try {
        if (atual === T) localStorage.setItem('mgal.pin', P);
        else localStorage.setItem('mgal~' + String(T).slice(-16) + '.pin', P);
        localStorage.setItem('sl.voltaPainel', '1');
      } catch (e) {}
      location.href = 'aluno.html#t=' + T + '&c=' + SL.prof.id;
    } catch (e) { if (el) el.disabled = false; toast('Não deu para abrir agora. Confira a internet.'); }
  };

  function bloco() {
    var a = meu();
    if (!a) return '<div class="block mp-b"><div><b>Meu plano</b><span class="note">Monte o seu próprio treino e siga pelo app. Não conta no limite de alunos.</span></div><div class="btns"><button class="btn btn-line btn-sm" type="button" data-act="meuPlanoCriar">Criar meu plano</button></div></div>';
    return '<div class="block mp-b"><div><b>Meu plano</b><span class="note">' + esc(a.dados.nome || 'Você') + ' · fora do limite de alunos</span></div><div class="btns"><button class="btn btn-line btn-sm" type="button" data-act="meuPlanoMontar">Montar</button><button class="btn btn-ink btn-sm" type="button" data-act="meuPlanoAbrir">Abrir meu app</button></div></div>';
  }

  function pintar() {
    try {
      if (UI.tab !== 'alunos' || UI.alunoId || UI.modeloId) return;
      var h = document.querySelector('section.head'); if (!h || !/^(Alunos|Seus alunos)/.test((h.querySelector('h1') || {}).textContent || '')) return;
      if (!document.querySelector('.mp-b')) h.insertAdjacentHTML('afterend', bloco());
      var a = meu(); if (!a) return;
      var li = document.querySelector('.lst .li[data-id="' + a.id + '"] .li-t');
      if (li && !li.querySelector('.mp-tag')) li.insertAdjacentHTML('beforeend', ' <span class="tag acc mp-tag">você</span>');
    } catch (e) {}
  }

  var st = document.createElement('style');
  st.textContent = '.mp-b{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:0 0 12px}.mp-b>div:first-child{min-width:0;flex:1 1 200px}.mp-b b{display:block;font-size:14px}.mp-b .btns{margin:0;flex:0 0 auto}';
  document.head.appendChild(st);

  var r0 = window.render;
  window.render = function () { var r = r0.apply(this, arguments); pintar(); return r; };
  pintar();
})();
