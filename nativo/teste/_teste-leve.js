/* Só das montagens de teste no iPhone simulado (não vai para a loja). A máquina de teste do GitHub não tem placa de vídeo:
   desenhar a luz em 3D, os desfoques do vidro e as animações por programa congela a máquina inteira (aconteceu nas duas
   telas do app em 23/12). Aqui isso é desligado, para dar para fotografar a disposição das telas. Num iPhone de verdade
   nada disto se aplica. */
(function () {
  var s = document.createElement('style');
  s.textContent = '*,*::before,*::after{-webkit-backdrop-filter:none!important;backdrop-filter:none!important;animation-duration:.001s!important;animation-delay:0s!important;animation-iteration-count:1!important;transition-duration:.001s!important;transition-delay:0s!important}';
  (document.head || document.documentElement).appendChild(s);
  var g0 = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (tipo) { return /webgl/i.test(String(tipo)) ? null : g0.apply(this, arguments); };
  window.requestAnimationFrame = function (f) { return setTimeout(function () { f(performance.now()); }, 250); };
  window.cancelAnimationFrame = function (i) { clearTimeout(i); };
  console.log('SLTESTE-LEVE ligado');
})();
