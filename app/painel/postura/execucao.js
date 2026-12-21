/* Análise de execução por vídeo: BlazePose Heavy (Google, Apache 2.0), 33 pontos do corpo, rodando no navegador.
   Execucao.processar(video) -> quadros com os pontos; Execucao.medir(quadros, familia, vista) -> repetições, medidas e achados. */
(function () {
  const BASE = (document.currentScript && document.currentScript.src.replace(/[^/]*$/, '')) || 'postura/';
  let modelo = null, carr = null;
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('script')); document.head.appendChild(s); });
  async function carregar() {
    if (modelo) return modelo;
    if (!carr) carr = (async () => { if (!window.tf) await script(BASE + 'tf.min.js'); try { await tf.setBackend('webgl'); } catch (e) { await tf.setBackend('cpu'); } await tf.ready();
      modelo = await tf.loadGraphModel(BASE + 'blazepose-heavy.json'); return modelo; })().catch(e => { carr = null; throw e; });
    return carr;
  }
  const sig = v => 1 / (1 + Math.exp(-v));
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const cg = cv.getContext('2d', { willReadFrequently: true });
  /* r = recorte quadrado: centro, lado e giro. O modelo foi treinado com o corpo em pé no recorte: no stiff ou deitado no banco, o recorte gira junto com o corpo e o resultado é desgirado depois */
  function inferir(src, W, H, r) {
    const k = 256 / r.l, a = r.a || 0, cs = Math.cos(a), sn = Math.sin(a); cg.setTransform(1, 0, 0, 1, 0, 0); cg.fillStyle = '#000'; cg.fillRect(0, 0, 256, 256);
    cg.translate(128, 128); cg.rotate(-a); cg.scale(k, k); cg.translate(-r.cx, -r.cy); cg.drawImage(src, 0, 0, W, H); cg.setTransform(1, 0, 0, 1, 0, 0);
    const [ld, fl, wd] = tf.tidy(() => modelo.execute(tf.browser.fromPixels(cv).toFloat().div(255).expandDims(0), ['Identity_2', 'Identity_3', 'Identity_4']));
    const v = ld.dataSync(), flag = fl.dataSync()[0], w3 = wd.dataSync(); ld.dispose(); fl.dispose(); wd.dispose();
    const pt = i => { const x = (v[i * 5] - 128) / k, y = (v[i * 5 + 1] - 128) / k; return { x: r.cx + x * cs - y * sn, y: r.cy + x * sn + y * cs }; }, aux = [pt(33), pt(34)];
    const kp = []; for (let i = 0; i < 33; i++) kp.push({ ...pt(i), s: Math.min(sig(v[i * 5 + 3]), sig(v[i * 5 + 4])) });
    /* pontos em 3D (metros, origem no quadril): dão o ângulo real da articulação, mesmo com a câmera um pouco fora de posição */
    const w = []; for (let i = 0; i < 33; i++) { const x = w3[i * 3], y = w3[i * 3 + 1]; w.push([Math.round((x * cs - y * sn) * 1000), Math.round((x * sn + y * cs) * 1000), Math.round(w3[i * 3 + 2] * 1000)]); }
    return { kp, flag, w, aux };
  }
  /* recorte do próximo quadro: o modelo devolve dois pontos auxiliares, o centro do quadril e o tamanho do corpo. São mais firmes que a caixa dos pontos visíveis */
  function roiDe(r, W, H) { const [a, b] = r.aux, l = 2.5 * Math.hypot(b.x - a.x, b.y - a.y); if (!(l > Math.max(W, H) * .12) || a.x < -.2 * W || a.x > 1.2 * W || a.y < -.2 * H || a.y > 1.2 * H) return null;
    return { cx: a.x, cy: a.y, l: Math.min(l, 2 * Math.max(W, H)), a: Math.atan2(b.x - a.x, a.y - b.y) }; }
  /* quem é o aluno: procura pessoas em várias partes da imagem e fica com a maior e mais central (ou com a que foi tocada).
     Sem isso, numa academia cheia, a leitura pode grudar em alguém sentado ao fundo. */
  function procurar(src, W, H, ponto) {
    const M = Math.max(W, H), C = [], centros = []; if (ponto) [.95, .6, .4].forEach(f => centros.push([ponto[0], ponto[1], M * f]));
    else { centros.push([W / 2, H / 2, M]); [.75, .5].forEach(f => [.5, .25, .75].forEach(x => centros.push([W * (W < H ? x : .5 + (x - .5) * 1.2), H * .55, M * f]))); }
    for (const [cx, cy, l] of centros) {
      let r = inferir(src, W, H, { cx, cy, l }); if (r.flag < .4) continue; let n = roiDe(r, W, H); if (!n || C.some(c => Math.hypot(c.n.cx - n.cx, c.n.cy - n.cy) < .2 * c.n.l && n.l > .7 * c.n.l && n.l < 1.4 * c.n.l)) continue;
      r = inferir(src, W, H, n); if (r.flag < .5) continue; n = roiDe(r, W, H); if (!n) continue;
      const vis = r.kp.slice(11).reduce((u, p) => u + p.s, 0) / 22, longe = ponto ? Math.hypot(n.cx - ponto[0], n.cy - ponto[1]) / n.l : Math.abs(n.cx - W / 2) / W;
      if (ponto) { const V = r.kp.filter(p => p.s > .3), xs = V.map(p => p.x), ys = V.map(p => p.y), m = n.l * .04, dentro = V.length > 5 && ponto[0] > Math.min(...xs) - m && ponto[0] < Math.max(...xs) + m && ponto[1] > Math.min(...ys) - m && ponto[1] < Math.max(...ys) + m;
        C.push({ r, n, nota: r.flag * (.4 + vis) * (dentro ? 1 : .2) / (.1 + longe) }); } /* com o toque, vale quem está debaixo do dedo, não quem é maior */
      else C.push({ r, n, nota: n.l * r.flag * (.4 + vis) * (1 - .6 * longe) }); }
    return C.sort((a, b) => b.nota - a.nota)[0] || null;
  }
  /* um quadro: segue a mesma pessoa do quadro anterior; se o corpo "pular" para outro lugar ou mudar de tamanho de repente, não aceita */
  function quadro(src, W, H, st) {
    const aceita = n => n && n.l > .62 * st.roi.l && n.l < 1.6 * st.roi.l && Math.hypot(n.cx - st.roi.cx, n.cy - st.roi.cy) < .35 * st.roi.l;
    if (st.roi) {
      let r = inferir(src, W, H, st.roi), n = r.flag > .3 ? roiDe(r, W, H) : null;
      if (!aceita(n)) { r = inferir(src, W, H, { cx: st.roi.cx, cy: st.roi.cy, l: st.roi.l * 1.25, a: st.roi.a }); n = r.flag > .3 ? roiDe(r, W, H) : null; }
      if (aceita(n)) { st.roi = n; st.fora = 0; return r; }
      if ((st.fora = (st.fora || 0) + 1) < (st.paciencia || 4)) return perdido(r);
      st.ponto = [st.roi.cx, st.roi.cy]; st.roi = null; }
    const c = procurar(src, W, H, st.ponto) || (st.ponto && !st.fixo ? procurar(src, W, H) : null); st.fora = 0;
    if (!c) return perdido(inferir(src, W, H, { cx: W / 2, cy: H / 2, l: Math.max(W, H) }));
    st.roi = c.n; return c.r;
  }
  const perdido = r => ({ kp: r.kp.map(p => ({ x: p.x, y: p.y, s: 0 })), flag: 0, w: r.w });
  const ir = (v, t) => new Promise(ok => { let f = false; const fim = () => { if (f) return; f = true; v.removeEventListener('seeked', fim); ok(); }; v.addEventListener('seeked', fim); setTimeout(fim, 4000); v.currentTime = t; });
  async function duracao(v) { if (v.readyState < 1) await new Promise((ok, no) => { v.addEventListener('loadedmetadata', ok, { once: true }); v.addEventListener('error', () => no(new Error('video')), { once: true }); });
    if (!isFinite(v.duration)) { await ir(v, 1e7); await ir(v, 0); } return isFinite(v.duration) ? v.duration : 0; }
  async function processar(v, o) {
    o = o || {}; await carregar(); const dur = Math.min(await duracao(v), o.max || 30), W = v.videoWidth, H = v.videoHeight, st = { ponto: o.ponto || null, fixo: !!o.ponto }, Q = [];
    if (!dur || !W) throw new Error('video');
    let fps = o.fps || 0;
    if (!fps) { /* mede quanto este aparelho leva por quadro e lê o máximo que couber no tempo alvo, entre 10 e 30 quadros por segundo */
      const s0 = {}; for (let i = 0; i < 2; i++) { await ir(v, i * .1); quadro(v, W, H, s0); }
      const t0 = performance.now(); for (let i = 0; i < 4; i++) { await ir(v, .2 + i * .1); quadro(v, W, H, s0); }
      const ms = (performance.now() - t0) / 4, cabe = (o.alvo || 60) * 1000 / (dur * ms); fps = [30, 24, 20, 15, 12].find(f => f <= cabe) || 10; }
    const n = Math.floor(dur * fps); st.paciencia = Math.max(3, Math.round(fps * .4));
    if (o.ponto && o.em > .05) { await ir(v, Math.min(o.em, dur - .05)); const c = procurar(v, W, H, o.ponto); if (c) st.ponto = [c.n.cx, c.n.cy]; }
    for (let i = 0; i < n; i++) { await ir(v, i / fps); const r = quadro(v, W, H, st);
      Q.push({ t: Math.round(i / fps * 100) / 100, f: Math.round(r.flag * 100) / 100, k: r.kp.map(p => [Math.round(p.x), Math.round(p.y), Math.round(p.s * 100)]), w: r.w });
      if (o.onProg) o.onProg((i + 1) / n); if (o.parar && o.parar()) break; }
    return { ver: LEITURA, W, H, fps, q: Q };
  }

  /* ---------- geometria ---------- */
  const I = { nariz: 0, orelha: [7, 8], ombro: [11, 12], cotovelo: [13, 14], punho: [15, 16], quadril: [23, 24], joelho: [25, 26], tornozelo: [27, 28], calcanhar: [29, 30], ponta: [31, 32] };
  const P = (q, i) => ({ x: q.k[i][0], y: q.k[i][1], s: q.k[i][2] / 100 });
  const ang = (a, b, c) => { const v1 = [a.x - b.x, a.y - b.y], v2 = [c.x - b.x, c.y - b.y], d = Math.hypot(...v1) * Math.hypot(...v2); return d ? Math.acos(Math.max(-1, Math.min(1, (v1[0] * v2[0] + v1[1] * v2[1]) / d))) * 180 / Math.PI : 180; };
  const vert = (a, b) => Math.abs(Math.atan2(b.x - a.x, -(b.y - a.y)) * 180 / Math.PI); // inclinação de a→b em relação à vertical (0 = em pé)
  const P3 = (q, i) => q.w[i];
  const ang3 = (a, b, c) => { const u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], v = [c[0] - b[0], c[1] - b[1], c[2] - b[2]], d = Math.hypot(...u) * Math.hypot(...v); return d ? Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / d))) * 180 / Math.PI : 180; };
  const vert3 = (a, b) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], d = Math.hypot(...u); return d ? Math.acos(Math.max(-1, Math.min(1, -u[1] / d))) * 180 / Math.PI : 0; }; // 0 = em pé (y aponta para baixo)
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const med = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : NaN; };
  const pct = (a, p) => { const s = a.filter(isFinite).sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.max(0, Math.round(p * (s.length - 1))))] : NaN; };
  let JAN = 1; /* meia janela da suavização, em quadros: sempre perto de 0,1 s, qualquer que seja a taxa de leitura */
  function suave(a) { const n = JAN, m = a.map((v, i) => med(a.slice(Math.max(0, i - n), i + n + 1))); return m.map((v, i) => { const w = m.slice(Math.max(0, i - n), i + n + 1); return w.reduce((s, x) => s + x, 0) / w.length; }); }
  const r1 = v => Math.round(v * 10) / 10, r0 = v => Math.round(v);

  /* giro do corpo em relação à câmera, pelos ombros e quadris em 3D: 0° = de frente (ou de costas), 90° = de perfil */
  function giro(q) { const g = (a, b) => Math.atan2(Math.abs(q.w[a][2] - q.w[b][2]), Math.abs(q.w[a][0] - q.w[b][0])) * 180 / Math.PI; return (g(11, 12) + g(23, 24)) / 2; }
  const giroTip = Q => med(Q.map(giro));
  function vistaAuto(Q) { return giroTip(Q) >= 45 ? 'lado' : 'frente'; }
  /* lado do corpo virado para a câmera: o de pontos mais visíveis */
  function ladoVisivel(Q) { const s = l => Q.reduce((t, q) => t + [11, 13, 15, 23, 25, 27].reduce((u, i) => u + q.k[i + l][2], 0), 0); return s(0) >= s(1) ? 0 : 1; }
  /* de lado e de perfil, o ângulo medido na imagem fica mais perto do real que o 3D do modelo (conferido com o boneco 3D, que tem ângulos conhecidos).
     Braço que abre para fora do plano (supino, puxada, sumô) ou câmera na diagonal continuam no 3D */
  function noPlano(Q, fam, vista, nx) { return vista === 'lado' && ['agach', 'quadril', 'joelho', 'braco', 'gluteo', 'core'].includes(fam) && !/sumo|cossaco|lateral|abducao|aducao|abdutora|adutora/.test(nx) && giroTip(Q) >= 60; }
  function sinais(q, l, plano) {
    const om = P(q, 11 + l), co = P(q, 13 + l), pu = P(q, 15 + l), qd = P(q, 23 + l), jo = P(q, 25 + l), to = P(q, 27 + l), ca = P(q, 29 + l), po = P(q, 31 + l);
    const O = P3(q, 11 + l), C = P3(q, 13 + l), U = P3(q, 15 + l), Qd = P3(q, 23 + l), J = P3(q, 25 + l), T = P3(q, 27 + l);
    return { joelho: plano === true ? ang(qd, jo, to) : ang3(Qd, J, T), quadril: plano === true ? ang(om, qd, jo) : ang3(O, Qd, J), cotovelo: plano === 'min' ? Math.min(ang(om, co, pu), ang3(O, C, U)) : plano ? ang(om, co, pu) : ang3(O, C, U), tronco: vert3(Qd, O), braco: ang3(Qd, O, C), ubraco: vert3(O, C), linha: ang3(O, Qd, T),
      j2: ang(qd, jo, to), t2: vert(qd, om),
      om, co, pu, qd, jo, to, ca, po, perna: dist(qd, jo) + dist(jo, to), torso: dist(om, qd) };
  }
  /* joelho para dentro, visto de frente: ângulo do joelho fora da linha quadril–tornozelo, positivo quando vai para o meio do corpo */
  function valgo(q) { let m = 0; const cx = (P(q, 27).x + P(q, 28).x) / 2; [0, 1].forEach(l => { const a = P(q, 23 + l), j = P(q, 25 + l), t = P(q, 27 + l), lin = a.x + (t.x - a.x) * ((j.y - a.y) / ((t.y - a.y) || 1)), d = 180 - ang(a, j, t); if (Math.sign(cx - j.x) === Math.sign(j.x - lin) && Math.abs(j.x - lin) > 2) m = Math.max(m, d); }); return m; }

  /* trechos fora da série: a pessoa virada (pegando ou guardando o peso) ou com os pés em outro lugar. Devolve um booleano por quadro */
  function naSerie(Q, t, vista, livre) {
    const gi = Q.map(giro), g0 = med(gi), px = Q.map(q => (P(q, 27).x + P(q, 28).x) / 2), p0 = med(px), perna = pct(Q.map(q => dist(P(q, 23), P(q, 25)) + dist(P(q, 25), P(q, 27))), .8) || 1;
    const pe = Q.map(q => Math.min(q.k[27][2], q.k[28][2]) >= 50);
    const ruim = Q.map((q, i) => Math.abs(gi[i] - g0) > 40 || (!livre && pe[i] && Math.abs(px[i] - p0) > .35 * perna));
    /* um quadro solto não conta: vale o que acontece na maior parte de meio segundo em volta */
    const ok = ruim.map((_, i) => { let n = 0, r = 0; for (let k = i; k >= 0 && t[i] - t[k] <= .25; k--) { n++; r += ruim[k]; } for (let k = i + 1; k < Q.length && t[k] - t[i] <= .25; k++) { n++; r += ruim[k]; } return r / n <= .5; });
    return ok.filter(Boolean).length < Q.length * .4 ? ok.map(() => true) : ok;
  }

  function repeticoes(x, t, minAmp, val) {
    val = val || x.map(() => true); const xv = x.filter((_, i) => val[i]);
    const lo = pct(xv, .04), hi = pct(xv, .96), amp = hi - lo; if (!(amp >= minAmp)) return { reps: [], lo, hi, amp };
    const ini = med(xv.slice(0, 3)), repHi = Math.abs(ini - hi) < Math.abs(ini - lo), u = x.map(v => repHi ? (hi - v) / amp : (v - lo) / amp), R = [];
    const cabe = r => r.i1 - r.i0 >= 3 && t[r.i1] - t[r.i0] >= .3;
    let i0 = -1, im = -1, iv = -1, ant = 0; /* iv = ponto mais baixo depois do pico; ant = fim da repetição anterior */
    const fechar = (i1, parcial) => { const r = { i0, im, i1, parcial }; if (u[im] > .35 && u[im] * amp >= minAmp && cabe(r)) { R.push(r); ant = i1; } /* repetição curta também conta: é a que mais precisa aparecer */ i0 = -1; };
    for (let i = 0; i < u.length; i++) {
      if (!val[i]) { if (i0 >= 0) { if (iv > im && u[iv] < .4) fechar(iv, false); else i0 = -1; } ant = i + 1; continue; }
      if (i0 < 0) { if (u[i] > .3) { let j = i; while (j > ant && u[j - 1] > .05 && u[j - 1] < u[j] + .004) j--; i0 = j; im = iv = i; } }
      else {
        if (u[i] > u[im]) im = iv = i; else if (u[i] < u[iv]) iv = i;
        const fim = i === u.length - 1;
        if (u[i] < .2) { let k = i; while (k + 1 < u.length && val[k + 1] && u[k] > .04 && u[k + 1] < u[k] - .003) k++; fechar(k, false); i = Math.max(i, k); }
        /* voltou a subir sem chegar ao começo: repetição com final incompleto, e já começa a próxima */
        else if (u[im] > .6 && u[iv] < .5 && u[im] - u[iv] > .35 && u[i] - u[iv] > .25) { const v = iv; fechar(v, false); i0 = v; im = iv = i; }
        else if (fim) fechar(u[iv] < .4 ? iv : i, u[iv] >= .4);
      }
    }
    return { reps: R.filter(r => !r.parcial || R.length === 1), lo, hi, amp, repHi, u };
  }

  /* nomes das fases conforme o movimento */
  const FASES = { agach: ['Topo', 'Descida', 'Fundo', 'Subida'], puxar: ['Alongado', 'Puxada', 'Contraído', 'Volta'], outros: ['Início', 'Contração', 'Pico', 'Volta'] };
  function fasesDe(fam, f1con) { /* [descanso, 1ª metade, pico, 2ª metade] */
    if (fam === 'agach' || fam === 'quadril' || fam === 'empurrar') return f1con ? ['Fundo', 'Subida', 'Topo', 'Descida'] : FASES.agach;
    const F = fam === 'puxar' ? FASES.puxar : FASES.outros; return f1con ? F : [F[2], F[3], F[0], F[1]]; }
  const VER = 5, LEITURA = 3; /* VER: cálculo das medidas; LEITURA: pontos lidos do vídeo. Só a mudança da leitura obriga a ler o vídeo de novo */

  function medir(dados, fam, vista, nomeEx) {
    const F = (window.Familias || {}).FAM || {}, cfg = F[fam] || F.agach, Q = dados.q.filter(q => q.f > .3);
    if (Q.length < 8) return { erro: 'pessoa', reps: [], achados: [{ nivel: 'atencao', txt: 'Não encontrei uma pessoa de corpo inteiro no vídeo.' }] };
    JAN = Math.max(1, Math.round((dados.fps || 10) / 10)); vista = vista || vistaAuto(Q); let l = ladoVisivel(Q);
    const nx = String(nomeEx || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const plano = noPlano(Q, fam, vista, nx) || (fam === 'empurrar' && vista === 'frente' && giroTip(Q) < 24 ? 'min' : false), /* de frente, o cotovelo que abre para o lado aparece melhor na imagem e o que fica junto do corpo, no 3D: vale o mais fechado */ S = [Q.map(q => sinais(q, 0, plano)), Q.map(q => sinais(q, 1, plano))], t = Q.map(q => q.t), nome = cfg.sinal;
    const serieDe = k => vista === 'frente' ? suave(S[0].map((s, i) => (s[nome] + S[1][i][nome]) / 2)) : suave(S[k].map(s => s[nome]));
    if (fam === 'gluteo' && vista === 'lado') { const a0 = serieDe(0), a1 = serieDe(1); l = (pct(a0, .96) - pct(a0, .04)) >= (pct(a1, .96) - pct(a1, .04)) ? 0 : 1; }
    const livre = /afundo|avanco|passada|caminh|step|jump|salto|burpee|agilidade/.test(nx), val = naSerie(Q, t, vista, livre);
    /* um braço de cada vez (rosca alternada, unilateral), visto de frente: vale o braço que está se mexendo, não a média dos dois */
    const K2 = [0, 1].map(k => suave(S[k].map(s => s[nome]))), alt = vista === 'frente' && (['braco', 'ombro'].includes(fam) || /alternad|unilateral|serrote/.test(nx)) && (() => { const [a, b] = K2, mi = L => L.reduce((u, v) => u + v, 0) / L.length, ma = mi(a), mb = mi(b); let ab = 0, aa = 0, bb = 0; a.forEach((v, i) => { ab += (v - ma) * (b[i] - mb); aa += (v - ma) ** 2; bb += (b[i] - mb) ** 2; }); return Math.max(aa, bb) / a.length > 100 && ab / Math.sqrt(aa * bb || 1) < .3; })();
    const base2 = K2.map(a => med(a.slice(0, Math.max(3, Math.round((dados.fps || 10) * .3))))), xAlt = alt && K2[0].map((v, i) => Math.abs(v - base2[0]) >= Math.abs(K2[1][i] - base2[1]) ? v : K2[1][i]);
    const x = xAlt || serieDe(l), A = S[l], B = S[1 - l], D = repeticoes(x, t, fam === 'core' ? 12 : 18, val);
    /* só contam as articulações que o movimento usa: numa rosca, o pé fora do quadro não atrapalha */
    const PT = { empurrar: [11, 13, 15], puxar: [11, 13, 15], braco: [11, 13, 15, 23], ombro: [11, 13, 15, 23], joelho: [23, 25, 27] }[fam] || [11, 13, 23, 25, 27], PTs = vista === 'frente' ? PT.flatMap(i => [i, i + 1]) : PT.map(i => i + l);
    const visib = r0(med(Q.map(q => PTs.reduce((u, i) => u + q.k[i][2], 0) / PTs.length)));
    /* na barra fixa e na paralela quem sobe é o corpo, a mão fica parada */
    const corpo = /barra fixa|gravitron|graviton|paralela|mergulho/.test(nx), maoFixa = corpo || /flexao|push.?up|apoio/.test(nx), gt = giroTip(Q), diag = gt > 24 && gt < 58;
    /* em que sentido do ângulo está a fase concêntrica (a de fazer força): subindo = estendendo */
    const conSobe = { agach: true, joelho: !/flexora/.test(nx), quadril: true, empurrar: true, puxar: false, braco: /triceps|frances|testa/.test(nx), ombro: true, gluteo: !/aducao|adutora/.test(nx), core: false }[fam] !== false;
    const out = { fam, vista, mao: corpo ? -2 : vista === 'frente' ? -1 : 15 + l, corpo, diag, alt, maoFixa, costas: vista === 'frente' && med(Q.map(q => q.k[11][0] - q.k[12][0])) < 0, /* de costas, o ombro esquerdo aparece à esquerda */ lado: l ? 'direito' : 'esquerdo', visib, ver: VER, plano, nome: nomeEx || '', fps: dados.fps || 10, serie: { t, v: x.map(r1), nome }, reps: [], cols: [], achados: [] };
    const ach = (nivel, txt) => out.achados.push({ nivel, txt });
    { const n = val.filter(v => !v).length; if (n) out.fora = r1(n / (dados.fps || 10)); }
    if (visib < 70) ach('atencao', 'Pontos do corpo pouco visíveis neste vídeo (' + visib + '%). As medidas abaixo podem estar erradas: peça um vídeo de perto, com mais luz e sem nada na frente do corpo.');
    const tr = suave(A.map(s => s.tronco)), ubM = suave(A.map(s => s.ubraco)), jo = suave(A.map(s => s.joelho)), qd = suave(A.map(s => s.quadril)), ctM = vista === 'frente' ? suave(A.map((s, i) => (s.cotovelo + B[i].cotovelo) / 2)) : suave(A.map(s => s.cotovelo)), ctK = S.map(L => suave(L.map(s => s.cotovelo))), brK = S.map(L => suave(L.map(s => s.braco))), ubK = S.map(L => suave(L.map(s => s.ubraco))), brM = suave(A.map((s, i) => vista === 'frente' ? (s.braco + B[i].braco) / 2 : s.braco));
    const perna = med(A.map(s => s.perna)) || 1, torso = med(A.map(s => s.torso)) || 1;
    const faixa = (a, i0, i1, f) => f(...a.slice(i0, i1 + 1));
    const C = (k, tt, un) => out.cols.push({ k, t: tt, un });
    const peVis = med(Q.map(q => Math.min(q.k[29 + l][2], q.k[31 + l][2])));
    if (diag) ach('info', 'Câmera na diagonal: a contagem e os tempos valem, mas alinhamento dos joelhos, diferença entre os lados e caminho da carga não são avaliados. Para esses, peça um vídeo bem de lado ou bem de frente.');
    /* corpo cortado: ombro ou tornozelo fora da imagem em boa parte do vídeo (o modelo "inventa" o que não vê) */
    const fora = Q.filter(q => [PT[0] + l, PT[PT.length - 1] + l].some(i => q.k[i][0] < 0 || q.k[i][1] < dados.H * .02 || q.k[i][0] > dados.W || q.k[i][1] > dados.H * .985)).length / Q.length;
    if (fora > .3) ach('atencao', 'Parte do corpo que este exercício usa fica fora do vídeo. As medidas não são confiáveis: peça um vídeo com o movimento inteiro aparecendo.');
    const fraca = out.fraca = visib < 60 || fora > .3;
    /* escala (metros por pixel) pelo tronco: comprimento em 3D dividido pelo comprimento na imagem */
    const mpp = med(Q.map(q => { const a = P3(q, 11 + l), b = P3(q, 23 + l), d2 = dist(P(q, 11 + l), P(q, 23 + l)); return d2 > 5 ? Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 1000 / d2 : NaN; }).filter(isFinite)) || 0;
    /* carga: o punho do lado visível (de frente, o meio dos dois punhos) acompanha a barra ou o halter */
    const mao = Q.map((q, i) => corpo ? { x: (A[i].om.x + B[i].om.x) / 2, y: (A[i].om.y + B[i].om.y) / 2 } : vista === 'frente' ? { x: (A[i].pu.x + B[i].pu.x) / 2, y: (A[i].pu.y + B[i].pu.y) / 2 } : A[i].pu), maoY = suave(mao.map(p => p.y)), maoX = suave(mao.map(p => p.x));
    const comCarga = ['agach', 'quadril', 'empurrar', 'puxar'].includes(fam) && /barra|smith|terra|stiff|supino|desenvolvimento|remada|halter|kettlebell|rack|frontal|sumo|goblet|puxada|push|bom dia|hip thrust/.test(nx), coxa = pct(A.map(s => dist(s.qd, s.jo)), .9) || 1;
    const meioPe = med(A.filter((_, i) => val[i]).map(s => (s.ca.x + s.po.x) / 2)); /* pé parado: um quadro em que o pé some não desloca a referência */
    const baseCalc = med(A.slice(0, 4).map(s => s.po.y - s.ca.y));
    const DEF = {
      agach: () => { C('prof', 'Flexão do joelho', '°'); if (vista === 'lado') { C('paral', 'Quadril abaixo do joelho', '%'); C('tronco', 'Inclinação do tronco', '°'); C('calc', 'Calcanhar sobe', '%'); } else C('valgo', 'Joelho para dentro', '°'); },
      joelho: () => { C('prof', 'Amplitude do joelho', '°'); },
      quadril: () => { C('flex', 'Flexão do quadril', '°'); C('joelhoF', 'Flexão do joelho', '°'); C('lock', 'Extensão no topo', '°'); C('barra', 'Mãos à frente do pé', '%'); },
      empurrar: () => { C('cotMin', 'Cotovelo embaixo', '°'); C('cotMax', 'Cotovelo em cima', '°'); if (vista === 'frente') C('assim', 'Diferença entre os lados', '%'); },
      puxar: () => { C('cotMin', 'Cotovelo no fim', '°'); C('cotMax', 'Cotovelo estendido', '°'); C('balanco', 'Balanço do tronco', '°'); },
      braco: () => { C('ampl', 'Amplitude do cotovelo', '°'); C('deriva', 'Movimento do braço', '°'); C('balanco', 'Balanço do tronco', '°'); },
      ombro: () => { C('elev', 'Elevação do braço', '°'); C('cotP', 'Cotovelo no alto', '°'); C('balanco', 'Balanço do tronco', '°'); },
      gluteo: () => { C('ampl', 'Amplitude do quadril', '°'); C('joelhoA', 'Joelho varia', '°'); C('balanco', 'Balanço do tronco', '°'); },
      core: () => { C('ampl', 'Amplitude do quadril', '°'); }
    };
    (DEF[fam] || DEF.agach)();
    if (comCarga && mpp) { C('vel', 'Velocidade concêntrica', ' m/s'); if (vista === 'lado') C('desv', 'Desvio horizontal da carga', ' cm'); }
    D.reps.forEach(r => {
      const { i0, im, i1 } = r, va = a => Math.max(...a) - Math.min(...a), kR = alt ? (va(K2[0].slice(i0, i1 + 1)) >= va(K2[1].slice(i0, i1 + 1)) ? 0 : 1) : -1;
      const ct = alt ? ctK[kR] : ctM, br = alt ? brK[kR] : brM, ub = alt ? ubK[kR] : ubM;
      /* começo e fim pela velocidade: a pausa entre as repetições não entra no tempo da descida nem no da subida */
      const vu = i => Math.abs(D.u[Math.min(D.u.length - 1, i + 1)] - D.u[Math.max(0, i - 1)]), corta = (a, b, passo) => { let p = a, mv = 0; for (let i = a; i <= b; i++) if (vu(i) > mv) { mv = vu(i); p = i; } const fim = passo < 0 ? a : b; while (p !== fim && vu(p) > .1 * mv) p += passo; return p; };
      const j0 = corta(i0, im, -1), j1 = corta(im, i1, 1), cort = i0 === 0 && D.u[0] > .25; /* cort: o vídeo já começa no meio da repetição */
      const m = {}, mx = (a) => faixa(a, i0, i1, Math.max), mn = (a) => faixa(a, i0, i1, Math.min);
      const f1 = cort ? null : r1(t[im] - t[j0]), f2 = r1(t[j1] - t[im]);
      m.prof = r0(180 - mn(jo)); m.tronco = r0(mx(tr)); m.balanco = r0(mx(tr) - mn(tr));
      /* calcanhar: só quando calcanhar e ponta do pé estão bem visíveis no vídeo */
      m.calc = peVis >= 65 ? r1(Math.max(0, faixa(A.map(s => s.po.y - s.ca.y), i0, i1, Math.max) - baseCalc) / perna * 100) : null;
      m.valgo = r0(Math.max(...Q.slice(i0, i1 + 1).map(valgo)));
      const ib = qd.indexOf(mn(qd), i0); /* ponto mais baixo do quadril na repetição */
      m.flex = r0(180 - mn(qd)); m.joelhoF = r0(180 - jo[ib]); m.lock = r0(mx(qd));
      const frente = Math.sign(A[i0].po.x - A[i0].ca.x) || 1; m.barra = r0(pct(A.slice(i0, i1 + 1).map(s => frente * (s.pu.x - (livre ? (s.ca.x + s.po.x) / 2 : meioPe))), .9) / perna * 100);
      m.cotMin = r0(mn(ct)); m.cotMax = r0(mx(ct)); m.ampl = fam === 'braco' ? r0(mx(ct) - mn(ct)) : r0(mx(qd) - mn(qd)); m.deriva = r0(mx(ub) - mn(ub));
      { const df = A.map((s, k) => s.pu.y - B[k].pu.y), b0 = med(df.slice(i0, i0 + 3)); m.assim = r1(med(df.slice(i0, i1 + 1).map(v => Math.abs(v - b0)).sort((a, b) => b - a).slice(0, 5)) / torso * 100); } /* a partir da posição inicial: câmera um pouco torta não conta como diferença */
      m.elev = r0(mx(br)); m.cotP = r0(ct[im]); m.joelhoA = r0(mx(jo) - mn(jo));
      /* quadril sobe antes do tronco (terra): na subida, quando o joelho já estendeu metade, o quadril abriu menos de um quarto */
      const [sa, sb] = D.repHi ? [im, i1] : [i0, im]; /* trecho da subida */
      if (fam === 'quadril' && m.joelhoF > 40) { const j0 = jo[sa], j1 = jo[sb], q0 = qd[sa], q1 = qd[sb]; for (let k = sa; k <= sb; k++) if ((jo[k] - j0) / ((j1 - j0) || 1) >= .5) { m.sobe = (qd[k] - q0) / ((q1 - q0) || 1) < .25; break; } }
      const f1con = (!D.repHi) === conSobe; /* a primeira metade da repetição sobe o ângulo quando o vídeo começa na posição fechada */
      /* paralela: quanto o quadril desce em relação ao joelho, em % do comprimento da coxa (positivo = abaixo do joelho) */
      m.paral = r0(Math.max(...A.slice(i0, i1 + 1).map(s => s.qd.y - s.jo.y)) / coxa * 100);
      { const [ca, cb] = f1con ? [i0, im] : [im, i1], dt = t[cb] - t[ca]; m.vel = mpp && dt > 0 ? Math.round(Math.abs(maoY[cb] - maoY[ca]) * mpp / dt * 100) / 100 : null;
        m.desv = mpp ? r0((faixa(maoX, i0, i1, Math.max) - faixa(maoX, i0, i1, Math.min)) * mpp * 100) : null; }
      /* parada no pico: do primeiro ao último quadro a menos de 6% da amplitude dele */
      let p0 = im, p1 = im; while (p0 > i0 && D.u[p0 - 1] > D.u[im] - .06) p0--; while (p1 < i1 && D.u[p1 + 1] > D.u[im] - .06) p1++;
      m.lock = r0(D.repHi ? Math.max(...qd.slice(im, i1 + 1)) : mx(qd)); /* extensão que fecha esta repetição */
      if (!out.fases) out.fases = fasesDe(fam, f1con);
      out.reps.push({ ...(alt ? { lado: kR ? 'direito' : 'esquerdo' } : {}), t0: t[cort ? i0 : j0], tm: t[im], t1: t[j1], p0: t[p0], p1: t[p1], exc: f1con ? f2 : f1, con: f1con ? f1 : f2, m });
    });
    const R = out.reps, n = R.length, md = k => { const z = R.map(r => r.m[k]).sort((a, b) => a - b), h = n >> 1; return !n ? NaN : n % 2 ? z[h] : (z[h - 1] + z[h]) / 2; } /* a repetição típica: uma fora do padrão não muda o resumo e aparece à parte */, var_ = k => n > 1 ? Math.max(...R.map(r => r.m[k])) - Math.min(...R.map(r => r.m[k])) : 0, alg = k => R.some(r => r.m[k]);
    if (!n) {
      if (fam === 'core') { const li = r0(med(A.map(s => s.linha))); out.cols = [{ k: 'linha', t: 'Linha ombro–quadril–pé', un: '°' }]; out.iso = { linha: li, seg: r1(t[t.length - 1] - t[0]) };
        ach(li < 165 ? 'atencao' : 'ok', li < 165 ? `Corpo fora de linha (${li}°): quadril caído ou alto demais.` : `Corpo alinhado (${li}°) durante ${out.iso.seg} s.`); }
      else ach('atencao', 'Não identifiquei repetições completas. O vídeo precisa mostrar o movimento inteiro, do começo ao fim.');
      return out;
    }
    /* ---------- checagens de cada repetição: Bom, Observar (perto do limite, dentro da margem de erro) ou Ajustar ---------- */
    const ate = (v, lim, marg) => v <= lim ? 'ok' : v <= lim + marg ? 'info' : 'atencao', desde = (v, lim, marg) => v >= lim ? 'ok' : v >= lim - marg ? 'info' : 'atencao';
    const vg = (v, d) => v.toFixed(d || 0).replace('.', ','), limLock = plano === true ? 166 : vista === 'lado' ? 162 : 150, ehStiff = /stiff|romeno|bom dia/.test(nx);
    const CH = { prof: 'Profundidade', ampl: 'Amplitude', lock: 'Extensão no topo', tronco: 'Inclinação do tronco', bal: 'Tronco parado', calc: 'Calcanhar no chão', valgo: 'Joelhos na linha dos pés', barra: 'Carga perto do corpo', junto: 'Quadril e tronco sobem juntos', joe: 'Joelhos quase parados', traj: 'Carga em linha reta', cotE: 'Cotovelo estende', lados: 'Lados iguais', along: 'Alongamento na volta', cot: 'Cotovelo parado', exc: 'Fase de volta controlada' };
    const CHK = {
      agach: (m, c) => { if (vista === 'lado') { c('prof', m.paral >= -8 ? 'ok' : m.paral >= -30 ? 'info' : 'atencao', m.paral >= 0 ? 'até o joelho ou abaixo' : `quadril ${-m.paral}% acima do joelho`); c('tronco', ate(m.tronco, 60, 7), m.tronco + '°'); if (m.calc != null) c('calc', ate(m.calc, 6, 3), m.calc > 1 ? 'sobe ' + vg(m.calc, 0) + '%' : 'firme'); }
        else { c('ampl', desde(m.prof, 80, 7), m.prof + '° de flexão'); if (!diag) c('valgo', ate(m.valgo, 12, 3), m.valgo > 3 ? m.valgo + '° para dentro' : 'alinhados'); } },
      joelho: (m, c) => c('ampl', desde(m.prof, 60, 7), m.prof + '°'),
      quadril: (m, c) => { c('lock', desde(m.lock, limLock, 7), m.lock + '°'); if (vista === 'lado' && !diag) c('barra', ate(m.barra, 30, 7), m.barra > 5 ? `${m.barra}% da perna à frente` : 'sobre o pé');
        if (m.joelhoF > 40 && !ehStiff) c('junto', m.sobe ? 'atencao' : 'ok', m.sobe ? 'quadril sobe antes' : 'sim'); if (ehStiff) c('joe', m.joelhoF <= 50 ? 'ok' : 'info', m.joelhoF + '° de flexão'); },
      empurrar: (m, c) => { c('ampl', ate(m.cotMin, 100, 7), `cotovelo a ${m.cotMin}°`); c('cotE', m.cotMax >= 150 ? 'ok' : 'info', m.cotMax + '°'); if (vista === 'frente' && !diag && !maoFixa && !alt) c('lados', ate(m.assim, 8, 3), m.assim > 8 ? vg(m.assim, 0) + '% de diferença' : 'sim'); },
      puxar: (m, c) => { c('bal', ate(m.balanco, 20, 5), `balança ${m.balanco}°`); c('along', m.cotMax >= 150 ? 'ok' : 'info', `cotovelo a ${m.cotMax}°`); },
      braco: (m, c) => { c('ampl', desde(m.ampl, 90, 7), m.ampl + '°'); c('cot', ate(m.deriva, 25, 5), `move ${m.deriva}°`); c('bal', ate(m.balanco, 12, 5), `balança ${m.balanco}°`); },
      ombro: (m, c) => { c('ampl', m.elev > 110 ? 'info' : desde(m.elev, 70, 7), `braço a ${m.elev}°`); c('bal', ate(m.balanco, 12, 5), `balança ${m.balanco}°`); },
      gluteo: (m, c) => c('bal', ate(m.balanco, 12, 5), `balança ${m.balanco}°`), core: () => {}
    };
    R.forEach(x => { x.c = []; const c = (k, nivel, v) => x.c.push({ k, nivel, v }); (CHK[fam] || CHK.agach)(x.m, c);
      if (comCarga && mpp && vista === 'lado' && !diag && (fam === 'agach' || fam === 'quadril')) c('traj', x.m.desv <= 12 ? 'ok' : 'info', `desvia ${x.m.desv} cm`);
      if (fam !== 'core' && x.exc != null) c('exc', x.exc >= 1 ? 'ok' : 'info', vg(x.exc, 1) + ' s');
      if (fraca) x.c.forEach(y => { if (y.nivel === 'atencao') y.nivel = 'info'; }); }); /* leitura pouco confiável não vira correção */
    out.chk = CH; if (['agach', 'quadril', 'empurrar'].includes(fam)) out.chk = Object.assign({}, CH, { exc: 'Descida controlada' });
    out.chk = Object.fromEntries(Object.entries(out.chk).filter(([k]) => R.some(x => x.c.some(c => c.k === k))));
    /* o ajuste principal: primeiro o que pede correção, depois o que se repete mais; a ordem das checagens desempata */
    { const T = Object.keys(out.chk).map(k => { const L = R.map((x, i) => [i + 1, (x.c.find(c => c.k === k) || {}).nivel]); return { k, at: L.filter(y => y[1] === 'atencao').map(y => y[0]), inf: L.filter(y => y[1] === 'info').map(y => y[0]) }; });
      const p = T.filter(y => y.at.length).sort((a, b) => b.at.length - a.at.length)[0], q = T.filter(y => y.inf.length).sort((a, b) => b.inf.length - a.inf.length)[0];
      if (p) out.foco = { k: p.k, nivel: 'atencao', reps: p.at.concat(p.inf).sort((a, b) => a - b) }; else if (q) out.foco = { k: q.k, nivel: 'info', reps: q.inf }; }
    /* altura da carga ao longo do vídeo, em cm a partir do ponto mais baixo */
    if (comCarga && mpp) { const b = Math.max(...maoY.filter((_, i) => val[i])); out.carga = { t, v: maoY.map(y => r1((b - y) * mpp * 100)) }; }
    /* as séries vão para a ficha do aluno: no máximo 240 pontos cada */
    const rala = z => { const p = Math.ceil(z.t.length / 240); if (p > 1) { z.t = z.t.filter((_, i) => i % p === 0); z.v = z.v.filter((_, i) => i % p === 0); } }; rala(out.serie); if (out.carga) rala(out.carga);
    const nv = (v, lim, marg, menor) => (menor ? desde(v, lim, marg) : ate(v, lim, marg)); /* mesmo critério das checagens, para a média */
    const maior = k => R.some(x => x.c.some(c => c.k === k && c.nivel !== 'ok')) ? ', na maioria das repetições.' : '.';
    const regra = {
      agach: () => { if (vista === 'lado') { const pp = md('paral'); /* de lado, a profundidade vem da altura do quadril em relação ao joelho: é mais firme que o ângulo, que o modelo subestima no agachamento fundo */
          if (pp >= -8) ach('ok', 'Boa profundidade: o quadril desce até a altura do joelho ou abaixo' + maior('prof')); else if (pp >= -30) ach('info', 'Fica um pouco acima da paralela: o quadril para antes da altura do joelho.'); else ach('atencao', 'Amplitude curta: o quadril fica bem acima do joelho.'); }
        else if (md('prof') < 80) ach(nv(md('prof'), 80, 7, true), `Amplitude curta: o joelho flexiona ${r0(md('prof'))}° (menos de 90°).`); else ach('ok', `Boa amplitude: joelho flexiona ${r0(md('prof'))}°.`);
        if (vista === 'lado') { if (md('tronco') > 60) ach(nv(md('tronco'), 60, 7), `Tronco muito inclinado à frente (${r0(md('tronco'))}°).`); if (peVis >= 65 && md('calc') > 6) ach(nv(md('calc'), 6, 3), 'O calcanhar sai do chão na descida.'); }
        else if (diag) { /* sem avaliação dos joelhos na diagonal */ } else if (Math.max(...R.map(r => r.m.valgo)) > 12) ach(nv(Math.max(...R.map(r => r.m.valgo)), 12, 3), `Joelho entra para dentro (até ${Math.max(...R.map(r => r.m.valgo))}°).`); else ach('ok', 'Joelhos alinhados com os pés.');
        if (var_('prof') > 15) ach('info', `A profundidade varia ${r0(var_('prof'))}° entre as repetições.`); },
      joelho: () => { if (md('prof') < 60) ach(nv(md('prof'), 60, 7, true), `Amplitude curta no joelho (${r0(md('prof'))}°).`); else ach('ok', `Amplitude do joelho: ${r0(md('prof'))}°.`); },
      quadril: () => { if (md('lock') < limLock) ach(nv(md('lock'), limLock, 7, true), `Não finaliza a extensão do quadril no topo (${r0(md('lock'))}°).`); else ach('ok', 'Finaliza a extensão do quadril no topo' + maior('lock'));
        if (vista === 'lado' && !diag && md('barra') > 30) ach(nv(md('barra'), 30, 7), 'A carga se afasta do corpo: as mãos passam bem à frente do meio do pé.'); if (alg('sobe')) ach('atencao', 'O quadril sobe antes do tronco na saída do chão.');
        if (var_('flex') > 15) ach('info', `A flexão do quadril varia ${r0(var_('flex'))}° entre as repetições.`); },
      empurrar: () => { if (md('cotMin') > 100) ach(nv(md('cotMin'), 100, 7), `Amplitude curta: o cotovelo só fecha até ${r0(md('cotMin'))}°.`); else ach('ok', `Boa amplitude: cotovelo fecha até ${r0(md('cotMin'))}°.`);
        if (md('cotMax') < 150) ach('info', `Não estende os cotovelos por completo no final (${r0(md('cotMax'))}°).`); if (vista === 'frente' && !diag && !maoFixa && !alt && md('assim') > 8) ach(nv(md('assim'), 8, 3), 'Um lado sobe antes do outro.'); },
      puxar: () => { if (md('balanco') > 20) ach(nv(md('balanco'), 20, 5), `Balanço do tronco para puxar (${r0(md('balanco'))}°).`); else ach('ok', 'Tronco estável durante a puxada.'); if (md('cotMax') < 150) ach('info', `Não alonga por completo na volta (cotovelo a ${r0(md('cotMax'))}°).`); },
      braco: () => { if (md('ampl') < 90) ach(nv(md('ampl'), 90, 7, true), `Amplitude curta no cotovelo (${r0(md('ampl'))}°).`); else ach('ok', `Boa amplitude no cotovelo (${r0(md('ampl'))}°).`); if (md('deriva') > 25) ach(nv(md('deriva'), 25, 5), `O braço se move junto (${r0(md('deriva'))}°): o cotovelo deveria ficar parado.`); if (md('balanco') > 12) ach(nv(md('balanco'), 12, 5), `Balanço do tronco para ajudar (${r0(md('balanco'))}°).`); },
      ombro: () => { if (md('elev') < 70) ach(nv(md('elev'), 70, 7, true), `Amplitude curta: o braço sobe ${r0(md('elev'))}°.`); else if (md('elev') > 110) ach('info', `O braço sobe acima da linha do ombro (${r0(md('elev'))}°).`); else ach('ok', `Elevação até ${r0(md('elev'))}°.`); if (md('balanco') > 12) ach(nv(md('balanco'), 12, 5), `Balanço do tronco para ajudar (${r0(md('balanco'))}°).`); },
      gluteo: () => { ach('ok', `Amplitude do quadril: ${r0(md('ampl'))}°.`); if (md('balanco') > 12) ach(nv(md('balanco'), 12, 5), `O tronco se move junto (${r0(md('balanco'))}°): o movimento deveria vir só do quadril.`); },
      core: () => { ach('ok', `Amplitude: ${r0(md('ampl'))}°.`); }
    };
    (regra[fam] || regra.agach)();
    /* a média esconde um erro de uma repetição só: avisa o que pede ajuste e ainda não apareceu acima */
    if (n > 1) Object.keys(out.chk).forEach(k => { const L = R.map((x, i) => [i + 1, (x.c.find(c => c.k === k) || {}).nivel]).filter(y => y[1] === 'atencao').map(y => y[0]); if (L.length && L.length <= n / 2 && k !== 'valgo' && k !== 'junto') ach('info', `${out.chk[k]}: ajustar ${L.length > 1 ? 'nas repetições' : 'na repetição'} ${L.join(', ').replace(/, (\d+)$/, ' e $1')}.`); });
    if (comCarga && mpp && n >= 3) { const vs = R.map(r => r.m.vel).filter(x => x > 0), best = Math.max(...vs), ult = vs[vs.length - 1]; if (vs.length >= 3 && best > 0 && (best - ult) / best > .2) ach('info', `Perda de velocidade de ${r0((best - ult) / best * 100)}% entre a repetição mais rápida e a última (sinal de fadiga).`); }
    if (comCarga && mpp && vista === 'lado' && !diag && (fam === 'agach' || fam === 'quadril') && md('desv') > 12) ach('info', `A carga se desloca ${r0(md('desv'))} cm para frente e para trás; o ideal é subir e descer quase em linha reta.`);
    const eL = R.map(r => r.exc).filter(v => v != null), exc = eL.length ? eL.reduce((s, v) => s + v, 0) / eL.length : 9;
    if (exc < 1 && fam !== 'core') ach('info', `Fase excêntrica rápida (${r1(exc).toString().replace('.', ',')} s em média): dá para controlar mais.`);
    if (n > 1 && R[n - 1].con > R[0].con * 1.5 && R[n - 1].con - R[0].con > .4) ach('info', 'A última repetição foi bem mais lenta que a primeira (perto da falha).');
    if (fraca) out.achados.forEach(a => { if (a.nivel === 'atencao' && !/confiáveis|erradas/.test(a.txt)) a.nivel = 'info'; });
    return out;
  }
  /* pontos de um instante qualquer, interpolados entre dois quadros (para desenhar o esqueleto sobre o vídeo) */
  function pontosEm(dados, t) { const Q = dados.q; if (!Q.length) return null; let i = Math.min(Q.length - 1, Math.max(0, Math.floor(t * dados.fps))); const a = Q[i], b = Q[Math.min(Q.length - 1, i + 1)], f = b.t > a.t ? Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))) : 0;
    if (!a) return null; return a.k.map((p, j) => [p[0] + (b.k[j][0] - p[0]) * f, p[1] + (b.k[j][1] - p[1]) * f, Math.min(p[2], b.k[j][2])]); }
  /* números ao vivo: para cada quadro, as articulações que importam no movimento, com o mesmo cálculo da tabela.
     Flexão de quadril e joelho: 0° = reto. Cotovelo e linha do corpo: 180° = reto. Não vai para a ficha: é refeito a partir dos pontos. */
  function vivo(dados, res) {
    if (!dados || !res || res.erro) return null; const Q = dados.q.filter(q => q.f > .3); if (Q.length < 8) return null;
    JAN = Math.max(1, Math.round((dados.fps || 10) / 10));
    const fr = res.vista === 'frente', l = fr ? ladoVisivel(Q) : (res.lado === 'direito' ? 1 : 0), S = Q.map(q => sinais(q, l, res.plano)), Z = fr ? Q.map(q => sinais(q, 1 - l)) : null, t = Q.map(q => q.t);
    const g = (k, f) => suave(S.map((s, i) => { const v = Z ? (s[k] + Z[i][k]) / 2 : s[k]; return f ? f(v) : v; })), fx = v => 180 - v;
    const D = { qd: ['Flexão do quadril', 23, () => g('quadril', fx)], jo: ['Flexão do joelho', 25, () => g('joelho', fx)], tr: ['Tronco inclinado', 11, () => g('tronco')], ct: ['Ângulo do cotovelo', 13, () => g('cotovelo')], br: ['Abertura do braço', 11, () => g('braco')], ub: ['Inclinação do braço', 11, () => g('ubraco', fx)], va: ['Joelho para dentro', 25, () => suave(Q.map(valgo))], li: ['Linha do corpo', 23, () => g('linha')], tq: ['Tronco inclinado', 23, () => g('tronco')], cE: ['Cotovelo esquerdo', 13, () => suave((l ? Z : S).map(s => s.cotovelo)), 0], cD: ['Cotovelo direito', 13, () => suave((l ? S : Z).map(s => s.cotovelo)), 1] };
    const M = res.alt ? ['cE', 'cD'] : { agach: fr ? ['jo', 'va'] : ['qd', 'jo', 'tr'], joelho: ['jo'], quadril: fr ? ['qd', 'jo'] : ['qd', 'jo', 'tr'], empurrar: ['ct', 'br'], puxar: fr ? ['ct', 'br'] : ['ct', 'br', 'tq'], braco: fr ? ['ct'] : ['ct', 'ub', 'tq'], ombro: fr ? ['br', 'ct'] : ['br', 'ct', 'tq'], gluteo: fr ? ['qd', 'jo'] : ['qd', 'jo', 'tr'], core: ['qd', 'li'] }[res.fam] || ['qd', 'jo', 'tr'];
    const out = { t, fps: dados.fps || 10, itens: M.map((k, i) => ({ n: i + 1, nome: D[k][0], pt: D[k][1] + (D[k][3] != null ? D[k][3] : k === 'va' ? 1 - l : l), v: D[k][2]() })), peso: null, meio: null };
    const mpp = med(Q.map(q => { const a = P3(q, 11 + l), b = P3(q, 23 + l), d2 = dist(P(q, 11 + l), P(q, 23 + l)); return d2 > 5 ? Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 1000 / d2 : NaN; }).filter(isFinite)) || 0;
    if (res.carga && mpp) { const y = suave(res.corpo ? Q.map(q => (P(q, 11).y + P(q, 12).y) / 2) : fr ? S.map((s, i) => (s.pu.y + Z[i].pu.y) / 2) : S.map(s => s.pu.y)), d = Math.max(1, Math.round(out.fps * .1)); /* velocidade: variação em 0,2 s; positiva = subindo */
      out.vel = y.map((_, i) => { const a = Math.max(0, i - d), b = Math.min(y.length - 1, i + d), dt = t[b] - t[a]; return dt > 0 ? (y[a] - y[b]) * mpp / dt : 0; }); }
    /* linha do meio do pé: só de lado, em pé, com os pés visíveis e parados */
    const nx = String(res.nome || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (!fr && !res.diag && (res.fam === 'agach' || res.fam === 'quadril') && !/leg press|hack|thrust|pelvica|ponte|hiperext|pull.?through|sissy|pendular|afundo|avanco|passada|bulgaro|step|jump|salto|unilateral/.test(nx) && med(S.map(s => Math.min(s.ca.s, s.po.s))) >= .3) {
      out.meio = med(S.map(s => (s.ca.x + s.po.x) / 2)); const fr1 = Math.sign(med(S.map(s => s.po.x - s.ca.x))) || 1; if (res.carga && mpp) out.frente = suave(S.map(s => fr1 * (s.pu.x - out.meio) * mpp * 100)); }
    return out;
  }
  /* valor de uma série ao vivo no instante tt, interpolado */
  function noInstante(vv, a, tt) { const T = vv.t; let i = 0, j = T.length - 1; while (i < j) { const m = (i + j + 1) >> 1; if (T[m] <= tt) i = m; else j = m - 1; } const k = Math.min(T.length - 1, i + 1), f = T[k] > T[i] ? Math.max(0, Math.min(1, (tt - T[i]) / (T[k] - T[i]))) : 0; return a[i] + (a[k] - a[i]) * f; }
  /* em que repetição e fase o vídeo está: fase 0 = descanso, 1 = primeira metade, 2 = pico, 3 = segunda metade */
  function faseEm(res, tt) { const R = res.reps || []; let rep = 0, fase = 0; for (let i = 0; i < R.length; i++) { const r = R[i]; if (tt >= r.t0) rep = i; if (tt >= r.t0 && tt < r.t1) { fase = tt < r.p0 ? 1 : tt <= r.p1 ? 2 : 3; break; } } return { rep, fase }; }
  const OSSOS = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 29], [29, 31], [27, 31], [28, 30], [30, 32], [28, 32], [7, 8]];
  window.Execucao = { VER, LEITURA, carregar, processar, medir, vivo, noInstante, faseEm, pontosEm, vistaAuto, OSSOS };
})();
