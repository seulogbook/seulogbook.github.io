// Seu Logbook — service worker
// Página: busca a versão nova na rede primeiro e usa a cópia guardada sem internet.
// Fontes, ícones e GIFs: usa a cópia guardada e atualiza em segundo plano.
// Imagens de exercícios de fora e buscas no Open Food Facts não passam pelo cache.
const CACHE_NAME = 'mgcoach-consultoria-sl-97';
const ICONES = ['./apple-touch-icon.png', './icon-192.png', './icon-512.png', './favicon.png', './apple-touch-icon-preto.png', './favicon-preto.png', './icon-neutro-192.png'];
const GL = ['./glass.css?v=13', './glass.js?v=8', './cartao.js?v=5']; // visual de vidro, usado pelos dois apps
const TEC_JS = './tec.js?v=3'; // técnicas de treino, usado pelos dois apps: a versão no endereço evita juntar página nova com arquivo velho
// 2.21: métodos, periodização e testes (usados pelos dois apps) e as telas novas de cada um
const PLUS_JS = ['./metodos.js?v=1', './period.js?v=1', './plus.css?v=2'];
const DO_COACH = ['./', './index.html', './manifest.json', TEC_JS, './plus.js?v=1', ...PLUS_JS, ...GL, './acabamento.css?v=2', './metas.js?v=2'], DO_ALUNO = ['./aluno.html', './purify.min.js?v=352', './limpo.js?v=1', './guia.html', './fontes.html', './novidades.json', TEC_JS, './cardio.js?v=1', './aluno-plus.js?v=2', ...PLUS_JS, ...GL, './acabamento-aluno.css?v=1', './leitura.css?v=1', './metas.js?v=2', './jornada-aluno.js?v=1', '../cena.js?v=1'];
// Quem instala decide o que guardar: a página do aluno não precisa baixar o app do treinador, e vice-versa.
self.addEventListener('install', e => { e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cl => {
  const aluno = cl.some(c => /\/(aluno|guia)\.html/.test(c.url)), coach = cl.some(c => !/\/(aluno|guia)\.html/.test(c.url)) || !cl.length;
  return caches.open(CACHE_NAME).then(c => Promise.all([...ICONES, ...(coach ? DO_COACH : []), ...(aluno ? DO_ALUNO : [])].map(u => c.add(u).catch(() => {}))));
}).catch(() => {})); self.skipWaiting(); });
// Rede primeiro, mas sem deixar o app travado quando o sinal está ruim: passou do tempo, abre a cópia guardada.
function redeComPrazo(req, chave, ms) {
  const rede = fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(res => { if (res && res.ok) { const c = res.clone(); caches.open(CACHE_NAME).then(x => x.put(chave, c)); } return res; });
  return caches.match(chave).then(guardada => { if (!guardada) return rede; return Promise.race([rede.catch(() => guardada), new Promise(ok => setTimeout(() => ok(guardada), ms))]); });
}
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME && (k.startsWith('mgcoach-consultoria') || k.startsWith('mgconsultoria'))).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (req.mode === 'navigate' && url.pathname.includes('/3d/')) { // visualizador 3D: rede primeiro, cópia guardada sem internet
    e.respondWith(fetch(req).then(res => { const c = res.clone(); caches.open(CACHE_NAME).then(x => x.put(req, c)); return res; }).catch(() => caches.match(req)));
    return;
  }
  if (req.mode === 'navigate') {
    // só as páginas do app: abrir uma imagem ou um arquivo direto não pode tomar o lugar da página guardada
    if (!/\/(index\.html)?$|\/(aluno|guia|fontes)\.html$/.test(url.pathname)) return;
    const pg = url.pathname.endsWith('/aluno.html') ? './aluno.html' : url.pathname.endsWith('/guia.html') ? './guia.html' : url.pathname.endsWith('/fontes.html') ? './fontes.html' : './index.html';
    e.respondWith(redeComPrazo(req, pg, 3500));
    return;
  }
  if (url.pathname.endsWith('novidades.json')) { e.respondWith(fetch(req, { cache: 'no-store' }).then(res => { const c = res.clone(); caches.open(CACHE_NAME).then(x => x.put(url.pathname, c)); return res; }).catch(() => caches.match(url.pathname))); return; }
  if (/\/mapa-corpo3d/.test(url.pathname)) return; // o corpo 3D do mapa tem cache próprio (mapa-pontos.js), que não é apagado a cada versão
  if (url.pathname.endsWith('.mp4')) return; // vídeo vai direto da rede (o iPhone pede por partes)
  const fonte = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (url.origin === self.location.origin || fonte) {
    e.respondWith(caches.match(req).then(cached => {
      const rede = fetch(req).then(res => { if (res && (res.ok || res.type === 'opaque')) { const c = res.clone(); caches.open(CACHE_NAME).then(x => x.put(req, c)); } return res; }).catch(() => cached);
      return cached || rede;
    }));
  }
});
// Notificações (Firebase Cloud Messaging, mensagens só de dados): o próprio service worker mostra o aviso.
self.addEventListener('push', e => {
  let j = {}; try { j = e.data ? e.data.json() : {}; } catch (err) { try { j = { data: { b: e.data.text() } }; } catch (e2) {} }
  const d = j.data || (j.notification ? { t: j.notification.title, b: j.notification.body } : j) || {};
  const titulo = d.t || 'Seu Logbook', base = self.registration.scope;
  e.waitUntil(self.registration.showNotification(titulo, { body: d.b || '', tag: d.g || undefined, renotify: !!d.g, icon: base + (d.ic || 'icon-192.png'), badge: base + 'favicon.png', data: { u: d.u || base } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const u = (e.notification.data && e.notification.data.u) || self.registration.scope;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cl => {
    const alvo = new URL(u, self.registration.scope), mesma = cl.find(c => { try { const x = new URL(c.url); return x.pathname === alvo.pathname; } catch (err) { return false; } });
    if (mesma) return mesma.focus().then(c => { try { if (alvo.hash && c && c.url !== alvo.href) return c.navigate(alvo.href); } catch (err) {} return c; });
    return self.clients.openWindow(alvo.href);
  }));
});
