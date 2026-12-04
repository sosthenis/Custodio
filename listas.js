/* Custodio · listas.js — listas de exercícios da turma.
   Um colega importa exercícios (aba Importar) e toca em "Compartilhar com a turma": a lista aparece para todos
   com o nome dele e a data ("Maria Souza – 28/11/2026"), numerada depois da LISTA 1 e da LISTA COMPLEMENTAR.
   Ficam no Firestore da turma (coleção listas); uma cópia fica no aparelho para abrir sem internet.
   As questões não vêm resolvidas: cada pessoa resolve quando quiser (calculadora ou LLM). */
(function () {
  'use strict';
  const CU = window.CU, esc = CU.esc, FB = window.FB, CFG = window.CUSTODIO_CLOUD || {};
  const KEY = 'custodio-listas-cache', KEY_ENV = 'custodio-listas-enviadas';
  const L = { xs: [], on: false, unsub: null, erro: null, pronto: false };
  const lget = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const lset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* cheio */ } };
  L.xs = lget(KEY, []); if (!Array.isArray(L.xs)) L.xs = [];
  const st = () => (window.CUC && CUC.state) || {};
  const T = () => `custodio/${CFG.turma}`;
  const iso = () => new Date().toISOString();

  // nomes fixos das duas primeiras listas (as da disciplina)
  CU.NOME_LISTA = { lista: 'LISTA 1 – Exercícios Professores', comp: 'LISTA COMPLEMENTAR' };

  // listas da turma em ordem de chegada; nome repetido no mesmo dia ganha "(2)"
  function listas() {
    const conta = {};
    return L.xs.slice().sort((a, b) => String(a.em).localeCompare(String(b.em))).map((x, i) => {
      const base = String(x.titulo || ((x.autorNome || 'Colega') + ' – ' + (x.data || ''))).trim(); conta[base] = (conta[base] || 0) + 1;
      return Object.assign({}, x, { num: i + 3, nome: conta[base] > 1 ? `${base} (${conta[base]})` : base, itens: Array.isArray(x.itens) ? x.itens : [] });
    });
  }
  const get = (id) => listas().find((x) => x.id === id) || null;

  // ---------- Firestore (só para membros aprovados)
  function ligar() {
    if (L.on || !FB || !window.CUC || typeof CUC.db !== 'function' || !CUC.db()) return; L.on = true;
    L.unsub = FB.onSnapshot(FB.collection(CUC.db(), T() + '/listas'), (snap) => {
      const xs = []; snap.forEach((d) => xs.push(Object.assign({ id: d.id }, d.data())));
      L.xs = xs; L.pronto = true; L.erro = null; lset(KEY, xs); avisar(); redesenhar();
    }, (e) => { L.erro = e; L.pronto = true; console.warn('[Custodio] listas da turma:', e); redesenhar(); });
  }
  function desligar() { if (L.unsub) L.unsub(); L.unsub = null; L.on = false; }
  if (window.CUC && CUC.onChange) CUC.onChange((s) => { if (s.status === 'sync' && s.member) ligar(); else if (L.on) desligar(); redesenhar(); });

  // aviso de lista nova de colega (ícone do Custodio)
  function avisar() {
    const s = st(); if (!window.CUN || !s.user) return;
    const k = 'custodio-listas-visto-' + s.user.uid; const base = lget(k, ''); let max = base || '';
    L.xs.forEach((x) => { if (x.em > max) max = x.em; if (base && x.em > base && x.autorUid !== s.user.uid) CUN.add({ id: 'lista:' + x.id, tipo: 'lista', titulo: (x.autorNome || 'Um colega') + ' compartilhou uma lista de exercícios', texto: x.titulo || '', tab: 'exercicios' }); });
    lset(k, max || iso());
  }
  function redesenhar() { ['hero', 'ex-rail', 'ex-contrib', 'imp-itens'].forEach((k) => { try { dash.draw(k); } catch (e) { /* */ } }); }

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
    const its = (o.itens || []).slice(0, 40).map((it) => ({ titulo: String(it.titulo || '').slice(0, 160), texto: String(it.texto || '').slice(0, 8000) })).filter((it) => it.texto.trim());
    if (!its.length) return { ok: false, msg: 'Não há questões para compartilhar.' };
    const nome = (CUC.nome() || 'Colega').trim().slice(0, 120), data = CU.hoje();
    const d = { titulo: `${nome} – ${data}`, autorUid: st().user.uid, autorNome: nome, em: iso(), data, origem: String(o.origem || '').slice(0, 200), n: its.length, itens: its };
    const id = CU.newId();
    try {
      await FB.setDoc(FB.doc(CUC.db(), `${T()}/listas/${id}`), d);
      if (o.importId) { const e = enviadas(); e[o.importId] = id; lset(KEY_ENV, e); }
      if (window.CUA) CUA.evento('lista', d.titulo, nome);
      return { ok: true, id, titulo: d.titulo };
    } catch (e) {
      const c = String(e && e.code || '').replace(/^firestore\//, '');
      return { ok: false, msg: c === 'permission-denied' ? 'O Firebase recusou a gravação. O administrador precisa publicar as regras novas da coleção "listas" (arquivo firebase/firestore-custodio.rules).' : 'Não consegui compartilhar: ' + (e && (e.message || e.code) || e) };
    }
  }
  async function excluir(id) {
    try { await FB.deleteDoc(FB.doc(CUC.db(), `${T()}/listas/${id}`)); return { ok: true }; } catch (e) { return { ok: false, msg: 'Não consegui excluir: ' + (e && (e.code || e.message) || e) }; }
  }
  const podeExcluir = (x) => { const s = st(); return !!(L.on && s.user && (s.admin || x.autorUid === s.user.uid)); };

  // ---------- abrir uma lista da turma na aba Exercícios
  function mostrarModo() {
    const on = !!CU.state.contrib, ex = document.querySelector('#exercicios .cu-ex'), tb = document.querySelector('#exercicios .cu-toolbar'), c = document.querySelector('[data-draw="ex-contrib"]');
    if (ex) ex.hidden = on; if (tb) tb.hidden = on; if (c) c.hidden = !on;
  }
  function abrir(id) { CU.state.contrib = id; CU.openTab('exercicios'); mostrarModo(); dash.draw('ex-contrib'); const s = document.getElementById('exercicios'); if (s && s.scrollIntoView) s.scrollIntoView({ block: 'start' }); }
  function fechar() { if (!CU.state.contrib) return; CU.state.contrib = null; mostrarModo(); }
  CU.state.contrib = null;
  const goEx0 = CU.goEx; CU.goEx = (code) => { fechar(); goEx0(code); };

  // seletor de listas (1, 2, 3…) usado na aba Exercícios
  CU.seletorListas = (atual) => {
    const nL = CU.parse('lista').rows.length, nC = CU.parse('complementares').rows.length;
    const bt = (attr, nome, n, on) => `<button type="button" class="${on ? 'on' : ''}" ${attr} aria-pressed="${on}"><span>${esc(nome)}</span>${n ? `<span class="n">${n} ${n > 1 ? 'questões' : 'questão'}</span>` : ''}</button>`;
    return `<div class="cu-serie" role="group" aria-label="Qual lista de exercícios">${bt('data-serie="lista"', '1. ' + CU.NOME_LISTA.lista, nL, atual === 'lista')}${bt('data-serie="comp"', '2. ' + CU.NOME_LISTA.comp, nC, atual === 'comp')}${listas().map((x) => bt(`data-turma="${esc(x.id)}"`, x.num + '. ' + x.nome, x.n || x.itens.length, atual === x.id)).join('')}</div>`;
  };
  CU.ligarSeletor = (el) => {
    el.querySelectorAll('[data-turma]').forEach((b) => (b.onclick = () => abrir(b.dataset.turma)));
    if (CU.state.contrib) el.querySelectorAll('[data-serie]').forEach((b) => (b.onclick = () => { const sr = b.dataset.serie; CU.goEx(CU.state.exLast[sr] || (sr === 'comp' ? 'C-I.1' : 'I.1')); }));
  };

  dash.draw('ex-contrib', (el) => {
    if (!CU.state.contrib) { el.replaceChildren(); return; }
    const x = get(CU.state.contrib);
    let h = CU.seletorListas(CU.state.contrib);
    if (!x) { h += '<div class="cu-card cu-pad"><p>Esta lista não está mais disponível: pode ter sido excluída por quem enviou. Escolha outra acima.</p></div>'; el.innerHTML = h; CU.ligarSeletor(el); return; }
    const sug = (t) => { try { return CU.classificar(t).slice(0, 3).map((z) => z.id); } catch (e) { return []; } };
    h += `<div class="cu-card cu-pad cx-turma"><div class="cu-crumb">Lista da turma · enviada por ${esc(x.autorNome || 'colega')} em ${esc(x.data || CU.when(x.em))}${x.origem ? ' · de ' + esc(x.origem) : ''}</div>
      <h2 class="cu-h2">${x.num}. ${esc(x.nome)}</h2>
      <p class="cu-foot">${x.itens.length} ${x.itens.length > 1 ? 'questões' : 'questão'} como vieram do material que o colega importou. Não há resolução pronta: toque em Resolver quando quiser. O que você salvar vai para Soluções, com o seu nome.</p>
      ${podeExcluir(x) ? '<div class="cu-row"><button type="button" class="cu-btn cu-danger cu-sm" data-excluir>Excluir esta lista da turma</button></div>' : ''}
      ${x.itens.map((it, k) => { const sg = sug(it.texto); return `<div class="cu-imp-it" data-it="${k}"><div class="cu-row"><b>${esc(it.titulo || 'Questão ' + (k + 1))}</b>${sg.length ? sg.map((s, j) => `<span class="cu-chip ${j ? '' : 'ok'}">${esc(CU.SOLVERS[s].nome)}</span>`).join('') : '<span class="cu-chip warn">tema não reconhecido</span>'}</div><div class="cu-imp-txt">${esc(it.texto)}</div><div class="cu-row" data-acoes><button type="button" class="cu-btn" data-resolver>Resolver com calculadora</button><button type="button" class="cu-btn cu-ghost" data-llm>Resolver com LLM</button></div><div data-sv></div></div>`; }).join('')}</div>`;
    el.innerHTML = h; CU.ligarSeletor(el);
    const del = el.querySelector('[data-excluir]');
    if (del) del.onclick = async () => { if (del.dataset.sure !== '1') { del.dataset.sure = '1'; del.textContent = 'Confirmar: excluir para todos'; return; } del.disabled = true; const r = await excluir(x.id); if (r.ok) { CU.say('Lista excluída da turma.', 'ok'); CU.goEx(CU.state.exLast.lista || 'I.1'); } else { del.disabled = false; CU.say(r.msg, 'bad'); } };
    el.querySelectorAll('[data-it]').forEach((box) => { const k = +box.dataset.it, it = x.itens[k];
      const llm = () => { CU.state.turmaAberta = { id: x.id, nome: x.num + '. ' + x.nome, itens: x.itens }; CU.levarLLM('turma:' + x.id + '|' + k, 'resolver'); };
      box.querySelector('[data-llm]').onclick = llm;
      box.querySelector('[data-resolver]').onclick = () => {
        box.querySelector('[data-acoes]').hidden = true;
        CU.solverUI(box.querySelector('[data-sv]'), { solver: sug(it.texto)[0] || '', texto: it.texto, titulo: `${x.nome} – ${it.titulo || 'Questão ' + (k + 1)}`, origem: 'importado', importId: x.id, llm });
      };
    });
  });
  const tabEx = () => { if (CU.state.tab === 'exercicios') mostrarModo(); };
  const open0 = CU.openTab; CU.openTab = (id) => { open0(id); tabEx(); };

  window.CUL = { listas, get, abrir, fechar, compartilhar, excluir, podeCompartilhar, motivoNao, enviadas, estado: L };
})();
