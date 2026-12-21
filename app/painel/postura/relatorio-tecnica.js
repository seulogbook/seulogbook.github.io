/* Relatório de técnica em PDF: desenha as páginas A4 num canvas e monta o arquivo aqui mesmo, sem biblioteca e sem enviar nada para fora.
   RelTecnica.paginas(dados) -> canvas de cada página; RelTecnica.pdf(paginas) -> Blob do PDF, pronto para compartilhar. */
(function () {
  const W = 1240, H = 1754, K = 1.5, M = 70, L = W - 2 * M;
  const C = { tinta: '#0b0c0e', t2: '#50555c', t3: '#6a6f77', papel: '#ffffff', fundo: '#f2f3ef', linha: '#dfe2da', lima: '#f4f4f1', ok: '#d5f58a', info: '#ffd88a', atencao: '#ffaa9e' };
  const COR = { ok: '#5c8a00', info: '#a86a00', atencao: '#b8381f' };
  const gr = (p, t) => `${p} ${t}px "Space Grotesk",system-ui,sans-serif`, tx = (p, t) => `${p} ${t}px Inter,system-ui,sans-serif`;
  function pagina() { const c = document.createElement('canvas'); c.width = W * K; c.height = H * K; const g = c.getContext('2d'); g.scale(K, K); g.fillStyle = C.papel; g.fillRect(0, 0, W, H); g.textBaseline = 'alphabetic'; return { c, g }; }
  const caixa = (g, x, y, w, h, r, cor) => { g.fillStyle = cor; g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); g.fill(); };
  function linhas(g, txt, larg) { const out = []; String(txt || '').split('\n').forEach(p => { let l = ''; p.split(/\s+/).filter(Boolean).forEach(w => { const t = l ? l + ' ' + w : w; if (g.measureText(t).width > larg && l) { out.push(l); l = w; } else l = t; }); if (l || p === '') out.push(l); }); return out; }
  function texto(g, txt, x, y, larg, alt, max) { let L_ = linhas(g, txt, larg); if (max && L_.length > max) { L_ = L_.slice(0, max); L_[max - 1] = L_[max - 1].replace(/[\s,.;:]*\S*$/, '') + '…'; } L_.forEach((l, i) => g.fillText(l, x, y + i * alt)); return y + L_.length * alt; }
  const caber = (g, t, larg) => { t = String(t); if (g.measureText(t).width <= larg) return t; while (t.length > 2 && g.measureText(t + '…').width > larg) t = t.slice(0, -1); return t + '…'; };
  function marca(g, x, y, s) { caixa(g, x, y, s, s, s * .24, C.lima); g.save(); g.translate(x, y); g.scale(s / 24, s / 24); g.strokeStyle = C.tinta; g.lineWidth = 2.4; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(5, 20); g.lineTo(12, 4); g.lineTo(19, 20); g.moveTo(8.5, 13); g.lineTo(15.5, 13); g.stroke(); g.restore();
    g.font = gr(700, s * .78); g.textAlign = 'left'; g.fillStyle = '#fff'; g.fillText('anab', x + s * 1.3, y + s * .78); const w = g.measureText('anab').width; g.fillStyle = C.lima; g.fillText('tech', x + s * 1.3 + w, y + s * .78); }
  const titulo = (g, t, y) => { g.fillStyle = C.tinta; g.font = gr(700, 27); g.textAlign = 'left'; g.fillText(t, M, y); };
  function rodape(g, d, n, tot) { g.strokeStyle = C.linha; g.lineWidth = 1; g.beginPath(); g.moveTo(M, H - 78); g.lineTo(W - M, H - 78); g.stroke(); g.font = tx(400, 17); g.fillStyle = C.t3; g.textAlign = 'left'; g.fillText('Medidas estimadas a partir do vídeo. Servem para orientar a técnica e não são um laudo.', M, H - 46); g.textAlign = 'right'; g.fillText(`${n} de ${tot}`, W - M, H - 46); g.textAlign = 'left'; }

  function capa(d, tot) {
    const { c, g } = pagina(), R = d.reps;
    g.fillStyle = C.tinta; g.fillRect(0, 0, W, 268); marca(g, M, 44, 42); g.font = tx(600, 20); g.fillStyle = C.lima; g.textAlign = 'right'; g.fillText('Análise de técnica', W - M, 74); g.textAlign = 'left';
    let t = 54; g.font = gr(700, t); while (g.measureText(d.exercicio).width > L && t > 30) g.font = gr(700, t -= 2); g.fillStyle = '#fff'; g.fillText(d.exercicio, M, 178); g.font = tx(400, 23); g.fillStyle = '#b9bec4'; g.fillText(caber(g, d.sub, L), M, 222);
    let y = 300; const F = d.quadros, gap = 20, fw = (L - gap * (F.length - 1)) / F.length, fh = 470;
    F.forEach((f, i) => { const x = M + i * (fw + gap); g.save(); g.beginPath(); g.roundRect ? g.roundRect(x, y, fw, fh, 14) : g.rect(x, y, fw, fh); g.clip(); g.fillStyle = C.tinta; g.fillRect(x, y, fw, fh); const s = Math.max(fw / f.img.width, fh / f.img.height), w = f.img.width * s, h = f.img.height * s; g.drawImage(f.img, x + (fw - w) / 2, y + (fh - h) / 2, w, h); g.restore();
      g.font = tx(600, 20); const lw = g.measureText(f.t).width + 26; caixa(g, x + 12, y + 12, lw, 36, 10, 'rgba(11,12,14,.82)'); g.fillStyle = '#fff'; g.fillText(f.t, x + 25, y + 37); });
    y += fh + 30;
    /* ajuste principal */
    const fo = d.foco, cor = fo ? COR[fo.nivel] : COR.ok; g.font = tx(400, 24); const tl = linhas(g, fo ? fo.texto : 'Todas as checagens ficaram boas. Pode manter assim no próximo treino.', L - 64), ah = 92 + tl.length * 34;
    caixa(g, M, y, L, ah, 14, fo ? (fo.nivel === 'atencao' ? '#fdeeea' : '#fff5df') : '#f0fad6'); caixa(g, M, y, 8, ah, 4, cor); g.fillStyle = cor; g.font = tx(700, 19); g.fillText(fo ? (fo.nivel === 'atencao' ? 'Ajuste para o próximo treino' : 'Para observar no próximo treino') : 'Série sem ajuste', M + 32, y + 38);
    g.fillStyle = C.tinta; g.font = gr(700, 28); g.fillText(caber(g, fo ? fo.titulo + (fo.onde ? `, ${fo.onde}` : '') : 'Boa execução', L - 64), M + 32, y + 72); g.font = tx(400, 24); g.fillStyle = C.t2; tl.forEach((l, i) => g.fillText(l, M + 32, y + 106 + i * 34)); y += ah + 48;
    /* repetições: um anel por repetição, com uma parte para cada checagem */
    titulo(g, 'Repetições', y); g.font = tx(400, 18); g.fillStyle = C.t3; g.textAlign = 'right'; g.fillText('cada parte do anel é uma checagem', W - M, y); g.textAlign = 'left'; y += 24;
    const vis = R.slice(0, 12), cab = vis.length <= 8 ? vis.length : Math.ceil(vis.length / 2), cw = Math.min(150, L / cab), rr = Math.min(46, cw * .36);
    vis.forEach((r, i) => { const cx = M + cw * (i % cab) + rr + 6, cy = y + rr + 12 + Math.floor(i / cab) * (rr * 2 + 26), n = r.c.length || 1; g.lineWidth = 11; r.c.forEach((k, j) => { const a0 = -Math.PI / 2 + j * 2 * Math.PI / n + .06, a1 = -Math.PI / 2 + (j + 1) * 2 * Math.PI / n - .06; g.strokeStyle = { ok: '#9ccc1f', info: '#f0a92a', atencao: '#e0543a' }[k.nivel]; g.beginPath(); g.arc(cx, cy, rr, a0, a1); g.stroke(); }); g.fillStyle = C.tinta; g.font = gr(700, 30); g.textAlign = 'center'; g.fillText(i + 1, cx, cy + 10); g.textAlign = 'left'; });
    y += Math.ceil(vis.length / cab) * (rr * 2 + 26) + 46;
    /* o que ficou bom + gráfico */
    const bl = d.bom.slice(0, 5); if (bl.length) { titulo(g, 'O que ficou bom', y); y += 18; let x = M; g.font = tx(600, 21); bl.forEach(b => { const w = g.measureText(b).width + 40; if (x + w > W - M) { x = M; y += 56; } caixa(g, x, y, w, 44, 22, C.ok); g.fillStyle = C.tinta; g.fillText(b, x + 20, y + 29); x += w + 12; }); y += 44 + 52; }
    const S = d.serie, hg = Math.min(330, H - 110 - (y + 26)); if (S && hg > 90) { titulo(g, d.serieNome, y); g.font = tx(400, 18); g.fillStyle = C.t3; g.textAlign = 'right'; g.fillText(d.serieFaixa, W - M, y); g.textAlign = 'left'; y += 20;
      const t1 = S.t[S.t.length - 1] || 1, mn = Math.min(...S.v), mx = Math.max(...S.v), X = t => M + 14 + (L - 28) * t / t1, Y = v => y + 34 + (hg - 46) * (1 - (v - mn) / ((mx - mn) || 1)); caixa(g, M, y, L, hg, 12, C.fundo);
      R.forEach((r, i) => { caixa(g, X(r.t0), y, Math.max(4, X(r.t1) - X(r.t0)), hg, 8, '#e3f3b4'); g.font = tx(700, 17); g.fillStyle = '#4f6b00'; g.textAlign = 'center'; g.fillText(i + 1, (X(r.t0) + X(r.t1)) / 2, y + 22); g.textAlign = 'left'; });
      g.strokeStyle = C.tinta; g.lineWidth = 3; g.lineJoin = 'round'; g.beginPath(); S.v.forEach((v, i) => i ? g.lineTo(X(S.t[i]), Y(v)) : g.moveTo(X(S.t[i]), Y(v))); g.stroke(); }
    rodape(g, d, 1, tot); return c;
  }

  const curto = (g, k, larg) => { const m = String(k.v).match(/\d+(?:,\d+)?\s?(?:°|%|cm|s\b)?/); const t = m ? m[0] : k.nivel === 'ok' ? 'bom' : 'ver'; return g.measureText(t).width <= larg ? t : ''; };
  function detalhe(d, tot) {
    const { c, g } = pagina(), R = d.reps.slice(0, 12), CK = d.checagens; g.fillStyle = C.tinta; g.fillRect(0, 0, W, 96); marca(g, M, 30, 36); g.font = tx(400, 20); g.fillStyle = '#b9bec4'; g.textAlign = 'right'; g.fillText(caber(g, `${d.exercicio} · ${d.aluno} · ${d.data}`, 720), W - M, 56); g.textAlign = 'left';
    let y = 156; titulo(g, 'Repetição por repetição', y); y += 24; const c0 = 340, cw = (L - c0) / Math.max(R.length, 4), rh = 50;
    g.font = tx(600, 18); g.fillStyle = C.t3; R.forEach((r, i) => { g.textAlign = 'center'; g.fillText(i + 1 + (r.lado ? (r.lado === 'direito' ? ' D' : ' E') : ''), M + c0 + cw * (i + .5), y + 18); }); g.textAlign = 'left'; y += 30;
    const lin = (nome, f) => { g.font = tx(500, 21); g.fillStyle = C.tinta; g.fillText(caber(g, nome, c0 - 16), M, y + 32); R.forEach((r, i) => f(r, M + c0 + cw * i + 4, y + 4)); y += rh; g.strokeStyle = C.linha; g.lineWidth = 1; g.beginPath(); g.moveTo(M, y); g.lineTo(W - M, y); g.stroke(); };
    CK.forEach(([k, nome]) => lin(nome, (r, x, yy) => { const q = r.c.find(v => v.k === k); if (!q) return; caixa(g, x, yy, cw - 8, rh - 8, 8, C[q.nivel]); g.font = tx(600, cw > 78 ? 19 : 16); g.fillStyle = C.tinta; g.textAlign = 'center'; g.fillText(curto(g, q, cw - 12), x + (cw - 8) / 2, yy + 28); g.textAlign = 'left'; }));
    d.tempos.forEach(([nome, f]) => lin(nome, (r, x, yy) => { g.font = tx(400, cw > 78 ? 19 : 16); g.fillStyle = C.t2; g.textAlign = 'center'; g.fillText(f(r), x + (cw - 8) / 2, yy + 28); g.textAlign = 'left'; }));
    y += 34; let x = M; g.font = tx(400, 18); [['ok', 'Bom'], ['info', 'Observar: perto do limite'], ['atencao', 'Ajustar']].forEach(([k, n]) => { caixa(g, x, y - 16, 20, 20, 5, C[k]); g.fillStyle = C.t2; g.fillText(n, x + 28, y); x += g.measureText(n).width + 62; }); if (d.reps.length > 12) { g.fillStyle = C.t3; g.fillText(`Mostrando 12 de ${d.reps.length} repetições.`, x, y); } y += 64;
    if (d.comp && d.comp.linhas.length) { titulo(g, `Comparado ao vídeo de ${d.comp.data}`, y); y += 18; d.comp.linhas.slice(0, 6).forEach(l => { g.font = tx(500, 21); g.fillStyle = C.tinta; g.fillText(l.n, M, y + 32); g.font = tx(400, 21); g.fillStyle = C.t2; g.fillText(`${l.a}  →  ${l.b}`, M + 440, y + 32); g.textAlign = 'right'; g.font = tx(600, 20); g.fillStyle = l.s > 0 ? COR.ok : l.s < 0 ? COR.atencao : C.t3; g.fillText(l.r, W - M, y + 32); g.textAlign = 'left'; y += rh; g.strokeStyle = C.linha; g.beginPath(); g.moveTo(M, y); g.lineTo(W - M, y); g.stroke(); }); y += 58; }
    const resto = H - 120 - y, nota = 190; if (d.recado && resto > nota + 130) { titulo(g, 'Orientação da equipe', y); y += 20; g.font = tx(400, 22); const max = Math.max(3, Math.floor((H - 120 - nota - y - 44) / 33)), n = Math.min(max, linhas(g, d.recado, L - 56).length), hh = n * 33 + 44; caixa(g, M, y, L, hh, 14, C.fundo); g.fillStyle = C.tinta; texto(g, d.recado, M + 28, y + 46, L - 56, 33, max); y += hh + 54; }
    if (H - 120 - y > 120) { titulo(g, 'Como foi medido', y); g.font = tx(400, 19); g.fillStyle = C.t2; texto(g, `O aplicativo localizou os pontos do corpo em ${d.fps} quadros por segundo e mediu cada repetição. Pontos visíveis: ${d.visib}%. Os ângulos têm margem de cerca de 7°, e no ponto mais fundo a flexão do quadril e do joelho costuma sair menor que a real. Por isso vale mais comparar as repetições, e um vídeo com o outro, do que olhar o número isolado.`, M, y + 38, L, 29, 6); }
    rodape(g, d, 2, tot); return c;
  }
  async function paginas(d) { await Promise.all(['700 40px "Space Grotesk"', '400 22px Inter', '500 22px Inter', '600 22px Inter', '700 22px Inter'].map(f => document.fonts.load(f).catch(() => {}))); return [capa(d, 2), detalhe(d, 2)]; }

  /* PDF mínimo: uma imagem JPEG por página A4 */
  function pdf(P, titulo_) {
    const enc = new TextEncoder(), partes = [], pos = []; let n = 0; const por = x => { const b = typeof x === 'string' ? enc.encode(x) : x; partes.push(b); n += b.length; };
    const obj = (i, f) => { pos[i] = n; por(`${i} 0 obj\n`); f(); por('\nendobj\n'); }, hex = s => '<FEFF' + [...String(s)].map(ch => ch.charCodeAt(0).toString(16).padStart(4, '0')).join('').toUpperCase() + '>';
    const J = P.map(c => { const s = atob(c.toDataURL('image/jpeg', .9).split(',')[1]), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return { b, w: c.width, h: c.height }; });
    por('%PDF-1.4\n%âã\n'); const tot = 3 + J.length * 3;
    obj(1, () => por('<</Type/Catalog/Pages 2 0 R/Lang(pt-BR)>>')); obj(2, () => por(`<</Type/Pages/Count ${J.length}/Kids[${J.map((_, i) => `${4 + i * 3} 0 R`).join(' ')}]>>`)); obj(3, () => por(`<</Title${hex(titulo_ || 'Relatório de técnica')}/Producer${hex('AnabTech')}>>`));
    J.forEach((j, i) => { const a = 4 + i * 3, s = 'q 595.28 0 0 841.89 0 0 cm /I Do Q'; obj(a, () => por(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</I ${a + 1} 0 R>>>>/Contents ${a + 2} 0 R>>`));
      obj(a + 1, () => { por(`<</Type/XObject/Subtype/Image/Width ${j.w}/Height ${j.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.b.length}>>\nstream\n`); por(j.b); por('\nendstream'); }); obj(a + 2, () => por(`<</Length ${s.length}>>\nstream\n${s}\nendstream`)); });
    const x = n; por(`xref\n0 ${tot + 1}\n0000000000 65535 f \n` + Array.from({ length: tot }, (_, i) => String(pos[i + 1]).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<</Size ${tot + 1}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${x}\n%%EOF`);
    return new Blob(partes, { type: 'application/pdf' });
  }
  window.RelTecnica = { paginas, pdf };
})();
