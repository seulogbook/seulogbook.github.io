/* AnabTech · periodização
   Contas usadas pelos dois lados (treinador e aluno): tipos de treino (base, choque, regenerativo), progressão diária
   de carga ou volume, mesociclo com o tipo de cada semana, macrociclo em blocos e a sugestão de semana de recuperação.
   Tudo opcional: sem nada ligado, o app funciona como antes. */
(function (G) {
'use strict';
const num = v => { const x = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(x) ? x : NaN; };
const clone = o => JSON.parse(JSON.stringify(o));
const dOk = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
const dia0 = iso => { const [y, m, d] = iso.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
const difDias = (a, b) => dia0(b) - dia0(a);
const somaDias = (iso, n) => new Date((dia0(iso) + n) * 864e5).toISOString().slice(0, 10);
const hojeISO = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const DIAS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom'];
const dowDe = iso => DIAS[(new Date(iso + 'T12:00').getDay() + 6) % 7];
const segundaDe = iso => somaDias(iso, -((new Date(iso + 'T12:00').getDay() + 6) % 7));

/* cada tipo de treino é o mesmo treino com outro volume e outra intensidade.
   s = % das séries · c = % da carga · rir = repetições na reserva · O treinador muda os números; estes são o ponto de partida. */
const TIPOS = {
  base: { n: 'Base', s: 100, c: 100, rir: '1–2', d: 'O treino como está prescrito.' },
  choque: { n: 'Choque', s: 125, c: 105, rir: '0–1', d: 'Mais séries e carga um pouco maior, perto da falha.' },
  reg: { n: 'Regenerativo', s: 60, c: 90, rir: '3–4', d: 'Menos séries, carga mais leve, longe da falha.' } };
const TIPO_ORD = ['base', 'choque', 'reg'];
/* tipos de microciclo do mesociclo (planilha: I, B, C, R). Introdutório usa o regenerativo com a carga do base. */
const MICROS = { intro: 'Introdutório', base: 'Base', choque: 'Choque', reg: 'Regenerativo' };
const microParaTipo = m => (m === 'intro' ? 'reg' : TIPOS[m] ? m : 'base');
const NOMES_MESO = ['Básico', 'Estabilizador', 'Controle', 'Específico', 'Força', 'Definição', 'Transição'];

function padrao() {
  return { tipos: { on: false, cfg: clone(TIPOS) }, dias: { on: false, mapa: {} }, prog: { on: false, v: 'carga', inc: 2.5, reps: 1, ini: '' },
    macro: { on: false, ini: '', modelo: 'linear', blocos: [] } };
}
function garantir(a) {
  const P = padrao(), p = a.per || {};
  a.per = { tipos: Object.assign(P.tipos, p.tipos || {}), dias: Object.assign(P.dias, p.dias || {}), prog: Object.assign(P.prog, p.prog || {}), macro: Object.assign(P.macro, p.macro || {}) };
  TIPO_ORD.forEach(k => { a.per.tipos.cfg[k] = Object.assign(clone(TIPOS[k]), (a.per.tipos.cfg || {})[k] || {}); });
  if (!Array.isArray(a.per.macro.blocos)) a.per.macro.blocos = [];
  if (!a.per.dias.mapa || typeof a.per.dias.mapa !== 'object') a.per.dias.mapa = {};
  return a.per;
}
const cfgTipo = (cfg, k) => { const b = TIPOS[k] || TIPOS.base, c = (cfg || {})[k] || {}; return { k, n: b.n, s: Math.max(20, Math.min(200, Math.round(num(c.s) || b.s))), c: Math.max(40, Math.min(130, num(c.c) || b.c)), rir: c.rir != null ? String(c.rir) : b.rir, d: b.d }; };
/* séries do dia: nunca menos que 1 */
const seriesTipo = (n, t) => Math.max(1, Math.round((Math.max(1, parseInt(n, 10) || 1)) * (t ? t.s : 100) / 100));
function arredKg(kg, eq) { const p = /dumbbell/.test(eq || '') ? (kg < 10 ? 1 : 2) : /kettlebell/.test(eq || '') ? 4 : (kg < 10 ? 1 : 2.5); return Math.max(p, Math.round(kg / p) * p); }
const cargaTipo = (kg, t, eq) => (kg > 0 && t && t.c !== 100 ? arredKg(kg * t.c / 100, eq) : kg);
function oQueMuda(t) {
  if (!t || (t.s === 100 && t.c === 100)) return '';
  const S = t.s === 100 ? '' : t.s > 100 ? `cerca de ${t.s - 100}% a mais de séries` : `cerca de ${100 - t.s}% a menos de séries`;
  const C = t.c === 100 ? '' : t.c > 100 ? `carga ${(t.c - 100).toLocaleString('pt-BR')}% acima da habitual` : `carga ${(100 - t.c).toLocaleString('pt-BR')}% abaixo da habitual`;
  return [S, C].filter(Boolean).join(' e ');
}

/* ---------- macrociclo: blocos em sequência a partir de uma data ---------- */
function blocosDatas(macro) {
  if (!macro || !dOk(macro.ini)) return [];
  let ini = macro.ini; return (macro.blocos || []).map((b, i) => { const sem = Math.max(1, Math.min(16, parseInt(b.sem, 10) || 4)), o = { i, b, ini, sem, fim: somaDias(ini, sem * 7 - 1) }; ini = somaDias(ini, sem * 7); return o; });
}
function blocoEm(macro, hoje) { hoje = hoje || hojeISO(); return blocosDatas(macro).find(x => hoje >= x.ini && hoje <= x.fim) || null; }
const semanasMacro = macro => (macro && macro.blocos || []).reduce((s, b) => s + Math.max(1, Math.min(16, parseInt(b.sem, 10) || 4)), 0);
/* o bloco que vale hoje: o do macrociclo, quando ligado e dentro das datas; senão o bloco avulso do aluno */
function mesoEfetivo(a, hoje) {
  const mc = a.per && a.per.macro;
  if (mc && mc.on) { const x = blocoEm(mc, hoje); if (x) return { fase: x.b.fase || 'hipertrofia', ini: x.ini, sem: x.sem, deload: false, nota: x.b.nota || '', micro: (x.b.micro || []).slice(0, x.sem), mets: (x.b.mets || []).slice(0, x.sem), nome: x.b.nome || '', macro: { i: x.i, n: mc.blocos.length } }; }
  return a.treino && a.treino.meso ? a.treino.meso : null;
}
/* semana atual do bloco (1..sem) ou 0 fora dele */
function semanaDoMeso(m, hoje) { if (!m || !dOk(m.ini)) return 0; const sem = Math.max(1, Math.min(16, parseInt(m.sem, 10) || 4)), w = Math.floor(difDias(m.ini, hoje || hojeISO()) / 7) + 1; return w >= 1 && w <= sem ? w : 0; }
function microDaSemana(m, hoje) { const w = semanaDoMeso(m, hoje); if (!w) return ''; const k = (m.micro || [])[w - 1]; if (MICROS[k]) return k; if (m.fase === 'deload' || (m.deload && w === Math.max(1, parseInt(m.sem, 10) || 4))) return 'reg'; return ''; }
/* padrão de semanas de um bloco: entra leve, constrói, aperta e recupera */
function microPadrao(sem, modelo) {
  sem = Math.max(1, Math.min(16, parseInt(sem, 10) || 4));
  if (sem === 1) return ['base'];
  if (modelo === 'ondulatorio') return Array.from({ length: sem }, (_, i) => (i === sem - 1 ? 'reg' : i % 2 ? 'choque' : 'base'));
  return Array.from({ length: sem }, (_, i) => (i === sem - 1 ? 'reg' : i === 0 && sem >= 5 ? 'intro' : i >= sem - 2 ? 'choque' : 'base'));
}

/* ---------- o tipo do treino de hoje, para o aluno ----------
   1º o dia da semana (periodização diária), 2º a semana do bloco. Sem nada definido, não muda nada. */
function tipoDoDia(per, meso, k, hoje) {
  if (!per) return null;
  const cfg = per.tipos || null; if (!cfg) return null;
  const dk = per.dias && per.dias[k];
  if (dk && TIPOS[dk]) return Object.assign(cfgTipo(cfg, dk), { por: 'dia' });
  const mk = microDaSemana(meso, hoje);
  if (mk) return Object.assign(cfgTipo(cfg, microParaTipo(mk)), { por: 'semana', micro: mk, mn: MICROS[mk] });
  return null;
}

/* ---------- progressão diária: o treinador define o que sobe a cada sessão ----------
   v = 'carga' (sobe a carga em inc %), 'reps' (soma repetições) ou 'alt' (alterna: uma sessão sobe a carga, a outra as repetições).
   h = última sessão do exercício ({ sets: [{ kg, reps }] }) · n = sessões desse dia já feitas desde o início da progressão */
function metaProg(prog, h, n, eq, faixa) {
  if (!prog || !h || !Array.isArray(h.sets)) return null;
  const S = h.sets.filter(z => (z.kg || z.reps) && (!z.rot || /^\d+$/.test(String(z.rot)))); if (!S.length) return null;
  const kg = Math.max(...S.map(z => num(z.kg) || 0)), R = S.map(z => parseInt(z.reps, 10) || 0).filter(Boolean), rp = R.length ? Math.max(...R) : 0;
  const inc = Math.max(0.5, Math.min(10, num(prog.inc) || 2.5)), mais = Math.max(1, Math.min(3, parseInt(prog.reps, 10) || 1));
  const modo = prog.v === 'alt' ? (n % 2 === 0 ? 'carga' : 'reps') : prog.v === 'reps' ? 'reps' : 'carga';
  const kgTx = v => (Math.round(v * 10) / 10).toLocaleString('pt-BR');
  /* o aumento nunca some no arredondamento: no mínimo, o próximo peso que existe */
  const sobe = () => { const novo = arredKg(kg * (1 + inc / 100), eq); return novo > kg ? novo : kg + (/dumbbell/.test(eq || '') ? (kg < 10 ? 1 : 2) : /kettlebell/.test(eq || '') ? 4 : kg < 10 ? 1 : 2.5); };
  if (modo === 'carga' && kg > 0) { const novo = sobe();
    return { modo, kg: novo, reps: faixa ? faixa[0] : rp, de: kg, txt: `Progressão de hoje: <b>carga</b>. Da última vez você usou ${kgTx(kg)} kg; hoje vá de <b>${kgTx(novo)} kg</b> (ou o próximo peso disponível)${rp ? `, buscando as mesmas repetições` : ''}.` }; }
  if (rp > 0) { const alvo = rp + mais; if (faixa && alvo > faixa[1] && kg > 0 && prog.v !== 'reps') { const novo = sobe(); return { modo: 'carga', kg: novo, reps: faixa[0], de: kg, txt: `Você chegou ao topo da faixa de repetições. Hoje suba para <b>${kgTx(novo)} kg</b> (ou o próximo peso disponível) e volte a buscar ${faixa[0]} repetições.` }; }
    return { modo: 'reps', kg, reps: alvo, de: rp, txt: `Progressão de hoje: <b>repetições</b>. ${kg ? `Com os mesmos ${kgTx(kg)} kg, ` : ''}busque <b>${alvo} repetições</b> (${mais} a mais que da última vez) em pelo menos uma série.` }; }
  return null;
}
/* tabela de exemplo para o treinador ver a progressão sessão a sessão (como o programador da planilha) */
function tabelaProg(prog, kg0, reps0, n) {
  const L = []; let kg = kg0, rp = reps0; const inc = Math.max(0.5, Math.min(10, num(prog.inc) || 2.5)), mais = Math.max(1, Math.min(3, parseInt(prog.reps, 10) || 1));
  for (let i = 0; i < n; i++) { const modo = i === 0 ? 'inicio' : prog.v === 'alt' ? ((i - 1) % 2 === 0 ? 'carga' : 'reps') : prog.v === 'reps' ? 'reps' : 'carga';
    if (modo === 'carga') kg = Math.round(kg * (1 + inc / 100) * 10) / 10; else if (modo === 'reps') rp += mais;
    L.push({ s: i + 1, modo, kg, reps: rp, vol: Math.round(kg * rp) }); }
  return L;
}

/* ---------- sugestão de semana de recuperação ----------
   Para quem não tem periodização programada e vem subindo carga de forma constante.
   cfg = { on, sem (semanas até sugerir), s (% das séries), c (% da carga), rir, dias } · T = treinos registrados ({ data, exs: [{ exId, sets }] }) */
const REC_PAD = { on: true, sem: 8, s: 50, c: 90, rir: '3–4', dias: 7, txt: 'Semana de recuperação: metade das séries, carga cerca de 10% menor e sem chegar perto da falha. Na semana seguinte você volta mais forte.' };
function recCfg(c) { const o = Object.assign({}, REC_PAD, c || {}); o.sem = Math.max(3, Math.min(20, parseInt(o.sem, 10) || 8)); o.s = Math.max(30, Math.min(100, Math.round(num(o.s) || 50))); o.c = Math.max(50, Math.min(100, num(o.c) || 90)); o.dias = Math.max(3, Math.min(14, parseInt(o.dias, 10) || 7)); return o; }
function e1(kg, r) { kg = num(kg); r = parseInt(r, 10); if (!(kg > 0) || !(r >= 1) || r > 15) return 0; return r === 1 ? kg : 100 * kg / (102.78 - 2.78 * r); }
function recSugerir(o) {
  const cfg = recCfg(o.cfg), hoje = o.hoje || hojeISO(); if (!cfg.on) return null;
  if (o.adiar && dOk(o.adiar) && hoje < o.adiar) return null;
  const T = (o.treinos || []).filter(t => dOk(t.data) && (t.exs || []).length).sort((a, b) => a.data.localeCompare(b.data)); if (T.length < 6) return null;
  const base = [o.ultima, T[0].data].filter(dOk).sort().pop(); const semanas = Math.floor(difDias(base, hoje) / 7); if (semanas < cfg.sem) return null;
  const ini = somaDias(hoje, -cfg.sem * 7), J = T.filter(t => t.data > ini && t.data <= hoje); if (J.length < cfg.sem) return null;
  const semTreino = new Set(J.map(t => segundaDe(t.data))).size; if (semTreino < Math.ceil(cfg.sem * 0.7)) return null;
  const meio = somaDias(ini, Math.round(cfg.sem * 7 / 2)), A = {}, B = {};
  J.forEach(t => (t.exs || []).forEach(x => { const best = Math.max(0, ...(x.sets || []).map(z => e1(z.kg, z.reps))); if (!(best > 0) || !x.exId) return; const M = t.data <= meio ? A : B; M[x.exId] = Math.max(M[x.exId] || 0, best); }));
  const C = Object.keys(A).filter(k => B[k]); if (C.length < 2) return null;
  const sobe = C.filter(k => B[k] >= A[k] * 1.02).length; if (sobe < Math.ceil(C.length / 2)) return null;
  return { semanas, treinos: J.length, sobe, comp: C.length, cfg };
}

/* o que vai para a página do aluno */
function publicar(a) {
  const p = a.per; if (!p) return null; const o = {};
  if (p.tipos && p.tipos.on) { o.tipos = {}; TIPO_ORD.forEach(k => { const c = cfgTipo(p.tipos.cfg, k); o.tipos[k] = { s: c.s, c: c.c, rir: c.rir }; });
    if (p.dias && p.dias.on) { const D = {}; DIAS.forEach(k => { if (TIPOS[p.dias.mapa[k]]) D[k] = p.dias.mapa[k]; }); if (Object.keys(D).length) o.dias = D; } }
  if (p.prog && p.prog.on) o.prog = { v: p.prog.v || 'carga', inc: num(p.prog.inc) || 2.5, reps: parseInt(p.prog.reps, 10) || 1, ini: dOk(p.prog.ini) ? p.prog.ini : '' };
  if (p.macro && p.macro.on && dOk(p.macro.ini) && p.macro.blocos.length) o.macro = blocosDatas(p.macro).map(x => ({ n: x.b.nome || '', f: x.b.fase || 'hipertrofia', ini: x.ini, sem: x.sem }));
  return Object.keys(o).length ? o : null;
}

G.PER = { DIAS, TIPOS, TIPO_ORD, MICROS, NOMES_MESO, REC_PAD, dOk, difDias, somaDias, hojeISO, dowDe, segundaDe, padrao, garantir, cfgTipo, seriesTipo, cargaTipo, arredKg, oQueMuda, microParaTipo,
  blocosDatas, blocoEm, semanasMacro, mesoEfetivo, semanaDoMeso, microDaSemana, microPadrao, tipoDoDia, metaProg, tabelaProg, recCfg, recSugerir, publicar };
})(typeof window !== 'undefined' ? window : globalThis);
