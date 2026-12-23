/* Seu Logbook · nuvem do painel
   O painel herdado da AnabTech sincronizava com um repositório privado do GitHub (api.github.com).
   Este arquivo atende essas mesmas chamadas, mas grava no Supabase da conta do profissional:
     - arquivos .json  -> tabela "nuvem" (um por linha, com o mesmo controle de conflito por sha)
     - fotos, vídeos e PDFs -> bucket "privado", em {profissional}/{caminho}
   Também é o portão de entrada: sem login, volta para a tela de entrar. */
(function () {
  const URL_SB = 'https://qhtewuqonbqzbuwbgxgz.supabase.co';
  const CHAVE_PUBLICA = 'sb_publishable_0hY5tbdjpAtFvuPHhGOsuQ_ySBGCR-5';
  const CHAVE_SESSAO = 'sb-qhtewuqonbqzbuwbgxgz-auth-token';
  const DBN = 'mgcoach_consultoria';

  const ler = (k, pad) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : pad; } catch (e) { return pad; } };
  const sair = () => { location.replace('../?volta=painel'); try { window.stop(); } catch (e) {} };

  let prof = ler('sl.prof', null), temSessao = false;
  try { temSessao = !!localStorage.getItem(CHAVE_SESSAO); } catch (e) {}
  if (!temSessao || !prof || !prof.id) { window.SL_PARAR = true; return sair(); }

  /* outra conta usou este aparelho antes: apaga os dados locais dela antes de abrir */
  const S0 = ler('mgcons.sync', null) || {};
  if (S0.c && S0.c !== prof.id) {
    window.SL_PARAR = true;
    try { Object.keys(localStorage).filter(k => k.startsWith('mgcons.')).forEach(k => localStorage.removeItem(k)); } catch (e) {}
    const r = indexedDB.deleteDatabase(DBN); r.onsuccess = r.onerror = r.onblocked = () => location.reload();
    try { window.stop(); } catch (e) {}
    return;
  }
  /* liga a sincronização do painel apontando para a nuvem deste profissional */
  const S = { ...S0, on: true, token: 'nuvem', repo: 'nuvem/' + prof.id, branch: 'main', c: prof.id, nome: prof.marca || prof.nome || 'Consultoria' };
  try { localStorage.setItem('mgcons.sync', JSON.stringify(S)); } catch (e) {}

  const sb = supabase.createClient(URL_SB, CHAVE_PUBLICA, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, lock: async (_n, _t, fn) => await fn() } });
  window.SL = { sb, prof };
  sb.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT') sair(); });

  /* ---------- utilidades ---------- */
  const b64Texto = str => { const by = new TextEncoder().encode(str); let s = ''; for (let i = 0; i < by.length; i += 0x8000) s += String.fromCharCode.apply(null, by.subarray(i, i + 0x8000)); return btoa(s); };
  const b64Bytes = b => { const bin = atob(String(b).replace(/\s/g, '')); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
  const textoB64 = b => new TextDecoder().decode(b64Bytes(b));
  const bytesB64 = async blob => { const by = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < by.length; i += 0x8000) s += String.fromCharCode.apply(null, by.subarray(i, i + 0x8000)); return btoa(s); };
  const TIPOS = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', pdf: 'application/pdf', mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime' };
  const tipoDe = c => TIPOS[(c.split('.').pop() || '').toLowerCase()] || 'application/octet-stream';
  const R = (st, obj, extra = {}) => new Response(st === 304 || obj == null ? null : JSON.stringify(obj), { status: st, headers: { 'Content-Type': 'application/json', ...extra } });
  const erro = e => {
    const m = String((e && e.message) || e || '');
    if (/\bn409\b/.test(m)) return R(409, { message: 'Conflito: o arquivo mudou em outro aparelho' });
    if (/\bn422\b/.test(m)) return R(422, { message: 'O arquivo já existe' });
    if (/\bn404\b/.test(m)) return R(404, { message: 'Not Found' });
    if (/JWT|jwt|token|401/.test(m) || (e && e.status === 401)) { sair(); return R(401, { message: 'Sessão encerrada' }); }
    if (/Failed to fetch|NetworkError|Load failed/i.test(m)) throw new TypeError('Failed to fetch');
    return R(500, { message: m || 'Erro na nuvem' });
  };
  const pid = prof.id, PASTA = pid + '/';
  const arq = () => sb.storage.from('privado');

  /* ---------- as chamadas que o painel fazia ao GitHub ---------- */
  async function nuvem(url, init) {
    const u = new URL(url), p = decodeURIComponent(u.pathname.replace(/^\/repos\/nuvem\/[^/]+/, ''));
    const metodo = String(init.method || 'GET').toUpperCase(), cab = new Headers(init.headers || {});
    let corpo = null; try { corpo = init.body ? JSON.parse(init.body) : null; } catch (e) {}
    const cru = /raw/.test(cab.get('Accept') || '');

    if (p === '' || p === '/') return R(200, { full_name: 'nuvem/' + pid, private: true, default_branch: 'main', permissions: { admin: true, push: true, pull: true } });

    if (p.startsWith('/git/ref/heads/')) {
      const { data, error } = await sb.rpc('nuvem_cabeca', { p_prof: pid }); if (error) return erro(error);
      const et = '"' + data + '"'; if (cab.get('If-None-Match') === et) return R(304);
      return R(200, { ref: 'refs/heads/main', object: { sha: data, type: 'commit' } }, { ETag: et });
    }
    if (p.startsWith('/git/trees/')) {
      /* sem sessão, o banco devolve uma lista vazia (e não um erro): isso não pode ser lido como "tudo foi apagado" */
      const ss = (await sb.auth.getSession()).data.session; if (!ss) return R(401, { message: 'Sessão encerrada' });
      const tree = [];
      for (let de = 0; ; de += 1000) {
        const { data, error } = await sb.from('nuvem').select('caminho, sha').eq('profissional_id', pid).order('caminho').range(de, de + 999);
        if (error) return erro(error);
        data.forEach(r => tree.push({ path: r.caminho, mode: '100644', type: 'blob', sha: r.sha }));
        if (data.length < 1000) break;
      }
      return R(200, { sha: 'nuvem', tree, truncated: false });
    }
    if (p.startsWith('/git/blobs/')) {
      const sha = p.slice(11);
      const { data, error } = await sb.from('nuvem').select('dados').eq('profissional_id', pid).eq('sha', sha).limit(1);
      if (error) return erro(error); if (!data.length) return R(404, { message: 'Not Found' });
      return R(200, { sha, encoding: 'base64', content: b64Texto(JSON.stringify(data[0].dados)) });
    }
    if (p.startsWith('/contents/')) {
      const cam = p.slice(10), json = /\.json$/i.test(cam);
      if (!cam || cam.includes('..')) return R(422, { message: 'Caminho inválido' });
      if (metodo === 'GET') {
        if (json) {
          const { data, error } = await sb.from('nuvem').select('dados, sha').eq('profissional_id', pid).eq('caminho', cam).maybeSingle();
          if (error) return erro(error); if (!data) return R(404, { message: 'Not Found' });
          const txt = JSON.stringify(data.dados);
          return cru ? new Response(txt, { status: 200, headers: { 'Content-Type': 'application/json' } }) : R(200, { path: cam, sha: data.sha, encoding: 'base64', content: b64Texto(txt) });
        }
        const { data, error } = await arq().download(PASTA + cam);
        if (error || !data) return R(404, { message: 'Not Found' });
        if (cru) return new Response(data, { status: 200, headers: { 'Content-Type': data.type || tipoDe(cam) } });
        return R(200, { path: cam, sha: 'arq-' + data.size, encoding: 'base64', content: await bytesB64(data) });
      }
      if (metodo === 'PUT') {
        if (!corpo || typeof corpo.content !== 'string') return R(422, { message: 'Sem conteúdo' });
        if (json) {
          let dados; try { dados = JSON.parse(textoB64(corpo.content)); } catch (e) { return R(422, { message: 'Conteúdo inválido' }); }
          const { data, error } = await sb.rpc('nuvem_gravar', { p_prof: pid, p_caminho: cam, p_dados: dados, p_sha: corpo.sha || null });
          if (error) return erro(error);
          return R(corpo.sha ? 200 : 201, { content: { path: cam, sha: data } });
        }
        const by = b64Bytes(corpo.content);
        const { error } = await arq().upload(PASTA + cam, new Blob([by], { type: tipoDe(cam) }), { upsert: !!corpo.sha, contentType: tipoDe(cam) });
        if (error) return /exist|Duplicate|409/i.test(error.message || '') ? R(422, { message: 'O arquivo já existe' }) : erro(error);
        return R(corpo.sha ? 200 : 201, { content: { path: cam, sha: 'arq-' + by.length } });
      }
      if (metodo === 'DELETE') {
        if (json) { const { error } = await sb.rpc('nuvem_apagar', { p_prof: pid, p_caminho: cam, p_sha: (corpo && corpo.sha) || '' }); return error ? erro(error) : R(200, { commit: {} }); }
        const { error } = await arq().remove([PASTA + cam]); return error ? erro(error) : R(200, { commit: {} });
      }
    }
    return R(404, { message: 'Not Found' });
  }

  /* resumo da semana, importar plano e avisos do treinador vão para o servidor do painel, com o login */
  const F_ALUNO = URL_SB + '/functions/v1/aluno', F_PAINEL = URL_SB + '/functions/v1/painel';
  const DO_PAINEL = ['resumo', 'importar', 'pushAluno', 'pushTreinador'];
  const F_PRECOS = URL_SB + '/functions/v1/precos';   /* preços por cidade: função separada */
  const paraPainel = async (corpo, destino) => {
    const s = (await sb.auth.getSession()).data.session;
    try { const o = JSON.parse(corpo); o.c = prof.id; corpo = JSON.stringify(o); } catch (e) {}
    return fetch0(destino || F_PAINEL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8', Authorization: 'Bearer ' + ((s && s.access_token) || '') }, body: corpo });
  };
  /* plano da assinatura (tipo e limite de alunos), guardado para as telas usarem */
  SL.plano = ler('sl.plano', null);
  sb.rpc('plano_da', { p_prof: prof.id }).then(({ data }) => { const p = Array.isArray(data) ? data[0] : data; if (p) { SL.plano = p; try { localStorage.setItem('sl.plano', JSON.stringify(p)); } catch (e) {} try { window.dispatchEvent(new Event('sl-plano')); } catch (e) {} } }).catch(() => {});

  const fetch0 = window.fetch.bind(window);
  window.fetch = function (entrada, init) {
    const url = typeof entrada === 'string' ? entrada : (entrada && entrada.url) || '';
    if (url === F_ALUNO && init && String(init.method || '').toUpperCase() === 'POST' && typeof init.body === 'string') {
      let a = ''; try { a = JSON.parse(init.body).acao; } catch (e) {}
      if (DO_PAINEL.includes(a)) return paraPainel(init.body);
      if (a === 'precosCidade') return paraPainel(init.body, F_PRECOS);
    }
    if (url.startsWith('https://api.github.com/repos/nuvem/')) {
      if (!navigator.onLine) return Promise.reject(new TypeError('Failed to fetch'));
      return nuvem(url, init || {}).catch(e => { if (e instanceof TypeError) throw e; return R(500, { message: String(e && e.message || e) }); });
    }
    return fetch0(entrada, init);
  };
})();
