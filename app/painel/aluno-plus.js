/* AnabTech · página do aluno · exercícios em lista, tipo do treino, progressão do dia, cargas do método e testes (2.21)
   Carregado antes do script principal do aluno.html, que chama APLUS.* nos pontos certos.
   Usa as funções da página (SNAP, LS, histDe, kgTxt...) só na hora de rodar. */
(function (G) {
'use strict';
const A = {};
const CK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const perDe = () => (SNAP && SNAP.per) || null;
/* tipo do treino deste dia (base, choque ou regenerativo), se o treinador programou */
A.tipo = k => { try { const p = perDe(); return p && p.tipos ? PER.tipoDoDia(p, SNAP.meso, k, dataReg()) : null; } catch (e) { return null; } };
const muda = tp => !!(tp && (tp.s !== 100 || tp.c !== 100));
/* séries do dia: o tipo do treino aumenta ou reduz as séries normais (técnicas com blocos ficam como estão) */
A.series = (x, k) => { const n = Math.max(1, parseInt(x.series, 10) || 1), tp = A.tipo(k); return muda(tp) ? PER.seriesTipo(n, tp) : n; };
function nSessoes(k, ini) { const d = dataReg(), V = new Set(); (SNAP.treinosFeitos || []).concat(LS.get('feitos', [])).forEach(t => { if (t.dia === k && t.data < d && (!ini || t.data >= ini)) V.add(t.data); }); return V.size; }

/* ---------- cada exercício: meta do dia e cargas ---------- */
A.ex = (art, div, x, k, h, i, r0) => {
  try {
    const tp = A.tipo(k), p = perDe(), rot = Array.isArray(x.rot) && x.rot.length, n0 = Math.max(1, parseInt(x.series, 10) || 1), rows = [...div.querySelectorAll('.lg-r')];
    const setKg = (r, v) => { const kg = r.querySelector('.kg'); if (!kg || !(v > 0)) return; kg.dataset.u = kgTxt(v); kg.placeholder = kgTxt(v) + ' kg'; };
    let nota = '';
    /* 1. método com % da carga máxima: carga de cada série pela máxima estimada do último treino */
    const S = h ? h.sets.filter(z => numBR(z.kg) > 0 && parseInt(z.reps, 10) > 0 && serieNum(z)) : [], best = S.length ? Math.max(...S.map(z => MET.rm(z.kg, z.reps) || 0)) : 0;
    let porMetodo = false;
    if (Array.isArray(x.pcs) && x.pcs.length && best > 0) { porMetodo = true;
      const C = rows.map((r, j) => { const rt = r.dataset.rot || String(j + 1), dm = /^Drop (\d)/.exec(rt) || (rt === 'Drop' ? [0, 1] : null); const pc = dm && x.pcd ? x.pcd[+dm[1] - 1] : /^\d+$/.test(rt) || /^(Bloco|C\d)/.test(rt) ? MET.pctSerie(x, /^\d+$/.test(rt) ? +rt - 1 : 0) : null; return pc ? PER.arredKg(best * pc / 100, x.eq) : 0; });
      rows.forEach((r, j) => setKg(r, C[j]));
      /* repetições de cada série: as do método, não as da última vez */
      if (Array.isArray(x.sr) && x.sr.length) rows.forEach(r => { const rt = r.dataset.rot || ''; if (!/^\d+$/.test(rt)) return; const v = String(x.sr[Math.min(+rt - 1, x.sr.length - 1)] || ''), rp = r.querySelector('.rp'); if (!v) return; rp.placeholder = v + ' reps'; rp.dataset.u = /^\d+$/.test(v) ? v : ''; });
      const pc = art.querySelector('.como-pc'); if (pc) { const U = C.filter(Boolean); pc.innerHTML = `<b>Carga de referência para hoje</b>${[...new Set(U.map(kgTxt))].length === 1 ? esc(kgTxt(U[0])) + ' kg' : esc(rows.map((r, j) => C[j] ? `${/^\d+$/.test(r.dataset.rot || '') ? 'S' + r.dataset.rot : r.dataset.rot}: ${kgTxt(C[j])} kg` : '').filter(Boolean).join(' · '))}. Calculada pela sua carga máxima estimada (${esc(kgTxt(Math.round(best)))} kg), a partir do treino de ${esc(dataBR(h.data))}. Ajuste para o peso que existir na sua academia.`; }
      const dc = div.querySelector('.lg-dica'); if (dc) dc.remove(); }
    /* 2. progressão definida pelo treinador (carga, repetições ou alternado) */
    else if (p && p.prog && h && !rot && !(tp && tp.k === 'reg')) { const mp = PER.metaProg(p.prog, h, nSessoes(k, p.prog.ini), x.eq, faixaDe(x));
      if (mp) { let dc = div.querySelector('.lg-dica'); if (!dc) { dc = document.createElement('p'); dc.className = 'lg-dica'; div.querySelector('.lg-h').insertAdjacentElement('afterend', dc); } dc.innerHTML = mp.txt;
        rows.forEach(r => { if (!/^\d+$/.test(r.dataset.rot || '')) return; const kg = r.querySelector('.kg'), rp = r.querySelector('.rp'); if (mp.modo === 'carga') { setKg(r, mp.kg); rp.dataset.u = ''; } else { if (mp.kg) setKg(r, mp.kg); rp.dataset.u = String(mp.reps); rp.placeholder = mp.reps + ' reps'; } }); } }
    /* 3. tipo do treino: mesma sessão com outro volume e outra carga */
    if (muda(tp)) { const n1 = rot ? 0 : PER.seriesTipo(n0, tp);
      if (tp.c !== 100) rows.forEach(r => { const kg = r.querySelector('.kg'), u = numBR(kg.dataset.u); if (u > 0) setKg(r, PER.cargaTipo(u, tp, x.eq)); });
      const u0 = rows.length ? numBR(rows[0].querySelector('.kg').dataset.u) : 0;
      nota = `Hoje é treino <b>${esc(tp.n.toLowerCase())}</b>${n1 && n1 !== n0 ? `: <b>${n1} ${n1 === 1 ? 'série' : 'séries'}</b> em vez de ${n0}` : ''}${tp.c !== 100 ? `${n1 && n1 !== n0 ? ',' : ':'} carga ${tp.c > 100 ? 'um pouco maior' : 'mais leve'}${u0 > 0 ? ` (cerca de <b>${esc(kgTxt(u0))} kg</b>)` : ''}` : ''}${tp.rir ? `, sobrando ${esc(tp.rir)} repetições` : ''}.`;
      if (n1 && n1 < n0) art.querySelectorAll('.ex-tb tbody tr:not(.aq)').forEach((tr, j) => { if (j >= n1) tr.style.opacity = '.35'; });
      if (tp.k === 'reg') { const dc = div.querySelector('.lg-dica'); if (dc && !porMetodo) dc.remove(); } }
    if (nota) { const pn = document.createElement('p'); pn.className = 'ap-hoje'; pn.innerHTML = nota; div.querySelector('.lg-h').insertAdjacentElement('afterend', pn); }
    /* cabeçalho do modo lista: nome + check de exercício feito */
    const hd = document.createElement('div'); hd.className = 'ap-hd';
    const num = (art.querySelector('.ex-n') || {}).textContent || String(i + 1), fx = String(x.faixa || x.rp || ''), ns = rows.length;
    const ult = h ? Math.max(0, ...h.sets.map(z => numBR(z.kg) || 0)) : 0;
    hd.innerHTML = `<button type="button" class="ap-nm" aria-expanded="false"><i>${esc(num)}</i><span><b>${esc(x.n)}</b><em>${esc([`${ns} ${ns === 1 ? 'série' : 'séries'}${fx ? ' × ' + fx : ''}`, ult ? 'última: ' + kgTxt(ult) + ' kg' : ''].filter(Boolean).join(' · '))}</em></span></button><button type="button" class="ap-ck" aria-pressed="false" aria-label="Marcar ${esc(x.n)} como feito">${CK}</button>`;
    art.insertAdjacentElement('afterbegin', hd);
    const pinta = () => { const R = [...div.querySelectorAll('.lg-r')], fim = div.dataset.fim === '1' || (R.length > 0 && R.every(r => r.classList.contains('ok'))); art.classList.toggle('ap-fim', fim); hd.querySelector('.ap-ck').setAttribute('aria-pressed', String(fim)); };
    if (r0 && r0.fim) div.dataset.fim = '1';
    pinta();
    hd.querySelector('.ap-nm').onclick = () => { const ab = art.classList.toggle('ap-ab'); hd.querySelector('.ap-nm').setAttribute('aria-expanded', String(ab)); };
    hd.querySelector('.ap-ck').onclick = () => {
      if (art.classList.contains('ap-fim')) { delete div.dataset.fim; div.querySelectorAll('.lg-r.ok').forEach(r => { if (r.dataset.auto) { r.classList.remove('ok'); r.querySelector('.lg-ok').setAttribute('aria-pressed', 'false'); delete r.dataset.auto; } }); }
      else { div.dataset.fim = '1'; marcarInicio(k);
        /* marca as séries com o que o app já sabe (meta do dia ou última vez); o que não tiver repetição fica em branco */
        div.querySelectorAll('.lg-r:not(.ok)').forEach(r => { const kg = r.querySelector('.kg'), rp = r.querySelector('.rp'); if (!kg.value.trim() && kg.dataset.u) kg.value = kg.dataset.u; if (!rp.value.trim() && rp.dataset.u) rp.value = rp.dataset.u; if (rp.value.trim()) { r.classList.add('ok'); r.dataset.auto = '1'; r.querySelector('.lg-ok').setAttribute('aria-pressed', 'true'); } });
        art.classList.add('feito'); art.classList.remove('ap-ab'); }
      salvarRascunho(k); pinta(); try { pintarProg(k); } catch (e) {} };
    div.addEventListener('click', ev => { if (ev.target.closest('.lg-ok')) setTimeout(pinta, 0); });
  } catch (e) { /* o treino continua funcionando sem os extras */ }
};

/* ---------- cada sessão: aviso do tipo do treino e escolha lista ou completo ---------- */
A.vista = () => (LS.get('exVista', 'lista') === 'cheio' ? 'cheio' : 'lista');
function aplicarVista() { const v = A.vista(); document.querySelectorAll('.sess').forEach(s => s.classList.toggle('ap-lista', v === 'lista')); document.querySelectorAll('.ap-seg button').forEach(b => b.classList.toggle('on', b.dataset.v === v)); }
A.sess = (sess, k) => {
  try {
    const head = sess.querySelector('section.head'), tp = A.tipo(k); if (!head) return;
    if (sess.querySelector('article.ex')) head.insertAdjacentHTML('afterend', `<div class="ap-vista"><span>Como ver os exercícios</span><div class="ap-seg" role="group" aria-label="Como ver os exercícios"><button type="button" data-v="lista">Lista</button><button type="button" data-v="cheio">Completo</button></div></div>`);
    if (muda(tp) && sess.querySelector('article.ex')) head.insertAdjacentHTML('afterend', `<div class="ap-tipo t-${tp.k}"><span>${tp.por === 'dia' ? 'Treino de hoje' : 'Semana do bloco' + (tp.mn ? ' · ' + esc(tp.mn.toLowerCase()) : '')}</span><b>Treino ${esc(tp.n.toLowerCase())}</b><p>É o mesmo treino, com ${esc(PER.oQueMuda(tp))}${tp.rir ? `. Termine as séries sobrando <b>${esc(tp.rir)}</b> repetições` : ''}. ${tp.k === 'reg' ? 'A ideia é recuperar: saia do treino melhor do que entrou.' : tp.k === 'choque' ? 'É para ser mais puxado mesmo. Capriche no aquecimento.' : ''} As séries e as cargas abaixo já estão ajustadas.</p></div>`);
    sess.querySelectorAll('.ap-seg button').forEach(b => { b.onclick = () => { LS.set('exVista', b.dataset.v); aplicarVista(); if (b.dataset.v === 'lista') aviso('Toque no nome para abrir o exercício. O ✓ marca como feito.', 2600); }; });
  } catch (e) {}
};
/* ---------- depois de montar o treino: lista, macrociclo no cartão da fase e teste pendente ---------- */
A.treino = app => {
  try {
    aplicarVista();
    const p = perDe(), fz = app.querySelector('.fzb');
    if (p && Array.isArray(p.macro) && p.macro.length > 1 && fz) { const hoje = hojeISO(), i = p.macro.findIndex(b => hoje >= b.ini && hoje < PER.somaDias(b.ini, b.sem * 7));
      if (i >= 0) fz.insertAdjacentHTML('beforeend', `<div class="ap-macro">${p.macro.map((b, j) => `<i class="${j < i ? 'ok' : j === i ? 'at' : ''}" style="--w:${b.sem}"></i>`).join('')}</div><p class="ap-mtx">Bloco ${i + 1} de ${p.macro.length} do seu plano${p.macro[i].n ? ': ' + esc(p.macro[i].n) : ''}${p.macro[i + 1] ? ` · depois vem ${esc(p.macro[i + 1].n || 'o próximo bloco')}, em ${esc(dataBR(p.macro[i + 1].ini))}` : ''}</p>`); }
    const pend = A.testePend(); const pt = app.querySelector('.pg-t');
    if (pend && pt) { const ola = pt.querySelector('.ola'); (ola || pt.firstElementChild).insertAdjacentHTML(ola ? 'afterend' : 'beforebegin', `<div class="ap-pend" id="apPend"><b>Falta o seu teste cardiorrespiratório</b><p>Você deixou para depois na anamnese. Leva de 5 a 15 minutos e mostra à equipe como está o seu condicionamento: ${esc(pend.map(k => CARDIO.TESTES[k].curto).join(' ou '))}.</p><button type="button" class="bt" id="apPendBt">Ver como fazer</button></div>`);
      document.getElementById('apPendBt').onclick = () => { const r = document.getElementById('tb-e'); if (r) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); } setTimeout(() => { const c = document.querySelector(`.ts[data-t="${pend[0]}"]`); if (c) { const d = c.querySelector('details'); if (d) d.open = true; c.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }, 350); }; }
  } catch (e) {}
};

/* ---------- testes cardiorrespiratórios: banco e Fox (o Cooper já existia) ---------- */
A.testePend = () => { const F = SNAP.fc || {}; if (!Array.isArray(F.pend) || !F.pend.length) return null; const T = testesTodos(), desde = F.pendEm || ''; const P = F.pend.filter(k => CARDIO.TESTES[k]); if (!P.length || T.some(t => CARDIO.TESTES[t.tipo] && t.data >= desde)) return null; return P; };
A.formTeste = k => { const t = CARDIO.TESTES[k]; if (!t) return ''; return `${CARDIO.passosHTML(k)}${CARDIO.guiaFC()}<p class="ts-av">${esc(CARDIO.SEGURANCA)}</p><div class="ts-g">${t.campos.map(([id, lb, ph]) => `<label>${lb}<input data-f="${id}" inputmode="numeric" placeholder="${ph}"></label>`).join('')}</div>`; };
A.calcTeste = (k, g) => { const F = SNAP.fc || {}, r = CARDIO.calcular(k, { fc: g('fc'), m: g('m') }, { sexo: F.sexo, peso: F.peso }); if (r.erro) return /sexo|peso/.test(r.erro) ? r.erro.replace(/\.$/, '') + ': avise a equipe para completar a sua ficha.' : r.erro; return r; };
/* a tabela de classificação logo depois do resultado (Cooper, banco, Fox e caminhada de 1,6 km) */
A.tabela = v => { const F = SNAP.fc || {}; return v && v.vo2 > 0 ? CARDIO.tabelaHTML(v.vo2, F.sexo, F.idade) : ''; };
A.classe = v => { const F = SNAP.fc || {}, c = v && v.vo2 > 0 ? CARDIO.classificar(v.vo2, F.sexo, F.idade) : null; return c ? c.n : ''; };
G.APLUS = A;
})(window);
