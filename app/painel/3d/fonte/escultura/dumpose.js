const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const [ex, M, out] = [process.argv[2], +process.argv[3], process.argv[4]];
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 400, height: 700 } }); pg.on('pageerror', e => console.log('ERR', e.message));
  await pg.goto(`http://localhost:8766/app/3d/estudio.html?ex=${ex}&tema=claro&r=${Date.now()}`);
  await pg.waitForFunction(() => window.__api, null, { timeout: 240000 });
  const r = await pg.evaluate(M => { const A = window.__api; A.frame(M, { az: 0, el: 10, dist: 4, ty: .9 }, 0, 0); A.sc.updateMatrixWorld(true);
    let body = null; A.sc.traverse(o => { if (o.isSkinnedMesh && o.geometry.attributes._rest && o.visible && !body) body = o; });
    const sk = body.skeleton; const g = body.geometry, P = g.attributes.position; const pos = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { pos[3 * i] = P.getX(i); pos[3 * i + 1] = P.getY(i); pos[3 * i + 2] = P.getZ(i); }
    const chk = []; const V = body.position.constructor; for (const i of [0, 1000, 20000, 40000]) { const v = new V().fromBufferAttribute(P, i); body.applyBoneTransform(i, v); v.applyMatrix4(body.matrixWorld); chk.push([i, v.x, v.y, v.z]); }
    const anat = A.c.rigs[0].anat; let nomes = null; try { nomes = anat.list.map(x => x.key || x.k || x.name || x.id || JSON.stringify(x).slice(0, 60)); } catch (e) { nomes = String(e); }
    /* equipamento: tudo que não é corpo, em coordenadas de mundo */
    return { pos: Array.from(pos), n: P.count, bind: body.bindMatrix.elements, bindInv: body.bindMatrixInverse.elements, mw: body.matrixWorld.elements,
      bones: sk.bones.map(b => ({ n: b.name, m: b.matrixWorld.elements })), inv: sk.boneInverses.map(m => m.elements), chk, nomes, fib: body.userData.fib ? 'sim' : 'nao' }; }, M).catch(e => ({ erro: e.message }));
  if (r.erro) { console.log(r.erro); }
  fs.writeFileSync(out, JSON.stringify(r)); console.log(r.n, r.bones && r.bones.length, JSON.stringify(r.chk), r.nomes && JSON.stringify(r.nomes).slice(0, 800)); await b.close(); })();
