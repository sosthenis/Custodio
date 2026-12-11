/* Custodio · views.js — Soluções, Teoria, Artigo, LLMs, Importar e Exportar. */
(function () {
  const CU = window.CU, esc = CU.esc;
  const val = (id) => { const e = document.getElementById(id); return e ? e.value : ''; };
  const rowsOf = (id) => { const d = dash.data(id); return d.status === 'ok' && Array.isArray(d.data) ? d.data : []; };
  const parseJ = (s, d) => { if (typeof s !== 'string') return s || d; try { return JSON.parse(s); } catch (e) { return d; } };
  CU.blocksText = (bl) => (bl || []).map((b) => b.t === 'p' || b.t === 'txt' ? b.text : b.t === 'eq' ? CU.eqText(b.parts) : b.t === 'table' ? [(b.caption || 'Tabela'), b.head.join(' | '), ...b.rows.map((r) => r.join(' | '))].join('\n') : b.t === 'bul' ? b.items.map((i) => '- ' + i).join('\n') : b.t === 'ans' ? 'Resposta: ' + b.text : b.t === 'note' ? 'Nota: ' + b.text : b.t === 'img' ? '[gráfico: ' + b.caption + ']' : b.t === 'h' || b.t === 'calc' ? b.text : '').filter(Boolean).join('\n\n');
  CU.enunText = (x) => { const tb = (t) => [(t.caption || 'Tabela'), t.head.join(' | '), ...t.rows.map((r) => r.join(' | ')), t.foot || ''].join('\n'); const corpo = Array.isArray(x.partes) && x.partes.length ? x.partes.map((p) => (p.t === 'table' ? tb(p) : p.text)) : [x.enunciado, ...(x.tabelas || []).map(tb)]; return [...corpo, ...(x.itens || [])].filter(Boolean).join('\n\n'); };

  // =============== componente: calculadora (dentro de um desenho)
  CU.solverUI = function (box, cfg) {
    const S = CU.SOLVERS; let id = cfg.solver || CU.SOLVER_ORDER[0];
    if (!cfg.solver) cfg.semTema = true; let pre = cfg.v ? { v: cfg.v, auto: cfg.auto || {} } : CU.preencher(id, cfg.texto || '');
    let focus = null, res = null, salvoId = null;
    const opcional = (c) => /opcional/i.test(c.label);
    const limpa = () => { if (!cfg.texto || cfg.v) return; S[id].campos.forEach((c) => { if (!pre.auto[c.id] && !opcional(c) && c.tipo !== 'lista' && c.tipo !== 'texto') pre.v[c.id] = ''; }); };
    const exemplo = (c) => { const d = CU.preencher(id, '').v[c.id]; return d == null ? '' : String(d); };
    limpa();
    const draw = () => {
      const s = S[id], nums = cfg.texto ? CU.numerosDoTexto(cfg.texto).slice(0, 60) : [];
      box.innerHTML = `<div class="cu-row"><label class="cu-fld cu-grow">Calculadora<select class="dash-select" data-solver>${CU.SOLVER_ORDER.map((k) => `<option value="${k}" ${k === id ? 'selected' : ''}>${esc(S[k].nome)}</option>`).join('')}</select></label><span class="cu-chip">${esc(s.tema)}</span></div>
        ${nums.length ? `<div class="cu-foot" style="margin-top:8px">Números do enunciado (clique num campo e depois no número):</div><div class="cu-nums">${nums.map((n, k) => `<button type="button" data-num="${k}">${esc(n.raw)}</button>`).join('')}</div>` : ''}
        <div class="cu-solv-f">${s.campos.map((c) => { const v = pre.v[c.id] ?? ''; const cls = pre.auto[c.id] ? 'auto' : cfg.texto && !opcional(c) && c.tipo !== 'lista' && c.tipo !== 'texto' ? 'falta' : ''; const wide = c.tipo === 'tabela' ? ' wide' : '';
          const ph = cfg.texto && !pre.auto[c.id] ? ` placeholder="ex.: ${esc(exemplo(c).replace(/\n/g, ' / '))}"` : '';
          return `<label class="${cls}${wide}">${esc(c.label)}${pre.auto[c.id] ? ' <span class="cu-chip ok">lido do texto</span>' : cls === 'falta' ? ' <span class="cu-chip warn">preencha</span>' : ''}${c.tipo === 'tabela' ? `<textarea rows="5" data-f="${c.id}"${ph}>${esc(v)}</textarea>` : `<input type="text" data-f="${c.id}" value="${esc(v)}" autocomplete="off"${ph}>`}</label>`; }).join('')}</div>
        ${cfg.texto ? '<p class="cu-foot">Azul: lido do enunciado (confira). Amarelo: não consegui ler, preencha; o exemplo cinza dentro do campo é da lista, não deste exercício. Listas (;) vêm com um valor padrão: confira também.</p>' : '<p class="cu-foot">Os campos vêm com os valores de um exercício da lista, como exemplo. Troque pelos seus.</p>'}
        <div class="cu-row"><button type="button" class="cu-btn" data-calc>Calcular</button><button type="button" class="cu-btn cu-ghost" data-save disabled>Salvar em Soluções</button>${cfg.llm ? '<button type="button" class="cu-btn cu-ghost" data-llm>Resolver com LLM</button>' : ''}</div>
        <div class="cu-sol cu-mt" data-res></div>`;
      box.querySelector('[data-solver]').onchange = (e) => { id = e.target.value; pre = CU.preencher(id, cfg.texto || ''); limpa(); res = null; salvoId = null; draw(); };
      box.querySelectorAll('[data-f]').forEach((f) => { f.addEventListener('focus', () => (focus = f)); f.addEventListener('input', () => { pre.v[f.dataset.f] = f.value; }); });
      box.querySelectorAll('[data-num]').forEach((b) => (b.onclick = () => { if (!focus) { CU.say('Clique primeiro no campo que vai receber o número.'); return; } const n = nums[+b.dataset.num]; const t = CU.fmtN(n.v, Number.isInteger(n.v) ? 0 : 4); if (focus.tagName === 'TEXTAREA') { focus.value += (focus.value && !/[\s;]$/.test(focus.value) ? '; ' : '') + t; } else focus.value = t; pre.v[focus.dataset.f] = focus.value; focus.focus(); }));
      box.querySelector('[data-calc]').onclick = calc;
      box.querySelector('[data-save]').onclick = save;
      const l = box.querySelector('[data-llm]'); if (l) l.onclick = () => cfg.llm();
      if (res) showRes();
    };
    const calc = () => {
      const s = S[id]; box.querySelectorAll('[data-f]').forEach((f) => (pre.v[f.dataset.f] = f.value));
      const falta = s.campos.filter((c) => !opcional(c) && !String(pre.v[c.id] ?? '').trim()).map((c) => c.label);
      salvoId = null;
      if (falta.length) { res = { erro: 'Preencha: ' + falta.join('; ') }; showRes(); if (cfg.onCalc) cfg.onCalc(res); return; }
      try { res = CU.resolver(id, pre.v); } catch (e) { res = { erro: e.message || String(e) }; } showRes(); if (cfg.onCalc) cfg.onCalc(res);
    };
    const showRes = () => {
      const out = box.querySelector('[data-res]'); const sv = box.querySelector('[data-save]');
      if (!res) { out.innerHTML = ''; sv.disabled = true; sv.classList.add('cu-ghost'); return; }
      if (res.erro) { out.innerHTML = `<div class="cu-box note"><b class="lb">Não calculado</b>${esc(res.erro)}</div>`; sv.disabled = true; sv.classList.add('cu-ghost'); return; }
      out.innerHTML = res.blocos.map(CU.blockHTML).join(''); sv.disabled = !!salvoId; sv.classList.toggle('cu-ghost', !!salvoId); sv.textContent = salvoId ? 'Salvo em Soluções' : 'Salvar em Soluções';
    };
    const save = async () => {
      if (!res || res.erro || salvoId) return; const s = S[id]; const sid = CU.newId();
      const row = { titulo: (cfg.titulo || s.nome).slice(0, 160), origem: cfg.origem || 'calculadora', metodo: 'calculadora', solver: id, tema: s.tema, enunciado: (cfg.texto || '').slice(0, 20000), valores: JSON.stringify(pre.v), lidosDoTexto: Object.keys(pre.auto).join(', '), blocos: JSON.stringify(res.blocos), resposta: res.resposta, importId: cfg.importId || '', criadoEm: new Date().toISOString() };
      try { await CU.saveShared('solucoes', row, sid); salvoId = sid; showRes(); CU.say('Salvo em Soluções: ' + row.titulo, 'ok'); if (cfg.onSaved) cfg.onSaved(sid); } catch (e) { CU.saveErr(e); }
    };
    draw();
    return { calc, getRes: () => res, save };
  };

  // =============== SOLUÇÕES
  ['sol-filtro', 'sol-busca'].forEach((id) => { const e = document.getElementById(id); if (e) e.addEventListener('input', () => dash.draw('sol-list')); });
  const nova = document.getElementById('sol-nova'); if (nova) nova.addEventListener('click', () => { CU.state.sol = { kind: 'nova', n: Date.now() }; dash.draw('sol-view'); dash.draw('sol-list'); });
  CU.solItems = () => {
    const R = CU.parse('resolucoes').rows.map((r) => ({ kind: 'lista', id: r.code, titulo: r.code + ' · ' + r.titulo, sub: r.curta, busca: CU.fold(r.code + ' ' + r.titulo + ' ' + r.resposta) }));
    const C = CU.parse('complementares_res').rows.map((r) => ({ kind: 'lista', id: r.code, titulo: CU.codeLabel(r.code) + ' · ' + r.titulo, sub: r.curta, busca: CU.fold(CU.codeLabel(r.code) + ' complementar ' + r.titulo + ' ' + r.resposta) }));
    const S = rowsOf('solucoes').slice().sort((a, b) => String(b.criadoEm).localeCompare(String(a.criadoEm))).map((r) => ({ kind: 'salva', id: r.id, mine: !r.autorUid || !window.CUC || r.autorUid === CUC.uid(), titulo: r.titulo || '(sem título)', sub: [r.metodo === 'llm' ? 'LLM: ' + (r.llm || '') : 'Calculadora', r.tema || '', r.enviadoPor ? 'de ' + r.enviadoPor : (r.autorNome && window.CUC && r.autorUid !== CUC.uid() ? 'de ' + r.autorNome : ''), CU.when(r.criadoEm)].filter(Boolean).join(' · '), busca: CU.fold([r.titulo, r.tema, r.resposta, r.enunciado, r.autorNome, r.enviadoPor].join(' ')) }));
    return { R, C, S };
  };
  dash.draw('sol-list', (el) => {
    const r = dash.data('resolucoes'); if (r.status !== 'ok') { el.innerHTML = `<p class="cu-foot">${CU.statusMsg(r.status, 'as soluções')}</p>`; return; }
    const f = val('sol-filtro') || 'todas', q = CU.fold(val('sol-busca')).split(/\s+/).filter(Boolean); const { R, C, S } = CU.solItems();
    const ok = (it) => q.every((t) => it.busca.includes(t)); const cur = CU.state.sol || { kind: 'lista', id: 'I.1' };
    const li = (it) => `<button type="button" class="cu-li ${cur.kind === it.kind && cur.id === it.id ? 'on' : ''}" data-k="${it.kind}" data-id="${esc(it.id)}"><span class="t">${esc(it.titulo)}</span><span class="s">${esc(it.sub || '')}</span></button>`;
    let h = ''; if (f !== 'lista') { const s = S.filter(ok); const mi = s.filter((x) => x.mine), ot = s.filter((x) => !x.mine); h += `<div class="cu-grp">Minhas salvas (${mi.length})</div>` + (mi.map(li).join('') || '<p class="cu-foot">Nenhuma ainda. Use "Nova solução com calculadora", importe exercícios ou traga uma resposta de LLM.</p>'); if (ot.length || (window.CUC && CUC.isMember())) h += `<div class="cu-grp">Da turma (${ot.length})</div>` + (ot.map(li).join('') || '<p class="cu-foot">Nenhuma solução de colegas ainda.</p>'); }
    if (f !== 'salvas') { const s = R.filter(ok); h += `<div class="cu-grp">Lista oficial resolvida (${s.length})</div>` + s.map(li).join(''); }
    if (f !== 'salvas' && C.length) { const s = C.filter(ok); h += `<div class="cu-grp">Complementares resolvidos (${s.length})</div>` + s.map(li).join(''); }
    el.innerHTML = h; el.querySelectorAll('.cu-li').forEach((b) => (b.onclick = () => { CU.state.sol = { kind: b.dataset.k, id: b.dataset.id }; dash.draw('sol-view'); dash.draw('sol-list'); }));
  });
  function viewSalva(el, r) {
    const bl = parseJ(r.blocos, null);
    el.innerHTML = `<div class="cu-card cu-pad" id="solucao"><div class="cu-crumb">${esc(r.metodo === 'llm' ? 'Resposta de LLM (' + (r.llm || '') + ')' : 'Calculadora: ' + (r.tema || ''))} · ${esc(CU.when(r.criadoEm))}${r.enviadoPor ? ' · enviada por ' + esc(r.enviadoPor) : ''}${r.autorNome ? ' · por ' + esc(r.autorNome) : ''}</div><h2 class="cu-h2">${esc(r.titulo)}</h2>
      ${r.lidosDoTexto ? `<p class="cu-foot">Campos lidos automaticamente do enunciado: ${esc(r.lidosDoTexto)}. Os demais foram digitados ou conferidos por você.</p>` : ''}
      ${r.enunciado ? `<div class="cu-sec-h cu-mt">Enunciado</div><div class="cu-imp-txt">${esc(r.enunciado)}</div>` : ''}
      <div class="cu-sec-h cu-mt">Solução</div><div class="cu-sol" data-source="solucoes" data-where="id=${encodeURIComponent(r.id)}" data-field="${bl ? 'blocos' : 'resposta'}">${bl ? bl.map(CU.blockHTML).join('') : `<div class="cu-teo-text">${esc(r.resposta || '')}</div>`}</div>
      ${r.metodo === 'llm' ? '<div class="cu-box note cu-mt"><b class="lb">Atenção</b>Resposta gerada por LLM e colada aqui. Confira as contas numa calculadora do Custodio antes de usar.</div>' : ''}
      <div class="cu-row cu-mt"><button type="button" class="cu-btn cu-ghost" data-pdf>Exportar em PDF</button><button type="button" class="cu-btn cu-ghost" data-llm>Levar a uma LLM para conferir</button>${!CU.podeExcluir || CU.podeExcluir(r) ? '<button type="button" class="cu-btn cu-danger" data-del>Excluir</button>' : ''}</div></div>`;
    el.querySelector('[data-pdf]').onclick = () => { const pdf = new CU.PDF(r.titulo); pdf.h1(r.titulo); pdf.small((r.metodo === 'llm' ? 'Resposta de LLM: ' + (r.llm || '') : 'Calculadora do Custodio: ' + (r.tema || '')) + ' · ' + CU.when(r.criadoEm)); if (r.enunciado) { pdf.h2('Enunciado'); pdf.text(r.enunciado); } pdf.h2('Solução'); if (bl) CU.blocksToPDF(pdf, bl); else pdf.text(r.resposta || ''); CU.download('Custodio_solucao.pdf', pdf.bytes()); };
    el.querySelector('[data-llm]').onclick = () => CU.levarLLM('sol:' + r.id, 'conferir');
    if (el.querySelector('[data-del]')) el.querySelector('[data-del]').onclick = async (ev) => { const b = ev.currentTarget; if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Confirmar exclusão'; return; } try { await CU.delShared('solucoes', r.id); CU.state.sol = { kind: 'lista', id: 'I.1' }; CU.say('Solução excluída.', 'ok'); dash.draw('sol-view'); dash.draw('sol-list'); } catch (e) { CU.saveErr(e); } };
  }
  function viewLista(el, code) {
    const { x, r, serie } = CU.exItem(code); if (!x || !r) { el.innerHTML = '<p class="cu-foot">Carregando…</p>'; return; } const comp = serie === 'comp';
    el.innerHTML = `<div class="cu-card cu-pad" id="solucao"><div class="cu-crumb">${comp ? 'Exercícios complementares (não oficiais) · Bloco ' + esc(x.bloco) + ' · ' + esc(x.blocoNome) + ' · ' + esc(x.nivel) : 'Lista oficial resolvida · Bloco ' + esc(x.bloco) + ' · ' + esc(x.blocoNome)}</div><h2 class="cu-h2">${esc(CU.codeLabel(code))} · ${esc(x.titulo)}</h2>
      <div class="cu-sec-h cu-mt">Enunciado</div><div data-source="${CU.SERIES[serie].L}" data-where="code=${encodeURIComponent(code)}" data-field="enunciado">${CU.enunHTML(x)}</div>
      <div class="cu-sec-h cu-mt">Resolução</div><div class="cu-sol" data-source="${CU.SERIES[serie].R}" data-where="code=${encodeURIComponent(code)}" data-field="blocos">${r.blocos.map(CU.blockHTML).join('')}</div>
      <div class="cu-row cu-mt"><button type="button" class="cu-btn" data-go>${comp ? 'Abrir em Exercícios' : 'Abrir com simulador e teste'}</button><button type="button" class="cu-btn cu-ghost" data-pdf>Exportar em PDF</button><button type="button" class="cu-btn cu-ghost" data-llm>Levar a uma LLM para conferir</button></div></div>`;
    el.querySelectorAll('[data-chart]').forEach((b) => CU.bindTip(b, CU.SIM[b.dataset.chart].calc(CU.simDefaults(b.dataset.chart)).chart));
    el.querySelector('[data-go]').onclick = () => CU.goEx(code); el.querySelector('[data-pdf]').onclick = () => CU.exportQuestoes([code], `Custodio_${code}.pdf`); el.querySelector('[data-llm]').onclick = () => CU.levarLLM('lista:' + code, 'conferir');
  }
  dash.draw('sol-view', {
    mount: () => ({ key: null }),
    update: (el, m) => {
      const st = dash.data('resolucoes').status, sl = dash.data('solucoes').status, ls = dash.data('lista').status; const cur = CU.state.sol || { kind: 'lista', id: 'I.1' };
      if (st !== 'ok' || ls !== 'ok') { const k = 'w' + st + ls; if (m.key !== k) { m.key = k; el.innerHTML = `<p class="cu-foot">${CU.statusMsg(st !== 'ok' ? st : ls, 'as soluções')}</p>`; } return; }
      if (cur.kind === 'nova') { const k = 'nova' + cur.n; if (m.key === k) return; m.key = k; el.innerHTML = '<div class="cu-card cu-pad"><h2 class="cu-h2">Nova solução com calculadora</h2><p class="cu-foot">Escolha a calculadora do tema, preencha os dados (vêm com o exemplo da lista) e clique em Calcular. Para um enunciado inteiro, use Importar.</p><div data-box class="cu-mt"></div></div>'; CU.solverUI(el.querySelector('[data-box]'), { titulo: '', origem: 'calculadora', onSaved: (id) => { CU.state.sol = { kind: 'salva', id }; } }); return; }
      if (cur.kind === 'salva') { if (sl !== 'ok') { el.innerHTML = `<p class="cu-foot">${CU.statusMsg(sl, 'as soluções salvas')}</p>`; m.key = null; return; } const r = rowsOf('solucoes').find((x) => x.id === cur.id); const k = 'salva' + cur.id + (r ? r.criadoEm : 'x'); if (m.key === k) return; m.key = k; if (!r) { el.innerHTML = '<p class="cu-foot">Solução não encontrada (talvez excluída).</p>'; return; } viewSalva(el, r); return; }
      const k = 'lista' + cur.id + (CU.exItem(cur.id).x ? '1' : '0'); if (m.key === k) return; m.key = k; viewLista(el, cur.id);
    },
  });
  dash.draw('quadro', (tb) => {
    const p = CU.parse('resolucoes'); if (p.status !== 'ok') { tb.replaceChildren(); return; }
    tb.innerHTML = p.rows.map((r) => `<tr data-key="${encodeURIComponent(r.code)}"><td>${esc(r.code)}</td><td>${esc(r.resposta)}</td></tr>`).join('');
  });

  // =============== TEORIA
  ['teo-secao', 'teo-busca'].forEach((id) => { const e = document.getElementById(id); if (e) e.addEventListener('input', () => dash.draw('teo-list')); });
  const mark = (txt, terms) => { let h = esc(txt); terms.forEach((t) => { if (t.length < 2) return; const re = new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi'); h = h.replace(re, '<span class="cu-mark">$1</span>'); }); return h; };
  const snippet = (txt, terms) => { const f = CU.fold(txt); let k = -1; for (const t of terms) { k = f.indexOf(t); if (k >= 0) break; } if (k < 0) return ''; const a = Math.max(0, k - 60); return (a ? '…' : '') + txt.slice(a, k + 120).replace(/\s+/g, ' ') + '…'; };
  dash.draw('teo-list', (el) => {
    const N = dash.data('notas');
    const sec = val('teo-secao'), qs = val('teo-busca').trim(), terms = CU.fold(qs).split(/\s+/).filter(Boolean); const raw = qs.split(/\s+/).filter(Boolean);
    const hit = (s) => { const f = CU.fold(s); return terms.every((t) => f.includes(t)); };
    let h = '';
    // documentos importados como teoria: sempre no topo da lista, em qualquer seção escolhida (só a busca filtra),
    // do mais novo para o mais antigo. Antes ficavam depois dos 87 slides e sumiam quando havia uma seção escolhida.
    const I = rowsOf('importados').filter((r) => r.tipo === 'teoria' && (!terms.length || hit((r.titulo || '') + ' ' + (r.texto || '')))).sort((a, b) => String(b.criadoEm || '').localeCompare(String(a.criadoEm || '')));
    if (I.length || sec === 'imp') {
      const novo = (r) => Date.now() - (Date.parse(r.criadoEm || '') || 0) < 864e5;
      h += `<div class="cu-grp">Seus documentos importados (${I.length})</div>` + (I.map((r) => `<button type="button" class="cu-li ${CU.state.teoDoc === r.id ? 'on' : ''}" data-doc="${esc(r.id)}"><span class="t">${terms.length ? mark(r.titulo || '', raw) : esc(r.titulo)}</span><span class="s">${esc((r.formato || '').toUpperCase())} · ${esc(CU.when(r.criadoEm))}${novo(r) ? ' · <b>novo</b>' : ''}</span>${terms.length ? `<span class="cu-snip">${mark(snippet(r.texto || '', terms), raw)}</span>` : ''}</button>`).join('') || `<p class="cu-foot">${terms.length ? 'Nenhum documento importado com esses termos.' : 'Nenhum ainda. Importe teoria na aba Importar e exportar.'}</p>`);
    }
    // documentos de teoria que os colegas compartilharam (leituras.js), logo depois dos seus
    if (window.CUT) h += CUT.grupo(hit, terms, raw, mark, snippet);
    if (sec !== 'imp') {
      if (N.status !== 'ok') h += `<p class="cu-foot">${CU.statusMsg(N.status, 'as notas de aula')}</p>`;
      else {
        const xs = N.data.filter((r) => (!sec || String(r.secao) === sec) && (!terms.length || hit(r.titulo + ' ' + r.texto)));
        let last = null; xs.forEach((r) => { if (r.secaoNome !== last) { last = r.secaoNome; h += `<div class="cu-grp">${esc(r.secao !== '0' ? r.secao + '. ' : '')}${esc(r.secaoNome)}</div>`; } h += `<button type="button" class="cu-li ${!CU.state.teoDoc && CU.state.slide === r.slide ? 'on' : ''}" data-slide="${r.slide}"><span class="t">${terms.length ? mark(r.titulo, raw) : esc(r.titulo)}</span><span class="s">Slide ${r.slide}${r.lido === 'imagem' ? ' · transcrito da imagem' : ''}</span>${terms.length ? `<span class="cu-snip">${mark(snippet(r.texto, terms), raw)}</span>` : ''}</button>`; });
        if (!xs.length) h += '<p class="cu-foot">Nenhum slide com esses termos.</p>';
      }
    }
    el.innerHTML = h;
    el.querySelectorAll('[data-slide]').forEach((b) => (b.onclick = () => { CU.state.slide = +b.dataset.slide; CU.state.teoDoc = null; dash.draw('teo-view'); dash.draw('teo-list'); }));
    el.querySelectorAll('[data-doc]').forEach((b) => (b.onclick = () => { CU.state.teoDoc = b.dataset.doc; dash.draw('teo-view'); dash.draw('teo-list'); }));
    if (window.CUT) CUT.ligarLista(el);
  });
  dash.draw('teo-view', (el) => {
    if (window.CUT && CUT.ehTurma(CU.state.teoDoc)) { CUT.ver(el, CU.state.teoDoc); return; }
    if (CU.state.teoDoc) {
      const r = rowsOf('importados').find((x) => x.id === CU.state.teoDoc); if (!r) { el.innerHTML = dash.data('importados').status === 'ok' ? '<p class="cu-foot">Este documento não está guardado neste aparelho. Se você o importou em outro aparelho, entre com a mesma conta da turma nos dois para ele aparecer aqui.</p>' : '<p class="cu-foot">Carregando os documentos…</p>'; return; }
      el.innerHTML = `<div class="cu-card cu-pad"><div class="cu-crumb">Documento importado · ${esc((r.formato || '').toUpperCase())}${r.paginas ? ' · ' + esc(r.paginas) + ' p.' : ''} · ${esc(CU.when(r.criadoEm))}</div><h2 class="cu-h2">${esc(r.titulo)}</h2>${r.aprox ? '<p class="cu-foot">Texto extraído de .doc antigo de forma aproximada.</p>' : ''}${r.cortado ? '<p class="cu-foot">Texto muito longo: foi guardado só o início (180 mil caracteres).</p>' : ''}
        <div class="cu-row">${r.assetId ? `<a class="cu-btn cu-ghost" href="#" data-asset="${esc(r.assetId)}">Abrir original</a>` : ''}<button type="button" class="cu-btn cu-ghost" data-llm>Pedir explicação a uma LLM</button><button type="button" class="cu-btn cu-ghost" data-pdf>Exportar texto em PDF</button></div>
        ${window.CUT ? '<div class="cx-share cu-mt" data-share-teo></div>' : ''}
        <div class="cu-teo-text cu-mt" data-source="importados" data-where="id=${encodeURIComponent(r.id)}" data-field="texto">${esc(r.texto || '')}</div></div>`;
      el.querySelector('[data-llm]').onclick = () => CU.levarLLM('imp:' + r.id, 'explicar');
      if (window.CUT) CUT.botao(el.querySelector('[data-share-teo]'), r);
      el.querySelector('[data-pdf]').onclick = () => { const pdf = new CU.PDF(r.titulo); pdf.h1(r.titulo); pdf.text(r.texto || ''); CU.download('Custodio_teoria.pdf', pdf.bytes()); };
      return;
    }
    const N = dash.data('notas'); if (N.status !== 'ok') { el.innerHTML = `<p class="cu-foot">${CU.statusMsg(N.status, 'as notas de aula')}</p>`; return; }
    const r = N.data.find((x) => x.slide === CU.state.slide) || N.data[0]; if (!r) return; const sp = CU.A.sprites[r.sprite];
    el.innerHTML = `<div class="cu-card cu-pad" id="slide"><div class="cu-crumb">${esc(r.secao !== '0' ? r.secao + '. ' : '')}${esc(r.secaoNome)} · slide ${r.slide} de 87</div><h2 class="cu-h2">${esc(r.titulo)}</h2>
      <div class="cu-slide" role="img" aria-label="Imagem do slide ${r.slide} das Notas de Aula" style="background-image:url('${sp}');background-position:0 ${(r.pos / 9 * 100).toFixed(4)}%"></div>
      <div class="cu-teo-text cu-mt" data-source="notas" data-where="slide=${r.slide}" data-field="texto">${esc(r.texto)}</div>
      <p class="cu-foot">${r.lido === 'imagem' ? 'Conteúdo deste slide está em imagem: texto transcrito lendo o slide.' : 'Texto da camada de texto do PDF.'} <a href="${CU.A.notasPdf}#page=${r.slide}" target="_blank" rel="noopener">Abrir o PDF original neste slide</a></p>
      <div class="cu-row"><button type="button" class="cu-btn cu-ghost" data-nav="-1" ${r.slide <= 1 ? 'disabled' : ''}>‹ Slide anterior</button><button type="button" class="cu-btn cu-ghost" data-nav="1" ${r.slide >= 87 ? 'disabled' : ''}>Próximo slide ›</button><button type="button" class="cu-btn cu-ghost" data-llm>Pedir explicação a uma LLM</button></div></div>`;
    el.querySelectorAll('[data-nav]').forEach((b) => (b.onclick = () => { CU.state.slide = Math.min(87, Math.max(1, r.slide + +b.dataset.nav)); dash.draw('teo-view'); dash.draw('teo-list'); }));
    el.querySelector('[data-llm]').onclick = () => CU.levarLLM('slide:' + r.slide, 'explicar');
  });
  // abre um documento importado na aba Teoria e o deixa à vista (lista no topo; no celular, rola até o texto)
  CU.abrirDocTeoria = (id) => {
    CU.state.teoDoc = id;
    const b = document.getElementById('teo-busca'); if (b && b.value) b.value = '';
    CU.openTab('teoria'); dash.draw('teo-list'); dash.draw('teo-view');
    setTimeout(() => {
      const l = document.querySelector('.cu-teo-list'), v = document.querySelector('.cu-teo-view'); if (l) l.scrollTop = 0;
      const empilhado = l && v && l.getBoundingClientRect().bottom <= v.getBoundingClientRect().top + 1; // celular: lista em cima, texto embaixo
      const alvo = empilhado ? v : document.getElementById('cu-app'); if (alvo && alvo.scrollIntoView) alvo.scrollIntoView({ block: 'start' });
    }, 60);
  };

  // =============== ARTIGO
  const ART = { loaded: false, dirty: false, saving: false, at: null, err: null };
  const fields = () => [...document.querySelectorAll('[data-art-f]')]; const checks = () => [...document.querySelectorAll('[data-chk]')];
  document.querySelectorAll('.cu-step').forEach((b) => b.addEventListener('click', () => { CU.state.art = b.dataset.art; document.querySelectorAll('.cu-step').forEach((x) => x.classList.toggle('on', x === b)); document.querySelectorAll('[data-art-p]').forEach((p) => { p.hidden = p.dataset.artP !== b.dataset.art; }); }));
  let tSave = null; const touch = () => { ART.dirty = true; dash.draw('art-status'); clearTimeout(tSave); tSave = setTimeout(saveArt, 2500); };
  fields().forEach((f) => f.addEventListener('input', () => { touch(); dash.draw('wc'); }));
  checks().forEach((c) => c.addEventListener('change', touch));
  async function saveArt() {
    clearTimeout(tSave); if (ART.saving) return; ART.saving = true; dash.draw('art-status');
    const campos = {}; fields().forEach((f) => (campos[f.dataset.artF] = f.value)); const marc = {}; checks().forEach((c) => { if (c.checked) marc[c.dataset.chk] = true; });
    try { const em = new Date().toISOString(); ART.shownEm = em; await CU.saveMine('artigo', 'rascunho', { campos: JSON.stringify(campos), check: JSON.stringify(marc), em }); ART.dirty = false; ART.at = new Date(); ART.err = null; } catch (e) { ART.err = e && e.message ? e.message : 'falhou'; }
    ART.saving = false; dash.draw('art-status');
  }
  dash.onData(() => {
    if (ART.dirty || ART.saving) return; const d = dash.data('artigo'); if (d.status !== 'ok') return;
    const r = (d.data || []).find((x) => x.id === 'rascunho'); ART.loaded = true; if (!r || r.em === ART.shownEm) return; if (ART.shownEm && document.activeElement && document.activeElement.matches && document.activeElement.matches('[data-art-f]')) return; ART.shownEm = r.em; const campos = parseJ(r.campos, {}), marc = parseJ(r.check, {});
    fields().forEach((f) => { if (campos[f.dataset.artF] != null && document.activeElement !== f) f.value = campos[f.dataset.artF]; }); checks().forEach((c) => { c.checked = !!marc[c.dataset.chk]; });
    ART.at = r.em ? new Date(r.em) : null; dash.draw('wc'); dash.draw('art-status');
  });
  const words = (s) => (String(s).trim().match(/\S+/g) || []).length;
  dash.draw('wc', (el) => {
    const k = el.dataset.for; let n;
    if (k === 'resumo') n = ['rs_intro', 'rs_lacuna', 'rs_metodo', 'rs_result', 'rs_cient', 'rs_prat'].reduce((a, id) => { const f = document.querySelector(`[data-art-f="${id}"]`); return a + (f ? words(f.value) : 0); }, 0);
    else { const f = document.querySelector(`[data-art-f="${k}"]`); n = f ? (el.dataset.mode === 'linhas' ? f.value.split('\n').filter((l) => l.trim()).length : words(f.value)) : 0; }
    el.textContent = String(n) + (k === 'resumo' ? (n < 100 ? ' (abaixo de 100)' : n > 250 ? ' (acima de 250)' : ' (dentro do alvo)') : '');
  });
  dash.draw('art-status', (el) => { el.textContent = ART.saving ? 'Salvando…' : ART.err ? 'Não salvo: ' + ART.err : ART.dirty ? 'Alterações ainda não salvas (salva sozinho em segundos).' : ART.at ? 'Salvo em ' + ART.at.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) + '. Fica guardado só neste aparelho.' : 'Rascunho vazio. O que você escrever fica só neste aparelho.'; });
  const bs = document.getElementById('art-salvar'); if (bs) bs.addEventListener('click', saveArt);
  CU.ART_PARTES = [['congruencia', '1. Quadro de congruência', ['cq_titulo', 'cq_problema', 'cq_geral']], ['introducao', '2. Introdução', ['introducao']], ['referencial', '3. Referencial teórico', ['referencial']], ['metodologia', '4. Metodologia', ['metodologia']], ['resultados', '5. Resultados', ['resultados']], ['conclusao', '6. Conclusão', ['conclusao']], ['referencias', '7. Referências', ['referencias']], ['resumo', 'Resumo', ['rs_intro', 'rs_lacuna', 'rs_metodo', 'rs_result', 'rs_cient', 'rs_prat', 'rs_chaves']]];
  CU.artTexto = (parte) => { const f = (id) => { const e = document.querySelector(`[data-art-f="${id}"]`); return e ? e.value.trim() : ''; }; const p = CU.ART_PARTES.find((x) => x[0] === parte); if (!p) return ''; if (parte === 'congruencia') { const rows = [1, 2, 3].map((i) => ['a', 'b', 'c', 'd', 'e'].map((c) => f(`cq_${i}${c}`))).filter((r) => r.some(Boolean)); return `Título: ${f('cq_titulo')}\nQuestão-problema: ${f('cq_problema')}\nObjetivo geral: ${f('cq_geral')}\n` + rows.map((r, i) => `Objetivo específico ${i + 1}: ${r[0]} | Base teórica: ${r[1]} | Método: ${r[2]} | Coleta: ${r[3]} | Resultado esperado: ${r[4]}`).join('\n'); } return p[2].map(f).filter(Boolean).join('\n\n'); };
  const bp = document.getElementById('art-pdf'); if (bp) bp.addEventListener('click', () => CU.exportArtigo());
  CU.exportArtigo = () => { const pdf = new CU.PDF('Rascunho do artigo'); const tit = (document.querySelector('[data-art-f="cq_titulo"]') || {}).value || 'Rascunho do artigo'; pdf.h1(tit); pdf.small('Rascunho exportado do Custodio em ' + CU.hoje() + '. Estrutura do roteiro da ementa de Controle e Gestão de Custos.'); let n = 0; CU.ART_PARTES.forEach(([k, nome]) => { const t = CU.artTexto(k); if (!t.replace(/(Título|Questão-problema|Objetivo geral):\s*/g, '').trim()) return; n++; pdf.h2(nome); pdf.text(t); }); if (!n) { CU.say('O rascunho está vazio: nada para exportar.'); return; } CU.download('Custodio_artigo_rascunho.pdf', pdf.bytes()); };
  const bl = document.getElementById('art-llm'); if (bl) bl.addEventListener('click', () => CU.levarLLM('art:' + (CU.state.art === 'antes' ? 'congruencia' : CU.state.art), 'artigo'));

  // =============== LLMs
  const LLM = { claude: ['Claude', 'https://claude.ai/new', (q) => 'https://claude.ai/new?q=' + encodeURIComponent(q)], chatgpt: ['ChatGPT', 'https://chatgpt.com/', (q) => 'https://chatgpt.com/?q=' + encodeURIComponent(q)], gemini: ['Gemini', 'https://gemini.google.com/app', null] };
  CU.pref = () => { const d = rowsOf('prefs').find((r) => r.id === 'llm'); return (d && d.pref) || 'claude'; };
  document.querySelectorAll('input[name=llm-pref]').forEach((r) => r.addEventListener('change', async () => { const q = document.getElementById('llm-qual'); if (q) q.value = LLM[r.value][0]; dash.draw('llm-abrir'); try { await CU.saveMine('prefs', 'llm', { pref: r.value, em: new Date().toISOString() }); CU.say('LLM preferida: ' + LLM[r.value][0] + '.', 'ok'); } catch (e) { CU.saveErr(e); } }));
  let prefSet = false; dash.onData(() => { if (prefSet) return; const d = dash.data('prefs'); if (d.status !== 'ok') return; prefSet = true; const p = CU.pref(); document.querySelectorAll('input[name=llm-pref]').forEach((r) => { r.checked = r.value === p; }); const q = document.getElementById('llm-qual'); if (q) q.value = LLM[p][0]; dash.draw('llm-abrir'); });
  dash.draw('llm-contexto', (sel) => {
    const L = CU.parse('lista').rows, I = rowsOf('importados'), S = rowsOf('solucoes'), N = dash.data('notas').status === 'ok' ? dash.data('notas').data : [];
    const secs = [...new Map(N.map((r) => [r.secao, r.secaoNome])).entries()];
    const grp = (lab, opts) => (opts.length ? `<optgroup label="${esc(lab)}">${opts.join('')}</optgroup>` : '');
    const o = (v, t) => `<option value="${esc(v)}">${esc(t)}</option>`;
    sel.innerHTML = o('nenhum', 'Nada da base (só o complemento)') + grp('Lista de exercícios', L.map((r) => o('lista:' + r.code, r.code + ' · ' + r.titulo))) + grp('Exercícios complementares', CU.parse('complementares').rows.map((r) => o('lista:' + r.code, CU.codeLabel(r.code) + ' · ' + r.titulo))) + (CU.state.imp ? grp('Importação atual', CU.state.imp.itens.map((it, k) => o('item:' + k, it.titulo))) : '') + (CU.state.turmaAberta ? grp('Lista da turma: ' + CU.state.turmaAberta.nome, CU.state.turmaAberta.itens.map((it, k) => o('turma:' + CU.state.turmaAberta.id + '|' + k, it.titulo || 'Questão ' + (k + 1)))) : '') + grp('Documentos importados', I.map((r) => o('imp:' + r.id, r.titulo))) + (window.CUT ? grp('Documentos da turma', CUT.lista().filter((x) => x.texto).map((x) => o('leit:' + x.id, `${x.titulo} (${x.autorNome || 'colega'})`))) : '') +grp('Soluções salvas', S.map((r) => o('sol:' + r.id, r.titulo))) + grp('Teoria (seção inteira)', secs.filter((s) => s[0] !== '0').map(([k, n]) => o('teo:' + k, k + '. ' + n))) + grp('Artigo (seu rascunho)', CU.ART_PARTES.map(([k, n]) => o('art:' + k, n)));
    const want = CU.state.llmCtx; if (want && [...sel.options].some((x) => x.value === want)) sel.value = want; else if (want && want.startsWith('slide:')) { sel.insertAdjacentHTML('afterbegin', o(want, 'Slide ' + want.slice(6))); sel.value = want; } else if (want && want.startsWith('agua:') && window.CUAG) { sel.insertAdjacentHTML('afterbegin', o(want, CUAG.rotulo(want.slice(5)))); sel.value = want; }
    sel.onchange = () => { CU.state.llmCtx = sel.value; };
  });
  const CONV = ['Margem de contribuição = preço − custos e despesas variáveis; MC% = MC ÷ preço; marcação (mark-up) = MC ÷ custo variável unitário (slide 49).', 'Quando os percentuais incidem sobre o preço, preço = custo ÷ (1 − soma dos percentuais) (slides 37 e 49).', 'Ponto de equilíbrio contábil = custos fixos ÷ MC unitária; com vários produtos, MC média ponderada pelo mix. PE financeiro exclui depreciação e gastos não desembolsáveis; PE econômico inclui o custo de oportunidade do capital próprio (slide 46).', 'Margem de segurança = (receita total − receita no PE) ÷ receita total; alavancagem operacional = MC ÷ lucro operacional (slide 49).', 'Decisões especiais: só entra o que varia entre as opções; custo perdido não entra; com um fator limitante, prioriza-se a maior MC por unidade do recurso escasso; com mais de um, pesquisa operacional (slides 52–56).', 'Custo-padrão: variação de custo = (custo-padrão − custo real) × quantidade real; variação de quantidade = (quantidade-padrão − quantidade real) × custo-padrão; favorável quando real < padrão (slide 61). Variação de volume dos indiretos fixos = orçado a 100% da capacidade − real (slide 62).', 'Preço de transferência: pelo custo (de preferência padrão/orçado), de mercado ou negociado (slide 68).'];
  CU.CONV = CONV;
  CU.contextoTexto = (ctx) => {
    const [k, id] = [ctx.split(':')[0], ctx.slice(ctx.indexOf(':') + 1)];
    if (k === 'lista') { const { x, r, serie } = CU.exItem(id); return x ? { titulo: serie === 'comp' ? 'Exercício complementar ' + id.slice(2) + ' (material de estudo do Custodio, não é da lista dos professores)' : 'Exercício ' + id + ' da lista', texto: CU.enunText(x), solucao: r ? CU.blocksText(r.blocos) : '' } : null; }
    if (k === 'item' && CU.state.imp) { const it = CU.state.imp.itens[+id]; return it ? { titulo: it.titulo, texto: it.texto } : null; }
    if (k === 'turma') { const [lid, ix] = id.split('|'); const L = window.CUL && CUL.get(lid); const it = L && L.itens[+ix]; return it ? { titulo: `${L.num}. ${L.nome} – ${it.titulo || 'Questão ' + (+ix + 1)} (lista da turma, enviada por ${L.autorNome || 'colega'})`, texto: it.texto } : null; }
    if (k === 'imp') { const r = rowsOf('importados').find((x) => x.id === id); return r ? { titulo: r.titulo, texto: String(r.texto || '').slice(0, 30000) } : null; }
    if (k === 'leit') { const x = window.CUT && CUT.get(id); return x && x.texto ? { titulo: `${x.titulo} (documento da turma, enviado por ${x.autorNome || 'colega'})`, texto: String(x.texto).slice(0, 30000) } : null; }
    if (k === 'sol') { const r = rowsOf('solucoes').find((x) => x.id === id); return r ? { titulo: r.titulo, texto: r.enunciado || '', solucao: r.blocos ? CU.blocksText(parseJ(r.blocos, [])) : r.resposta || '' } : null; }
    if (k === 'teo' || k === 'slide') { const N = dash.data('notas').status === 'ok' ? dash.data('notas').data : []; const xs = N.filter((r) => (k === 'teo' ? String(r.secao) === id : String(r.slide) === id)); return xs.length ? { titulo: k === 'teo' ? 'Seção ' + id + ' das Notas de Aula (' + xs[0].secaoNome + ')' : 'Slide ' + id + ' das Notas de Aula', texto: xs.map((r) => `[Slide ${r.slide}] ${r.titulo}\n${r.texto}`).join('\n\n') } : null; }
    if (k === 'agua') return window.CUAG ? CUAG.contexto(id) : null;
    if (k === 'art') { const p = CU.ART_PARTES.find((x) => x[0] === id); return { titulo: 'Artigo – ' + (p ? p[1] : id), texto: CU.artTexto(id) || '(rascunho vazio)', parte: id }; }
    return null;
  };
  const ROTEIRO = { congruencia: 'Quadro de congruência', introducao: 'Introdução: contextualização, justificativa, questão-problema, objetivos e síntese metodológica', referencial: 'Referencial teórico ou revisão da literatura: tópicos principais contemplando objetivos (geral e específicos), metodologia e resultados dos autores', metodologia: 'Metodologia: completa, distribuída em tipologia, procedimentos, período e instrumentos de coleta de acordo com os objetivos propostos', resultados: 'Resultados: confronto dos estudos anteriores e a base teórica com os achados', conclusao: 'Conclusão: avaliando o alcance dos objetivos, as limitações, as contribuições e as propostas para pesquisas futuras', referencias: 'Referências', resumo: 'Resumo de 100 a 250 palavras: introdução (contexto, motivação, objetivo), originalidade (lacuna), metodologia, resultados, implicações científicas (e limitações) e implicações práticas e sociais; 3 a 5 palavras-chave' };
  CU.montarPrompt = () => {
    const tarefa = val('llm-tarefa'), ctx = val('llm-contexto') || CU.state.llmCtx || 'nenhum', extra = val('llm-extra').trim(), word = (document.getElementById('llm-word') || {}).checked;
    const c = ctx === 'nenhum' ? null : CU.contextoTexto(ctx); const L = [];
    const papel = { resolver: 'resolver didaticamente o exercício abaixo', conferir: 'conferir a solução abaixo, número por número', explicar: 'explicar o conteúdo abaixo', quiz: 'criar questões de estudo sobre o conteúdo abaixo', artigo: 'revisar a parte do artigo abaixo', livre: 'atender ao pedido abaixo' }[tarefa] || 'ajudar';
    L.push(`Você é professor de Controle e Gestão de Custos de um mestrado profissional (PPAC-PROF/UFC, turma COGERH 2026.2) e vai ${papel} para um aluno.`);
    if (tarefa !== 'artigo') {
      L.push('', 'Regras:', '1. Siga as convenções das Notas de Aula da disciplina (Profs. Hugo Santana de Figueirêdo Junior e Jackeline Lucas Souza). Onde os slides não tratarem do tema, use Padoveze e Martins e diga que é complemento.', '2. Mostre cada passo: fórmula, valores substituídos e resultado. Use tabelas quando ajudarem.', '3. Se o enunciado for ambíguo ou tiver erro, mostre as leituras possíveis e o resultado de cada uma; não escolha em silêncio.', '4. Separe o que está no enunciado do que é premissa sua.', '5. Confira todas as contas (de preferência executando código) antes de responder.', '6. Termine com uma linha "Resposta:" com os resultados finais.');
      if (word) L.push('7. Apresente também o resultado em arquivo Word, como pede o prompt dos professores na lista.');
      L.push('', 'Convenções da disciplina:', ...CONV.map((x) => '- ' + x));
    }
    if (tarefa === 'conferir') L.push('', 'Para cada número da solução, diga se confere. Aponte qualquer divergência com o cálculo correto e a convenção que justifica. Não reescreva o que estiver certo.');
    if (tarefa === 'explicar') L.push('', 'Explique primeiro nos termos e exemplos do próprio material; depois, se ajudar, dê uma analogia marcada como analogia. Termine com uma pergunta para eu checar se entendi.');
    if (tarefa === 'quiz') L.push('', 'Crie 6 questões (2 de memória, 2 de compreensão, 2 de aplicação com números), cada uma com o trecho do material em que se apoia. Coloque o gabarito separado, no fim.');
    if (tarefa === 'artigo') { const p = c && c.parte; L.push('', 'Roteiro de elaboração do artigo teórico-empírico da ementa: 1. Quadro de congruência; 2. Introdução: contextualização, justificativa, questão-problema, objetivos e síntese metodológica; 3. Referencial teórico: tópicos principais contemplando objetivos, metodologia e resultados dos autores; 4. Metodologia: tipologia, procedimentos, período e instrumentos de coleta de acordo com os objetivos; 5. Resultados: confronto dos estudos anteriores e da base teórica com os achados; 6. Conclusão: alcance dos objetivos, limitações, contribuições e pesquisas futuras; 7. Referências.', p ? 'Parte em revisão: ' + (ROTEIRO[p] || p) + '.' : '', 'Orientações dos slides 83–87 (Borja, 2014): originalidade (lacuna), estrutura do periódico/evento, ordem de escrita (metodologia, resultados, discussão, conclusão, introdução, resumo, título), revisão da literatura só com o que sustenta a originalidade, metodologia replicável, até cerca de 30 referências todas citadas.', '', 'Como revisar: aponte o que falta em relação ao roteiro, frases vagas, afirmações sem fonte e incoerências com o quadro de congruência. Sugira reescrita só dos trechos com problema, mostrando antes e depois, e mantenha a minha voz. Não invente referências: se faltar fonte, diga que falta.'); }
    if (c) { L.push('', `${c.titulo}:`, '<<<', c.texto || '(sem texto)', '>>>'); if (c.solucao && (tarefa === 'conferir' || tarefa === 'resolver')) L.push('', tarefa === 'conferir' ? 'Solução a conferir (do Custodio):' : 'Solução do Custodio, só para comparar depois de resolver por conta própria:', '<<<', c.solucao, '>>>'); }
    if (extra) L.push('', 'Pedido adicional: ' + extra);
    return L.join('\n');
  };
  const gerar = () => { const t = CU.montarPrompt(); const p = document.getElementById('llm-prompt'); if (p) p.value = t; dash.draw('llm-abrir'); return t; };
  const bg = document.getElementById('llm-gerar'); if (bg) bg.addEventListener('click', gerar);
  const copiar = async (silent) => { const p = document.getElementById('llm-prompt'); if (!p || !p.value) { if (!silent) CU.say('Gere o pedido primeiro.'); return false; } try { await navigator.clipboard.writeText(p.value); if (!silent) CU.say('Pedido copiado.', 'ok'); return true; } catch (e) { p.focus(); p.select(); if (!silent) CU.say('Não consegui copiar sozinho: o texto está selecionado, use Ctrl+C.'); return false; } };
  const bc = document.getElementById('llm-copiar'); if (bc) bc.addEventListener('click', () => copiar(false));
  dash.draw('llm-abrir', (el) => {
    const t = val('llm-prompt'); const pref = (document.querySelector('input[name=llm-pref]:checked') || {}).value || CU.pref(); const order = [pref, ...Object.keys(LLM).filter((k) => k !== pref)];
    el.innerHTML = order.map((k) => { const [nome, base, fq] = LLM[k]; const href = t && fq && t.length <= 6000 ? fq(t) : base; return `<a class="cu-btn ${k === pref ? '' : 'cu-ghost'}" href="${esc(href)}" target="_blank" rel="noopener" data-open="${k}">Abrir no ${esc(nome)}</a>`; }).join('') + `<span class="cu-foot">${t && t.length > 6000 ? 'Pedido longo: ele é copiado ao abrir; cole na conversa.' : 'Claude e ChatGPT abrem com o pedido escrito; no Gemini, cole (é copiado ao abrir).'}</span>`;
    el.querySelectorAll('[data-open]').forEach((a) => a.addEventListener('click', () => { copiar(true); const q = document.getElementById('llm-qual'); if (q) q.value = LLM[a.dataset.open][0]; }));
  });
  CU.levarLLM = (ctx, tarefa) => { CU.state.llmCtx = ctx; CU.openTab('llms'); const t = document.getElementById('llm-tarefa'); if (t) t.value = tarefa || (ctx.startsWith('lista:') || ctx.startsWith('item:') || ctx.startsWith('turma:') ? 'resolver' : ctx.startsWith('art:') ? 'artigo' : 'explicar'); dash.draw('llm-contexto'); setTimeout(gerar, 0); const s = document.getElementById('llms'); if (s && s.scrollIntoView) s.scrollIntoView({ block: 'start' }); };
  const bsv = document.getElementById('llm-salvar'); if (bsv) bsv.addEventListener('click', async () => {
    const resp = val('llm-resposta').trim(); if (!resp) { CU.say('Cole a resposta da LLM antes de salvar.'); return; } const ctx = val('llm-contexto'); const c = ctx && ctx !== 'nenhum' ? CU.contextoTexto(ctx) : null;
    const row = { titulo: (val('llm-titulo').trim() || (c ? c.titulo : 'Resposta de LLM')).slice(0, 160), origem: 'llm', metodo: 'llm', llm: val('llm-qual'), tema: val('llm-tarefa'), enunciado: c ? String(c.texto || '').slice(0, 20000) : '', resposta: resp.slice(0, 150000), contexto: ctx || '', pedido: val('llm-prompt').slice(0, 30000), criadoEm: new Date().toISOString() };
    const id = CU.newId(); try { await CU.saveShared('solucoes', row, id); CU.say('Resposta salva em Soluções.', 'ok'); const a = document.getElementById('llm-resposta'); if (a) a.value = ''; CU.state.sol = { kind: 'salva', id }; } catch (e) { CU.saveErr(e); }
  });

  // =============== IMPORTAR
  // Regras (refeitas em 28/11/2026):
  // 1) lê UMA fonte por vez: a última que você mexeu (arquivo ou texto colado); a linha "Vai ler" diz qual;
  // 2) "Descobrir sozinho" decide entre exercícios e teoria e diz por quê; dá para trocar com um toque;
  // 3) o quadro de resultado mostra sempre o material que acabou de entrar, nunca o anterior;
  // 4) depois de importar, o formulário é limpo (arquivo, texto, título e tipo).
  const IMP = { fonte: null, status: '' };
  const fi = document.getElementById('imp-arquivo'), ta = document.getElementById('imp-texto'), bLer = document.getElementById('imp-ler');
  const arquivo = () => (fi && fi.files && fi.files[0]) || null;
  const colado = () => (ta ? ta.value.trim() : '');
  const fonteAtual = () => { const f = arquivo(), t = colado(); if (IMP.fonte === 'arquivo' && f) return 'arquivo'; if (IMP.fonte === 'texto' && t) return 'texto'; return f ? 'arquivo' : t ? 'texto' : null; };
  const setSt = (t) => { IMP.status = t; dash.draw('imp-status'); };
  dash.draw('imp-status', (el) => { el.textContent = IMP.status; });
  dash.draw('imp-fonte', (el) => {
    const f = fonteAtual();
    el.innerHTML = f === 'arquivo' ? `Vai ler: <b>o arquivo ${esc(arquivo().name)}</b>${colado() ? ' (o texto colado fica de fora)' : ''}`
      : f === 'texto' ? `Vai ler: <b>o texto colado</b> (${colado().length.toLocaleString('pt-BR')} caracteres)` : 'Escolha um arquivo ou cole um texto.';
  });
  if (fi) fi.addEventListener('change', () => { IMP.fonte = 'arquivo'; dash.draw('imp-fonte'); });
  if (ta) ta.addEventListener('input', () => { IMP.fonte = 'texto'; if (fi && fi.value) fi.value = ''; dash.draw('imp-fonte'); });
  const limparForm = () => { if (fi) fi.value = ''; if (ta) ta.value = ''; const t = document.getElementById('imp-titulo'); if (t) t.value = ''; const a = document.querySelector('input[name=imp-tipo][value=auto]'); if (a) a.checked = true; IMP.fonte = null; dash.draw('imp-fonte'); };

  // exercício ou teoria? (pistas simples, explicadas ao usuário; ele pode trocar)
  CU.tipoDoTexto = function (text) {
    const f = CU.fold(text);
    const cab = CU.separarExercicios(text).filter((x) => /^\s*(exerc|quest|problema|caso)/i.test(CU.fold(x.titulo))).length;
    const pedidos = (f.match(/\b(calcule|calcular|determine|apure|elabore|demonstre|classifique|identifique|indique|responda|pede-se|qual (e|o|a|sera|seria)|quanto (e|sera|seria|custa)|quais)\b/g) || []).length;
    const perg = (text.match(/\?/g) || []).length;
    const dinheiro = CU.numerosDoTexto(text).filter((n) => /R\$|\$/.test(n.raw)).length;
    if (cab >= 1 && pedidos + perg >= 1) return { tipo: 'exercicio', motivo: `achei ${cab} ${cab > 1 ? 'enunciados' : 'enunciado'} (Questão, Exercício…) com pedido de resposta` };
    if (pedidos >= 1 && dinheiro >= 2) return { tipo: 'exercicio', motivo: `achei pedido de cálculo ("calcule", "determine"…) e ${dinheiro} valores em dinheiro` };
    if (cab >= 2) return { tipo: 'exercicio', motivo: `achei ${cab} enunciados numerados` };
    return { tipo: 'teoria', motivo: 'não achei enunciados de questão nem pedidos de cálculo' };
  };
  const tituloDoTexto = (t) => { const l = String(t).split('\n').map((x) => x.trim()).find((x) => x.length > 3) || ''; if (!l) return 'Texto colado ' + CU.hoje(); return l.length <= 80 ? l.replace(/[.:;]+$/, '') : l.slice(0, 80).replace(/\s+\S*$/, '') + '…'; };

  async function importar() {
    const fonte = fonteAtual(); if (!fonte) { setSt('Escolha um arquivo ou cole um texto.'); return; }
    const escolha = (document.querySelector('input[name=imp-tipo]:checked') || {}).value || 'auto';
    const file = fonte === 'arquivo' ? arquivo() : null;
    bLer.disabled = true;
    try {
      let ex = { text: colado(), pages: null, formato: 'texto' };
      if (file) { setSt('Lendo ' + file.name + '…'); ex = await CU.extract(file); }
      const text = String(ex.text || '').replace(/\u0000/g, '').trim();
      if (text.length < 20) { CU.state.imp = null; CU.state.impRes = null; dash.draw('imp-itens'); setSt(file && ex.formato === 'pdf' ? 'Não achei texto neste PDF: provavelmente é escaneado (imagem). Cole o texto no campo abaixo.' : 'O texto está vazio ou curto demais.'); bLer.disabled = false; return; }
      const det = CU.tipoDoTexto(text); const tipo = escolha === 'auto' ? det.tipo : escolha;
      const titulo = (val('imp-titulo').trim() || (file ? file.name.replace(/\.[^.]+$/, '') : tituloDoTexto(text))).slice(0, 160);
      let assetId = '';
      if (file && (document.getElementById('imp-guardar') || {}).checked) { try { const assets = await claude.use('assets'); if (assets) { setSt('Guardando o original…'); const r = await assets.upload(file); assetId = r && r.id ? r.id : ''; } } catch (e) { CU.say('O texto foi lido, mas o arquivo original não foi guardado (' + (e && e.message ? e.message : e) + ').', 'bad'); } }
      const id = CU.newId();
      const row = { tipo, titulo, texto: text.slice(0, 180000), cortado: text.length > 180000, origem: file ? file.name : 'texto colado', formato: ex.formato, paginas: ex.pages || '', aprox: !!ex.aprox, assetId, criadoEm: new Date().toISOString() };
      // só diz "Pronto" se o documento ficou mesmo guardado; se não, avisa e mantém o formulário para tentar de novo
      let erro = null; try { await CU.saveShared('importados', row, id); } catch (e) { erro = e; }
      if (erro || !rowsOf('importados').some((x) => x.id === id)) {
        CU.state.impRes = null; CU.state.imp = null; dash.draw('imp-itens');
        setSt(`Não consegui guardar "${titulo}" neste aparelho${erro && erro.message ? ' (' + erro.message + ')' : ''}, então ele ainda não está na aba ${tipo === 'teoria' ? 'Teoria' : 'de exercícios'}. O formulário continua preenchido: toque em Ler e processar de novo. Se repetir, saia da janela anônima ou libere espaço no aparelho.`);
        CU.saveErr(erro); bLer.disabled = false; return;
      }
      mostrar(id, row, escolha === 'auto' ? det : null, true);
      limparForm();
    } catch (e) { setSt('Não consegui ler: ' + (e && e.message ? e.message : e)); }
    bLer.disabled = false;
  }
  if (bLer) bLer.addEventListener('click', importar);

  // mostra no quadro de resultado o material indicado (sempre substitui o anterior)
  function mostrar(id, row, det, rolar) {
    const R = { id, tipo: row.tipo, titulo: row.titulo, texto: row.texto || '', paginas: row.paginas, aprox: row.aprox, det, ver: Date.now(), calc: {} };
    if (R.tipo === 'teoria') {
      CU.state.imp = null; CU.state.teoDoc = id;
      setSt(`Pronto: "${R.titulo}" entrou na aba Teoria, no topo da lista, em "Seus documentos importados" (${R.texto.length.toLocaleString('pt-BR')} caracteres${R.paginas ? ', ' + R.paginas + ' páginas' : ''}).`);
    } else {
      let itens = CU.separarExercicios(R.texto); if (!itens.length) itens = [{ titulo: R.titulo, texto: R.texto }];
      itens = itens.slice(0, 40).map((it) => Object.assign(it, { sug: CU.classificar(it.texto).slice(0, 3).map((x) => x.id) }));
      R.itens = itens; CU.state.imp = { id, titulo: R.titulo, itens, ver: R.ver };
      const n = itens.length, rec = itens.filter((it) => it.sug.length).length;
      setSt(`Pronto: "${R.titulo}" tem ${n} ${n > 1 ? 'questões' : 'questão'}${R.paginas ? ' em ' + R.paginas + ' páginas' : ''}; tema reconhecido em ${rec}. Toque em Resolver na questão que quiser.`);
    }
    CU.state.impRes = R; dash.draw('imp-itens'); dash.draw('imp-docs'); dash.draw('llm-contexto'); dash.draw('teo-list'); dash.draw('teo-view');
    if (rolar) setTimeout(() => { const el = document.querySelector('[data-draw="imp-itens"]'); if (el && el.firstElementChild) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
  }
  async function trocarTipo() {
    const R = CU.state.impRes; if (!R) return; const novo = R.tipo === 'teoria' ? 'exercicio' : 'teoria';
    const row = rowsOf('importados').find((x) => x.id === R.id) || { titulo: R.titulo, texto: R.texto, paginas: R.paginas };
    const upd = Object.assign({}, row, { tipo: novo }); delete upd.id;
    try { await CU.saveShared('importados', upd, R.id); } catch (e) { CU.saveErr(e); return; }
    mostrar(R.id, upd, null, true); CU.say(novo === 'teoria' ? 'Agora está na aba Teoria.' : 'Agora está como exercícios.', 'ok');
  }

  dash.draw('imp-itens', {
    mount: () => ({ ver: null }),
    update: (el, m) => {
      const R = CU.state.impRes; if (!R) { if (m.ver !== 'none') { m.ver = 'none'; el.replaceChildren(); } return; } if (m.ver === R.ver) return; m.ver = R.ver;
      const porque = R.det ? `<p class="cu-imp-det">Entendi como <b>${R.tipo === 'teoria' ? 'teoria' : 'exercícios'}</b>: ${esc(R.det.motivo)}.</p>` : '';
      const trocar = `<button type="button" class="cu-btn cu-ghost" data-trocar>${R.tipo === 'teoria' ? 'Não é teoria: tratar como exercícios' : 'Não são exercícios: mandar para a Teoria'}</button>`;
      if (R.tipo === 'teoria') {
        const prev = R.texto.length > 900 ? R.texto.slice(0, 900).replace(/\s+\S*$/, '') + '…' : R.texto;
        el.innerHTML = `<div class="cu-card cu-pad cu-imp-res"><div class="cu-row"><span class="cu-chip ok">Teoria</span><h2 class="cu-h2">${esc(R.titulo)}</h2></div>${porque}
          <p class="cu-foot">Está na aba Teoria, no topo da lista, em <b>Seus documentos importados</b> (aparece em qualquer seção escolhida) e entra na busca. ${window.CUC && CUC.isMember && CUC.isMember() ? 'Vai também para os seus outros aparelhos pela conta da turma.' : 'Fica guardado neste aparelho; para vê-lo também no celular ou no computador, entre com a conta da turma nos dois (Início → Turma e sincronização).'}</p><div class="cu-imp-txt">${esc(prev)}</div>
          <div class="cu-row cu-mt"><button type="button" class="cu-btn" data-ir-teoria>Abrir na aba Teoria</button>${trocar}</div>
          ${window.CUT ? '<div class="cx-share cu-mt" data-share-teo></div>' : ''}</div>`;
        el.querySelector('[data-ir-teoria]').onclick = () => CU.abrirDocTeoria(R.id);
        if (window.CUT) CUT.botao(el.querySelector('[data-share-teo]'), rowsOf('importados').find((x) => x.id === R.id) || { id: R.id, titulo: R.titulo, texto: R.texto, paginas: R.paginas });
        el.querySelector('[data-trocar]').onclick = trocarTipo;
        return;
      }
      el.innerHTML = `<div class="cu-card cu-pad cu-imp-res"><div class="cu-row"><span class="cu-chip ok">Exercícios</span><h2 class="cu-h2">${esc(R.titulo)}</h2></div>${porque}
        <p class="cu-foot">Cada questão foi separada pelo título (Questão, Exercício, 1)…) e o tema veio das palavras do enunciado. Em Resolver, a calculadora abre com os números que consegui ler: confira, calcule e salve.</p>
        <div class="cu-row cu-mt"><button type="button" class="cu-btn" data-salvar-todas disabled>Salvar as calculadas em Soluções</button>${trocar}<span class="cu-foot" data-resumo></span></div>
        ${window.CUL ? '<div class="cx-share" data-share></div>' : ''}
        ${R.itens.map((it, k) => `<div class="cu-imp-it" data-it="${k}"><div class="cu-row"><b>${esc(it.titulo)}</b>${it.sug.length ? it.sug.map((s, j) => `<span class="cu-chip ${j ? '' : 'ok'}">${esc(CU.SOLVERS[s].nome)}</span>`).join('') : '<span class="cu-chip warn">tema não reconhecido</span>'}<span class="cu-chip" data-est hidden></span></div><details><summary class="cu-foot">Ver enunciado</summary><div class="cu-imp-txt">${esc(it.texto)}</div></details><div class="cu-row" data-acoes><button type="button" class="cu-btn" data-resolver>Resolver com calculadora</button><button type="button" class="cu-btn cu-ghost" data-llm>Resolver com LLM</button></div><div data-sv></div></div>`).join('')}</div>`;
      const resumo = () => {
        const xs = Object.values(R.calc), feitas = xs.filter((x) => x.res && !x.res.erro), pend = feitas.filter((x) => !x.salvo).length, salvas = xs.filter((x) => x.salvo).length;
        const b = el.querySelector('[data-salvar-todas]'); b.disabled = !pend; b.textContent = pend > 1 ? `Salvar as ${pend} calculadas em Soluções` : pend ? 'Salvar a calculada em Soluções' : 'Salvar as calculadas em Soluções';
        el.querySelector('[data-resumo]').textContent = feitas.length || salvas ? `${feitas.length} de ${R.itens.length} calculadas · ${salvas} em Soluções` : '';
        el.querySelectorAll('[data-it]').forEach((box) => { const x = R.calc[box.dataset.it], c = box.querySelector('[data-est]'); if (!x || !x.res || x.res.erro) { c.hidden = !(x && x.salvo); if (x && x.salvo) { c.className = 'cu-chip ok'; c.textContent = 'salva em Soluções'; } return; } c.hidden = false; c.className = x.salvo ? 'cu-chip ok' : 'cu-chip warn'; c.textContent = x.salvo ? 'salva em Soluções' : 'calculada · não salva'; });
      };
      el.querySelectorAll('[data-it]').forEach((box) => { const k = +box.dataset.it, it = R.itens[k];
        box.querySelector('[data-llm]').onclick = () => CU.levarLLM('item:' + k, 'resolver');
        box.querySelector('[data-resolver]').onclick = () => {
          box.querySelector('[data-acoes]').hidden = true; const st = (R.calc[k] = { ui: null, res: null, salvo: false });
          st.ui = CU.solverUI(box.querySelector('[data-sv]'), { solver: it.sug[0] || '', texto: it.texto, titulo: `${R.titulo} – ${it.titulo}`, origem: 'importado', importId: R.id, llm: () => CU.levarLLM('item:' + k, 'resolver'),
            onCalc: (res) => { st.res = res; st.salvo = false; resumo(); }, onSaved: () => { st.salvo = true; resumo(); } });
        }; });
      el.querySelector('[data-salvar-todas]').onclick = async () => { for (const x of Object.values(R.calc)) if (x.res && !x.res.erro && !x.salvo && x.ui) await x.ui.save(); resumo(); };
      el.querySelector('[data-trocar]').onclick = trocarTipo;
      resumo();
      const sh = el.querySelector('[data-share]');
      if (sh) {
        const pinta = () => {
          const lid = CUL.enviadas()[R.id], ja = lid && CUL.get(lid);
          if (ja) { sh.innerHTML = `<span class="cu-chip ok">na turma</span> Compartilhada como <b>${esc(ja.num + '. ' + ja.nome)}</b>. <button type="button" class="cu-btn cu-ghost cu-sm" data-ver>Abrir a lista</button>`; sh.querySelector('[data-ver]').onclick = () => CUL.abrir(lid); return; }
          if (!CUL.podeCompartilhar()) { sh.innerHTML = `<p class="cu-foot">Compartilhar com a turma: ${esc(CUL.motivoNao())}</p>`; return; }
          const nome = (window.CUC && CUC.nome()) || 'seu nome';
          sh.innerHTML = `<div class="cu-row"><button type="button" class="cu-btn" data-compart>Compartilhar com a turma como lista</button><span class="cu-foot">Aparece para todos como <b>${esc(nome)} – ${esc(CU.hoje())}</b>, depois da LISTA 1 e da LISTA COMPLEMENTAR, com ${R.itens.length > 1 ? 'as ' + R.itens.length + ' questões' : 'a questão'}.</span></div>`;
          const b = sh.querySelector('[data-compart]');
          b.onclick = async () => {
            if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Confirmar: compartilhar com a turma'; return; }
            b.disabled = true; b.textContent = 'Compartilhando…';
            const r = await CUL.compartilhar({ itens: R.itens, origem: R.titulo, importId: R.id });
            if (r.ok) { CU.say('Lista compartilhada com a turma: ' + r.titulo + '.', 'ok'); setTimeout(pinta, 400); } else { CU.say(r.msg, 'bad'); b.disabled = false; b.dataset.sure = ''; b.textContent = 'Compartilhar com a turma como lista'; }
          };
        };
        pinta();
      }
    },
  });
  dash.draw('imp-docs', (el) => {
    const d = dash.data('importados'); if (d.status !== 'ok') { el.innerHTML = `<p class="cu-foot">${CU.statusMsg(d.status, 'os documentos')}</p>`; return; }
    const xs = d.data.slice().sort((a, b) => String(b.criadoEm).localeCompare(String(a.criadoEm)));
    if (!xs.length) { el.innerHTML = '<p class="cu-foot">Nenhum documento importado ainda.</p>'; return; }
    const atual = CU.state.impRes && CU.state.impRes.id;
    el.innerHTML = `<div class="cu-tblw"><table class="cu-table" data-source="importados" data-row-key="id"><thead><tr><th data-field="titulo">Título</th><th data-field="tipo">Tipo</th><th data-field="formato">Formato</th><th data-field="criadoEm">Importado em</th><th>Ações</th></tr></thead><tbody>${xs.map((r) => `<tr data-key="${encodeURIComponent(r.id)}"><td>${esc(r.titulo)}${r.id === atual ? ' <span class="cu-chip ok">no quadro acima</span>' : ''}</td><td>${r.tipo === 'teoria' ? 'Teoria' : 'Exercícios'}</td><td>${esc((r.formato || '').toUpperCase())}${r.aprox ? ' (aprox.)' : ''}</td><td>${esc(CU.when(r.criadoEm))}</td><td><span class="cu-row">${r.assetId ? `<a class="cu-btn cu-ghost cu-sm" href="#" data-asset="${esc(r.assetId)}">Original</a>` : ''}<button type="button" class="cu-btn cu-ghost cu-sm" data-open="${esc(r.id)}">${r.tipo === 'teoria' ? 'Ler' : 'Abrir exercícios'}</button><button type="button" class="cu-btn cu-danger cu-sm" data-del="${esc(r.id)}">Excluir</button></span></td></tr>`).join('')}</tbody></table></div>`;
    el.querySelectorAll('[data-open]').forEach((b) => (b.onclick = () => { const r = xs.find((x) => x.id === b.dataset.open); if (!r) return; if (r.tipo === 'teoria') CU.abrirDocTeoria(r.id); else mostrar(r.id, r, null, true); }));
    el.querySelectorAll('[data-del]').forEach((b) => (b.onclick = async () => { if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Confirmar'; return; } try { await CU.delShared('importados', b.dataset.del); if (CU.state.impRes && CU.state.impRes.id === b.dataset.del) { CU.state.impRes = null; CU.state.imp = null; dash.draw('imp-itens'); setSt(''); } CU.say('Documento excluído deste aparelho.', 'ok'); } catch (e) { CU.saveErr(e); } }));
  });

  // =============== EXPORTAR
  document.querySelectorAll('[data-exp]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.exp;
    if (k === 'lista') return CU.exportQuestoes(CU.ORDER, 'Custodio_Lista_resolvida.pdf');
    if (k === 'resumo') { const p = CU.parse('resolucoes'); if (p.status !== 'ok') return CU.say('As resoluções ainda não carregaram.', 'bad'); const pdf = new CU.PDF('Quadro-resumo das respostas'); pdf.h1('Quadro-resumo das respostas da lista'); pdf.small('Resolução comentada para estudo, não oficial.'); pdf.table(['Questão', 'Resposta'], p.rows.map((r) => [r.code, r.resposta])); return CU.download('Custodio_quadro_resumo.pdf', pdf.bytes()); }
    if (k === 'salvas') { const S = rowsOf('solucoes'); if (!S.length) return CU.say('Ainda não há soluções salvas.'); const pdf = new CU.PDF('Soluções salvas'); pdf.h1('Soluções salvas no Custodio'); pdf.small(S.length + ' soluções · exportado em ' + CU.hoje()); S.forEach((r, i) => { if (i) pdf.newPage(); pdf.h1(r.titulo || 'Solução'); pdf.small((r.metodo === 'llm' ? 'LLM: ' + (r.llm || '') : 'Calculadora: ' + (r.tema || '')) + ' · ' + CU.when(r.criadoEm)); if (r.enunciado) { pdf.h2('Enunciado'); pdf.text(r.enunciado); } pdf.h2('Solução'); const bl = parseJ(r.blocos, null); if (bl) CU.blocksToPDF(pdf, bl); else pdf.text(r.resposta || ''); }); return CU.download('Custodio_solucoes_salvas.pdf', pdf.bytes()); }
    if (k === 'teoria') { const d = dash.data('notas'); if (d.status !== 'ok') return CU.say('As notas ainda não carregaram.', 'bad'); const pdf = new CU.PDF('Notas de Aula – texto'); pdf.h1('Notas de Aula – Controle e Gestão de Custos (v. 06/11/2026)'); pdf.small('Texto dos 87 slides (camada de texto do PDF; slides em imagem transcritos). Material dos Profs. Hugo Santana de Figueirêdo Junior e Jackeline Lucas Souza. O PDF original está na aba Início.'); let last = null; d.data.forEach((r) => { if (r.secaoNome !== last) { last = r.secaoNome; pdf.h1((r.secao !== '0' ? r.secao + '. ' : '') + r.secaoNome); } pdf.h2('Slide ' + r.slide + ' · ' + r.titulo); pdf.text(r.texto); }); return CU.download('Custodio_teoria_notas_de_aula.pdf', pdf.bytes()); }
    if (k === 'artigo') return CU.exportArtigo();
    if (k === 'backup') { const dump = { app: 'Custodio', tipo: 'backup', versao: 1, exportadoEm: new Date().toISOString(), solucoes: rowsOf('solucoes'), importados: rowsOf('importados'), artigo: rowsOf('artigo'), progresso: rowsOf('progresso'), prefs: rowsOf('prefs') }; return CU.download('Custodio_backup.json', JSON.stringify(dump, null, 2)); }
  }));
})();
