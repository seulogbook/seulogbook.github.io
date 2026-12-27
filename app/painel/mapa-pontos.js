/* Seu Logbook · corpo anatômico real desenhado em pontos de luz (WebGL 2). Só é baixado quando o aparelho aguenta: quem decide é o mapa-aluno.js.
   1º passo: o corpo 3D é iluminado como numa foto, numa imagem pequena. 2º passo: cada ponto da tela decide se acende pela luz daquele lugar.
   var C = SL_PONTOS(canvas); C.carregar(url, grupos).then(...); C.pinta({...}); C.toca(x, y) -> grupo; C.fim()
   SL_PONTOS.medir() -> Promise({ ms, motivo }): tempo de um quadro deste aparelho, com o mesmo número de triângulos do corpo.
   Modelo: músculos do Z-Anatomy (CC BY-SA 4.0), derivado do BodyParts3D, modificado; cabeça: "Infinite, 3D Head Scan", Lee Perry-Smith (CC BY 3.0), modificada.
   Os arquivos mapa-corpo3d.bin e mapa-corpo3d-f.bin são derivados do Z-Anatomy e seguem a licença CC BY-SA 4.0. */
(function () {
  'use strict';
  var VS = '#version 300 es\nprecision highp float;layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec2 f;layout(location=3) in float a;layout(location=4) in float g;' +
    'uniform vec4 cam;uniform vec3 cen;uniform vec2 esc;uniform float niv[64];out vec3 N;out vec3 P;out vec2 fb;out float ao;out float lv;flat out float gr;' +
    'void main(){vec3 q=p-cen;float xr=q.x*cam.x-q.z*cam.y,zr=q.x*cam.y+q.z*cam.x,zc=cam.z-zr;N=vec3(n.x*cam.x-n.z*cam.y,n.y,n.x*cam.y+n.z*cam.x);P=p;fb=f;ao=a;gr=g;lv=niv[int(g+.5)];' +
    'float nr=.08,fa=9.;gl_Position=vec4(xr*esc.x,q.y*esc.y,(fa+nr)/(fa-nr)*zc-2.*fa*nr/(fa-nr),zc);}';
  var FS = '#version 300 es\nprecision highp float;in vec3 N;in vec3 P;in vec2 fb;in float ao;in float lv;flat in float gr;uniform float cabeca;layout(location=0) out vec4 o;layout(location=1) out vec4 id;' +
    'float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}' +
    'float r2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}' +
    'void main(){int g=int(gr+.5);bool pele=g==62,fibra=g>1&&!pele;if(pele){float s=smoothstep(0.,.9,fb.x);if(h(gl_FragCoord.xy)>s)discard;}' +
    'vec3 n=normalize(N);if(!gl_FrontFacing)n=-n;float amp=0.;' +
    /* relevo das fibras: ruído que só muda de um lado para o outro do feixe; some quando fica fino demais para a tela */
    'if(fibra||g==0){vec2 w=fwidth(fb);float ww=max(w.x,w.y);float a1=smoothstep(.0065,.0022,ww),a2=smoothstep(.0028,.0009,ww);float H=r2(fb*150.)*a1*.0030+r2(fb*330.+7.)*a2*.0016;' +
    'vec3 dp=vec3(dFdx(P.x),dFdx(P.y),dFdx(P.z));float esc=max(1e-5,length(dp));vec2 dh=vec2(dFdx(H),dFdy(H))/esc;n=normalize(n-vec3(clamp(dh,-1.1,1.1),0.)*.95);amp=(r2(fb*150.)-.5)*a1;}' +
    'vec3 k=normalize(vec3(-.62,.55,.58)),r1=normalize(vec3(.93,.22,-.20)),r3=normalize(vec3(-.80,.35,-.48));' +
    'float d=max(0.,dot(n,k)),e=max(0.,dot(n,r1)),e2=max(0.,dot(n,r3));vec3 hv=normalize(k+vec3(0,0,1));float sp=pow(max(0.,dot(n,hv)),26.);float fr=pow(1.-max(0.,n.z),3.);' +
    'float L=.075+.62*d+.75*e*(.35+fr)+.5*e2*(.3+fr)+.22*sp+.10*max(0.,n.y);L*=mix(.26,1.,pow(ao,.62));L*=1.+amp*.45;if(g==1)L*=.82;if(pele)L*=.86;' +
    'o=vec4(clamp(L,0.,1.),lv,clamp(ao,0.,1.),1.);id=vec4((float(g)+1.)/255.,0.,0.,1.);}';
  var VT = '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}';
  var FP = '#version 300 es\nprecision highp float;uniform sampler2D s;uniform vec2 tela,grade,chao,onda,toque;uniform float nit,cel,t,mov,foco,ondaT,plat,nasce,alt,papel;uniform vec3 c0,c1,c2,n1,n2,n3;out vec4 o;' +
    'float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}' +
    'float by(ivec2 p){int r=0;for(int i=0;i<3;i++){int k=2-i;int x=(p.x>>i)&1,y=(p.y>>i)&1;r|=((x^y)<<(2*k+1))|(y<<(2*k));}return (float(r)+.5)/64.;}' +
    'void main(){vec2 fc=vec2(gl_FragCoord.x,tela.y-gl_FragCoord.y);ivec2 c=ivec2(floor(fc/cel));vec2 ce=(vec2(c)+.5)*cel,dn=(fract(fc/cel)-.5)*cel;vec2 u=vec2(ce.x/tela.x,1.-ce.y/tela.y);' +
    /* onda do toque empurra os pontos */
    'float od=0.;if(ondaT<1.){float dd=length(ce-onda),R=ondaT*tela.x*.55;od=exp(-pow((dd-R)/(tela.x*.045),2.))*(1.-ondaT);u-=(ce-onda)/max(dd,1.)*vec2(1.,-1.)/tela*od*tela.x*.02;}' +
    'vec4 q=textureLod(s,u,1.),b1=textureLod(s,u,3.),b2=textureLod(s,u,5.);float cv=q.a;float L=cv>.001?q.r/cv:0.,m1=b1.r/max(b1.a,.02),m2=b2.r/max(b2.a,.02);float lv=cv>.001?q.g/cv:0.;' +
    'L=clamp(L+nit*(L-m1)+.45*(L-m2),0.,1.);L=pow(L,.80);float dim=foco>.5?.62:1.;' +
    'float X=mix(L*.82*dim,.11+L*.90,smoothstep(.0,.9,lv));' +
    /* tema claro: a sombra vira tinta, a luz fica no branco do papel; um mínimo de tinta segura o contorno */
    'if(papel>.5){float S=1.-L;S=smoothstep(.02,.98,S);X=mix((.12+.74*S)*dim,.24+.74*S,smoothstep(0.,.9,lv));}X*=1.+mov*.06*sin(t*2.6)*lv;' +
    'float vy=fract(t*.13)*1.5-.25;X*=1.+mov*.35*exp(-pow((ce.y/tela.y-vy)*16.,2.));X+=od*.4*cv;' +
    'float ch=1.;if(nasce<1.){float a=h(vec2(c)+.5);ch=smoothstep(0.,.25,nasce*1.35-(1.-u.y)*.0-(1.-ce.y/tela.y)*.75-a*.3+.0);}' +
    'float lim=by(c);float on=smoothstep(lim-.05,lim+.06,X)*step(.4,cv)*step(.012,X)*ch;' +
    'vec3 base=L<.5?mix(c0,c1,L*2.):mix(c1,c2,(L-.5)*2.);vec3 al=lv<.5?mix(n1*.55,n1,min(1.,L*1.6)):lv<.84?mix(n2*.55,n2,min(1.,L*1.6)):(papel>.5?mix(n3*.55,n3,min(1.,L*1.6)):mix(n3*.62,vec3(1.),smoothstep(.45,1.,L)*.85));' +
    'if(papel>.5)base=mix(base,vec3(.66,.69,.74),foco*.5);vec3 k=mix(base*(.60+.4*L)*mix(1.,.8,foco*(1.-papel)),al,smoothstep(.12,.3,lv));' +
    'float tm=floor(cel*mix(.55,1.,clamp(on*X*1.5,0.,1.))+.3);tm=max(1.,min(tm,cel-(cel>2.5&&X<.40+.25*h(vec2(c))?1.:0.)));vec2 pq=fract(fc/cel)*cel;float qd=step(pq.x,tm)*step(pq.y,tm);' +
    'k*=1.+.22*step(2.5,cel);vec3 cor=min(k,vec3(1.))*on*qd;float al2=on*qd;' +
    /* luz que vaza dos músculos do dia */
    'float gl=(b2.g*.34+b1.g*.13)*(papel>.5?.45:1.);cor+=mix(n2,n3,.35)*gl*(1.-al2)*.42;al2=max(al2,gl*.42);' +
    /* plataforma, em pontos também */
    'if(plat>.5&&cv<.4){vec2 e=(ce-chao)/vec2(alt,alt*.2);float r=length(e),an=atan(e.y,e.x);float v=exp(-r*r*7.)*.42;v+=exp(-pow((r-.52)*42.,2.))*.75*step(.45,fract(an*9.55+t*mov*.15));v+=exp(-pow((r-.37)*46.,2.))*.5*step(.6,fract(an*7.2-t*mov*.12));float w=smoothstep(lim,lim+.07,v-.012);cor+=mix(c1,c2,.35)*w*qd*.8;al2=max(al2,w*qd*.8);}' +
    /* poeira de luz subindo */
    'if(cv<.02){vec2 gp=vec2(ce.x,ce.y+t*mov*cel*5.);vec2 gc=floor(gp/(cel*14.));float a=h(gc+3.1),bb=h(gc+9.7);vec2 pp=(gc+vec2(a,bb))*cel*14.;float dx=abs(ce.x/tela.x-.5);float w=step(length(gp-pp),cel*.75)*step(.72,h(gc+1.7))*smoothstep(.42,.12,dx)*(.25+.5*a);cor+=c1*w*qd;al2=max(al2,w*qd);}' +
    'o=vec4(cor,al2);}';
  var rgb = function (h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16) / 255; }); };
  var CTX = { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true };
  /* o corpo fica guardado num cache próprio: não é baixado de novo a cada versão do app e abre sem internet */
  var CAIXA = 'sl-corpo3d-1';
  var buscar = function (url) {
    var rede = function (c) { return fetch(url).then(function (r) { if (!r.ok) throw new Error('corpo ' + r.status); if (c) { try { c.put(url, r.clone()).catch(function () {}); } catch (e) {} } return r; }); };
var cx = null; try { cx = window.caches || null; } catch (e) {} if (!cx) return rede();
    return cx.open(CAIXA).then(function (c) { return c.match(url).then(function (g) { return g || rede(c); }); }).catch(function (e) { if (e && /^corpo /.test(e.message)) throw e; return rede(); });
  };
  /* encaixe da cabeça: no modelo ela fica uns 3 mm para o lado e adiante dos ombros, com a pele do pescoço mais larga que os músculos.
     Aqui, ao ler o arquivo, a cabeça vai para o centro, recua junto com o alto do pescoço, e a pele do pescoço acompanha os músculos. */
  function encaixa(x, y, z, g, n, mulher) {
    var U = 32767, by = mulher ? .64781 : .69993, bx = mulher ? -.002 : -.0035, dx = mulher ? .0029 : .0033, dz = mulher ? .024 : .026, lg = mulher ? .76 : .80;
    var ss = function (a, b, v) { var t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    for (var i = 0; i < n; i++) { var Y = y[i] / U - by; if (Y < -.17) continue; var X = x[i] / U, Z = z[i] / U;
      if (g[i] === 62) { var k = ss(.045, -.045, Y) * ss(.045, -.015, Z); X += (bx + (X - bx) * lg - X) * k + dx; Z += (-.03 + (Z + .03) * .86 - Z) * k - dz; }
      else { Z -= dz * ss(-.17, -.02, Y); if (Y > -.01) X += dx; if (Y > .004 && Z > .02) Z -= .04; /* cartilagem do nariz: fica atrás da pele */ }
      x[i] = Math.round(X * U); z[i] = Math.round(Z * U); }
  }
  /* lê o arquivo uma vez só: o mapa e o boneco da abertura usam os mesmos dados */
  var LIDOS = {};
  function ler(url, G) {
      return buscar(url).then(function (r) { return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }).then(function (b) {
        var H = new Uint32Array(b, 0, 2), n = H[0], t = H[1], o = 8, soma = function (a) { for (var i = 1; i < a.length; i++) a[i] += a[i - 1]; return a; }, I16 = function () { var a = new Int16Array(b, o, n); o += n * 2; return soma(a); }, I8 = function (T) { var a = new T(b, o, n); o += n; return a; };
        var x = I16(), y = I16(), z = I16(), f1 = I16(), f2 = I16(), nx = I8(Int8Array), ny = I8(Int8Array), nz = I8(Int8Array), ao = I8(Uint8Array), g = I8(Uint8Array); o += (4 - o % 4) % 4; var ix = soma(new Int32Array(b, o, t * 3));
        encaixa(x, y, z, g, n, /-f\.bin/.test(url));
        var P = new Int16Array(n * 4), F = new Int16Array(n * 2), N = new Int8Array(n * 4), E = new Uint8Array(n * 4), i; for (i = 0; i < n; i++) { P[i * 4] = x[i]; P[i * 4 + 1] = y[i]; P[i * 4 + 2] = z[i]; F[i * 2] = f1[i]; F[i * 2 + 1] = f2[i]; N[i * 4] = nx[i]; N[i * 4 + 1] = ny[i]; N[i * 4 + 2] = nz[i]; E[i * 4] = ao[i]; E[i * 4 + 1] = g[i]; }
        /* centro, frente e raio de cada músculo, para a câmera saber aonde ir */
        var k = 32767 / 32767 / 32767, S = {}; for (i = 0; i < n; i++) { var c = g[i]; if (c < 2 || c > 33 || ao[i] < 60) continue; var s = S[c] || (S[c] = { c: [0, 0, 0], nm: [0, 0, 0], n: 0, r: 0 }); s.c[0] += x[i] * k; s.c[1] += y[i] * k; s.c[2] += z[i] * k; s.nm[0] += nx[i] / 127; s.nm[2] += nz[i] / 127; s.n++; }
        Object.keys(S).forEach(function (c) { var s = S[c]; s.c = s.c.map(function (v) { return v / s.n; }); }); for (i = 0; i < n; i++) { var s2 = S[g[i]]; if (!s2 || ao[i] < 60) continue; var d = Math.hypot(x[i] * k - s2.c[0], y[i] * k - s2.c[1], z[i] * k - s2.c[2]); if (d > s2.r) s2.r = d; }
        var meta = {}; G.forEach(function (m, gi) { var a = S[(gi + 1) * 2], q = S[(gi + 1) * 2 + 1]; if (!a || !q) return; var T = { c: a.c.map(function (v, j) { return (v + q.c[j]) / 2; }), nm: [a.nm[0] + q.nm[0], 0, a.nm[2] + q.nm[2]], n: a.n + q.n }; T.r = Math.max(a.r, q.r) + Math.hypot(a.c[0] - T.c[0], a.c[1] - T.c[1], a.c[2] - T.c[2]) * .6; meta[m] = { lados: [a, q], tudo: T }; });
        return { P: P, N: N, F: F, E: E, IX: new Uint32Array(ix.buffer, ix.byteOffset, ix.length), meta: meta }; });
  };
  window.SL_PONTOS = function (cv, aoPerder) {
    var gl = cv.getContext('webgl2', window.SL_PONTOS_TESTE ? Object.assign({}, CTX, { failIfMajorPerformanceCaveat: false }) : CTX); if (!gl) return null;
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); if (aoPerder) aoPerder(); });
    var prog = function (v, f) { var p = gl.createProgram(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function (q) { var s = gl.createShader(q[0]); gl.shaderSource(s, q[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }); gl.linkProgram(p); var c = {}; return { p: p, l: function (n) { return n in c ? c[n] : (c[n] = gl.getUniformLocation(p, n)); } }; };
    var A = prog(VS, FS), B = prog(VT, FP), vazio = gl.createVertexArray(), vao = null, nt = 0, fbo = null, tx = null, ti = null, rb = null, fw = 0, fh = 0, api = { ok: true, meta: null, corpo: null };
    var alvo = function (w, h) { if (w === fw && h === fh) return; fw = w; fh = h; if (fbo) { gl.deleteFramebuffer(fbo); gl.deleteTexture(tx); gl.deleteTexture(ti); gl.deleteRenderbuffer(rb); } fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      var T = function (at, filtro) { var x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texStorage2D(gl.TEXTURE_2D, filtro ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1, gl.RGBA8, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filtro ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filtro ? gl.LINEAR : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.framebufferTexture2D(gl.FRAMEBUFFER, at, gl.TEXTURE_2D, x, 0); return x; };
      tx = T(gl.COLOR_ATTACHMENT0, true); ti = T(gl.COLOR_ATTACHMENT1, false); rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb); };
    var bufs = [], montarMalha = function (P, N, F, E, IX) { if (vao) { gl.deleteVertexArray(vao); bufs.forEach(function (b) { gl.deleteBuffer(b); }); bufs = []; } vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      var bf = function (a, alv) { var q = gl.createBuffer(); bufs.push(q); gl.bindBuffer(alv || gl.ARRAY_BUFFER, q); gl.bufferData(alv || gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); }, at = function (i, n, t, nm, st, of) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, nm, st || 0, of || 0); };
        bf(P); at(0, 3, gl.SHORT, true, 8); bf(N); at(1, 3, gl.BYTE, true, 4); bf(F); at(2, 2, gl.SHORT, true); bf(E); at(3, 1, gl.UNSIGNED_BYTE, true, 4, 0); at(4, 1, gl.UNSIGNED_BYTE, false, 4, 1); bf(IX, gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); nt = IX.length; };
    api.carregar = function (url, G) {
      return (LIDOS[url] || (LIDOS[url] = ler(url, G).catch(function (e) { delete LIDOS[url]; throw e; }))).then(function (K) { montarMalha(K.P, K.N, K.F, K.E, K.IX); api.meta = K.meta; return api; });
    };
    var ult = null;
    api.pinta = function (e) {
      var W = Math.round(e.W * e.dpr), H = Math.round(e.H * e.dpr); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } if (!nt) return; ult = e;
      var cel = Math.max(2, Math.round((e.celula || 1) * e.dpr)), gw = Math.ceil(W / cel), gh = Math.ceil(H / cel); alvo(gw * 2, gh * 2);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, fw, fh); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.disable(gl.BLEND); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(A.p); gl.uniform4f(A.l('cam'), Math.cos(e.yaw), Math.sin(e.yaw), e.D, 0); gl.uniform3f(A.l('cen'), e.c[0], e.c[1], e.c[2]); gl.uniform2f(A.l('esc'), 2 * e.F / e.W, 2 * e.F / e.H); gl.uniform1fv(A.l('niv'), e.niv); gl.bindVertexArray(vao); gl.drawElements(gl.TRIANGLES, nt, gl.UNSIGNED_INT, 0);
      gl.bindTexture(gl.TEXTURE_2D, tx); gl.generateMipmap(gl.TEXTURE_2D); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.disable(gl.DEPTH_TEST); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(B.p); gl.bindVertexArray(vazio);
      gl.uniform1i(B.l('s'), 0); gl.uniform2f(B.l('tela'), W, H); gl.uniform1f(B.l('cel'), cel); gl.uniform1f(B.l('nit'), Math.max(.12, Math.min(.8, (4.4 - e.D) * .32))); gl.uniform1f(B.l('t'), e.t % 600); gl.uniform1f(B.l('mov'), e.mov ? 1 : 0); gl.uniform1f(B.l('foco'), e.foco || 0); gl.uniform1f(B.l('nasce'), e.nasce == null ? 1 : e.nasce);
      gl.uniform1f(B.l('papel'), e.papel ? 1 : 0); gl.uniform1f(B.l('ondaT'), e.onda ? e.onda.t : 2); if (e.onda) gl.uniform2f(B.l('onda'), e.onda.x * e.dpr, e.onda.y * e.dpr); gl.uniform1f(B.l('plat'), e.chao ? 1 : 0); if (e.chao) { gl.uniform2f(B.l('chao'), e.chao[0] * e.dpr, e.chao[1] * e.dpr); gl.uniform1f(B.l('alt'), e.chao[2] * e.dpr); }
      [['c0', '#1a2468'], ['c1', '#7f95ff'], ['c2', '#e9edff'], ['n1', '#5f80dc'], ['n2', '#8db4ff'], ['n3', '#d6e9ff']].forEach(function (c) { gl.uniform3fv(B.l(c[0]), rgb((e.cores || {})[c[0]] || c[1])); }); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    /* qual músculo está debaixo do dedo: lê a segunda imagem do 1º passo, no ponto e em volta */
    api.toca = function (x, y) { if (!ult || !fbo) return -1; var r = 9, px = Math.round(x / ult.W * fw), py = Math.round((1 - y / ult.H) * fh), b = new Uint8Array((2 * r + 1) * (2 * r + 1) * 4), m = -1, me = 1e9; gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.readBuffer(gl.COLOR_ATTACHMENT1); gl.readPixels(px - r, py - r, 2 * r + 1, 2 * r + 1, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.readBuffer(gl.COLOR_ATTACHMENT0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      for (var i = 0; i < b.length / 4; i++) { var g = b[i * 4] - 1; if (g < 2 || g > 33) continue; var dx = i % (2 * r + 1) - r, dy = (i / (2 * r + 1) | 0) - r, d = dx * dx + dy * dy; if (d < me) { me = d; m = g; } } return m; };
    api.fim = function () { nt = 0; var x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); };
    /* malha de prova: esfera ondulada com o mesmo número de triângulos do corpo */
    api.prova = function () { var L = 320, n = L * L, P = new Int16Array(n * 4), N = new Int8Array(n * 4), F = new Int16Array(n * 2), E = new Uint8Array(n * 4), IX = new Uint32Array((L - 1) * (L - 1) * 6), k = 0;
      for (var i = 0; i < n; i++) { var a = (i % L) / (L - 1) * 6.2832, b = ((i / L) | 0) / (L - 1) * 3.1416, x = Math.sin(b) * Math.cos(a), y = Math.cos(b), z = Math.sin(b) * Math.sin(a), r = 9000 + 900 * Math.sin(a * 9) * Math.sin(b * 7); P[i * 4] = x * r; P[i * 4 + 1] = y * r * 2.6; P[i * 4 + 2] = z * r; N[i * 4] = x * 120; N[i * 4 + 1] = y * 120; N[i * 4 + 2] = z * 120; F[i * 2] = a * 900; F[i * 2 + 1] = b * 900; E[i * 4] = 220; E[i * 4 + 1] = 2 + (i % 30); }
      for (var j = 0; j < L - 1; j++) for (i = 0; i < L - 1; i++) { var q = j * L + i; IX[k++] = q; IX[k++] = q + 1; IX[k++] = q + L; IX[k++] = q + 1; IX[k++] = q + L + 1; IX[k++] = q + L; } montarMalha(P, N, F, E, IX); };
    api.espera = function () { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); };
    return api;
  };
  /* mede alguns quadros de verdade, um por vez para não travar a tela, e devolve o tempo do meio (a mediana) */
  window.SL_PONTOS.medir = function () {
    return new Promise(function (ok) {
      var cv = document.createElement('canvas'), C = null, T = [], n = 0; try { C = window.SL_PONTOS(cv, function () { ok({ ms: 999, motivo: 'video' }); }); } catch (e) {}
      if (!C) { ok({ ms: 999, motivo: 'sem webgl2' }); return; }
      try { C.prova(); } catch (e) { ok({ ms: 999, motivo: 'memoria' }); return; }
      var niv = new Float32Array(64); niv[4] = niv[5] = 1; var e = { yaw: 0, c: [0, 0, 0], D: 3, F: 946, W: 360, H: 430, dpr: Math.min(3, window.devicePixelRatio || 1), niv: niv, t: 0, mov: true, foco: 0, nasce: 1, celula: 1, chao: null }, ini = performance.now();
      var passo = function () { if (document.hidden) { setTimeout(passo, 400); return; } var t0 = performance.now(); e.t = n * 0.1; e.yaw = n * 0.2; try { C.pinta(e); C.espera(); } catch (er) { C.fim(); ok({ ms: 999, motivo: 'erro' }); return; } var dt = performance.now() - t0; n++; if (n > 3) T.push(dt);
        /* os 3 primeiros quadros só aquecem. Muito lento logo de cara: para na hora */
        if (T.length >= 9 || (T.length >= 2 && dt > 70) || (n > 1 && dt > 400) || performance.now() - ini > 2500) { T.sort(function (a, b) { return a - b; }); var m = T.length ? T[T.length >> 1] : dt; C.fim(); ok({ ms: Math.round(m * 10) / 10, motivo: 'medido' }); } else setTimeout(passo, 30); };
      setTimeout(passo, 0);
    });
  };
})();
