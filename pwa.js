/* Custodio · pwa.js — instalação, uso sem internet, atualização, cópia de segurança e pacote de soluções. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const say = (t, tone) => (window.CU && CU.say ? CU.say(t, tone) : alert(t));
  const standalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;

  // ---------- instalar
  let deferred = null;
  const setInst = (t) => { const e = $('pwa-inst-status'); if (e) e.textContent = t; };
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; const b = $('pwa-instalar'); if (b) b.hidden = false; });
  window.addEventListener('appinstalled', () => { deferred = null; const b = $('pwa-instalar'); if (b) b.hidden = true; setInst('Custodio instalado. Abra pelo ícone.'); });
  const bi = $('pwa-instalar');
  async function instalar() {
    if (!deferred) return 'indisponivel'; const ev = deferred; deferred = null; ev.prompt(); let r = 'dismissed';
    try { r = (await ev.userChoice).outcome; } catch (e) { /* cancelado */ }
    const b = $('pwa-instalar'); if (b) b.hidden = true; return r;
  }
  if (bi) bi.addEventListener('click', () => { instalar(); });
  window.CUP = { podeInstalar: () => !!deferred, instalar, standalone };
  if (standalone()) setInst('Você está usando o Custodio instalado.');

  // ---------- sem internet e atualização
  const banner = $('pwa-banner'); let updating = false;
  const showUpdate = (reg) => {
    if (!banner) return; banner.hidden = false;
    $('pwa-atualizar').onclick = () => { updating = true; const w = reg.waiting; if (w) w.postMessage({ type: 'SKIP_WAITING' }); else location.reload(); };
    $('pwa-depois').onclick = () => { banner.hidden = true; };
  };
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (updating) location.reload(); });
    navigator.serviceWorker.register('sw.js').then((reg) => {
      if (reg.waiting && navigator.serviceWorker.controller) showUpdate(reg);
      reg.addEventListener('updatefound', () => { const nw = reg.installing; if (!nw) return; nw.addEventListener('statechange', () => { if (nw.state === 'installed') { if (navigator.serviceWorker.controller) showUpdate(reg); else setOff(true); } }); });
      setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
      // app instalado volta do segundo plano sem recarregar a página: procura versão nova ao voltar (no máximo 1 vez por minuto)
      let ultima = Date.now(); document.addEventListener('visibilitychange', () => { if (document.hidden || Date.now() - ultima < 60000) return; ultima = Date.now(); reg.update().catch(() => {}); });
    }).catch((e) => { console.warn('[Custodio] service worker:', e); setOff(false); });
    navigator.serviceWorker.ready.then(() => setOff(true));
  } else setOff(false);
  function setOff(ok) { const e = $('pwa-off-status'); if (e) e.textContent = ok ? 'Pronto para usar sem internet neste aparelho.' : 'Uso sem internet indisponível aqui (abra pelo link do site).'; }

  // ---------- seus dados: restaurar e pacote de soluções
  const st = (t) => { const e = $('dados-status'); if (e) e.textContent = t; };
  const nome = $('pac-nome');
  try { const n = localStorage.getItem('custodio-nome'); if (nome && n) nome.value = n; } catch (e) { /* sem armazenamento */ }
  if (nome) nome.addEventListener('change', () => { try { localStorage.setItem('custodio-nome', nome.value.trim()); } catch (e) { /* sem armazenamento */ } });
  const safe = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '');
  const bp = $('pac-exportar');
  if (bp) bp.addEventListener('click', async () => {
    await CUR.ready; const n = (nome && nome.value.trim()) || ''; const p = CUR.exportPacote(n);
    if (!p.solucoes.length) { st('Você ainda não tem soluções salvas para enviar.'); return; }
    await CUR.download({ filename: `Custodio_solucoes${n ? '_' + safe(n) : ''}_${new Date().toISOString().slice(0, 10)}.json`, data: JSON.stringify(p, null, 1) });
    st(`Pacote com ${p.solucoes.length} ${p.solucoes.length > 1 ? 'soluções' : 'solução'} gerado. Mande o arquivo no grupo da turma; quem receber usa "Importar arquivo do Custodio".`);
  });
  const bimp = $('dados-importar');
  if (bimp) bimp.addEventListener('click', async () => {
    const f = $('dados-arquivo'); const file = f && f.files && f.files[0]; if (!file) { st('Escolha o arquivo .json do Custodio (cópia de segurança ou pacote de soluções).'); return; }
    bimp.disabled = true;
    try {
      await CUR.ready; let obj; try { obj = JSON.parse(await file.text()); } catch (e) { throw new Error('O arquivo não é um JSON válido.'); }
      const r = await CUR.importData(obj); const pac = obj.tipo === 'pacote-solucoes';
      st(`${pac ? 'Pacote de soluções' + (obj.enviadoPor ? ' de ' + obj.enviadoPor : '') : 'Cópia de segurança'}: ${r.novos} ${r.novos === 1 ? 'item novo' : 'itens novos'}, ${r.atualizados} ${r.atualizados === 1 ? 'atualizado' : 'atualizados'}, ${r.iguais} já ${r.iguais === 1 ? 'existia' : 'existiam'} igual ou mais recente${r.iguais === 1 ? '' : 's'}. Nada foi apagado.`);
      say('Importação concluída.', 'ok');
      if (r.porTipo.artigo || r.porTipo.prefs) { st($('dados-status').textContent + ' Recarregando para mostrar o rascunho e as preferências restaurados…'); setTimeout(() => location.reload(), 1800); }
    } catch (e) { st('Não importei: ' + (e && e.message ? e.message : e)); }
    bimp.disabled = false; if (f) f.value = '';
  });
})();
