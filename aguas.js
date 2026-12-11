/* Custodio · aguas.js — aba "Projeto Águas do Amanhã" (aula de 11/12/2026, Lucas Allan M. Barros, PPAC/UFC turma COGERH).
   Quatro partes: Materiais (arquivos para abrir ou baixar), Apostila e Suplemento (texto pesquisável) e Casos (caderno do aluno com gabarito).
   Textos em data/aguas.json, extraídos dos PDFs; arquivos em assets/aguas/ (baixados quando abertos, fora do pré-cache do app).
   O gabarito dos casos foi elaborado no Custodio a partir dos dados do caderno, com as contas conferidas em código; não é o gabarito do professor. */
(function () {
  'use strict';
  const CU = window.CU, esc = CU.esc, fold = CU.fold;
  const DIR = 'assets/aguas/', APOST = DIR + 'Apostila_Aguas_do_Amanha.pdf';
  const ARQ = [
    ['Apostila_Aguas_do_Amanha.pdf', 'Apostila da aula (slides)', '97 slides · PDF · 1,9 MB', 'Os slides da aula, com os laboratórios de cálculo, os painéis e as folhas de apoio A3 no fim.'],
    ['Caderno_do_aluno.pdf', 'Caderno de estudos de caso', '14 p. · PDF', 'Seis casos com dados e atividades. O gabarito está aqui no Custodio, em Casos e gabaritos.'],
    ['Board_1_Orcamento_EB.pdf', 'Board 1 · Engineering Budget Canvas', 'Caso 02 · A3 · PDF', 'Equipe Engenharia: orçar a rede de 200 m. Na apostila: Canvas 01 (Orçar).'],
    ['Board_2_Decisao_WCD.pdf', 'Board 2 · Water Cost & Decision Canvas', 'Caso 04 · A3 · PDF', 'Equipe Investimentos: decidir entre as bombas A e B. Na apostila: Canvas 03 (Decidir).'],
    ['Board_3_Eficiencia_WEC.pdf', 'Board 3 · Water Efficiency & Cost Canvas', 'Caso 03 · A3 · PDF', 'Equipe Operações: reduzir perdas de 25% para 15%. Na apostila: Canvas 02 (Otimizar).'],
    ['Suplemento_Caderno_tecnico.pdf', 'Suplemento · caderno técnico-didático', '42 p. · PDF', '15 capítulos: teoria aprofundada, aplicação resolvida, exercício do aluno e gabarito comentado.'],
    ['Dashboard_Gerencial_Integrado.xlsx', 'Planilha · Dashboard Gerencial Integrado', '19 abas · Excel', 'A planilha dos slides: premissas, orçamento, custeio, preço, equilíbrio, viabilidade, sensibilidade, controle, painel com gráficos e histórico.'],
    ['Custos_Integrado_corrigido.xlsx', 'Planilha · Custos Integrado (cópia corrigida)', '17 abas · Excel', 'Mesmo modelo, sem o painel. Corrigida no Custodio: na aba 12 Viabilidade, a tabela ano a ano tinha as fórmulas deslocadas 4 linhas (o acumulado descontado começava em +R$ 91,8 mil em vez de −R$ 1 milhão). Os totais do topo da aba já estavam certos.'],
  ];
  const ROT = [['13h–13h40', 'Economia, fundamentos e custeio'], ['13h40–14h20', 'Orçamento e engenharia de custos'], ['14h20–15h', 'Precificação e tarifas'], ['15h–15h15', 'Intervalo'], ['15h15–15h40', 'Controle e decisão'], ['15h40–16h30', 'Desafio em grupo (Decision Lab, 15h45–16h25) e encerramento']];
  const VIS = [['materiais', 'Materiais'], ['apostila', 'Apostila'], ['suplemento', 'Suplemento'], ['casos', 'Casos e gabaritos']];
  const S = CU.state.ag = CU.state.ag || { v: 'materiais', slide: 1, cap: 1, caso: 1, q: '', abertos: {} };
  let D = null, carregando = false, erro = null;

  function carregar() {
    if (D || carregando) { desenhar(); return; }
    carregando = true; desenhar();
    fetch('data/aguas.json').then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then((j) => { D = j; erro = null; }).catch((e) => { erro = e; }).then(() => { carregando = false; desenhar(); });
  }

  // ---------- busca
  const termos = () => fold(S.q).split(/\s+/).filter((t) => t.length > 1);
  const bate = (txt, ts) => { const f = fold(txt); return ts.every((t) => f.includes(t)); };
  const marca = (txt, ts) => { let h = esc(txt); const raw = S.q.split(/\s+/).filter((t) => t.length > 1); raw.forEach((t) => { const re = new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi'); h = h.replace(re, '<span class="cu-mark">$1</span>'); }); return ts.length ? h : esc(txt); };
  const trecho = (txt, ts) => { const f = fold(txt); let k = -1; for (const t of ts) { k = f.indexOf(t); if (k >= 0) break; } if (k < 0) return ''; const a = Math.max(0, k - 50); return (a ? '…' : '') + txt.slice(a, k + 110).replace(/\s+/g, ' ') + '…'; };

  // ---------- textos para LLM (CU.contextoTexto chama CUAG.contexto)
  function textoCaso(c, comGab) {
    const L = [`Caso ${String(c.n).padStart(2, '0')} | ${c.titulo} (${c.sub})`, 'Contexto: ' + c.contexto, 'Fundamentação: ' + c.fundamentacao, 'Exemplo resolvido: ' + c.exemplo, 'Dados:', ...c.dados.map((d) => `- ${d[0]}: ${d[1]}`), 'Atividades:', ...c.atividades.map((a, i) => `${i + 1}. ${a}`)];
    if (comGab) { L.push('', 'Gabarito elaborado no Custodio (não é do professor; conferir):'); c.respostas.forEach((r, i) => L.push(`${i + 1}. ${r.curta}\n${r.detalhe}`)); }
    return L.join('\n');
  }
  function contexto(id) {
    if (!D) return null; const k = id[0], n = +id.slice(1);
    if (k === 's') { const s = D.slides[n - 1]; return s && { titulo: `Slide ${n} da apostila "Da engenharia à decisão" (Projeto Águas do Amanhã, aula de Lucas Allan M. Barros): ${s.titulo}`, texto: s.texto }; }
    if (k === 'c') { const c = D.suplemento.caps[n - 1]; return c && { titulo: `Suplemento "Da engenharia à decisão", capítulo ${n}: ${c.titulo}`, texto: c.texto.slice(0, 30000) }; }
    if (k === 'k') { const c = D.casos[n - 1]; return c && { titulo: `Caderno de estudos de caso (Projeto Águas do Amanhã), caso ${n}: ${c.titulo}`, texto: textoCaso(c, true) }; }
    return null;
  }
  const rotulo = (id) => { const c = contexto(id); return c ? c.titulo.slice(0, 90) : 'Projeto Águas do Amanhã'; };
  const llm = (id) => CU.levarLLM('agua:' + id, 'explicar');

  // ---------- desenho
  function desenhar() {
    const root = document.getElementById('ag-root'); if (!root) return;
    const seg = VIS.map(([k, n]) => `<button type="button" class="cu-btn ${S.v === k ? '' : 'cu-ghost'} cu-sm" data-ag-v="${k}" aria-pressed="${S.v === k}">${n}</button>`).join('');
    let h = `<div class="cu-card cu-pad"><div class="cu-crumb">Aula de 11/12/2026 · 13h–16h30 · Lucas Allan M. Barros · PPAC/UFC, turma COGERH</div>
      <h2 class="cu-h2">Projeto Águas do Amanhã</h2>
      <p>Da engenharia à decisão: gestão de custos aplicada aos recursos hídricos e ao saneamento.</p>
      <p class="cu-foot">Caso fictício: os números são simulados e não representam tarifas, preços oficiais ou dados da COGERH.</p>
      <div class="cu-row cu-mt ag-seg">${seg}</div></div>`;
    if (S.v !== 'materiais') h += `<div class="cu-toolbar cu-mt"><label class="cu-fld cu-grow">Buscar ${S.v === 'apostila' ? 'na apostila' : S.v === 'suplemento' ? 'no suplemento' : 'nos casos'} <input type="search" id="ag-busca" value="${esc(S.q)}" placeholder="ex.: BDI, ponto de equilíbrio, VPL, perdas" autocomplete="off"></label></div>`;
    if (S.v === 'materiais') h += materiais();
    else if (erro) h += `<div class="cu-card cu-pad cu-mt"><p class="cu-foot">Não consegui carregar o material (${esc(erro.message || erro)}). Verifique a internet e toque de novo na aba.</p></div>`;
    else if (!D) h += '<p class="cu-foot cu-mt">Carregando o material…</p>';
    else h += `<div class="cu-two cu-two-teo cu-mt"><div class="cu-teo-list" id="ag-lista">${lista()}</div><div class="cu-teo-view" id="ag-ver">${ver()}</div></div>`;
    root.innerHTML = h;
    ligar(root);
  }

  function materiais() {
    const it = ARQ.map(([f, t, m, d]) => `<li class="ag-arq"><a class="cu-li" href="${DIR + f}" target="_blank" rel="noopener"><span class="t">${esc(t)}</span><span class="s">${esc(m)}</span><span class="cu-snip">${esc(d)}</span></a></li>`).join('');
    const rot = ROT.map(([a, b]) => `<tr><td>${a}</td><td>${esc(b)}</td></tr>`).join('');
    return `<div class="cu-card cu-pad cu-mt"><h3 class="cu-h3">Arquivos</h3><p class="cu-foot">Toque para abrir. No celular, as planilhas abrem no Excel ou no Google Planilhas.</p><ul class="ag-arqs">${it}</ul></div>
      <div class="cu-card cu-pad cu-mt"><h3 class="cu-h3">Roteiro da aula</h3><div class="cu-tblw"><table class="cu-table"><thead><tr><th>Horário</th><th>Bloco</th></tr></thead><tbody>${rot}</tbody></table></div>
      <p class="cu-foot cu-mt">Decision Lab (15h45–16h25): três equipes ao mesmo tempo. Engenharia faz o Caso 02 (Board 1), Operações o Caso 03 (Board 3) e Investimentos o Caso 04 (Board 2).</p></div>
      <div class="cu-card cu-pad cu-mt"><h3 class="cu-h3">Avisos sobre o material</h3><ul class="cu-ul">
        <li>A numeração dos canvas na apostila não bate com os arquivos: Canvas 02 (Otimizar) é o Board 3, e Canvas 03 (Decidir) é o Board 2.</li>
        <li>Os slides 66 e 67 usam cenários diferentes de bomba (rendimento 70%→80% e 65%→75%). As duas contas estão certas.</li>
        <li>As páginas 6, 11, 13, 31, 44, 83 e 95 a 97 da apostila são imagem ou vídeo: o texto aqui no app não as substitui; abra o PDF.</li>
        <li>O gabarito dos casos foi feito no Custodio, com as contas conferidas em código. Não é o gabarito do professor; os itens discursivos são sugestões.</li></ul></div>`;
  }

  function lista() {
    const ts = termos(); let h = '';
    if (S.v === 'apostila') {
      let bl = null; const xs = D.slides.filter((s) => !ts.length || bate(s.titulo + ' ' + s.texto, ts));
      xs.forEach((s) => { if (s.bloco !== bl) { bl = s.bloco; h += `<div class="cu-grp">${esc(bl)}</div>`; } h += `<button type="button" class="cu-li ${S.slide === s.n ? 'on' : ''}" data-ag-s="${s.n}"><span class="t">${marca(s.titulo, ts)}</span><span class="s">Slide ${s.n} · ${esc(s.cat)}</span>${ts.length ? `<span class="cu-snip">${marca(trecho(s.texto, ts), ts)}</span>` : ''}</button>`; });
      return h || '<p class="cu-foot">Nenhum slide com esses termos.</p>';
    }
    if (S.v === 'suplemento') {
      const xs = D.suplemento.caps.filter((c) => !ts.length || bate(c.titulo + ' ' + c.texto, ts));
      h = xs.map((c) => `<button type="button" class="cu-li ${S.cap === c.cap ? 'on' : ''}" data-ag-c="${c.cap}"><span class="t">${String(c.cap).padStart(2, '0')} · ${marca(c.titulo, ts)}</span>${ts.length ? `<span class="cu-snip">${marca(trecho(c.texto, ts), ts)}</span>` : ''}</button>`).join('');
      return h || '<p class="cu-foot">Nenhum capítulo com esses termos.</p>';
    }
    const xs = D.casos.filter((c) => !ts.length || bate(textoCaso(c, true), ts));
    h = xs.map((c) => `<button type="button" class="cu-li ${S.caso === c.n ? 'on' : ''}" data-ag-k="${c.n}"><span class="t">Caso ${String(c.n).padStart(2, '0')} · ${marca(c.titulo, ts)}</span><span class="s">${esc(c.sub)}</span>${ts.length ? `<span class="cu-snip">${marca(trecho(textoCaso(c, true), ts), ts)}</span>` : ''}</button>`).join('');
    return h || '<p class="cu-foot">Nenhum caso com esses termos.</p>';
  }

  function nav(tipo, n, max) {
    return `<div class="cu-row cu-mt">${n > 1 ? `<button type="button" class="cu-btn cu-ghost cu-sm" data-ag-${tipo}="${n - 1}">← Anterior</button>` : ''}${n < max ? `<button type="button" class="cu-btn cu-ghost cu-sm" data-ag-${tipo}="${n + 1}">Próximo →</button>` : ''}</div>`;
  }

  function ver() {
    const ts = termos();
    if (S.v === 'apostila') {
      const s = D.slides[S.slide - 1] || D.slides[0];
      return `<div class="cu-card cu-pad"><div class="cu-crumb">Apostila · slide ${s.n} de ${D.slides.length} · ${esc(s.bloco)} · ${esc(s.cat)}</div><h2 class="cu-h2">${esc(s.titulo)}</h2>
        <div class="cu-row"><a class="cu-btn cu-ghost cu-sm" href="${APOST}#page=${s.n}" target="_blank" rel="noopener">Abrir o PDF neste slide</a><button type="button" class="cu-btn cu-ghost cu-sm" data-ag-llm="s${s.n}">Pedir explicação a uma LLM</button></div>
        <div class="cu-teo-text cu-mt">${marca(s.texto || '(slide sem texto: abra o PDF)', ts)}</div>${nav('s', s.n, D.slides.length)}</div>`;
    }
    if (S.v === 'suplemento') {
      const c = D.suplemento.caps[S.cap - 1] || D.suplemento.caps[0];
      return `<div class="cu-card cu-pad"><div class="cu-crumb">Suplemento · capítulo ${c.cap} de ${D.suplemento.caps.length}</div><h2 class="cu-h2">${esc(c.titulo)}</h2>
        <div class="cu-row"><a class="cu-btn cu-ghost cu-sm" href="${DIR}Suplemento_Caderno_tecnico.pdf" target="_blank" rel="noopener">Abrir o PDF</a><button type="button" class="cu-btn cu-ghost cu-sm" data-ag-llm="c${c.cap}">Pedir explicação a uma LLM</button></div>
        ${c.nota ? `<p class="cu-foot cu-mt ag-nota">${esc(c.nota)}</p>` : ''}
        <div class="cu-teo-text cu-mt">${marca(c.texto, ts)}</div>${nav('c', c.cap, D.suplemento.caps.length)}</div>`;
    }
    const c = D.casos[S.caso - 1] || D.casos[0];
    const dados = c.dados.map((d) => `<tr><td>${esc(d[0])}</td><td>${esc(d[1])}</td></tr>`).join('');
    const ats = c.atividades.map((a, i) => {
      const r = c.respostas[i], kc = c.n + '-' + i, ab = S.abertos[kc] || '';
      return `<div class="ag-q"><p><b>${i + 1}.</b> ${marca(a, ts)}</p>
        <div class="cu-row"><button type="button" class="cu-btn ${ab === 'c' ? '' : 'cu-ghost'} cu-sm" data-ag-r="${kc}|c">Resposta direta</button><button type="button" class="cu-btn ${ab === 'd' ? '' : 'cu-ghost'} cu-sm" data-ag-r="${kc}|d">Detalhes da solução</button>${r.discursiva ? '<span class="cu-chip">discursiva · sugestão</span>' : ''}</div>
        ${ab === 'c' ? `<p class="ag-resp cu-mt">${esc(r.curta)}</p>` : ''}${ab === 'd' ? `<p class="ag-resp cu-mt"><b>${esc(r.curta)}</b></p><div class="cu-teo-text ag-det">${esc(r.detalhe)}</div>` : ''}</div>`;
    }).join('');
    return `<div class="cu-card cu-pad"><div class="cu-crumb">Caderno do aluno · caso ${c.n} de 6</div><h2 class="cu-h2">${esc(c.titulo)}</h2><p class="cu-meta">${esc(c.sub)}</p>
      <div class="cu-row"><a class="cu-btn cu-ghost cu-sm" href="${DIR}Caderno_do_aluno.pdf#page=${2 * c.n}" target="_blank" rel="noopener">Abrir o PDF</a><button type="button" class="cu-btn cu-ghost cu-sm" data-ag-llm="k${c.n}">Pedir explicação a uma LLM</button></div>
      <h3 class="cu-h3 cu-mt">Contexto e decisão</h3><p>${marca(c.contexto, ts)}</p>
      <h3 class="cu-h3">Fundamentação</h3><p>${marca(c.fundamentacao, ts)}</p>
      <h3 class="cu-h3">Exemplo resolvido</h3><p>${marca(c.exemplo, ts)}</p>
      <h3 class="cu-h3">Dados do desafio</h3><div class="cu-tblw"><table class="cu-table"><thead><tr><th>Parâmetro</th><th>Premissa didática</th></tr></thead><tbody>${dados}</tbody></table></div>
      <p class="cu-foot">${esc(c.apoio)}</p>
      <h3 class="cu-h3 cu-mt">Atividades e gabarito</h3>
      <p class="cu-foot">Gabarito elaborado no Custodio a partir dos dados do caderno, com as contas conferidas em código. Não é o gabarito do professor. Entrega pedida: ${esc(c.entrega)}</p>
      ${ats}${nav('k', c.n, D.casos.length)}</div>`;
  }

  function ligar(root) {
    root.querySelectorAll('[data-ag-v]').forEach((b) => (b.onclick = () => { S.v = b.dataset.agV; if (S.v !== 'materiais') carregar(); else desenhar(); }));
    const q = root.querySelector('#ag-busca');
    if (q) q.oninput = () => { S.q = q.value; const l = document.getElementById('ag-lista'), v = document.getElementById('ag-ver'); if (l && D) { l.innerHTML = lista(); ligarItens(l); } if (v && D) { v.innerHTML = ver(); ligarItens(v); } };
    ligarItens(root);
  }
  function ir(campo, n) {
    S[campo] = n; const l = document.getElementById('ag-lista'), v = document.getElementById('ag-ver');
    if (l) { l.innerHTML = lista(); ligarItens(l); } if (v) { v.innerHTML = ver(); ligarItens(v); if (v.scrollIntoView && window.innerWidth < 900) v.scrollIntoView({ block: 'start' }); }
  }
  function ligarItens(el) {
    el.querySelectorAll('[data-ag-s]').forEach((b) => (b.onclick = () => ir('slide', +b.dataset.agS)));
    el.querySelectorAll('[data-ag-c]').forEach((b) => (b.onclick = () => ir('cap', +b.dataset.agC)));
    el.querySelectorAll('[data-ag-k]').forEach((b) => (b.onclick = () => ir('caso', +b.dataset.agK)));
    el.querySelectorAll('[data-ag-llm]').forEach((b) => (b.onclick = () => llm(b.dataset.agLlm)));
    el.querySelectorAll('[data-ag-r]').forEach((b) => (b.onclick = () => {
      const [k, t] = b.dataset.agR.split('|'); S.abertos[k] = S.abertos[k] === t ? '' : t;
      const v = document.getElementById('ag-ver'); if (v) { const y = window.scrollY; v.innerHTML = ver(); ligarItens(v); window.scrollTo(0, y); }
    }));
  }

  // abre a aba: carrega os textos na primeira vez
  const abrirOrig = CU.openTab;
  CU.openTab = (id) => { abrirOrig(id); if (id === 'aguas') { desenhar(); if (S.v !== 'materiais') carregar(); else if (!D && !carregando) fetch('data/aguas.json').then((r) => r.json()).then((j) => { D = j; }).catch(() => { /* carrega ao abrir uma parte */ }); } };
  if (CU.state.tab === 'aguas') CU.openTab('aguas'); else desenhar();

  window.CUAG = { contexto, rotulo, carregar };
})();
