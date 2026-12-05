/* Custodio · home-c.js — Início no estilo "App de estudo": trilha (Exercícios ou Teoria, com as listas numeradas), para hoje, blocos, navegação de celular e avatar. */
(function () {
  'use strict';
  const CU = window.CU, esc = CU.esc;
  // bloco da lista -> [seção das Notas de Aula, primeiro slide]; VI (divisional) é a seção 7 e VII (custo padrão) a 6
  const SEC = { I: [1, 4], II: [2, 15], III: [3, 33], IV: [4, 41], V: [5, 50], VI: [7, 63], VII: [6, 57] };
  const svg = (d) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICON = { ex: svg('<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>'), teo: svg('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/>'), art: svg('<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h6"/>'), ok: svg('<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>') };
  const curto = (t, n) => { t = String(t || '').replace(/\s*\(.*?\)\s*/g, ' ').trim(); n = n || 30; return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t; };
  const estado = () => {
    const L = CU.parse('lista'), P = CU.progresso(); const rows = L.status === 'ok' ? L.rows : [];
    return { L, P, rows, feitas: rows.filter((r) => P[r.code]).length, total: rows.length, prox: rows.find((r) => !P[r.code]) || null };
  };
  const blocoNome = (b) => { const x = CU.BLOCOS.find((k) => k[0] === b); return x ? x[1] : ''; };

  function bind(el) {
    el.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => CU.goEx(b.dataset.go)));
    el.querySelectorAll('[data-abrir]').forEach((b) => (b.onclick = () => CU.openTab(b.dataset.abrir)));
    el.querySelectorAll('[data-estudo]').forEach((b) => (b.onclick = () => { const cb = document.getElementById('modo-estudo'); if (cb && !cb.checked) { cb.checked = true; cb.dispatchEvent(new Event('change')); } const s = estado(); CU.goEx(s.prox ? s.prox.code : CU.ORDER[0]); }));
    el.querySelectorAll('[data-teo]').forEach((b) => (b.onclick = () => { CU.state.slide = +b.dataset.teo; CU.state.teoDoc = null; const sel = document.getElementById('teo-secao'); if (sel) sel.value = b.dataset.sec || ''; CU.openTab('teoria'); dash.draw('teo-list'); dash.draw('teo-view'); }));
    el.querySelectorAll('[data-art]').forEach((b) => (b.onclick = () => { CU.openTab('artigo'); const st = document.querySelector(`.cu-step[data-art="${b.dataset.art}"]`); if (st) st.click(); }));
  }

  // ondas azul-clarinhas no pé do cartão (efeito do Portal PPAC, em tons claros)
  const ONDAS = '<div class="cx-ondas" aria-hidden="true"><svg viewBox="0 24 150 28" preserveAspectRatio="none" focusable="false"><defs><path id="cx-onda" d="M-160 44c30 0 58-18 88-18s 58 18 88 18 58-18 88-18 58 18 88 18 v44h-352z"/></defs><g class="cx-parallax"><use href="#cx-onda" x="48" y="0" fill="rgba(186,226,255,.30)"/><use href="#cx-onda" x="48" y="3" fill="rgba(160,214,255,.24)"/><use href="#cx-onda" x="48" y="5" fill="rgba(214,238,255,.18)"/><use href="#cx-onda" x="48" y="7" fill="rgba(200,232,255,.36)"/></g></svg></div>';
  const ICO_EX = svg('<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>'), ICO_TEO = svg('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/>');
  CU.state.trilha = CU.state.trilha || '';
  dash.draw('hero', (el) => {
    const s = estado(); if (s.L.status !== 'ok') { el.innerHTML = `<p>${CU.statusMsg(s.L.status, 'a lista')}</p>`; return; }
    const c = 2 * Math.PI * 50, aberto = CU.state.trilha === 'ex';
    let lst = '';
    if (aberto) {
      const C = CU.parse('complementares').rows, fC = C.filter((r) => s.P[r.code]).length;
      const li = (n, attr, nome, sub) => `<li><button type="button" class="cx-lst" ${attr}><span class="cx-lst-n">${n}</span><span class="cx-lst-t"><b>${esc(nome)}</b><small>${sub}</small></span><span class="cx-lst-go" aria-hidden="true">›</span></button></li>`;
      const T = window.CUL ? CUL.listas() : [];
      lst = `<div class="cx-lst-box"><ol class="cx-listas" aria-label="Listas de exercícios">${li(1, 'data-lst="lista"', CU.NOME_LISTA ? CU.NOME_LISTA.lista : 'LISTA 1 – Exercícios Professores', `${s.total} questões · ${s.feitas} ${s.feitas === 1 ? 'estudada' : 'estudadas'}${s.prox ? ' · continuar no ' + esc(s.prox.code) : ''}`)}${li(2, 'data-lst="comp"', CU.NOME_LISTA ? CU.NOME_LISTA.comp : 'LISTA COMPLEMENTAR', `${C.length || 20} questões${fC ? ' · ' + fC + (fC === 1 ? ' estudada' : ' estudadas') : ''} · feitas no Custodio a partir das Notas de Aula`)}${T.map((x) => li(x.num, `data-turma="${esc(x.id)}"`, x.nome, `${x.n || x.itens.length} ${(x.n || x.itens.length) === 1 ? 'questão' : 'questões'} · lista da turma, enviada por ${esc(x.autorNome || 'colega')}`)).join('')}</ol>${T.length ? '' : '<p class="cx-listas-nota">Quando um colega compartilhar exercícios pelo Importar, a lista dele aparece aqui como "Nome – data".</p>'}</div>`;
    }
    el.innerHTML = `<svg width="148" height="148" viewBox="0 0 120 120" role="img" aria-label="LISTA 1: ${s.feitas} de ${s.total} questões estudadas"><circle cx="60" cy="60" r="50" fill="none" stroke="#4A72E3" stroke-width="12"/>${s.feitas ? `<circle cx="60" cy="60" r="50" fill="none" stroke="#FFC24A" stroke-width="12" stroke-linecap="round" stroke-dasharray="${(c * s.feitas / s.total).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 60 60)"/>` : ''}<text x="60" y="58" text-anchor="middle" font-family="Manrope, sans-serif" font-size="28" font-weight="800" fill="#FFFFFF">${s.feitas}/${s.total}</text><text x="60" y="78" text-anchor="middle" font-family="Manrope, sans-serif" font-size="11" fill="#D6E1FF">estudadas</text></svg>
      <div class="h"><span class="cx-eyebrow">CONTROLE E GESTÃO DE CUSTOS · TURMA COGERH 2026.2</span><h1>Sua trilha em custos</h1></div>
      <p>${aberto ? 'Escolha a lista:' : 'O que você quer estudar agora?'}</p>
      <div class="cx-pills cx-trilha-op"><button type="button" class="${aberto ? 'cx-cta' : 'cx-cta-g'}" data-trilha="ex" aria-expanded="${aberto}">${ICO_EX}<span>Exercícios</span></button><button type="button" class="cx-cta-g" data-trilha="teo">${ICO_TEO}<span>Teoria</span></button></div>
      ${lst}${ONDAS}`;
    el.querySelector('[data-trilha="ex"]').onclick = () => { CU.state.trilha = aberto ? '' : 'ex'; dash.draw('hero'); if (!aberto) setTimeout(() => { const o = el.querySelector('.cx-listas'); if (o && o.getBoundingClientRect().bottom > innerHeight) o.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 30); };
    el.querySelector('[data-trilha="teo"]').onclick = () => { CU.openTab('teoria'); const t = document.getElementById('cu-app'); if (t && t.scrollIntoView) t.scrollIntoView({ block: 'start' }); };
    el.querySelectorAll('[data-lst]').forEach((b) => (b.onclick = () => { const sr = b.dataset.lst; if (sr === 'lista') CU.goEx(s.prox ? s.prox.code : CU.state.exLast.lista || 'I.1'); else CU.goEx(CU.state.exLast.comp || 'C-I.1'); }));
    el.querySelectorAll('[data-turma]').forEach((b) => (b.onclick = () => window.CUL && CUL.abrir(b.dataset.turma)));
  });

  dash.draw('hoje', (el) => {
    const s = estado(); if (s.L.status !== 'ok') { el.innerHTML = `<p class="cu-foot">${CU.statusMsg(s.L.status, 'a lista')}</p>`; return; }
    const it = [];
    if (s.prox) {
      it.push(`<button type="button" class="cx-item" data-go="${esc(s.prox.code)}"><span class="cx-ico">${ICON.ex}</span><span><b>Continuar o ${esc(s.prox.code)}</b><small>${esc(curto(s.prox.titulo, 44))}</small></span></button>`);
      const sec = SEC[s.prox.bloco]; const N = dash.data('notas');
      if (sec && N.status === 'ok') { const xs = N.data.filter((r) => String(r.secao) === String(sec[0])); if (xs.length) it.push(`<button type="button" class="cx-item" data-teo="${xs[0].slide}" data-sec="${sec[0]}"><span class="cx-ico">${ICON.teo}</span><span><b>Rever a teoria</b><small>${esc(xs[0].secaoNome)} · slides ${xs[0].slide} a ${xs[xs.length - 1].slide}</small></span></button>`); }
    } else it.push(`<button type="button" class="cx-item" data-abrir="exercicios"><span class="cx-ico">${ICON.ok}</span><span><b>Lista concluída</b><small>Refaça os testes rápidos no modo estudo</small></span></button>`);
    const partes = CU.ART_PARTES || []; const vazio = (k) => !String(CU.artTexto ? CU.artTexto(k) : '').replace(/(Título|Questão-problema|Objetivo geral):\s*/g, '').trim();
    const k = partes.findIndex((p) => vazio(p[0]));
    if (k >= 0) it.push(`<button type="button" class="cx-item" data-art="${esc(partes[k][0])}"><span class="cx-ico">${ICON.art}</span><span><b>Artigo: ${esc(partes[k][1].replace(/^\d+\.\s*/, ''))}</b><small>Roteiro da ementa · ${k < 7 ? 'parte ' + (k + 1) + ' de 7' : 'resumo'}</small></span></button>`);
    else it.push(`<button type="button" class="cx-item" data-abrir="artigo"><span class="cx-ico">${ICON.art}</span><span><b>Artigo: revisar o texto</b><small>Todas as partes do roteiro têm rascunho</small></span></button>`);
    el.innerHTML = it.join(''); bind(el);
  });

  dash.draw('blocos-c', (el) => {
    const s = estado(); if (s.L.status !== 'ok') { el.innerHTML = `<p class="cu-foot">${CU.statusMsg(s.L.status, 'a lista')}</p>`; return; }
    el.innerHTML = CU.BLOCOS.map(([b, nome]) => {
      const xs = s.rows.filter((r) => r.bloco === b), f = xs.filter((r) => s.P[r.code]).length, alvo = xs.find((r) => !s.P[r.code]) || xs[0];
      return `<button type="button" class="cx-bloco" data-go="${esc(alvo ? alvo.code : '')}" aria-label="Bloco ${esc(b)}, ${esc(nome)}: ${f} de ${xs.length} estudadas"><span class="top"><span class="cx-num">${esc(b)}</span>${f === xs.length && xs.length ? '<span class="cx-ok">completo</span>' : ''}</span><span class="cx-nome">${esc(nome)}</span><span class="cx-sub">${f} de ${xs.length} ${xs.length > 1 ? 'questões' : 'questão'}</span><span class="cx-bar8"><i style="width:${xs.length ? Math.round(f / xs.length * 100) : 0}%"></i></span></button>`;
    }).join('');
    bind(el);
  });

  dash.draw('avatar', (el) => {
    const u = window.CUC && CUC.state && CUC.state.user;
    el.innerHTML = u ? esc(((u.displayName || u.email || '?').trim()[0] || '?').toUpperCase()) : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>';
    el.setAttribute('aria-label', u ? `Sua conta: ${u.email || ''}` : 'Entrar ou configurar este aparelho');
  });

  // ---------- elementos fixos
  document.querySelectorAll('[data-abrir]').forEach((b) => (b.onclick = () => CU.openTab(b.dataset.abrir)));
  document.querySelectorAll('.cu-tab-home').forEach((b) => b.addEventListener('click', () => CU.openTab('inicio')));
  const bvr = document.getElementById('cx-bv-rever'); if (bvr) bvr.addEventListener('click', () => { if (window.CUB) CUB.abrir(); });
  document.querySelectorAll('[data-llm-pick]').forEach((b) => b.addEventListener('click', () => {
    const r = document.querySelector(`input[name=llm-pref][value="${b.dataset.llmPick}"]`); if (r && !r.checked) { r.checked = true; r.dispatchEvent(new Event('change')); }
    CU.openTab('llms');
  }));
  const av = document.querySelector('.cx-avatar');
  if (av) av.addEventListener('click', () => { const u = window.CUC && CUC.state && CUC.state.user; if (!u && window.CUW) { CUW.abrir('conta'); return; } CU.openTab('inicio'); const t = document.getElementById('turma'); if (t && t.scrollIntoView) t.scrollIntoView({ block: 'start', behavior: 'smooth' }); });
  const cfg = document.getElementById('cx-config'); if (cfg) cfg.addEventListener('click', () => window.CUW && CUW.abrir());

  // menu "Mais" do celular: painel que desliza da esquerda, com fundo escurecido
  const mais = document.querySelector('.cx-mais'), menu = document.getElementById('cx-mais-menu'), fundo = document.getElementById('cx-mais-fundo');
  let fechando = null;
  const fechaMenu = (devolverFoco) => {
    if (!menu || menu.hidden) return;
    menu.classList.remove('aberto'); if (fundo) fundo.classList.remove('aberto'); if (mais) mais.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('cx-menu-aberto');
    clearTimeout(fechando); fechando = setTimeout(() => { menu.hidden = true; if (fundo) fundo.hidden = true; }, 230);
    if (devolverFoco === true && mais) mais.focus();
  };
  const abreMenu = () => {
    clearTimeout(fechando); menu.hidden = false; if (fundo) fundo.hidden = false; mais.setAttribute('aria-expanded', 'true');
    document.documentElement.classList.add('cx-menu-aberto');
    requestAnimationFrame(() => requestAnimationFrame(() => { menu.classList.add('aberto'); if (fundo) fundo.classList.add('aberto'); const on = menu.querySelector('.cu-tab.on') || menu.querySelector('.cu-tab'); if (on) on.focus({ preventScroll: true }); }));
  };
  if (mais && menu) {
    mais.addEventListener('click', (e) => { e.stopPropagation(); if (menu.classList.contains('aberto')) fechaMenu(true); else abreMenu(); });
    menu.querySelectorAll('.cu-tab').forEach((b) => b.addEventListener('click', () => fechaMenu()));
    const x = menu.querySelector('.cx-mais-fechar'); if (x) x.addEventListener('click', () => fechaMenu(true));
    if (fundo) fundo.addEventListener('click', () => fechaMenu(true));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('aberto')) fechaMenu(true); });
    // se a tela crescer (celular deitado, janela maior), o painel some junto com a barra de baixo
    const mq = window.matchMedia && window.matchMedia('(max-width: 760px)'); if (mq && mq.addEventListener) mq.addEventListener('change', (m) => { if (!m.matches) fechaMenu(); });
  }
  const orig = CU.openTab;
  CU.openTab = (id) => { orig(id); if (mais) mais.classList.toggle('on', ['mural', 'disciplina', 'artigo', 'llms', 'links', 'importar'].includes(CU.state.tab)); fechaMenu(); };
})();
