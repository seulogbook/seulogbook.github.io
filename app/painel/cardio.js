/* AnabTech · avaliação cardiorrespiratória
   Três testes para estimar o VO₂máx (teste de Cooper, teste do banco e teste de Fox), o passo a passo de cada um,
   como medir a frequência cardíaca e a tabela de classificação por idade e sexo. As fórmulas e a tabela são as da
   planilha de avaliação (aba Aeróbico). Usado pela anamnese e pela página do aluno. */
(function (G) {
'use strict';
const num = v => { const x = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(x) ? x : NaN; };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const r1 = v => Math.round(v * 10) / 10;
const br = (v, d = 1) => (Math.round(v * Math.pow(10, d)) / Math.pow(10, d)).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });

const NIVEIS = ['Muito fraca', 'Fraca', 'Regular', 'Boa', 'Excelente', 'Superior'];
/* limite de cima de cada faixa (ml/kg/min), até "Excelente"; acima disso é "Superior" */
const TAB = {
  M: [[13, 19, [35.0, 38.3, 45.1, 50.9, 55.9]], [20, 29, [33.0, 36.4, 42.4, 46.4, 52.4]], [30, 39, [31.5, 35.4, 40.9, 44.9, 49.4]], [40, 49, [30.2, 33.5, 38.9, 43.7, 48.0]], [50, 59, [26.1, 30.9, 35.7, 40.9, 45.3]], [60, 120, [20.5, 26.0, 32.2, 36.4, 44.2]]],
  F: [[13, 19, [25.0, 30.9, 34.9, 38.9, 41.9]], [20, 29, [23.6, 28.9, 32.9, 36.9, 40.9]], [30, 39, [22.8, 26.9, 31.4, 35.6, 40.0]], [40, 49, [21.0, 24.4, 28.9, 32.8, 36.9]], [50, 59, [20.2, 22.7, 26.9, 31.4, 35.7]], [60, 120, [17.5, 20.1, 24.4, 30.2, 31.4]]] };
const sexoDe = s => (/^f/i.test(String(s || '')) ? 'F' : /^m/i.test(String(s || '')) ? 'M' : '');
function linhaDe(sexo, idade) { const T = TAB[sexoDe(sexo)]; idade = Math.round(num(idade)); if (!T || !(idade >= 13)) return null; return T.find(l => idade >= l[0] && idade <= l[1]) || null; }
function classificar(vo2, sexo, idade) { const l = linhaDe(sexo, idade); if (!l || !(vo2 > 0)) return null; let i = l[2].findIndex(t => vo2 <= t); if (i < 0) i = 5; return { i, n: NIVEIS[i], faixa: l[0] >= 60 ? '60 anos ou mais' : `${l[0]} a ${l[1]} anos`, lim: l[2] }; }
const faixaTx = (L, i) => (i === 0 ? `até ${br(L[0])}` : i === 5 ? `acima de ${br(L[4])}` : `${br(L[i - 1] + 0.1)} a ${br(L[i])}`);
/* a tabela do resultado: a faixa de idade da pessoa, com a linha dela em destaque */
function tabelaHTML(vo2, sexo, idade) {
  const c = classificar(vo2, sexo, idade); if (!c) return '';
  return `<table class="ts-tb"><thead><tr><th>${sexoDe(sexo) === 'F' ? 'Mulheres' : 'Homens'}, ${esc(c.faixa)}</th><th>VO₂máx (ml/kg/min)</th></tr></thead><tbody>${NIVEIS.map((n, i) => `<tr class="${i === c.i ? 'at' : ''}"><td>${n}${i === c.i ? ' · você' : ''}</td><td>${faixaTx(c.lim, i)}</td></tr>`).join('')}</tbody></table>`;
}

