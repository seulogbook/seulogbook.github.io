/* ====================================================================================
   look "noite" (?look=noite): estúdio escuro, corpo em gesso polido, roupa da marca e piso com reflexo.
   Só o visual muda: pose, câmera, pegada e conferências continuam as mesmas.
   Liga com ?look=noite no estúdio (estudio.html). Sem o parâmetro, nada aqui roda.
   ==================================================================================== */
window.__LOOK = typeof location < 'u' ? (new URLSearchParams(location.search).get('look') || (new URLSearchParams(location.search).get('tema') === 'noite' ? 'noite' : '')) : '';
window.__lookIni = (api, T3) => {
  if (window.__LOOK !== 'noite') return;
  const { gl, sc, cam } = api, Q = new URLSearchParams(location.search);
  const COR = { short: Q.get('short') || 'a6e22e', sola: 'c8ff3d' };
  const lin = h => new T3.Color('#' + h).convertSRGBToLinear();
  gl.toneMapping = T3.ACESFilmicToneMapping; gl.toneMappingExposure = +(Q.get('exp') || 1.0);
  sc.environmentIntensity !== undefined && (sc.environmentIntensity = .3);
  /* luz: a principal continua; preenchimento quase some; dois contraluzes frios recortam o corpo */
  sc.traverse(o => { if (o.isHemisphereLight) o.intensity = .02; if (o.isDirectionalLight && !o.userData.noite) o.intensity *= o.intensity > 2.5 ? 1.1 : .1; });
  const rims = [-1, 1].map(s => { const d = new T3.DirectionalLight(0xe9f1ff, 5.5); d.userData.noite = s; sc.add(d); sc.add(d.target); return d; });
  /* corpo: gesso claro e polido, com short, meia e tênis pintados no molde (posição de repouso, então a roupa acompanha o corpo) */
  const corpos = []; sc.traverse(o => { if (o.isSkinnedMesh && !o.userData.tenis && o.geometry.attributes._rest && o.material && o.material.userData && o.material.userData.pele) corpos.push(o); });
  corpos.forEach(o => { const m = o.material, ob = m.onBeforeCompile;
    m.color.setHex(0xc4c4c0); m.roughness = .36; m.clearcoat = .55; m.clearcoatRoughness = .2; m.sheen = .18; m.envMapIntensity = .32;
    const cS = lin(COR.short), cSo = lin(COR.sola), v3 = c => `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`;
    m.onBeforeCompile = (sh, r) => { ob.call(m, sh, r);
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'void main() {\n  float uRoupa = 0.0;')
        .replace('diffuseColor.rgb *= 1.0 - 0.5 * clamp(vCav, 0.0, 1.0) + 0.09 * clamp(-vCav, 0.0, 1.0); }', `diffuseColor.rgb *= 1.0 - 0.5 * clamp(vCav, 0.0, 1.0) + 0.09 * clamp(-vCav, 0.0, 1.0); }
        { vec3 q = vRest; float ax = abs(q.x), aa = 0.004;
          /* short: da cintura até o meio da coxa, com cós escuro e uma faixa lateral */
          float top = 1.015 - 0.018 * smoothstep(0.0, 0.1, q.z), hem = 0.665 + 0.014 * smoothstep(0.02, 0.1, ax);
          float sh = smoothstep(hem - aa, hem + aa, q.y) * (1.0 - smoothstep(top - aa, top + aa, q.y)) * (1.0 - smoothstep(0.255, 0.265, ax));
          float cos = smoothstep(top - 0.04, top - 0.036, q.y);
          float faixa = smoothstep(0.012, 0.004, abs(abs(q.z - 0.012) - 0.0) ) * 0.0;
          vec3 cs = ${v3(cS)} * (0.78 + 0.22 * pnz(q * 140.0)) * (0.86 + 0.14 * pnz(q * 9.0));
          cs = mix(cs, vec3(0.012), cos);
          /* meia preta e tênis preto com sola e faixas da cor da marca */
          float meia = (1.0 - smoothstep(0.205, 0.215, q.y)) * smoothstep(0.075, 0.085, q.y) * step(ax, 0.3);
          float tenis = (1.0 - smoothstep(0.08, 0.09, q.y)) * step(ax, 0.3);
          float sola = 1.0 - smoothstep(0.02, 0.026, q.y);
          float lista = smoothstep(0.006, 0.0, abs(fract((q.y * 1.4 + q.z * 1.0) * 18.0) - 0.5) - 0.2) * step(0.03, q.y) * step(q.y, 0.07) * step(0.0, q.z + 0.02) * step(q.z, 0.08) * step(0.1, ax);
          vec3 ct = mix(vec3(0.016), ${v3(cSo)}, max(sola, lista * 0.9));
          vec3 cr = mix(cs, vec3(0.008), meia); cr = mix(cr, ct, tenis);
          uRoupa = clamp(max(sh, max(meia, tenis)), 0.0, 1.0);
          diffuseColor.rgb = mix(diffuseColor.rgb, cr, uRoupa); }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix(roughnessFactor, 0.72, uRoupa);')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n  #ifdef USE_CLEARCOAT\n  material.clearcoat *= 1.0 - 0.85 * uRoupa;\n  #endif\n  #ifdef USE_SHEEN\n  material.sheenColor *= 1.0 + 0.6 * uRoupa;\n  #endif');
    };
    m.customProgramCacheKey = () => 'noite-' + COR.short; m.needsUpdate = true; });
  /* aparelhos e tapete: grafite escuro, sem competir com o corpo */
  sc.traverse(o => { if (!o.isMesh || corpos.includes(o) || !o.material || o.isSkinnedMesh) return; const m = o.material;
    if (o.geometry && o.geometry.type === 'ExtrudeGeometry' && o.position.y < .02) o.visible = false; /* tapete some: o piso inteiro reflete */
    if (m.isShadowMaterial) m.opacity = .5; });
  /* piso: preto brilhante com reflexo (a cena espelhada no plano y = 0, vista pela mesma câmera, cai no mesmo ponto da tela) */
  const sz = new T3.Vector2(); gl.getDrawingBufferSize(sz);
  const RK = +(Q.get('reflexo') || .5), rt = new T3.WebGLRenderTarget(Math.round(sz.x * RK), Math.round(sz.y * RK), { type: T3.HalfFloatType });
  const U = { tRef: { value: rt.texture }, uRes: { value: new T3.Vector2(sz.x, sz.y) }, uC: { value: new T3.Vector2() }, uK: { value: +(Q.get('brilho') || .65) } };
  const pm = new T3.MeshLambertMaterial({ color: 0x030304 }); /* sem brilho especular das luzes: o brilho do piso é só o reflexo */
  pm.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
    sh.vertexShader = 'varying vec3 vMundo;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n  vMundo = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'uniform sampler2D tRef; uniform vec2 uRes; uniform vec2 uC; uniform float uK; varying vec3 vMundo;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec2 st = gl_FragCoord.xy / uRes; vec2 px = 1.6 / uRes; float dc = length(vMundo.xz - uC);
        vec3 rf = texture2D(tRef, st).rgb * 0.36 + (texture2D(tRef, st + vec2(px.x, 0.0)).rgb + texture2D(tRef, st - vec2(px.x, 0.0)).rgb + texture2D(tRef, st + vec2(0.0, px.y)).rgb + texture2D(tRef, st - vec2(0.0, px.y)).rgb) * 0.16;
        float fade = 1.0 - smoothstep(0.6, 3.2, dc);
        totalEmissiveRadiance += rf * uK * fade + vec3(0.006, 0.0065, 0.007) * (1.0 - smoothstep(0.0, 2.0, dc)); }`); };
  pm.customProgramCacheKey = () => 'piso-noite';
  const piso = new T3.Mesh(new T3.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), pm); piso.position.y = -.006; piso.receiveShadow = true; piso.renderOrder = -1; sc.add(piso);
  const ocultos = []; sc.traverse(o => { if (o.isMesh && o.material && (o.material.isShadowMaterial || o.material.isMeshBasicMaterial)) ocultos.push(o); });
  window.__lookRT = rt;
  window.__lookAntes = (A, T) => {
    if (A !== api) return;
    /* contraluzes atrás do corpo, dos dois lados da câmera */
    const f = T.clone().sub(cam.position).setY(0).normalize(), rr = new T3.Vector3(-f.z, 0, f.x);
    rims.forEach(d => { d.position.copy(T).addScaledVector(f, 3.2).addScaledVector(rr, 2.6 * d.userData.noite).add(new T3.Vector3(0, 2.6, 0)); d.target.position.copy(T); d.target.updateMatrixWorld(); });
    U.uC.value.set(T.x, T.z);
    /* reflexo */
    const vis = ocultos.map(o => o.visible); ocultos.forEach(o => { o.visible = false; }); piso.visible = false;
    const au = gl.shadowMap.autoUpdate; gl.shadowMap.autoUpdate = false; sc.scale.y = -1; sc.updateMatrixWorld(true);
    const cc = gl.getClearColor(new T3.Color()), ca = gl.getClearAlpha(); gl.setClearColor(0x000000, 0);
    gl.setRenderTarget(rt); gl.clear(); gl.render(sc, cam); gl.setRenderTarget(null); gl.setClearColor(cc, ca);
    sc.scale.y = 1; sc.updateMatrixWorld(true); gl.shadowMap.autoUpdate = au; ocultos.forEach((o, i) => { o.visible = vis[i]; }); piso.visible = true;
  };
  const d0 = api.dispose; api.dispose = () => { try { rt.dispose(); } catch (e) {} window.__lookAntes = null; d0(); };
};
