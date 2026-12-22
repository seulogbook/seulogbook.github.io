/* Seu Logbook · suplementos do dia e lista de compras no app do aluno
   O painel manda os dois blocos prontos dentro da aba Dieta (nutri.js, paraAluno). Aqui entram os botões:
   marcar o suplemento tomado (vai no registro do dia) e riscar, multiplicar e mandar a lista. */
(function () {
  'use strict';
  if (typeof montarDieta !== 'function' || typeof pintarDieta !== 'function') return;
  var bloco = function (t) { return document.querySelector('#app .pg-d .sn-bl[data-sn="' + t + '"]'); };
  function marcar(id) {
    var d = dataReg(), e = LS.get('dieta.' + d, { feitas: {} }), s = new Set(e.sup || []); if (s.has(id)) s.delete(id); else s.add(id);
    e.sup = Array.from(s); LS.set('dieta.' + d, e); pintar(); agendarDieta(tipoDoDia(d), d, 1500);
  }
  function pintar() {
    var b = bloco('supl'); if (!b) return; var e = LS.get('dieta.' + dataReg(), { feitas: {} }), s = new Set(e.sup || []);
    b.querySelectorAll('.sn-i').forEach(function (i) { var k = i.querySelector('.sn-ck'), on = s.has(i.dataset.id); if (!k) return; k.classList.toggle('on', on); k.setAttribute('aria-pressed', String(on)); i.classList.toggle('on', on); });
  }
  function suplementos() {
    var b = bloco('supl'); if (!b || b.dataset.ok) return; b.dataset.ok = '1';
    b.querySelectorAll('.sn-i').forEach(function (i) {
      var k = document.createElement('button'); k.type = 'button'; k.className = 'sn-ck'; k.setAttribute('aria-label', 'Tomei ' + i.querySelector('b').textContent); k.setAttribute('aria-pressed', 'false');
      k.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
      k.onclick = function () { marcar(i.dataset.id); }; i.appendChild(k); });
    pintar();
  }
  var nf = function (v, c) { return (+v).toLocaleString('pt-BR', { maximumFractionDigits: c || 0 }); };
  var peso = function (g, l) { return g >= 1000 ? nf(Math.ceil(g / 100) / 10, 1) + (l ? ' L' : ' kg') : nf(g < 50 ? Math.ceil(g / 5) * 5 : Math.ceil(g / 50) * 50) + (l ? ' ml' : ' g'); };
  var qtd = function (i, f) { var u = +i.dataset.u * f, g = +i.dataset.g * f, l = i.dataset.l === '1'; if (u) { u = Math.ceil(u - .05); return u + (u === 1 ? ' unidade' : ' unidades') + (g ? ' (' + peso(g, l) + ')' : ''); } return peso(g, l); };
  var reais = function (v) { var p = v >= 300 ? 10 : v >= 40 ? 5 : 1; return 'R$ ' + Math.max(1, Math.round(v / p) * p).toLocaleString('pt-BR'); };
  function compras() {
    var b = bloco('compras'); if (!b || b.dataset.ok) return; b.dataset.ok = '1';
    var st = LS.get('compras', null) || { n: 7, ok: [] }; if ([7, 15, 30].indexOf(st.n) < 0) st.n = 7; st.ok = st.ok || [];
    var cb = b.querySelector('.sn-cb'), top = document.createElement('div'); top.className = 'sn-ct';
    top.innerHTML = '<div class="sn-cs" role="group" aria-label="Para quantos dias">' + [7, 15, 30].map(function (n) { return '<button type="button" data-n="' + n + '">' + n + ' dias</button>'; }).join('') + '</div>';
    var pe = document.createElement('div'); pe.className = 'sn-cp'; pe.innerHTML = '<button type="button" data-a="env">Mandar a lista</button><button type="button" data-a="limpa">Desmarcar tudo</button>';
    cb.insertBefore(top, cb.firstChild); cb.appendChild(pe);
    var salva = function () { LS.set('compras', st); };
    var pinta = function () {
      top.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(+x.dataset.n === st.n)); });
      b.querySelector('summary small').textContent = 'para ' + st.n + ' dias';
      var gs = cb.querySelector('.sn-gs'), falta = 0, risc = false;
      cb.querySelectorAll('input[data-c]').forEach(function (i) { i.checked = st.ok.indexOf(i.dataset.c) >= 0; i.parentElement.querySelector('b').textContent = qtd(i, st.n / 7); if (i.checked) risc = true; else falta += (+i.dataset.r || 0) * st.n / 7; });
      if (gs) { var t = +gs.dataset.t * st.n / 7, em = gs.querySelector('em'); b.querySelector('summary small').textContent += ' · cerca de ' + reais(t); if (!em) { em = document.createElement('em'); em.setAttribute('role', 'status'); gs.appendChild(em); } em.textContent = risc ? (falta > .5 ? 'Falta comprar cerca de ' + reais(falta) + ' para ' + st.n + ' dias.' : 'Tudo comprado para ' + st.n + ' dias.') : ''; em.hidden = !risc; } };
    top.onclick = function (e) { var x = e.target.closest('[data-n]'); if (!x) return; st.n = +x.dataset.n; salva(); pinta(); };
    cb.addEventListener('change', function (e) { var i = e.target; if (!i.matches('input[data-c]')) return; st.ok = st.ok.filter(function (k) { return k !== i.dataset.c; }); if (i.checked) st.ok.push(i.dataset.c); salva(); pinta(); });
    pe.onclick = function (e) {
      var x = e.target.closest('[data-a]'); if (!x) return; if (x.dataset.a === 'limpa') { st.ok = []; salva(); return pinta(); }
      var t = 'Lista de compras, ' + st.n + ' dias\n', f = false; cb.childNodes.forEach(function (n) { if (n.nodeName === 'H3') t += '\n' + n.textContent + '\n'; else if (n.classList && n.classList.contains('sn-c') && !n.querySelector('input').checked) { t += '• ' + n.querySelector('span').textContent + ': ' + n.querySelector('b').textContent + '\n'; f = true; } });
      var g2 = cb.querySelector('.sn-gs'); if (g2) t += '\nGasto médio estimado da lista completa: ' + reais(+g2.dataset.t * st.n / 7) + '\n';
      if (!f) return aviso('Tudo da lista já está riscado');
      var copia = function () { (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { aviso('Lista copiada'); }).catch(function () { aviso('Não deu para copiar neste aparelho'); }); };
      if (navigator.share) navigator.share({ title: 'Lista de compras', text: t }).catch(function (er) { if (er && er.name !== 'AbortError') copia(); }); else copia(); };
    pinta();
  }
  var md0 = montarDieta; montarDieta = function () { var r = md0.apply(this, arguments); try { suplementos(); compras(); } catch (e) { console.warn('nutri', e); } return r; };
  var pd0 = pintarDieta; pintarDieta = function () { var r = pd0.apply(this, arguments); try { pintar(); } catch (e) {} return r; };
  var css = document.createElement('style'); css.textContent = '.sn-ck{flex:none;width:44px;height:44px;margin-right:-8px;border:0;background:none;color:transparent;display:grid;place-items:center;cursor:pointer;-webkit-tap-highlight-color:transparent}.sn-ck svg{box-sizing:content-box;padding:3px;border:1.5px solid var(--ink-3);border-radius:50%}.sn-ck.on svg{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}' +
    '.sn-ct{padding:8px 0 0}.sn-cs{display:flex;gap:6px}.sn-cs button,.sn-cp button{flex:1;min-height:44px;border:1px solid var(--rule);border-radius:999px;background:transparent;color:var(--ink);font:inherit;font-size:13.5px;font-weight:600;cursor:pointer}.sn-cs button[aria-pressed="true"]{background:var(--ink);border-color:var(--ink);color:var(--on-ink)}.sn-cp{display:flex;gap:8px;margin-top:12px}.sn-cp button:first-child{background:var(--ink);border-color:var(--ink);color:var(--on-ink)}';
  document.head.appendChild(css);
  /* a página pode já estar montada quando este arquivo carrega */
  try { suplementos(); compras(); } catch (e) { console.warn('nutri', e); }
})();
