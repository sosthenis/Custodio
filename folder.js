/* Custodio · folder.js — pasta local no computador (Chrome/Edge): material da disciplina, exportações e cópia diária dos dados.
   Usa a File System Access API: a pessoa escolhe a pasta; o site não escolhe caminho nem grava sem essa permissão. */
(function () {
  'use strict';
  const CU = window.CU, CUR = window.CUR, esc = CU.esc;
  const ok = typeof window.showDirectoryPicker === 'function' && window.isSecureContext !== false;
  const SUB = { mat: 'Material da disciplina', exp: 'Exportações', bak: 'Cópias de segurança' };
  let dir = null, estado = ok ? 'nenhuma' : 'indisponivel', ultimo = '', aviso = '';
  const draw = () => { try { dash.draw('pasta'); } catch (e) { /* sem cartão */ } };

  async function perm(h, pedir) {
    try { const o = { mode: 'readwrite' }; let p = h.queryPermission ? await h.queryPermission(o) : 'granted'; if (p !== 'granted' && pedir && h.requestPermission) p = await h.requestPermission(o); return p; } catch (e) { return 'denied'; }
  }
  const sub = (nome) => dir.getDirectoryHandle(nome, { create: true });
  async function gravarEm(d, nome, data) { const fh = await d.getFileHandle(nome, { create: true }); const w = await fh.createWritable(); await w.write(data); await w.close(); }
  const gravar = async (pasta, nome, data) => gravarEm(await sub(pasta), nome, data);

  async function material() {
    let n = 0;
    for (const [u, nome] of [[CU.A.listaPdf, 'Lista de Exercícios.pdf'], [CU.A.notasPdf, 'Notas de Aula.pdf'], [CU.A.ementaPdf, 'Ementa e plano de aula.pdf'], [CU.A.compPdf, 'Exercícios complementares (Custodio).pdf'], [CU.A.gabPdf, 'Gabarito dos exercícios complementares (Custodio).pdf']]) {
      try { const r = await fetch(u); if (!r.ok) continue; await gravar(SUB.mat, nome, await r.blob()); n++; } catch (e) { console.warn('[Custodio] material na pasta:', e); }
    }
    return n;
  }
  async function podar() { const d = await sub(SUB.bak); const xs = []; for await (const [nome] of d.entries()) if (/^Custodio_backup_\d{4}-\d{2}-\d{2}\.json$/.test(nome)) xs.push(nome); xs.sort(); while (xs.length > 14) await d.removeEntry(xs.shift()); }
  async function backup(forcar) {
    if (estado !== 'ok') return false;
    try {
      await CUR.ready; const o = CUR.exportAll(); const chave = JSON.stringify(Object.assign({}, o, { exportadoEm: '' }));
      if (!forcar && chave === ultimo) return false; ultimo = chave;
      await gravar(SUB.bak, `Custodio_backup_${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(o, null, 1)); await podar(); return true;
    } catch (e) { if (e && (e.name === 'NotAllowedError' || e.name === 'SecurityError')) { estado = 'reconectar'; draw(); } console.warn('[Custodio] cópia na pasta:', e); return false; }
  }
  async function escolher() {
    if (!ok) throw new Error('Este navegador não permite escolher uma pasta.');
    const h = await window.showDirectoryPicker({ id: 'custodio', mode: 'readwrite', startIn: 'documents' });
    if ((await perm(h, true)) !== 'granted') throw new Error('a permissão para gravar na pasta foi negada.');
    dir = h; estado = 'ok'; aviso = ''; await CUR.kvSet('pasta', h);
    await gravarEm(h, 'LEIA-ME.txt', 'Pasta do Custodio (Controle e Gestão de Custos, PPAC-PROF/UFC).\n\n' + SUB.mat + ': PDFs originais da disciplina e os dos exercícios complementares do Custodio (material de estudo, não oficial).\n' + SUB.exp + ': PDFs que você exporta no app.\n' + SUB.bak + ': uma cópia por dia dos seus dados (as 14 mais recentes). Para restaurar, use Importar e exportar → Importar arquivo do Custodio.\n');
    await sub(SUB.exp); const n = await material(); await backup(true); draw();
    return { nome: h.name, pdfs: n };
  }
  async function reconectar() { if (!dir) return escolher(); if ((await perm(dir, true)) === 'granted') { estado = 'ok'; draw(); backup(true); return { nome: dir.name }; } throw new Error('a permissão para gravar na pasta foi negada.'); }

  dash.draw('pasta', (el) => {
    if (estado === 'indisponivel') { el.innerHTML = '<p class="cu-foot">Pasta no computador: disponível no Chrome ou no Edge do computador. Neste navegador, use os downloads e a cópia de segurança abaixo.</p>'; return; }
    const txt = (aviso && estado === 'nenhuma' ? esc(aviso) + ' ' : '') + (estado === 'ok' ? `Pasta ligada: <b>${esc(dir.name)}</b>. Exportações e uma cópia diária dos seus dados vão para lá.` : estado === 'reconectar' ? `A pasta <b>${esc(dir ? dir.name : '')}</b> precisa de nova permissão para gravar.` : 'Nenhuma pasta escolhida: exportações vão para os downloads do navegador.');
    el.innerHTML = `<div class="cu-row"><span>${txt}</span><button type="button" class="cu-btn cu-ghost cu-sm" data-pasta>${estado === 'ok' ? 'Trocar a pasta' : estado === 'reconectar' ? 'Reconectar a pasta' : 'Escolher uma pasta'}</button></div>`;
    el.querySelector('[data-pasta]').onclick = async () => { try { const r = estado === 'reconectar' ? await reconectar() : await escolher(); CU.say('Pasta ligada: ' + r.nome, 'ok'); } catch (e) { if (!(e && e.name === 'AbortError')) CU.say('Pasta não ligada: ' + (e && e.message ? e.message : e), 'bad'); } };
  });

  window.CUF = { suportado: () => ok, estado: () => estado, nome: () => (dir ? dir.name : ''), pronto: () => estado === 'ok', escolher, reconectar, backup, SUB,
    salvar: (pasta, nome, data) => gravar(pasta === SUB.bak ? SUB.bak : SUB.exp, nome, data) };

  (async () => {
    if (!ok) { draw(); return; }
    await CUR.ready; let h = null;
    // proteção: se a última tentativa de reabrir a pasta não terminou (o navegador caiu), não tenta de novo e pede para escolher outra vez
    let lendo = null; try { lendo = localStorage.getItem('custodio-pasta-lendo'); } catch (e) { lendo = null; }
    if (lendo) { try { localStorage.removeItem('custodio-pasta-lendo'); await CUR.kvSet('pasta', null); } catch (e) { /* nada */ } aviso = 'A pasta escolhida antes não pôde ser reaberta neste navegador. Escolha de novo.'; draw(); return; }
    try { localStorage.setItem('custodio-pasta-lendo', String(Date.now())); h = await CUR.kvGet('pasta'); } catch (e) { h = null; }
    try { localStorage.removeItem('custodio-pasta-lendo'); } catch (e) { /* nada */ }
    if (h) { dir = h; estado = (await perm(h, false)) === 'granted' ? 'ok' : 'reconectar'; if (estado === 'ok') backup(false); }
    draw();
  })();
  setInterval(() => backup(false), 30 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') backup(false); });
})();
