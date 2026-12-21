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
  if (P.StatusBar) { try { P.StatusBar.setStyle({ style: 'DARK' }); P.StatusBar.setBackgroundColor({ color: '#06070a' }); } catch (e) {} }
})();
