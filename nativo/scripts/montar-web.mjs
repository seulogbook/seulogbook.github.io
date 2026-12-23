/* Seu Logbook · monta a pasta www do app nativo a partir do site.
   O site é a fonte única: app/ (login, painel e app do aluno), anamnese/ e fonts/ são copiados como estão,
   e cada página .html ganha, logo no início do <head>, o nativo.js (ponte com o celular). */
import { cpSync, rmSync, mkdirSync, readdirSync, statSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const AQUI = dirname(fileURLToPath(import.meta.url)), RAIZ = join(AQUI, '..'), SITE = process.env.SITE || join(RAIZ, '..'), WWW = join(RAIZ, 'www');
rmSync(WWW, { recursive: true, force: true }); mkdirSync(WWW, { recursive: true });
for (const p of ['app', 'anamnese', 'fonts']) { if (existsSync(join(SITE, p))) cpSync(join(SITE, p), join(WWW, p), { recursive: true, filter: s => !/\/(\.git|node_modules)(\/|$)/.test(s) && !/\/sw\.js$/.test(s) }); }
cpSync(join(RAIZ, 'web'), WWW, { recursive: true });
let n = 0;
const anda = d => readdirSync(d).forEach(f => { const p = join(d, f); if (statSync(p).isDirectory()) return anda(p); if (!/\.html$/.test(f) || p === join(WWW, 'index.html')) return;
  let h = readFileSync(p, 'utf8'); if (h.includes('/nativo.js')) return;
  const m = h.match(/<head[^>]*>/i); if (!m) return;
  h = h.replace(m[0], m[0] + '\n<script src="/nativo.js"></script>'); writeFileSync(p, h); n++; });
anda(WWW);
writeFileSync(join(WWW, 'versao.json'), JSON.stringify({ data: new Date().toISOString(), sha: (process.env.GITHUB_SHA || 'local').slice(0, 7), loja: process.env.SL_LOJA === '1' }));
console.log(`www pronta: ${n} páginas com a ponte nativa`);
