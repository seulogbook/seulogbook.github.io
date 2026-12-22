/* Seu Logbook · hábitos do dia no app do aluno
   A lista vem na página do aluno (SNAP.hab, montada pelo painel em habitos.js). O bloco aparece nas abas Treino e Dieta,
   para valer em qualquer plano. O aluno marca cada hábito do dia e vê quantos dias seguidos já fez.
   A marcação vai no registro do dia (campos hab e habOn). No feedback da semana, ele vê o resumo dos 7 dias,
   e o resumo segue junto com as respostas. */
(function () {
  'use strict';
  if (typeof montar !== 'function' || typeof enfileirar !== 'function' || typeof LS === 'undefined') return;
  var E = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var lista = function () { var L = typeof SNAP !== 'undefined' && SNAP && Array.isArray(SNAP.hab) ? SNAP.hab : []; return L.filter(function (x) { return x && x.id && x.n; }).slice(0, 8); };
  var doDia = function (d) { var e = LS.get('dieta.' + d, null); return (e && e.hab) || []; };
  var iso = function (dt) { return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0'); };
  var atras = function (d0, i) { return iso(new Date(new Date(d0 + 'T12:00:00').getTime() - i * 864e5)); };
  /* dias seguidos até o dia que está sendo registrado; esse dia ainda sem marcar não quebra a sequência */
  function sequencia(id) { var s = 0, d0 = dataReg(); for (var i = 0; i < 400; i++) { if (doDia(atras(d0, i)).indexOf(id) >= 0) s++; else if (i > 0) break; } return s; }
  var semana = function () { var h = hojeISO(); return lista().map(function (x) { var n = 0; for (var i = 0; i < 7; i++) if (doDia(atras(h, i)).indexOf(x.id) >= 0) n++; return { n: x.n, ok: n }; }); };
  var enf0 = enfileirar;
  enfileirar = function (reg) { try { var L = lista(); if (reg && L.length) {
      if (reg.tipo === 'dieta') { var ids = L.map(function (x) { return x.id; }), e = LS.get('dieta.' + reg.data, null); reg.habOn = 1; reg.hab = ((e && e.hab) || []).filter(function (x) { return ids.indexOf(x) >= 0; }).slice(0, 12); }
      if (reg.tipo === 'feedback') { reg.extra = (Array.isArray(reg.extra) ? reg.extra : []).filter(function (x) { return x && x.id !== 'hab'; }); reg.extra.push({ id: 'hab', p: 'Hábitos nos últimos 7 dias:', r: semana().map(function (x) { return x.n + ' ' + x.ok + ' de 7'; }).join(' · ') }); }
    } } catch (er) {} return enf0.apply(this, arguments); };
  function marcar(id) { var d = dataReg(), e = LS.get('dieta.' + d, { feitas: {} }), s = new Set(e.hab || []); if (s.has(id)) s.delete(id); else s.add(id); e.hab = Array.from(s); LS.set('dieta.' + d, e); pintar(); agendarDieta(tipoDoDia(d), d, 1500); }
  function pintar() {
    var s = new Set(doDia(dataReg())), hoje = dataReg() === hojeISO();
    document.querySelectorAll('#app .hb').forEach(function (b) { var n = 0, I = b.querySelectorAll('.hb-i');
      I.forEach(function (i) { var k = i.querySelector('.hb-k'), on = s.has(i.dataset.id), q = sequencia(i.dataset.id), sq = i.querySelector('.hb-s'); if (on) n++;
        k.classList.toggle('on', on); k.setAttribute('aria-pressed', String(on));
        sq.textContent = q >= 2 ? q + ' dias seguidos' : q === 1 && on ? 'Primeiro dia da sequência' : ''; sq.hidden = !sq.textContent; });
      b.querySelector('.hb-c').textContent = n + ' de ' + I.length + (hoje ? ' hoje' : ''); });
    var f = document.querySelector('#app .hb-f'); if (f) f.innerHTML = resumoHTML();
  }
  function bloco() { var L = lista(), b = document.createElement('section'); b.className = 'hb'; b.setAttribute('aria-label', 'Hábitos do dia');
    b.innerHTML = '<h2><span>Hábitos do dia</span><small class="hb-c" role="status"></small></h2>' + L.map(function (x) { return '<div class="hb-i" data-id="' + E(x.id) + '"><div><b>' + E(x.n) + '</b>' + (x.obs ? '<span>' + E(x.obs) + '</span>' : '') + '<em class="hb-s" hidden></em></div><button type="button" class="hb-k" aria-pressed="false" aria-label="Fiz: ' + E(x.n) + '"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button></div>'; }).join('');
    b.onclick = function (e) { var k = e.target.closest('.hb-k'); if (k) marcar(k.parentElement.dataset.id); }; return b; }
  var resumoHTML = function () { return '<b>Seus hábitos nos últimos 7 dias</b>' + semana().map(function (x) { return '<div><span>' + E(x.n) + '</span><i><u style="width:' + Math.round(x.ok / 7 * 100) + '%"></u></i><em>' + x.ok + ' de 7</em></div>'; }).join('') + '<small>Vai junto com o seu feedback, para a equipe ver como foi a semana.</small>'; };
  function por() {
    if (!lista().length) return;
    var pt = document.querySelector('#app .pg-t'), pd = document.querySelector('#app .pg-d'), pf = document.querySelector('#app .pg-f');
    if (pt && !pt.querySelector('.hb')) { var at = pt.querySelector('#atvC'); if (at) pt.insertBefore(bloco(), at); else pt.appendChild(bloco()); }
    if (pd && !pd.querySelector('.hb')) { var an = pd.querySelector('.sn-bl, .dnota'); if (an && an.parentElement) an.parentElement.insertBefore(bloco(), an); else pd.appendChild(bloco()); }
    if (pf && !pf.querySelector('.hb-f')) { var fm = pf.querySelector('form, .fb-form, .c'), cx = document.createElement('div'); cx.className = 'hb-f'; if (fm && fm.parentElement) fm.parentElement.insertBefore(cx, fm); else pf.insertBefore(cx, pf.firstChild); }
    pintar();
  }
  var m0 = montar; montar = function () { var r = m0.apply(this, arguments); try { por(); } catch (e) { console.warn('habitos', e); } return r; };
  if (typeof pintarDieta === 'function') { var pd0 = pintarDieta; pintarDieta = function () { var r = pd0.apply(this, arguments); try { pintar(); } catch (e) {} return r; }; }
  var css = document.createElement('style');
  css.textContent = '.hb{background:var(--card,#fff);border:1px solid var(--rule);border-radius:var(--r-card,16px);padding:15px 16px;margin:14px 15px 0;color:var(--ink)}.hb h2{display:flex;align-items:baseline;justify-content:space-between;gap:10px;font-size:17px;font-weight:600;letter-spacing:-.02em;margin:0 0 4px}.hb-c{font-size:13px;font-weight:600;color:var(--ink-2);letter-spacing:0}' +
    '.hb-i{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px 0;border-top:1px solid var(--rule)}.hb-i b{display:block;font-size:15px;font-weight:600}.hb-i span,.hb-i em{display:block;font-size:13px;color:var(--ink-2);font-style:normal;line-height:1.45}.hb-i .hb-s{color:var(--ink);font-weight:600}.hb-i .hb-s[hidden]{display:none}' +
    '.hb-k{flex:none;width:44px;height:44px;margin-right:-8px;border:0;background:none;color:transparent;display:grid;place-items:center;cursor:pointer;-webkit-tap-highlight-color:transparent}.hb-k svg{box-sizing:content-box;padding:3px;border:1.5px solid var(--ink-2);border-radius:50%}.hb-k.on svg{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}' +
    '.hb-f{border:1px solid var(--rule);border-radius:var(--r-card,16px);background:var(--card,#fff);padding:14px 16px;margin:0 0 14px;color:var(--ink)}.hb-f:empty{display:none}.hb-f>b{display:block;font-size:15px;margin-bottom:8px}.hb-f>div{display:grid;grid-template-columns:minmax(0,1fr) 72px auto;align-items:center;gap:10px;padding:6px 0;font-size:14px}.hb-f i{display:block;height:6px;border-radius:3px;background:var(--rule);overflow:hidden}.hb-f u{display:block;height:100%;background:var(--accent)}.hb-f em{font-style:normal;font-weight:600;font-size:13px;white-space:nowrap}.hb-f small{display:block;margin-top:6px;font-size:12.5px;color:var(--ink-2)}';
  document.head.appendChild(css);
  try { por(); } catch (e) { console.warn('habitos', e); }
})();
