/* Seu Logbook · ponte com o celular (só no app instalado pela loja; no site este arquivo não existe).
   - sem service worker (o app já tem os arquivos dentro dele)
   - endereço terminado em "/" abre o index.html da pasta (o servidor interno do app não faz isso sozinho)
   - links de outros sites abrem fora do app; voltar do Android fecha janelas antes de sair
   - links do aluno (seulogbook.github.io/app/painel/aluno.html#t=...) abrem direto no app */
(function () {
  'use strict';
  var C = window.Capacitor, P = (C && C.Plugins) || {}, H = document.documentElement;
  H.classList.add('nativo'); if (C && C.getPlatform) H.classList.add('nativo-' + C.getPlatform());
  try {
    if (navigator.serviceWorker) {
      navigator.serviceWorker.register = function () { return Promise.resolve({ update: function () {}, unregister: function () { return Promise.resolve(true); } }); };
      navigator.serviceWorker.getRegistrations && navigator.serviceWorker.getRegistrations().then(function (L) { L.forEach(function (r) { r.unregister(); }); });
    }
  } catch (e) {}
  /* links: o que é do próprio site abre aqui dentro; o resto, no navegador ou no app certo (WhatsApp, e-mail) */
  var SITE = /^https:\/\/seulogbook\.github\.io(\/.*)?$/;
  function interno(u) { var m = String(u).match(SITE); return m ? (m[1] || '/') : null; }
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
      var aberta = document.querySelector('.sheet.open .sh-x, .sheet.show .sh-x, #relov .relov-x, .ov.open .ov-x');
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
    try { PN.createChannel({ id: 'avisos', name: 'Avisos e lembretes', description: 'Lembretes de refeição e treino, fim do descanso e mensagens da equipe', importance: 5, visibility: 1 }); } catch (e) {}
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
      var d = (m && m.data) || {}, LN = P.LocalNotifications; if (!LN || !d.t) return;
      LN.schedule({ notifications: [{ id: Math.floor(Math.random() * 2e9), title: d.t, body: d.b || '', smallIcon: 'ic_stat_icon', channelId: 'avisos', extra: { u: d.u || '' } }] }).catch(function () {});
    });
    if (P.LocalNotifications) P.LocalNotifications.addListener('localNotificationActionPerformed', function (a) { var u = a && a.notification && a.notification.extra && a.notification.extra.u, i = u && interno(u); if (i) location.href = i; });
  }
  if (P.StatusBar) { try { P.StatusBar.setStyle({ style: 'DARK' }); P.StatusBar.setBackgroundColor({ color: '#06070a' }); } catch (e) {} }

  /* versão de teste: o app traz os arquivos dentro dele, então mudança no site só chega instalando o APK novo.
     Ao abrir, confere se saiu um APK mais novo e mostra uma faixa com o botão de baixar. */
  var APK = 'https://github.com/seulogbook/seulogbook.github.io/releases/download/android-teste/SeuLogbook-teste.apk';
  window.SL_VERSAO = null;
  var dom = new Promise(function (ok) { if (document.readyState !== 'loading') ok(); else document.addEventListener('DOMContentLoaded', ok); });
  fetch('/versao.json').then(function (r) { return r.json(); }).then(function (v) { return dom.then(function () { return v; }); }).then(function (v) {
    window.SL_VERSAO = v; var rod = document.querySelector('.rodape');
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
