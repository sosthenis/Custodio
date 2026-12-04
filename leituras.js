/* Custodio · leituras.js — documentos de teoria da turma.
   Quem importa um texto como teoria (artigo, capítulo, resumo) pode tocar em "Compartilhar com a turma":
   o documento aparece para todos na aba Teoria, em "Documentos da turma", com o nome de quem enviou e a data.
   Vai só o texto extraído (o arquivo original fica no aparelho de quem importou).
   Ficam no Firestore da turma (coleção leituras); uma cópia fica no aparelho para abrir sem internet. */
(function () {
  'use strict';
  const CU = window.CU, esc = CU.esc, FB = window.FB, CFG = window.CUSTODIO_CLOUD || {};
  const KEY = 'custodio-leituras-cache', KEY_ENV = 'custodio-leituras-enviadas';
  const MAX_TXT = 200000, MAX_CACHE = 600000; // caracteres: por documento / na cópia local
  const L = { xs: [], on: false, unsub: null, erro: null, pronto: false };
  const lget = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const lset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  L.xs = lget(KEY, []); if (!Array.isArray(L.xs)) L.xs = [];
  const st = () => (window.CUC && CUC.state) || {};
  const T = () => `custodio/${CFG.turma}`;
  const iso = () => new Date().toISOString();
  const PFX = 'turma:'; // na aba Teoria, CU.state.teoDoc = 'turma:<id>' abre um documento da turma

  const lista = () => L.xs.slice().sort((a, b) => String(b.em || '').localeCompare(String(a.em || '')));
  const get = (id) => L.xs.find((x) => x.id === id) || null;

  // cópia local: os mais novos guardam o texto (até ~600 mil caracteres no total); os demais, só o título
  function guardar(xs) {
    let tot = 0;
    const c = xs.slice().sort((a, b) => String(b.em || '').localeCompare(String(a.em || ''))).map((x) => {
      const n = String(x.texto || '').length; if (n && tot + n <= MAX_CACHE) { tot += n; return x; }
      const y = Object.assign({}, x); delete y.texto; y.semTexto = true; return y;
    });
    if (!lset(KEY, c)) lset(KEY, c.map((x) => { const y = Object.assign({}, x); delete y.texto; y.semTexto = true; return y; }));
  }

  // ---------- Firestore (só para membros aprovados)
  function ligar() {
    if (L.on || !FB || !window.CUC || typeof CUC.db !== 'function' || !CUC.db()) return; L.on = true;
    L.unsub = FB.onSnapshot(FB.collection(CUC.db(), T() + '/leituras'), (snap) => {
      const xs = []; snap.forEach((d) => xs.push(Object.assign({ id: d.id }, d.data())));
      L.xs = xs; L.pronto = true; L.erro = null; guardar(xs); avisar(); redesenhar();
    }, (e) => { L.erro = e; L.pronto = true; console.warn('[Custodio] documentos da turma:', e); redesenhar(); });
  }
  function desligar() { if (L.unsub) L.unsub(); L.unsub = null; L.on = false; }
  if (window.CUC && CUC.onChange) CUC.onChange((s) => { if (s.status === 'sync' && s.member) ligar(); else if (L.on) desligar(); redesenhar(); });

  // aviso de documento novo de colega (ícone do Custodio)
  function avisar() {
    const s = st(); if (!window.CUN || !s.user) return;
    const k = 'custodio-leituras-visto-' + s.user.uid; const base = lget(k, ''); let max = base || '';
    L.xs.forEach((x) => { if (x.em > max) max = x.em; if (base && x.em > base && x.autorUid !== s.user.uid) CUN.add({ id: 'leitura:' + x.id, tipo: 'leitura', titulo: (x.autorNome || 'Um colega') + ' compartilhou um documento de teoria', texto: x.titulo || '', tab: 'teoria' }); });
    lset(k, max || iso());
  }
  const caixas = new Set(); // botões de compartilhar à vista (repintam quando a conta ou a lista muda)
  function redesenhar() {
    ['teo-list', 'teo-view', 'llm-contexto'].forEach((k) => { try { dash.draw(k); } catch (e) { /* */ } });
    caixas.forEach((c) => { if (!c.el.isConnected) caixas.delete(c); else c.pinta(); });
  }

  // ---------- compartilhar e excluir
  const podeCompartilhar = () => { const s = st(); return !!(s.user && s.member && L.on); };
  function motivoNao() {
    const s = st();
    if (!window.CUC || typeof CUC.db !== 'function') return 'A conta da turma não está ativa neste aparelho.';
    if (!s.user) return 'Entre na conta da turma (Início → Turma e sincronização) para compartilhar.';
    if (s.status === 'verificar') return 'Falta confirmar o seu e-mail: abra o link que o Custodio enviou (veja também o spam) e toque em "Já confirmei" em Início → Turma e sincronização. Só depois disso o pedido de acesso chega ao administrador.';
    if (s.status === 'checando') return 'Verificando o seu acesso à turma…';
    if (!s.member) return 'Seu pedido de acesso está esperando a aprovação do administrador da turma.';
    return 'Sem conexão com a turma agora. Tente de novo em instantes.';
  }
  const enviadas = () => lget(KEY_ENV, {});
  async function compartilhar(o) {
    if (!podeCompartilhar()) return { ok: false, msg: motivoNao() };
    const texto = String(o.texto || '').slice(0, MAX_TXT);
    if (!texto.trim()) return { ok: false, msg: 'O documento não tem texto para compartilhar.' };
    const nome = (CUC.nome() || 'Colega').trim().slice(0, 120), pg = parseInt(o.paginas, 10);
    const d = { titulo: String(o.titulo || 'Documento').trim().slice(0, 200) || 'Documento', autorUid: st().user.uid, autorNome: nome, em: iso(), data: CU.hoje(),
      formato: String(o.formato || '').slice(0, 12), paginas: pg > 0 ? pg : 0, texto };
    const id = CU.newId();
    try {
      await FB.setDoc(FB.doc(CUC.db(), `${T()}/leituras/${id}`), d);
      if (o.importId) { const e = enviadas(); e[o.importId] = id; lset(KEY_ENV, e); }
      if (window.CUA && CUA.evento) CUA.evento('leitura', d.titulo, nome);
      return { ok: true, id, titulo: d.titulo, cortado: String(o.texto || '').length > MAX_TXT };
    } catch (e) {
      const c = String(e && e.code || '').replace(/^firestore\//, '');
      return { ok: false, msg: c === 'permission-denied' ? 'O Firebase recusou a gravação. O administrador precisa publicar as regras novas da coleção "leituras" (arquivo firebase/firestore-custodio.rules).' : 'Não consegui compartilhar: ' + (e && (e.message || e.code) || e) };
    }
  }
  async function excluir(id) {
    try { await FB.deleteDoc(FB.doc(CUC.db(), `${T()}/leituras/${id}`)); return { ok: true }; } catch (e) { return { ok: false, msg: 'Não consegui excluir: ' + (e && (e.code || e.message) || e) }; }
  }
  const podeExcluir = (x) => { const s = st(); return !!(L.on && s.user && (s.admin || x.autorUid === s.user.uid)); };

  // ---------- botão "Compartilhar com a turma" (Importar e documento importado na aba Teoria)
  function botao(el, row) {
    if (!el || !row) return;
    const c = { el, pinta: null };
    c.pinta = () => {
      const lid = enviadas()[row.id], ja = lid && get(lid);
      if (lid && (ja || !L.pronto)) {
        el.innerHTML = `<div class="cu-row"><span class="cu-chip ok">na turma</span><span class="cu-foot">Compartilhado em <b>Documentos da turma</b>${ja && ja.data ? ' em ' + esc(ja.data) : ''}.</span>${ja ? '<button type="button" class="cu-btn cu-ghost cu-sm" data-ver>Ver como a turma vê</button>' : ''}</div>`;
        const v = el.querySelector('[data-ver]'); if (v) v.onclick = () => abrir(lid); return;
      }
      if (!podeCompartilhar()) { el.innerHTML = `<p class="cu-foot">Compartilhar com a turma: ${esc(motivoNao())}</p>`; return; }
      const nome = (window.CUC && CUC.nome()) || 'seu nome';
      el.innerHTML = `<div class="cu-row"><button type="button" class="cu-btn" data-compart>Compartilhar com a turma</button><span class="cu-foot">Aparece para todos na aba Teoria, em <b>Documentos da turma</b>, enviado por <b>${esc(nome)}</b> em ${esc(CU.hoje())}. Vai só o texto; o arquivo original fica neste aparelho.</span></div>`;
      const b = el.querySelector('[data-compart]');
      b.onclick = async () => {
        if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Confirmar: compartilhar com a turma'; return; }
        b.disabled = true; b.textContent = 'Compartilhando…';
        const r = await compartilhar({ importId: row.id, titulo: row.titulo, texto: row.texto, formato: row.formato, paginas: row.paginas });
        if (r.ok) { CU.say(`"${r.titulo}" está na aba Teoria da turma, em Documentos da turma.${r.cortado ? ' O texto era muito longo: foi só o início (200 mil caracteres).' : ''}`, 'ok'); setTimeout(c.pinta, 400); }
        else { CU.say(r.msg, 'bad'); b.disabled = false; b.dataset.sure = ''; b.textContent = 'Compartilhar com a turma'; }
      };
    };
    caixas.add(c); c.pinta();
  }

  // ---------- aba Teoria: grupo "Documentos da turma" e leitura de um documento
  function abrir(id) { if (CU.abrirDocTeoria) CU.abrirDocTeoria(PFX + id); }
  function grupo(hit, terms, raw, mark, snippet) {
    const xs = lista().filter((x) => !terms.length || hit((x.titulo || '') + ' ' + (x.texto || '')));
    if (!xs.length) return '';
    const novo = (x) => Date.now() - (Date.parse(x.em || '') || 0) < 864e5;
    return `<div class="cu-grp">Documentos da turma (${xs.length})</div>` + xs.map((x) => `<button type="button" class="cu-li ${CU.state.teoDoc === PFX + x.id ? 'on' : ''}" data-tdoc="${esc(x.id)}"><span class="t">${terms.length ? mark(x.titulo || '', raw) : esc(x.titulo)}</span><span class="s">por ${esc(x.autorNome || 'colega')} · ${esc(x.data || CU.when(x.em))}${x.formato ? ' · ' + esc(String(x.formato).toUpperCase()) : ''}${novo(x) ? ' · <b>novo</b>' : ''}</span>${terms.length && x.texto ? `<span class="cu-snip">${mark(snippet(x.texto, terms), raw)}</span>` : ''}</button>`).join('');
  }
  function ligarLista(el) {
    el.querySelectorAll('[data-tdoc]').forEach((b) => (b.onclick = () => { CU.state.teoDoc = PFX + b.dataset.tdoc; dash.draw('teo-view'); dash.draw('teo-list'); }));
  }
  const ehTurma = (doc) => typeof doc === 'string' && doc.startsWith(PFX);
  function ver(el, doc) {
    const id = doc.slice(PFX.length), x = get(id);
    if (!x) { el.innerHTML = `<div class="cu-card cu-pad"><p class="cu-foot">${L.on && !L.pronto ? 'Carregando os documentos da turma…' : 'Este documento da turma não está disponível agora: pode ter sido excluído por quem enviou. Escolha outro na lista.'}</p></div>`; return; }
    el.innerHTML = `<div class="cu-card cu-pad"><div class="cu-crumb">Documento da turma · enviado por ${esc(x.autorNome || 'colega')} em ${esc(x.data || CU.when(x.em))}${x.formato ? ' · ' + esc(String(x.formato).toUpperCase()) : ''}${x.paginas ? ' · ' + esc(x.paginas) + ' p.' : ''}</div><h2 class="cu-h2">${esc(x.titulo)}</h2>
      <div class="cu-row">${x.texto ? '<button type="button" class="cu-btn cu-ghost" data-llm>Pedir explicação a uma LLM</button><button type="button" class="cu-btn cu-ghost" data-pdf>Exportar texto em PDF</button>' : ''}${podeExcluir(x) ? '<button type="button" class="cu-btn cu-danger cu-sm" data-excluir>Excluir da turma</button>' : ''}</div>
      ${x.texto ? `<div class="cu-teo-text cu-mt">${esc(x.texto)}</div>` : '<p class="cu-foot cu-mt">O texto deste documento abre quando houver internet e você estiver na conta da turma.</p>'}</div>`;
    const l = el.querySelector('[data-llm]'); if (l) l.onclick = () => CU.levarLLM('leit:' + x.id, 'explicar');
    const p = el.querySelector('[data-pdf]'); if (p) p.onclick = () => { const pdf = new CU.PDF(x.titulo); pdf.h1(x.titulo); pdf.text(`Documento da turma, enviado por ${x.autorNome || 'colega'} em ${x.data || ''}.`); pdf.text(x.texto || ''); CU.download('Custodio_teoria_turma.pdf', pdf.bytes()); };
    const del = el.querySelector('[data-excluir]');
    if (del) del.onclick = async () => { if (del.dataset.sure !== '1') { del.dataset.sure = '1'; del.textContent = 'Confirmar: excluir para todos'; return; } del.disabled = true; const r = await excluir(x.id); if (r.ok) { CU.say('Documento excluído da turma.', 'ok'); CU.state.teoDoc = null; dash.draw('teo-view'); dash.draw('teo-list'); } else { del.disabled = false; CU.say(r.msg, 'bad'); } };
  }

  window.CUT = { lista, get, abrir, compartilhar, excluir, podeCompartilhar, motivoNao, enviadas, botao, grupo, ligarLista, ehTurma, ver, estado: L };
})();
