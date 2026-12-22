/* Seu Logbook · hábitos do dia no app do aluno
   O painel manda o bloco pronto dentro da aba Dieta (habitos.js). Aqui o aluno marca cada hábito do dia
   e vê quantos dias seguidos já fez. A marcação vai no registro do dia (campos hab e habOn). */
(function () {
  'use strict';
  if (typeof montarDieta !== 'function' || typeof enfileirar !== 'function' || typeof LS === 'undefined') return;
  var bloco = function () { return document.querySelector('#app .pg-d .sn-bl[data-sn="hab"]'); };
  var doDia = function (d) { var e = LS.get('dieta.' + d, null); return (e && e.hab) || []; };
  /* dias seguidos até o dia que está sendo registrado; esse dia ainda sem marcar não quebra a sequência */
  function sequencia(id) { var s = 0, d0 = dataReg(), base = new Date(d0 + 'T12:00:00'); for (var i = 0; i < 400; i++) { var d = new Date(base.getTime() - i * 864e5), iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); if (doDia(iso).indexOf(id) >= 0) s++; else if (i > 0) break; } return s; }
  var enf0 = enfileirar;
  enfileirar = function (reg) { try { if (reg && reg.tipo === 'dieta' && bloco()) { var ids = Array.prototype.map.call(bloco().querySelectorAll('.sn-i'), function (i) { return i.dataset.id; }), e = LS.get('dieta.' + reg.data, null); reg.habOn = 1; reg.hab = ((e && e.hab) || []).filter(function (x) { return ids.indexOf(x) >= 0; }).slice(0, 12); } } catch (er) {} return enf0.apply(this, arguments); };
  function marcar(id) { var d = dataReg(), e = LS.get('dieta.' + d, { feitas: {} }), s = new Set(e.hab || []); if (s.has(id)) s.delete(id); else s.add(id); e.hab = Array.from(s); LS.set('dieta.' + d, e); pintar(); agendarDieta(tipoDoDia(d), d, 1500); }
  function pintar() {
    var b = bloco(); if (!b) return; var s = new Set(doDia(dataReg())), n = 0, I = b.querySelectorAll('.sn-i');
    I.forEach(function (i) { var k = i.querySelector('.sn-ck'), on = s.has(i.dataset.id), q = sequencia(i.dataset.id), sq = i.querySelector('.hb-s'); if (on) n++; if (!k) return;
      k.classList.toggle('on', on); k.setAttribute('aria-pressed', String(on)); i.classList.toggle('on', on);
      sq.textContent = q >= 2 ? q + ' dias seguidos' : q === 1 && on ? 'Primeiro dia da sequência' : ''; sq.hidden = !sq.textContent; });
    var c = b.querySelector('.hb-c'); if (c) c.textContent = n + ' de ' + I.length + (dataReg() === hojeISO() ? ' hoje' : '');
  }
  function montar() {
    var b = bloco(); if (!b) return; if (b.dataset.ok) return pintar(); b.dataset.ok = '1';
    var t = b.querySelector('.sn-t'); if (t) { var c = document.createElement('small'); c.className = 'hb-c'; c.setAttribute('role', 'status'); t.appendChild(c); }
    b.querySelectorAll('.sn-i').forEach(function (i) {
      var sq = document.createElement('em'); sq.className = 'hb-s'; sq.hidden = true; i.querySelector('div').appendChild(sq);
      var k = document.createElement('button'); k.type = 'button'; k.className = 'sn-ck'; k.setAttribute('aria-label', 'Fiz: ' + i.querySelector('b').textContent); k.setAttribute('aria-pressed', 'false');
      k.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
      k.onclick = function () { marcar(i.dataset.id); }; i.appendChild(k); });
    pintar();
  }
  var md0 = montarDieta; montarDieta = function () { var r = md0.apply(this, arguments); try { montar(); } catch (e) { console.warn('habitos', e); } return r; };
  var pd0 = pintarDieta; pintarDieta = function () { var r = pd0.apply(this, arguments); try { pintar(); } catch (e) {} return r; };
  var css = document.createElement('style'); css.textContent = '.hb-c{float:right;font-size:13px;font-weight:600;color:var(--ink-2);letter-spacing:0;margin-top:3px}.sn-i .hb-s{color:var(--ink);font-weight:600}.sn-i .hb-s[hidden]{display:none}';
  document.head.appendChild(css);
  try { montar(); } catch (e) { console.warn('habitos', e); }
})();
