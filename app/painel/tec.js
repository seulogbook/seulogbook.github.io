/* AnabTech · técnicas de treino
   Prescrição (linhas da tabela, séries válidas), tempo da sessão, calculadora de técnicas e o passo a passo
   que aparece em cada exercício. Usado pelo app do treinador (index.html) e pela página do aluno (aluno.html):
   a mesma conta nos dois lados. */
(function (G) {
'use strict';
const num = v => { const x = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(x) ? x : NaN; };
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const fmt = (n, d = 1) => isFinite(n) ? (Math.round(n * 10 ** d) / 10 ** d).toLocaleString('pt-BR', { maximumFractionDigits: d }) : '–';
const clone = o => JSON.parse(JSON.stringify(o));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const plur = (n, s, p) => `${n} ${n === 1 ? s : (p || s + 's')}`;
function parseRest(s) {
  s = norm(s); if (!s) return 90;
  const m = s.match(/(\d+(?:[.,]\d+)?)(?:\s*[–-]\s*(\d+(?:[.,]\d+)?))?\s*(min|s)?(?:\s*(\d+)\s*s)?/);
  if (!m) return 90;
  let a = num(m[1]), b = m[2] ? num(m[2]) : a; let v = (a + b) / 2;
  if (m[3] === 's' && !/min/.test(s)) return v;
  return v * 60 + (m[4] ? num(m[4]) : 0);
}
function fmtLabel(x) {
  const s = Math.max(1, Math.round(num(x.series) || 1));
  if (x.fmt === 'cluster') { const c = x.cl || {}; return `${s > 1 ? s + '× ' : ''}Cluster ${c.b || 6}×${c.r || 4}`; }
  const base = `${s} ${s === 1 ? 'série' : 'séries'}`;
  return x.fmt === 'backoff' ? `${s} + backoff` : x.fmt === 'drop' ? `${base} + drop-set` : x.fmt === 'restpause' ? `${base} + rest-pause` : base;
}
/* linhas de anotação na página do aluno: uma por série válida, por bloco do cluster e pela série extra da técnica */
function rotulosSeries(x) {
  const s = Math.max(1, Math.min(10, parseInt(x.series, 10) || 1));
  if (x.fmt === 'cluster') { const c = x.cl || {}, b = Math.max(1, Math.min(10, parseInt(c.b, 10) || 6)), L = [];
    for (let i = 1; i <= s; i++) for (let j = 1; j <= b; j++) L.push(s > 1 ? `C${i}·B${j}` : `Bloco ${j}`);
    return L.slice(0, 20); }
  const L = Array.from({ length: s }, (_, i) => String(i + 1));
  if (x.fmt === 'backoff') L.push('Backoff');
  else if (x.fmt === 'drop') { const k = nDrops(x); for (let i = 1; i <= k; i++) L.push(k > 1 ? `Drop ${i}` : 'Drop'); }
  else if (x.fmt === 'restpause') for (let i = 1; i <= nMinis(x); i++) L.push(`Mini ${i}`);
  return L;
}
/* séries válidas com reps, RIR e descanso próprios (x.sv), ou todas iguais à prescrição do exercício */
function svDe(x, i) { const v = (x.sv && x.fmt !== 'cluster' && x.sv[i]) || {}; return { r: v.r || x.reps, rir: v.rir != null && v.rir !== '' ? v.rir : x.rir, d: v.d || x.desc }; }
function svFaixa(x) { if (!x.sv || x.fmt === 'cluster') return x.reps; const N = x.sv.flatMap(v => String(v.r || x.reps || '').match(/\d+/g) || []).map(Number); return N.length ? (Math.min(...N) === Math.max(...N) ? String(N[0]) : Math.min(...N) + '–' + Math.max(...N)) : x.reps; }
const nDrops = x => Math.max(1, Math.min(4, Math.round(num(x.drk) || 1)));
const nMinis = x => Math.max(1, Math.min(8, Math.round(num(x.rpk) || 2)));
/* séries válidas: cluster = 2 por cluster; backoff +1; cada queda do drop-set +1; rest-pause +1 a cada 2 mini-séries.
   "Equivale a" (x.eqS), quando definido pela calculadora ou à mão, manda. */
function seriesValidas(x) {
  const s = Math.max(0, Math.round(num(x.series) || 0));
  if (['cluster', 'drop', 'restpause'].includes(x.fmt) && num(x.eqS) > 0) return Math.round(num(x.eqS));
  return x.fmt === 'cluster' ? s * 2 : x.fmt === 'backoff' ? s + 1 : x.fmt === 'drop' ? s + nDrops(x) : x.fmt === 'restpause' ? s + Math.max(1, Math.round(nMinis(x) / 2)) : s;
}
function rirTxt(r) { return !r ? '' : r === 'Falha' ? 'Até a falha' : `RIR ${r}`; }
/* método da biblioteca (metodos.js): % da carga máxima de cada série, quando o método define */
const pcDe = (x, i) => (x.pcs && G.MET ? G.MET.pctSerie(x, i) : null);
const PAUSA_BO = '30–40 s', PAUSA_DROP = '10 s', PAUSA_MINI = '15–20 s';
function pausaTec(x) { return x.fmt === 'backoff' ? String(x.bop || PAUSA_BO) : x.fmt === 'drop' ? PAUSA_DROP : x.fmt === 'restpause' ? String(x.rpp || PAUSA_MINI) : ''; }
function linhasPresc(x, rir = true) {
  const L = [], pt = pausaTec(x);
  (x.aq || []).forEach((s, i) => L.push({ t: (x.aq.length > 1 ? `Aquec. ${i + 1}` : 'Aquec.'), r: s.r, c: s.c !== '' && s.c != null ? s.c + '%' : '', d: s.d, aq: true }));
  (x.fd || []).forEach((s, i) => L.push({ t: (x.fd.length > 1 ? `Feeder ${i + 1}` : 'Feeder'), r: s.r, c: s.c !== '' && s.c != null ? s.c + '%' : '', d: s.d, aq: true }));
  const n = Math.max(1, Math.round(num(x.series) || 1));
  if (x.fmt === 'cluster') { const c = x.cl || {}; for (let i = 0; i < n; i++) L.push({ t: n > 1 ? `Cluster ${i + 1}` : 'Cluster', r: `${c.b || 6} × ${c.r || 4}`, c: x.cg ? `${x.cg} da carga habitual` : pcDe(x, 0) ? `~${pcDe(x, 0)}% da máx.` : (rir && rirTxt(x.rir)) || 'mesma carga', d: `${c.p || '10–20 s'} entre blocos${i < n - 1 ? ` · ${x.desc || '2 min'} depois` : ''}` }); }
  else for (let i = 0; i < n; i++) { const v = svDe(x, i), pc = pcDe(x, i); const o = { t: String(i + 1), r: v.r, c: [rir ? rirTxt(v.rir) : '', pc ? `~${pc}% da máx.` : ''].filter(Boolean).join(' · '), d: v.d };
    /* depois da última válida vem a técnica: o descanso mostrado é o dela; dn guarda o descanso normal (vale até o próximo exercício) */
    if (pt && i === n - 1) { o.dn = v.d; o.d = pt; }
    L.push(o); }
  if (x.fmt === 'backoff') L.push({ t: 'Backoff', r: svDe(x, n - 1).r, c: '−5 a 10%', d: `${pt} antes` });
  if (x.fmt === 'drop') { const k = nDrops(x), p = Math.round(num(x.drp) || 20); for (let i = 1; i <= k; i++) L.push({ t: k > 1 ? `Drop ${i}` : 'Drop', r: 'até a falha', c: x.pcd && x.pcd[i - 1] ? `~${x.pcd[i - 1]}% da máx.` : x.drp ? `−${p}% da anterior` : '−20 a 30%', d: '10 s antes' }); }
  if (x.fmt === 'restpause') { const k = nMinis(x); for (let i = 1; i <= k; i++) L.push({ t: `Mini ${i}`, r: String(x.rpm || '3–5'), c: 'mesma carga', d: `${x.rpp || '15–20 s'} antes` }); }
  return L;
}
function tabelaPresc(x, rir = true) {
  return `<table class="dt"><thead><tr><th>Série</th><th>Reps</th><th>Carga</th><th>Descanso</th></tr></thead><tbody>${linhasPresc(x, rir).map(l => `<tr${l.aq ? ' class="aq"' : ''}><th>${esc(l.t)}</th><td>${esc(l.r)}</td><td>${esc(l.c)}</td><td${l.dn ? ` data-d="${esc(l.dn)}"` : ''}>${esc(l.d)}</td></tr>`).join('')}</tbody></table>`;
}
/* ---------- tempo da sessão ----------
   Cada série: ~8 s para posicionar + ~3 s por repetição (2 s descendo, 1 s subindo), de 15 s a 2 min.
   Descanso só entre as séries; depois da última vem a troca de exercício (o descanso prescrito, de 1 a 2,5 min).
   Técnicas: backoff = 35 s + uma série; drop-set = 10 s para tirar peso + ~8 reps; rest-pause = 2 × (15 s + ~4 reps);
   cluster = blocos × reps com a pausa curta entre blocos e o descanso prescrito só entre clusters;
   bi-set = A e B seguidos com ~15 s de troca e o descanso só depois de B (por isso a dupla sai mais curta). */
const T_BI = 15, T_BACKOFF = 35, T_DROP = 10, T_MINI = 15;
function repsMedia(r) {
  const s = String(r == null ? '' : r).toLowerCase(); if (!s.trim()) return 10;
  if (/falha|m[aá]x/.test(s)) return 12;
  const iso = s.match(/(\d+)\s*(s\b|seg)/); if (iso && !/rep/.test(s)) return { iso: +iso[1] };
  const N = (s.match(/\d+/g) || []).map(Number).filter(n => n > 0 && n < 100);
  let m = !N.length ? 10 : /[–-]/.test(s) && N.length === 2 ? (N[0] + N[1]) / 2 : N.reduce((p, q) => p + q, 0) / N.length;
  if (/cada|perna|lado|bra[cç]o/.test(s)) m *= 2;
  return m;
}
function tSerie(r) { const m = repsMedia(r); return typeof m === 'object' ? Math.min(150, m.iso + 8) : Math.max(15, Math.min(120, Math.round(8 + m * 3))); }
function tempoEx(x, pos) {
  let s = 0; const n = Math.max(1, Math.round(num(x.series) || 1));
  (x.aq || []).concat(x.fd || []).forEach(z => { s += tSerie(z.r) + parseRest(z.d); });
  if (x.fmt === 'cluster') {
    const c = x.cl || {}, b = Math.max(1, Math.round(num(c.b) || 6)), r = Math.max(1, Math.round(num(c.r) || 4));
    s += n * (b * r * 3 + 8 + (b - 1) * parseRest(c.p || '15 s')) + (pos === 1 ? n * T_BI : (n - 1) * parseRest(x.desc || '2 min'));
  } else {
    for (let i = 0; i < n; i++) { const v = svDe(x, i); s += tSerie(v.r); if (pos === 1) s += T_BI; else if (i < n - 1) s += parseRest(v.d); }
    if (x.fmt === 'backoff') s += (x.bop ? parseRest(x.bop) : T_BACKOFF) + tSerie(svDe(x, n - 1).r);
    else if (x.fmt === 'drop') s += nDrops(x) * (T_DROP + tSerie('8'));
    else if (x.fmt === 'restpause') s += nMinis(x) * (parseRest(x.rpp || '15–20 s') + tSerie(x.rpm || '4'));
  }
  /* troca para o próximo exercício: na 1ª do bi-set é só preparar o segundo aparelho */
  return s + (pos === 1 ? 30 : Math.max(60, Math.min(150, parseRest(x.fmt === 'cluster' ? x.desc || '2 min' : svDe(x, n - 1).d))));
}
/* tempo de uma série registrada pelo aluno: [esforço, pausa depois] em segundos */
function linhaTempo(p, z, i, bi) {
  const rot = String(z.rot || ''), trab = tSerie(z.reps);
  if (/^Backoff/.test(rot)) return [trab, p.bop ? parseRest(p.bop) : T_BACKOFF];
  if (/^Drop/.test(rot)) return [trab, T_DROP];
  if (/^Mini/.test(rot)) return [trab, p.rpp ? parseRest(p.rpp) : T_MINI];
  const cb = rot.match(/(?:·B|Bloco\s*)(\d+)$/);
  if (cb && p.fmt === 'cluster') return [trab, +cb[1] >= Math.round(num((p.cl || {}).b) || 6) ? parseRest(p.desc || '2 min') : parseRest((p.cl || {}).p || '15 s')];
  if (bi) return [trab, T_BI];
  return [trab, parseRest(svDe(p, Math.min(i, Math.max(0, Math.round(num(p.series) || 1) - 1))).d)];
}
/* ---------- calculadora: da série normal para as técnicas, no mesmo volume ----------
   Carga × reps + reserva dão a máxima estimada (Epley). Volume = séries × reps.
   Rest-pause: a série + mini-séries com pausa curta até somar as mesmas reps, mesma carga (Prestes e colegas, 2019).
   Cluster de blocos maiores: uma barra a mais que o número de séries, 1 rep a menos por bloco e carga ajustada para
   o mesmo volume de carga (séries × reps × kg), pausas de 30–40 s.
   Cluster clássico: blocos curtos com a mesma carga e pausa curta: mais força e técnica, longe da falha.
   Drop-set: 1 série + uma queda de 20% por série que ele substitui, até 4 (Fink 2018; Ozaki 2018).
   Backoff: as mesmas séries menos uma, e a última vira backoff com 35 s de pausa. */
function calcOpcoes(R, xRef) {
  const reps = Math.max(1, Math.round(R.reps)), rir = Math.max(0, R.rir), n = Math.max(1, Math.round(R.n)), V = n * reps, kg = R.kg > 0 ? R.kg : 0, passo = R.passo || 2.5;
  const ar = v => Math.max(passo, Math.round(v / passo) * passo), kgTx = v => fmt(v, v % 1 ? 1 : 0) + ' kg';
  const um = kg ? kg * (1 + (reps + rir) / 30) : 0;
  const base = Object.assign(clone(xRef), { aq: clone(xRef.aq || []), fd: clone(xRef.fd || []), rir: ['0–1', '1–2', '2–3', '3–4'][Math.min(3, rir)] });
  delete base.sv; delete base.eqS; delete base.cg; delete base.drk; delete base.drp; delete base.rpk; delete base.rpm; delete base.rpp; delete base.bop;
  const normal = Object.assign(clone(base), { fmt: 'normal', series: n, reps: String(reps), desc: R.desc });
  const T0 = tempoEx(normal, 0), O = [];
  /* rest-pause */
  const m = Math.max(3, Math.min(5, Math.round(reps * 0.6))), k = Math.max(1, Math.min(8, Math.ceil((V - reps) / m)));
  O.push({ id: 'rp', t: 'Rest-pause', sub: 'Mesma carga e mesmas repetições, em bem menos tempo', ok: 'Melhor para economizar tempo perto da falha.',
    L: [`${kg ? kgTx(kg) + ' × ' : ''}${reps} reps, deixando ${rir} na reserva`, `Guarda a barra ${'15–20 s'} e faz ${k} ${k > 1 ? 'mini-séries' : 'mini-série'} de ${m} reps`, `Até somar ${V} repetições`],
    x: Object.assign(clone(base), { fmt: 'restpause', series: 1, reps: String(reps), rpk: k, rpm: String(m), rpp: '15–20 s', eqS: n, obs: [base.obs, `Rest-pause: some ${V} repetições com a mesma carga, contando a primeira série e as mini-séries.`].filter(Boolean).join(' ') }) });
  /* cluster com blocos maiores */
  const b = n + 1, rb = Math.max(2, reps - 1), fat = V / (b * rb), kgB = kg ? ar(kg * fat) : 0, pctB = Math.round((fat - 1) * 100);
  O.push({ id: 'cb', t: 'Cluster com blocos maiores', sub: 'Mesmo volume de carga, poucas tiradas da barra', ok: 'Bom para barra livre: a fadiga soma e os últimos blocos chegam perto da falha.',
    L: [`${b} blocos de ${rb} reps${kg ? ' com ' + kgTx(kgB) : pctB ? ` com ${pctB > 0 ? '+' : '−'}${Math.abs(pctB)}% de carga` : ''}`, `30–40 s entre blocos, com a barra no suporte`, kg ? `Volume de carga: ${fmt(b * rb * kgB, 0)} kg (hoje ${fmt(V * kg, 0)} kg)` : `${b * rb} repetições (hoje ${V})`],
    x: Object.assign(clone(base), { fmt: 'cluster', series: 1, reps: String(rb), cl: { b, r: rb, p: '30–40 s' }, desc: R.desc, eqS: n, cg: pctB ? `${pctB > 0 ? '+' : '−'}${Math.abs(pctB)}%` : '' }) });
  /* cluster clássico */
  const rc = Math.max(2, Math.round(reps / 2)); let bc = Math.ceil(V / rc), nc = 1; if (bc > 8) { nc = 2; bc = Math.ceil(bc / 2); }
  O.push({ id: 'cc', t: 'Cluster clássico', sub: 'Mesma carga em blocos curtos', ok: 'Para força e técnica: cada bloco fica longe da falha. Tira a barra mais vezes.',
    L: [`${nc > 1 ? nc + ' clusters de ' : ''}${bc} blocos de ${rc} reps${kg ? ' com ' + kgTx(kg) : ''}`, `15–20 s entre blocos${nc > 1 ? `, ${R.desc} entre clusters` : ''}`, `${nc * bc * rc} repetições (hoje ${V})`],
    x: Object.assign(clone(base), { fmt: 'cluster', series: nc, reps: String(rc), cl: { b: bc, r: rc, p: '15–20 s' }, desc: R.desc, eqS: n }) });
  /* drop-set */
  const qd = Math.max(1, Math.min(4, n)), cargas = Array.from({ length: qd }, (_, i) => kg ? ar(kg * Math.pow(0.8, i + 1)) : 0);
  O.push({ id: 'dr', t: 'Drop-set', sub: `1 série + ${plur(qd, 'queda', 'quedas')} de 20%`, ok: 'O mais curto de todos. Mais fácil em máquina ou halter do que em barra livre.',
    L: [`${kg ? kgTx(kg) + ' × ' : ''}${reps} reps até perto da falha`, kg ? `Quedas sem descanso: ${cargas.map(kgTx).join(' → ')}, cada uma até a falha` : `Sem descanso, tira 20% da carga ${qd > 1 ? qd + ' vezes' : 'uma vez'}, cada uma até a falha`, `~10 s para tirar peso entre elas`],
    x: Object.assign(clone(base), { fmt: 'drop', series: 1, reps: String(reps), drk: qd, drp: 20, eqS: n }) });
  /* backoff */
  if (n >= 2) O.push({ id: 'bo', t: 'Séries + backoff', sub: `${n - 1} ${n - 1 > 1 ? 'séries' : 'série'} + 1 backoff`, ok: 'Economia pequena: troca um descanso inteiro por 35 s.',
    L: [`${n - 1} × ${reps}${kg ? ' com ' + kgTx(kg) : ''}, descanso de ${R.desc}`, `Última série: 30–40 s depois, ${reps} reps com ${kg ? kgTx(ar(kg * 0.92)) : '5 a 10% menos'}`],
    x: Object.assign(clone(base), { fmt: 'backoff', series: n - 1, reps: String(reps), desc: R.desc }) });
  O.forEach(o => { o.seg = tempoEx(o.x, 0); o.vs = seriesValidas(o.x); });
  return { O, T0, um, V, N: normal };
}

/* ---------- passo a passo de cada exercício, para o aluno ----------
   Técnica (cluster, drop-set, rest-pause, backoff, bi-set): os passos com os números deste exercício e quando subir a carga.
   Séries normais: só a regra de quando subir a carga (progressão dupla, a mesma que o app usa para sugerir a meta do dia). */
function faixaNum(r) { const N = (String(r ?? '').match(/\d+/g) || []).map(Number).filter(n => n > 0 && n < 100); return N.length ? [Math.min(...N), Math.max(...N)] : null; }
function subirTxt(eq) {
  eq = String(eq || '');
  if (/dumbbell/.test(eq)) return 'pegue o próximo halter';
  if (/kettlebell/.test(eq)) return 'pegue o próximo kettlebell';
  if (/machine|cable/.test(eq)) return 'suba uma placa ou um pino';
  if (/body only/.test(eq)) return 'acrescente carga (anilha ou colete) ou passe para uma variação mais difícil';
  if (/bands/.test(eq)) return 'passe para o elástico seguinte';
  return 'some 2,5 a 5 kg';
}
const curto = n => String(n || '').split(/[,(]/)[0].trim();
function regraSobe(r, sub) {
  const F = faixaNum(r);
  if (!F) return `Sobraram 3 ou mais repetições no fim das séries? Na próxima vez, ${sub}.`;
  if (F[0] === F[1]) return `Fez as ${F[1]} repetições em todas as séries e ainda sobraram 2 ou mais? Na próxima vez, ${sub}.`;
  return `Chegou a ${F[1]} repetições em todas as séries com a mesma carga? Na próxima vez, ${sub} e volte a buscar ${F[0]}. Se sobrarem 3 ou mais antes disso, pode subir também.`;
}
function comoFazer(x, o = {}) {
  const rir = o.rir !== false, sub = subirTxt(o.eq || x.eq), n = Math.max(1, Math.round(num(x.series) || 1)), fm = x.fmt || 'normal';
  const R = String(svFaixa(x) || x.reps || ''), reps = R ? `${R} repetições` : 'as repetições indicadas', desc = x.desc || '2 min';
  const res = !(rir && x.rir) ? 'parando quando sentir que faria só mais 1 ou 2' : x.rir === 'Falha' ? 'até a falha' : `parando com ${x.rir} repetições na reserva`;
  const bi = o.bi && o.bi.pos === 1 ? o.bi : null, P = []; let tit = '', S = '', kg = '';
  if (x.met && G.MET && !bi) { const h = G.MET.comoHTML(x, { sub }); if (h) return h; }
  if (fm === 'cluster') {
    const c = x.cl || {}, b = Math.max(1, Math.round(num(c.b) || 6)), r = Math.max(1, Math.round(num(c.r) || 4)), pz = c.p || '10–20 s', cg = String(x.cg || '').trim();
    const cgN = cg.replace(/^[+−-]\s*/, '');
    tit = 'Como fazer: cluster';
    P.push(cg ? `Use uma carga cerca de ${cgN} ${/^\+/.test(cg) ? 'maior' : 'menor'} que a das suas séries normais neste exercício, a mesma em todos os blocos.` : 'Use a mesma carga em todos os blocos: a das suas séries normais neste exercício.');
    P.push(`Faça ${plur(r, 'repetição', 'repetições')} e devolva o peso${/barbell/.test(o.eq || x.eq || '') ? ' no suporte' : ''}.`);
    P.push(`Descanse ${pz}. No app, o cronômetro começa sozinho quando você marca o bloco.`);
    P.push(`Repita até completar ${b} blocos.${n > 1 ? ` Isso fecha um cluster: descanse ${desc} e comece o próximo. São ${n} clusters.` : ''}`);
    P.push('Os últimos blocos ficam mais pesados: é o esperado. Se a técnica cair, pare ali.');
    S = `Completou os ${b} blocos com ${plur(r, 'repetição', 'repetições')} e ainda sobraram 2 ou mais no último? Na próxima vez, ${sub}.`;
  } else if (fm === 'restpause') {
    const k = nMinis(x), m = String(x.rpm || '3–5'), pz = x.rpp || '15–20 s', F = faixaNum(R), M = faixaNum(m);
    const tot = F && F[0] === F[1] && M && M[0] === M[1] ? F[0] + k * M[0] : 0;
    tit = 'Como fazer: rest-pause';
    if (n > 1) P.push(`Faça ${n - 1 > 1 ? `as primeiras ${n - 1} séries` : 'a primeira série'} normalmente: ${reps}, ${res}, com ${desc} de descanso.`);
    P.push(`${n > 1 ? 'Na última, faça' : 'Faça'} ${reps}, ${res}.`);
    P.push(`Solte o peso e respire ${pz}, sem sair do aparelho.`);
    P.push(`Com a mesma carga, faça ${m} repetições: é a mini-série 1.`);
    if (k > 1) P.push(`Repita a pausa e a mini-série até completar ${k} mini-séries.${tot ? ` Somando a série e as mini-séries, são ${tot} repetições.` : ''}`);
    P.push('Se uma mini-série não sair inteira, faça o que der e encerre o exercício.');
    S = `Completou ${k > 1 ? 'todas as mini-séries' : 'a mini-série'} com ${m} repetições${F ? ` e a série chegou a ${F[1]}` : ''}? Na próxima vez, ${sub}.`;
  } else if (fm === 'drop') {
    const k = nDrops(x), p = x.drp ? Math.round(num(x.drp)) : 0, pt = p ? p + '%' : '20 a 30%';
    tit = 'Como fazer: drop-set';
    P.push('Antes de começar, deixe os pesos menores separados ou os pinos já marcados.');
    if (n > 1) P.push(`Faça ${n - 1 > 1 ? `as primeiras ${n - 1} séries` : 'a primeira série'} normalmente: ${reps}, ${res}, com ${desc} de descanso.`);
    P.push(`${n > 1 ? 'Na última série, faça' : 'Faça'} ${reps} até perto da falha.`);
    P.push(`Sem descansar, tire ${pt} da carga (uns 10 segundos) e continue até a falha.`);
    if (k > 1) P.push(`Repita mais ${k - 1 > 1 ? (k - 1) + ' vezes' : 'uma vez'}: tire ${pt} de novo e vá até a falha. São ${k} quedas no total.`);
    S = `A carga sobe pela série principal. ${regraSobe(R, sub)} As quedas acompanham, sempre ${pt} abaixo da anterior.`;
    kg = `<p class="como-kg" data-t="dr" data-p="${p || 25}" data-k="${k}" hidden></p>`;
  } else if (fm === 'backoff') {
    tit = 'Como fazer: backoff';
    P.push(`${n > 1 ? `Faça as ${n} séries` : 'Faça a série'} de ${reps} com a carga do dia, ${res}${n > 1 ? `, com ${desc} de descanso entre elas` : ''}.`);
    P.push(`Depois da última, descanse só ${String(x.bop || PAUSA_BO).replace('–', ' a ').replace(/ s$/, ' segundos')}.`);
    P.push(`Tire 5 a 10% da carga e faça mais uma série de ${svDe(x, n - 1).r || R} repetições. Essa é o backoff.`);
    S = `A carga sobe pelas séries principais. ${regraSobe(R, sub)} O backoff acompanha, sempre 5 a 10% abaixo.`;
    kg = '<p class="como-kg" data-t="bo" hidden></p>';
  } else if (bi) {
    const par = curto(bi.par) || 'o segundo exercício', eu = curto(x.n) || 'o primeiro';
    tit = `Como fazer: bi-set${bi.l ? ' ' + bi.l : ''}`;
    P.push(`Deixe os dois prontos antes de começar: ${eu} e ${par}.`);
    P.push(`Faça a série de ${eu} (${reps}) e vá direto para ${par}, sem descanso: só o tempo de trocar.`);
    P.push(`Depois de ${par}, descanse ${bi.desc || desc}.`);
    P.push(`Repita até completar ${Math.max(n, Math.round(num(bi.series) || n))} séries de cada.`);
    S = `Cada exercício sobe pela própria faixa. ${regraSobe(R, sub)}`;
  } else {
    return `<details class="como" data-tec="normal"><summary>Quando subir a carga</summary><div class="como-b"><p class="como-s">${esc(regraSobe(R, sub))}</p></div></details>`;
  }
  return `<details class="como tec" open data-tec="${esc(bi && fm === 'normal' ? 'biset' : fm)}"><summary>${esc(tit)}</summary><div class="como-b"><ol>${P.map(t => `<li>${esc(t)}</li>`).join('')}</ol><p class="como-s"><b>Quando subir a carga</b>${esc(S)}</p>${kg}</div></details>`;
}
/* o que a técnica muda na prescrição: a calculadora troca só estes campos */
const CAMPOS_TEC = ['fmt', 'series', 'reps', 'rir', 'desc', 'cl', 'sv', 'drk', 'drp', 'rpk', 'rpm', 'rpp', 'bop', 'cg', 'eqS', 'met', 'pcs', 'pcd'];
function soTec(x) { const o = {}; CAMPOS_TEC.forEach(k => { o[k] = x[k] === undefined ? null : clone(x[k]); }); return o; }

G.TEC = { num, parseRest, T_BI, T_BACKOFF, T_DROP, T_MINI, nDrops, nMinis, svDe, svFaixa, seriesValidas, rirTxt, fmtLabel, rotulosSeries, linhasPresc, tabelaPresc, pausaTec,
  repsMedia, tSerie, tempoEx, linhaTempo, calcOpcoes, comoFazer, subirTxt, soTec, CAMPOS_TEC };
})(typeof window !== 'undefined' ? window : globalThis);
