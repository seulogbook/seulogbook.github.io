/* ====================================================================================
   pele: acabamento do corpo (versão 3d-v6). ?pele=atual mostra o material anterior.
   molde: material físico com brilho acetinado (sheen), leve verniz e cor de molde claro; variação suave de tom,
   para a superfície não parecer plástico liso.
   ==================================================================================== */
window.__PELE = (typeof location < 'u' && new URLSearchParams(location.search).get('pele')) || 'molde';
window.__peleMat = (cor, Std, Phys) => {
  const v = window.__PELE;
  if (v === 'atual') return new Std({ color: cor, roughness: .42, metalness: .08, envMapIntensity: .6 });
  const P = {
    molde:   { color: 0xa9a7a3, roughness: .5,  metalness: 0, envMapIntensity: .75, sheen: .55, sheenRoughness: .45, sheenColor: 0xf2efe9, clearcoat: .12, clearcoatRoughness: .45 },
    grafite: { color: 0x6b7077, roughness: .4,  metalness: .05, envMapIntensity: .9, sheen: .45, sheenRoughness: .4, sheenColor: 0xdfe6ee, clearcoat: .3, clearcoatRoughness: .3 },
    marfim:  { color: 0xc9c2b8, roughness: .55, metalness: 0, envMapIntensity: .7, sheen: .6, sheenRoughness: .5, sheenColor: 0xfff6ea, clearcoat: .08, clearcoatRoughness: .5 }
  }[v] || null;
  if (!P) return new Std({ color: cor, roughness: .42, metalness: .08, envMapIntensity: .6 });
  const m = new Phys({ color: P.color, roughness: P.roughness, metalness: P.metalness, envMapIntensity: P.envMapIntensity, clearcoat: P.clearcoat, clearcoatRoughness: P.clearcoatRoughness, sheen: P.sheen, sheenRoughness: P.sheenRoughness });
  m.sheenColor.setHex(P.sheenColor); m.userData.pele = v; return m;
};
/* variação de tom de baixa frequência (no corpo em repouso, então não "escorre" com o movimento) */
window.__PELE_MOT = `float pnz(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); float n = dot(i, vec3(1.0, 57.0, 113.0));
  vec4 a = fract(sin(vec4(n, n+1.0, n+57.0, n+58.0)) * 43758.5453), b = fract(sin(vec4(n+113.0, n+114.0, n+170.0, n+171.0)) * 43758.5453);
  vec4 c = mix(a, b, f.z); vec2 d = mix(c.xy, c.zw, f.y); return mix(d.x, d.y, f.x); }`;
