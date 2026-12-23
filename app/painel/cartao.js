/* AnabTech · imagens prontas para mandar (relatório da semana e cartão do treino).
   Desenhadas direto no canvas, sem biblioteca, para sair igual no iPhone, no Android e no computador. */
(function () {
  'use strict';
  var W = 1080, F = "Manrope, Inter, system-ui, -apple-system, 'Segoe UI', sans-serif", LIME = '#f4f4f1', LAR = '#f2c58e', AZ = 'rgba(255,255,255,.62)';
  var T1 = '#ffffff', T2 = 'rgba(255,255,255,.72)', T3 = 'rgba(255,255,255,.5)';
  function fonte(peso, px) { return peso + ' ' + px + 'px ' + F; }
  function pronto() { try { return Promise.all([400, 600, 700, 800].map(function (p) { return document.fonts.load(fonte(p, 30), 'Aá'); })).catch(function () {}); } catch (e) { return Promise.resolve(); } }
  function img(src) { return new Promise(function (ok) { if (!src) return ok(null); var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = src; }); }
  function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  /* texto com quebra de linha; trechos entre ** ficam em negrito. Devolve a altura usada. */
  function texto(c, s, x, y, larg, o) {
    o = o || {}; var px = o.px || 34, lh = o.lh || Math.round(px * 1.42), cor = o.cor || T1, peso = o.peso || 500, pesoB = o.pesoB || 700, corB = o.corB || T1, desenha = o.desenha !== false;
    var partes = String(s == null ? '' : s).split('**'), toks = [];
    partes.forEach(function (p, i) { p.split(/(\s+)/).forEach(function (w) { if (w) toks.push({ t: w, b: i % 2 === 1 }); }); });
    var linhas = [[]], lw = 0;
    toks.forEach(function (k) { c.font = fonte(k.b ? pesoB : peso, px); var w = c.measureText(k.t).width; k.w = w;
      if (/^\s+$/.test(k.t)) { if (linhas[linhas.length - 1].length) { linhas[linhas.length - 1].push(k); lw += w; } return; }
      if (lw + w > larg && linhas[linhas.length - 1].length) { linhas.push([]); lw = 0; }
      linhas[linhas.length - 1].push(k); lw += w; });
    if (o.max && linhas.length > o.max) { linhas = linhas.slice(0, o.max); linhas[o.max - 1].push({ t: '…', b: false, w: 0 }); }
    if (desenha) { c.textBaseline = 'alphabetic'; linhas.forEach(function (L, i) { var cx = x; if (o.centro) { var tw = L.reduce(function (s2, k) { return s2 + k.w; }, 0); cx = x + (larg - tw) / 2; }
      L.forEach(function (k) { c.font = fonte(k.b ? pesoB : peso, px); c.fillStyle = k.b ? corB : cor; c.fillText(k.t, cx, y + px + i * lh); cx += k.w; }); }); }
    return linhas.length * lh;
  }
  function cartao(c, x, y, w, h, o) { o = o || {}; rr(c, x, y, w, h, o.r || 40); c.fillStyle = o.fundo || 'rgba(255,255,255,.065)'; c.fill(); c.lineWidth = 2; c.strokeStyle = o.borda || 'rgba(255,255,255,.14)'; c.stroke(); }
  function marca(c, x, y, nome) {
    rr(c, x, y, 60, 60, 18); c.fillStyle = LIME; c.fill();
    c.strokeStyle = '#0b0c0e'; c.lineWidth = 5; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x + 30, y + 17); c.lineTo(x + 45, y + 46); c.lineTo(x + 15, y + 46); c.closePath(); c.stroke();
    c.fillStyle = '#0b0c0e'; c.beginPath(); c.arc(x + 30, y + 17, 5, 0, 6.3); c.fill();
    var n = String(nome || 'Seu Logbook'); c.textBaseline = 'alphabetic';
    if (/^anabtech$/i.test(n)) { c.font = "700 38px 'Space Grotesk', " + F; c.fillStyle = T1; c.fillText('anab', x + 78, y + 43); var w = c.measureText('anab').width; c.font = "300 38px 'Space Grotesk', " + F; c.fillStyle = T1; c.fillText('tech', x + 78 + w, y + 43); }
    else { c.font = fonte(700, 36); c.fillStyle = T1; c.fillText(n.slice(0, 28), x + 78, y + 43); }
  }
  function anel(c, cx, cy, r, p, cor, valor, rot) {
    c.lineWidth = 16; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.14)'; c.beginPath(); c.arc(cx, cy, r, 0, 6.2832); c.stroke();
    p = Math.max(0, Math.min(1, p || 0)); if (p > 0) { c.strokeStyle = cor; c.beginPath(); c.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + 6.2832 * p); c.stroke(); }
    c.textAlign = 'center'; c.fillStyle = T1; c.font = fonte(700, String(valor).length > 5 ? 30 : 36); c.fillText(valor, cx, cy + 13);
    c.fillStyle = T2; c.font = fonte(500, 27); c.fillText(rot, cx, cy + r + 50); c.textAlign = 'left';
  }
  function fundo(c, H, cena) {
    c.fillStyle = '#0d1014'; c.fillRect(0, 0, W, H);
    if (cena) { var ih = Math.round(W * cena.height / cena.width), sc = Math.max(1, 760 / ih); c.drawImage(cena, (W - W * sc) / 2, 0, W * sc, ih * sc);
      var g = c.createLinearGradient(0, 0, 0, 820); g.addColorStop(0, 'rgba(10,12,16,.55)'); g.addColorStop(.55, 'rgba(12,15,19,.78)'); g.addColorStop(1, '#0d1014'); c.fillStyle = g; c.fillRect(0, 0, W, 820); c.fillStyle = '#0d1014'; c.fillRect(0, 818, W, H); }
  }
  function tela(H) { var cv = document.createElement('canvas'); cv.width = W; cv.height = H; return cv; }
  function blob(cv, q) { return new Promise(function (ok) { try { cv.toBlob(function (b) { ok(b); }, 'image/jpeg', q || 0.9); } catch (e) { ok(null); } }); }

  /* ---------- relatório da semana ----------
     d: { marca, nome, periodo, titulo, sub, cena, aneis:[{p, v, l, cor}], bom:[txt], falta:[txt], blocos:[{t, linhas:[[rótulo, valor, nota]], barras:[{r, p, v, cor}], nota}], foco:[txt], rodape } */
  function relatorio(d) {
    return Promise.all([pronto(), img(d.cena)]).then(function (R) {
      var cv = tela(9000), c = cv.getContext('2d'), M = 56, L = W - 2 * M, y = 56;
      fundo(c, 9000, R[1]);
      marca(c, M, y, d.marca); c.textAlign = 'right'; c.font = fonte(500, 28); c.fillStyle = T2; c.fillText(d.periodo || '', W - M, y + 40); c.textAlign = 'left'; y += 112;
      c.font = fonte(600, 28); c.fillStyle = T2; c.fillText(d.sobre || 'Relatório da semana', M, y + 28); y += 48;
      y += texto(c, d.titulo || '', M, y, L, { px: 68, lh: 76, peso: 700 });
      if (d.sub) y += texto(c, d.sub, M, y, L, { px: 68, lh: 76, peso: 700, cor: 'rgba(255,255,255,.55)' });
      y += 36;
      var A = (d.aneis || []).slice(0, 4);
      if (A.length) { cartao(c, M, y, L, 300); var cw = L / A.length; A.forEach(function (a, i) { anel(c, M + cw * i + cw / 2, y + 122, 78, a.p, [LIME, 'rgba(255,255,255,.55)', AZ, 'rgba(255,255,255,.4)'][i], a.v, a.l); }); y += 328; }
      function lista(tit, cor, itens, tinta, borda) {
        if (!itens || !itens.length) return;
        var hs = itens.map(function (t) { return texto(c, t, 0, 0, L - 150, { px: 32, lh: 46, desenha: false }); }), h = 104 + hs.reduce(function (s, v) { return s + v + 56 + 16; }, 0) + 16;
        cartao(c, M, y, L, h); c.font = fonte(700, 38); c.fillStyle = cor; c.fillText(tit, M + 40, y + 66); var yy = y + 104;
        itens.forEach(function (t, i) { var bh = hs[i] + 56; rr(c, M + 32, yy, L - 64, bh, 26); c.fillStyle = tinta; c.fill(); c.lineWidth = 2; c.strokeStyle = borda; c.stroke();
          c.fillStyle = cor; c.beginPath(); c.arc(M + 70, yy + 28 + 24, 9, 0, 6.3); c.fill(); texto(c, t, M + 100, yy + 26, L - 150, { px: 32, lh: 46, cor: 'rgba(255,255,255,.88)' }); yy += bh + 16; });
        y += h + 28;
      }
      lista('Mandou bem', LIME, d.bom, 'rgba(255,255,255,.04)', 'rgba(255,255,255,.26)');
      lista('Ficou em falta', LAR, d.falta, 'rgba(255,255,255,.04)', 'rgba(242,197,142,.28)');
      (d.blocos || []).forEach(function (b) {
        var ln = b.linhas || [], br = b.barras || [], nh = b.nota ? texto(c, b.nota, 0, 0, L - 80, { px: 28, lh: 40, desenha: false }) + 18 : 0;
        var lh2 = ln.map(function (r) { return 58 + (r[2] ? texto(c, r[2], 0, 0, L - 80, { px: 27, lh: 38, desenha: false }) + 6 : 0) + 22; });
        var h = 104 + lh2.reduce(function (s, v) { return s + v; }, 0) + br.length * 70 + (br.length ? 14 : 0) + nh + 20;
        cartao(c, M, y, L, h); c.font = fonte(700, 38); c.fillStyle = T1; c.fillText(b.t, M + 40, y + 66);
        if (b.selo) { c.font = fonte(600, 27); c.fillStyle = T2; c.textAlign = 'right'; c.fillText(b.selo, W - M - 40, y + 64); c.textAlign = 'left'; }
        var yy = y + 104;
        ln.forEach(function (r, i) { if (i) { c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(M + 40, yy - 12, L - 80, 2); }
          c.font = fonte(500, 31); c.fillStyle = T2; c.fillText(r[0], M + 40, yy + 38); c.font = fonte(700, 33); c.fillStyle = r[3] || T1; c.textAlign = 'right'; c.fillText(r[1], W - M - 40, yy + 38); c.textAlign = 'left';
          if (r[2]) texto(c, r[2], M + 40, yy + 56, L - 80, { px: 27, lh: 38, cor: T3 }); yy += lh2[i]; });
        br.forEach(function (r) { c.font = fonte(500, 29); c.fillStyle = T2; c.fillText(String(r.r).slice(0, 20), M + 40, yy + 34);
          var bx = M + 330, bw = L - 330 - 220; rr(c, bx, yy + 14, bw, 20, 10); c.fillStyle = 'rgba(255,255,255,.12)'; c.fill();
          var p = Math.max(0, Math.min(1, r.p || 0)); if (p > 0) { rr(c, bx, yy + 14, Math.max(20, bw * p), 20, 10); c.fillStyle = r.cor || LIME; c.fill(); }
          c.font = fonte(700, 29); c.fillStyle = T1; c.textAlign = 'right'; c.fillText(r.v, W - M - 40, yy + 34); c.textAlign = 'left'; yy += 70; });
        if (br.length) yy += 14;
        if (b.nota) texto(c, b.nota, M + 40, yy, L - 80, { px: 28, lh: 40, cor: T3 });
        y += h + 28;
      });
      if (d.foco && d.foco.length) {
        var fh = d.foco.map(function (t) { return texto(c, t, 0, 0, L - 150, { px: 33, lh: 46, desenha: false }); }), h = 104 + fh.reduce(function (s, v) { return s + v + 22; }, 0) + 22;
        cartao(c, M, y, L, h, { borda: 'rgba(255,255,255,.45)' }); c.font = fonte(700, 38); c.fillStyle = T1; c.fillText(d.focoT || 'Foco da próxima semana', M + 40, y + 66); var yy = y + 104;
        d.foco.forEach(function (t, i) { c.font = fonte(800, 34); c.fillStyle = LIME; c.fillText((i + 1) + '.', M + 40, yy + 34); texto(c, t, M + 100, yy, L - 150, { px: 33, lh: 46, cor: 'rgba(255,255,255,.9)' }); yy += fh[i] + 22; });
        y += h + 28;
      }
      c.font = fonte(500, 25); c.fillStyle = T3; c.textAlign = 'center'; c.fillText(d.rodape || '', W / 2, y + 30); c.textAlign = 'left'; y += 76;
      var out = tela(y); out.getContext('2d').drawImage(cv, 0, 0); return blob(out, 0.9);
    });
  }

  /* ---------- cartão do treino (formato dos stories, 1080 × 1920) ----------
     d: { marca, data, nome, sub, cena, nums:[[valor, rótulo]], recordes:[[exercício, marca]], rodape } */
  function treino(d) {
    return Promise.all([pronto(), img(d.cena)]).then(function (R) {
      var H = 1920, cv = tela(H), c = cv.getContext('2d'), M = 72, L = W - 2 * M, im = R[1];
      c.fillStyle = '#0d1014'; c.fillRect(0, 0, W, H);
      if (im) { var sc = Math.max(W / im.width, H / im.height), iw = im.width * sc, ih = im.height * sc; c.drawImage(im, (W - iw) / 2, (H - ih) / 2, iw, ih); }
      var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(8,10,14,.5)'); g.addColorStop(.38, 'rgba(8,10,14,.28)'); g.addColorStop(.62, 'rgba(8,10,14,.72)'); g.addColorStop(1, 'rgba(8,10,14,.94)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      marca(c, M, 96, d.marca);
      var rec = (d.recordes || []).slice(0, 4), y = H - 150 - (rec.length ? rec.length * 84 + 96 : 0) - 190 - 70;
      var th = texto(c, d.nome || 'Treino', 0, 0, L, { px: 118, lh: 122, peso: 800, desenha: false, max: 2 });
      y -= th + (d.sub ? 60 : 0) + 56;
      c.font = fonte(500, 36); c.fillStyle = 'rgba(255,255,255,.82)'; c.fillText(d.data || '', M, y + 34); y += 62;
      y += texto(c, d.nome || 'Treino', M, y, L, { px: 118, lh: 122, peso: 800, max: 2 });
      if (d.sub) { c.font = fonte(500, 38); c.fillStyle = T2; c.fillText(String(d.sub).slice(0, 44), M, y + 40); y += 60; }
      y += 46;
      var N = (d.nums || []).slice(0, 3), cw = L / Math.max(1, N.length);
      N.forEach(function (n, i) { c.font = fonte(800, String(n[0]).length > 7 ? 58 : 70); c.fillStyle = T1; c.fillText(n[0], M + cw * i, y + 66); c.font = fonte(500, 30); c.fillStyle = T2; c.fillText(n[1], M + cw * i, y + 112); });
      y += 170;
      if (rec.length) { c.font = fonte(800, 26); c.fillStyle = LIME; c.fillText(rec.length === 1 ? 'RECORDE DE HOJE' : 'RECORDES DE HOJE', M, y + 26); y += 58;
        rec.forEach(function (r) { c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(M, y, L, 2); c.font = fonte(500, 36); c.fillStyle = T1; c.fillText(String(r[0]).slice(0, 30), M, y + 56); c.font = fonte(700, 36); c.fillStyle = LIME; c.textAlign = 'right'; c.fillText(r[1], W - M, y + 56); c.textAlign = 'left'; y += 84; }); }
      c.font = fonte(500, 28); c.fillStyle = T3; c.fillText(d.rodape || '', M, H - 84);
      return blob(cv, 0.92);
    });
  }

  function copiar(t) { if (!t) return Promise.resolve(false); try { if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t).then(function () { return true; }, function () { return false; }); } catch (e) {}
    try { var a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;left:-9999px'; document.body.appendChild(a); a.select(); var ok = document.execCommand('copy'); a.remove(); return Promise.resolve(ok); } catch (e2) { return Promise.resolve(false); } }
  function baixar(b, nome) { var u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); }
  /* manda a imagem com o texto como legenda. O texto também vai para a área de transferência, porque o WhatsApp do iPhone costuma descartar a legenda.
     Devolve 'enviado', 'cancelado' ou 'baixado' (quando o aparelho não compartilha imagem: a imagem é baixada). */
  function enviar(o) {
    var b = o.blob, nome = o.nome || 'seulogbook.jpg', f = null; if (!b) return Promise.resolve('erro');
    try { f = new File([b], nome, { type: 'image/jpeg' }); } catch (e) { f = null; }
    return copiar(o.texto).then(function (copiou) {
      var d = { files: f ? [f] : [] }; if (o.texto) d.text = o.texto; if (o.titulo) d.title = o.titulo;
      if (f && navigator.canShare && navigator.share && navigator.canShare({ files: [f] })) return navigator.share(d).then(function () { return { como: 'enviado', copiou: copiou }; }, function (e) { return { como: e && e.name === 'AbortError' ? 'cancelado' : 'erro', copiou: copiou }; })
        .then(function (r) { if (r.como !== 'erro') return r; baixar(b, nome); return { como: 'baixado', copiou: copiou }; });
      baixar(b, nome); return { como: 'baixado', copiou: copiou };
    });
  }
  window.Cartao = { relatorio: relatorio, treino: treino, enviar: enviar, baixar: baixar, copiar: copiar };
})();