/* ---------- os testes ---------- */
const TESTES = {
  cooper: { n: 'Teste de Cooper (12 minutos)', curto: 'Cooper', onde: 'Pista, quadra ou rua plana com distância conhecida. Na esteira também vale.', precisa: 'Relógio ou celular com cronômetro e um jeito de medir a distância (pista de 400 m, app de corrida ou o painel da esteira).',
    para: 'Quem já corre ou caminha rápido por 12 minutos sem parar e não tem restrição médica para esforço intenso.',
    p: ['Aqueça 5 a 10 minutos, bem leve.', 'Dispare o cronômetro e percorra a <b>maior distância que conseguir em 12 minutos</b>, correndo num ritmo forte e constante. Pode caminhar se precisar.', 'Aos 12 minutos, pare e anote a <b>distância em metros</b>.', 'Meça a frequência cardíaca logo ao parar (opcional) e caminhe 3 minutos para desacelerar.'],
    campos: [['m', 'Distância (m)', 'ex: 2200', 600, 5000]] },
  banco: { n: 'Teste do banco (3 minutos)', curto: 'Banco', onde: 'Em casa ou na academia.', precisa: 'Um degrau ou banco firme de cerca de 40 cm (o padrão é 41 cm), cronômetro e um metrônomo (qualquer app gratuito de metrônomo).',
    para: 'Quase todo mundo. Não faça se tiver dor nos joelhos ao subir degraus ou problema de equilíbrio.',
    p: ['Ajuste o metrônomo: <b>96 batidas por minuto para homens</b> e <b>88 para mulheres</b>.', 'A cada batida, um passo: <b>sobe um pé, sobe o outro, desce um, desce o outro</b>. Isso dá 24 subidas por minuto (homens) ou 22 (mulheres).', 'Mantenha o ritmo por <b>3 minutos</b>, sem parar.', 'Terminou? Fique em pé, parado. <b>Espere 5 segundos</b> e conte os batimentos por <b>15 segundos</b>.', 'Multiplique por 4 e anote: é a sua frequência de recuperação. Se estiver de relógio, anote o valor que ele mostrar 15 a 20 segundos depois de parar.'],
    campos: [['fc', 'FC depois do teste (bpm)', 'ex: 150', 70, 220]] },
  fox: { n: 'Teste de Fox (bicicleta, 5 minutos)', curto: 'Fox', onde: 'Bicicleta ergométrica que mostre a carga em watts.', precisa: 'Bicicleta ergométrica com marcador de watts e um jeito de medir a frequência (relógio, cinta ou o sensor do guidão).',
    para: 'Quem tem bicicleta com watts à disposição. A fórmula foi criada com homens jovens: em mulheres e em quem está começando, o resultado é só uma estimativa aproximada.',
    p: ['Ajuste o banco e aqueça 2 a 3 minutos, bem leve.', 'Coloque a carga em <b>150 watts</b> e pedale em ritmo constante (60 giros por minuto) por <b>5 minutos</b>.', 'No fim do <b>quinto minuto</b>, ainda pedalando, anote a frequência cardíaca.', 'Tire a carga e pedale leve por 2 a 3 minutos para desacelerar.', 'Se não conseguir manter os 150 watts até o fim, pare: escolha outro teste.'],
    campos: [['fc', 'FC no 5º minuto (bpm)', 'ex: 160', 90, 220]] } };
/* contas: Cooper = (distância − 504) / 45 · banco (Queens College) = 111,33 − 0,42 × FC (homens) ou 65,81 − 0,1847 × FC (mulheres)
   Fox = (6300 − 19,26 × FC) ml/min, dividido pelo peso para chegar em ml/kg/min */
function calcular(k, v, p) {
  p = p || {}; const sx = sexoDe(p.sexo), peso = num(p.peso);
  if (k === 'cooper') { const m = num(v.m); if (!(m >= 600 && m <= 5000)) return { erro: 'Anote a distância em metros (entre 600 e 5000).' }; return { vo2: r1((m - 504) / 45), m: Math.round(m) }; }
  const fc = num(v.fc); if (!(fc >= 70 && fc <= 220)) return { erro: 'Anote a frequência cardíaca em batimentos por minuto.' };
  if (k === 'banco') { if (!sx) return { erro: 'Para este teste é preciso informar o sexo (a conta muda).' }; return { vo2: r1(sx === 'M' ? 111.33 - 0.42 * fc : 65.81 - 0.1847 * fc), fc: Math.round(fc) }; }
  if (k === 'fox') { if (!(peso > 30)) return { erro: 'Para este teste é preciso informar o peso.' }; return { vo2: r1((6300 - 19.26 * fc) / peso), fc: Math.round(fc), lmin: r1((6300 - 19.26 * fc) / 1000) }; }
  return { erro: 'Teste desconhecido.' };
}
const guiaFC = () => `<details class="ts-fc"><summary><b style="display:inline">Como medir a frequência cardíaca</b></summary>
  <p style="margin:8px 0 6px"><b>Com relógio ou cinta:</b> é o jeito mais fácil. Leia o número que aparece na tela no momento indicado.</p>
  <p style="margin:0 0 6px"><b>Na mão, pelo pulso (o melhor jeito):</b> vire a palma da mão para cima. Com o indicador e o dedo médio da outra mão, aperte de leve o lado do polegar, logo abaixo da dobra do punho, até sentir a pulsação. Não use o polegar: ele tem pulsação própria e confunde a contagem.</p>
  <p style="margin:0 0 6px"><b>Pelo pescoço:</b> só se não achar no pulso. Dois dedos ao lado da garganta, logo abaixo do queixo, de um lado só e sem apertar. Apertar forte ou dos dois lados pode dar tontura.</p>
  <p style="margin:0"><b>A conta:</b> conte os batimentos por 15 segundos e multiplique por 4. Exemplo: 38 batidas em 15 segundos = 152 por minuto.</p></details>`;
const passosHTML = k => { const t = TESTES[k]; return t ? `<p class="ts-para"><b>Para quem:</b> ${t.para}</p><p class="ts-para"><b>Você precisa de:</b> ${t.precisa}</p><ol class="ts-ol">${t.p.map(s => `<li>${s}</li>`).join('')}</ol>` : ''; };
const SEGURANCA = 'Pare na hora se sentir dor no peito, tontura, enjoo ou falta de ar fora do normal. Com problema no coração, pressão alta sem controle ou recomendação médica de não fazer esforço, não faça o teste e avise a equipe.';
function resultadoTx(k, r, p) { const c = classificar(r.vo2, p && p.sexo, p && p.idade); return `VO₂máx estimado: ${br(r.vo2)} ml/kg/min${c ? ` · ${c.n.toLowerCase()} para a sua idade` : ''}`; }

G.CARDIO = { NIVEIS, TAB, TESTES, sexoDe, classificar, tabelaHTML, calcular, guiaFC, passosHTML, SEGURANCA, resultadoTx, br };
})(typeof window !== 'undefined' ? window : globalThis);
