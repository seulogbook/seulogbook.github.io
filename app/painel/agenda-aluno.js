/* Seu Logbook · agenda no app do aluno: o próximo encontro marcado pelo profissional (SNAP.ag), com botão para o calendário do celular */
(function () {
  'use strict';
  if (typeof montar !== 'function' || typeof LS === 'undefined') return;
  var E = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var lista = function () { var h = hojeISO(), L = typeof SNAP !== 'undefined' && SNAP && Array.isArray(SNAP.ag) ? SNAP.ag : []; return L.filter(function (x) { return x && /^\d{4}-\d\d-\d\d$/.test(x.d) && x.d >= h; }).slice(0, 6); };
  var quando = function (x) { var h = hojeISO(), n = Math.round((new Date(x.d + 'T12:00:00') - new Date(h + 'T12:00:00')) / 864e5), t = new Date(x.d + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
    return (n === 0 ? 'Hoje' : n === 1 ? 'Amanhã' : t.charAt(0).toUpperCase() + t.slice(1)) + (x.h ? ', às ' + x.h : ''); };
  var link = function (t) { return /^https:\/\/[^\s"'<>]+$/.test(t) ? '<a href="' + E(t) + '" target="_blank" rel="noopener">Abrir o link</a>' : E(t); };
  function ics(x) {
    var z = function (s) { return String(s || '').replace(/[\\;,]/g, '\\$&').replace(/\n/g, ' '); }, d = x.d.replace(/-/g, ''), quem = (typeof marcaAl === 'function' && marcaAl()) || '', L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Seu Logbook//PT', 'BEGIN:VEVENT', 'UID:' + x.id + '@seulogbook', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, '')];
    if (x.h) { var hm = x.h.replace(':', ''), f = new Date(x.d + 'T' + x.h + ':00'); f.setHours(f.getHours() + 1); var p = function (n) { return String(n).padStart(2, '0'); };
      L.push('DTSTART:' + d + 'T' + hm + '00', 'DTEND:' + f.getFullYear() + p(f.getMonth() + 1) + p(f.getDate()) + 'T' + p(f.getHours()) + p(f.getMinutes()) + '00'); }
    else { var g = new Date(x.d + 'T12:00:00'); g.setDate(g.getDate() + 1); L.push('DTSTART;VALUE=DATE:' + d, 'DTEND;VALUE=DATE:' + g.toISOString().slice(0, 10).replace(/-/g, '')); }
    L.push('SUMMARY:' + z(x.tipo + (quem ? ' · ' + quem : '')), x.local ? 'LOCATION:' + z(x.local) : '', x.obs ? 'DESCRIPTION:' + z(x.obs) : '', 'BEGIN:VALARM', 'TRIGGER:-PT2H', 'ACTION:DISPLAY', 'DESCRIPTION:' + z(x.tipo), 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR');
    return L.filter(Boolean).join('\r\n');
  }
  async function salvar(x) { var txt = ics(x), nome = 'encontro-' + x.d + '.ics';
    try { var f = new File([txt], nome, { type: 'text/calendar' }); if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: x.tipo }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    var u = URL.createObjectURL(new Blob([txt], { type: 'text/calendar' })), a = document.createElement('a'); a.href = u; a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
    if (typeof aviso === 'function') aviso('Abra o arquivo baixado para pôr no calendário'); }
  function por() {
    var pg = document.querySelector('#app .pg-t') || document.querySelector('#app .pg'); if (!pg || pg.querySelector('.agx')) return; var L = lista(); if (!L.length) return;
    var x = L[0], c = document.createElement('section'); c.className = 'agx'; c.setAttribute('aria-label', 'Agenda');
    c.innerHTML = '<small>Marcado com você</small><h2>' + E(x.tipo) + '</h2><p><b>' + E(quando(x)) + '</b>' + (x.local ? '<span>' + link(x.local) + '</span>' : '') + (x.obs ? '<span>' + E(x.obs) + '</span>' : '') + '</p><button type="button">Pôr no calendário</button>' +
      (L.length > 1 ? '<ul>' + L.slice(1).map(function (y) { return '<li>' + E(y.tipo) + ' · ' + E(quando(y)) + '</li>'; }).join('') + '</ul>' : '');
    c.querySelector('button').onclick = function () { salvar(x); };
    var ref = pg.querySelector('.bvx'); if (ref) ref.after(c); else pg.insertBefore(c, pg.firstChild);
  }
  var m0 = montar; montar = function () { var r = m0.apply(this, arguments); try { por(); } catch (e) { console.warn('agenda', e); } return r; };
  var css = document.createElement('style');
  css.textContent = '.agx{background:var(--card,#fff);border:1px solid var(--rule);border-radius:var(--r-card,16px);padding:15px 16px;margin:14px 15px 0;color:var(--ink)}.agx small{display:block;font-size:12.5px;font-weight:600;color:var(--ink-2);margin-bottom:2px}.agx h2{font-size:17px;font-weight:600;margin:0 0 6px;letter-spacing:-.02em}.agx p{margin:0 0 12px;font-size:14.5px;line-height:1.5}.agx p b{display:block;font-size:15px}.agx p span{display:block;color:var(--ink-2)}.agx a{color:var(--ink);font-weight:600;text-decoration:underline}.agx button{min-height:44px;padding:0 18px;border-radius:12px;border:1px solid var(--ink-2);background:transparent;color:var(--ink);font:inherit;font-size:14.5px;font-weight:600;cursor:pointer}.agx ul{list-style:none;margin:12px 0 0;padding:10px 0 0;border-top:1px solid var(--rule);font-size:13.5px;color:var(--ink-2);display:grid;gap:4px}';
  document.head.appendChild(css);
  try { por(); } catch (e) {}
  window.SL_AGENDA_AL = { ics: ics };
})();
