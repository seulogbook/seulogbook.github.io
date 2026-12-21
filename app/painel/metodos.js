/* AnabTech · biblioteca de métodos de treino
   Veio do banco de dados da planilha de periodização (aba Mesociclo Avançado): cada método com séries, repetições,
   % de carga por série e descanso. Aqui cada um ganhou nome claro, resumo e passo a passo.
   Os códigos da planilha continuam (B, C2, CMD1...), para quem já pensa neles:
     I = introdutório · B = base · C = choque · R = regenerativo · CM = choque com método · CP/CR = carga progressiva/regressiva.
   Usado pelo app do treinador (index.html) e pela página do aluno (aluno.html). */
(function (G) {
'use strict';
const num = v => { const x = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(x) ? x : NaN; };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = o => JSON.parse(JSON.stringify(o));

/* repetições máximas → % de 1RM (tabela da planilha) */
const PCT = { 1: 100, 2: 98, 3: 97, 4: 95, 5: 93, 6: 90, 7: 88, 8: 85, 9: 83, 10: 80, 11: 78, 12: 75, 13: 73, 14: 72, 15: 70, 16: 68, 17: 65, 18: 63, 19: 60, 20: 55 };
const pctDeReps = r => { r = Math.round(num(r)); return r >= 1 ? (PCT[Math.min(20, r)] || 55) : null; };
/* 1RM estimado por Brzycki, como na planilha: 100 × carga / (102,78 − 2,78 × reps). Confiável até ~12 repetições. */
function rm(kg, reps) { kg = num(kg); reps = Math.round(num(reps)); if (!(kg > 0) || !(reps >= 1) || reps > 20) return null; return reps === 1 ? kg : 100 * kg / (102.78 - 2.78 * reps); }
function arred(kg, passo) { passo = passo || (kg < 20 ? 1 : 2.5); return Math.max(passo, Math.round(kg / passo) * passo); }
const kgTx = n => (Math.round(n * 10) / 10).toLocaleString('pt-BR');

/* tipo de microciclo: o que cada semana pede */
const TIPOS = {
  intro: { n: 'Introdutório', c: 'I', cor: '#6aa9ff', d: 'Semana de entrada: aprender os exercícios e acertar as cargas, longe da falha.' },
  base: { n: 'Base', c: 'B', cor: '#9cc43c', d: 'O treino normal do bloco: volume e carga que constroem, com esforço controlado.' },
  choque: { n: 'Choque', c: 'C', cor: '#ff8a3d', d: 'Semana mais dura: mais carga ou mais volume, perto da falha. Não dura muito.' },
  reg: { n: 'Regenerativo', c: 'R', cor: '#b08cff', d: 'Semana para recuperar: menos séries, carga mais leve e longe da falha.' } };
const FAMS = [['trad', 'Séries tradicionais', 'Mesma faixa de repetições em todas as séries. A base de qualquer programa.'],
  ['pir', 'Pirâmides', 'A carga sobe ou desce a cada série, e as repetições acompanham.'],
  ['drop', 'Drop-set e strip-set', 'Chegou perto da falha? Tira peso e continua, sem descansar.'],
  ['pausa', 'Rest-pause e cluster', 'Pausas curtas dentro da série para fazer mais repetições com carga alta.'],
  ['tensao', 'Tensão e amplitude', 'Mexem no tempo, na pausa e no trecho do movimento.'],
  ['vol', 'Volume e densidade', 'Muito trabalho em pouco tempo, ou descanso bem curto.']];

/* d = descanso no formato do app · S = séries padrão · s = faixa de séries da planilha
   fx = [reps mín, reps máx, % no mín, % no máx] para séries iguais · sets = [[reps, %], ...] quando cada série é diferente */
const M = [
  { c: 'I', f: 'trad', t: 'intro', n: 'Tradicional 15 a 20, sem falha', o: 'Tradicional sem Falha 1', s: [3, 3], S: 3, fx: [15, 20, 60, 50], d: '45 s', dp: '45 a 60 s',
    q: 'Carga leve, 15 a 20 repetições, parando bem antes da falha.',
    p: ['Escolha uma carga com a qual você faria umas 25 a 30 repetições.', 'Faça de 15 a 20, com o movimento bem controlado.', 'Pare ainda sobrando 5 ou mais repetições. A ideia aqui é aprender o movimento.', 'Descanse 45 a 60 segundos e repita.'] },
  { c: 'B', f: 'trad', t: 'base', n: 'Tradicional 12 a 15', o: 'Tradicional 1', s: [3, 4], S: 3, fx: [12, 15, 75, 70], d: '1 min', dp: '60 s',
    q: 'Séries de 12 a 15 repetições com descanso de 1 minuto.',
    p: ['Carga com a qual 15 repetições saem com esforço, mas saem.', 'Faça de 12 a 15 repetições por série.', 'Descanse 1 minuto entre as séries.'] },
  { c: 'B2', f: 'trad', t: 'base', n: 'Tradicional 10 a 12', o: 'Tradicional 2', s: [3, 4], S: 3, fx: [10, 12, 80, 75], d: '1 min 30 s', dp: '60 a 90 s',
    q: 'A faixa clássica de hipertrofia: 10 a 12 repetições.',
    p: ['Carga com a qual 12 repetições saem no limite.', 'Faça de 10 a 12 repetições por série.', 'Descanse de 1 minuto a 1 minuto e meio.'] },
  { c: 'B3', f: 'trad', t: 'base', n: 'Tradicional 8 a 10', o: 'Tradicional 3', s: [3, 4], S: 3, fx: [8, 10, 85, 80], d: '1 min 30 s', dp: '60 a 90 s',
    q: 'Um pouco mais pesado: 8 a 10 repetições.',
    p: ['Carga com a qual 10 repetições saem no limite.', 'Faça de 8 a 10 repetições por série.', 'Descanse de 1 minuto a 1 minuto e meio.'] },
  { c: 'C', f: 'trad', t: 'choque', n: 'Tradicional pesado 6 a 8', o: 'Tradicional 5', s: [4, 5], S: 4, fx: [6, 8, 90, 85], d: '2 min', dp: '90 a 120 s',
    q: 'Carga alta, 6 a 8 repetições e descanso maior.',
    p: ['Aqueça bem antes: a carga é alta.', 'Faça de 6 a 8 repetições por série, sem perder a técnica.', 'Descanse de 1 minuto e meio a 2 minutos.'] },
  { c: 'C2', f: 'trad', t: 'choque', n: 'Tradicional pesado 4 a 6', o: 'Tradicional 6', s: [4, 5], S: 4, fx: [4, 6, 95, 90], d: '2–3 min', dp: '120 a 180 s',
    q: 'Treino de força: 4 a 6 repetições com descanso de 2 a 3 minutos.',
    p: ['Faça aquecimento completo e uma série de aproximação.', 'Faça de 4 a 6 repetições por série.', 'Descanse de 2 a 3 minutos: aqui o descanso faz parte do treino.'], a: 'Só em exercícios que você domina. De preferência com alguém por perto.' },
  { c: 'C3', f: 'trad', t: 'choque', n: 'Tradicional máximo 2 a 4', o: 'Tradicional 7', s: [4, 5], S: 4, fx: [2, 4, 98, 95], d: '3–5 min', dp: '180 a 240 s',
    q: 'Força máxima: 2 a 4 repetições, descanso de 3 a 4 minutos.',
    p: ['Aquecimento completo e duas séries de aproximação.', 'Faça de 2 a 4 repetições por série, com técnica perfeita.', 'Descanse de 3 a 4 minutos.'], a: 'Para avançados, em exercícios básicos, com barra de segurança ou ajudante.' },
  { c: 'R', f: 'trad', t: 'reg', n: 'Regenerativo 15, sem falha', o: 'Tradicional sem Falha', s: [3, 3], S: 3, fx: [15, 15, 70, 70], d: '45 s', dp: '45 a 60 s',
    q: 'Semana leve: 15 repetições longe da falha.',
    p: ['Use uma carga mais leve que a do treino normal.', 'Faça 15 repetições, sobrando várias na reserva.', 'Descanse 45 a 60 segundos. Saia do treino melhor do que entrou.'] },
  { c: 'R2', f: 'trad', t: 'reg', n: 'Regenerativo 15 a 20, sem falha', o: 'Tradicional sem Falha 3', s: [3, 3], S: 3, fx: [15, 20, 70, 55], d: '45 s', dp: '45 a 60 s',
    q: 'Semana leve com mais repetições: 15 a 20, sem chegar perto da falha.',
    p: ['Carga leve, a mesma em todas as séries.', 'Faça de 15 a 20 repetições, sobrando várias na reserva.', 'Descanse 45 a 60 segundos.'] },

  { c: 'BCP1', f: 'pir', t: 'base', n: 'Pirâmide crescente 15·12·10·8', o: 'Carga Progressiva 1', s: [4, 4], sets: [[15, 70], [12, 75], [10, 80], [8, 85]], d: '1 min 30 s', dp: '60 a 90 s',
    q: 'A carga sobe a cada série e as repetições descem.',
    p: ['Série 1: 15 repetições com carga moderada.', 'A cada série, suba a carga (cerca de 5%) e faça menos repetições: 12, depois 10, depois 8.', 'Descanse de 1 minuto a 1 minuto e meio entre elas.'] },
  { c: 'BCP2', f: 'pir', t: 'base', n: 'Pirâmide crescente 15·12·8·6', o: 'Carga Progressiva 2', s: [4, 4], sets: [[15, 70], [12, 75], [8, 85], [6, 95]], d: '1 min 30 s', dp: '45 a 90 s',
    q: 'Pirâmide que termina pesada, em 6 repetições.',
    p: ['Comece com 15 repetições e carga moderada.', 'Suba a carga a cada série: 12, 8 e 6 repetições.', 'As duas últimas são pesadas: descanse o que precisar, até 1 minuto e meio.'] },
  { c: 'CCP1', f: 'pir', t: 'choque', n: 'Pirâmide crescente 15·12·10·8·6', o: 'Carga Progressiva 3', s: [5, 5], sets: [[15, 70], [12, 75], [10, 85], [8, 90], [6, 95]], d: '1 min 30 s', dp: '45 a 90 s',
    q: 'Cinco séries subindo a carga até 6 repetições.',
    p: ['Série 1: 15 repetições.', 'Suba a carga a cada série: 12, 10, 8 e 6 repetições.', 'Descanse de 45 segundos (nas leves) a 1 minuto e meio (nas pesadas).'] },
  { c: 'CCP2', f: 'pir', t: 'choque', n: 'Pirâmide crescente 20·15·12·10·8', o: 'Carga Progressiva 4', s: [5, 5], sets: [[20, 55], [15, 65], [12, 70], [10, 80], [8, 85]], d: '1 min 30 s', dp: '45 a 90 s',
    q: 'Começa bem leve, com 20 repetições, e sobe até 8.',
    p: ['Série 1: 20 repetições com carga leve.', 'Suba a carga a cada série: 15, 12, 10 e 8 repetições.', 'Descanse de 45 segundos a 1 minuto e meio.'] },
  { c: 'BCR1', f: 'pir', t: 'base', n: 'Pirâmide decrescente 8·10·12·15', o: 'Carga Regressiva 1', s: [4, 4], sets: [[8, 85], [10, 80], [12, 75], [15, 70]], d: '1 min 30 s', dp: '60 a 90 s',
    q: 'Começa pesado, descansado, e tira carga a cada série.',
    p: ['Aqueça bem: a primeira série já é a mais pesada (8 repetições).', 'A cada série, tire um pouco de carga (cerca de 5%) e faça mais repetições: 10, 12 e 15.', 'Descanse de 1 minuto a 1 minuto e meio.'] },
  { c: 'BCR2', f: 'pir', t: 'base', n: 'Pirâmide decrescente 8·10·12·20', o: 'Carga Regressiva 2', s: [4, 4], sets: [[8, 85], [10, 80], [12, 70], [20, 55]], d: '1 min 30 s', dp: '60 a 90 s',
    q: 'Pirâmide decrescente que termina com uma série longa de 20.',
    p: ['Aqueça bem: a primeira série é a mais pesada (8 repetições).', 'Tire carga a cada série: 10 e 12 repetições.', 'Na última, tire bastante carga e faça 20 repetições.'] },
  { c: 'BCPR', f: 'pir', t: 'base', n: 'Pirâmide 10·8·6 + série de 15', o: 'Carga Progressiva / Regressiva 1', s: [4, 4], sets: [[10, 80], [8, 85], [6, 90], [15, 60]], d: '1 min 30 s', dp: '60 a 90 s',
    q: 'Sobe a carga em três séries e fecha com uma leve e longa.',
    p: ['Suba a carga a cada série: 10, 8 e 6 repetições.', 'Na última, tire bastante carga (fica em uns 60%) e faça 15 repetições.'] },
  { c: 'BCPR2', f: 'pir', t: 'base', n: 'Pirâmide 10·8·6 + série de 20', o: 'Carga Progressiva / Regressiva 2', s: [4, 4], sets: [[10, 80], [8, 85], [6, 90], [20, 55]], d: '1 min 30 s', dp: '60 a 90 s',
    q: 'Igual à anterior, fechando com 20 repetições.',
    p: ['Suba a carga a cada série: 10, 8 e 6 repetições.', 'Na última, tire bastante carga e faça 20 repetições.'] },
  { c: 'CCPR', f: 'pir', t: 'choque', n: 'Pirâmide 10·8·6·4 + série de 20', o: 'Carga Progressiva / Regressiva 3', s: [5, 5], sets: [[10, 80], [8, 85], [6, 90], [4, 95], [20, 55]], d: '1 min 30 s', dp: '60 a 90 s',
    q: 'Sobe até 4 repetições pesadas e fecha com 20.',
    p: ['Suba a carga a cada série: 10, 8, 6 e 4 repetições.', 'Descanse mais nas duas séries pesadas.', 'Na última, tire bastante carga e faça 20 repetições.'], a: 'A série de 4 é pesada: só em exercícios que você domina.' },
  { c: 'CCPR2', f: 'pir', t: 'choque', n: 'Pirâmide 10·8·6·4 + série de 30', o: 'Carga Progressiva / Regressiva 4', s: [5, 5], sets: [[10, 80], [8, 85], [6, 90], [4, 95], [30, 45]], d: '1 min 30 s', dp: '60 a 90 s',
    q: 'Sobe até 4 repetições pesadas e fecha com 30, bem leve.',
    p: ['Suba a carga a cada série: 10, 8, 6 e 4 repetições.', 'Na última, deixe menos da metade da carga e faça 30 repetições.'], a: 'A série de 4 é pesada: só em exercícios que você domina.' },

  { c: 'CMD1', f: 'drop', t: 'choque', n: 'Pirâmide + 1 queda na última', o: 'Drop 1 na ultima', s: [4, 4], sets: [[15, 70], [12, 75], [10, 80], [8, 85]], drops: [[10, 75]], d: '45 s', dp: '45 a 60 s',
    q: 'Pirâmide 15·12·10·8 e, na última série, um drop-set.',
    p: ['Antes de começar, deixe o peso menor já separado.', 'Faça a pirâmide: 15, 12, 10 e 8 repetições, subindo a carga.', 'Terminou a série de 8? Sem descansar, tire uns 10% da carga e faça mais 10.'], nc: 'Na planilha o texto diz 15-12-10-10(+12), mas as cargas seguem 15-12-10-8 e uma queda de 10, igual ao Drop 2 e ao Drop 3. Ficou o padrão das cargas.' },
  { c: 'CMD2', f: 'drop', t: 'choque', n: 'Pirâmide + 2 quedas na última', o: 'Drop 2 na ultima', s: [4, 4], sets: [[15, 70], [12, 75], [10, 80], [8, 85]], drops: [[10, 75], [12, 65]], d: '45 s', dp: '45 a 60 s',
    q: 'Pirâmide 15·12·10·8 e duas quedas de carga na última série.',
    p: ['Deixe os dois pesos menores separados.', 'Faça a pirâmide: 15, 12, 10 e 8 repetições.', 'Depois da série de 8, sem descansar: tire uns 10% e faça 10.', 'Tire mais 10% e faça 12. Só então descanse.'] },
  { c: 'CMD3', f: 'drop', t: 'choque', n: 'Pirâmide + 3 quedas na última', o: 'Drop 3 na ultima', s: [4, 4], sets: [[15, 70], [12, 75], [10, 80], [8, 85]], drops: [[10, 75], [12, 65], [15, 55]], d: '45 s', dp: '45 a 60 s',
    q: 'Pirâmide 15·12·10·8 e três quedas de carga na última série.',
    p: ['Deixe os três pesos menores separados (ou os pinos marcados).', 'Faça a pirâmide: 15, 12, 10 e 8 repetições.', 'Depois da série de 8, sem descansar: tire uns 10% e faça 10.', 'Tire mais 10% e faça 12; mais 10% e faça 15.'] },
  { c: 'STRIP', f: 'drop', t: 'choque', n: 'Strip-set até zerar', o: 'Stript Set', s: [3, 4], S: 3, fx: [12, 12, 70, 70], tira: [60, 50, 40, 30], d: '2 min', dp: '90 a 120 s',
    q: 'Em cada série: 12 repetições e depois vai tirando peso até a falha, até quase zerar.',
    p: ['Monte a barra com anilhas pequenas (ou use máquina de pino): fica rápido de tirar.', 'Faça 12 repetições.', 'Sem descansar, tire um pouco de peso (uns 10% da carga máxima) e vá até a falha.', 'Repita tirando peso, 4 vezes ou até a barra ficar vazia.', 'Isso é uma série. Descanse de 1 minuto e meio a 2 minutos antes da próxima.', 'No app, anote a carga inicial e o total de repetições de cada série.'], a: 'Cansa muito: um exercício por treino é suficiente.' },

  { c: 'CmRest', f: 'pausa', t: 'choque', n: 'Rest-pause de 15 s na última série', o: '15s Rest Pause na ultima', s: [3, 5], S: 4, fx: [12, 12, 75, 75], rp: { k: 3, m: '3–5', p: '15 s' }, d: '2 min', dp: '90 a 120 s',
    q: 'Séries de 12 e, na última, três pausas de 15 segundos para tirar mais repetições.',
    p: ['Faça as primeiras séries normalmente: 12 repetições.', 'Na última, faça as 12, solte o peso e respire 15 segundos.', 'Com a mesma carga, faça quantas saírem (3 a 5).', 'Repita a pausa de 15 segundos mais duas vezes.'] },
  { c: 'REST2', f: 'pausa', t: 'choque', n: 'Rest-pause de 20 s em todas as séries', o: '20s Rest Pause todas as séries', s: [3, 4], S: 3, fx: [10, 12, 80, 75], rpTodas: { k: 4, p: '20 s' }, d: '2 min', dp: '90 a 120 s',
    q: 'Toda série ganha pausas de 20 segundos para continuar com a mesma carga.',
    p: ['Faça de 10 a 12 repetições, perto da falha.', 'Solte o peso e respire 20 segundos.', 'Com a mesma carga, faça quantas saírem. Repita até completar 4 pausas.', 'Isso é uma série. Descanse de 1 minuto e meio a 2 minutos e faça a próxima do mesmo jeito.', 'Anote o total de repetições de cada série.'], a: 'Cansa muito. Use em um ou dois exercícios por treino, de preferência em máquinas.' },
  { c: 'REST3', f: 'pausa', t: 'choque', n: 'Séries 10·12·15·15 + rest-pause de 20 s', o: '20s Rest Pause na ultima', s: [3, 4], sets: [[10, 80], [12, 75], [15, 70], [15, 70]], rp: { k: 4, m: '3–5', p: '20 s' }, d: '2 min', dp: '90 a 120 s',
    q: 'As repetições sobem a cada série e a última termina com 4 pausas de 20 segundos.',
    p: ['Faça 10, 12 e 15 repetições, tirando um pouco de carga a cada série.', 'Na quarta série, faça 15 e solte o peso por 20 segundos.', 'Com a mesma carga, faça quantas saírem. Repita até completar 4 pausas.'] },
  { c: 'CLUST', f: 'pausa', t: 'choque', n: 'Cluster 3 blocos de 4 a 5', o: 'Cluster Set', s: [3, 4], S: 3, cl: { b: 3, r: 5, p: '20 s' }, pc: [85, 80], d: '2 min', dp: '120 s',
    q: 'Carga alta dividida em 3 blocos curtos, com 20 segundos entre eles.',
    p: ['Use uma carga pesada: a que você faria umas 6 a 8 repetições seguidas.', 'Faça 4 a 5 repetições e devolva o peso.', 'Descanse 20 segundos e faça mais um bloco. São 3 blocos.', 'Isso fecha um cluster. Descanse 2 minutos antes do próximo.'] },
  { c: 'CLUST2', f: 'pausa', t: 'choque', n: 'Cluster 5 blocos de 3 a 4', o: 'Cluster Set 2', s: [2, 3], S: 2, cl: { b: 5, r: 4, p: '20 s' }, pc: [90, 85], d: '2 min', dp: '120 s',
    q: 'Carga muito alta em 5 blocos de 3 a 4 repetições.',
    p: ['Use uma carga bem pesada: a que você faria umas 5 repetições seguidas.', 'Faça 3 a 4 repetições e devolva o peso.', 'Descanse 20 segundos. Repita até completar 5 blocos.', 'Descanse 2 minutos antes do próximo cluster.'], a: 'Para avançados, em exercícios que você domina.' },

  { c: 'CmSST', f: 'tensao', t: 'choque', n: 'SST: 5 subindo, 5 descendo, 5 parado', o: 'SST', s: [3, 4], S: 3, fases: [[5, 80, 'com foco na subida'], [5, 80, 'descendo devagar'], [5, 80, 'com parada']], reps: '15', d: '2 min', dp: '90 a 120 s',
    q: 'Uma série em três trechos: 5 rápidas, 5 com descida lenta e 5 com pausa.',
    p: ['Faça 5 repetições normais, subindo firme.', 'Sem soltar o peso, faça 5 repetições descendo bem devagar (4 a 5 segundos).', 'Feche com 5 repetições segurando 2 a 3 segundos parado no ponto mais difícil.', 'São 15 repetições seguidas. Descanse de 1 minuto e meio a 2 minutos.'] },
  { c: 'CmSST2', f: 'tensao', t: 'choque', n: 'SST com isometria: 3 × (5 + 5 s parado)', o: 'SST 2', s: [3, 4], S: 3, fases: [[5, 75, '+ 5 s parado'], [5, 75, '+ 5 s parado'], [5, 75, '+ 5 s parado']], reps: '15', d: '2 min', dp: '90 a 120 s',
    q: '5 repetições, 5 segundos segurando; três vezes seguidas, sem soltar o peso.',
    p: ['Faça 5 repetições.', 'Segure 5 segundos parado no meio do movimento, com o músculo contraído.', 'Sem soltar o peso, repita mais duas vezes: 5 repetições + 5 segundos parado.', 'Descanse de 1 minuto e meio a 2 minutos.'] },
  { c: 'MET21', f: 'tensao', t: 'choque', n: 'Série 21 (7 + 7 + 7)', o: 'MET 21', s: [3, 4], S: 3, fases: [[7, 75, 'completas'], [7, 75, 'do início até o meio'], [7, 75, 'do meio até o fim']], reps: '21', d: '1 min 30 s', dp: '60 a 90 s',
    q: '7 repetições completas, 7 só na primeira metade e 7 só na segunda.',
    p: ['Faça 7 repetições completas.', 'Sem descansar, faça 7 só do início até o meio do movimento.', 'Feche com 7 só do meio até o fim.', 'São 21 repetições seguidas com a mesma carga. Descanse de 1 minuto a 1 minuto e meio.'] },
  { c: 'MET28', f: 'tensao', t: 'choque', n: 'Série 28 (7 + 7 + 7 + 7)', o: 'MET 28', s: [3, 4], S: 3, fases: [[7, 75, 'completas'], [7, 75, 'do início até o meio'], [7, 75, 'do meio até o fim'], [7, 75, 'completas']], reps: '28', d: '1 min 30 s', dp: '60 a 90 s',
    q: 'A série 21 com mais 7 repetições completas no fim.',
    p: ['Faça 7 repetições completas.', 'Faça 7 do início até o meio do movimento.', 'Faça 7 do meio até o fim.', 'Feche com mais 7 completas. São 28 seguidas.'] },
  { c: 'DEAD', f: 'tensao', t: 'base', n: 'Dead stop (parada total)', o: 'Dead Stop', s: [3, 4], S: 3, fx: [10, 15, 80, 70], d: '1 min', dp: '60 s',
    q: 'Cada repetição começa do zero: o peso para por completo embaixo.',
    p: ['Desça o peso até ele apoiar (no chão, no suporte ou no fim do curso da máquina).', 'Pare 1 a 2 segundos, sem relaxar a postura.', 'Suba sem usar o impulso. Repita de 10 a 15 vezes.'] },
  { c: 'MET EX', f: 'tensao', t: 'choque', n: 'Excêntrica forçada', o: 'Excêntrica Forçada', s: [3, 4], S: 3, fx: [8, 12, 120, 110], d: '1 min 30 s', dp: '60 a 90 s', ajud: true,
    q: 'Carga acima da sua máxima: alguém ajuda a subir e você segura a descida.',
    p: ['Precisa de um ajudante (ou do treinador) em todas as repetições.', 'A carga é maior do que você levanta sozinho: o ajudante ajuda na subida.', 'Você controla a descida sozinho, em 4 a 6 segundos.', 'Faça de 8 a 12 repetições assim.'], a: 'Só com ajudante atento e em máquinas ou exercícios seguros. Ótimo no treino presencial.' },
  { c: 'MFT', f: 'tensao', t: 'choque', n: 'Falha total (subida, descida e parado)', o: 'Falha Total', s: [3, 5], S: 3, fases: [['Max', 70, 'até não subir mais'], ['Max', 80, 'só descendo, com ajuda para subir'], ['Max', 60, 'segurando parado']], reps: '10–12', d: '2 min', dp: '90 a 120 s', ajud: true,
    q: 'Vai até falhar na subida, depois na descida e, por fim, segurando parado.',
    p: ['Faça repetições até não conseguir mais subir o peso.', 'Com ajuda para subir, continue só controlando a descida, até não segurar mais.', 'Para fechar, segure o peso parado no meio do movimento o máximo que der.', 'Descanse de 1 minuto e meio a 2 minutos.'], a: 'Muito intenso. Use pouco, no último exercício do músculo, com ajudante.' },

  { c: 'CGVT', f: 'vol', t: 'choque', n: 'GVT 10 × 10', o: 'GVT', s: [10, 10], S: 10, fx: [10, 10, 60, 60], d: '1 min', dp: '60 s',
    q: 'Dez séries de 10 com a mesma carga e 1 minuto de descanso.',
    p: ['Escolha uma carga com a qual você faria 20 repetições (cerca de 60% da máxima).', 'Faça 10 séries de 10, sempre com essa mesma carga.', 'Descanse 1 minuto, cronometrado, entre todas.', 'As primeiras parecem fáceis; da sexta em diante pesa. Não suba a carga no meio.'], a: 'Um exercício por músculo já basta.', nc: 'Na planilha a carga aparece como 80% (vem da tabela de 10 repetições). Para 10 séries de 10 com 1 minuto, o que fecha é cerca de 60%: foi o que ficou aqui.' },
  { c: 'FST7', f: 'vol', t: 'choque', n: 'FST-7 (7 séries, 30 s alongando)', o: 'FST 7', s: [7, 7], S: 7, fx: [10, 12, 75, 75], d: '30 s', dp: '30 s',
    q: 'Sete séries seguidas com só 30 segundos de descanso, alongando o músculo.',
    p: ['Faça no último exercício do músculo, de preferência em máquina ou cabo.', 'Faça de 10 a 12 repetições.', 'Descanse só 30 segundos, alongando o músculo que está trabalhando.', 'Repita até completar 7 séries. Se precisar, tire um pouco de carga no meio.'], nc: 'Na planilha a coluna Séries traz 12. O FST-7 são 7 séries: foi o que ficou aqui.' },
  { c: 'CRP10', f: 'vol', t: 'choque', n: 'Repetição progressiva 1 a 10', o: 'Repetição Progressiva', s: [3, 3], S: 3, escada: 10, reps: '55', d: '1 min 30 s', dp: '60 a 90 s',
    q: '1 repetição, pausa; 2, pausa; 3… até 10, tirando carga quando precisar.',
    p: ['Comece pesado: faça 1 repetição e respire uns 5 segundos.', 'Faça 2, respire; faça 3, respire. Continue subindo até 10.', 'Quando não der para completar a próxima, tire uns 5% da carga e siga.', 'Chegou em 10? Acabou a série (são 55 repetições). Descanse de 1 minuto a 1 minuto e meio.'] },
  { c: 'CRP5', f: 'vol', t: 'choque', n: 'Repetição progressiva 1 a 5', o: 'Repetição Progressiva (curta)', s: [3, 3], S: 3, escada: 5, reps: '15', d: '1 min 30 s', dp: '60 a 90 s',
    q: 'A escada curta: 1, 2, 3, 4 e 5 repetições com carga alta.',
    p: ['Com carga alta, faça 1 repetição e respire uns 5 segundos.', 'Faça 2, respire; depois 3, 4 e 5.', 'Se travar, tire uns 5% da carga e continue.', 'São 15 repetições pesadas por série. Descanse de 1 minuto a 1 minuto e meio.'] },
  { c: 'PRE', f: 'vol', t: 'base', n: 'Pré-exaustão', o: 'Pré-Exaustão', s: [1, 2], S: 2, fx: [15, 20, 75, 75], d: '1 min', dp: '60 s',
    q: 'Cansa o músculo num exercício isolado antes do exercício composto.',
    p: ['Coloque este exercício (isolado) logo antes do composto do mesmo músculo. Ex: cadeira extensora antes do agachamento.', 'Faça de 15 a 20 repetições, perto da falha.', 'Descanse 1 minuto e vá para o composto: ele vai pedir menos carga que o normal, e é esse o objetivo.'] },
  { c: 'DA', f: 'vol', t: 'base', n: 'Descanso ativo 12 a 15', o: 'Descanso Ativo', s: [3, 6], S: 4, fx: [12, 15, 75, 70], d: '5 s', dp: '5 s (só a troca)',
    q: 'Em vez de parar entre as séries, você faz outra coisa leve.',
    p: ['Faça de 12 a 15 repetições.', 'No lugar do descanso parado, faça o descanso ativo combinado: um exercício de outro músculo, abdominal ou 30 a 60 segundos de cardio leve.', 'Volte direto para a próxima série. O intervalo é só o tempo de trocar.'] },
  { c: 'DA2', f: 'vol', t: 'base', n: 'Descanso ativo 10 a 12', o: 'Descanso Ativo 2', s: [3, 6], S: 4, fx: [10, 12, 80, 75], d: '5 s', dp: '5 s (só a troca)',
    q: 'Descanso ativo com carga um pouco maior: 10 a 12 repetições.',
    p: ['Faça de 10 a 12 repetições.', 'No lugar do descanso parado, faça o descanso ativo combinado (outro músculo, abdominal ou cardio leve).', 'Volte direto para a próxima série.'] }
];
const IDX = {}; M.forEach(m => { IDX[m.c.toUpperCase()] = m; });
let EXTRA = [];
/* métodos criados pelo treinador (ficam em CFG.metodos): mesmo formato, com f = 'meu' */
function usarProprios(L) { EXTRA = (Array.isArray(L) ? L : []).filter(m => m && m.c && m.n).map(m => Object.assign({ f: 'meu', t: 'base', s: [3, 3], d: '1 min 30 s', p: [], q: '' }, m, { meu: true })); }
const todos = () => M.concat(EXTRA);
const de = c => { if (!c) return null; const k = String(c).toUpperCase(); return EXTRA.find(m => String(m.c).toUpperCase() === k) || IDX[k] || null; };

const seriesDe = m => m.sets ? m.sets.length : (m.S || m.s[0]);
/* lista de [reps, %] das séries principais, do jeito que a planilha mostra */
function esquema(m) {
  if (m.sets) return m.sets.map(([r, p]) => ({ r: String(r), p }));
  if (m.cl) return [{ r: `${m.cl.b} × ${m.cl.r}`, p: m.pc ? m.pc[0] : null, p2: m.pc ? m.pc[1] : null }];
  if (m.fases) return m.fases.map(([r, p, t]) => ({ r: String(r), p, t }));
  if (m.escada) return [{ r: `1 a ${m.escada}`, p: 100, p2: m.escada === 10 ? 55 : 80 }];
  if (m.fx) return [{ r: m.fx[0] === m.fx[1] ? String(m.fx[0]) : `${m.fx[0]} a ${m.fx[1]}`, p: m.fx[2], p2: m.fx[3] !== m.fx[2] ? m.fx[3] : null }];
  return [];
}
const repsTxt = m => m.sets ? m.sets.map(s => s[0]).join(' · ') + (m.drops ? ' (+' + m.drops.map(d => d[0]).join(' +') + ')' : '') : m.cl ? `${m.cl.b} blocos de ${m.cl.r - 1} a ${m.cl.r}` : m.fases ? m.fases.map(f => f[0]).join(' + ') : m.escada ? `1+2+…+${m.escada}` : m.fx ? (m.fx[0] === m.fx[1] ? String(m.fx[0]) : `${m.fx[0]} a ${m.fx[1]}`) : (m.reps || '');
const pctTxt = m => { const E = esquema(m).filter(e => e.p != null); if (!E.length) return ''; const P = E.flatMap(e => [e.p, e.p2]).filter(v => v != null); const a = Math.min(...P), b = Math.max(...P); return a === b ? `${a}%` : `${a} a ${b}%`; };
const seriesTxt = m => m.sets ? String(m.sets.length) : m.s[0] === m.s[1] ? String(m.s[0]) : `${m.s[0]} a ${m.s[1]}`;
const resumoLinha = m => [`${seriesTxt(m)} ${m.cl ? (m.s[1] > 1 ? 'clusters' : 'cluster') : 'séries'}`, repsTxt(m) + ' reps', pctTxt(m) ? pctTxt(m) + ' da carga máxima' : '', 'descanso ' + (m.dp || m.d)].filter(Boolean).join(' · ');

/* aplica o método na prescrição do exercício (campos que o app já usa) e marca x.met. Devolve o próprio x. */
function aplicar(x, cod) {
  const m = de(cod); if (!m) return x;
  ['sv', 'drk', 'drp', 'rpk', 'rpm', 'rpp', 'cg', 'eqS', 'pcs', 'pcd'].forEach(k => { delete x[k]; });
  x.met = m.c; x.fmt = 'normal'; x.series = seriesDe(m); x.desc = m.d;
  if (m.sets) { x.sv = m.sets.map(([r]) => ({ r: String(r), d: m.d })); x.reps = String(Math.min(...m.sets.map(s => s[0]))) + '–' + String(Math.max(...m.sets.map(s => s[0]))); x.pcs = m.sets.map(s => s[1]); }
  else if (m.fx) { x.reps = m.fx[0] === m.fx[1] ? String(m.fx[0]) : `${m.fx[0]}–${m.fx[1]}`; x.pcs = [m.fx[2] === m.fx[3] ? m.fx[2] : Math.round((m.fx[2] + m.fx[3]) / 2)]; }
  else if (m.reps) { x.reps = m.reps; if (m.fases) x.pcs = [m.fases[0][1]]; }
  if (m.drops) { x.fmt = 'drop'; x.drk = m.drops.length; x.drp = 15; x.pcd = m.drops.map(d => d[1]); }
  if (m.rp) { x.fmt = 'restpause'; x.rpk = m.rp.k; x.rpm = m.rp.m; x.rpp = m.rp.p; }
  if (m.cl) { x.fmt = 'cluster'; x.cl = clone(m.cl); x.reps = String(m.cl.r); if (m.pc) x.pcs = [Math.round((m.pc[0] + m.pc[1]) / 2)]; }
  if (x.sv && x.rir != null) x.sv.forEach(v => { v.rir = x.rir; });
  return x;
}
function limpar(x) { ['met', 'pcs', 'pcd'].forEach(k => { delete x[k]; }); return x; }
/* % da carga máxima da série i (0 = primeira) */
function pctSerie(x, i) { const P = x.pcs; if (!Array.isArray(P) || !P.length) return null; const v = P[Math.min(i, P.length - 1)]; return v > 0 ? v : null; }
/* carga sugerida de cada série a partir da carga máxima estimada */
function cargas(x, rm1, passo) { const n = Math.max(1, Math.round(num(x.series) || 1)), L = []; for (let i = 0; i < n; i++) { const p = pctSerie(x, i); L.push(p && rm1 > 0 ? arred(rm1 * p / 100, passo) : null); } return L; }

/* passo a passo para o aluno, dentro do exercício */
function comoHTML(x, o) {
  o = o || {}; const m = de(x.met); if (!m) return '';
  const sub = o.sub || 'some 2,5 a 5 kg';
  const regra = m.t === 'reg' || m.t === 'intro' ? 'Nesta fase a carga não precisa subir: o objetivo é executar bem e recuperar.'
    : m.sets ? `Fez todas as séries com as repetições indicadas e ainda sobrou esforço na mais pesada? Na próxima vez, ${sub} em todas.`
    : m.fx && m.fx[0] !== m.fx[1] ? `Chegou a ${m.fx[1]} repetições em todas as séries com a mesma carga? Na próxima vez, ${sub} e volte a buscar ${m.fx[0]}.`
    : `Completou todas as séries como descrito, com boa técnica? Na próxima vez, ${sub}.`;
  const pc = Array.isArray(x.pcs) && x.pcs.length ? `<p class="como-pc" data-pcs="${esc(x.pcs.join(','))}"${x.pcd ? ` data-pcd="${esc(x.pcd.join(','))}"` : ''}><b>Carga de referência</b>${x.pcs.length > 1 ? esc(x.pcs.map((p, i) => `série ${i + 1}: ${p}%`).join(' · ')) : esc(`cerca de ${x.pcs[0]}%`)} da sua carga máxima${x.pcd ? esc(` · quedas: ${x.pcd.join('%, ')}%`) : ''}. Sem teste de carga máxima? Vá pela sensação descrita nos passos.</p>` : '';
  return `<details class="como tec met" open data-tec="met" data-met="${esc(m.c)}"><summary>Como fazer: ${esc(m.n)}</summary><div class="como-b"><p class="como-q">${esc(m.q)}</p><ol>${(m.p || []).map(t => `<li>${esc(t)}</li>`).join('')}</ol>${m.a ? `<p class="como-av">${esc(m.a)}</p>` : ''}${pc}<p class="como-s"><b>Quando subir a carga</b>${esc(regra)}</p></div></details>`;
}

G.MET = { PCT, pctDeReps, rm, arred, kgTx, TIPOS, FAMS, todos, de, seriesDe, esquema, repsTxt, pctTxt, seriesTxt, resumoLinha, aplicar, limpar, pctSerie, cargas, comoHTML, usarProprios, BASE: M };
})(typeof window !== 'undefined' ? window : globalThis);
