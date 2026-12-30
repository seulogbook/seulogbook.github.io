/* Seu Logbook · ponte com o celular (só no app instalado pela loja; no site este arquivo não existe).
   - sem service worker (o app já tem os arquivos dentro dele)
   - endereço terminado em "/" abre o index.html da pasta (o servidor interno do app não faz isso sozinho)
   - links de outros sites abrem fora do app; voltar do Android fecha janelas antes de sair
   - links do aluno (seulogbook.com.br/app/painel/aluno.html#t=...) abrem direto no app
   - arquivos que o site "baixa" (PDF, imagem, agenda, backup) saem pela folha de compartilhar do celular
   - no iPhone: sem menção a outras lojas, impressão pelo sistema, sem a faixa do app de teste */
(function () {
  'use strict';
  var C = window.Capacitor, P = (C && C.Plugins) || {}, H = document.documentElement;
  H.classList.add('nativo'); if (C && C.getPlatform) H.classList.add('nativo-' + C.getPlatform());
  var IOS = !!(C && C.getPlatform && C.getPlatform() === 'ios');
  /* o app instalado pela loja vale como "app na tela inicial": some o passo de instalar e as dicas do Safari */
  try { Object.defineProperty(navigator, 'standalone', { get: function () { return true; }, configurable: true }); } catch (e) {}
  try {
    var mm0 = window.matchMedia;
    if (mm0) window.matchMedia = function (q) {
      var r = mm0.call(window, q);
      if (!/display-mode:\s*standalone/.test(String(q))) return r;
      var nada = function () {};
      return { matches: true, media: String(q), onchange: null, addEventListener: nada, removeEventListener: nada, addListener: nada, removeListener: nada, dispatchEvent: function () { return false; } };
    };
  } catch (e) {}
  try {
    if (navigator.serviceWorker) {
      navigator.serviceWorker.register = function () { return Promise.resolve({ update: function () {}, unregister: function () { return Promise.resolve(true); } }); };
      navigator.serviceWorker.getRegistrations && navigator.serviceWorker.getRegistrations().then(function (L) { L.forEach(function (r) { r.unregister(); }); });
    }
  } catch (e) {}
  /* links: o que é do próprio site abre aqui dentro; o resto, no navegador ou no app certo (WhatsApp, e-mail) */
  var SITE = /^https:\/\/(?:www\.)?seulogbook\.(?:com\.br|github\.io)(\/[^?#]*)?([?#].*)?$/;
  function interno(u) { var m = String(u).match(SITE); if (!m) return null; var p = m[1] || '/'; return /^\/(app|anamnese)(\/|$)/.test(p) ? p + (m[2] || '') : null; }
  window.SL_NATIVO = { interno: interno };
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
    var href = a.getAttribute('href') || ''; if (!/^https?:/i.test(href)) return;
    var i = interno(href);
    if (i) { e.preventDefault(); location.href = i; return; }
    if (/^https?:\/\/localhost\b/.test(href)) return;
    e.preventDefault();
    if (P.Browser && /^https:/.test(href) && !/wa\.me|whatsapp|api\.whatsapp/i.test(href)) P.Browser.open({ url: href }); else window.open(href, '_system');
  }, true);
  var abre0 = window.open;
  window.open = function (u, t, f) {
    if (u && /^https?:/i.test(u)) { var i = interno(u); if (i) { location.href = i; return null; } if (P.Browser && !/wa\.me|whatsapp/i.test(u)) { P.Browser.open({ url: u }); return null; } }
    return abre0.call(window, u, t, f);
  };
  /* abrir pelo link (App Links / Universal Links) */
  if (P.App) {
    P.App.addListener('appUrlOpen', function (ev) { var i = interno(ev && ev.url); if (i) location.href = i; });
    /* voltar do Android: fecha a janela aberta (folhas e telas por cima usam o histórico); na primeira tela, sai */
    P.App.addListener('backButton', function (ev) {
      var aberta = document.querySelector('#glsh .glsh-x, .sheet.open .sh-x, .sheet.show .sh-x, #relov .relov-x, .ov.open .ov-x');
      if (aberta) { aberta.click(); return; }
      if (ev && ev.canGoBack && history.length > 1) history.back(); else P.App.minimizeApp ? P.App.minimizeApp() : P.App.exitApp();
    });
  }

  /* ---------- notificações do celular ----------
     O site pede o registro do aparelho ao Firebase do navegador (que não existe dentro do app).
     Aqui o app entrega o registro do próprio Android pelo mesmo caminho: o resto do site não muda. */
  var PN = P.PushNotifications;
  if (PN) {
    var perm = 'default', mapa = function (r) { return r === 'granted' ? 'granted' : r === 'denied' ? 'denied' : 'default'; };
    try { PN.checkPermissions().then(function (r) { perm = mapa(r && r.receive); }); } catch (e) {}
    var N = function () {}; Object.defineProperty(N, 'permission', { get: function () { return perm; } });
    N.requestPermission = function () { return PN.requestPermissions().then(function (r) { perm = mapa(r && r.receive); return perm; }); };
    window.Notification = N;
    if (!('PushManager' in window)) window.PushManager = function () {};
    var regFalso = { update: function () {}, unregister: function () { return Promise.resolve(true); }, showNotification: function () { return Promise.resolve(); }, pushManager: {} };
    try {
      if (navigator.serviceWorker) Object.defineProperty(navigator.serviceWorker, 'ready', { value: Promise.resolve(regFalso), configurable: true });
      else Object.defineProperty(navigator, 'serviceWorker', { value: { register: function () { return Promise.resolve(regFalso); }, ready: Promise.resolve(regFalso), getRegistrations: function () { return Promise.resolve([]); }, addEventListener: function () {} }, configurable: true });
    } catch (e) {}
    if (!IOS) try { PN.createChannel({ id: 'avisos', name: 'Avisos e lembretes', description: 'Lembretes de refeição e treino, fim do descanso e mensagens da equipe', importance: 5, visibility: 1 }); } catch (e) {}
    var tokenNativo = function () {
      return new Promise(function (ok, erro) {
        var fim = false, acaba = function (f, v) { if (fim) return; fim = true; f(v); };
        PN.addListener('registration', function (t) { acaba(ok, t && t.value); });
        PN.addListener('registrationError', function () { acaba(erro, new Error('registro')); });
        PN.register().catch(function () { acaba(erro, new Error('registro')); });
        setTimeout(function () { acaba(erro, new Error('tempo')); }, 20000);
      });
    };
    var falso = function () { return Promise.resolve({ getToken: tokenNativo }); };
    var trocar = function () { if (typeof window.carregarFirebase === 'function') window.carregarFirebase = falso; if (typeof window.fbCarregar === 'function') window.fbCarregar = falso; };
    document.addEventListener('DOMContentLoaded', trocar); window.addEventListener('load', trocar);
    /* com o app aberto, o aviso aparece por cima (o Android só mostra sozinho com o app fechado) */
    PN.addListener('pushNotificationReceived', function (m) {
      if (IOS) return; /* o iPhone já mostra o aviso sozinho com o app aberto (presentationOptions) */
      var d = (m && m.data) || {}, LN = P.LocalNotifications; if (!LN || !d.t) return;
      LN.schedule({ notifications: [{ id: Math.floor(Math.random() * 2e9), title: d.t, body: d.b || '', smallIcon: 'ic_stat_icon', channelId: 'avisos', extra: { u: d.u || '' } }] }).catch(function () {});
    });
    if (P.LocalNotifications) P.LocalNotifications.addListener('localNotificationActionPerformed', function (a) { var u = a && a.notification && a.notification.extra && a.notification.extra.u, i = u && interno(u); if (i) location.href = i; });
    /* iPhone: tocar no aviso abre a tela certa (no Android quem faz isso é o próprio serviço de avisos do app) */
    if (IOS) PN.addListener('pushNotificationActionPerformed', function (a) { var d = (a && a.notification && a.notification.data) || {}, i = d.u && interno(d.u); if (i) location.href = i; });
  }
  if (P.StatusBar) { try { P.StatusBar.setStyle({ style: 'DARK' }); if (!IOS) P.StatusBar.setBackgroundColor({ color: '#06070a' }); } catch (e) {} }

  var dom = new Promise(function (ok) { if (document.readyState !== 'loading') ok(); else document.addEventListener('DOMContentLoaded', ok); });
  /* ---------- arquivos: o site cria o arquivo e "baixa" por um link; dentro do app isso não existe.
     Aqui o arquivo é gravado na pasta temporária do app e sai pela folha de compartilhar (salvar, WhatsApp, imprimir…). ---------- */
  var limpaNome = function (n) { n = String(n || 'arquivo').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim(); return n.slice(-120) || 'arquivo'; };
  function entregar(blob, nome) {
    var FS = P.Filesystem, SH = P.Share; if (!FS || !SH) return Promise.reject(new Error('sem ponte'));
    return new Promise(function (ok, erro) { var fr = new FileReader(); fr.onload = function () { ok(String(fr.result).split(',')[1] || ''); }; fr.onerror = function () { erro(new Error('leitura')); }; fr.readAsDataURL(blob); })
      .then(function (b64) { return FS.writeFile({ path: 'sl-arquivos/' + limpaNome(nome), data: b64, directory: 'CACHE', recursive: true }); })
      .then(function (r) { return SH.share({ title: limpaNome(nome), files: [r.uri] }); });
  }
  function baixar(a, ev) {
    if (!a || !a.hasAttribute || !a.hasAttribute('download')) return false;
    var h = String(a.href || ''); if (!/^(blob:|data:)/i.test(h)) return false;
    if (ev) { ev.preventDefault(); if (ev.stopImmediatePropagation) ev.stopImmediatePropagation(); }
    var nome = a.getAttribute('download') || 'arquivo';
    fetch(h).then(function (r) { return r.blob(); }).then(function (b) { return entregar(b, nome); }).catch(function (e) { if (e && /cancel/i.test(String(e.message || e))) return; try { console.warn('arquivo', e); } catch (x) {} });
    return true;
  }
  window.SL_NATIVO.entregar = entregar;
  document.addEventListener('click', function (e) { var a = e.target && e.target.closest && e.target.closest('a[download]'); if (a) baixar(a, e); }, true);
  try {
    /* bibliotecas (PDF da anamnese) clicam num link que nem está na página */
    var clique0 = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () { if (!this.isConnected && baixar(this)) return; return clique0.apply(this, arguments); };
    HTMLAnchorElement.prototype.dispatchEvent = function (e) { if (e && e.type === 'click' && !this.isConnected && baixar(this)) return true; return EventTarget.prototype.dispatchEvent.call(this, e); };
  } catch (e) {}

  /* assinatura pela loja: a página da conta (app/assinatura-loja.js) usa esta ponte. No iPhone, StoreKit pela ponte própria.
     Os produtos das lojas têm o id do plano com "sl_" na frente e "_" no lugar de "-" (completa-25 -> sl_completa_25). */
  var PLANOS_LOJA = ['completa-25', 'completa-50', 'completa-ilimitado', 'treino-7', 'treino-20', 'treino-ilimitado', 'nutricao-7', 'nutricao-20', 'nutricao-ilimitado'];
  var idLoja = function (p) { return 'sl_' + String(p).replace(/-/g, '_'); }, idPlano = function (x) { return String(x).replace(/^sl_/, '').replace(/_/g, '-'); };
  if (IOS && P.SLNativo) window.SL_LOJA = { loja: 'apple',
    produtos: function () { return P.SLNativo.lojaProdutos({ ids: PLANOS_LOJA.map(idLoja) }).then(function (r) { return ((r && r.produtos) || []).map(function (x) { return { id: idPlano(x.id), preco: x.preco }; }); }); },
    comprar: function (plano, conta) { return P.SLNativo.lojaComprar({ id: idLoja(plano), conta: conta || '' }); },
    restaurar: function () { return P.SLNativo.lojaRestaurar({}); },
    atuais: function () { return P.SLNativo.lojaAtuais({}); },
    gerenciar: function () { return P.SLNativo.lojaGerenciar({}); } };
  /* No Android, Google Play pela ponte SLLoja. A compra só aparece depois que o Google Play devolve os planos cadastrados:
     antes disso (produtos ainda não criados, aparelho sem Play Store) o app fica como sempre foi, só com o aviso. */
  if (!IOS && P.SLLoja) (function () {
    var G = { loja: 'google',
      produtos: function () { return P.SLLoja.lojaProdutos({ ids: PLANOS_LOJA.map(idLoja) }).then(function (r) { return ((r && r.produtos) || []).map(function (x) { return { id: idPlano(x.id), preco: x.preco }; }); }); },
      comprar: function (plano, conta) { return P.SLLoja.lojaComprar({ id: idLoja(plano), conta: conta || '' }); },
      restaurar: function () { return P.SLLoja.lojaRestaurar({}); },
      atuais: function () { return P.SLLoja.lojaAtuais({}); },
      gerenciar: function () { return P.SLLoja.lojaGerenciar({}); } };
    var ligar = function () { if (window.SL_LOJA) return; window.SL_LOJA = G; try { localStorage.setItem('sl.lojaOk', '1'); } catch (e) {} try { window.dispatchEvent(new Event('sl-loja')); } catch (e) {} };
    var visto = false; try { visto = localStorage.getItem('sl.lojaOk') === '1'; } catch (e) {}
    if (visto) ligar();
    else dom.then(function () { if (!document.getElementById('assIos')) return; G.produtos().then(function (L) { if (L && L.length) ligar(); }).catch(function () {}); });
  })();
  if (IOS) {
    /* imprimir / salvar PDF: a página não consegue chamar a impressão sozinha dentro do app; quem abre é o sistema */
    if (P.SLNativo) window.print = function () { P.SLNativo.imprimir({ titulo: document.title }).catch(function () {}).then(function () { try { window.dispatchEvent(new Event('afterprint')); } catch (e) {} }); };
    /* a loja da Apple não aceita menção a outras lojas ou sistemas dentro do app: sai o que fala de Android e de instalar pelo navegador */
    var limpar = function (raiz) {
      if (!raiz || !raiz.querySelectorAll) return;
      raiz.querySelectorAll('a[href*="play.google.com"]').forEach(function (a) { var v = a.previousSibling; if (v && v.nodeType === 3 && /^\s*[·|,/]\s*$/.test(v.nodeValue)) v.remove(); a.remove(); });
      raiz.querySelectorAll('[data-os="and"], [data-p="and"]').forEach(function (x) { x.remove(); });
      var tw = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, null), n, L = [];
      while ((n = tw.nextNode())) if (/Android/.test(n.nodeValue) && !(n.parentNode && /^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode.nodeName))) L.push(n);
      L.forEach(function (n) {
        var li = n.parentNode && n.parentNode.closest && n.parentNode.closest('li');
        if (li && /^\s*Android\b/.test(li.textContent)) { li.remove(); return; }
        n.nodeValue = n.nodeValue.replace(/\s*No Android,[^.]*\./g, '').replace(/\s*\(e, no Android,[^)]*\)/g, '').replace(/\s*ou no Chrome \(Android\)/g, '').replace(/ \(iPhone\)/g, '').replace(/,? no Android e/g, ' e').replace(/Android/g, 'outros celulares');
      });
    };
    dom.then(function () {
      limpar(document.body);
      try { new MutationObserver(function (M) { for (var i = 0; i < M.length; i++) for (var j = 0; j < M[i].addedNodes.length; j++) { var x = M[i].addedNodes[j]; if (x.nodeType === 1 && (/Android|play\.google/.test(x.innerHTML || ''))) limpar(x); } }).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
    });
  }
  /* app instalado pela loja (Android e iPhone): o guia não precisa ensinar a pôr o site na tela inicial */
  dom.then(function () {
    var tira = function (raiz) {
      if (!raiz || !raiz.querySelectorAll) return;
      raiz.querySelectorAll('#instalar, a[href$="#instalar"]').forEach(function (x) { x.remove(); });
      if (/\/guia[^/]*\.html$/.test(location.pathname)) raiz.querySelectorAll('li, details').forEach(function (x) { if (/tela inicial|Tela de Início/.test(x.textContent) && !x.querySelector('li, details')) x.remove(); });
      raiz.querySelectorAll('a.ajuda[href="guia.html"]').forEach(function (x) { if (/tela inicial/.test(x.textContent)) x.textContent = 'Como usar o app'; });
    };
    tira(document.body);
    try { new MutationObserver(function (M) { for (var i = 0; i < M.length; i++) for (var j = 0; j < M[i].addedNodes.length; j++) { var x = M[i].addedNodes[j]; if (x.nodeType === 1 && /instalar|tela inicial/.test(x.innerHTML || '')) tira(x.parentNode || x); } }).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
  });

  /* profissional que abriu a página de um aluno pelo painel (Registros › Abrir página): botão para voltar ao painel.
     Só aparece para quem está com a conta de profissional aberta neste aparelho; o aluno nunca vê. */
  if (/\/app\/painel\/aluno\.html$/.test(location.pathname)) dom.then(function () {
    var prof = false; try { prof = Object.keys(localStorage).some(function (k) { return /^sb-.*-auth-token$/.test(k); }); } catch (e) {}
    if (!prof) return;
    var css = document.createElement('style');
    css.textContent = '.sl-volta{flex:none;position:relative;display:inline-flex;align-items:center;gap:7px;height:42px;padding:0 15px 0 11px;margin:0 0 0 8px;border:0;border-radius:999px;background:var(--sx-glass,rgba(255,255,255,.08));box-shadow:inset 0 0 0 1px var(--sx-edge,rgba(255,255,255,.16));-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);color:var(--sx-ink,#f2f4f8);font:600 13.5px/1 Inter,system-ui,sans-serif;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
      '.sl-volta svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}' +
      '.sl-volta.fx{position:fixed;left:14px;top:calc(env(safe-area-inset-top,0px) + 12px);z-index:2147483000;margin:0}' +
      '.sl-volta.so{width:42px;padding:0;justify-content:center}.sl-volta.so span{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}' +
      '@media print{.sl-volta{display:none!important}}';
    document.head.appendChild(css);
    var b = document.createElement('button'); b.type = 'button'; b.className = 'sl-volta'; b.setAttribute('aria-label', 'Voltar ao painel do profissional');
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg><span>Painel</span>';
    b.onclick = function () { location.href = '/app/painel/index.html'; };
    var poe = function () {
      var bar = document.querySelector('header.bar .bar-in'), ok = bar && bar.offsetParent !== null;
      if (ok) {
        if (b.parentNode !== bar) { b.classList.remove('fx'); var m = bar.querySelector('.mark'); bar.insertBefore(b, m ? m.nextSibling : bar.firstChild); }
        /* com a marca comprida num celular estreito, fica só a seta */
        var usado = 0; for (var i = 0; i < bar.children.length; i++) { var x = bar.children[i]; if (x !== b && x.offsetParent !== null) usado += x.getBoundingClientRect().width + 12; }
        b.classList.toggle('so', bar.clientWidth - usado < 112);
      }
      else if (b.parentNode !== document.body) { b.classList.remove('so'); b.classList.add('fx'); document.body.appendChild(b); }
    };
    poe();
    var t = 0; try { new MutationObserver(function () { clearTimeout(t); t = setTimeout(poe, 150); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'style'] }); } catch (e) {}
  });

  /* versão de teste: o app traz os arquivos dentro dele, então mudança no site só chega instalando o APK novo.
     Ao abrir, confere se saiu um APK mais novo e mostra uma faixa com o botão de baixar. */
  var APK = 'https://github.com/seulogbook/seulogbook.github.io/releases/download/android-teste/SeuLogbook-teste.apk';
  window.SL_VERSAO = null;
  if (!IOS) fetch('/versao.json').then(function (r) { return r.json(); }).then(function (v) { return dom.then(function () { return v; }); }).then(function (v) {
    window.SL_VERSAO = v; if (v.loja) return; /* versão das lojas: sem rodapé de teste nem faixa de APK */
    var rod = document.querySelector('.rodape');
    var quando = new Date(v.data).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    if (rod) rod.textContent = 'Ambiente de teste · app de ' + quando;
    var ult = 0; try { ult = +localStorage.getItem('sl.apkVisto') || 0; } catch (e) {}
    if (Date.now() - ult < 30 * 60e3) return;
    try { localStorage.setItem('sl.apkVisto', String(Date.now())); } catch (e) {}
    return fetch('https://api.github.com/repos/seulogbook/seulogbook.github.io/releases/tags/android-teste').then(function (r) { return r.json(); }).then(function (j) {
      var a = (j.assets || []).filter(function (x) { return /\.apk$/.test(x.name); })[0]; if (!a) return;
      if (new Date(a.updated_at) - new Date(v.data) < 3 * 60e3) return;
      var f = document.createElement('div'); f.setAttribute('role', 'status');
      f.style.cssText = 'position:fixed;left:12px;right:12px;top:calc(env(safe-area-inset-top,0px) + 10px);z-index:2147483000;display:flex;gap:10px;align-items:center;padding:12px 14px;border-radius:18px;background:rgba(16,19,30,.96);color:#f2f4f8;box-shadow:0 0 0 1px rgba(143,166,255,.5),0 20px 50px -20px #000;font:500 14px/1.35 "Inter Tight",system-ui,sans-serif;max-width:560px;margin:0 auto';
      f.innerHTML = '<span style="flex:1">Tem uma versão nova do app de teste.</span><a href="' + APK + '" style="flex:none;padding:9px 14px;border-radius:999px;background:#f2f4f8;color:#05060a;text-decoration:none;font-weight:600">Baixar</a><button type="button" aria-label="Fechar" style="flex:none;width:36px;height:36px;border:0;border-radius:50%;background:transparent;color:#f2f4f8;font-size:20px">×</button>';
      f.querySelector('button').onclick = function () { f.remove(); };
      document.body.appendChild(f);
    });
  }).catch(function () {});
})();
