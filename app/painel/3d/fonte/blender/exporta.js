// node exporta.js slug fps pasta [t0 t1] -> pasta/quadros.jsonl (ossos, câmera, músculos, aparelhos) + pasta/cena.json (malhas dos aparelhos) + pasta/camada/NNNNN.png
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const [slug, fps, dir, a0, a1] = [process.argv[2], +process.argv[3], process.argv[4], process.argv[5], process.argv[6]];
  fs.mkdirSync(dir + '/camada', { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 400, height: 700 } }); pg.on('pageerror', e => console.log('ERR', e.message));
  const BASE = process.env.BASE || '/app/3d', MARCA = process.env.MARCA ? '&marca=' + process.env.MARCA : '', SEMCAM = process.env.SEMCAMADA === '1';
  await pg.goto(`http://localhost:8766${BASE}/estudio.html?ex=${slug}&tema=noite&fps=${fps}${MARCA}&r=${Date.now()}`);
  await pg.waitForFunction(() => window.__api, null, { timeout: 240000 });
  const info = await pg.evaluate(() => { const A = window.__api; window.__soCamada = true; A.gl.render = () => {}; /* só as matrizes: nada de desenhar o 3D aqui */
    let body = null; A.sc.traverse(o => { if (o.isSkinnedMesh && o.geometry.attributes._rest && o.visible && !body) body = o; }); window.__body = body;
    const meshes = []; window.__mx = [];
    A.sc.traverse(o => { if (!o.isMesh || o.isSkinnedMesh) return; const m = o.material; if (!m || Array.isArray(m)) return;
      if (m.isShadowMaterial || m.isMeshBasicMaterial || m.isLineBasicMaterial || m.isShaderMaterial || o.renderOrder >= 20 || m.transparent && m.opacity < .5) return;
      let p = o, vis = true; while (p) { if (p.visible === false) vis = false; p = p.parent; } if (!vis && !o.userData.liga) { /* invisível agora: guarda mesmo assim, a visibilidade vai por quadro */ }
      const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, I = g.index;
      if (!P || P.count > 200000) return;
      const arr = (at) => { if (!at) return null; const out = new Array(at.count * at.itemSize); for (let i = 0; i < at.count; i++) for (let k = 0; k < at.itemSize; k++) out[i * at.itemSize + k] = +[at.getX, at.getY, at.getZ, at.getW][k].call(at, i).toFixed(5); return out; };
      let map = null; if (m.map && m.map.image) { try { const im = m.map.image; const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); map = { url: c.toDataURL('image/png'), rep: [m.map.repeat.x, m.map.repeat.y], wrap: m.map.wrapS === 1000 } } catch (e) {} }
      meshes.push({ id: meshes.length, nome: o.name || '', pos: arr(P), nor: arr(N), uv: arr(U), idx: I ? Array.from(I.array) : null,
        mat: { tipo: m.type, cor: m.color ? m.color.getHexString() : 'ffffff', rough: m.roughness ?? .5, metal: m.metalness ?? 0, emis: m.emissive ? m.emissive.getHexString() : '000000', estr: !!(m.userData && m.userData.estrutura), map, lado: m.side, op: m.opacity } });
      window.__mx.push(o); });
    return { n: meshes.length, meshes, dur: window.__Q.R.dur, frames: window.__Q.R.frames, S: window.__Q.R.S.map(s => [s.tipo, s.t0, s.t1]), nomes: body.skeleton.bones.map(b => b.name), inv: body.skeleton.boneInverses.map(m => Array.from(m.elements)), bind: Array.from(body.bindMatrix.elements), bindInv: Array.from(body.bindMatrixInverse.elements) }; });
  fs.writeFileSync(dir + '/cena.json', JSON.stringify(info)); console.log('aparelhos', info.n, 'duração', info.dur.toFixed(1), JSON.stringify(info.S));
  if (SEMCAM) await pg.evaluate(() => { window.__semCamada = true; });
  const t0 = a0 ? +a0 : 0, t1 = a1 ? +a1 : info.dur, N = Math.round((t1 - t0) * fps); const out = fs.openSync(dir + '/quadros.jsonl', 'w'); const T = Date.now();
  for (let i = 0; i < N; i++) { const t = t0 + i / fps;
    const r = await pg.evaluate(t => { const A = window.__api, Q = window.__Q; Q.desenhar(t); const body = window.__body; A.sc.updateMatrixWorld(true); const cam = A.cam;
      const vis = o => { let p = o; while (p) { if (p.visible === false) return 0; p = p.parent; } return 1; };
      const act = A.c.rigs[0].anat.actU; const av = act && (act.value || act); 
      return { t, cam: { m: Array.from(cam.matrixWorld.elements), fov: cam.fov, asp: cam.aspect, off: cam.view && cam.view.enabled ? cam.view.offsetY : 0, near: cam.near, far: cam.far },
        mw: Array.from(body.matrixWorld.elements), ossos: body.skeleton.bones.map(b => Array.from(b.matrixWorld.elements).map(x => +x.toFixed(6))), act: av ? Array.from(av).map(x => +(+x).toFixed(4)) : null,
        ap: window.__mx.map(o => vis(o) ? Array.from(o.matrixWorld.elements).map(x => +x.toFixed(6)) : 0), png: window.__semCamada ? '' : document.getElementById('cv').toDataURL('image/png') }; }, t);
    if (r.png) fs.writeFileSync(`${dir}/camada/${String(i).padStart(5, '0')}.png`, Buffer.from(r.png.split(',')[1], 'base64')); delete r.png; r.i = i;
    fs.writeSync(out, JSON.stringify(r) + '\n'); if (i % 60 === 0) console.log(i, N, Math.round((Date.now() - T) / 1000) + 's'); }
  fs.closeSync(out); console.log('fim', N); await b.close(); })();
