/* AnabTech · app do treinador · periodização, métodos, treino presencial e recuperação (2.21)
   Carregado antes do script principal do index.html, que chama PLUS.* nos pontos certos e PLUS.init() no fim.
   Usa as funções do app (cur, touch, openSheet, ACT...) só na hora de rodar. Tudo aqui é opcional para o treinador. */
(function (G) {
'use strict';
const P = {};
const kgTx = n => (Math.round(n * 10) / 10).toLocaleString('pt-BR');
const pcTx = n => (Math.round(n * 10) / 10).toLocaleString('pt-BR') + '%';
const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const lsDel = k => { try { localStorage.removeItem(k); } catch (e) {} };
const sw = (path, on, rot) => `<label class="switch"><input type="checkbox" data-pl="${path}" ${on ? 'checked' : ''} aria-label="${esc(rot)}"><i></i></label>`;
const chipSet = (path, list, val, cls = '') => `<div class="opts ${cls}">${list.map(([v, t]) => `<button class="opt${String(v) === String(val) ? ' on' : ''}" type="button" data-act="plSet" data-k="${path}" data-v="${esc(v)}">${esc(t)}</button>`).join('')}</div>`;
const tagTipo = k => `<span class="pl-tp pl-${k}">${esc((MET.TIPOS[k] || {}).n || PER.MICROS[k] || k)}</span>`;
const diaNome = k => (DIAS.find(d => d[0] === k) || [k, k, k])[2];
const diasComTreino = a => DIAS.filter(([k]) => (a.treino.dias[k].ex || []).length);

P.garantir = a => { PER.garantir(a); if (a.modo !== 'presencial') a.modo = 'online'; return a; };
const ehPres = a => a && a.modo === 'presencial';
P.ehPres = ehPres;
/* o bloco que vale hoje (macrociclo ligado manda; senão o bloco avulso) */
P.meso = a => PER.mesoEfetivo(a);
/* onde o tipo de cada semana fica guardado: no bloco do macrociclo ou no bloco avulso */
function donoDoMeso(a) { const mc = a.per.macro; if (mc.on) { const x = PER.blocoEm(mc); if (x) return x.b; } return a.treino.meso; }

/* ================= aba Periodização ================= */
P.panePeriod = (p, a) => {
  P.garantir(a);
  const aba = ['diaria', 'meso', 'macro'].includes(UI.perAba) ? UI.perAba : 'meso';
  const ef = P.meso(a), S = mesoStatus(ef), hoje = todayISO(), dk = PER.dowDe(hoje);
  const tp = PER.tipoDoDia(PER.publicar(a) || {}, ef, dk, hoje);
  const agora = S && !S.antes && !S.fim ? `${esc(ef.nome ? ef.nome + ' · ' : '')}${esc(S.fase[1])} · semana ${S.w} de ${S.sem}` : a.per.macro.on && a.per.macro.blocos.length ? 'Macrociclo montado, fora das datas de um bloco' : 'Sem bloco em andamento';
  p.innerHTML = `
    <div class="block pl-hoje"><span class="pl-k">Agora</span><b>${agora}</b>
      <span class="note">${tp && PER.oQueMuda(tp) ? `Hoje (${diaNome(dk).toLowerCase()}) é treino <b>${esc(tp.n.toLowerCase())}</b>: ${esc(PER.oQueMuda(tp))}.` : tp ? `Hoje (${diaNome(dk).toLowerCase()}) é treino <b>base</b>: o treino como está prescrito.` : a.per.prog.on ? 'Progressão por sessão ligada: o aluno vê a meta de cada exercício.' : 'Nada ligado ainda: o aluno treina pela progressão padrão do app. Ligue só o que for usar.'}</span></div>
    <div class="pl-abas" role="tablist" aria-label="Periodização">${[['diaria', 'Diária', 'sessão a sessão'], ['meso', 'Mesociclo', 'semanas do bloco'], ['macro', 'Macrociclo', 'blocos do ano']].map(([k, t, s]) => `<button class="pl-aba${aba === k ? ' on' : ''}" type="button" role="tab" aria-selected="${aba === k}" data-act="perAba" data-v="${k}"><b>${t}</b><span>${s}</span></button>`).join('')}</div>
    ${aba === 'diaria' ? diariaHTML(a) : aba === 'meso' ? mesoHTML(a) : macroHTML(a)}
    ${tiposHTML(a)}
    ${recHTML(a)}`;
};

/* ---------- tipos de treino: base, choque e regenerativo ---------- */
function tiposHTML(a) {
  const T = a.per.tipos, dia = a.treino.dias[UI.dia] && a.treino.dias[UI.dia].ex.length ? UI.dia : (diasComTreino(a)[0] || ['seg'])[0], n0 = statsDia(a.treino.dias[dia]).series;
  return `<div class="sec-h"><h3>Tipos de treino</h3><span>o mesmo treino, 3 versões</span></div>
    <div class="block"><div class="row-sw"><div><h3 style="margin:0">Base, choque e regenerativo</h3><span class="note">${T.on ? 'Ligado: no dia ou na semana marcada, o aluno recebe o mesmo treino com as séries e a carga ajustadas.' : 'Desligado. Ligue para usar versões do mesmo treino, mudando só volume e intensidade.'}</span></div>${sw('per.tipos.on', T.on, 'Usar tipos de treino')}</div>
      ${T.on ? `<div class="pl-tipos">${PER.TIPO_ORD.map(k => { const c = PER.cfgTipo(T.cfg, k); return `<button class="pl-tipo pl-${k}" type="button" data-act="tipoEd" data-v="${k}"><b>${esc(c.n)}</b><span>Séries <i>${c.s}%</i></span><span>Carga <i>${pcTx(c.c)}</i></span><span>${c.rir ? 'RIR <i>' + esc(c.rir) + '</i>' : 'Sem RIR'}</span>${n0 ? `<em>${diaNome(dia).slice(0, 3)}: ${n0} → ${a.treino.dias[dia].ex.reduce((s, x) => s + Math.round(seriesValidas(x) * PER.seriesTipo(x.series, c) / Math.max(1, parseInt(x.series, 10) || 1)), 0)} séries</em>` : ''}</button>`; }).join('')}</div>
      <p class="note" style="margin-top:10px">Toque num tipo para mudar os números. Onde cada um entra: por <b>dia da semana</b> na aba Diária, ou por <b>semana do bloco</b> na aba Mesociclo.</p>` : ''}</div>`;
}
function tipoSheet(k) {
  const a = cur(), c = Object.assign({}, PER.cfgTipo(a.per.tipos.cfg, k));
  const stp = (id, v, un) => `<div class="qty" style="margin-top:4px"><button class="step" type="button" data-q="${id}" data-d="-1">−</button><input id="${id}" inputmode="decimal" value="${esc(v)}" style="font-size:20px" aria-label="${un}"><button class="step" type="button" data-q="${id}" data-d="1">+</button></div>`;
  const body = () => `<p class="note">${esc(PER.TIPOS[k].d)} 100% é o treino como está prescrito.</p>
    <div class="form"><div class="campo">Séries (%)${stp('tpS', c.s, 'Séries em %')}</div><div class="campo">Carga (%)${stp('tpC', String(c.c).replace('.', ','), 'Carga em %')}</div></div>
    <div><span class="lbl">Esforço alvo (RIR)</span><div class="opts" id="tpR">${RIRS.map(r => `<button class="opt${r === c.rir ? ' on' : ''}" type="button" data-v="${esc(r)}">${esc(r || 'Não mostrar')}</button>`).join('')}</div></div>
    <p class="note" id="tpEx"></p>`;
  openSheet({ title: 'Treino ' + PER.TIPOS[k].n.toLowerCase(), body: body(), foot: `<button class="btn btn-line" type="button" id="tpP">Voltar ao padrão</button><button class="btn btn-ink" type="button" id="tpOk">Salvar</button>`,
    onMount: () => { const B = $('shB');
      const ler = () => { c.s = Math.max(20, Math.min(200, Math.round(num($('tpS').value) || 100))); c.c = Math.max(40, Math.min(130, num($('tpC').value) || 100)); };
      const ex = () => { ler(); $('tpEx').textContent = `Exemplo: 4 séries com 60 kg viram ${PER.seriesTipo(4, c)} ${PER.seriesTipo(4, c) === 1 ? 'série' : 'séries'} com ${kgTx(PER.cargaTipo(60, c, 'barbell'))} kg.`; };
      B.addEventListener('click', ev => { const q = ev.target.closest('[data-q]'); if (q) { const f = $(q.dataset.q), passo = q.dataset.q === 'tpS' ? 5 : 2.5; f.value = String(Math.max(20, (num(f.value) || 100) + passo * +q.dataset.d)).replace('.', ','); return ex(); }
        const r = ev.target.closest('#tpR .opt'); if (r) { c.rir = r.dataset.v; B.querySelectorAll('#tpR .opt').forEach(o => o.classList.toggle('on', o === r)); } });
      B.addEventListener('input', ex); ex();
      $('tpP').onclick = () => { const b = PER.TIPOS[k]; $('tpS').value = b.s; $('tpC').value = b.c; c.rir = b.rir; B.querySelectorAll('#tpR .opt').forEach(o => o.classList.toggle('on', o.dataset.v === c.rir)); ex(); };
      $('tpOk').onclick = () => { ler(); a.per.tipos.cfg[k] = { s: c.s, c: c.c, rir: c.rir }; touch(a); closeSheet(); renderPane(); toast('Tipo salvo. Envie o protocolo para o aluno ver.'); }; } });
}

/* ---------- Diária: progressão por sessão e tipo de treino por dia ---------- */
function exemploProg(a) {
  const H = histDe(a);
  for (const [k] of DIAS) for (const x of a.treino.dias[k].ex) { const h = H.porUid[x.uid] || H.porEx[x.exId]; if (!h) continue; const S = h.sets.filter(z => num(z.kg) > 0 && parseInt(z.reps, 10) > 0); if (S.length) return { n: x.n, kg: Math.max(...S.map(z => num(z.kg))), reps: Math.max(...S.map(z => parseInt(z.reps, 10))) }; }
  return { n: '', kg: 40, reps: 12 };
}
function diariaHTML(a) {
  const G = a.per.prog, D = a.per.dias, ex = exemploProg(a), T = a.per.tipos;
  const tab = G.on ? PER.tabelaProg(G, ex.kg, ex.reps, 8) : [];
  const dias = diasComTreino(a);
  return `<div class="block"><div class="row-sw"><div><h3 style="margin:0">Progressão por sessão</h3><span class="note">${G.on ? 'Ligada: em cada exercício o aluno vê a meta do dia que você definiu aqui, no lugar da sugestão automática.' : 'Você define o que sobe a cada sessão (carga, repetições ou os dois alternando) e o app calcula a meta de cada exercício.'}</span></div>${sw('per.prog.on', G.on, 'Progressão por sessão')}</div>
    ${G.on ? `<div style="margin-top:12px"><span class="lbl">O que sobe</span>${chipSet('per.prog.v', [['carga', 'Carga'], ['reps', 'Repetições (volume)'], ['alt', 'Alternado']], G.v)}</div>
      ${G.v !== 'reps' ? `<div style="margin-top:10px"><span class="lbl">Quanto de carga por vez</span>${chipSet('per.prog.inc', [[1, '1%'], [2, '2%'], [2.5, '2,5%'], [5, '5%']], G.inc)}</div>` : ''}
      ${G.v !== 'carga' ? `<div style="margin-top:10px"><span class="lbl">Quantas repetições por vez</span>${chipSet('per.prog.reps', [[1, '+1'], [2, '+2']], G.reps)}</div>` : ''}
      <div class="sub-t" style="margin-top:14px">Como fica${ex.n ? ' em ' + esc(ex.n) : ' num exemplo'}</div>
      <table class="dt pl-tb"><thead><tr><th>Sessão</th><th>Sobe</th><th>Carga</th><th>Reps</th><th>Volume</th></tr></thead><tbody>${tab.map(l => `<tr><th>${l.s}</th><td>${l.modo === 'inicio' ? 'ponto de partida' : l.modo === 'carga' ? 'carga' : 'repetições'}</td><td${l.modo === 'carga' ? ' class="pl-up"' : ''}>${kgTx(l.kg)} kg</td><td${l.modo === 'reps' ? ' class="pl-up"' : ''}>${l.reps}</td><td>${l.vol.toLocaleString('pt-BR')}</td></tr>`).join('')}</tbody></table>
      <p class="note" style="margin-top:8px">A conta parte sempre do que o aluno registrou na última vez. Na hora, a carga é arredondada para o peso que existe na academia. Volume = carga × repetições de uma série.</p>` : ''}</div>
    <div class="block"><div class="row-sw"><div><h3 style="margin:0">Tipo de treino em cada dia</h3><span class="note">${D.on ? 'Ligado: cada dia da semana tem o seu tipo (ondulação diária).' : 'Para ondular dentro da semana: um dia de choque, outro de base, outro regenerativo.'}</span></div>${sw('per.dias.on', D.on, 'Tipo de treino por dia')}</div>
      ${D.on ? (dias.length ? `<div class="pl-dias">${dias.map(([k, ab]) => { const d = a.treino.dias[k], v = PER.TIPOS[D.mapa[k]] ? D.mapa[k] : 'base', c = PER.cfgTipo(T.cfg, v), n0 = statsDia(d).series, n1 = d.ex.reduce((s, x) => s + Math.round(seriesValidas(x) * PER.seriesTipo(x.series, c) / Math.max(1, parseInt(x.series, 10) || 1)), 0);
        return `<div class="pl-dia"><div class="pl-dn"><b>${ab}</b><span>${esc(d.sigla || d.nome || '')}</span></div><div class="pl-seg">${PER.TIPO_ORD.map(t => `<button type="button" class="pl-${t}${v === t ? ' on' : ''}" data-act="perDia" data-k="${k}" data-v="${t}">${t === 'reg' ? 'Regen.' : PER.TIPOS[t].n}</button>`).join('')}</div><i>${n0 === n1 ? n0 + ' séries' : n0 + ' → ' + n1 + ' séries'}</i></div>`; }).join('')}</div>
        <p class="note" style="margin-top:8px">O tipo do dia vale mais que o tipo da semana do bloco.</p>` : '<p class="note" style="margin-top:8px">Monte o treino na aba Treino primeiro.</p>') : ''}</div>`;
}

/* ---------- Mesociclo: o bloco e o tipo de cada semana ---------- */
function metOpcoes(sel) { return `<option value="">Sem método da semana</option>${MET.FAMS.concat([['meu', 'Meus métodos']]).map(([f, t]) => { const L = MET.todos().filter(m => m.f === f); return L.length ? `<optgroup label="${esc(t)}">${L.map(m => `<option value="${esc(m.c)}"${m.c === sel ? ' selected' : ''}>${esc(m.n)} (${esc(m.c)})</option>`).join('')}</optgroup>` : ''; }).join('')}`; }
function mesoHTML(a) {
  const ef = P.meso(a), S = mesoStatus(ef), dono = donoDoMeso(a), doMacro = !!(ef && ef.macro);
  if (!ef) return `<div class="block"><h3 style="margin:0 0 4px">Mesociclo</h3><p class="note">Um bloco de 3 a 8 semanas com uma fase (adaptação, hipertrofia, força...). Depois de definir, você escolhe o tipo de cada semana: introdutória, base, choque ou regenerativa.</p><div class="btns" style="margin-top:10px"><button class="btn btn-ink" type="button" data-act="mesoCfg">Definir o bloco</button></div></div>`;
  const sem = Math.max(1, Math.min(16, parseInt(ef.sem, 10) || 4)), micro = (dono.micro || []), mets = (dono.mets || []), temMicro = micro.some(Boolean);
  return `<div class="block"><div class="row-sw"><div><h3 style="margin:0">${esc(ef.nome || S.fase[1])}</h3><span class="note">${doMacro ? `Bloco ${ef.macro.i + 1} de ${ef.macro.n} do macrociclo · ` : ''}${esc(S.fase[1])} · ${dataBR(ef.ini)} a ${dataBR(S.fimISO ? isoMenosDias(S.fimISO, 1) : ef.ini)}${S.antes ? ' · ainda não começou' : S.fim ? ' · terminado' : ` · semana ${S.w} de ${S.sem}`}</span></div><button class="btn btn-line btn-sm" type="button" data-act="${doMacro ? 'macroBloco' : 'mesoCfg'}"${doMacro ? ` data-i="${ef.macro.i}"` : ''}>Editar</button></div>
      <div class="pl-fita">${Array.from({ length: sem }, (_, i) => { const k = micro[i] || (i === sem - 1 && (ef.deload || ef.fase === 'deload') ? 'reg' : ''); return `<i class="${k ? 'pl-' + k : ''}${S && !S.antes && !S.fim && S.w === i + 1 ? ' at' : ''}" title="Semana ${i + 1}">${i + 1}</i>`; }).join('')}</div>
      <div class="btns" style="margin-top:10px"><button class="btn btn-line btn-sm" type="button" data-act="microPad" data-v="linear">Padrão linear</button><button class="btn btn-line btn-sm" type="button" data-act="microPad" data-v="ondulatorio">Padrão ondulatório</button>${temMicro ? '<button class="btn btn-line btn-sm" type="button" data-act="microPad" data-v="">Limpar</button>' : ''}</div></div>
    <div class="sec-h"><h3>Semanas do bloco</h3><span>microciclos</span></div>
    ${Array.from({ length: sem }, (_, i) => { const k = micro[i] || '', m = MET.de(mets[i]), ini = PER.somaDias(ef.ini, i * 7), at = S && !S.antes && !S.fim && S.w === i + 1, tp = k ? PER.cfgTipo(a.per.tipos.cfg, PER.microParaTipo(k)) : null;
      return `<div class="block pl-sem${at ? ' at' : ''}"><div class="pl-sh"><b>Semana ${i + 1}</b><span>${dataBR(ini)} a ${dataBR(PER.somaDias(ini, 6))}${at ? ' · agora' : ''}</span></div>
        <div class="pl-seg pl-seg4">${Object.entries(PER.MICROS).map(([t, n]) => `<button type="button" class="pl-${t}${k === t ? ' on' : ''}" data-act="mesoMicro" data-w="${i}" data-v="${t}">${t === 'intro' ? 'Introd.' : t === 'reg' ? 'Regen.' : n}</button>`).join('')}</div>
        ${k ? `<p class="note" style="margin:8px 0 0">${esc(MET.TIPOS[k].d)}${a.per.tipos.on && tp && PER.oQueMuda(tp) ? ` <b>No app do aluno: ${esc(PER.oQueMuda(tp))}.</b>` : a.per.tipos.on ? '' : ' Para o app ajustar séries e carga sozinho, ligue os Tipos de treino abaixo.'}</p>` : ''}
        <label class="campo" style="margin:10px 0 0">Método da semana (opcional)<select data-pl-met="${i}">${metOpcoes(mets[i] || '')}</select></label>
        ${m ? `<div class="pl-met"><span>${esc(MET.resumoLinha(m))}</span><button class="btn btn-line btn-sm" type="button" data-act="metAplicarSem" data-w="${i}">Aplicar no treino</button></div>` : ''}</div>`; }).join('')}
    <p class="note" style="margin:4px 2px 0">O método da semana é a referência da planilha (séries, repetições e % da carga). “Aplicar no treino” troca a prescrição de todos os exercícios de uma vez; antes disso, nada muda.</p>`;
}

/* ---------- Macrociclo: os blocos em sequência ---------- */
function macroHTML(a) {
  const M = a.per.macro, B = PER.blocosDatas(M), tot = PER.semanasMacro(M), hoje = todayISO(), at = PER.blocoEm(M, hoje);
  const sem0 = M.blocos.length && PER.dOk(M.ini) ? Math.floor(PER.difDias(M.ini, hoje) / 7) : -1;
  let c = 0;
  const fita = B.map(x => Array.from({ length: x.sem }, (_, i) => { const k = (x.b.micro || [])[i] || 'base', w = c++; return `<i class="pl-${k}${w === sem0 ? ' at' : ''}${i === 0 ? ' ini' : ''}"></i>`; }).join('')).join('');
  return `<div class="block"><div class="row-sw"><div><h3 style="margin:0">Macrociclo</h3><span class="note">${M.on ? 'Ligado: os blocos entram sozinhos na data de cada um, sem você precisar trocar.' : 'O plano de vários meses: um mesociclo depois do outro. Ligado, o app troca de bloco sozinho na data certa.'}</span></div>${sw('per.macro.on', M.on, 'Usar macrociclo')}</div>
    ${M.on ? `<div class="form" style="margin-top:12px"><label class="campo">Começa em<input type="date" data-pl="per.macro.ini" value="${esc(M.ini)}"></label><div class="campo">Modelo${chipSet('per.macro.modelo', [['linear', 'Linear'], ['ondulatorio', 'Ondulatório']], M.modelo, 'pl-mini')}</div></div>
      <p class="note">${M.modelo === 'ondulatorio' ? 'Ondulatório: as semanas alternam base e choque, com a última regenerativa.' : 'Linear: a carga sobe aos poucos, com choque no fim do bloco e a última semana regenerativa.'} Vale para os blocos novos; em cada bloco você ajusta as semanas.</p>
      ${tot ? `<div class="pl-macro"><div class="pl-mfita" style="--n:${tot}">${fita}</div><div class="pl-mleg">${dataBR(M.ini)}<span>${tot} semanas · ${Math.round(tot / 4.345)} ${Math.round(tot / 4.345) === 1 ? 'mês' : 'meses'}</span>${dataBR(B[B.length - 1].fim)}</div></div>` : ''}` : ''}</div>
    ${M.on ? `${B.map(x => `<div class="block pl-bl${at && at.i === x.i ? ' at' : ''}"><div class="pl-bn">${x.i + 1}</div><div class="pl-bi"><b>${esc(x.b.nome || 'Mesociclo ' + (x.i + 1))}</b><span>${esc(faseDe(x.b.fase)[1])} · ${plur(x.sem, 'semana')} · ${dataBR(x.ini)} a ${dataBR(x.fim)}${at && at.i === x.i ? ' · agora' : ''}</span><div class="pl-fita sm">${Array.from({ length: x.sem }, (_, i) => `<i class="pl-${(x.b.micro || [])[i] || 'base'}"></i>`).join('')}</div></div>
        <div class="pl-ba"><button class="icon-btn" type="button" data-act="macroMove" data-i="${x.i}" data-d="-1" aria-label="Subir" ${x.i === 0 ? 'disabled' : ''}>↑</button><button class="icon-btn" type="button" data-act="macroMove" data-i="${x.i}" data-d="1" aria-label="Descer" ${x.i === B.length - 1 ? 'disabled' : ''}>↓</button><button class="btn btn-line btn-sm" type="button" data-act="macroBloco" data-i="${x.i}">Editar</button></div></div>`).join('')}
      <div class="btns"><button class="btn btn-ink" type="button" data-act="macroBloco" data-i="-1">Adicionar mesociclo</button>${M.blocos.length ? '' : '<button class="btn btn-line" type="button" data-act="macroExemplo">Começar por um exemplo</button>'}</div>
      <div class="pl-leg">${Object.keys(PER.MICROS).map(k => `<span><i class="pl-${k}"></i>${PER.MICROS[k]}</span>`).join('')}<span><i class="at"></i>Hoje</span></div>` : ''}`;
}
function blocoSheet(i) {
  const a = cur(), M = a.per.macro, novo = i < 0, b = novo ? { id: uid(), nome: PER.NOMES_MESO[Math.min(M.blocos.length, PER.NOMES_MESO.length - 1)], fase: 'hipertrofia', sem: 4, micro: PER.microPadrao(4, M.modelo), nota: '' } : clone(M.blocos[i]);
  if (!Array.isArray(b.micro)) b.micro = PER.microPadrao(b.sem, M.modelo);
  const body = () => `<div><span class="lbl">Nome do mesociclo</span><div class="opts" id="blN">${PER.NOMES_MESO.map(n => `<button class="opt sm${b.nome === n ? ' on' : ''}" type="button" data-v="${esc(n)}">${n}</button>`).join('')}</div><label class="campo" style="margin:8px 0 0"><input id="blNome" value="${esc(b.nome)}" placeholder="ou escreva o nome" maxlength="30" aria-label="Nome do mesociclo"></label></div>
    <div><span class="lbl">Fase</span><div class="zm" id="blF">${FASES.filter(f => f[0] !== 'deload').map(([k, t, d]) => `<button type="button" class="zmo${b.fase === k ? ' on' : ''}" data-v="${k}"><b>${t}</b><span>${d}</span></button>`).join('')}</div></div>
    <div class="campo">Semanas<div class="qty" style="margin-top:4px;max-width:200px"><button class="step" type="button" data-sd="-1">−</button><input id="blS" inputmode="numeric" value="${esc(b.sem)}" style="font-size:20px"><button class="step" type="button" data-sd="1">+</button></div></div>
    <div><span class="lbl">Tipo de cada semana</span>${Array.from({ length: b.sem }, (_, w) => `<div class="pl-dia"><div class="pl-dn"><b>S${w + 1}</b></div><div class="pl-seg pl-seg4">${Object.entries(PER.MICROS).map(([t, n]) => `<button type="button" class="pl-${t}${(b.micro[w] || 'base') === t ? ' on' : ''}" data-w="${w}" data-v="${t}">${t === 'intro' ? 'Introd.' : t === 'reg' ? 'Regen.' : n}</button>`).join('')}</div></div>`).join('')}</div>
    <label class="campo" style="margin:0">Recado do bloco para o aluno<textarea id="blNota" placeholder="ex: foco em subir as cargas dos básicos">${esc(b.nota || '')}</textarea></label>`;
  openSheet({ title: novo ? 'Novo mesociclo' : 'Editar mesociclo', tall: true, body: body(),
    foot: `${novo ? '<button class="btn btn-line" type="button" data-act="closeSheet">Cancelar</button>' : '<button class="btn btn-line" type="button" id="blX">Excluir</button>'}<button class="btn btn-ink" type="button" id="blOk">Salvar</button>`,
    onMount: () => { const B = $('shB');
      const ler = () => { b.nome = $('blNome').value.trim(); b.nota = $('blNota').value.trim(); const s = Math.max(1, Math.min(16, parseInt($('blS').value, 10) || 4)); if (s !== b.sem) { b.sem = s; b.micro = PER.microPadrao(s, M.modelo); } };
      const redraw = () => { const st = B.scrollTop; B.innerHTML = body(); B.scrollTop = st; };
      B.addEventListener('click', ev => { const t = ev.target;
        const n = t.closest('#blN .opt'); if (n) { ler(); b.nome = n.dataset.v; return redraw(); }
        const f = t.closest('#blF .zmo'); if (f) { ler(); b.fase = f.dataset.v; return redraw(); }
        const sd = t.closest('[data-sd]'); if (sd) { $('blS').value = Math.max(1, Math.min(16, (parseInt($('blS').value, 10) || 4) + +sd.dataset.sd)); ler(); return redraw(); }
        const m = t.closest('.pl-seg [data-w]'); if (m) { ler(); b.micro[+m.dataset.w] = m.dataset.v; return redraw(); } });
      B.addEventListener('change', ev => { if (ev.target.id === 'blS') { ler(); redraw(); } });
      $('blOk').onclick = () => { ler(); if (!b.nome) b.nome = 'Mesociclo ' + (novo ? M.blocos.length + 1 : i + 1); b.micro = b.micro.slice(0, b.sem); if (novo) M.blocos.push(b); else M.blocos[i] = b; if (!PER.dOk(M.ini)) M.ini = PER.segundaDe(todayISO()); touch(a); closeSheet(); renderPane(); toast('Mesociclo salvo'); };
      const x = $('blX'); if (x) x.onclick = () => { M.blocos.splice(i, 1); touch(a); closeSheet(); renderPane(); toast('Mesociclo excluído'); }; } });
}

/* ---------- recuperação: sugestão para quem sobe carga sem bloco programado ---------- */
P.recCfg = () => PER.recCfg(CFG.rec);
function temProgramado(a) { const ef = P.meso(a), S = mesoStatus(ef); return !!(S && !S.fim) || !!(a.per && a.per.macro && a.per.macro.on && a.per.macro.blocos.length && PER.blocoEm(a.per.macro)); }
P.recDe = a => {
  if (!a || a.exemplo || a._modelo || a.proprio || !a.per) return null;
  if (temProgramado(a)) return null;
  const ult = [a.recUlt, ...(a.mesoHist || []).filter(h => h.fase === 'deload').map(h => h.fim)].filter(PER.dOk).sort().pop() || '';
  return PER.recSugerir({ treinos: (a.registros || {}).treinos || [], cfg: CFG.rec, ultima: ult, adiar: a.recAdia });
};
function recHTML(a) {
  const c = P.recCfg(), s = P.recDe(a);
  return `<div class="sec-h"><h3>Semana de recuperação</h3><span>sugestão automática</span></div>
    <div class="block${s ? ' pl-rec' : ''}">${s ? `<span class="pl-k">Sugestão</span><b style="display:block;margin:2px 0 4px">${esc(primeiroNome(a.dados.nome) || 'O aluno')} treina há ${s.semanas} semanas sem pausa programada</b><span class="note">Nas últimas ${c.sem} semanas foram ${plur(s.treinos, 'treino')} e a carga subiu em ${s.sobe} de ${plur(s.comp, 'exercício')}. Uma semana leve agora ajuda a continuar subindo.</span>
      <div class="btns" style="margin-top:10px"><button class="btn btn-ink" type="button" data-act="recAplicar">Aplicar semana de recuperação</button><button class="btn btn-line" type="button" data-act="recAdiar">Adiar 2 semanas</button></div>`
      : `<span class="note">${c.on ? (temProgramado(a) ? 'Este aluno já tem bloco programado: a sugestão só aparece para quem está sem periodização.' : `A sugestão aparece quando o aluno passa de ${c.sem} semanas sem bloco programado, treinando com constância e subindo carga.`) : 'Sugestão desligada.'}</span>`}
      <div class="pl-recc"><span>Como é a recuperação: <b>${c.s}% das séries</b>, <b>${pcTx(c.c)} da carga</b>${c.rir ? `, RIR <b>${esc(c.rir)}</b>` : ''}, por <b>${plur(c.dias, 'dia')}</b></span><button class="btn btn-line btn-sm" type="button" data-act="recCfg">Configurar</button></div></div>`;
}
function recCfgSheet() {
  const c = Object.assign({}, P.recCfg());
  const body = () => `<p class="note">Vale para todos os alunos sem periodização programada. Você decide em cada caso: o app só avisa.</p>
    <label class="row-sw" style="gap:10px"><span><b>Sugerir recuperação</b><span class="note" style="display:block">Aparece em Hoje e na aba Periodização do aluno.</span></span><span class="switch"><input type="checkbox" id="rcOn" ${c.on ? 'checked' : ''}><i></i></span></label>
    <div><span class="lbl">Sugerir depois de quantas semanas seguidas</span><div class="opts" id="rcSem">${[4, 6, 8, 10, 12].map(v => `<button class="opt${c.sem === v ? ' on' : ''}" type="button" data-v="${v}">${v}</button>`).join('')}</div></div>
    <div><span class="lbl">Séries na recuperação</span><div class="opts" id="rcS">${[40, 50, 60, 70].map(v => `<button class="opt${c.s === v ? ' on' : ''}" type="button" data-v="${v}">${v}%</button>`).join('')}</div></div>
    <div><span class="lbl">Carga na recuperação</span><div class="opts" id="rcC">${[80, 85, 90, 95, 100].map(v => `<button class="opt${c.c === v ? ' on' : ''}" type="button" data-v="${v}">${v}%</button>`).join('')}</div></div>
    <div><span class="lbl">Esforço (RIR)</span><div class="opts" id="rcR">${['2–3', '3–4', ''].map(v => `<button class="opt${c.rir === v ? ' on' : ''}" type="button" data-v="${esc(v)}">${esc(v || 'Não mostrar')}</button>`).join('')}</div></div>
    <div><span class="lbl">Duração</span><div class="opts" id="rcD">${[[5, '5 dias'], [7, '1 semana'], [10, '10 dias'], [14, '2 semanas']].map(([v, t]) => `<button class="opt${c.dias === v ? ' on' : ''}" type="button" data-v="${v}">${t}</button>`).join('')}</div></div>
    <label class="campo" style="margin:0">Recado para o aluno<textarea id="rcT">${esc(c.txt)}</textarea></label>`;
  openSheet({ title: 'Semana de recuperação', tall: true, body: body(), foot: `<button class="btn btn-line" type="button" data-act="closeSheet">Cancelar</button><button class="btn btn-ink" type="button" id="rcOk">Salvar</button>`,
    onMount: () => { const B = $('shB'); const mapa = { rcSem: 'sem', rcS: 's', rcC: 'c', rcD: 'dias' };
      B.addEventListener('click', ev => { const o = ev.target.closest('.opts .opt'); if (!o) return; const g = o.parentElement.id; if (g === 'rcR') c.rir = o.dataset.v; else if (mapa[g]) c[mapa[g]] = +o.dataset.v; else return; o.parentElement.querySelectorAll('.opt').forEach(x => x.classList.toggle('on', x === o)); });
      $('rcOk').onclick = () => { c.on = $('rcOn').checked; c.txt = $('rcT').value.trim() || PER.REC_PAD.txt; CFG.rec = { on: c.on, sem: c.sem, s: c.s, c: c.c, rir: c.rir, dias: c.dias, txt: c.txt }; saveCfg(); closeSheet(); render(); toast('Recuperação configurada'); }; } });
}
function recAplicar(a) {
  const c = P.recCfg(), hoje = todayISO();
  confirmar({ title: 'Aplicar a semana de recuperação?', text: `Começa hoje e dura ${plur(c.dias, 'dia')}: ${c.s}% das séries e ${pcTx(c.c)} da carga. O aluno vê o aviso no app e as metas já ajustadas. Depois disso o treino volta ao normal sozinho.`, ok: 'Aplicar', onOk: () => {
    P.garantir(a); const ant = a.treino.meso;
    if (ant) a.mesoHist = [{ fase: ant.fase, ini: ant.ini, sem: ant.sem, fim: hoje }, ...(a.mesoHist || []).filter(h => h.ini !== ant.ini)].slice(0, 24);
    a.treino.meso = { fase: 'deload', ini: hoje, sem: Math.max(1, Math.round(c.dias / 7)), deload: false, nota: c.txt, micro: Array(Math.max(1, Math.round(c.dias / 7))).fill('reg') };
    if (!a.per.tipos.on) { a.per.tipos.on = true; a.per.tipos.cfg.reg = { s: c.s, c: c.c, rir: c.rir }; }
    a.recUlt = hoje; delete a.recAdia; touch(a); render(); toast('Semana de recuperação aplicada. Envie o protocolo para o aluno ver.'); } });
}
/* entra na lista de tarefas de Hoje */
P.pend = (L, at) => { if (!P.recCfg().on) return; at.forEach(a => { let s = null; try { s = P.recDe(a); } catch (e) {} if (!s) return;
  L.push({ k: `rec:${a.id}:${PER.segundaDe(todayISO())}`, tipo: 'rec', ord: 3, t: `Semana de recuperação para ${primeiroNome(a.dados.nome)}?`, s: `${s.semanas} semanas seguidas, carga subindo em ${s.sobe} de ${plur(s.comp, 'exercício')}, sem bloco programado.`, ir: () => irAluno(a, 'period'), bt: 'Ver' }); }); };

/* ================= métodos: biblioteca, escolha e método próprio ================= */
P.metTag = x => { const m = x.met && MET.de(x.met); return m ? `<span class="tag pl-mt" title="${esc(m.o || m.n)}">${esc(m.n)}</span>` : ''; };
function metItem(m, sel) {
  return `<details class="pl-mi${sel === m.c ? ' on' : ''}" data-c="${esc(m.c)}"><summary><div><b>${esc(m.n)}</b><span>${esc(MET.resumoLinha(m))}</span></div><div class="pl-mtg"><i class="pl-cod">${esc(m.c)}</i>${tagTipo(m.t)}</div></summary>
    <div class="pl-mb"><p>${esc(m.q || '')}</p>${(m.p || []).length ? `<ol>${m.p.map(t => `<li>${esc(t)}</li>`).join('')}</ol>` : ''}${m.a ? `<p class="pl-av">${esc(m.a)}</p>` : ''}${m.nc ? `<p class="pl-nc">${esc(m.nc)}</p>` : ''}${m.o ? `<p class="pl-or">Na planilha: ${esc(m.o)} · código ${esc(m.c)}</p>` : ''}
      <div class="btns"><button class="btn btn-ink btn-sm" type="button" data-usar="${esc(m.c)}">Usar este método</button>${m.meu ? `<button class="btn btn-line btn-sm" type="button" data-edmet="${esc(m.c)}">Editar</button>` : ''}</div></div></details>`;
}
/* cb(cod) recebe o código escolhido ('' = tirar o método); sem cb, a folha é só de consulta */
P.metPicker = (sel, cb, cancel) => {
  let q = '', tp = '', saiu = false;
  const ir = fn => { saiu = true; swapSheet(fn); };
  const lista = () => { const nq = norm(q); const L = MET.todos().filter(m => (!tp || m.t === tp) && (!nq || norm(m.n + ' ' + (m.o || '') + ' ' + m.c + ' ' + (m.q || '')).includes(nq)));
    return MET.FAMS.concat([['meu', 'Meus métodos', 'Criados por você.']]).map(([f, t, d]) => { const X = L.filter(m => m.f === f); return X.length ? `<div class="pl-fam"><h4>${esc(t)}</h4><span>${esc(d)}</span></div>${X.map(m => metItem(m, sel)).join('')}` : ''; }).join('') || '<div class="empty"><b>Nada encontrado</b>Tente outro nome ou limpe o filtro.</div>'; };
  openSheet({ title: 'Métodos de treino', tall: true,
    body: `<p class="note">${MET.todos().length} métodos do seu banco de dados, com o passo a passo que o aluno vai ver. Toque para abrir.</p><input class="busca" type="search" id="mtQ" placeholder="Buscar: pirâmide, drop, cluster, B2..." autocomplete="off" aria-label="Buscar método">
      <div class="opts scroll" id="mtT"><button class="opt on" type="button" data-v="">Todos</button>${Object.entries(MET.TIPOS).map(([k, t]) => `<button class="opt" type="button" data-v="${k}">${esc(t.n)}</button>`).join('')}</div><div id="mtL">${lista()}</div>`,
    onClose: () => { if (!saiu && cancel) setTimeout(cancel, 215); },
    foot: `<button class="btn btn-line" type="button" id="mtNovo">Criar método</button>${cb && sel ? '<button class="btn btn-line" type="button" id="mtSem">Tirar o método</button>' : '<button class="btn btn-ink" type="button" data-act="closeSheet">Fechar</button>'}`,
    onMount: () => { const B = $('shB');
      $('mtQ').oninput = e => { q = e.target.value; $('mtL').innerHTML = lista(); };
      B.addEventListener('click', ev => { const t = ev.target.closest('#mtT .opt'); if (t) { tp = t.dataset.v; B.querySelectorAll('#mtT .opt').forEach(o => o.classList.toggle('on', o === t)); $('mtL').innerHTML = lista(); return; }
        const u = ev.target.closest('[data-usar]'); if (u) { if (!cb) return toast('Para usar, abra um exercício do treino e toque em “Usar um método”.'); const c = u.dataset.usar; return ir(() => cb(c)); }
        const e = ev.target.closest('[data-edmet]'); if (e) return ir(() => metNovoSheet(e.dataset.edmet, () => P.metPicker(sel, cb, cancel))); });
      $('mtNovo').onclick = () => ir(() => metNovoSheet('', () => P.metPicker(sel, cb, cancel)));
      const s = $('mtSem'); if (s) s.onclick = () => ir(() => cb('')); } });
};
function metNovoSheet(cod, volta) {
  const L = CFG.metodos = Array.isArray(CFG.metodos) ? CFG.metodos : [], ed = L.find(m => m.c === cod);
  const m = ed ? clone(ed) : { c: '', n: '', t: 'base', s: [3, 3], d: '1 min 30 s', q: '', p: [] };
  let saiu = false; const ir = fn => { saiu = true; swapSheet(fn); };
  const repsTxt = m.sets ? m.sets.map(s => s[0]).join('-') : m.fx ? (m.fx[0] === m.fx[1] ? String(m.fx[0]) : m.fx[0] + ' a ' + m.fx[1]) : '', pcTxt0 = m.sets ? m.sets.map(s => s[1]).join('-') : m.fx ? (m.fx[2] === m.fx[3] ? String(m.fx[2]) : m.fx[2] + '-' + m.fx[3]) : '';
  openSheet({ title: ed ? 'Editar método' : 'Criar método', tall: true,
    body: `<p class="note">O método entra na sua biblioteca, em “Meus métodos”, e aparece para o aluno com o passo a passo que você escrever.</p>
      <div class="form"><label class="campo">Nome<input id="mnN" value="${esc(m.n)}" maxlength="50" placeholder="ex: Pico isométrico 10 s"></label><label class="campo">Código<input id="mnC" value="${esc(m.c)}" maxlength="8" placeholder="ex: CPC1" ${ed ? 'disabled' : ''}></label></div>
      <div><span class="lbl">Tipo de semana em que entra</span><div class="opts" id="mnT">${Object.entries(MET.TIPOS).map(([k, t]) => `<button class="opt${m.t === k ? ' on' : ''}" type="button" data-v="${k}">${esc(t.n)}</button>`).join('')}</div></div>
      <div class="form"><label class="campo">Séries<input id="mnS" inputmode="numeric" value="${esc(m.sets ? m.sets.length : m.S || m.s[0])}"></label><label class="campo">Descanso<select id="mnD">${DESCS.map(d => `<option${d === m.d ? ' selected' : ''}>${d}</option>`).join('')}</select></label></div>
      <label class="campo" style="margin:0">Repetições<input id="mnR" value="${esc(repsTxt)}" placeholder="10 a 12   ou   15-12-10-8"><span class="hint">Uma faixa (10 a 12) para séries iguais, ou uma por série separadas por traço.</span></label>
      <label class="campo" style="margin:0">% da carga máxima (opcional)<input id="mnP" value="${esc(pcTxt0)}" placeholder="80-75   ou   70-75-80-85"><span class="hint">Na mesma ordem das repetições. Em branco, o app usa a tabela (10 reps = 80%, 12 = 75%...).</span></label>
      <label class="campo" style="margin:0">Resumo em uma linha<input id="mnQ" value="${esc(m.q || '')}" maxlength="140"></label>
      <label class="campo" style="margin:0">Passo a passo para o aluno (um passo por linha)<textarea id="mnPs" rows="5" placeholder="Faça 10 repetições.&#10;Segure 10 segundos no ponto mais difícil.">${esc((m.p || []).join('\n'))}</textarea></label>`,
    foot: `${ed ? '<button class="btn btn-line" type="button" id="mnX">Excluir</button>' : '<button class="btn btn-line" type="button" id="mnV">Voltar</button>'}<button class="btn btn-ink" type="button" id="mnOk">Salvar</button>`,
    onClose: () => { if (!saiu) setTimeout(volta, 215); },
    onMount: () => { const B = $('shB');
      B.addEventListener('click', ev => { const o = ev.target.closest('#mnT .opt'); if (o) { m.t = o.dataset.v; B.querySelectorAll('#mnT .opt').forEach(x => x.classList.toggle('on', x === o)); } });
      const v = $('mnV'); if (v) v.onclick = () => ir(volta);
      const x = $('mnX'); if (x) x.onclick = () => { CFG.metodos = L.filter(z => z.c !== cod); saveCfg(); MET.usarProprios(CFG.metodos); toast('Método excluído'); ir(volta); };
      $('mnOk').onclick = () => {
        const n = $('mnN').value.trim(), c = (ed ? cod : $('mnC').value.trim().toUpperCase().replace(/[^A-Z0-9 ]/g, '')) || ''; if (!n) return toast('Dê um nome ao método');
        const cc = c || ('M' + (L.length + 1)); if (!ed && MET.de(cc)) return toast('Já existe um método com esse código');
        const R = ($('mnR').value.match(/\d+/g) || []).map(Number).filter(r => r > 0 && r <= 100), faixa = /\ba\b|–|até/i.test($('mnR').value) && R.length === 2, PC = ($('mnP').value.match(/\d+(?:[.,]\d+)?/g) || []).map(num);
        if (!R.length) return toast('Escreva as repetições');
        const o = { c: cc, n, f: 'meu', t: m.t, d: $('mnD').value, q: $('mnQ').value.trim(), p: $('mnPs').value.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 10) }, S = Math.max(1, Math.min(12, parseInt($('mnS').value, 10) || 3));
        if (faixa || R.length === 1) { const a0 = R[0], b0 = R[R.length - 1]; o.s = [S, S]; o.S = S; o.fx = [Math.min(a0, b0), Math.max(a0, b0), PC[0] || MET.pctDeReps(Math.min(a0, b0)), PC[1] || PC[0] || MET.pctDeReps(Math.max(a0, b0))]; }
        else { o.sets = R.slice(0, 10).map((r, i) => [r, PC[i] || MET.pctDeReps(r)]); o.s = [o.sets.length, o.sets.length]; }
        o.dp = o.d; CFG.metodos = [...L.filter(z => z.c !== cc), o]; saveCfg(); MET.usarProprios(CFG.metodos); toast('Método salvo na sua biblioteca'); ir(volta); }; } });
}
/* cargas de referência do método para este aluno, a partir do que ele já registrou */
P.cargasHTML = (a, x) => {
  if (!x.pcs || !x.pcs.length) return '';
  const H = histDe(a), h = H.porUid[x.uid] || H.porEx[x.exId], S = h ? h.sets.filter(z => num(z.kg) > 0 && parseInt(z.reps, 10) > 0 && (!z.rot || /^\d+$/.test(z.rot))) : [];
  const best = S.length ? Math.max(...S.map(z => MET.rm(z.kg, z.reps) || 0)) : 0;
  if (!(best > 0)) return `<p class="note pl-cg">Sem registro de carga deste exercício ainda. Depois do primeiro treino anotado, o app calcula a carga de cada série a partir da carga máxima estimada.</p>`;
  const eq = (exById(x.exId) || {}).eq || x.eq || '', C = MET.cargas(x, best).map(v => v ? PER.arredKg(v, eq) : v);
  return `<p class="note pl-cg"><b>Cargas de referência</b> (máxima estimada: ${kgTx(best)} kg, pelo treino de ${dataBR(h.data)}): ${x.fmt === 'cluster' ? kgTx(C[0]) + ' kg' : [...new Set(C.map(kgTx))].length === 1 ? kgTx(C[0]) + ' kg em todas as séries' : C.map((v, i) => `S${i + 1} ${kgTx(v)} kg`).join(' · ')}</p>`;
};
/* aplica o método da semana em todos os exercícios do treino */
function metAplicarSem(a, w) {
  const dono = donoDoMeso(a), m = MET.de((dono.mets || [])[w]); if (!m) return;
  const n = DIAS.reduce((s, [k]) => s + a.treino.dias[k].ex.length, 0); if (!n) return toast('Monte o treino primeiro');
  confirmar({ title: `Aplicar “${esc(m.n)}” em todo o treino?`, text: `Os ${n} exercícios da semana passam a ter ${MET.resumoLinha(m)}. Aquecimento, feeders, observações e a opção “ou” ficam como estão. Dá para ajustar um a um depois.`, ok: 'Aplicar', onOk: () => {
    DIAS.forEach(([k]) => a.treino.dias[k].ex.forEach(x => { MET.aplicar(x, m.c); delete x.bi; })); touch(a); renderPane(); toast(`Método aplicado em ${plur(n, 'exercício')}`); } });
}

/* ================= exercícios em lista (montagem do treino) ================= */
P.vista = () => (UI.exVista === 'lista' ? 'lista' : 'cheio');
P.vistaHTML = n => (n ? `<div class="pl-vista" role="group" aria-label="Como ver os exercícios"><button type="button" class="${P.vista() === 'lista' ? 'on' : ''}" data-act="exVista" data-v="lista">Lista</button><button type="button" class="${P.vista() === 'cheio' ? 'on' : ''}" data-act="exVista" data-v="cheio">Completo</button></div>` : '');
P.exLinha = (x, i, n, rir, b) => {
  const meta = [fmtLabel(x), x.fmt !== 'cluster' ? x.reps + ' reps' : '', rir ? rirTxt(x.rir) : ''].filter(Boolean).join(' · ');
  return `<article class="ex pl-min${b ? ' bi bi' + b.pos : ''}"><button class="pl-ml" type="button" data-act="exAbre" data-i="${i}" aria-label="Abrir ${esc(x.n)}"><span class="ex-n">${b ? b.l + b.pos : i + 1}</span><span class="pl-mn"><b>${esc(x.n)}</b><i>${esc(meta)}${x.met && MET.de(x.met) ? ' · ' + esc(MET.de(x.met).n) : ''}</i></span></button>
    <button class="icon-btn" type="button" data-act="moveEx" data-i="${i}" data-d="-1" aria-label="Subir" ${i === 0 ? 'disabled' : ''}>↑</button><button class="icon-btn" type="button" data-act="moveEx" data-i="${i}" data-d="1" aria-label="Descer" ${i === n - 1 ? 'disabled' : ''}>↓</button><button class="icon-btn" type="button" data-act="editEx" data-i="${i}" aria-label="Editar ${esc(x.n)}">✎</button></article>`;
};

/* ================= treino presencial: a sessão na mão do treinador ================= */
P.modoChips = () => { const n = ALUNOS.filter(a => !a.exemplo && ehPres(a)).length, m = ['online', 'presencial'].includes(UI.modo) ? UI.modo : '';
  return `<div class="pl-modo" role="group" aria-label="Modalidade">${[['', 'Todos'], ['online', 'On-line'], ['presencial', 'Presencial' + (n ? ' · ' + n : '')]].map(([v, t]) => `<button type="button" class="${m === v ? 'on' : ''}" data-act="flModo" data-v="${v}">${t}</button>`).join('')}</div>`; };
P.passaModo = a => !['online', 'presencial'].includes(UI.modo) || a.exemplo || (ehPres(a) ? 'presencial' : 'online') === UI.modo;
P.tagModo = a => (ehPres(a) ? ' <span class="tag pl-pres">presencial</span>' : '');
const chaveSess = (a, k, d) => `mgcons.pres.${a.id}.${k}.${d}`;
function tipoHoje(a, k) { return PER.tipoDoDia(PER.publicar(a) || {}, P.meso(a), k, todayISO()); }
/* o que o treinador vai propor em cada série: método (% da máxima), progressão do dia ou a última sessão, ajustado pelo tipo do treino */
function proposta(a, k, x, H, tp) {
  const h = H.porUid[x.uid] || H.porEx[x.exId] || null, n0 = Math.max(1, parseInt(x.series, 10) || 1), eq = (exById(x.exId) || {}).eq || x.eq || '';
  const rot = x.fmt && x.fmt !== 'normal' ? rotulosSeries(x) : null, n = rot ? rot.length : PER.seriesTipo(n0, tp);
  const S = h ? h.sets.filter(z => num(z.kg) > 0 && (!z.rot || /^\d+$/.test(z.rot))) : [], best = S.length ? Math.max(...S.map(z => MET.rm(z.kg, z.reps) || 0)) : 0;
  const repsDe = i => (x.fmt === 'cluster' ? String((x.cl || {}).r || '') : String(svDe(x, Math.min(i, n0 - 1)).r || x.reps || ''));
  let kgs = Array(n).fill(0), origem = '', dica = '';
  if (x.pcs && best > 0) { kgs = kgs.map((_, i) => PER.arredKg(best * (MET.pctSerie(x, i) || 0) / 100, eq)); origem = 'pelo método'; }
  else if (S.length) { const ult = i => num((S[Math.min(i, S.length - 1)] || {}).kg) || 0; let f = 1;
    if (a.per.prog.on) { const fx = (String(x.reps || '').match(/\d+/g) || []).map(Number), nS = ((a.registros || {}).treinos || []).filter(t => t.dia === k && (!PER.dOk(a.per.prog.ini) || t.data >= a.per.prog.ini)).length, mp = PER.metaProg(a.per.prog, h, nS, eq, fx.length ? [Math.min(...fx), Math.max(...fx)] : null);
      if (mp) { dica = mp.txt.replace(/<[^>]+>/g, ''); if (mp.modo === 'carga' && mp.de > 0) f = mp.kg / mp.de; } origem = 'pela progressão'; } else origem = 'última sessão';
    kgs = kgs.map((_, i) => PER.arredKg(ult(i) * f, eq)); }
  if (tp && tp.c !== 100) kgs = kgs.map(v => (v ? PER.cargaTipo(v, tp, eq) : v));
  return { n, rot, kgs, reps: Array.from({ length: n }, (_, i) => repsDe(i)), h, origem, dica };
}
P.presBloco = a => {
  if (!ehPres(a) || a._modelo) return '';
  const k = UI.dia, dia = a.treino.dias[k], tem = dia.ex.length, rasc = lsGet(chaveSess(a, k, todayISO()), null);
  const S = ((a.registros || {}).treinos || []).filter(t => t.pres).slice(0, 4);
  return `<div class="block pl-pb"><span class="pl-k">Treino presencial</span><b style="display:block;margin:2px 0 4px">${tem ? `Sessão de ${diaNome(k).toLowerCase()}${dia.nome ? ' · ' + esc(dia.nome) : ''}` : diaNome(k) + ' sem treino montado'}</b>
    <span class="note">Na sessão você vê a carga proposta de cada série, anota o que o aluno fez, escreve as suas observações e fecha com o relatório.</span>
    <div class="btns" style="margin-top:10px"><button class="btn btn-ink" type="button" data-act="presAbrir" ${tem ? '' : 'disabled'}>${rasc ? 'Continuar a sessão' : 'Iniciar sessão'}</button></div>
    ${S.length ? `<div class="pl-hs">${S.map(t => `<button type="button" data-act="presRel" data-id="${esc(t.id)}"><b>${dataBR(t.data)}</b><span>${esc(t.nomeDia || diaNome(t.dia))}</span><i>relatório ›</i></button>`).join('')}</div>` : ''}</div>`;
};
function sessaoSheet(a, k) {
  P.garantir(a); const dia = a.treino.dias[k], hoje = todayISO(), key = chaveSess(a, k, hoje), H = histDe(a), tp = tipoHoje(a, k), rir = a.treino.usarRIR;
  const D = lsGet(key, null) || { ini: Date.now(), ex: {}, ab: '' };
  const PR = dia.ex.map(x => proposta(a, k, x, H, tp));
  const guardar = () => lsSet(key, D);
  const dEx = x => (D.ex[x.uid] = D.ex[x.uid] || { sets: [], nota: '' });
  const feitas = (x, i) => dEx(x).sets.filter(z => z && z.ok).length;
  const exHTML = (x, i) => { const p = PR[i], d = dEx(x), ab = D.ab === x.uid, f = feitas(x, i), kg0 = p.kgs.find(Boolean), m = x.met && MET.de(x.met);
    const ur = [...new Set(p.reps.filter(Boolean))];
    const res = `${p.rot ? fmtLabel(x) : p.n + ' × ' + (ur.length > 1 ? p.reps.join('·') : ur[0] || '')}${kg0 ? ' · ' + ([...new Set(p.kgs.filter(Boolean).map(kgTx))].length === 1 ? kgTx(kg0) + ' kg' : p.kgs.filter(Boolean).map(kgTx).join(' / ') + ' kg') : ' · carga a definir'}`;
    return `<section class="ps-ex${ab ? ' ab' : ''}${f >= p.n ? ' ok' : ''}" data-i="${i}"><button class="ps-h" type="button" data-ps="abre"><span class="ps-n">${i + 1}</span><span class="ps-t"><b>${esc(x.n)}</b><i>${esc(res)}</i></span><span class="ps-ck" aria-hidden="true">${f >= p.n ? '✓' : f ? f + '/' + p.n : ''}</span></button>
      ${ab ? `<div class="ps-b">${p.origem ? `<p class="ps-or">Proposta ${esc(p.origem)}${p.h ? ` · última vez (${dataBR(p.h.data)}): ${esc(p.h.sets.filter(z => z.kg || z.reps).map(z => `${z.kg || '–'}×${z.reps || '–'}`).join(', '))}` : ''}</p>` : '<p class="ps-or">Primeira vez neste exercício: anote a carga usada para o app propor as próximas.</p>'}
        ${p.dica ? `<p class="ps-or">${esc(p.dica)}</p>` : ''}
        <div class="ps-hd"><span></span><span>Proposta</span><span>Carga feita</span><span>Reps</span><span></span></div>
        ${Array.from({ length: Math.max(p.n, d.sets.length) }, (_, j) => { const z = d.sets[j] || {}, rt = (p.rot && p.rot[j]) || String(j + 1), pk = p.kgs[Math.min(j, p.kgs.length - 1)], prp = p.reps[Math.min(j, p.reps.length - 1)];
          return `<div class="ps-r${z.ok ? ' ok' : ''}" data-j="${j}"><b>${esc(rt)}</b><span class="ps-p">${pk ? kgTx(pk) + ' kg' : '–'}${prp ? ' × ' + esc(prp) : ''}</span><input class="ps-kg" inputmode="decimal" value="${esc(z.kg || '')}" placeholder="${pk ? kgTx(pk) : 'kg'}" aria-label="Carga feita, série ${esc(rt)}"><input class="ps-rp" inputmode="numeric" value="${esc(z.reps || '')}" placeholder="${esc(String(prp).replace(/\D.*$/, '') || 'reps')}" aria-label="Repetições, série ${esc(rt)}"><button type="button" class="ps-ok" data-ps="ok" aria-pressed="${z.ok ? 'true' : 'false'}" aria-label="Marcar série ${esc(rt)}">✓</button></div>`; }).join('')}
        <div class="ps-ac"><button type="button" class="link" data-ps="mais">+ série</button>${m ? `<button type="button" class="link" data-ps="como">Como fazer: ${esc(m.n)}</button>` : ''}<span class="grow"></span><span class="note">${esc([rir ? rirTxt(x.rir) : '', x.desc ? 'descanso ' + x.desc : ''].filter(Boolean).join(' · '))}</span></div>
        ${x.obs ? `<p class="ex-nota">${esc(x.obs)}</p>` : ''}
        <textarea class="ps-nt" rows="2" placeholder="Sua anotação: execução, ajuste, dor, o que mudar na próxima...">${esc(d.nota || '')}</textarea></div>` : ''}</section>`; };
  const corpo = () => `<div class="ps-top"><b>${esc(primeiroNome(a.dados.nome))} · ${esc(dia.nome || diaNome(k))}</b><span>${dataBR(hoje)}${tp ? ' · treino ' + esc(tp.n.toLowerCase()) + (PER.oQueMuda(tp) ? ' (' + esc(PER.oQueMuda(tp)) + ')' : '') : ''}</span></div>
    <div class="ps-pg"><i style="width:${Math.round(100 * dia.ex.filter((x, i) => feitas(x, i) >= PR[i].n).length / Math.max(1, dia.ex.length))}%"></i></div>
    ${dia.ex.map(exHTML).join('')}`;
  openSheet({ title: 'Sessão presencial', tall: true, nopad: false, body: corpo(),
    foot: `<button class="btn btn-line" type="button" id="psSai">Sair e continuar depois</button><button class="btn btn-ink" type="button" id="psFim">Encerrar sessão</button>`,
    onMount: () => { const B = $('shB');
      const redraw = () => { const st = B.scrollTop; B.innerHTML = corpo(); B.scrollTop = st; };
      const ler = sec => { const x = dia.ex[+sec.dataset.i], d = dEx(x); sec.querySelectorAll('.ps-r').forEach(r => { const j = +r.dataset.j; d.sets[j] = { kg: r.querySelector('.ps-kg').value.trim().replace(',', '.'), reps: r.querySelector('.ps-rp').value.trim(), ok: r.classList.contains('ok') ? 1 : 0 }; }); const nt = sec.querySelector('.ps-nt'); if (nt) d.nota = nt.value; guardar(); };
      B.addEventListener('input', ev => { const sec = ev.target.closest('.ps-ex'); if (sec) ler(sec); });
      B.addEventListener('click', ev => { const t = ev.target.closest('[data-ps]'); if (!t) return; const sec = t.closest('.ps-ex'), i = +sec.dataset.i, x = dia.ex[i], p = PR[i], ac = t.dataset.ps;
        if (ac === 'abre') { if (D.ab === x.uid) ler(sec); D.ab = D.ab === x.uid ? '' : x.uid; guardar(); return redraw(); }
        ler(sec); const d = dEx(x);
        if (ac === 'ok') { const r = t.closest('.ps-r'), j = +r.dataset.j, z = d.sets[j]; if (z.ok) z.ok = 0; else { const pk = p.kgs[Math.min(j, p.kgs.length - 1)]; if (!z.kg && pk) z.kg = String(pk); if (!z.reps) { const n = String(p.reps[Math.min(j, p.reps.length - 1)] || '').match(/\d+/); if (n) z.reps = n[0]; } z.ok = 1; }
          guardar(); if (feitas(x, i) >= p.n && dia.ex[i + 1] && !d.nota) { /* terminou: abre o próximo */ D.ab = dia.ex[i + 1].uid; guardar(); } return redraw(); }
        if (ac === 'mais') { d.sets.push({ kg: '', reps: '', ok: 0 }); while (d.sets.length < p.n + 1) d.sets.push({ kg: '', reps: '', ok: 0 }); guardar(); return redraw(); }
        if (ac === 'como') { const dv = document.createElement('div'); dv.className = 'ps-como'; dv.innerHTML = comoFazer(x, { rir, eq: (exById(x.exId) || {}).eq }); const ant = sec.querySelector('.ps-como'); if (ant) ant.remove(); else sec.querySelector('.ps-ac').insertAdjacentElement('afterend', dv); } });
      $('psSai').onclick = () => { const ab = B.querySelector('.ps-ex.ab'); if (ab) ler(ab); closeSheet(); renderPane(); toast('Sessão guardada neste aparelho'); };
      $('psFim').onclick = () => { const ab = B.querySelector('.ps-ex.ab'); if (ab) ler(ab);
        if (!dia.ex.some(x => dEx(x).sets.some(z => z && (z.kg || z.reps)))) return toast('Anote pelo menos uma série antes de encerrar');
        swapSheet(() => fimSheet(a, k, D, PR, tp, key)); }; } });
}
function fimSheet(a, k, D, PR, tp, key) {
  const dia = a.treino.dias[k], min0 = Math.max(5, Math.min(240, Math.round((Date.now() - (D.ini || Date.now())) / 60000)));
  let pse = D.pse != null ? D.pse : '';
  openSheet({ title: 'Encerrar a sessão', tall: true,
    body: `<div><span class="lbl">Esforço da sessão (0 = muito leve, 10 = máximo)</span><div class="pl-pse" id="fmP">${[...Array(11)].map((_, i) => `<button type="button" data-v="${i}" class="${String(pse) === String(i) ? 'on' : ''}">${i}</button>`).join('')}</div></div>
      <label class="campo" style="margin:0">Duração (min)<input id="fmM" inputmode="numeric" value="${esc(D.min || min0)}"></label>
      <label class="campo" style="margin:0">Observações da sessão<textarea id="fmO" rows="4" placeholder="Como o aluno chegou, o que evoluiu, o que ajustar no próximo treino...">${esc(D.obs || '')}</textarea></label>
      <p class="note">Ao salvar, as cargas entram na evolução do aluno e a próxima sessão já parte delas.</p>`,
    foot: `<button class="btn btn-line" type="button" id="fmV">Voltar à sessão</button><button class="btn btn-ink" type="button" id="fmOk">Salvar e ver o relatório</button>`,
    onMount: () => {
      $('fmP').onclick = ev => { const b = ev.target.closest('button'); if (!b) return; pse = pse === b.dataset.v ? '' : b.dataset.v; $('fmP').querySelectorAll('button').forEach(o => o.classList.toggle('on', o.dataset.v === String(pse))); };
      const guarda = () => { D.pse = pse; D.min = $('fmM').value; D.obs = $('fmO').value; lsSet(key, D); };
      $('fmV').onclick = () => { guarda(); swapSheet(() => sessaoSheet(a, k)); };
      $('fmOk').onclick = () => { guarda(); const hoje = todayISO(), R = a.registros = a.registros || {}; R.treinos = R.treinos || [];
        const ant = R.treinos.find(t => t.pres && t.data === hoje && t.dia === k);
        const reg = { id: ant ? ant.id : 'p' + uid(), data: hoje, dia: k, nomeDia: dia.nome || diaNome(k), em: new Date().toISOString(), pres: 1,
          exs: dia.ex.map((x, i) => { const d = D.ex[x.uid] || { sets: [] }, p = PR[i], rot = p.rot;
            const sets = (d.sets || []).map((z, j) => { const o = { kg: String(z.kg || ''), reps: String(z.reps || '') }; if (rot && rot[j] && !/^\d+$/.test(rot[j])) o.rot = rot[j]; return o; }); while (sets.length && !sets[sets.length - 1].kg && !sets[sets.length - 1].reps) sets.pop();
            const o = { uid: x.uid, exId: x.exId, n: x.n, nota: String(d.nota || '').trim().slice(0, 1000), sets, prop: { n: p.n, kg: p.kgs.slice(0, 12), reps: p.reps.slice(0, 12) } }; if (x.met) o.met = x.met; return o; }).filter(x => x.sets.length || x.nota) };
        if (pse !== '') reg.pse = +pse; const mn = parseInt(D.min, 10); if (mn > 0 && mn <= 400) reg.min = mn; if (String(D.obs || '').trim()) reg.obs = String(D.obs).trim().slice(0, 2000); if (tp) reg.tipo = tp.k;
        R.treinos = [reg, ...R.treinos.filter(t => t.id !== reg.id)].sort((x, y) => String(y.data).localeCompare(String(x.data)));
        lsDel(key); touch(a); renderPane(); swapSheet(() => P.relSessao(a, reg)); }; } });
}
/* comparação da série feita com a proposta: 1 acima, 0 igual, -1 abaixo */
function relEx(x) {
  const P0 = x.prop || { kg: [], reps: [] }, S = x.sets.filter(z => z.kg || z.reps);
  const vol = S.reduce((s, z) => s + (num(z.kg) || 0) * (parseInt(z.reps, 10) || 0), 0);
  const pk = Math.max(0, ...P0.kg.map(v => num(v) || 0)), fk = Math.max(0, ...S.map(z => num(z.kg) || 0));
  const st = !pk || !fk ? null : fk > pk * 1.005 ? 1 : fk < pk * 0.995 ? -1 : 0;
  const ur = [...new Set((P0.reps || []).filter(Boolean))];
  const propTx = pk ? `${P0.n || S.length} × ${ur.length > 1 ? P0.reps.join('·') : ur[0] || '–'} com ${[...new Set(P0.kg.filter(Boolean).map(kgTx))].join(' / ')} kg` : '';
  const feitoTx = S.map(z => `${z.kg ? kgTx(num(z.kg)) : '–'}×${z.reps || '–'}`).join(', ');
  return { vol, st, propTx, feitoTx, n: S.length };
}
function relTexto(a, t) {
  const L = [`Relatório da sessão · ${dataBR(t.data)}`, `${a.dados.nome} · ${t.nomeDia}${t.tipo ? ' · treino ' + PER.TIPOS[t.tipo].n.toLowerCase() : ''}${t.min ? ' · ' + t.min + ' min' : ''}${t.pse != null ? ' · esforço ' + t.pse + '/10' : ''}`, ''];
  let series = 0, vol = 0; t.exs.forEach(x => { const r = relEx(x); series += r.n; vol += r.vol; L.push(`${r.st === 1 ? '▲' : r.st === -1 ? '▼' : '•'} ${x.n}: ${r.feitoTx || 'sem carga anotada'}${r.propTx ? ` (proposta: ${r.propTx})` : ''}`); if (x.nota) L.push(`   ${x.nota}`); });
  L.push('', `Séries feitas: ${series} · Volume: ${Math.round(vol).toLocaleString('pt-BR')} kg`); if (t.obs) L.push('', 'Observações: ' + t.obs);
  return L.join('\n');
}
P.relSessao = (a, t) => {
  const R = t.exs.map(x => Object.assign(relEx(x), { x })), series = R.reduce((s, r) => s + r.n, 0), vol = R.reduce((s, r) => s + r.vol, 0), ac = R.filter(r => r.st === 1).length, ab = R.filter(r => r.st === -1).length, ig = R.filter(r => r.st === 0).length;
  openSheet({ title: 'Relatório da sessão', tall: true,
    body: `<div class="ps-top"><b>${esc(a.dados.nome)}</b><span>${dataBR(t.data)} · ${esc(t.nomeDia)}${t.tipo ? ' · treino ' + esc(PER.TIPOS[t.tipo].n.toLowerCase()) : ''}</span></div>
      <div class="stats"><div class="stat"><span class="n">${series}</span><span class="l">séries feitas</span></div><div class="stat"><span class="n">${Math.round(vol).toLocaleString('pt-BR')}</span><span class="l">kg de volume</span></div><div class="stat"><span class="n">${t.min ? t.min + ' min' : '–'}</span><span class="l">${t.pse != null ? 'esforço ' + t.pse + '/10' : 'duração'}</span></div></div>
      ${ac + ab + ig ? `<div class="pl-cmp"><span class="up"><b>${ac}</b>acima da proposta</span><span><b>${ig}</b>na proposta</span><span class="dn"><b>${ab}</b>abaixo</span></div>` : ''}
      ${R.map(r => `<div class="pl-rx"><div class="pl-rh"><i class="${r.st === 1 ? 'up' : r.st === -1 ? 'dn' : ''}">${r.st === 1 ? '▲' : r.st === -1 ? '▼' : r.st === 0 ? '=' : '·'}</i><b>${esc(r.x.n)}</b></div>${r.propTx ? `<p><span>Proposta</span>${esc(r.propTx)}</p>` : ''}<p><span>Feito</span>${esc(r.feitoTx || 'sem carga anotada')}</p>${r.x.nota ? `<p class="pl-rn"><span>Anotação</span>${esc(r.x.nota)}</p>` : ''}</div>`).join('')}
      ${t.obs ? `<div class="pl-rx"><div class="pl-rh"><b>Observações da sessão</b></div><p>${esc(t.obs)}</p></div>` : ''}`,
    foot: `<button class="btn btn-line" type="button" id="rsC">Copiar</button><button class="btn btn-ink" type="button" id="rsW">Enviar no WhatsApp</button>`,
    onMount: () => { $('rsC').onclick = () => { copiarTexto(relTexto(a, t)); toast('Relatório copiado'); }; $('rsW').onclick = () => { window.open(waLink(a, relTexto(a, t)), '_blank', 'noopener'); }; } });
};

/* ================= avaliação cardiorrespiratória que chega pela anamnese ================= */
const T_VO2 = ['cooper', 'banco', 'fox'];
P.cardioDaAnamnese = (a, r, pk) => {
  const k = String(r.q_cardioTeste || ''), vo2 = num(r.q_cardioVO2), data = String(pk.enviadaEm || new Date().toISOString()).slice(0, 10);
  a.cardioCfg = a.cardioCfg || {}; const T = a.cardioCfg.testes = Array.isArray(a.cardioCfg.testes) ? a.cardioCfg.testes : [];
  if (r.q_cardio === 'Agora' && T_VO2.includes(k) && vo2 > 0 && vo2 < 100) {
    const R = a.registros = a.registros || {}, v = { vo2: Math.round(vo2 * 10) / 10 }, val = num(r.q_cardioValor);
    if (val > 0) v[k === 'cooper' ? 'm' : 'fc'] = Math.round(val);
    R.testes = [{ id: 'an' + String(pk.id).slice(0, 36), tipo: k, data, v }, ...(R.testes || []).filter(x => x.id !== 'an' + pk.id)].sort((x, y) => String(y.data).localeCompare(String(x.data)));
    if (!T.includes(k)) T.push(k); delete a.cardioPend;
  } else if (/^Depois/.test(String(r.q_cardio || ''))) {
    ['cooper', 'banco'].forEach(x => { if (!T.includes(x)) T.push(x); });
    a.cardioPend = { t: T_VO2.filter(x => T.includes(x)), em: data };
  }
};
/* o lembrete some quando chega um teste feito depois do pedido */
P.cardioPend = a => { const c = a.cardioPend; if (!c || !Array.isArray(c.t) || !c.t.length) return null; return ((a.registros || {}).testes || []).some(t => T_VO2.includes(t.tipo) && String(t.data) >= String(c.em || '')) ? null : c; };

/* ================= ligações com o app ================= */
P.init = () => {
  try { MET.usarProprios(CFG.metodos); } catch (e) {}
  ACT.perAba = el => { UI.perAba = el.dataset.v; saveUI(); renderPane(); };
  ACT.plSet = el => { const a = cur(); if (!a) return; let v = el.dataset.v; if (/\.(inc|reps)$/.test(el.dataset.k)) v = num(v); setPath(a, el.dataset.k, v); touch(a); renderPane(); };
  ACT.tipoEd = el => tipoSheet(el.dataset.v);
  ACT.perDia = el => { const a = cur(); a.per.dias.mapa[el.dataset.k] = el.dataset.v; touch(a); renderPane(); };
  ACT.mesoMicro = el => { const a = cur(), d = donoDoMeso(a); if (!d) return; const sem = Math.max(1, parseInt(d.sem, 10) || 4), w = +el.dataset.w; d.micro = Array.from({ length: sem }, (_, i) => (d.micro || [])[i] || ''); d.micro[w] = d.micro[w] === el.dataset.v ? '' : el.dataset.v; touch(a); renderPane(); };
  ACT.microPad = el => { const a = cur(), d = donoDoMeso(a); if (!d) return; d.micro = el.dataset.v ? PER.microPadrao(d.sem, el.dataset.v) : []; touch(a); renderPane(); toast(el.dataset.v ? 'Semanas preenchidas. Ajuste o que quiser.' : 'Tipos das semanas limpos'); };
  ACT.metAplicarSem = el => metAplicarSem(cur(), +el.dataset.w);
  ACT.macroBloco = el => blocoSheet(+el.dataset.i);
  ACT.macroMove = el => { const a = cur(), B = a.per.macro.blocos, i = +el.dataset.i, j = i + +el.dataset.d; if (j < 0 || j >= B.length) return; [B[i], B[j]] = [B[j], B[i]]; touch(a); renderPane(); };
  ACT.macroExemplo = () => { const a = cur(), M = a.per.macro; M.blocos = [['Básico', 'adaptacao', 4], ['Estabilizador', 'hipertrofia', 8], ['Controle', 'forca', 6], ['Transição', 'manutencao', 2]].map(([nome, fase, sem]) => ({ id: uid(), nome, fase, sem, micro: PER.microPadrao(sem, M.modelo), nota: '' })); if (!PER.dOk(M.ini)) M.ini = PER.segundaDe(todayISO()); touch(a); renderPane(); toast('Exemplo montado. Edite cada bloco como quiser.'); };
  ACT.recCfg = () => recCfgSheet();
  ACT.recAplicar = () => recAplicar(cur());
  ACT.recAdiar = () => { const a = cur(); a.recAdia = PER.somaDias(todayISO(), 14); touch(a); render(); toast('Sugestão adiada por 2 semanas'); };
  ACT.exVista = el => { UI.exVista = el.dataset.v; saveUI(); renderPane(); };
  ACT.exAbre = el => { UI.exVista = 'cheio'; saveUI(); renderPane(); const i = +el.dataset.i; setTimeout(() => { const c = document.querySelectorAll('#exList article.ex')[i]; if (c) c.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 60); };
  ACT.metBib = () => P.metPicker('', null);
  ACT.flModo = el => { UI.modo = el.dataset.v; saveUI(); render(); };
  ACT.presAbrir = () => sessaoSheet(cur(), UI.dia);
  ACT.presRel = el => { const a = cur(), t = ((a.registros || {}).treinos || []).find(x => x.id === el.dataset.id); if (t) P.relSessao(a, t); };
  /* campos da aba Periodização: interruptores, datas e o método da semana */
  document.addEventListener('change', e => { const el = e.target; const a = cur(); if (!a) return;
    if (el.matches('[data-pl]')) { const k = el.dataset.pl, v = el.type === 'checkbox' ? el.checked : el.value; P.garantir(a); setPath(a, k, v);
      if (k === 'per.dias.on' && v) a.per.tipos.on = true;
      if (k === 'per.prog.on' && v && !PER.dOk(a.per.prog.ini)) a.per.prog.ini = todayISO();
      if (k === 'per.macro.on' && v && !PER.dOk(a.per.macro.ini)) a.per.macro.ini = PER.segundaDe(todayISO());
      touch(a); renderPane(); }
    else if (el.matches('[data-pl-met]')) { const d = donoDoMeso(a); if (!d) return; const sem = Math.max(1, parseInt(d.sem, 10) || 4); d.mets = Array.from({ length: sem }, (_, i) => (d.mets || [])[i] || ''); d.mets[+el.dataset.plMet] = el.value; touch(a); renderPane(); } });
};
G.PLUS = P;
})(window);
