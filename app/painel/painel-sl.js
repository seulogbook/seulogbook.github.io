/* Seu Logbook · ajustes do painel herdado: a sincronização agora é a própria conta. */
(function () {
  if (window.SL_PARAR || !window.SL) return;
  window.SL_sair = async function () {
    if (!confirm('Sair da conta neste aparelho? Os dados continuam guardados na sua conta.')) return;
    try { if (typeof flush === 'function' && _dirty.size) await flush(); if (typeof sincronizar === 'function') await sincronizar(); } catch (e) {}
    try { localStorage.removeItem('sl.prof'); localStorage.removeItem('sl.plano'); localStorage.removeItem('sl.admin'); Object.keys(localStorage).filter(k => k.startsWith('mgcons.')).forEach(k => localStorage.removeItem(k)); } catch (e) {}
    try { await SL.sb.auth.signOut(); } catch (e) {}
    const r = indexedDB.deleteDatabase('mgcoach_consultoria'); r.onsuccess = r.onerror = r.onblocked = () => location.replace('../');
  };
  /* antes de ir para a conta (onde dá para trocar de consultoria), manda o que falta para a nuvem */
  window.SL_conta = async function () { try { if (typeof flush === 'function' && _dirty.size) await flush(); if (typeof sincronizar === 'function') await sincronizar(); } catch (e) {} location.href = '../'; };
  /* atalho para a Administração (só aparece para quem é administrador) */
  let SL_ADMIN = false; try { SL_ADMIN = localStorage.getItem('sl.admin') === '1'; } catch (e) {}
  SL.sb.rpc('eh_admin').then(({ data, error }) => { if (error) return; SL_ADMIN = !!data; try { localStorage.setItem('sl.admin', data ? '1' : '0'); } catch (e) {} }).catch(() => {});
  window.SL_admin = async function () { try { if (typeof flush === 'function' && _dirty.size) await flush(); } catch (e) {} location.href = '../admin/'; };
  const quando = t => t ? new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'ainda não';
  blocoSync = function () {
    const p = SL.prof;
    return `<div class="block"><div class="row-sw"><h3 style="margin:0">Sua conta</h3><span class="tag up">Sincronizando</span></div>
      <p style="margin-top:6px">Tudo o que você muda aqui fica guardado na sua conta do Seu Logbook e aparece em qualquer aparelho em que você entrar.</p>
      ${SYNC_ERR ? `<div class="aviso" style="margin:10px 0 0">${esc(SYNC_ERR)}</div>` : ''}
      <div class="rows" style="margin-top:8px">
        <div class="r"><span>Consultoria</span><b>${esc(p.marca || p.nome || '')}${p.papel === 'equipe' ? ' · equipe' : ''}</b></div>
        <div class="r"><span>E-mail</span><b>${esc(p.email || '')}</b></div>
        <div class="r"><span>Última sincronização</span><b>${quando(SYNC && SYNC.last)}</b></div></div>
      <div class="btns" style="margin-top:10px"><button class="btn btn-ink" type="button" data-act="syncAgora">Sincronizar agora</button><button class="btn btn-line" type="button" onclick="SL_conta()">${p.papel === 'equipe' ? 'Trocar consultoria' : 'Conta e equipe'}</button><button class="btn btn-line" type="button" onclick="SL_sair()">Sair da conta</button>${SL_ADMIN ? '<button class="btn btn-line" type="button" onclick="SL_admin()">Administração</button>' : ''}</div>
      <p class="note" style="margin:12px 0 0"><a href="https://seulogbook.com.br/manual/" target="_blank" rel="noopener" style="color:var(--accent-ink);font-weight:600">Manual do profissional: como usar cada função</a></p>
      <p class="note" style="margin:10px 0 0"><a href="fontes.html" style="color:var(--accent-ink);font-weight:600">Fontes dos cálculos e avisos de saúde</a></p>
      <p class="note" style="margin:10px 0 0">Corpo em 3D do mapa do treino: modelo anatômico <a href="https://www.z-anatomy.com/" target="_blank" rel="noopener" style="color:inherit">Z-Anatomy</a> (<a href="https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br" target="_blank" rel="noopener" style="color:inherit">CC BY-SA 4.0</a>), derivado do BodyParts3D, modificado. Cabeça: “Infinite, 3D Head Scan”, Lee Perry-Smith (<a href="https://creativecommons.org/licenses/by/3.0/deed.pt-br" target="_blank" rel="noopener" style="color:inherit">CC BY 3.0</a>), modificada.</p></div>`;
  };
  /* o servidor agora é o do Seu Logbook: nada de "atualize o script do Google" */
  try { blocoScript = function () { return ''; }; precisaScript = function () { return false; }; } catch (e) {}
  /* primeira abertura neste aparelho: busca o que já está na conta */
  setTimeout(() => { try { sincronizar(); } catch (e) {} }, 600);
})();
