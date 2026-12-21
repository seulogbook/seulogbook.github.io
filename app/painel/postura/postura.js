/* Avaliação postural por foto: acha 17 pontos do corpo (MoveNet Thunder, Google, Apache 2.0, rodando no próprio navegador)
   e mede os desvios que dá para medir com esses pontos. Nenhuma foto sai do aparelho para isso.
   Uso: await Postura.carregar(); const kp = await Postura.detectar(img); const r = Postura.medir(kp, 'frente', 172); */
(function () {
  const BASE = (document.currentScript && document.currentScript.src.replace(/[^/]*$/, '')) || 'postura/';
  const NOMES = ['nariz', 'olho esq.', 'olho dir.', 'orelha esq.', 'orelha dir.', 'ombro esq.', 'ombro dir.', 'cotovelo esq.', 'cotovelo dir.', 'punho esq.', 'punho dir.', 'quadril esq.', 'quadril dir.', 'joelho esq.', 'joelho dir.', 'tornozelo esq.', 'tornozelo dir.'];
  let modelo = null, carregando = null;

  function script(src) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('script ' + src)); document.head.appendChild(s); }); }
  async function carregar() {
    if (modelo) return modelo;
    if (!carregando) carregando = (async () => {
      if (!window.tf) await script(BASE + 'tf.min.js');
      try { await tf.setBackend('webgl'); } catch (e) { await tf.setBackend('cpu'); }
      await tf.ready();
      modelo = await tf.loadGraphModel(BASE + 'movenet-thunder.json');
      return modelo;
    })().catch(e => { carregando = null; throw e; });
    return carregando;
  }

  /* roda o modelo num recorte quadrado da imagem e devolve os pontos em pixels da imagem inteira */
  function passada(img, W, H, cx, cy, lado) {
    const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
    const x0 = cx - lado / 2, y0 = cy - lado / 2, k = S / lado;
    g.drawImage(img, 0, 0, W, H, -x0 * k, -y0 * k, W * k, H * k);
    const out = tf.tidy(() => modelo.execute(tf.browser.fromPixels(c).toInt().expandDims(0)));
    const v = out.dataSync(); out.dispose();
    const kp = [];
    for (let i = 0; i < 17; i++) kp.push({ x: x0 + v[i * 3 + 1] * lado, y: y0 + v[i * 3] * lado, s: v[i * 3 + 2] });
    return kp;
  }
  function caixa(kp, idx, min) {
    const P = idx.map(i => kp[i]).filter(p => p.s >= (min || .2)); if (P.length < 2) return null;
    const xs = P.map(p => p.x), ys = P.map(p => p.y);
    return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  }
  /* 1) a foto inteira; 2) recorte no corpo; 3 e 4) recortes mais fechados na parte de cima e na de baixo, que dão mais precisão */
  async function detectar(img, vista) {
    await carregar();
    const kp = await detectar1(img);
    if (vista === 'lado') return kp;
    /* frente e costas: um ponto de cada lado não pode cair em cima do outro (falha conhecida do modelo, mais comum de costas) */
    const PARES = [[15, 16], [13, 14], [11, 12], [5, 6]];
    const largura = K => { const ws = []; if (K[5].s >= OK && K[6].s >= OK) ws.push(Math.abs(K[5].x - K[6].x)); if (K[11].s >= OK && K[12].s >= OK) ws.push(Math.abs(K[11].x - K[12].x) * 1.6); return ws.length ? Math.max(...ws) : 0; };
    const junto = (K, a, b, l) => K[a].s >= OK && K[b].s >= OK && Math.abs(K[a].x - K[b].x) < l * .22;
    let L = largura(kp), ruins = PARES.filter(([a, b]) => junto(kp, a, b, L));
    if (!ruins.length || !L) return kp;
    /* 1) lê de novo com a foto espelhada */
    const W = img.naturalWidth || img.width, H = img.naturalHeight || img.height, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.translate(W, 0); g.scale(-1, 1); g.drawImage(img, 0, 0, W, H);
    const E = await detectar1(c), T = [0, 2, 1, 4, 3, 6, 5, 8, 7, 10, 9, 12, 11, 14, 13, 16, 15].map(i => ({ x: W - E[i].x, y: E[i].y, s: E[i].s }));
    ruins.forEach(([a, b]) => { if (!junto(T, a, b, L) && T[a].s >= OK && T[b].s >= OK) { kp[a] = T[a]; kp[b] = T[b]; } });
    /* 2) se ainda estiver junto, estima o ponto de menor confiança espelhando o outro na linha do meio do corpo; fica marcado para conferir */
    L = largura(kp);
    const meioX = (kp[11].s >= OK && kp[12].s >= OK && !junto(kp, 11, 12, L)) ? (kp[11].x + kp[12].x) / 2 : (kp[5].x + kp[6].x) / 2;
    PARES.forEach(([a, b]) => { if (!junto(kp, a, b, L)) return; const [bom, mau] = kp[a].s >= kp[b].s ? [a, b] : [b, a];
      kp[mau] = { x: 2 * meioX - kp[bom].x, y: kp[bom].y, s: OK + .01, est: 1 }; });
    return kp;
  }
  async function detectar1(img) {
    const W = img.naturalWidth || img.width, H = img.naturalHeight || img.height;
    let kp = passada(img, W, H, W / 2, H / 2, Math.max(W, H));
    let b = caixa(kp, [...Array(17).keys()]);
    if (b) { const l = Math.max(b.x1 - b.x0, b.y1 - b.y0) * 1.25; kp = passada(img, W, H, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, l); }
    const alto = caixa(kp, [0, 1, 2, 3, 4, 5, 6, 11, 12]), baixo = caixa(kp, [11, 12, 13, 14, 15, 16]);
    if (alto) { const l = Math.max(alto.x1 - alto.x0, alto.y1 - alto.y0) * 1.5, k2 = passada(img, W, H, (alto.x0 + alto.x1) / 2, (alto.y0 + alto.y1) / 2, l);
      [0, 1, 2, 3, 4, 5, 6, 7, 8].forEach(i => { if (k2[i].s >= kp[i].s * .8) kp[i] = k2[i]; }); }
    if (baixo) { const l = Math.max(baixo.x1 - baixo.x0, baixo.y1 - baixo.y0) * 1.35, k3 = passada(img, W, H, (baixo.x0 + baixo.x1) / 2, (baixo.y0 + baixo.y1) / 2, l);
      [11, 12, 13, 14, 15, 16].forEach(i => { if (k3[i].s >= kp[i].s * .8) kp[i] = k3[i]; }); }
    return kp.map(p => ({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10, s: Math.round(p.s * 100) / 100 }));
  }

  /* ---------- medidas ---------- */
  const OK = .3, grau = r => r * 180 / Math.PI;
  const visto = (kp, ...i) => i.every(k => kp[k] && kp[k].s >= OK);
  const meio = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  function nivel(v, leve, forte) { const a = Math.abs(v); return a >= forte ? 'acentuado' : a >= leve ? 'leve' : 'ok'; }
  /* ângulo no joelho entre coxa e perna, com sinal: positivo quando o joelho sai da linha quadril–tornozelo para o lado "lado" (+1 = direita da imagem) */
  function desvioJoelho(q, j, t) {
    const a1 = Math.atan2(j.y - q.y, j.x - q.x), a2 = Math.atan2(t.y - j.y, t.x - j.x);
    let d = grau(a2 - a1); while (d > 180) d -= 360; while (d < -180) d += 360;
    const lin = q.x + (t.x - q.x) * ((j.y - q.y) / ((t.y - q.y) || 1)); // onde a linha quadril–tornozelo passa na altura do joelho
    return { ang: Math.abs(d), lado: Math.sign(j.x - lin) };
  }
  /* escala: a altura da pessoa em pixels sai da distância olhos (ou orelha) até tornozelo, que é cerca de 88,5% da estatura */
  function escala(kp, vista, altura) {
    const alt = altura > 120 && altura < 230 ? altura : 170;
    let topo = null, pe = null;
    if (visto(kp, 1, 2)) topo = meio(kp[1], kp[2]); else if (visto(kp, 3, 4)) topo = meio(kp[3], kp[4]); else { const o = [1, 2, 3, 4].filter(i => visto(kp, i)); if (o.length) topo = kp[o[0]]; }
    const ts = [15, 16].filter(i => visto(kp, i)); if (ts.length) pe = { y: ts.reduce((s, i) => s + kp[i].y, 0) / ts.length };
    if (!topo || !pe || pe.y <= topo.y) return null;
    return { cm: alt / ((pe.y - topo.y) / .885), alt, chute: !(altura > 120 && altura < 230) };
  }

  function medir(kp, vista, altura) {
    const E = escala(kp, vista, altura), cm = px => E ? px * E.cm : NaN, R = [];
    const add = (k, t, v, un, nv, txt) => R.push({ k, t, v: Math.round(v * 10) / 10, un, nivel: nv, txt });
    if (vista === 'frente' || vista === 'costas') {
      /* na foto de frente, o lado esquerdo da imagem é o lado direito da pessoa; de costas, é o esquerdo */
      const nomeLado = (imgEsq, fem) => ((vista === 'frente') === imgEsq ? 'direit' : 'esquerd') + (fem ? 'a' : 'o');
      const par = (a, b, t, k, leve, forte, oQue, fem) => {
        if (!visto(kp, a, b)) return;
        const [e, d] = kp[a].x < kp[b].x ? [kp[a], kp[b]] : [kp[b], kp[a]];
        const ang = grau(Math.atan2(d.y - e.y, d.x - e.x)), dy = Math.abs(d.y - e.y);
        const baixoEsq = e.y > d.y;
        add(k, t, Math.abs(ang), '°', nivel(ang, leve, forte), Math.abs(ang) < .5 ? 'Alinhados' : `${oQue} ${nomeLado(baixoEsq, fem)} mais baix${fem ? 'a' : 'o'}${E ? ` (${Math.round(cm(dy) * 10) / 10} cm)` : ''}`);
      };
      /* cabeça: orelhas (mais afastadas, medida mais firme); sem elas, olhos */
      if (visto(kp, 3, 4)) par(3, 4, 'Inclinação da cabeça', 'cabeca', 4, 7, 'Orelha', true); else par(1, 2, 'Inclinação da cabeça', 'cabeca', 4, 7, 'Olho');
      par(5, 6, 'Altura dos ombros', 'ombros', 2.5, 4, 'Ombro');
      par(11, 12, 'Altura do quadril', 'quadril', 3, 5, 'Lado');
      if (visto(kp, 5, 6, 15, 16) && E) {
        const t = meio(kp[5], kp[6]), p = meio(kp[15], kp[16]), d = cm(t.x - p.x);
        add('tronco', 'Tronco em relação aos pés', Math.abs(d), 'cm', nivel(d, 2.5, 4.5), Math.abs(d) < 1 ? 'Centralizado' : `Deslocado para o lado ${nomeLado(d < 0)}`);
      }
      if (visto(kp, 11, 12, 13, 14, 15, 16)) {
        /* quadril, joelho e tornozelo de cada lado pareados pela posição na foto: de costas, o modelo às vezes troca direito e esquerdo */
        const ord = (a, b) => kp[a].x <= kp[b].x ? [kp[a], kp[b]] : [kp[b], kp[a]];
        const Q = ord(11, 12), J = ord(13, 14), T = ord(15, 16), centro = (T[0].x + T[1].x) / 2;
        [0, 1].forEach(k => {
          const r = desvioJoelho(Q[k], J[k], T[k]), dentro = Math.sign(centro - J[k].x) === r.lado; // o joelho foi para o meio do corpo?
          const lado = nomeLado(k === 0);
          add('joelho_' + lado, 'Joelho ' + lado, r.ang, '°', nivel(r.ang, 6, 10), r.ang < 6 ? 'Alinhado' : dentro ? 'Para dentro (valgo)' : 'Para fora (varo)');
        });
      }
    } else {
      /* de lado: usa os pontos do lado que está virado para a câmera e descobre para onde a pessoa olha */
      const L = [3, 5, 11, 13, 15], Rr = [4, 6, 12, 14, 16], sc = I => I.reduce((s, i) => s + kp[i].s, 0);
      const [o, om, q, j, t] = sc(L) >= sc(Rr) ? L : Rr;
      const frente = visto(kp, 0, o) ? Math.sign(kp[0].x - kp[o].x) || 1 : (visto(kp, j, q) ? Math.sign(kp[j].x - kp[q].x) || 1 : 1);
      const fx = (a, b) => frente * (a.x - b.x); // quanto "a" está à frente de "b", em pixels
      if (visto(kp, o, om) && E) { const d = cm(fx(kp[o], kp[om]));
        add('cabeca', 'Cabeça em relação ao ombro', d, 'cm', d > 0 ? nivel(d, 7, 10) : 'ok', d >= 7 ? 'Cabeça à frente do ombro (anteriorizada)' : d <= -2 ? 'Cabeça atrás do ombro' : 'Dentro do comum'); }
      if (visto(kp, om, q) && E) { const d = cm(fx(kp[om], kp[q]));
        add('ombro', 'Ombro em relação ao quadril', d, 'cm', nivel(d, 5, 8), d >= 3 ? 'Ombros à frente do quadril' : d <= -3 ? 'Ombros atrás do quadril (tronco para trás)' : 'Alinhado'); }
      if (visto(kp, q, t) && E) { const d = cm(fx(kp[q], kp[t]));
        add('pelve', 'Quadril em relação ao tornozelo', d, 'cm', d > 0 ? nivel(d, 6, 10) : nivel(d, 4, 7), d >= 4 ? 'Quadril à frente da linha do tornozelo' : d <= -3 ? 'Quadril atrás da linha do tornozelo' : 'Sobre a linha de prumo'); }
      if (visto(kp, q, j, t)) {
        const r = desvioJoelho(kp[q], kp[j], kp[t]), tras = r.lado === -frente; // joelho atrás da linha quadril–tornozelo
        add('joelho', 'Joelho', r.ang, '°', tras ? nivel(r.ang, 8, 12) : nivel(r.ang, 8, 13), r.ang < 8 ? 'Dentro do comum' : tras ? 'Para trás (hiperextensão)' : 'Dobrado (semiflexão)');
      }
    }
    return { itens: R, escala: E, vistos: kp.filter(p => p.s >= OK).length };
  }

  window.Postura = { carregar, detectar, medir, NOMES, OK };
})();
