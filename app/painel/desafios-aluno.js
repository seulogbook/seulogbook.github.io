/* Seu Logbook · desafio no app do aluno: a meta dele, com o progresso (SNAP.des). Só ele vê; não há ranking.
   Progresso = dias que o painel já contou + o que está registrado neste aparelho. */
(function () {
  'use strict';
  if (typeof montar !== 'function' || typeof LS === 'undefined') return;
  var E = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var NOME = { treinos: ['treino', 'treinos'], dieta: ['dia de dieta completa', 'dias de dieta completa'], habitos: ['dia com todos os hábitos', 'dias com todos os hábitos'] };
  var des = function () { var x = typeof SNAP !== 'undefined' && SNAP && SNAP.des; return x && NOME[x.tipo] && x.meta >= 1 && /^\d{4}-\d\d-\d\d$/.test(x.ini) && /^\d{4}-\d\d-\d\d$/.test(x.fim) && x.fim >= hojeISO() ? x : null; };
  var iso = function (dt) { return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0'); };
  function feitos(x) {
    var S = {}, h = hojeISO(); (Array.isArray(x.dias) ? x.dias : []).forEach(function (d) { if (d >= x.ini && d <= x.fim) S[d] = 1; });
    if (x.tipo === 'treinos') LS.get('evoLoc', []).forEach(function (t) { var d = String(t.data || '').slice(0, 10); if (d >= x.ini && d <= x.fim && ((t.exs || []).length || (t.cardio || []).length)) S[d] = 1; });
    else { var H = (Array.isArray(SNAP.hab) ? SNAP.hab : []).map(function (y) { return y.id; }), D = SNAP.dieta || {};
      for (var dt = new Date(x.ini + 'T12:00:00'), i = 0; i < 370; i++, dt.setDate(dt.getDate() + 1)) { var d = iso(dt); if (d > x.fim || d > h) break; var e = LS.get('dieta.' + d, null); if (!e) continue;
        if (x.tipo === 'dieta') { var t = tipoDoDia(d), tot = ((D.refs || {})[t] || []).length; if (tot > 0 && ((e.feitas || {})[t] || []).length >= tot) S[d] = 1; }
        else if (H.length && H.every(function (k) { return (e.hab || []).indexOf(k) >= 0; })) S[d] = 1; } }
    return Object.keys(S).length;
  }
  function html(x) {
    var n = feitos(x), ok = n >= x.meta, falta = Math.round((new Date(x.fim + 'T12:00:00') - new Date(hojeISO() + 'T12:00:00')) / 864e5), pc = Math.min(100, Math.round(n / x.meta * 100)), fim = x.fim.split('-').reverse().slice(0, 2).join('/');
    return '<small>Seu desafio</small><h2>' + (ok ? 'Desafio cumprido!' : x.meta + ' ' + NOME[x.tipo][x.meta === 1 ? 0 : 1] + ' até ' + fim) + '</h2><div class="dsx-b" role="img" aria-label="' + pc + '% da meta"><i style="width:' + pc + '%"></i></div><p><b>' + Math.min(n, 999) + ' de ' + x.meta + '</b><span>' + (falta === 0 ? 'Termina hoje' : falta === 1 ? 'Falta 1 dia' : 'Faltam ' + falta + ' dias') + '</span></p>' + (x.premio ? '<p class="dsx-p">Combinado: ' + E(x.premio) + '</p>' : '');
  }
  function por() {
    var pg = document.querySelector('#app .pg-t') || document.querySelector('#app .pg'), x = des(); if (!pg || !x) return;
    var c = pg.querySelector('.dsx'); if (!c) { c = document.createElement('section'); c.className = 'dsx'; c.setAttribute('aria-label', 'Seu desafio'); var ref = pg.querySelector('.hb') || pg.querySelector('#atvC'); if (ref && ref.parentElement === pg) pg.insertBefore(c, ref); else pg.appendChild(c); }
    c.innerHTML = html(x);
  }
  var seguro = function () { try { por(); } catch (e) { console.warn('desafio', e); } };
  var m0 = montar; montar = function () { var r = m0.apply(this, arguments); seguro(); return r; };
  if (typeof agendarDieta === 'function') { var a0 = agendarDieta; agendarDieta = function () { var r = a0.apply(this, arguments); seguro(); return r; }; }
  if (typeof guardarEvo === 'function') { var g0 = guardarEvo; guardarEvo = function () { var r = g0.apply(this, arguments); seguro(); return r; }; }
  var css = document.createElement('style');
  css.textContent = '.dsx{background:var(--card,#fff);border:1px solid var(--rule);border-radius:var(--r-card,16px);padding:15px 16px;margin:14px 15px 0;color:var(--ink)}.dsx small{display:block;font-size:12.5px;font-weight:600;color:var(--ink-2);margin-bottom:2px}.dsx h2{font-size:17px;font-weight:600;margin:0 0 10px;letter-spacing:-.02em}.dsx-b{height:8px;border-radius:4px;background:var(--rule);overflow:hidden}.dsx-b i{display:block;height:100%;background:var(--accent)}.dsx p{display:flex;justify-content:space-between;gap:10px;margin:8px 0 0;font-size:14px}.dsx p span,.dsx .dsx-p{color:var(--ink-2);font-size:13.5px}';
  document.head.appendChild(css);
  seguro();
})();
