/* Seu Logbook · segurança do app do aluno.
   A página do aluno traz trechos prontos em HTML (protocolo, relatório e proposta de dieta) e textos escritos por outras pessoas.
   Todo o site mora no mesmo endereço, então um código escondido nesses trechos enxergaria o login guardado no aparelho.
   Aqui o HTML passa pelo DOMPurify (sai script, evento, formulário, janela embutida e link que executa código) e os textos perdem
   a abertura de etiqueta. Vale para o que vem do servidor, da memória do aparelho e da prévia. */
(function () {
  'use strict';
  var OPC = { WHOLE_DOCUMENT: true, ADD_TAGS: ['style'], ADD_ATTR: ['playsinline', 'muted', 'autoplay', 'loop', 'controls', 'preload', 'poster', 'for', 'target'],
    FORBID_TAGS: ['form', 'iframe', 'object', 'embed', 'base', 'meta', 'link', 'math', 'animate', 'set', 'foreignobject'], FORBID_ATTR: ['formaction', 'srcdoc', 'ping'], ALLOW_UNKNOWN_PROTOCOLS: false };
  function html(h) {
    if (!h) return '';
    if (!window.DOMPurify || !DOMPurify.isSupported) return '';   /* sem a limpeza, nada entra na tela */
    return DOMPurify.sanitize(String(h), OPC);
  }
  /* texto comum: "<" que abriria uma etiqueta vira um sinal parecido, e endereço que executa código some ("a < b" continua igual) */
  function texto(s) {
    if (/^[\s\u0000-\u001f]*(javascript|vbscript|data\s*:\s*text)/i.test(s)) return '';
    return s.indexOf('<') < 0 ? s : s.replace(/<(?=[a-zA-Z\/!?])/g, '\u2039');
  }
  function andar(o, n) {
    if (typeof o === 'string') return texto(o);
    if (!o || typeof o !== 'object' || n > 40) return o;
    if (Array.isArray(o)) { for (var i = 0; i < o.length; i++) o[i] = andar(o[i], n + 1); return o; }
    Object.keys(o).forEach(function (k) { var v = andar(o[k], n + 1), k2 = texto(k); if (k2 !== k) delete o[k]; o[k2] = v; });
    return o;
  }
  /* o retrato que o servidor manda: três campos em HTML, o resto é texto */
  function snap(S) {
    if (!S || typeof S !== 'object') return S;
    var h = S.html, r = S.rel && S.rel.html, p = S.prop && S.prop.html;
    if (h) S.html = ''; if (r) S.rel.html = ''; if (p) S.prop.html = '';
    S = andar(S, 0);
    if (h) S.html = html(h); if (r) S.rel.html = html(r); if (p) S.prop.html = html(p);
    return S;
  }
  window.SL_LIMPA = { html: html, texto: texto, snap: snap };
})();
