/* Seu Logbook · Testes de desempenho: força, potência e endurance (planos Consultoria completa e Só treino).
   Cada teste diz com que equipamento pode ser feito (dinamômetro, encoder/VBT, tapete de contato, app de salto, plataforma de força,
   fotocélulas, GPS, medidor de potência, ergoespirometria) e calcula o resultado na hora. Campos com tentativas aceitam várias
   (botão +) e usam a melhor. O histórico compara cada teste com o anterior do mesmo tipo. Guardado em aluno.testes. */
(function () {
  'use strict';
  if (typeof ACT === 'undefined' || typeof openSheet === 'undefined' || typeof cur === 'undefined' || typeof paneAval === 'undefined') return;
  var liberado = function () { try { return !(window.SL_planoEfetivo && SL_planoEfetivo().tipo === 'nutricao'); } catch (e) { return true; } };

  var nums = function (tx) { return String(tx == null ? '' : tx).split(/[\s\/;]+/).map(function (s) { return parseFloat(s.replace(',', '.')); }).filter(function (x) { return isFinite(x) && x > 0; }); };
  var maior = function (tx) { var v = nums(tx); return v.length ? Math.max.apply(null, v) : NaN; };
  var menor = function (tx) { var v = nums(tx); return v.length ? Math.min.apply(null, v) : NaN; };
  /* tempo: "12:30" (min:seg), "1:02:10" ou só segundos/minutos decimais conforme o campo */
  var tempoMin = function (tx) { var s = String(tx || '').trim(); if (!s) return NaN; if (s.indexOf(':') >= 0) { var p = s.split(':').map(function (x) { return parseFloat(x.replace(',', '.')); }); if (p.some(function (x) { return !isFinite(x); })) return NaN; return p.length === 3 ? p[0] * 60 + p[1] + p[2] / 60 : p[0] + p[1] / 60; } return parseFloat(s.replace(',', '.')); };
  var f = function (x, d) { return fmt(x, d == null ? 1 : d); };
  var assim = function (a, b) { return a > 0 && b > 0 ? (Math.max(a, b) - Math.min(a, b)) / Math.max(a, b) * 100 : NaN; };
  var ladoTx = function (a, b) { var x = assim(a, b); return isFinite(x) ? [f(x) + '%', 'assimetria entre os lados' + (x > 15 ? ' · acima de 15%' : x > 10 ? ' · entre 10 e 15%' : '')] : null; };
  var ritmo = function (minKm) { var m = Math.floor(minKm), s = Math.round((minKm - m) * 60); if (s === 60) { m++; s = 0; } return m + ':' + (s < 10 ? '0' : '') + s + ' /km'; };
  /* reta carga x velocidade (mínimos quadrados) */
  function reta(P) { var n = P.length, sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0; P.forEach(function (p) { sx += p[0]; sy += p[1]; sxx += p[0] * p[0]; sxy += p[0] * p[1]; syy += p[1] * p[1]; });
    var d = n * sxx - sx * sx; if (!d) return null; var b = (n * sxy - sx * sy) / d, a = (sy - b * sx) / n, r = (n * sxy - sx * sy) / Math.sqrt(d * (n * syy - sy * sy)); return { a: a, b: b, r2: r * r }; }
  var V1RM = { 'Agachamento': .3, 'Supino': .17, 'Levantamento terra': .15, 'Desenvolvimento': .2, 'Remada': .4, 'Barra fixa': .23, 'Hip thrust': .25 };

  /* campos: t = 'n' número · 'm' várias tentativas (melhor = maior) · 'mt' várias, melhor = menor · 'tp' tempo mm:ss · 'tx' texto · 'sel' lista · 'par' pares carga/velocidade
     calc(v, c) devolve [[valor, rótulo], ...]; o primeiro é o resultado principal. c = { peso, idade, sexo } */
  var T = [
    { id: 'rm', cat: 'f', n: '1RM (medido ou estimado)', tec: 'Barra e anilhas. Até 10 repetições a estimativa é confiável.',
      c: [['ex', 'Exercício', 'tx'], ['kg', 'Carga', 'n', 'kg'], ['reps', 'Repetições', 'n']], chave: 'ex', un: 'kg',
      calc: function (v, c) { if (!(v.kg > 0) || !(v.reps >= 1)) return []; var r = Math.round(v.reps), o = [];
        if (r === 1) o.push([f(v.kg) + ' kg', '1RM medido']); else { var e = v.kg * (1 + r / 30), b = r < 37 ? v.kg * 36 / (37 - r) : NaN, m = isFinite(b) ? (e + b) / 2 : e;
          o.push([f(m) + ' kg', '1RM estimado (média de Epley e Brzycki)' + (r > 10 ? ' · acima de 10 repetições a margem de erro cresce' : '')], [f(e) + ' kg', 'Epley'], [f(b) + ' kg', 'Brzycki']); v._p = m; }
        var p = r === 1 ? v.kg : v._p; if (c.peso > 0) o.push([f(p / c.peso, 2) + ' ×', 'do peso corporal']); [90, 80, 70].forEach(function (q) { o.push([f(p * q / 100) + ' kg', q + '% do 1RM']); }); v._p = p; return o; } },
    { id: 'vbt', cat: 'f', n: 'Perfil carga-velocidade (VBT)', tec: 'Encoder linear, acelerômetro ou app de vídeo. De 3 a 6 cargas crescentes, velocidade média da fase concêntrica.',
      c: [['ex', 'Exercício', 'sel', '', Object.keys(V1RM).concat(['Outro'])], ['v1', 'Velocidade no 1RM', 'n', 'm/s'], ['par', 'Carga e velocidade de cada série', 'par']], chave: 'ex', un: 'kg',
      calc: function (v) { var P = v.par || []; if (P.length < 2) return []; var R = reta(P.map(function (p) { return [p[0], p[1]]; })); if (!R || !(R.b < 0)) return [['–', 'a velocidade precisa cair quando a carga sobe: confira os valores']];
        var v1 = v.v1 > 0 ? v.v1 : (V1RM[v.ex] || .3), rm = (v1 - R.a) / R.b, l0 = -R.a / R.b; v._p = rm;
        return [[f(rm) + ' kg', '1RM estimado a ' + f(v1, 2) + ' m/s'], [f(l0) + ' kg', 'carga teórica em velocidade zero (L0)'], [f(R.a, 2) + ' m/s', 'velocidade teórica sem carga (V0)'], [f(R.r2, 2), 'R² da reta' + (R.r2 < .95 ? ' · abaixo de 0,95: repita as séries' : '')],
          [f((1 - R.a) / R.b) + ' kg', 'carga para 1,0 m/s (potência)'], [f((.5 - R.a) / R.b) + ' kg', 'carga para 0,5 m/s (força)']]; } },
    { id: 'hg', cat: 'f', n: 'Preensão manual (dinamômetro)', tec: 'Dinamômetro de preensão (tipo Jamar ou digital). 3 tentativas por mão, cotovelo a 90°, vale a melhor.',
      c: [['d', 'Mão direita', 'm', 'kgf'], ['e', 'Mão esquerda', 'm', 'kgf']], un: 'kgf',
      calc: function (v, c) { var m = Math.max(v.d || 0, v.e || 0); if (!(m > 0)) return []; v._p = m; var o = [[f(m) + ' kgf', 'melhor mão']]; if (v.d > 0 && v.e > 0) { o.push([f(v.d + v.e) + ' kgf', 'soma das duas mãos']); o.push(ladoTx(v.d, v.e)); }
        if (c.peso > 0) o.push([f(m / c.peso, 2), 'kgf por kg de peso corporal']); return o; } },
    { id: 'iso', cat: 'f', n: 'Força isométrica (dinamômetro)', tec: 'Dinamômetro de tração ou manual, célula de carga ou plataforma de força. Pico de força em 3 a 5 s, melhor de 3.',
      c: [['ex', 'Teste', 'sel', '', ['Tração na coxa média (IMTP)', 'Agachamento isométrico', 'Extensão de joelho', 'Flexão de joelho', 'Dorsal/lombar', 'Abdução de quadril', 'Adução de quadril', 'Rotação externa de ombro', 'Rotação interna de ombro', 'Outro']], ['un', 'Unidade', 'sel', '', ['kgf', 'N']],
        ['b', 'Bilateral', 'm'], ['d', 'Lado direito', 'm'], ['e', 'Lado esquerdo', 'm'], ['rfd', 'Taxa de desenvolvimento de força', 'n', 'N/s']], chave: 'ex',
      calc: function (v, c) { var u = v.un || 'kgf', m = Math.max(v.b || 0, v.d || 0, v.e || 0); if (!(m > 0)) return []; v._p = m; v._u = u; var o = [[f(m) + ' ' + u, 'pico de força']];
        if (v.d > 0 && v.e > 0) { o.push(ladoTx(v.d, v.e)); if (v.b > 0) o.push([f((1 - v.b / (v.d + v.e)) * 100) + '%', 'déficit bilateral']); }
        if (c.peso > 0) o.push(u === 'N' ? [f(m / c.peso, 1) + ' N/kg', 'força relativa'] : [f(m / c.peso, 2), 'kgf por kg de peso corporal']);
        if (/joelho/i.test(v.ex)) v._iq = 1; return o; } },
    { id: 'salto', cat: 'p', n: 'Salto vertical', tec: 'Tapete de contato, app de vídeo (tipo My Jump), plataforma de força ou encoder. Digite a altura ou o tempo de voo; melhor de 3.',
      c: [['cmj', 'Com contramovimento (CMJ)', 'm', 'cm'], ['sj', 'Agachado, sem contramovimento (SJ)', 'm', 'cm'], ['aba', 'CMJ com braços', 'm', 'cm'], ['tv', 'ou tempo de voo do CMJ', 'm', 'ms']], un: 'cm',
      calc: function (v, c) { var h = v.cmj; if (!(h > 0) && v.tv > 0) { var t = v.tv > 5 ? v.tv / 1000 : v.tv; h = 9.81 * t * t / 8 * 100; } var p = h > 0 ? h : (v.aba || v.sj); if (!(p > 0)) return []; v._p = p; var o = [[f(p) + ' cm', h > 0 ? 'altura do CMJ' + (!(v.cmj > 0) ? ' (pelo tempo de voo)' : '') : 'altura do salto']];
        if (h > 0 && c.peso > 0) { var w = 60.7 * h + 45.3 * c.peso - 2055; if (w > 0) o.push([f(w, 0) + ' W', 'potência de pico (Sayers)'], [f(w / c.peso) + ' W/kg', 'potência relativa']); }
        if (h > 0 && v.sj > 0) o.push([f((h - v.sj) / v.sj * 100) + '%', 'índice de elasticidade (CMJ sobre SJ)']); if (h > 0 && v.aba > 0) o.push([f((v.aba - h) / h * 100) + '%', 'contribuição dos braços']); return o; } },
    { id: 'dj', cat: 'p', n: 'Salto em profundidade (RSI)', tec: 'Tapete de contato, plataforma de força ou app de vídeo. Caixa de 20 a 40 cm.',
      c: [['cx', 'Altura da caixa', 'n', 'cm'], ['h', 'Altura do salto', 'm', 'cm'], ['tc', 'Tempo de contato', 'mt', 'ms']], un: 'RSI',
      calc: function (v) { if (!(v.h > 0) || !(v.tc > 0)) return []; var tc = v.tc > 5 ? v.tc / 1000 : v.tc, r = v.h / 100 / tc; v._p = r; return [[f(r, 2), 'índice de força reativa (altura ÷ tempo de contato)'], [f(tc * 1000, 0) + ' ms', 'tempo de contato' + (tc > .25 ? ' · acima de 250 ms: ciclo lento' : '')]]; } },
    { id: 'sh', cat: 'p', n: 'Salto horizontal', tec: 'Trena. Partida parada, melhor de 3.', c: [['d', 'Distância', 'm', 'cm']], un: 'cm',
      calc: function (v, c) { if (!(v.d > 0)) return []; v._p = v.d; return [[f(v.d, 0) + ' cm', 'distância']]; } },
    { id: 'mb', cat: 'p', n: 'Arremesso de medicine ball', tec: 'Medicine ball e trena. Sentado, arremesso do peito, melhor de 3.', c: [['kg', 'Peso da bola', 'n', 'kg'], ['d', 'Distância', 'm', 'm']], chave: 'kg', un: 'm',
      calc: function (v) { if (!(v.d > 0)) return []; v._p = v.d; return [[f(v.d, 2) + ' m', 'distância' + (v.kg > 0 ? ' com bola de ' + f(v.kg) + ' kg' : '')]]; } },
    { id: 'sprint', cat: 'p', n: 'Sprint', tec: 'Fotocélulas, app de vídeo, GPS ou cronômetro. Melhor de 2 ou 3, com descanso completo.',
      c: [['m', 'Distância', 'sel', '', ['10 m', '20 m', '30 m', '40 m', '60 m', '100 m']], ['t', 'Tempo', 'mt', 's'], ['p10', 'Parcial dos 10 m', 'mt', 's']], chave: 'm', un: 's', menor: true,
      calc: function (v) { var d = parseFloat(v.m); if (!(v.t > 0) || !(d > 0)) return []; v._p = v.t; var o = [[f(v.t, 2) + ' s', 'tempo nos ' + v.m], [f(d / v.t * 3.6) + ' km/h', 'velocidade média']];
        if (v.p10 > 0 && d > 10 && v.t > v.p10) o.push([f((d - 10) / (v.t - v.p10) * 3.6) + ' km/h', 'velocidade lançada depois dos 10 m']); return o; } },
    { id: 'cooper', cat: 'e', n: 'Cooper · 12 minutos', tec: 'Pista ou GPS do relógio. Maior distância em 12 minutos.', c: [['d', 'Distância', 'n', 'm']], un: 'ml/kg/min',
      calc: function (v) { if (!(v.d > 0)) return []; var x = (v.d - 504.9) / 44.73; v._p = x; return [[f(x) + ' ml/kg/min', 'VO2máx estimado'], [f(v.d / 200) + ' km/h', 'velocidade média'], [ritmo(12 / (v.d / 1000)), 'ritmo médio']]; } },
    { id: 'c24', cat: 'e', n: 'Corrida de 2.400 m', tec: 'Pista ou GPS do relógio.', c: [['t', 'Tempo', 'tp', 'min:seg']], un: 'ml/kg/min',
      calc: function (v) { if (!(v.t > 0)) return []; var x = 483 / v.t + 3.5; v._p = x; return [[f(x) + ' ml/kg/min', 'VO2máx estimado'], [ritmo(v.t / 2.4), 'ritmo médio']]; } },
    { id: 'rock', cat: 'e', n: 'Caminhada de 1 milha (Rockport)', tec: 'Pista ou esteira, relógio e frequência cardíaca (cinta ou relógio). Para iniciantes e sedentários: 1.609 m andando o mais rápido possível.',
      c: [['t', 'Tempo', 'tp', 'min:seg'], ['fc', 'Frequência cardíaca no fim', 'n', 'bpm']], un: 'ml/kg/min',
      calc: function (v, c) { if (!(v.t > 0) || !(v.fc > 0)) return []; if (!(c.peso > 0) || !(c.idade > 0) || !c.sexo) return [['–', 'faltam peso, idade ou sexo na ficha do aluno']];
        var x = 132.853 - .0769 * c.peso * 2.2046 - .3877 * c.idade + 6.315 * (c.sexo === 'M' ? 1 : 0) - 3.2649 * v.t - .1565 * v.fc; v._p = x; return [[f(x) + ' ml/kg/min', 'VO2máx estimado']]; } },
    { id: 'leger', cat: 'e', n: 'Vai e vem de 20 m (Léger)', tec: 'Áudio do teste (app ou caixa de som) e 20 m marcados. Anote a velocidade do último estágio completo.',
      c: [['v', 'Velocidade do último estágio', 'n', 'km/h']], un: 'ml/kg/min',
      calc: function (v, c) { if (!(v.v > 0)) return []; var i = c.idade > 0 ? Math.min(c.idade, 18) : 18, x = 31.025 + 3.238 * v.v - 3.248 * i + .1536 * i * v.v; v._p = x; return [[f(x) + ' ml/kg/min', 'VO2máx estimado'], [f(v.v) + ' km/h', 'velocidade aeróbia máxima no teste']]; } },
    { id: 'yoyo', cat: 'e', n: 'Yo-Yo intermitente (nível 1)', tec: 'Áudio do teste e 20 m marcados mais 5 m de recuperação. Esportes coletivos.', c: [['d', 'Distância total', 'n', 'm']], un: 'm',
      calc: function (v) { if (!(v.d > 0)) return []; v._p = v.d; return [[f(v.d, 0) + ' m', 'distância percorrida'], [f(v.d * .0084 + 36.4) + ' ml/kg/min', 'VO2máx estimado (Bangsbo)']]; } },
    { id: 'tt', cat: 'e', n: 'Contrarrelógio de corrida', tec: 'Pista ou GPS do relógio. Serve para acompanhar o ritmo em 1, 3, 5 ou 10 km.',
      c: [['km', 'Distância', 'sel', '', ['1 km', '3 km', '5 km', '10 km', '21,1 km']], ['t', 'Tempo', 'tp', 'min:seg'], ['fc', 'Frequência cardíaca média', 'n', 'bpm']], chave: 'km', un: 'min', menor: true,
      calc: function (v) { var d = parseFloat(String(v.km).replace(',', '.')); if (!(v.t > 0) || !(d > 0)) return []; v._p = v.t; var o = [[ritmo(v.t / d), 'ritmo médio'], [f(d / v.t * 60) + ' km/h', 'velocidade média']];
        [5, 10, 21.1].forEach(function (q) { if (q > d) o.push([ritmo(v.t * Math.pow(q / d, 1.06) / q), 'ritmo previsto para ' + String(q).replace('.', ',') + ' km (Riegel)']); }); return o; } },
    { id: 'ftp', cat: 'e', n: 'Potência no ciclismo (FTP)', tec: 'Medidor de potência ou rolo inteligente. Potência média de 20 minutos no máximo sustentável.',
      c: [['w', 'Potência média de 20 min', 'n', 'W'], ['fc', 'Frequência cardíaca média', 'n', 'bpm']], un: 'W',
      calc: function (v, c) { if (!(v.w > 0)) return []; var x = v.w * .95; v._p = x; var o = [[f(x, 0) + ' W', 'FTP (95% dos 20 minutos)']]; if (c.peso > 0) o.push([f(x / c.peso, 2) + ' W/kg', 'potência relativa']);
        [['Z2 · resistência', .56, .75], ['Z3 · ritmo', .76, .9], ['Z4 · limiar', .91, 1.05], ['Z5 · VO2máx', 1.06, 1.2]].forEach(function (z) { o.push([f(x * z[1], 0) + ' a ' + f(x * z[2], 0) + ' W', z[0]]); }); return o; } },
    { id: 'ergo', cat: 'e', n: 'Ergoespirometria ou teste com lactato', tec: 'Laudo de laboratório: analisador de gases ou lactímetro. Digite os valores do laudo para montar as zonas de treino.',
      c: [['vo2', 'VO2máx medido', 'n', 'ml/kg/min'], ['fcm', 'Frequência cardíaca máxima', 'n', 'bpm'], ['l1', 'Frequência no limiar 1', 'n', 'bpm'], ['l2', 'Frequência no limiar 2', 'n', 'bpm'], ['vl2', 'Velocidade no limiar 2', 'n', 'km/h'], ['vmax', 'Velocidade máxima no teste', 'n', 'km/h']], un: 'ml/kg/min',
      calc: function (v) { var o = []; if (v.vo2 > 0) { v._p = v.vo2; o.push([f(v.vo2) + ' ml/kg/min', 'VO2máx medido']); } if (v.l1 > 0 && v.l2 > v.l1) { o.push(['até ' + f(v.l1, 0) + ' bpm', 'zona leve (abaixo do limiar 1)'], [f(v.l1 + 1, 0) + ' a ' + f(v.l2, 0) + ' bpm', 'zona moderada (entre os limiares)'], ['acima de ' + f(v.l2, 0) + ' bpm', 'zona intensa (acima do limiar 2)']); }
        if (v.vl2 > 0) o.push([ritmo(60 / v.vl2), 'ritmo no limiar 2']); if (v.vmax > 0) o.push([ritmo(60 / v.vmax), 'ritmo na velocidade máxima']); if (!o.length && v.fcm > 0) o.push([f(v.fcm, 0) + ' bpm', 'frequência cardíaca máxima']); if (!v._p && v.l2 > 0) v._p = v.l2; return o; } }
  ];
  var CAT = { f: 'Força', p: 'Potência', e: 'Endurance' }, POR = {}; T.forEach(function (t) { POR[t.id] = t; });
  window.SL_testes = { T: T, reta: reta, tempoMin: tempoMin, liberado: liberado, nome: function (x) { var t = POR[x.tipo]; if (!t) return ''; return t.n.replace(/ \(.*\)$/, '') + (t.chave && x.v && x.v[t.chave] ? ' · ' + (t.chave === 'kg' ? fmt(x.v.kg) + ' kg' : x.v[t.chave]) : ''); } };


  /* vai para o app do aluno (aba Evolução): o último resultado de cada teste e o anterior igual, para a variação */
  var mp0 = window.montarPortal;
  if (typeof mp0 === 'function') window.montarPortal = function (a) { var S = mp0.apply(this, arguments); try {
    if (S && S.ativo !== false && liberado() && (a.testes || []).length) { var L = a.testes.slice().sort(function (x, y) { return y.data.localeCompare(x.data); }), v = {}, o = [];
      L.forEach(function (x) { var t = POR[x.tipo]; if (!t) return; var g = x.tipo + '|' + (x.chave || ''); if (v[g]) { if (v[g].ant == null && x.p != null && x.data < v[g].d) v[g].ant = x.p; return; }
        v[g] = { cat: t.cat, n: (t.n.replace(/ \(.*\)$/, '') + (t.chave && x.v[t.chave] ? ' · ' + (t.chave === 'kg' ? fmt(x.v.kg) + ' kg' : x.v[t.chave]) : '')).slice(0, 70), d: x.data, r: (x.res || []).slice(0, 3), p: x.p, ant: null, menor: !!t.menor }; o.push(v[g]); });
      S.tst = o.slice(0, 30); }
  } catch (e) {} return S; };
  var st = document.createElement('style');
  st.textContent = '.tt-g{display:grid;gap:8px}.tt-o{display:block;width:100%;text-align:left;border:1px solid var(--rule,rgba(128,128,128,.25));border-radius:14px;padding:11px 13px;background:none;color:inherit;cursor:pointer;font:inherit}.tt-o b{display:block;font-size:14px}.tt-o span{display:block;font-size:12px;color:var(--ink-2);line-height:1.35;margin-top:2px}' +
    '.tt-h{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-2);margin:14px 0 6px}.tt-h:first-child{margin-top:0}.tt-p{display:grid;grid-template-columns:1fr 1fr auto;gap:6px;margin-bottom:6px}.tt-p input{min-width:0}.tt-full{grid-column:1/-1}';
  document.head.appendChild(st);

  function ctx(a) { return { peso: num(a.dados.peso), idade: idadeDe(a.dados), sexo: sexoDe(a.dados.sexo) }; }
  function ler(t, sh) { var v = {}; t.c.forEach(function (c) { var e = sh.querySelector('[data-c="' + c[0] + '"]'); if (c[2] === 'par') { v.par = [].map.call(sh.querySelectorAll('.tt-p'), function (r) { var i = r.querySelectorAll('input'); return [num(i[0].value), num(i[1].value)]; }).filter(function (p) { return p[0] > 0 && p[1] > 0; }); return; }
    if (!e) return; var x = e.value; v[c[0]] = c[2] === 'n' ? num(x) : c[2] === 'm' ? maior(x) : c[2] === 'mt' ? menor(x) : c[2] === 'tp' ? tempoMin(x) : x; if (/^(m|mt|tp)$/.test(c[2]) && x.trim()) (v._tx = v._tx || {})[c[0]] = x.trim(); }); return v; }
  function campo(c, val) {
    var lbl = c[1] + (c[3] ? ' <span class="at-u">(' + c[3] + ')</span>' : '');
    if (c[2] === 'sel') return '<label class="campo">' + lbl + '<select data-c="' + c[0] + '">' + c[4].map(function (o) { return '<option' + (o === val ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select></label>';
    if (c[2] === 'par') { var P = (val && val.length ? val : [[], [], []]); return '<div class="tt-full"><div class="campo" style="margin-bottom:4px">' + c[1] + ' <span class="at-u">(kg e m/s)</span></div><div id="ttPar">' + P.map(par).join('') + '</div><button class="btn btn-line" type="button" id="ttMais" style="margin-bottom:10px">Adicionar série</button></div>'; }
    var i = '<input data-c="' + c[0] + '" ' + (c[2] === 'tx' ? '' : c[2] === 'tp' ? 'inputmode="text" placeholder="12:30" ' : 'inputmode="decimal" ') + 'value="' + esc(val == null ? '' : val) + '">';
    if (c[2] === 'm' || c[2] === 'mt') i = '<span class="at-f">' + i + '<button type="button" data-ttm="' + c[0] + '" aria-label="Outra tentativa">+</button></span>';
    return '<label class="campo' + (c[2] === 'tx' ? ' tt-full' : '') + '">' + lbl + i + '</label>';
  }
  function par(p) { return '<div class="tt-p"><input inputmode="decimal" placeholder="kg" value="' + esc(p && p[0] ? p[0] : '') + '"><input inputmode="decimal" placeholder="m/s" value="' + esc(p && p[1] ? p[1] : '') + '"><button type="button" class="btn btn-line" data-ttx aria-label="Remover série">×</button></div>'; }

  ACT.novoTeste = function () {
    var a = cur(), usados = {}; (a.testes || []).forEach(function (x) { usados[x.tipo] = 1; });
    openSheet({ title: 'Novo teste', tall: true, body: ['f', 'p', 'e'].map(function (k) { return '<div class="tt-h">' + CAT[k] + '</div><div class="tt-g">' + T.filter(function (t) { return t.cat === k; }).map(function (t) { return '<button class="tt-o" type="button" data-act="abrirTeste" data-tipo="' + t.id + '"><b>' + t.n + '</b><span>' + t.tec + '</span></button>'; }).join('') + '</div>'; }).join(''),
      foot: '<button class="btn btn-line" type="button" data-act="closeSheet">Cancelar</button>' });
  };
  ACT.abrirTeste = function (el) { var tipo = el.dataset.tipo; swapSheet(function () { testeSheet(tipo, null); }); };
  ACT.editTeste = function (el) { var x = (cur().testes || []).find(function (y) { return y.id === el.dataset.id; }); if (x) testeSheet(x.tipo, x); };

  function testeSheet(tipo, reg) {
    var a = cur(), t = POR[tipo]; if (!t) return; var c = ctx(a), R = reg ? clone(reg) : { id: uid(), tipo: tipo, data: todayISO(), v: {}, obs: '' };
    var ult = !reg ? (a.testes || []).filter(function (x) { return x.tipo === tipo; }).sort(function (x, y) { return y.data.localeCompare(x.data); })[0] : null;
    var val = function (k, tp) { if (R.v._tx && R.v._tx[k]) return R.v._tx[k]; if (R.v[k] != null && R.v[k] === R.v[k]) return R.v[k]; if (ult && /^(sel|tx)$/.test(tp) && ult.v[k] != null) return ult.v[k]; if (ult && k === 'v1') return ult.v.v1; return ''; };
    openSheet({ title: t.n, tall: true, body: '<p class="note" style="margin:0 0 12px">' + t.tec + '</p><div class="form"><label class="campo">Data<input id="ttD" type="date" value="' + esc(R.data) + '"></label>' +
        (t.id === 'rm' ? '' : '<label class="campo">Peso no dia <span class="at-u">(kg)</span><input id="ttW" inputmode="decimal" value="' + esc(R.peso || (isFinite(c.peso) ? c.peso : '')) + '"></label>') +
        t.c.map(function (x) { return campo(x, x[2] === 'par' ? R.v.par : val(x[0], x[2])); }).join('') + '</div>' +
        (t.id === 'rm' ? '<div id="ttDia"></div>' : '') +
        '<div class="at-i" id="ttR" style="margin:4px 0 14px"></div><label class="campo">Observações<textarea id="ttO" placeholder="Equipamento, protocolo, condições do dia">' + esc(R.obs || '') + '</textarea></label>' +
        (reg ? '<button class="btn btn-danger" type="button" id="ttDel">Excluir teste</button>' : ''),
      foot: '<button class="btn btn-line" type="button" data-act="closeSheet">Cancelar</button><button class="btn btn-ink" type="button" id="ttOk">Salvar teste</button>',
      onMount: function (sh) {
        var calc = function () { var v = ler(t, sh), w = $('ttW') ? num($('ttW').value) : c.peso, cc = { peso: w > 0 ? w : c.peso, idade: c.idade, sexo: c.sexo }, o = (t.calc(v, cc) || []).filter(Boolean);
          $('ttR').innerHTML = o.map(function (x) { return '<div><b>' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join(''); return { v: v, o: o, peso: cc.peso }; };
        sh.addEventListener('input', calc); sh.addEventListener('change', function (e) { if (e.target.dataset.c === 'ex' && t.id === 'vbt') { var i = sh.querySelector('[data-c=v1]'); if (i && V1RM[e.target.value]) i.value = String(V1RM[e.target.value]).replace('.', ','); } calc(); });
        sh.addEventListener('click', function (e) { var b = e.target.closest('[data-ttm]'); if (b) { e.preventDefault(); var i = sh.querySelector('[data-c="' + b.dataset.ttm + '"]'); if (i.value.trim()) i.value = i.value.trim() + ' '; i.focus(); try { i.setSelectionRange(i.value.length, i.value.length); } catch (x) {} return; }
          if (e.target.closest('[data-ttx]')) { var r = e.target.closest('.tt-p'); if (sh.querySelectorAll('.tt-p').length > 2) r.remove(); calc(); return; }
          var d = e.target.closest('[data-dia]'); if (d) { sh.querySelector('[data-c=ex]').value = d.dataset.n; sh.querySelector('[data-c=kg]').value = d.dataset.kg; sh.querySelector('[data-c=reps]').value = d.dataset.r; calc(); } });
        var mais = $('ttMais'); if (mais) mais.onclick = function () { $('ttPar').insertAdjacentHTML('beforeend', par()); };
        if (t.id === 'vbt' && !reg) { var i1 = sh.querySelector('[data-c=v1]'); if (i1 && !i1.value) i1.value = String(V1RM[sh.querySelector('[data-c=ex]').value] || .3).replace('.', ','); }
        if (t.id === 'rm' && !reg) try { /* melhores séries dos últimos 45 dias do diário de treino: um toque preenche */
          var E = evoDe(a, true).ex, lim = new Date(Date.now() - 45 * 864e5).toISOString().slice(0, 10), L = [];
          Object.keys(E).forEach(function (k) { var b = null; (a.registros.treinos || []).forEach(function (tr) { if (tr.data < lim) return; (tr.exs || []).forEach(function (x) { if ((x.exId || x.n) !== k) return; (x.sets || []).forEach(function (z) { var e = e1rm(z.kg, z.reps); if (e && (!b || e > b.e)) b = { e: e, kg: num(z.kg), r: parseInt(z.reps, 10), n: x.n }; }); }); }); if (b) L.push(b); });
          L.sort(function (x, y) { return y.e - x.e; }); if (L.length) $('ttDia').innerHTML = '<div class="campo" style="margin-bottom:6px">Do diário de treino (últimos 45 dias)</div><div class="opts scroll" style="margin-bottom:12px">' + L.slice(0, 8).map(function (b) { return '<button class="opt sm" type="button" data-dia data-n="' + esc(b.n) + '" data-kg="' + b.kg + '" data-r="' + b.r + '">' + esc(b.n) + ' · ' + f(b.kg) + ' kg × ' + b.r + '</button>'; }).join('') + '</div>';
        } catch (e) {}
        calc();
        $('ttOk').onclick = function () { var X = calc(); if (!X.o.length || X.o[0][0] === '–') { toast('Preencha os campos do teste'); return; }
          var v = X.v; R.data = $('ttD').value || todayISO(); R.obs = $('ttO').value.trim(); R.peso = X.peso > 0 ? X.peso : ''; R.p = isFinite(v._p) ? Math.round(v._p * 100) / 100 : null; R.un = v._u || t.un || '';
          R.res = X.o.map(function (x) { return [x[0], x[1]]; }); R.chave = t.chave ? String(v[t.chave] == null ? '' : v[t.chave]).trim().toLowerCase() : '';
          Object.keys(v).forEach(function (k) { if (k[0] === '_' && k !== '_tx') delete v[k]; else if (typeof v[k] === 'number' && !isFinite(v[k])) delete v[k]; }); R.v = v;
          a.testes = a.testes || []; var i = a.testes.findIndex(function (x) { return x.id === R.id; }); if (i >= 0) a.testes[i] = R; else a.testes.push(R);
          touch(a); closeSheet(); renderAluno(); toast('Teste salvo'); };
        var d = $('ttDel'); if (d) d.onclick = function () { swapSheet(function () { confirmar({ title: 'Excluir este teste?', text: 'Os outros testes não mudam.', ok: 'Excluir', danger: true, onOk: function () { a.testes = a.testes.filter(function (x) { return x.id !== R.id; }); touch(a); renderPane(); } }); }); };
      } });
  }

  /* bloco na aba de avaliação: último resultado de cada teste, com a variação desde o anterior igual */
  var _pane = paneAval;
  paneAval = function (p, a) {
    _pane(p, a); if (!liberado()) return;
    try {
      var L = (a.testes || []).slice().sort(function (x, y) { return y.data.localeCompare(x.data); }), vistos = {}, html = '';
      ['f', 'p', 'e'].forEach(function (k) {
        var itens = L.filter(function (x) { return POR[x.tipo] && POR[x.tipo].cat === k; }); if (!itens.length) return;
        html += '<div class="tt-h">' + CAT[k] + '</div><div class="lst" style="margin-bottom:4px">' + itens.map(function (x) {
          var t = POR[x.tipo], g = x.tipo + '|' + (x.chave || ''), ant = L.find(function (y) { return y !== x && y.tipo === x.tipo && (y.chave || '') === (x.chave || '') && y.data < x.data && y.p != null; }), dif = '';
          if (ant && x.p != null && !vistos[g]) { var d = x.p - ant.p, bom = t.menor ? d < 0 : d > 0; if (Math.abs(d) >= .005) dif = ' <span style="color:var(--' + (bom ? 'up' : 'down') + ')">' + (d > 0 ? '+' : '−') + f(Math.abs(d), Math.abs(d) < 1 ? 2 : 1) + (ant.p ? ' (' + f(Math.abs(d) / ant.p * 100) + '%)' : '') + '</span>'; }
          vistos[g] = 1; var nome = t.n.replace(/ \(.*\)$/, '') + (t.chave && x.v[t.chave] ? ' · ' + (t.chave === 'kg' ? f(x.v.kg) + ' kg' : x.v[t.chave]) : '');
          return '<button class="li" type="button" data-act="editTeste" data-id="' + x.id + '"><span class="li-m"><span class="li-t">' + esc(nome) + '</span><span class="li-s">' + dataBR(x.data) + ' · ' + esc((x.res && x.res[0] ? x.res[0][0] + ' ' + x.res[0][1].split(' · ')[0] : '')) + dif + '</span></span></button>'; }).join('') + '</div>';
      });
      p.insertAdjacentHTML('beforeend', '<div class="block" style="margin-top:14px"><div class="row-sw" style="margin-bottom:8px"><h3 style="margin:0">Testes de desempenho</h3><span class="note">força, potência e endurance</span></div>' +
        (html || '<p class="note" style="margin:0 0 10px">1RM, perfil carga-velocidade, dinamometria, saltos, sprint, VO2máx e zonas de treino. Cada teste mostra com que equipamento pode ser feito.</p>') +
        '<button class="btn btn-ink btn-full" type="button" data-act="novoTeste" style="margin-top:10px">Novo teste</button></div>');
    } catch (e) {}
  };
})();
