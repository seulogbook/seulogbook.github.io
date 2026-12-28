/* Seu Logbook · chave Pix no formato que os bancos aceitam. Quem cadastra pode digitar com pontos, traços ou parênteses.
   SL_PIX.ler('(71) 99999-9999') -> { v: '+5571999999999', tipo: 'celular', mostra: '(71) 99999-9999', duvida: false }
   duvida = 11 números que servem como CPF e como celular: quem cadastra escolhe. */
(function () {
  'use strict';
  function cpf(d) { if (!/^\d{11}$/.test(d) || /^(\d)\1{10}$/.test(d)) return false; for (var k = 9; k < 11; k++) { var s = 0; for (var i = 0; i < k; i++) s += +d[i] * (k + 1 - i); if ((s * 10) % 11 % 10 !== +d[k]) return false; } return true; }
  var fCpf = function (d) { return d.slice(0, 3) + '.' + d.slice(3, 6) + '.' + d.slice(6, 9) + '-' + d.slice(9); };
  var fCel = function (d) { return '(' + d.slice(0, 2) + ') ' + d.slice(2, -4) + '-' + d.slice(-4); };
  function ler(k, prefere) {
    var t = String(k == null ? '' : k).trim(), d = t.replace(/\D/g, ''), so = /^[\d\s.()\-\/+]+$/.test(t), R = function (v, tipo, mostra, duvida) { return { v: v, tipo: tipo, mostra: mostra || v, duvida: !!duvida }; };
    if (!t) return R('', '');
    if (/@/.test(t)) return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t) ? R(t.toLowerCase(), 'e-mail') : R(t, '');
    var a = t.replace(/[\s{}]/g, '').toLowerCase(); if (/^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/.test(a)) { a = a.replace(/-/g, ''); return R([a.slice(0, 8), a.slice(8, 12), a.slice(12, 16), a.slice(16, 20), a.slice(20)].join('-'), 'chave aleatória'); }
    var cn = t.replace(/[\s.\-\/]/g, '').toUpperCase(); if (/^[0-9A-Z]{12}\d{2}$/.test(cn) && !/^\+/.test(t)) return R(cn, 'CNPJ', cn.slice(0, 2) + '.' + cn.slice(2, 5) + '.' + cn.slice(5, 8) + '/' + cn.slice(8, 12) + '-' + cn.slice(12));
    if (so) {
      if ((/^\+/.test(t) || d.length > 11) && /^55\d{10,11}$/.test(d)) return R('+' + d, 'celular', fCel(d.slice(2)));
      if (d.length === 10) return R('+55' + d, 'celular', fCel(d));
      if (d.length === 11) { var eCpf = cpf(d), eCel = /^[1-9]{2}9/.test(d), par = /\(/.test(t), pts = /\d{3}\.\d{3}\.\d{3}/.test(t);
        var usa = prefere === 'celular' && eCel ? 'celular' : prefere === 'CPF' && eCpf ? 'CPF' : par || !eCpf ? (eCel ? 'celular' : 'CPF') : 'CPF';
        if (!eCpf && !eCel) return R(d, '', t);
        return usa === 'celular' ? R('+55' + d, 'celular', fCel(d), eCpf && !par) : R(d, 'CPF', fCpf(d), eCel && !pts); }
    }
    return R(t.replace(/\s+/g, ''), '');
  }
  window.SL_PIX = { ler: ler };
})();
