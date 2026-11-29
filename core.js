/* Custodio · core.js — estado, navegação, dados, gravação, blocos de resolução, gráficos e PDF. */
(function () {
  const CU = window.CU = window.CU || {};
  CU.A = { listaPdf: 'assets/Lista_Exercicios_CGC_2026-2.pdf', notasPdf: 'assets/Notas_de_Aula_CGC_v06-11-2026.pdf', ementaPdf: 'assets/Ementa_CGC_2026-2.pdf',
    compPdf: 'assets/Exercicios_Complementares_CGC_2026-2.pdf', compDocx: 'assets/Exercicios_Complementares_CGC_2026-2.docx',
    gabPdf: 'assets/Gabarito_Exercicios_Complementares_CGC_2026-2.pdf', gabDocx: 'assets/Gabarito_Exercicios_Complementares_CGC_2026-2.docx',
    sprites: ['assets/slides0.jpg', 'assets/slides1.jpg', 'assets/slides2.jpg', 'assets/slides3.jpg', 'assets/slides4.jpg', 'assets/slides5.jpg', 'assets/slides6.jpg', 'assets/slides7.jpg', 'assets/slides8.jpg'] };
  CU.state = { tab: 'inicio', ex: 'I.1', exLast: { lista: 'I.1', comp: 'C-I.1' }, study: false, msg: null, slide: 1, teoDoc: null, sol: null, seen: {}, imp: null, art: 'antes', solNova: null };
  try { const s = JSON.parse(localStorage.getItem('custodio-seen') || '{}'); if (s && typeof s === 'object') CU.state.seen = s; } catch (e) { /* sem armazenamento local */ }

  // ---------- utilidades
  CU.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  CU.BRL = (x, d = 0) => { if (x === null || x === undefined || !isFinite(x)) return '–'; const neg = x < 0; const s = Math.abs(x).toFixed(d).split('.'); s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return (neg ? '−' : '') + s.join(','); };
  CU.fmt = (v, f = {}) => { if (f.txt) return f.txt; if (v === null || v === undefined || !isFinite(v)) return '–'; if (f.fd) return (f.pre || '') + CU.BRL(Math.abs(v), f.d ?? 0) + (v > 0 ? ' F' : v < 0 ? ' D' : ''); return (f.pre || '') + CU.BRL(v, f.d ?? 0) + (f.suf || ''); };
  CU.isNum = (s) => /^[\(\-−]?\$? ?[\d\.]+(,\d+)?\)?(%| F| D)?( \(.*\))?$/.test(String(s).trim()) || /^(\$ |R\$ )[\d\(]/.test(String(s).trim());
  CU.fold = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  CU.hoje = () => new Date().toLocaleDateString('pt-BR');
  CU.when = (iso) => { try { return new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }); } catch (e) { return ''; } };
  const memo = new Map();
  const JSONF = ['tabelas', 'itens', 'blocos', 'quiz', 'partes'];
  CU.parse = (id) => {
    const d = dash.data(id); if (d.status !== 'ok' || !Array.isArray(d.data)) return { status: d.status, rows: [], message: d.message };
    const m = memo.get(id); if (m && m.src === d.data) return m.out;
    const rows = d.data.map((r) => { const o = Object.assign({}, r); JSONF.forEach((k) => { if (typeof o[k] === 'string') { try { o[k] = JSON.parse(o[k]); } catch (e) { o[k] = []; } } }); return o; });
    const out = { status: 'ok', rows }; memo.set(id, { src: d.data, out }); return out;
  };
  CU.byCode = (id) => { const p = CU.parse(id); const m = {}; p.rows.forEach((r) => { if (r.code) m[r.code] = r; }); return m; };
  CU.ORDER = ['I.1', 'I.2', 'II.1', 'II.2', 'III.1', 'III.2', 'IV.1', 'IV.2', 'V.1', 'V.2', 'V.3', 'V.4', 'V.5', 'V.6', 'V.7', 'VI.1', 'VII.1', 'VII.2', 'VII.3', 'VII.4', 'VII.5'];
  CU.BLOCOS = [['I', 'Introdução'], ['II', 'Métodos de custeamento'], ['III', 'Formação de preço de venda'], ['IV', 'Análise custo/volume/lucro'], ['V', 'Decisões especiais'], ['VI', 'Contabilidade divisional'], ['VII', 'Custo padrão e análise das variações']];
  // duas séries de questões: a lista dos professores e os exercícios complementares (código "C-I.1")
  CU.SERIES = { lista: { L: 'lista', R: 'resolucoes', nome: 'Lista dos professores' }, comp: { L: 'complementares', R: 'complementares_res', nome: 'Complementares' } };
  CU.serieOf = (code) => (String(code || '').startsWith('C-') ? 'comp' : 'lista');
  CU.codeLabel = (code) => (CU.serieOf(code) === 'comp' ? 'Compl. ' + String(code).slice(2) : String(code || ''));
  CU.exItem = (code) => { const serie = CU.serieOf(code), s = CU.SERIES[serie]; return { x: CU.byCode(s.L)[code], r: CU.byCode(s.R)[code], serie }; };
  CU.orderOf = (serie) => (serie === 'comp' ? CU.parse('complementares').rows.map((r) => r.code) : CU.ORDER);
  CU.blocosOf = (serie) => (serie === 'comp' ? [...new Map(CU.parse('complementares').rows.map((r) => [r.bloco, r.blocoNome])).entries()] : CU.BLOCOS);
  CU.statusMsg = (st, what) => st === 'loading' ? 'Carregando ' + what + '…' : st === 'error' ? 'Não foi possível carregar ' + what + '.' : st === 'connect' || st === 'declined' ? 'Aguardando permissão para ler ' + what + '.' : '—';

  // ---------- mensagens
  CU.say = (text, tone) => { CU.state.msg = { text, tone: tone || '', at: Date.now() }; dash.draw('msg'); clearTimeout(CU._mt); CU._mt = setTimeout(() => { CU.state.msg = null; dash.draw('msg'); }, tone === 'bad' ? 12000 : 6000); };
  dash.draw('msg', (el) => {
    const m = CU.state.msg; if (!m) { el.replaceChildren(); return; }
    el.innerHTML = `<div class="cu-toast ${m.tone}"><span>${CU.esc(m.text)}</span><button type="button" class="cu-btn cu-ghost cu-sm">Fechar</button></div>`;
    el.querySelector('button').onclick = () => { CU.state.msg = null; dash.draw('msg'); };
  });

  // ---------- gravação
  CU.db = async () => { const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) throw new Error('o navegador não liberou o armazenamento local.'); return { db, uid: await user.id() }; };
  CU.saveMine = async (sub, docId, data) => { const { db, uid } = await CU.db(); await db.doc(`data/users/${uid}/custodio/${sub}/${docId}`).set(data); };
  CU.saveShared = async (coll, data, docId) => { const { db } = await CU.db(); if (docId) { await db.doc(`data/custodio/${coll}/${docId}`).set(data); return docId; } const r = await db.collection(`data/custodio/${coll}`).add(data); return r && r.id; };
  CU.delShared = async (coll, docId) => { const { db } = await CU.db(); await db.doc(`data/custodio/${coll}/${docId}`).delete(); };
  CU.newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  CU.saveErr = (e) => CU.say('Não foi salvo: ' + (e && e.message ? e.message : 'o navegador recusou a gravação (janela anônima ou espaço cheio?).'), 'bad');
  CU.download = async (filename, data) => {
    const dl = await claude.use('downloads'); if (!dl) { CU.say('Download indisponível neste navegador.', 'bad'); return; }
    try { await dl.save({ filename, data }); } catch (e) { if (e && e.code === 'declined') return; CU.say('Download não concluído: ' + (e && e.message ? e.message : e), 'bad'); }
  };

  // ---------- navegação
  const TABS = ['inicio', 'exercicios', 'solucoes', 'teoria', 'mural', 'disciplina', 'artigo', 'llms', 'links', 'importar'];
  CU.openTab = (id) => {
    if (!TABS.includes(id)) id = 'inicio'; CU.state.tab = id;
    document.querySelectorAll('.cu-sec').forEach((s) => { s.hidden = s.id !== id; });
    document.querySelectorAll('.cu-tab').forEach((b) => { const on = b.dataset.tab === id; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    try { dash.setLink(id); } catch (e) { /* sem link */ }
  };
  document.querySelectorAll('.cu-tab').forEach((b) => b.addEventListener('click', () => { CU.openTab(b.dataset.tab); const t = document.getElementById('cu-app'); if (t && t.scrollIntoView) t.scrollIntoView({ block: 'start' }); }));
  CU.goEx = (code) => { CU.state.ex = code; CU.state.exLast[CU.serieOf(code)] = code; CU.openTab('exercicios'); dash.draw('ex-main'); dash.draw('ex-rail'); };
  { const h = (location.hash || '').slice(1); if (TABS.includes(h)) CU.openTab(h); }
  let printState = null;
  window.addEventListener('beforeprint', () => { printState = [...document.querySelectorAll('.cu-sec')].map((s) => s.hidden); document.querySelectorAll('.cu-sec').forEach((s) => { s.hidden = false; }); });
  window.addEventListener('afterprint', () => { if (printState) document.querySelectorAll('.cu-sec').forEach((s, i) => { s.hidden = printState[i]; }); printState = null; });

  // ---------- blocos de resolução (mesmo formato da lista resolvida e das calculadoras)
  CU.eqHTML = (parts) => {
    const lines = [[]];
    parts.forEach((x) => { if (typeof x !== 'string') { lines[lines.length - 1].push(x); return; } x.split(';   ').forEach((sg, i) => { if (i) lines.push([]); if (sg) lines[lines.length - 1].push(sg); }); });
    return `<div class="cu-eq">${lines.filter((l) => l.length).map((l) => `<span class="ln">${l.map((x) => (typeof x === 'string' ? CU.esc(x) : `<span class="cu-frac"><span class="n">${CU.esc(x.f[0])}</span><span class="d">${CU.esc(x.f[1])}</span></span>`)).join('')}</span>`).join('')}</div>`;
  };
  CU.tableHTML = (b) => {
    const rows = (b.rows || []).map((r, ri) => { const tot = (b.bold_last && ri === b.rows.length - 1) || /^(Total|= )/.test(String(r[0])); return `<tr${tot ? ' class="tot"' : ''}>${r.map((c, i) => `<td${i && CU.isNum(c) ? ' class="n"' : ''}>${CU.esc(c)}</td>`).join('')}</tr>`; }).join('');
    return `<div><div class="cu-tblw"><table class="cu-table">${b.caption ? `<caption>${CU.esc(b.caption)}</caption>` : ''}<thead><tr>${(b.head || []).map((h, i) => `<th${i && CU.isNum((b.rows && b.rows[0] && b.rows[0][i]) || '') ? ' class="n"' : ''}>${CU.esc(h)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>${b.source ? `<div class="cu-src">${CU.esc(b.source)}</div>` : ''}${b.foot ? `<div class="cu-src">${CU.esc(b.foot)}</div>` : ''}</div>`;
  };
  CU.blockHTML = (b) => {
    switch (b.t) {
      case 'p': return `<p>${CU.esc(b.text)}</p>`;
      case 'eq': return CU.eqHTML(b.parts);
      case 'table': return CU.tableHTML(b);
      case 'bul': return `<ul>${b.items.map((i) => `<li>${CU.esc(i)}</li>`).join('')}</ul>`;
      case 'img': { const c = CU.FIG && CU.FIG[b.path]; if (!c || !CU.SIM || !CU.SIM[c]) return ''; const sp = CU.SIM[c].calc(CU.simDefaults(c)).chart; return `<figure style="margin:0"><div class="cu-chart" data-chart="${CU.esc(c)}">${CU.chartSVG(sp)}</div><figcaption class="cu-src">${CU.esc(b.caption)}. Fonte: elaborado a partir dos dados da lista.</figcaption></figure>`; }
      case 'ans': return `<div class="cu-box" data-kind="ans"><b class="lb">Resposta</b>${CU.esc(b.text)}</div>`;
      case 'note': return `<div class="cu-box note" data-kind="note"><b class="lb">Nota</b>${CU.esc(b.text)}</div>`;
      case 'txt': return `<div class="cu-teo-text">${CU.esc(b.text)}</div>`;
      case 'h': return `<h4 class="cu-subh">${CU.esc(b.text)}</h4>`;
      case 'calc': return `<div class="cu-calc">${CU.esc(b.text)}</div>`;
    }
    return '';
  };
  CU.eqText = (parts) => parts.map((x) => (typeof x === 'string' ? x : `(${x.f[0]}) / (${x.f[1]})`)).join('').replace(/;   /g, '\n');
  CU.blocksToPDF = (pdf, blocks) => {
    (blocks || []).forEach((b) => {
      if (b.t === 'p') pdf.text(b.text); else if (b.t === 'eq') pdf.eq(CU.eqText(b.parts)); else if (b.t === 'table') { pdf.table(b.head, b.rows, b.caption); if (b.source) pdf.small(b.source); }
      else if (b.t === 'bul') b.items.forEach((i) => pdf.text('• ' + i, { indent: 8 })); else if (b.t === 'ans') pdf.box('Resposta', b.text); else if (b.t === 'note') pdf.box('Nota', b.text, 'note'); else if (b.t === 'txt') pdf.text(b.text);
      else if (b.t === 'img') pdf.small('[Gráfico: ' + (b.caption || '') + ' — veja no Custodio]');
      else if (b.t === 'h') pdf.text(b.text, { bold: true, gap: 2 }); else if (b.t === 'calc') pdf.eq(b.text);
    });
  };

  // ---------- gráficos SVG (porte da lista resolvida, com dica ao apontar)
  function nice(lo, hi, n = 5) {
    if (lo === hi) { lo -= 1; hi += 1; }
    const span = hi - lo, step0 = span / n, mag = Math.pow(10, Math.floor(Math.log10(step0))), r = step0 / mag; const step = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag;
    const a = Math.floor(lo / step) * step, b = Math.ceil(hi / step) * step, ticks = []; for (let t = a; t <= b + step / 2; t += step) ticks.push(+t.toFixed(10)); return { a, b, ticks, step };
  }
  const tickFmt = (t, step) => CU.BRL(t, step < 1 ? Math.min(4, Math.max(0, -Math.floor(Math.log10(step)))) : 0);
  CU.chartSVG = function (sp) {
    if (!sp) return '';
    const W = 640, H = sp.type === 'hbar' ? 70 + 46 * sp.cats.length : 300, L = sp.type === 'hbar' ? 150 : 74, R = 18, T = 14, B = 44; const pw = W - L - R, ph = H - T - B; let s = ''; const esc = CU.esc;
    if (sp.type === 'line') {
      const [x0, x1] = sp.x, ser = sp.series.map((se) => (se.pts ? se.pts : Array.from({ length: 161 }, (_, i) => { const x = x0 + (x1 - x0) * i / 160; return [x, se.fn(x)]; })));
      let ys = []; ser.forEach((p) => p.forEach((q) => ys.push(q[1]))); (sp.dots || []).forEach((d) => d.pts.forEach((q) => ys.push(q[1]))); (sp.marks || []).forEach((m) => ys.push(m.y)); if (sp.hline) ys.push(sp.hline.y); ys = ys.filter(isFinite);
      const Y = sp.y ? nice(sp.y[0], sp.y[1]) : nice(Math.min(0, ...ys), Math.max(...ys)), X = nice(x0, x1, 6);
      const sx = (x) => L + (x - x0) / (x1 - x0) * pw, sy = (y) => T + ph - (y - Y.a) / (Y.b - Y.a) * ph, clampY = (y) => Math.max(T, Math.min(T + ph, sy(y)));
      Y.ticks.forEach((t) => { s += `<line class="grid" x1="${L}" x2="${L + pw}" y1="${sy(t)}" y2="${sy(t)}"/><text x="${L - 8}" y="${sy(t) + 4}" text-anchor="end">${tickFmt(t, Y.step)}</text>`; });
      X.ticks.filter((t) => t >= x0 && t <= x1).forEach((t) => { s += `<text x="${sx(t)}" y="${T + ph + 18}" text-anchor="middle">${tickFmt(t, X.step)}</text>`; });
      if (sp.band) s = `<rect class="band" x="${sx(sp.band[0])}" y="${T}" width="${sx(sp.band[1]) - sx(sp.band[0])}" height="${ph}"/>` + s;
      if (Y.a < 0 && Y.b > 0) s += `<line class="zero" x1="${L}" x2="${L + pw}" y1="${sy(0)}" y2="${sy(0)}"/>`;
      if (sp.hline) s += `<line class="vl" x1="${L}" x2="${L + pw}" y1="${sy(sp.hline.y)}" y2="${sy(sp.hline.y)}"/><text x="${L + pw - 4}" y="${sy(sp.hline.y) - 6}" text-anchor="end">${esc(sp.hline.label || '')}</text>`;
      ser.forEach((p, i) => { const se = sp.series[i]; s += `<polyline class="s${se.c}" stroke-width="2.2" ${se.dash ? 'stroke-dasharray="6 4"' : ''} style="fill:none" points="${p.map((q) => sx(q[0]).toFixed(1) + ',' + clampY(q[1]).toFixed(1)).join(' ')}"/>`; });
      (sp.dots || []).forEach((d) => d.pts.forEach((q) => { s += `<circle class="s${d.c}" cx="${sx(q[0])}" cy="${sy(q[1])}" r="3.4"/>`; }));
      if (sp.vline !== undefined && sp.vline >= x0 && sp.vline <= x1) s += `<line class="vl" x1="${sx(sp.vline)}" x2="${sx(sp.vline)}" y1="${T}" y2="${T + ph}"/>${sp.vlabel ? `<text x="${sx(sp.vline) + 5}" y="${T + 12}">${esc(sp.vlabel)}</text>` : ''}`;
      (sp.marks || []).forEach((m) => { if (m.x >= x0 && m.x <= x1 && isFinite(m.y)) s += `<circle class="s${m.c}" cx="${sx(m.x)}" cy="${clampY(m.y)}" r="5.5" stroke-width="2" style="stroke:#fff"/>${m.label ? `<text x="${sx(m.x) + 9}" y="${clampY(m.y) - 8}" style="fill:#0F2238">${esc(m.label)}</text>` : ''}`; });
      s += `<line class="ax" x1="${L}" x2="${L}" y1="${T}" y2="${T + ph}"/><line class="ax" x1="${L}" x2="${L + pw}" y1="${T + ph}" y2="${T + ph}"/>`;
      s += `<text x="${L + pw / 2}" y="${H - 6}" text-anchor="middle">${esc(sp.xlabel || '')}</text><text transform="translate(14 ${T + ph / 2}) rotate(-90)" text-anchor="middle">${esc(sp.ylabel || '')}</text>`;
      s += `<line class="cu-hair vl" x1="0" x2="0" y1="${T}" y2="${T + ph}" style="display:none"/><rect class="cu-hit" x="${L}" y="${T}" width="${pw}" height="${ph}" fill="transparent" data-l="${L}" data-pw="${pw}" data-x0="${x0}" data-x1="${x1}"/>`;
    } else if (sp.type === 'bar') {
      const vals = sp.series.flatMap((x) => x.vals), Y = nice(Math.min(0, ...vals), Math.max(0, ...vals)), sy = (y) => T + ph - (y - Y.a) / (Y.b - Y.a) * ph; const n = sp.cats.length, m = sp.series.length, gw = pw / n, bw = Math.min(64, gw * 0.7 / m);
      Y.ticks.forEach((t) => { s += `<line class="grid" x1="${L}" x2="${L + pw}" y1="${sy(t)}" y2="${sy(t)}"/><text x="${L - 8}" y="${sy(t) + 4}" text-anchor="end">${tickFmt(t, Y.step)}</text>`; });
      sp.cats.forEach((c, i) => { const cx = L + gw * i + gw / 2; sp.series.forEach((se, j) => { const v = se.vals[i], x = cx - (m * bw) / 2 + j * bw, y0 = sy(0), y1 = sy(v), op = sp.hi !== undefined && sp.hi !== i ? 0.45 : 1; s += `<rect class="s${se.c}" x="${x + 1}" y="${Math.min(y0, y1)}" width="${bw - 2}" height="${Math.max(1, Math.abs(y1 - y0))}" rx="2" opacity="${op}"/>`; s += `<text x="${x + bw / 2}" y="${v >= 0 ? y1 - 5 : y1 + 13}" text-anchor="middle" style="fill:#0F2238;font-size:10.5px">${Number.isInteger(Math.round(v * 1e6) / 1e6) ? CU.BRL(v, 0) : tickFmt(v, Math.abs(v) < 10 ? 0.0001 : Math.abs(v) < 1000 ? 0.1 : 1)}</text>`; }); s += `<text x="${cx}" y="${T + ph + 18}" text-anchor="middle" style="fill:#0F2238">${esc(c)}</text>`; });
      s += `<line class="zero" x1="${L}" x2="${L + pw}" y1="${sy(0)}" y2="${sy(0)}"/><text transform="translate(14 ${T + ph / 2}) rotate(-90)" text-anchor="middle">${esc(sp.ylabel || '')}</text>`;
    } else if (sp.type === 'hbar') {
      const vals = sp.series.flatMap((x) => x.vals), X = nice(Math.min(0, ...vals), Math.max(0, ...vals)), sx = (x) => L + (x - X.a) / (X.b - X.a) * pw; const n = sp.cats.length, m = sp.series.length, gh = ph / n, bh = Math.min(16, gh * 0.75 / m);
      X.ticks.forEach((t) => { s += `<line class="grid" x1="${sx(t)}" x2="${sx(t)}" y1="${T}" y2="${T + ph}"/><text x="${sx(t)}" y="${T + ph + 16}" text-anchor="middle">${tickFmt(t, X.step)}</text>`; });
      sp.cats.forEach((c, i) => { const cy = T + gh * i + gh / 2; sp.series.forEach((se, j) => { const v = se.vals[i], y = cy - (m * bh) / 2 + j * bh, x0 = sx(0), x1 = sx(v); s += `<rect class="s${se.c}" x="${Math.min(x0, x1)}" y="${y + 1}" width="${Math.max(1, Math.abs(x1 - x0))}" height="${bh - 2}" rx="2"/><text x="${v >= 0 ? x1 + 4 : x1 - 4}" y="${y + bh / 2 + 3}" text-anchor="${v >= 0 ? 'start' : 'end'}" style="fill:#0F2238;font-size:10px">${CU.BRL(v, Math.abs(v) < 100 ? 2 : 0)}</text>`; }); s += `<text x="${L - 8}" y="${cy + 4}" text-anchor="end" style="fill:#0F2238">${esc(c)}</text>`; });
      s += `<line class="zero" x1="${sx(0)}" x2="${sx(0)}" y1="${T}" y2="${T + ph}"/><text x="${L + pw / 2}" y="${H - 6}" text-anchor="middle">${esc(sp.xlabel || '')}</text>`;
    }
    const leg = sp.series.length > 1 || sp.type === 'line' ? `<div class="cu-legend">${sp.series.map((se) => `<span><i class="bg${se.c}"></i>${esc(se.name)}</span>`).join('')}</div>` : '';
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc((sp.ylabel || '') + (sp.xlabel ? ' por ' + sp.xlabel : '') || 'gráfico')}">${s}</svg>${leg}`;
  };
  // dica ao apontar num gráfico de linhas
  CU.bindTip = (box, sp) => {
    if (!box || !sp || sp.type !== 'line') return; const svg = box.querySelector('svg'), hit = box.querySelector('.cu-hit'), hair = box.querySelector('.cu-hair'); if (!svg || !hit) return;
    let tip = box.querySelector('.cu-tip'); if (!tip) { tip = document.createElement('div'); tip.className = 'cu-tip'; tip.hidden = true; box.appendChild(tip); }
    const L = +hit.dataset.l, pw = +hit.dataset.pw, x0 = +hit.dataset.x0, x1 = +hit.dataset.x1;
    const move = (ev) => { const r = svg.getBoundingClientRect(); const k = 640 / r.width; const px = (ev.clientX - r.left) * k; const x = x0 + Math.max(0, Math.min(1, (px - L) / pw)) * (x1 - x0);
      const lines = sp.series.map((se) => { let y; if (se.fn) y = se.fn(x); else { const p = se.pts; let best = null; p.forEach((q) => { if (q[0] <= x) best = q; }); y = best ? best[1] : NaN; } return `${CU.esc(se.name)}: ${CU.BRL(y, Math.abs(y) < 10 ? 2 : 0)}`; });
      tip.innerHTML = `<b>${CU.BRL(x, Math.abs(x1 - x0) < 50 ? 2 : 0)}</b><br>${lines.join('<br>')}`; tip.hidden = false; const bx = box.getBoundingClientRect(); let left = ev.clientX - bx.left + 12; if (left > bx.width - 180) left = ev.clientX - bx.left - 190; tip.style.left = Math.max(0, left) + 'px'; tip.style.top = (ev.clientY - bx.top + 10) + 'px';
      hair.setAttribute('x1', L + (x - x0) / (x1 - x0) * pw); hair.setAttribute('x2', L + (x - x0) / (x1 - x0) * pw); hair.style.display = ''; };
    hit.addEventListener('pointermove', move); hit.addEventListener('pointerleave', () => { tip.hidden = true; hair.style.display = 'none'; });
  };

  // ---------- resumo da página inicial (cálculo rastreável)
  dash.calc('estudo', {
    inputs: ['progresso', 'lista', 'solucoes', 'importados'], title: 'Resumo do estudo', description: 'Questões marcadas como estudadas, total da lista, soluções salvas e documentos importados.',
    fn: (progresso, lista, solucoes, importados) => [{ estudadas: (progresso || []).filter((r) => r.estudada === true && (lista || []).some((x) => x.code === r.id)).length, total: (lista || []).length, solucoes: (solucoes || []).length, importados: (importados || []).length }],
  });
  ['estudadas', 'total', 'solucoes', 'importados'].forEach((k) => dash.draw('n-' + k, (el) => {
    const d = dash.data('estudo'); if (d.status === 'loading') { el.textContent = '—'; return; } el.classList.remove('dash-skeleton');
    el.textContent = d.status === 'ok' && d.data && d.data[0] ? String(d.data[0][k]) : '—';
  }));

  // próxima aula (plano de aula da ementa, referência fixa)
  CU.CRONO = [['2026-11-06', 'Apresentação; Introdução; Métodos de custeamento', 'Hugo'], ['2026-11-13', 'Formação de preço de venda; Análise custo/volume/lucro; Nota sobre artigos', 'Jackeline'], ['2026-12-11', 'Decisões especiais; Contabilidade divisional; Custo padrão', 'Hugo'], ['2026-12-18', 'Gestão estratégica de custos; Convidados externos', 'Hugo'], ['2027-01-08', 'Seminário I – proposta de artigos', 'Hugo/Jackeline'], ['2027-01-15', 'Seminário II – proposta de artigos', 'Hugo/Jackeline'], ['2027-01-22', 'Seminário III – resumos preliminares estendidos', 'Hugo/Jackeline'], ['2027-01-29', 'Convidados externos; Seminário IV – resumos preliminares estendidos', 'Jackeline'], ['2027-02-05', 'Seminário V – texto dos artigos', 'Jackeline'], ['2027-02-12', 'Seminário VI – texto dos artigos', 'Jackeline'], ['2027-02-19', 'Seminário de apresentação dos artigos', 'Hugo/Jackeline'], ['2027-02-26', 'Seminário de apresentação dos artigos; Conclusão', 'Hugo/Jackeline']];
  dash.draw('proxima', (el) => {
    el.classList.remove('dash-skeleton'); const t = new Date(); const hoje = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    const nx = CU.CRONO.find((c) => c[0] >= hoje);
    if (!nx) { el.textContent = 'O plano de aula terminou em 26/02/2027. Versão final do artigo: até 15 dias após a última aula.'; return; }
    const [y, m, d] = nx[0].split('-'); const dias = Math.round((new Date(+y, +m - 1, +d) - new Date(t.getFullYear(), t.getMonth(), t.getDate())) / 864e5);
    el.innerHTML = `<b>${d}/${m}/${y}</b> (${dias === 0 ? 'hoje' : dias === 1 ? 'amanhã' : 'em ' + dias + ' dias'}) · ${CU.esc(nx[1])} · Prof. ${CU.esc(nx[2])}`;
  });
  dash.draw('confirmar', (el) => {
    const p = CU.parse('resolucoes'); if (p.status !== 'ok') { el.innerHTML = `<li class="cu-foot">${CU.statusMsg(p.status, 'as resoluções')}</li>`; return; }
    const it = p.rows.filter((r) => r.confirmar); el.innerHTML = it.map((r) => `<li><button type="button" class="cu-btn cu-ghost cu-sm" data-go="${CU.esc(r.code)}">${CU.esc(r.code)}</button>${CU.esc(r.confirmar)}</li>`).join('') || '<li class="cu-foot">Nada pendente.</li>';
    el.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => CU.goEx(b.dataset.go)));
  });
  dash.draw('blocos-inicio', (el) => {
    const L = CU.parse('lista'), R = CU.byCode('resolucoes'), P = CU.progresso();
    if (L.status !== 'ok') { el.innerHTML = `<p class="cu-foot">${CU.statusMsg(L.status, 'a lista')}</p>`; return; }
    el.innerHTML = CU.BLOCOS.map(([b, nome]) => { const xs = L.rows.filter((r) => r.bloco === b); return `<section class="cu-blk"><h3>${b} · ${CU.esc(nome)} <small>${xs.length} ${xs.length > 1 ? 'questões' : 'questão'}</small></h3><div class="cu-xgrid">${xs.map((r) => { const rr = R[r.code] || {}; return `<button type="button" class="cu-xc" data-go="${CU.esc(r.code)}"><span class="r1"><span class="cu-cd">${CU.esc(r.code)}</span>${rr.confirmar ? '<span class="cu-chip warn">confirmar</span>' : ''}<span class="cu-dot ${P[r.code] ? 'done' : CU.state.seen[r.code] ? 'seen' : ''}"></span></span><span class="tt">${CU.esc(r.titulo)}</span><span class="ka">${CU.state.study ? 'resposta oculta no modo estudo' : CU.esc(rr.curta || '')}</span></button>`; }).join('')}</div></section>`; }).join('');
    el.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => CU.goEx(b.dataset.go)));
  });
  CU.progresso = () => { const d = dash.data('progresso'); const m = {}; if (d.status === 'ok' && Array.isArray(d.data)) d.data.forEach((r) => { if (r.estudada) m[r.id] = true; }); return m; };
})();
