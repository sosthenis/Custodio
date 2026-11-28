/* Custodio · mural.js — área dos professores (mural com avisos, notícias, exercícios extras e leituras) e tira-dúvidas.
   Professores são membros que o administrador marca com o papel "professor". Tudo fica no Firestore da turma. */
(function () {
  'use strict';
  const CU = window.CU, esc = CU.esc, FB = window.FB, CFG = window.CUSTODIO_CLOUD || {};
  if (!window.CUC || !FB) return;
  const TIPOS = { aviso: 'Aviso', noticia: 'Notícia', exercicio: 'Exercício extra', leitura: 'Leitura' };
  const TEMAS = [['geral', 'Geral'], ['1', '1. Introdução'], ['2', '2. Métodos de custeamento'], ['3', '3. Preço de venda'], ['4', '4. Custo/volume/lucro'], ['5', '5. Decisões especiais'], ['6', '6. Contabilidade divisional'], ['7', '7. Custo padrão'], ['8', '8. Gestão estratégica'], ['artigo', 'Artigo']];
  const MODELOS = {
    aviso: ['Aviso de aula', 'Na próxima aula vamos tratar de…\nTragam…'],
    exercicio: ['Exercício extra', 'Enunciado:\n\nDados:\n\nPede-se:\na)\nb)'],
    leitura: ['Leitura da semana', 'Texto recomendado:\nPor que ler:\nLink:'],
  };
  const M = { posts: [], duvidas: [], on: false, unsub: [], filtro: 'abertas', prontoPosts: false, prontoDuv: false };
  const S = CUC.state;
  const T = () => `custodio/${CFG.turma}`;
  const iso = () => new Date().toISOString();
  const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const souProf = () => !!(S.professor || S.admin);
  const primeiro = (n) => String(n || '').split(' ')[0];
  const texto = (t) => esc(t).replace(/https?:\/\/[^\s<]+/g, (u) => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`).replace(/\n/g, '<br>');
  const lget = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lset = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* */ } };

  // ---------- assinatura no Firestore (só para membros aprovados)
  function ligar() {
    if (M.on) return; const db = CUC.db(); if (!db) return; M.on = true;
    M.unsub.push(FB.onSnapshot(FB.collection(db, T() + '/mural'), (snap) => { const xs = []; snap.forEach((d) => xs.push(Object.assign({ id: d.id }, d.data()))); M.posts = xs; M.prontoPosts = true; avisar(); desenhar(); }, erro));
    M.unsub.push(FB.onSnapshot(FB.collection(db, T() + '/duvidas'), (snap) => { const xs = []; snap.forEach((d) => xs.push(Object.assign({ id: d.id }, d.data()))); M.duvidas = xs; M.prontoDuv = true; avisar(); desenhar(); }, erro));
  }
  function desligar() { M.unsub.forEach((f) => f()); M.unsub = []; M.on = false; M.posts = []; M.duvidas = []; M.prontoPosts = M.prontoDuv = false; }
  function erro(e) { console.warn('[Custodio] mural:', e); CU.say('Não consegui ler o mural agora.', 'bad'); }
  CUC.onChange((st) => { if (st.status === 'sync' && st.member) ligar(); else if (M.on) desligar(); desenhar(); });
  // não redesenha um cartão enquanto alguém digita nele (a chegada de dados apagaria o texto)
  const digitando = (k) => { const a = document.activeElement, el = document.querySelector(`[data-draw="${k}"]`); return !!(a && el && el.contains(a) && /TEXTAREA|INPUT/.test(a.tagName) && a.value); };
  const pendentes = new Set();
  const desenhar = () => ['mural', 'mural-prof', 'mural-quem', 'duvidas'].forEach((k) => { if (digitando(k)) { pendentes.add(k); return; } try { dash.draw(k); } catch (e) { /* */ } });
  document.addEventListener('focusout', () => setTimeout(() => { pendentes.forEach((k) => { if (!digitando(k)) { pendentes.delete(k); dash.draw(k); } }); }, 50));

  // ---------- novidades: posts novos, dúvidas novas (professores) e respostas às minhas dúvidas
  function avisar() {
    if (!window.CUN || !S.user || !M.prontoPosts || !M.prontoDuv) return; const uid = S.user.uid;
    const k = 'custodio-mural-visto-' + uid; const base = lget(k); let max = base || '';
    M.posts.forEach((p) => { if (p.em > max) max = p.em; if (base && p.em > base && p.autorUid !== uid) CUN.add({ id: 'mural:' + p.id, tipo: 'mural', titulo: `${TIPOS[p.tipo] || 'Mural'}: ${p.titulo}`, texto: (p.autorNome ? 'por ' + p.autorNome : ''), tab: 'mural' }); });
    M.duvidas.forEach((d) => {
      if (d.em > max) max = d.em; if (d.respondidaEm && d.respondidaEm > max) max = d.respondidaEm;
      if (!base) return;
      if (souProf() && d.em > base && d.autorUid !== uid) CUN.add({ id: 'duv:' + d.id, tipo: 'duvida', titulo: 'Nova dúvida de ' + primeiro(d.autorNome), texto: String(d.pergunta || '').slice(0, 90), tab: 'mural' });
      if (d.respondidaEm && d.respondidaEm > base && (d.autorUid === uid || (d.apoios || []).includes(uid)) && d.respondidaUid !== uid) CUN.add({ id: 'resp:' + d.id, tipo: 'resposta', titulo: d.status === 'em-aula' ? 'Sua dúvida vai ser tratada em aula' : 'Sua dúvida foi respondida', texto: String(d.pergunta || '').slice(0, 90), tab: 'mural' });
    });
    lset(k, max || iso());
  }

  // ---------- escrita
  async function gravar(col, id, data) { await FB.setDoc(FB.doc(CUC.db(), `${T()}/${col}/${id}`), data); }
  async function publicar(f) {
    const d = { tipo: f.tipo, titulo: f.titulo.trim().slice(0, 160), texto: f.texto.trim().slice(0, 6000), autorUid: S.user.uid, autorNome: CUC.nome(), em: iso(), fixado: !!f.fixado };
    if (!d.titulo || !d.texto) { CU.say('Preencha título e texto.', 'bad'); return false; }
    try { await gravar('mural', novoId(), d); if (window.CUA) CUA.evento('mural', d.titulo, d.autorNome); CU.say('Publicado no mural.', 'ok'); return true; } catch (e) { CU.say('Não consegui publicar: ' + (e.code || e.message), 'bad'); return false; }
  }
  async function perguntar(tema, pergunta) {
    pergunta = pergunta.trim().slice(0, 1200); if (pergunta.length < 10) { CU.say('Escreva a dúvida com um pouco mais de detalhe.', 'bad'); return false; }
    const abertas = M.duvidas.filter((d) => d.autorUid === S.user.uid && d.status === 'aberta').length;
    if (abertas >= 3) { CU.say('Você já tem 3 dúvidas esperando resposta. Espere uma ser respondida ou apoie as dos colegas.', 'bad'); return false; }
    try { await gravar('duvidas', novoId(), { pergunta, tema, autorUid: S.user.uid, autorNome: CUC.nome(), em: iso(), apoios: [], status: 'aberta' }); CU.say('Dúvida enviada aos professores.', 'ok'); return true; } catch (e) { CU.say('Não consegui enviar: ' + (e.code || e.message), 'bad'); return false; }
  }
  async function apoiar(d) {
    const uid = S.user.uid; const ap = (d.apoios || []).slice(); const i = ap.indexOf(uid); if (i >= 0) ap.splice(i, 1); else ap.push(uid);
    const dados = Object.assign({}, d, { apoios: ap }); delete dados.id;
    try { await gravar('duvidas', d.id, dados); } catch (e) { CU.say('Não consegui registrar o apoio.', 'bad'); }
  }
  async function responder(d, resposta, status) {
    resposta = String(resposta || '').trim(); if (status === 'respondida' && resposta.length < 2) { CU.say('Escreva a resposta.', 'bad'); return; }
    const dados = Object.assign({}, d, { resposta: resposta || 'Vamos tratar desta dúvida em aula.', respondidaPor: CUC.nome(), respondidaUid: S.user.uid, respondidaEm: iso(), status }); delete dados.id;
    try { await gravar('duvidas', d.id, dados); if (window.CUA) CUA.evento('resposta', String(d.pergunta || '').slice(0, 80), CUC.nome()); CU.say('Resposta publicada.', 'ok'); } catch (e) { CU.say('Não consegui responder: ' + (e.code || e.message), 'bad'); }
  }
  async function apagar(col, id) { try { await FB.deleteDoc(FB.doc(CUC.db(), `${T()}/${col}/${id}`)); } catch (e) { CU.say('Não consegui apagar.', 'bad'); } }
  async function fixar(p) { const dados = Object.assign({}, p, { fixado: !p.fixado, editadoEm: iso() }); delete dados.id; try { await gravar('mural', p.id, dados); } catch (e) { CU.say('Não consegui fixar.', 'bad'); } }

  // ---------- telas
  const fora = () => !S.user ? '<p>Entre na conta da turma (Início → Turma e sincronização) para ver o mural e o tira-dúvidas.</p>' : S.status === 'pendente' ? '<p>Seu acesso ainda espera aprovação do administrador. Assim que for aprovado, o mural e o tira-dúvidas aparecem aqui.</p>' : '<p>Carregando…</p>';
  dash.draw('mural-quem', (el) => { el.textContent = S.admin ? 'você é administrador: pode publicar' : S.professor ? 'você é professor(a): pode publicar' : ''; });
  dash.draw('mural-prof', (el) => {
    if (!M.on || !souProf()) { el.innerHTML = ''; return; }
    const esperando = M.duvidas.filter((d) => d.status === 'aberta').sort((a, b) => (b.apoios || []).length - (a.apoios || []).length);
    const minhas = M.posts.filter((p) => p.autorUid === S.user.uid).sort((a, b) => String(b.em).localeCompare(String(a.em)));
    el.innerHTML = `<div class="cx-prof">
      <div class="cx-kpis"><div><b>${esperando.length}</b><span>dúvidas esperando</span></div><div><b>${esperando[0] ? (esperando[0].apoios || []).length + 1 : 0}</b><span>alunos na dúvida mais apoiada</span></div><div><b>${M.posts.length}</b><span>publicações no mural</span></div><div><b>${minhas[0] ? esc(CU.when(minhas[0].em).split(',')[0]) : '—'}</b><span>sua última publicação</span></div></div>
      <div class="cx-pills" style="margin-bottom:8px">${Object.entries(MODELOS).map(([k, m]) => `<button type="button" class="cx-pill" data-modelo="${k}">${esc(m[0])}</button>`).join('')}</div>
      <div class="cx-form cx-pub">
        <label>Tipo<select data-f="tipo">${Object.entries(TIPOS).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}</select></label>
        <label>Título<input type="text" data-f="titulo" maxlength="160"></label>
        <label>Texto<textarea data-f="texto" rows="5" maxlength="6000" placeholder="Links começando com https:// viram clicáveis."></textarea></label>
        <label class="cx-check"><input type="checkbox" data-f="fixado"> Fixar no topo do mural</label>
        <button type="button" class="cx-btn blue" data-publicar>Publicar para a turma</button>
      </div></div>`;
    el.querySelectorAll('[data-modelo]').forEach((b) => (b.onclick = () => { const m = MODELOS[b.dataset.modelo]; el.querySelector('[data-f=tipo]').value = b.dataset.modelo; el.querySelector('[data-f=titulo]').value = m[0]; el.querySelector('[data-f=texto]').value = m[1]; el.querySelector('[data-f=texto]').focus(); }));
    el.querySelector('[data-publicar]').onclick = async (e) => { const b = e.currentTarget; b.disabled = true; const f = { tipo: el.querySelector('[data-f=tipo]').value, titulo: el.querySelector('[data-f=titulo]').value, texto: el.querySelector('[data-f=texto]').value, fixado: el.querySelector('[data-f=fixado]').checked }; const ok = await publicar(f); b.disabled = false; if (ok) { el.querySelector('[data-f=titulo]').value = ''; el.querySelector('[data-f=texto]').value = ''; el.querySelector('[data-f=fixado]').checked = false; } };
  });
  dash.draw('mural', (el) => {
    if (!M.on) { el.innerHTML = fora(); return; }
    const xs = M.posts.slice().sort((a, b) => (b.fixado ? 1 : 0) - (a.fixado ? 1 : 0) || String(b.em).localeCompare(String(a.em)));
    el.innerHTML = xs.length ? `<div class="cx-posts">${xs.map((p) => `<article class="cx-post ${p.fixado ? 'fix' : ''}"><div class="cx-line"><span class="cx-chip t-${esc(p.tipo)}">${esc(TIPOS[p.tipo] || p.tipo)}</span>${p.fixado ? '<span class="cx-chip">Fixado</span>' : ''}<span class="cx-foot">${esc(p.autorNome || '')} · ${esc(CU.when(p.em))}</span></div><h3>${esc(p.titulo)}</h3><p>${texto(p.texto)}</p>${S.admin || p.autorUid === S.user.uid ? `<div class="cx-line"><button type="button" class="cx-link" data-fixar="${esc(p.id)}">${p.fixado ? 'Desafixar' : 'Fixar'}</button><button type="button" class="cx-link cx-del" data-apagar="${esc(p.id)}">Apagar</button></div>` : ''}</article>`).join('')}</div>` : '<p>Os professores ainda não publicaram nada. Quando publicarem, aparece aqui e o ícone do Custodio acende.</p>';
    el.querySelectorAll('[data-fixar]').forEach((b) => (b.onclick = () => fixar(M.posts.find((p) => p.id === b.dataset.fixar))));
    el.querySelectorAll('[data-apagar]').forEach((b) => (b.onclick = () => { if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Confirmar'; return; } apagar('mural', b.dataset.apagar); }));
  });
  dash.draw('duvidas', (el) => {
    if (!M.on) { el.innerHTML = fora(); return; }
    const uid = S.user.uid; const f = M.filtro;
    let xs = M.duvidas.filter((d) => (f === 'abertas' ? d.status === 'aberta' : f === 'respondidas' ? d.status !== 'aberta' : d.autorUid === uid || (d.apoios || []).includes(uid)));
    xs = f === 'abertas' ? xs.sort((a, b) => (b.apoios || []).length - (a.apoios || []).length || String(a.em).localeCompare(String(b.em))) : xs.sort((a, b) => String(b.respondidaEm || b.em).localeCompare(String(a.respondidaEm || a.em)));
    const n = (k) => M.duvidas.filter((d) => (k === 'abertas' ? d.status === 'aberta' : k === 'respondidas' ? d.status !== 'aberta' : d.autorUid === uid || (d.apoios || []).includes(uid))).length;
    el.innerHTML = `${!S.professor ? `<div class="cx-form cx-perg"><label>Tema<select data-tema>${TEMAS.map((t) => `<option value="${t[0]}">${esc(t[1])}</option>`).join('')}</select></label><label>Sua dúvida<textarea data-perg rows="3" maxlength="1200" placeholder="Ex.: no exercício V.2, por que a ordem pela margem por fator limitante não dá o ótimo?"></textarea></label><button type="button" class="cx-btn blue" data-perguntar>Enviar dúvida</button></div>` : ''}
      <div class="cx-seg" role="group" aria-label="Filtrar dúvidas" style="margin:14px 0 10px">${[['abertas', 'Esperando resposta'], ['respondidas', 'Respondidas'], ['minhas', 'Minhas e apoiadas']].map(([k, v]) => `<button type="button" class="${f === k ? 'on' : ''}" data-filtro="${k}">${v} (${n(k)})</button>`).join('')}</div>
      <div class="cx-duvs">${xs.map((d) => {
        const ap = (d.apoios || []).length, eu = (d.apoios || []).includes(uid), minha = d.autorUid === uid, tema = (TEMAS.find((t) => t[0] === d.tema) || TEMAS[0])[1];
        return `<article class="cx-duv"><div class="cx-line"><span class="cx-chip">${esc(tema)}</span><span class="cx-foot">${esc(minha ? 'você' : primeiro(d.autorNome))} · ${esc(CU.when(d.em))}</span>${ap ? `<span class="cx-chip warm">+${ap} com a mesma dúvida</span>` : ''}</div><p class="cx-q">${texto(d.pergunta)}</p>
          ${d.status !== 'aberta' ? `<div class="cx-resp"><b>${d.status === 'em-aula' ? 'Vai ser tratada em aula' : 'Resposta'} · ${esc(d.respondidaPor || '')}</b> <span class="cx-foot">${esc(CU.when(d.respondidaEm))}</span><p>${texto(d.resposta || '')}</p></div>` : ''}
          <div class="cx-line">${!minha && d.status === 'aberta' ? `<button type="button" class="cx-btn sm ${eu ? 'blue' : 'ghost'}" data-apoiar="${esc(d.id)}">${eu ? 'Você também tem essa dúvida' : 'Também tenho essa dúvida'}</button>` : ''}${minha && d.status === 'aberta' ? `<button type="button" class="cx-link cx-del" data-apagar="${esc(d.id)}">Apagar</button>` : ''}${S.admin && !minha && d.status === 'aberta' ? `<button type="button" class="cx-link cx-del" data-apagar="${esc(d.id)}">Apagar</button>` : ''}</div>
          ${souProf() && d.status === 'aberta' ? `<div class="cx-form cx-respf"><textarea rows="3" data-resp="${esc(d.id)}" maxlength="6000" placeholder="Sua resposta"></textarea><div class="cx-line"><button type="button" class="cx-btn sm blue" data-responder="${esc(d.id)}">Responder</button><button type="button" class="cx-btn sm ghost" data-aula="${esc(d.id)}">Vou tratar em aula</button></div></div>` : ''}</article>`;
      }).join('') || `<p>${f === 'abertas' ? 'Nenhuma dúvida esperando resposta.' : f === 'respondidas' ? 'Nenhuma dúvida respondida ainda.' : 'Você ainda não perguntou nem apoiou nenhuma dúvida.'}</p>`}</div>`;
    const pb = el.querySelector('[data-perguntar]'); if (pb) pb.onclick = async () => { pb.disabled = true; const ok = await perguntar(el.querySelector('[data-tema]').value, el.querySelector('[data-perg]').value); pb.disabled = false; if (ok) el.querySelector('[data-perg]').value = ''; };
    el.querySelectorAll('[data-filtro]').forEach((b) => (b.onclick = () => { M.filtro = b.dataset.filtro; dash.draw('duvidas'); }));
    el.querySelectorAll('[data-apoiar]').forEach((b) => (b.onclick = () => apoiar(M.duvidas.find((d) => d.id === b.dataset.apoiar))));
    el.querySelectorAll('[data-apagar]').forEach((b) => (b.onclick = () => { if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Confirmar'; return; } apagar('duvidas', b.dataset.apagar); }));
    el.querySelectorAll('[data-responder]').forEach((b) => (b.onclick = () => responder(M.duvidas.find((d) => d.id === b.dataset.responder), el.querySelector(`[data-resp="${b.dataset.responder}"]`).value, 'respondida')));
    el.querySelectorAll('[data-aula]').forEach((b) => (b.onclick = () => responder(M.duvidas.find((d) => d.id === b.dataset.aula), el.querySelector(`[data-resp="${b.dataset.aula}"]`).value, 'em-aula')));
  });
  window.CUM = { estado: M, publicar, perguntar };
})();
