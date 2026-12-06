/* Custodio · runtime.js — versão aplicativo: faz no navegador o papel do ambiente do Claude
   (dash.draw/data/calc/onData e claude.use db/user/downloads/assets). Dados no IndexedDB deste aparelho. */
(function () {
  'use strict';
  const STATIC = { lista: 'data/lista.json', resolucoes: 'data/resolucoes.json', notas: 'data/notas.json', complementares: 'data/complementares.json', complementares_res: 'data/complementares-resolucoes.json', explicacoes: 'data/explicacoes.json' };
  const SAVED = ['progresso', 'artigo', 'prefs', 'solucoes', 'importados'];
  const PATH = { solucoes: 'data/custodio/solucoes/', importados: 'data/custodio/importados/', artigo: 'data/users/local/custodio/artigo/', progresso: 'data/users/local/custodio/progresso/', prefs: 'data/users/local/custodio/prefs/' };
  const D = {};
  Object.keys(STATIC).concat(SAVED).forEach((k) => { D[k] = { status: 'loading', data: [] }; });
  const draws = {}, calcs = {}, onDatas = [];
  const recs = new Map(); // path -> { path, ds, id, data }
  let idb = null, volatile = false, persistAsked = false, started = false;
  const memAssets = new Map();

  // ---------- desenhos
  const runDraw = (name) => {
    const d = draws[name]; if (!d) return;
    document.querySelectorAll(`[data-draw="${name}"]`).forEach((el) => {
      try {
        if (typeof d === 'function') d(el);
        else { if (!el.__cuM) { el.replaceChildren(); el.__cuM = (d.mount && d.mount(el)) || {}; } if (d.update) d.update(el, el.__cuM); }
      } catch (e) { console.error('[Custodio] desenho "' + name + '":', e); }
    });
  };
  let pending = false;
  const all = () => { pending = false; onDatas.forEach((f) => { try { f(); } catch (e) { console.error('[Custodio] onData:', e); } }); Object.keys(draws).forEach(runDraw); };
  const schedule = () => { if (pending) return; pending = true; Promise.resolve().then(all); };

  window.dash = {
    data(id) {
      const c = calcs[id];
      if (c) {
        const ins = c.inputs.map((i) => D[i] || { status: 'missing', data: [] }); const bad = ins.find((x) => x.status !== 'ok');
        if (bad) return { status: bad.status, data: [] };
        try { return { status: 'ok', data: c.fn(...ins.map((x) => x.data)) }; } catch (e) { return { status: 'error', data: [], message: String(e.message || e) }; }
      }
      return D[id] || { status: 'missing', data: [] };
    },
    draw(name, fn) { if (fn) { draws[name] = fn; if (started) runDraw(name); } else runDraw(name); },
    calc(id, o) { calcs[id] = o; },
    onData(fn) { onDatas.push(fn); },
    setLink(id) { try { history.replaceState(null, '', '#' + id); } catch (e) { /* sem histórico */ } },
    params: () => ({}), setParams() {}, colors: [],
  };

  // ---------- IndexedDB
  const openDB = () => new Promise((res) => {
    try {
      const r = indexedDB.open('custodio', 1);
      r.onupgradeneeded = () => { const db = r.result; if (!db.objectStoreNames.contains('docs')) db.createObjectStore('docs', { keyPath: 'path' }); if (!db.objectStoreNames.contains('assets')) db.createObjectStore('assets', { keyPath: 'id' }); };
      r.onsuccess = () => res(r.result); r.onerror = () => res(null); r.onblocked = () => res(null);
    } catch (e) { res(null); }
  });
  const req = (store, mode, fn) => new Promise((res, rej) => {
    const t = idb.transaction(store, mode), s = t.objectStore(store); const r = fn(s); let out;
    if (r) r.onsuccess = () => { out = r.result; };
    t.oncomplete = () => res(out); t.onerror = () => rej(t.error || new Error('falha ao gravar')); t.onabort = () => rej(t.error || new Error('gravação cancelada (espaço cheio?)'));
  });
  const parsePath = (p) => { const parts = String(p).split('/'); const i = parts.indexOf('custodio'); return i < 0 ? null : { ds: parts[i + 1], id: parts.slice(i + 2).join('/') }; };
  const rebuild = (ds) => { const rows = []; recs.forEach((r) => { if (r.ds === ds) rows.push(Object.assign({ id: r.id }, r.data)); }); D[ds] = { status: 'ok', data: rows }; };
  const askPersist = () => { if (persistAsked) return; persistAsked = true; try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* sem suporte */ } };
  const clean = (d) => JSON.parse(JSON.stringify(d));
  // ganchos da nuvem (cloud.js): beforePut(ds,id,data)->data, afterPut(rec), afterDel(rec)
  const hooks = {};
  async function putDoc(path, data, opts) {
    opts = opts || {}; const pp = parsePath(path); if (!pp || !SAVED.includes(pp.ds) || !pp.id) throw new Error('caminho inválido: ' + path);
    let d = clean(data); if (!opts.remote && hooks.beforePut) { try { d = hooks.beforePut(pp.ds, pp.id, d) || d; } catch (e) { console.error('[Custodio] beforePut', e); } }
    const rec = { path, ds: pp.ds, id: pp.id, data: d, t: opts.t || Date.now(), sy: !!opts.remote };
    if (idb) await req('docs', 'readwrite', (s) => s.put(rec));
    recs.set(path, rec); rebuild(pp.ds); schedule(); askPersist();
    if (!opts.remote && hooks.afterPut) { try { hooks.afterPut(Object.assign({}, rec)); } catch (e) { console.error('[Custodio] afterPut', e); } }
    return rec;
  }
  async function delDoc(path, opts) {
    opts = opts || {}; const pp = parsePath(path); if (!pp) return; const old = recs.get(path);
    if (idb) await req('docs', 'readwrite', (s) => s.delete(path));
    recs.delete(path); rebuild(pp.ds); schedule();
    if (old && old.data && old.data.assetId) { try { await delAsset(old.data.assetId); } catch (e) { /* arquivo já não existia */ } }
    if (old && !opts.remote && hooks.afterDel) { try { hooks.afterDel(Object.assign({}, old)); } catch (e) { console.error('[Custodio] afterDel', e); } }
  }
  async function markSynced(path, t) { const r = recs.get(path); if (!r) return; r.sy = true; if (t) r.t = t; if (idb) await req('docs', 'readwrite', (s) => s.put(r)); }
  const allRecs = () => [...recs.values()].map((r) => Object.assign({}, r, { data: clean(r.data) }));
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const dbApi = {
    doc: (p) => ({ set: (d) => putDoc(p, d), delete: () => delDoc(p), get: async () => { const r = recs.get(p); return r ? clean(r.data) : null; } }),
    collection: (p) => ({ add: async (d) => { const id = newId(); await putDoc(p.replace(/\/$/, '') + '/' + id, d); return { id }; } }),
  };

  // ---------- arquivos originais importados
  async function putAsset(file) {
    const id = 'a' + newId(); const rec = { id, name: file.name || 'arquivo', type: file.type || '', size: file.size || 0, blob: file, em: new Date().toISOString() };
    if (idb) await req('assets', 'readwrite', (s) => s.put(rec)); else memAssets.set(id, rec);
    askPersist(); return { id };
  }
  const getAsset = (id) => (idb ? req('assets', 'readonly', (s) => s.get(id)) : Promise.resolve(memAssets.get(id)));
  const delAsset = (id) => (idb ? req('assets', 'readwrite', (s) => s.delete(id)) : Promise.resolve(memAssets.delete(id)));
  const hasAsset = async (id) => !!(await getAsset(id));
  // pequenos valores do aparelho (ex.: a pasta escolhida), na mesma base dos arquivos
  const kvGet = async (k) => { const r = await getAsset('__' + k); return r ? r.v : undefined; };
  const kvSet = (k, v) => (idb ? req('assets', 'readwrite', (s) => s.put({ id: '__' + k, v })) : Promise.resolve(memAssets.set('__' + k, { id: '__' + k, v })));
  document.addEventListener('click', async (ev) => {
    const a = ev.target && ev.target.closest && ev.target.closest('[data-asset]'); if (!a) return; ev.preventDefault();
    const win = window.open('', '_blank'); let rec = null; try { rec = await getAsset(a.dataset.asset); } catch (e) { rec = null; }
    if (!rec) { if (win) win.close(); if (window.CU && CU.say) CU.say('O arquivo original não está guardado neste aparelho.', 'bad'); return; }
    const url = URL.createObjectURL(rec.blob);
    if (win) win.location.href = url; else { const l = document.createElement('a'); l.href = url; l.download = rec.name; document.body.appendChild(l); l.click(); l.remove(); }
    setTimeout(() => URL.revokeObjectURL(url), 120000);
  });

  // ---------- downloads
  const MIME = { pdf: 'application/pdf', json: 'application/json', txt: 'text/plain;charset=utf-8', md: 'text/markdown;charset=utf-8', csv: 'text/csv;charset=utf-8' };
  const dlApi = {
    save: async ({ filename, data }) => {
      const ext = String(filename).split('.').pop().toLowerCase(); const blob = data instanceof Blob ? data : new Blob([data], { type: MIME[ext] || 'application/octet-stream' });
      if (window.CUF && CUF.pronto()) {
        const pasta = /backup/i.test(filename) ? CUF.SUB.bak : CUF.SUB.exp;
        try { await CUF.salvar(pasta, filename, blob); if (window.CU && CU.say) CU.say(`Salvo na pasta ${CUF.nome()} / ${pasta}: ${filename}`, 'ok'); return { status: 'saved', pasta }; } catch (e) { console.warn('[Custodio] pasta indisponível, usando download:', e); }
      }
      const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = filename; a.rel = 'noopener';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 120000); return { status: 'saved' };
    },
  };
  window.claude = { use: async (n) => (n === 'db' ? dbApi : n === 'user' ? { id: async () => 'local' } : n === 'downloads' ? dlApi : n === 'assets' ? { upload: putAsset } : null) };

  // ---------- cópia de segurança, restauração e pacote de soluções
  const stamp = (d) => String((d && (d.criadoEm || d.em)) || '');
  async function importData(obj) {
    if (!obj || typeof obj !== 'object' || (obj.app && obj.app !== 'Custodio')) throw new Error('Este arquivo não é do Custodio.');
    const pacote = obj.tipo === 'pacote-solucoes'; const dss = pacote ? ['solucoes'] : SAVED.filter((k) => Array.isArray(obj[k]));
    if (!dss.length || (pacote && !Array.isArray(obj.solucoes))) throw new Error('O arquivo não tem soluções nem dados do Custodio.');
    const n = { novos: 0, atualizados: 0, iguais: 0, porTipo: {} };
    for (const ds of dss) {
      for (const row of obj[ds] || []) {
        if (!row || typeof row !== 'object' || !row.id) continue; const { id, ...data } = row;
        if (ds === 'importados' && data.assetId && !(await hasAsset(data.assetId))) delete data.assetId;
        if (pacote && obj.enviadoPor && !data.enviadoPor) data.enviadoPor = obj.enviadoPor;
        const path = PATH[ds] + id, old = recs.get(path);
        if (old && JSON.stringify(old.data) === JSON.stringify(data)) { n.iguais++; continue; }
        if (old && stamp(old.data) > stamp(data)) { n.iguais++; continue; }
        await putDoc(path, data); old ? n.atualizados++ : n.novos++; n.porTipo[ds] = (n.porTipo[ds] || 0) + 1;
      }
    }
    return n;
  }
  const rows = (ds) => (D[ds] && Array.isArray(D[ds].data) ? D[ds].data.map((r) => Object.assign({}, r)) : []);
  const exportAll = () => { const o = { app: 'Custodio', tipo: 'backup', versao: 1, exportadoEm: new Date().toISOString() }; SAVED.forEach((k) => { o[k] = rows(k); }); return o; };
  const exportPacote = (nome) => ({ app: 'Custodio', tipo: 'pacote-solucoes', versao: 1, enviadoPor: nome || '', exportadoEm: new Date().toISOString(), solucoes: rows('solucoes').map((r) => (nome && !r.enviadoPor ? Object.assign(r, { enviadoPor: nome }) : r)) });

  // ---------- partida
  let readyRes; const ready = new Promise((r) => { readyRes = r; });
  async function start() {
    started = true; all();
    idb = await openDB(); volatile = !idb;
    if (idb) { try { const xs = await req('docs', 'readonly', (s) => s.getAll()); (xs || []).forEach((r) => { if (!r.t) r.t = Date.parse((r.data && (r.data.em || r.data.criadoEm)) || '') || 1; recs.set(r.path, r); }); } catch (e) { console.error('[Custodio] leitura do banco local:', e); } }
    SAVED.forEach(rebuild); all();
    await Promise.all(Object.entries(STATIC).map(async ([k, u]) => {
      try { const r = await fetch(u); if (!r.ok) throw new Error('HTTP ' + r.status); D[k] = { status: 'ok', data: await r.json() }; } catch (e) { D[k] = { status: 'error', data: [], message: String(e.message || e) }; console.error('[Custodio] ' + u, e); }
    }));
    all(); readyRes();
    if (volatile && window.CU && CU.say) CU.say('Este navegador não deixou o Custodio guardar dados (janela anônima?). O que você fizer some ao fechar.', 'bad');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else setTimeout(start, 0);

  window.CUR = { ready, importData, exportAll, exportPacote, rows, isVolatile: () => volatile, download: dlApi.save, hooks, PATH, putDoc, delDoc, markSynced, allRecs, parsePath, redraw: schedule, kvGet, kvSet };
})();
