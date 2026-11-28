/* Custodio · solvers.js — calculadoras por tema, classificador de enunciados e extração de números.
   Convenções das Notas de Aula (06/11/2026): MC = preço − custos/despesas variáveis (sl. 49); mark-up sobre o preço por divisão
   (sl. 37/49); variação de custo = (CP − CR) × QR e de quantidade = (QP − QR) × CP, favorável quando real < padrão (sl. 61);
   fator limitante: MC por unidade do recurso escasso (sl. 52–54); análise incremental: só o que varia entre as opções (sl. 55–56). */
(function (G) {
  const CU = G.CU = G.CU || {};
  const N = (x, d) => { if (x === null || x === undefined || !isFinite(x)) return '–'; if (d === undefined) d = Math.abs(x) >= 1000 || Number.isInteger(x) ? (Number.isInteger(Math.round(x * 100) / 100) && Math.abs(x) >= 1000 ? 0 : 2) : Math.abs(x) < 1 ? 4 : 2; const neg = x < 0; const s = Math.abs(x).toFixed(d).split('.'); s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return (neg ? '−' : '') + s.join(','); };
  const P = (text) => ({ t: 'p', text }), EQ = (...parts) => ({ t: 'eq', parts }), F = (n, d) => ({ f: [n, d] });
  const TB = (caption, head, rows) => ({ t: 'table', caption, head, rows, source: 'Fonte: calculado pelo Custodio com os valores informados.' });
  const ANS = (text) => ({ t: 'ans', text }), NOTE = (text) => ({ t: 'note', text }), BUL = (items) => ({ t: 'bul', items });
  const pct = (x, d = 2) => N(x * 100, d) + '%';
  CU.fmtN = N;

  // ---------- números em pt-BR
  function num(s) {
    if (typeof s === 'number') return s; if (s == null) return NaN;
    let t = String(s).trim().toLowerCase().replace(/r\$|\$|us\$|€/g, '').replace(/\s+/g, ' ').trim();
    let mult = 1; if (/milh(ão|ao|ões|oes)/.test(t)) mult = 1e6; else if (/\bmil\b/.test(t)) mult = 1e3;
    t = t.replace(/[^\d,.\-−()]/g, '').replace('−', '-'); if (/^\(.*\)$/.test(t)) t = '-' + t.slice(1, -1);
    if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.'); else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
    const v = parseFloat(t); return isFinite(v) ? v * mult : NaN;
  }
  const lista = (s) => String(s || '').split(/[;\n]/).map((x) => x.trim()).filter(Boolean).map(num).filter((x) => isFinite(x));
  const listaTxt = (s) => String(s || '').split(/[;\n]/).map((x) => x.trim()).filter(Boolean);
  const tabela = (s) => String(s || '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => l.split(/;|\t|\|/).map((c) => c.trim()));
  CU.num = num;
  const fold = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  // números de um texto, com o trecho que vem antes
  CU.numerosDoTexto = function (txt) {
    const out = []; const re = /(?:R\$|US\$|\$)?\s?\(?-?\d{1,3}(?:\.\d{3})+(?:,\d+)?\)?(?:\s?(?:milh(?:ão|ões|ao|oes)|mil\b))?\s?%?|(?:R\$|US\$|\$)?\s?-?\d+(?:,\d+)?(?:\s?(?:milh(?:ão|ões|ao|oes)|mil\b))?\s?%?/g; let m;
    while ((m = re.exec(txt))) { const raw = m[0].trim(); const v = num(raw.replace('%', '')); if (!isFinite(v)) continue; out.push({ raw, v, pct: raw.endsWith('%'), pos: m.index, antes: fold(txt.slice(Math.max(0, m.index - 70), m.index)) }); }
    return out;
  };
  function achar(txt0, pistas, opts = {}) { // primeiro número depois (ou último antes) de uma pista
    const txt = String(txt0).replace(/\s+/g, ' '); const f = fold(txt);
    for (const p of pistas) {
      const re = new RegExp(p, 'g'); let m;
      while ((m = re.exec(f))) {
        if (opts.antes) { const before = txt.slice(Math.max(0, m.index - 28), m.index); const ns = CU.numerosDoTexto(before).filter((n) => !n.pct); if (ns.length) return ns[ns.length - 1].v; continue; }
        let fim = m.index + m[0].length + (opts.janela || 90); while (fim < txt.length && /[\d.,]/.test(txt[fim])) fim++; // não corta um número ao meio ("R$ 120.0|00,00")
        const after = txt.slice(m.index + m[0].length, fim);
        const ns = CU.numerosDoTexto(after).filter((n) => (opts.pct ? n.pct : !n.pct || opts.aceitaPct) && !(opts.semDinheiro && /R\$|\$/.test(n.raw)));
        if (ns.length) return ns[0].v;
      }
    }
    return undefined;
  }

  const S = {};
  // 1. Mark-up
  S.markup = { nome: 'Mark-up sobre o custo (percentuais sobre o preço)', tema: 'Formação de preço (sl. 37, 49)',
    palavras: [['mark-?up', 4], ['multiplicador', 3], ['sobre (suas|as) vendas', 2], ['sobre o preco', 2], ['despesas comerciais', 1], ['margem de lucro', 1], ['custo financeiro', 1], ['preco de venda', 1]],
    campos: [{ id: 'pcts', label: 'Percentuais que incidem sobre o preço (%), separados por ;', tipo: 'lista', def: '12; 11; 6; 1' }, { id: 'custo', label: 'Custo do produto ($)', def: 200000, pistas: ['custo (industrial|do produto|de producao)? ?(de)?'] }],
    auto(t) { const p = CU.numerosDoTexto(t).filter((n) => n.pct).map((n) => n.v); return p.length ? { pcts: p.map((x) => N(x, x % 1 ? 2 : 0)).join('; ') } : {}; },
    calc(v) { const ps = lista(v.pcts), s = ps.reduce((a, b) => a + b, 0) / 100, c = num(v.custo); if (s >= 1) throw new Error('A soma dos percentuais chega a 100% ou mais: não existe preço possível.');
      const m = 1 / (1 - s), p = c * m, err = c * (1 + s);
      return { blocos: [P('Os percentuais incidem sobre o preço de venda; o custo é o que sobra do preço depois deles.'), TB('Composição do preço', ['Componente', '% sobre o preço'], [...ps.map((x, i) => ['Percentual ' + (i + 1), N(x, 2) + '%']), ['Soma', pct(s)], ['Custo do produto (100% − soma)', pct(1 - s)]]),
        EQ('Mark-up multiplicador = ', F('1', '1 − ' + N(s, 4)), ' = ', N(m, 4)), EQ('Preço = ', N(c, 2), ' × ', N(m, 4), ' = ', N(p, 2)), EQ('Prova: ', N(p, 2), ' × ', pct(1 - s), ' = ', N(p * (1 - s), 2)),
        ANS(`Multiplicador ${N(m, 4)} (divisor ${N(1 - s, 4)}); preço sem impostos = $ ${N(p, 2)}.`), NOTE(`Erro comum: somar os percentuais ao custo (${N(c, 2)} × ${N(1 + s, 4)} = ${N(err, 2)}). Como incidem sobre o preço, o preço sai por divisão.`)], resposta: `Mark-up ${N(m, 4)}; preço $ ${N(p, 2)}` }; } };
  // 2. Ponto de equilíbrio (1 produto)
  S.pe1 = { nome: 'Ponto de equilíbrio, margem de segurança e alavancagem (1 produto)', tema: 'Custo/volume/lucro (sl. 45–49)',
    palavras: [['ponto de equilibrio', 4], ['margem de seguranca', 2], ['alavancagem', 2], ['break-?even', 3], ['margem de contribuicao', 1]],
    campos: [{ id: 'p', label: 'Preço unitário', def: 50, pistas: ['preco (unitario )?(de venda )?(unitario )?(de )?', 'vend(e|em|ido|ida|idos|idas)\\b[^0-9.;]{0,40}?\\b(a|por) ', 'valor (unitario )?de venda( unitario)?( de)?'] }, { id: 'cv', label: 'Custos/despesas variáveis unitários', def: 30, pistas: ['(custos?|despesas?) variave(l|is)( unitari[oa]s?)?( de)?'] }, { id: 'cf', label: 'Custos/despesas fixos totais', def: 200000, pistas: ['(custos?|despesas?) fix[oa]s?( totais)?( de)?'] },
      { id: 'lucro', label: 'Lucro desejado (opcional)', def: 0 }, { id: 'q', label: 'Vendas atuais/esperadas em unidades (opcional)', def: 12000, pistas: ['vend(e|eu|as|er|era)( de)?'], semDinheiro: true }, { id: 'dep', label: 'Depreciação incluída nos fixos (opcional, PE financeiro)', def: 0, pistas: ['depreciac(ao|oes)( de)?'] }, { id: 'co', label: 'Custo de oportunidade do capital (opcional, PE econômico)', def: 0 }],
    calc(v) { const p = num(v.p), cv = num(v.cv), cf = num(v.cf), L = num(v.lucro) || 0, q = num(v.q) || 0, dep = num(v.dep) || 0, co = num(v.co) || 0; const mc = p - cv; if (!(mc > 0)) throw new Error('Margem de contribuição unitária não é positiva: não há ponto de equilíbrio.');
      const pe = cf / mc, B = [P('Margem de contribuição unitária = preço − custos/despesas variáveis unitários (slide 49).'), EQ('MCu = ', N(p), ' − ', N(cv), ' = ', N(mc), ';   MC% = ', pct(mc / p), ';   marcação = ', pct(mc / cv)), EQ('PE contábil = ', F('CF', 'MCu'), ' = ', F(N(cf), N(mc)), ' = ', N(pe, 2), ' unid. = $ ', N(pe * p, 2))];
      const rows = [['PE contábil (unid.)', N(pe, 2)], ['PE contábil ($)', N(pe * p, 2)]];
      if (dep) { const pf = (cf - dep) / mc; B.push(EQ('PE financeiro = ', F(N(cf) + ' − ' + N(dep), N(mc)), ' = ', N(pf, 2), ' unid.')); rows.push(['PE financeiro (unid.)', N(pf, 2)]); }
      if (co) { const pec = (cf + co) / mc; B.push(EQ('PE econômico = ', F(N(cf) + ' + ' + N(co), N(mc)), ' = ', N(pec, 2), ' unid.')); rows.push(['PE econômico (unid.)', N(pec, 2)]); }
      if (L) { const ql = (cf + L) / mc; B.push(EQ('Quantidade para lucro de ', N(L), ' = ', F(N(cf) + ' + ' + N(L), N(mc)), ' = ', N(ql, 2), ' unid.')); rows.push(['Quantidade para o lucro desejado', N(ql, 2)]); }
      let resp = `PE = ${N(pe, 2)} unid. ($ ${N(pe * p, 2)})`;
      if (q) { const lo = q * mc - cf, ms = (q - pe) / q; B.push(EQ('MS = ', F('Receita − Receita no PE', 'Receita'), ' = ', pct(ms)), EQ('Lucro operacional = ', N(q), ' × ', N(mc), ' − ', N(cf), ' = ', N(lo, 2))); rows.push(['Margem de segurança', pct(ms)], ['Lucro operacional', N(lo, 2)]); if (lo > 0) { B.push(EQ('GAO = ', F('MC total', 'Lucro operacional'), ' = ', F(N(q * mc), N(lo, 2)), ' = ', N(q * mc / lo, 2))); rows.push(['Grau de alavancagem operacional', N(q * mc / lo, 2)]); resp += `; MS ${pct(ms)}; GAO ${N(q * mc / lo, 2)}`; } }
      B.push(TB('Indicadores', ['Indicador', 'Valor'], rows), ANS(resp + '.')); return { blocos: B, resposta: resp }; } };
  // 3. PE com mix
  S.pemix = { nome: 'Ponto de equilíbrio com vários produtos (mix constante)', tema: 'Custo/volume/lucro (sl. 44, 49)',
    palavras: [['ponto de equilibrio', 3], ['mix', 3], ['produtos? a,? b', 1], ['cada produto', 2], ['em quantidades de cada', 2], ['(dois|tres|quatro|2|3|4) produtos', 3], ['representa \\d+ ?%', 2]],
    campos: [{ id: 'tab', label: 'Produtos: nome; preço; custo variável unitário; vendas (unid.) ou participação (%)', tipo: 'tabela', def: 'A; 5; 3; 100000\nB; 6; 2; 150000\nC; 7; 4; 250000' }, { id: 'cf', label: 'Custos fixos totais', def: 1240000, pistas: ['(custos?|despesas?) fix[oa]s?( totais)?( de)?'] }, { id: 'qtot', label: 'Vendas totais atuais em unidades (opcional, se a 4ª coluna for %)', def: 0 }],
    calc(v) { const T = tabela(v.tab).map((r) => ({ n: r[0], p: num(r[1]), cv: num(r[2]), w: num(r[3]) })).filter((r) => isFinite(r.p)); const cf = num(v.cf); const W = T.reduce((a, r) => a + r.w, 0); if (!T.length || !W) throw new Error('Informe pelo menos um produto com vendas ou participação.');
      T.forEach((r) => { r.mix = r.w / W; r.mc = r.p - r.cv; }); const mcm = T.reduce((a, r) => a + r.mix * r.mc, 0); if (!(mcm > 0)) throw new Error('MC média não positiva.'); const PE = cf / mcm;
      const rows = T.map((r) => [r.n, N(r.p), N(r.cv), N(r.mc), pct(r.mix), N(PE * r.mix, 0), N(PE * r.mix * r.p, 2)]); rows.push(['Total', '', '', '', '100%', N(PE, 0), N(T.reduce((a, r) => a + PE * r.mix * r.p, 0), 2)]);
      const prova = T.map((r) => N(PE * r.mix, 0) + ' × ' + N(r.mc)).join(' + ');
      const blocos = [P('Com vários produtos, o ponto de equilíbrio depende do mix: usa-se a margem de contribuição média ponderada.'), EQ('MCu média = ', T.map((r) => N(r.mix, 4) + ' × ' + N(r.mc)).join(' + '), ' = ', N(mcm, 4)), EQ('PE = ', F(N(cf), N(mcm, 4)), ' = ', N(PE, 2), ' unidades'),
        TB('Ponto de equilíbrio por produto', ['Produto', 'Preço', 'CV unit.', 'MC unit.', 'Mix', 'PE (unid.)', 'PE ($)'], rows), EQ('Prova: ', prova, ' = ', N(T.reduce((a, r) => a + PE * r.mix * r.mc, 0), 2), ' = custos fixos')]; const B = blocos;
      const Q = W > 100.5 ? W : num(v.qtot) || 0; let extra = '';
      if (Q) { const rt = T.reduce((a, r) => a + Q * r.mix * r.p, 0), rpe = T.reduce((a, r) => a + PE * r.mix * r.p, 0), mct = T.reduce((a, r) => a + Q * r.mix * r.mc, 0), lo = mct - cf;
        B.push(TB('Margens e marcação', ['Produto', 'MC unit.', 'MC %', 'Marcação (sl. 49)', 'MC total'], T.map((r) => [r.n, N(r.mc), pct(r.mc / r.p), pct(r.mc / r.cv), N(Q * r.mix * r.mc, 2)])), EQ('MS = ', F(N(rt, 2) + ' − ' + N(rpe, 2), N(rt, 2)), ' = ', pct((rt - rpe) / rt)), EQ('Lucro = ', N(mct, 2), ' − ', N(cf), ' = ', N(lo, 2), lo > 0 ? ';   GAO = ' + N(mct / lo, 2) : ''));
        extra = `; MC total ${N(mct, 2)}; MS ${pct((rt - rpe) / rt)}` + (lo > 0 ? `; GAO ${N(mct / lo, 2)}` : ''); }
      B.push(ANS(`PE total = ${N(PE, 2)} unidades: ` + T.map((r) => `${r.n} ${N(PE * r.mix, 0)}`).join(', ') + extra + '.')); return { blocos: B, resposta: `PE ${N(PE, 0)} unid.` + extra }; } };
  // 4. Custeio variável × absorção
  S.varabs = { nome: 'Custeio variável × custeio por absorção (DRE)', tema: 'Métodos de custeamento (sl. 19, 30–31)',
    palavras: [['custeio variavel', 3], ['custeio por absorcao', 3], ['absorcao', 1], ['demonstrac(ao|oes) de resultado', 2], ['fabricad', 1]],
    campos: [{ id: 'p', label: 'Preço unitário', def: 50, pistas: ['preco unitario de', 'preco de', 'vend(e|em|ido|ida|idos|idas)\\b[^0-9.;]{0,40}?\\b(a|por) ', 'valor (unitario )?de venda( unitario)?( de)?'] }, { id: 'qv', label: 'Unidades vendidas', def: 12000, pistas: ['vendeu'], semDinheiro: true }, { id: 'qp', label: 'Unidades produzidas', def: 15000, pistas: ['fabricad[oa]s', 'produzid[oa]s'] }, { id: 'cvf', label: 'Custo variável unitário de fabricação', def: 25, pistas: ['custos? variave(l|is) unitarios? de fabricacao de'] }, { id: 'dv', label: 'Despesa variável unitária (vendas/adm.)', def: 5, pistas: ['despesas? variave(l|is)[^0-9]{0,40}'] }, { id: 'cff', label: 'Custos fixos de fabricação (total)', def: 150000, pistas: ['custos fixos de fabricacao de'] }, { id: 'dff', label: 'Despesas fixas (vendas/adm., total)', def: 50000, pistas: ['despesas fixas[^0-9]{0,40}'] }],
    calc(v) { const p = num(v.p), qv = num(v.qv), qp = num(v.qp), cvf = num(v.cvf), dv = num(v.dv) || 0, cff = num(v.cff), dff = num(v.dff) || 0; if (qv > qp) throw new Error('Vendas maiores que a produção: informe estoque inicial (não suportado nesta calculadora).');
      const cu = cvf + cff / qp, rec = qv * p; const mc = rec - qv * cvf - qv * dv, lv = mc - cff - dff, cpv = qv * cu, lb = rec - cpv, la = lb - qv * dv - dff, est = qp - qv;
      return { blocos: [EQ('Custo unitário por absorção = ', N(cvf), ' + ', F(N(cff), N(qp)), ' = ', N(cu, 4)),
        TB('Demonstrações de resultado', ['Demonstração', 'Custeio variável', 'Custeio por absorção'], [['Receita de vendas (' + N(qv) + ' × ' + N(p) + ')', N(rec), N(rec)], ['(−) Custo variável dos produtos vendidos', '(' + N(qv * cvf) + ')', '–'], ['(−) Despesas variáveis', '(' + N(qv * dv) + ')', '(' + N(qv * dv) + ')'], ['= Margem de contribuição', N(mc), '–'], ['(−) Custo dos produtos vendidos (absorção)', '–', '(' + N(cpv, 2) + ')'], ['(−) Custos fixos de fabricação', '(' + N(cff) + ')', 'no CPV e no estoque'], ['(−) Despesas fixas', '(' + N(dff) + ')', '(' + N(dff) + ')'], ['= Resultado operacional', N(lv, 2), N(la, 2)], ['Estoque final (' + N(est) + ' un.)', N(est * cvf, 2), N(est * cu, 2)]]),
        EQ('Diferença = ', N(la - lv, 2), ' = ', N(est), ' un. em estoque × ', N(cff / qp, 4), ' de custo fixo por unidade'), ANS(`Variável: MC ${N(mc)} e lucro ${N(lv, 2)}. Absorção: lucro ${N(la, 2)}. Diferença de ${N(la - lv, 2)} = custo fixo que ficou no estoque.`), NOTE('Supõe estoque inicial zero. Slide 31: aumentar estoque reduz o custo unitário e eleva o lucro por absorção sem aumento de vendas.')], resposta: `Lucro variável ${N(lv, 2)}; absorção ${N(la, 2)}` }; } };
  // 5. ABC × rateio tradicional
  S.abc = { nome: 'Custeio ABC × absorção tradicional (rateio por MOD)', tema: 'Métodos de custeamento (sl. 24, 27–29)',
    palavras: [['\\babc\\b', 4], ['direcionador', 3], ['atividade', 1], ['setups?', 1], ['lotes', 1], ['rateio', 1]],
    campos: [{ id: 'prod', label: 'Nomes dos produtos (;)', tipo: 'texto', def: 'Standard; Alta qualidade' }, { id: 'mod', label: 'Mão de obra direta total por produto ($, ;)', tipo: 'lista', def: '174000; 66000' }, { id: 'mat', label: 'Materiais por produto ($, ;)', tipo: 'lista', def: '125000; 114000' }, { id: 'qtd', label: 'Quantidade produzida por produto (;)', tipo: 'lista', def: '300000; 100000' }, { id: 'preco', label: 'Preço por produto (;, opcional)', tipo: 'lista', def: '1,95; 3,60' },
      { id: 'atv', label: 'Atividades: nome; custo; consumo do 1º produto; consumo do 2º ...', tipo: 'tabela', def: 'Lotes; 170000; 40; 10\nTestes de qualidade; 153000; 12; 18\nPedidos de embarque; 60000; 100; 50\nSetups; 30000; 10; 15\nKits de peças; 27000; 160; 50' }],
    calc(v) { const nm = listaTxt(v.prod), mod = lista(v.mod), mat = lista(v.mat), q = lista(v.qtd), pr = lista(v.preco), A = tabela(v.atv).map((r) => ({ n: r[0], c: num(r[1]), u: r.slice(2).map(num) })); const k = nm.length; if (!k || mod.length < k || mat.length < k || q.length < k) throw new Error('Informe nomes, MOD, materiais e quantidades para todos os produtos.');
      const cif = A.reduce((a, r) => a + r.c, 0), tmod = mod.reduce((a, b) => a + b, 0), taxa = cif / tmod; const trad = nm.map((_, i) => (mod[i] + mat[i] + mod[i] * taxa) / q[i]);
      const indA = nm.map(() => 0); const rowsA = A.map((r) => { const tot = r.u.reduce((a, b) => a + (b || 0), 0), cd = r.c / tot; const parts = nm.map((_, i) => cd * (r.u[i] || 0)); parts.forEach((x, i) => (indA[i] += x)); return [r.n, N(r.c), N(tot), N(cd, 2), ...parts.map((x) => N(x, 2))]; });
      const abc = nm.map((_, i) => (mod[i] + mat[i] + indA[i]) / q[i]);
      const B = [EQ('Taxa de rateio tradicional = ', F(N(cif), N(tmod)), ' = ', N(taxa, 4), ' por $ 1 de MOD'), TB('Absorção tradicional', ['Produto', 'MOD', 'Materiais', 'Indiretos (MOD × taxa)', 'Custo unitário'], nm.map((n, i) => [n, N(mod[i]), N(mat[i]), N(mod[i] * taxa, 2), N(trad[i], 4)])),
        TB('ABC: custo por direcionador e por produto', ['Atividade', 'Custo', 'Qtd. total', 'Custo/direcionador', ...nm], rowsA), TB('Custo unitário ABC', ['Produto', 'Indiretos ABC', 'Custo unitário ABC', 'Custo unitário tradicional'], nm.map((n, i) => [n, N(indA[i], 2), N(abc[i], 4), N(trad[i], 4)]))];
      let resp = nm.map((n, i) => `${n}: tradicional ${N(trad[i], 4)}, ABC ${N(abc[i], 4)}`).join('; ');
      if (pr.length >= k) { B.push(TB('Resultado por produto', ['Produto', 'Preço', 'Resultado tradicional', 'Resultado ABC'], nm.map((n, i) => [n, N(pr[i], 2), N((pr[i] - trad[i]) * q[i], 0), N((pr[i] - abc[i]) * q[i], 0)]))); }
      B.push(ANS(resp + '.'), NOTE('O lucro total não muda entre os métodos; muda a distribuição dos custos indiretos entre os produtos.')); return { blocos: B, resposta: resp }; } };
  // 6. Fator limitante
  S.fatorlim = { nome: 'Fator limitante (recurso escasso) e mix ótimo', tema: 'Decisões especiais (sl. 52–54)',
    palavras: [['em falta', 3], ['fator limitante', 4], ['restri', 2], ['gargalo', 3], ['estoque de', 1], ['maximizar o lucro', 2], ['horas?-maquina', 2]],
    campos: [{ id: 'tab', label: 'Produtos: nome; preço; custo variável unit.; consumo do recurso por unid.; demanda máxima', tipo: 'tabela', def: 'X; 1200; 600; 8; 30\nY; 1500; 745; 10; 30\nZ; 1050; 450; 8; 30' }, { id: 'pv', label: 'Despesa variável de venda (% do preço)', def: 10, pistas: ['vender ?(de )?', 'comiss(ao|oes)( de)?'], aceitaPct: true }, { id: 'rec', label: 'Recurso disponível (unidades)', def: 640, pistas: ['restam( apenas)?'] }, { id: 'df', label: 'Despesas fixas do período', def: 15000, pistas: ['despesas fixas( mensais)?( de)?'] }],
    calc(v) { const T = tabela(v.tab).map((r) => ({ n: r[0], p: num(r[1]), cv: num(r[2]), u: num(r[3]), d: Math.floor(num(r[4])) })).filter((r) => r.u > 0); const pv = (num(v.pv) || 0) / 100, R = Math.floor(num(v.rec)), df = num(v.df) || 0;
      T.forEach((r) => { r.mc = r.p - r.cv - pv * r.p; r.mcr = r.mc / r.u; }); const ord = [...T].sort((a, b) => b.mcr - a.mcr);
      let saldo = R; const plano = ord.map((r) => { const q = r.mc > 0 ? Math.max(0, Math.min(r.d, Math.floor(saldo / r.u))) : 0; saldo -= q * r.u; return { r, q }; }); const mcG = plano.reduce((a, x) => a + x.q * x.r.mc, 0);
      // ótimo inteiro por programação dinâmica (mochila limitada)
      let best = null; if (R <= 200000 && T.every((r) => Number.isInteger(r.u) && r.d <= 100000)) { const dp = new Float64Array(R + 1).fill(0), ch = []; T.forEach((r, i) => { let rem = r.d, k = 1; while (rem > 0) { const take = Math.min(k, rem); ch.push({ i, take }); rem -= take; k *= 2; } }); const pick = ch.map(() => new Uint8Array(R + 1)); ch.forEach((c, ci) => { const w = c.take * T[c.i].u, val = c.take * T[c.i].mc; if (val <= 0) return; for (let cap = R; cap >= w; cap--) if (dp[cap - w] + val > dp[cap] + 1e-9) { dp[cap] = dp[cap - w] + val; pick[ci][cap] = 1; } }); const qty = T.map(() => 0); let cap = R; for (let ci = ch.length - 1; ci >= 0; ci--) if (pick[ci][cap]) { qty[ch[ci].i] += ch[ci].take; cap -= ch[ci].take * T[ch[ci].i].u; } best = { qty, mc: qty.reduce((a, q, i) => a + q * T[i].mc, 0) }; }
      const B = [TB('Margem por unidade do recurso escasso', ['Produto', 'Preço', 'CV', 'Desp. venda', 'MC unit.', 'Recurso/unid.', 'MC por unid. de recurso'], T.map((r) => [r.n, N(r.p), N(r.cv), N(pv * r.p, 2), N(r.mc, 2), N(r.u), N(r.mcr, 3)])),
        P('Passo 1 – ordem dos slides (TOC): priorizar a maior margem por unidade do recurso, até a demanda.'), TB('Plano pela ordem de prioridade', ['Ordem', 'Produto', 'Quantidade', 'Uso do recurso', 'MC'], plano.map((x, i) => [i + 1 + 'º', x.r.n, N(x.q), N(x.q * x.r.u), N(x.q * x.r.mc, 2)])), EQ('MC = ', N(mcG, 2), ';   lucro = ', N(mcG - df, 2), ';   recurso sem uso = ', N(saldo))];
      let resp = 'Ordem: ' + ord.map((r) => r.n).join(', ') + `; lucro ${N(mcG - df, 2)}`;
      if (best && best.mc > mcG + 1e-6) { B.push(P('Passo 2 – ajuste por unidades inteiras (busca exata): há plano melhor que a ordem simples.'), TB('Plano ótimo inteiro', ['Produto', 'Quantidade', 'Uso do recurso', 'MC'], T.map((r, i) => [r.n, N(best.qty[i]), N(best.qty[i] * r.u), N(best.qty[i] * r.mc, 2)])), EQ('MC = ', N(best.mc, 2), ';   lucro = ', N(best.mc - df, 2))); resp = 'Ótimo: ' + T.map((r, i) => `${r.n} ${best.qty[i]}`).join(', ') + `; lucro ${N(best.mc - df, 2)}`; }
      B.push(ANS(resp + '.'), NOTE('Critério: MC por unidade do recurso escasso, não a MC unitária nem o custo total com fixo rateado. Com mais de uma restrição, usa-se pesquisa operacional (sl. 52).')); return { blocos: B, resposta: resp }; } };
  // 7. Pedido especial
  S.pedido = { nome: 'Pedido especial (aceitar ou recusar)', tema: 'Decisões especiais – análise incremental (sl. 55)',
    palavras: [['pedido', 2], ['cliente do exterior', 2], ['propoe a pagar', 3], ['capacidade (instalada|ociosa)', 2], ['aceitar', 2], ['encomenda', 2]],
    campos: [{ id: 'po', label: 'Preço oferecido por unidade', def: 1, pistas: ['pagar', 'oferec(e|ido)'] }, { id: 'q', label: 'Quantidade do pedido', def: 300000, pistas: ['adquirir', 'pedido de'] }, { id: 'cv', label: 'Custo variável unitário', def: 0.4, pistas: ['variave(l|is)[^0-9]{0,20}'] }, { id: 'fx', label: 'Custos fixos adicionais do pedido', def: 0 }, { id: 'cap', label: 'Capacidade total (unid.)', def: 1000000, pistas: ['capacidade (instalada )?(para )?(produzir )?'] }, { id: 'atual', label: 'Produção atual (unid.)', def: 400000, pistas: ['fabrica apenas', 'produz(indo)? apenas'] }],
    calc(v) { const po = num(v.po), q = num(v.q), cv = num(v.cv), fx = num(v.fx) || 0, cap = num(v.cap) || 0, at = num(v.atual) || 0; const inc = q * (po - cv) - fx, cabe = !cap || at + q <= cap;
      return { blocos: [TB('Análise incremental', ['Item', 'Efeito do pedido'], [['Receita incremental (' + N(q) + ' × ' + N(po) + ')', N(q * po, 2)], ['(−) Custo variável (' + N(q) + ' × ' + N(cv) + ')', '(' + N(q * cv, 2) + ')'], ['(−) Custos fixos adicionais', '(' + N(fx, 2) + ')'], ['= Resultado incremental', N(inc, 2)]]),
        P(cap ? `Capacidade: ${N(at)} + ${N(q)} = ${N(at + q)} de ${N(cap)} → ${cabe ? 'cabe na capacidade ociosa' : 'excede a capacidade'}.` : 'Capacidade não informada: confirme se há ociosidade.'), ANS(inc > 0 && cabe ? `Aceitar: acrescenta ${N(inc, 2)} ao resultado.` : `Recusar: resultado incremental ${N(inc, 2)}${cabe ? '' : ' e falta capacidade'}.`),
        NOTE('Custo fixo já existente (e o custo unitário que o contém) não muda com o pedido e não entra. Verifique: o pedido não reduz vendas normais? Há custos de frete, embalagem ou exportação?')], resposta: inc > 0 && cabe ? 'Aceitar (+' + N(inc, 0) + ')' : 'Recusar' }; } };
  // 8. Fazer ou comprar
  S.fazer = { nome: 'Fazer ou comprar', tema: 'Decisões especiais – análise incremental (sl. 55)',
    palavras: [['fazer ou comprar', 4], ['comprar de terceiros', 3], ['continuar fabricando', 3], ['cotacao', 1], ['terceiriz', 2]],
    campos: [{ id: 'mat', label: 'Material ($/unid.)', def: 12, antes: ['de materia(l|is)'] }, { id: 'mod', label: 'Mão de obra direta ($/unid.)', def: 7, antes: ['de mao de obra direta'] }, { id: 'civ', label: 'Custos indiretos variáveis ($/unid.)', def: 2, antes: ['de custos indiretos variaveis'] }, { id: 'pe', label: '% da MOD que deixa de ser paga se comprar', def: 50, pistas: ['conseguira ocupar'], aceitaPct: true, inverso: true }, { id: 'fe', label: 'Fixos evitáveis por ano (opcional)', def: 0 }, { id: 'pc', label: 'Preço de compra ($/unid.)', def: 19, pistas: ['obte-la por', 'comprar[^0-9]{0,40}'] }, { id: 'q', label: 'Quantidade anual', def: 10000, pistas: ['quantidade anual( fabricada)?( e)?( de)?'] }],
    calc(v) { const mat = num(v.mat), mod = num(v.mod), civ = num(v.civ) || 0, pe = (num(v.pe) || 0) / 100, fe = num(v.fe) || 0, pc = num(v.pc), q = num(v.q); const ev = mat + civ + mod * pe + fe / q, eco = (pc - ev) * q;
      return { blocos: [EQ('Custo evitável por unidade = ', N(mat), ' + ', N(civ), ' + ', pct(pe, 0), ' × ', N(mod), fe ? ' + ' + N(fe) + '/' + N(q) : '', ' = ', N(ev, 2)), TB('Custos relevantes (por ano)', ['Item', 'Fabricar', 'Comprar'], [['Material', N(mat * q), '0'], ['Indiretos variáveis', N(civ * q), '0'], ['Mão de obra direta', N(mod * q), N(mod * (1 - pe) * q) + ' (não evitável)'], ['Fixos evitáveis', N(fe), '0'], ['Compra', '0', N(pc * q)], ['Total', N(mat * q + civ * q + mod * q + fe), N(mod * (1 - pe) * q + pc * q)]]),
        ANS(eco > 0 ? `Continuar fabricando: economia de ${N(eco, 2)} por ano (evitável ${N(ev, 2)} < compra ${N(pc, 2)}).` : eco < 0 ? `Comprar: economia de ${N(-eco, 2)} por ano.` : 'Indiferente.'), NOTE('Só entra o que deixa de existir se comprar. Fatores qualitativos (qualidade, prazo, dependência do fornecedor) também pesam.')], resposta: eco > 0 ? 'Fabricar' : eco < 0 ? 'Comprar' : 'Indiferente' }; } };
  // 9. Descontinuar linha
  S.descont = { nome: 'Descontinuar linha de produto', tema: 'Decisões especiais – margem direta (sl. 55)',
    palavras: [['desativad', 3], ['descontinu', 3], ['eliminad', 2], ['linha de produtos?', 2], ['resultados negativos', 2]],
    campos: [{ id: 'tab', label: 'Linhas: nome; margem de contribuição; fixos evitáveis; fixos comuns (não evitáveis)', tipo: 'tabela', def: 'A; 75000; 32500; 26500\nB; 50000; 20500; 17500\nC; 20000; 15000; 13000' }],
    calc(v) { const T = tabela(v.tab).map((r) => ({ n: r[0], mc: num(r[1]), fe: num(r[2]), fc: num(r[3]) })); const tot = T.reduce((a, r) => a + r.mc - r.fe - r.fc, 0);
      const rows = T.map((r) => [r.n, N(r.mc), '(' + N(r.fe) + ')', N(r.mc - r.fe), '(' + N(r.fc) + ')', N(r.mc - r.fe - r.fc)]); rows.push(['Total', N(T.reduce((a, r) => a + r.mc, 0)), '(' + N(T.reduce((a, r) => a + r.fe, 0)) + ')', N(T.reduce((a, r) => a + r.mc - r.fe, 0)), '(' + N(T.reduce((a, r) => a + r.fc, 0)) + ')', N(tot)]);
      const sem = T.map((r) => [r.n, N(r.mc - r.fe), N(tot - (r.mc - r.fe)), r.mc - r.fe > 0 ? 'Manter' : 'Desativar']);
      return { blocos: [TB('Margem direta por linha', ['Linha', 'MC', 'Fixos evitáveis', 'Margem direta', 'Fixos comuns', 'Resultado'], rows), TB('Lucro total sem cada linha', ['Linha desativada', 'Margem direta perdida', 'Lucro total da empresa', 'Decisão'], sem),
        ANS(sem.map((s) => `${s[0]}: ${s[3]}`).join('; ') + `. Lucro atual ${N(tot)}.`), NOTE('Fixos comuns continuam se a linha sair e passam a pesar sobre as demais. Considere vendas cruzadas e uso alternativo da capacidade liberada (sl. 55).')], resposta: sem.map((s) => `${s[0]} ${s[3]}`).join(', ') }; } };
  // 10. Sucatear ou recondicionar
  S.sucata = { nome: 'Sucatear ou recondicionar', tema: 'Decisões especiais – custo perdido (sl. 56)',
    palavras: [['sucata', 4], ['recondicion', 4], ['defeito', 2]],
    campos: [{ id: 's', label: 'Receita como sucata', def: 30000, pistas: ['sucata por'] }, { id: 'c', label: 'Custo de recondicionar', def: 60000, pistas: ['desembolso adicional de'] }, { id: 'p', label: 'Receita após recondicionar', def: 100000, pistas: ['preco normal de', 'vendido como novo[^0-9]{0,30}'] }, { id: 'k', label: 'Custo já incorrido (custo perdido, opcional)', def: 0, pistas: ['custaram'] }],
    calc(v) { const s = num(v.s), c = num(v.c), p = num(v.p), k = num(v.k) || 0, r = p - c, d = r - s;
      return { blocos: [TB('Comparação', ['Alternativa', 'Receita', 'Gasto adicional', 'Resultado incremental'], [['Sucatear', N(s), '0', N(s)], ['Recondicionar', N(p), N(c), N(r)], ['Diferença a favor de recondicionar', '', '', N(d)]]), P(k ? `Os ${N(k)} já gastos são custo perdido: iguais nas duas alternativas, não entram.` : 'O custo já incorrido é custo perdido e não entra.'),
        ANS(d > 0 ? `Recondicionar: rende ${N(d)} a mais.` : d < 0 ? `Sucatear: rende ${N(-d)} a mais.` : 'Indiferente.')], resposta: d > 0 ? 'Recondicionar' : d < 0 ? 'Sucatear' : 'Indiferente' }; } };
  // 11. Substituir equipamento
  S.substituir = { nome: 'Substituir equipamento (fluxos incrementais, VPL e TIR)', tema: 'Decisões especiais (sl. 55)',
    palavras: [['substituir', 3], ['equipamento', 2], ['vida util', 2], ['depreciacao acumulada', 2]],
    campos: [{ id: 'novo', label: 'Preço do equipamento novo', def: 60000 }, { id: 'venda', label: 'Valor de venda do usado hoje', def: 8000 }, { id: 'ca', label: 'Custo anual de operação – atual', def: 36000 }, { id: 'cn', label: 'Custo anual de operação – novo', def: 21000 }, { id: 'n', label: 'Vida útil remanescente (anos)', def: 5 }, { id: 'i', label: 'Custo de capital (% a.a., opcional)', def: 10 }, { id: 'vc', label: 'Valor contábil do atual (custo perdido, opcional)', def: 30000 }, { id: 'res', label: 'Valor residual do novo ao fim (opcional)', def: 0 }],
    calc(v) { const nv = num(v.novo), vu = num(v.venda), ca = num(v.ca), cn = num(v.cn), n = Math.round(num(v.n)), i = (num(v.i) || 0) / 100, vc = num(v.vc) || 0, rs = num(v.res) || 0; const inv = nv - vu, eco = ca - cn;
      const npv = (r) => -inv + eco * (r === 0 ? n : (1 - Math.pow(1 + r, -n)) / r) + rs / Math.pow(1 + r, n); let lo = -0.99, hi = 10, tir = null; if (npv(lo) * npv(hi) < 0) { for (let k = 0; k < 200; k++) { const m = (lo + hi) / 2; if (npv(m) > 0) lo = m; else hi = m; } tir = lo; }
      const sem = eco * n + rs - inv;
      return { blocos: [TB('Comparação sem desconto no tempo', ['Item', 'Manter', 'Substituir'], [['Compra do novo', '0', N(nv)], ['(−) Venda do usado', '0', '(' + N(vu) + ')'], ['Operação (' + n + ' anos)', N(ca * n), N(cn * n)], ['Valor residual', '0', rs ? '(' + N(rs) + ')' : '0'], ['Total', N(ca * n), N(nv - vu + cn * n - rs)]]),
        EQ('Investimento líquido = ', N(nv), ' − ', N(vu), ' = ', N(inv), ';   economia anual = ', N(ca), ' − ', N(cn), ' = ', N(eco)), i ? EQ('VPL a ', pct(i, 1), ' = ', N(npv(i), 2)) : P('Custo de capital não informado: VPL não calculado.'), EQ('TIR = ', tir === null ? 'não definida' : pct(tir, 2) + ' a.a.'),
        ANS((sem > 0 ? `Substituir: economia de ${N(sem)} em ${n} anos sem desconto` : `Manter: substituir custaria ${N(-sem)} a mais`) + (i ? `; VPL ${N(npv(i), 2)} a ${pct(i, 1)}` : '') + '.'), NOTE(`O valor contábil do atual${vc ? ' (' + N(vc) + ')' : ''} é custo perdido. Sem IR, sem mudança de capacidade, salvo o que foi informado.`)], resposta: sem > 0 ? 'Substituir' : 'Manter' }; } };
  // 12. Regressão / máximo-mínimo
  S.regressao = { nome: 'Separar fixo e variável (regressão linear e máximo-mínimo)', tema: 'Introdução – comportamento dos custos (sl. 13)',
    palavras: [['regressao', 4], ['minimos quadrados', 4], ['parcela (considerada )?fixa', 3], ['maximo e minimo', 3], ['estime', 1]],
    campos: [{ id: 'xy', label: 'Pares volume; gasto (um por linha)', tipo: 'tabela', def: '20000; 120000\n22000; 130000\n24000; 140000\n26000; 150000\n28000; 160000\n30000; 170000\n32000; 180000' }, { id: 'x0', label: 'Volume a estimar', def: 35000, pistas: ['volume de'] }],
    auto(t) { const L = t.split('\n').map((l) => CU.numerosDoTexto(l).filter((n) => !n.pct).map((n) => n.v)).filter((a) => a.length >= 2); return L.length >= 3 ? { xy: L.map((a) => a.slice(0, 2).join('; ')).join('\n') } : {}; },
    calc(v) { const T = tabela(v.xy).map((r) => [num(r[0]), num(r[1])]).filter((r) => isFinite(r[0]) && isFinite(r[1])); const x0 = num(v.x0); const n = T.length; if (n < 2) throw new Error('Informe pelo menos 2 pares.');
      const mx = T.reduce((a, r) => a + r[0], 0) / n, my = T.reduce((a, r) => a + r[1], 0) / n; const sxy = T.reduce((a, r) => a + (r[0] - mx) * (r[1] - my), 0), sxx = T.reduce((a, r) => a + (r[0] - mx) ** 2, 0); const b = sxy / sxx, a = my - b * mx; const ss = T.reduce((s, r) => s + (r[1] - my) ** 2, 0), sr = T.reduce((s, r) => s + (r[1] - a - b * r[0]) ** 2, 0); const r2 = ss ? 1 - sr / ss : 1;
      const mn = T.reduce((p, r) => (r[0] < p[0] ? r : p)), mxr = T.reduce((p, r) => (r[0] > p[0] ? r : p)); const b2 = (mxr[1] - mn[1]) / (mxr[0] - mn[0]), a2 = mn[1] - b2 * mn[0]; const fora = x0 < mn[0] || x0 > mxr[0];
      return { blocos: [EQ('b = ', F('Σ(X − X̄)(Y − Ȳ)', 'Σ(X − X̄)²'), ' = ', F(N(sxy), N(sxx)), ' = ', N(b, 4), ';   a = Ȳ − b·X̄ = ', N(my, 2), ' − ', N(b, 4), ' × ', N(mx, 2), ' = ', N(a, 2)), EQ('Y = ', N(a, 2), ' + ', N(b, 4), ' × X   (R² = ', N(r2, 4), ')'), EQ('Estimativa para X = ', N(x0), ': ', N(a + b * x0, 2)),
        TB('Comparação de métodos', ['Método', 'Fixo (a)', 'Variável (b)', 'Estimativa'], [['Regressão linear', N(a, 2), N(b, 4), N(a + b * x0, 2)], ['Máximo e mínimo', N(a2, 2), N(b2, 4), N(a2 + b2 * x0, 2)]]), ANS(`Fixo ${N(a, 2)}, variável ${N(b, 4)} por unidade; estimativa ${N(a + b * x0, 2)} (R² ${N(r2, 4)}).`), ...(fora ? [NOTE(`O volume ${N(x0)} está fora da faixa observada (${N(mn[0])} a ${N(mxr[0])}): é extrapolação.`)] : [])], resposta: `a ${N(a, 2)}; b ${N(b, 4)}; estimativa ${N(a + b * x0, 2)}` }; } };
  // 13. Variações do custo-padrão
  S.variacoes = { nome: 'Análise das variações (custo-padrão × real)', tema: 'Custo padrão (sl. 61–62)',
    palavras: [['custos? padrao', 3], ['variac(ao|oes)', 3], ['quantidade padrao', 3], ['custo real', 2]],
    campos: [{ id: 'tab', label: 'Itens: nome; custo padrão unit.; custo real unit.; qtd padrão; qtd real', tipo: 'tabela', def: 'Material A; 96,65; 101,65; 4280; 4260\nMaterial B; 0,18; 0,18; 1961300; 2000000\nMão de obra direta; 3,80; 3,81; 213960; 208800\nIndiretos variáveis; 0,60; 0,70; 213960; 208800\nIndiretos fixos; 225; 223,60; 3566; 3600' }],
    calc(v) { const T = tabela(v.tab).map((r) => ({ n: r[0], cp: num(r[1]), cr: num(r[2]), qp: num(r[3]), qr: num(r[4]) })).filter((r) => isFinite(r.cp)); const fd = (x) => N(Math.abs(x), 2) + (x > 0 ? ' F' : x < 0 ? ' D' : '');
      let tp = 0, tq = 0, sp = 0, sr = 0; const rows = T.map((r) => { const vp = (r.cp - r.cr) * r.qr, vq = (r.qp - r.qr) * r.cp; tp += vp; tq += vq; sp += r.cp * r.qp; sr += r.cr * r.qr; return [r.n, N(r.cp * r.qp, 2), N(r.cr * r.qr, 2), fd(vp), fd(vq), fd(vp + vq)]; }); rows.push(['Total', N(sp, 2), N(sr, 2), fd(tp), fd(tq), fd(tp + tq)]);
      return { blocos: [EQ('Variação de custo = (CP − CR) × QR;   variação de quantidade = (QP − QR) × CP'), TB('Relatório de variações', ['Item', 'Padrão total', 'Real total', 'Variação de custo', 'Variação de quantidade', 'Variação total'], rows), ANS(`Variação total ${fd(tp + tq)} (real ${N(sr, 2)} × padrão ${N(sp, 2)}).`), NOTE('F = favorável (real abaixo do padrão), D = desfavorável (slide 61). A variação de custo usa a quantidade real e por isso inclui a variação mista.')], resposta: 'Variação total ' + fd(tp + tq) }; } };
  // 14. Padrão de quantidade com perdas
  S.padraoqtd = { nome: 'Padrão de quantidade com perdas e refugos', tema: 'Custo padrão (sl. 60)',
    palavras: [['perda', 2], ['refugo', 3], ['padrao de quantidade', 4], ['processo continuo', 2], ['materias? primas?', 1]],
    campos: [{ id: 'perdas', label: 'Perdas em sequência (%; primeiro a do início do processo)', tipo: 'lista', def: '6; 2' }, { id: 'nmp', label: 'Número de matérias-primas em partes iguais (opcional)', def: 1 }, { id: 'qf', label: 'Quantidade final desejada (opcional; padrão 1)', def: 1 }],
    auto(t) { const o = {}; const p = CU.numerosDoTexto(t).filter((n) => n.pct).map((n) => n.v); if (p.length) o.perdas = p.join('; '); const f = fold(t); const m = /\b(duas|tres|quatro|2|3|4) materias?[ -]?primas?/.exec(f); if (m) o.nmp = String({ duas: 2, tres: 3, quatro: 4 }[m[1]] || m[1]); return o; },
    calc(v) { const ps = lista(v.perdas).map((x) => x / 100), k = Math.max(1, Math.round(num(v.nmp) || 1)), qf = num(v.qf) || 1; let q = qf; const rows = []; for (let j = ps.length - 1; j >= 0; j--) { const prev = q; q = q / (1 - ps[j]); rows.unshift(['Antes da perda ' + (j + 1) + ' (' + pct(ps[j], 1) + ')', N(q, 6), '(' + N(q - prev, 6) + ')']); }
      return { blocos: [P('De trás para frente: divide-se pela fração que sobra em cada etapa, da última para a primeira.'), EQ('Entrada = ', N(qf), ps.slice().reverse().map((p) => ' ÷ ' + N(1 - p, 4)).join(''), ' = ', N(q, 6)), TB('Padrão físico', ['Etapa', 'Quantidade', 'Perda'], [...rows, ['Produto final', N(qf, 6), '']]), ANS(`Entrada de ${N(q, 4)} por ${N(qf)} de produto final` + (k > 1 ? `; ${N(q / k, 4)} de cada uma das ${k} matérias-primas.` : '.'))], resposta: `${N(q, 4)} de entrada` }; } };
  // 15. Preço de transferência
  S.transf = { nome: 'Preço de transferência e retorno sobre o ativo', tema: 'Contabilidade divisional (sl. 66–68)',
    palavras: [['preco de transferencia', 6], ['divis(ao|oes)', 3], ['retorno sobre o ativo', 3]],
    campos: [{ id: 'q', label: 'Unidades transferidas de A para B', def: 8000 }, { id: 'cva', label: 'A: custos variáveis totais', def: 4000 }, { id: 'cfa', label: 'A: custos fixos totais', def: 4500 }, { id: 'ata', label: 'A: ativos', def: 2000 }, { id: 'rb', label: 'B: receita com terceiros', def: 35200 }, { id: 'cvb', label: 'B: custos variáveis próprios', def: 16000 }, { id: 'cfb', label: 'B: custos fixos próprios', def: 10000 }, { id: 'atb', label: 'B: ativos', def: 4000 }, { id: 'pts', label: 'Preços de transferência a testar (; vazio = custo total de A)', tipo: 'texto', def: '; 1,03' }],
    calc(v) { const q = num(v.q), cva = num(v.cva), cfa = num(v.cfa), ata = num(v.ata), rb = num(v.rb), cvb = num(v.cvb), cfb = num(v.cfb), atb = num(v.atb); const custo = (cva + cfa) / q; const pts = String(v.pts || '').split(';').map((x) => x.trim()).map((x) => (x ? num(x) : custo)); const cons = rb - cva - cfa - cvb - cfb;
      const rows = pts.map((pt) => { const ra = q * pt - cva - cfa, rbb = rb - q * pt - cvb - cfb; return [N(pt, 4) + (Math.abs(pt - custo) < 1e-9 ? ' (custo)' : ''), N(ra, 2), pct(ra / ata, 1), N(rbb, 2), pct(rbb / atb, 1), N(ra + rbb, 2), pct((ra + rbb) / (ata + atb), 2)]; });
      return { blocos: [EQ('Custo de produção de A = ', F(N(cva) + ' + ' + N(cfa), N(q)), ' = ', N(custo, 4), ' por unidade'), TB('Resultado e retorno por preço de transferência', ['Preço', 'Resultado A', 'Retorno A', 'Resultado B', 'Retorno B', 'Consolidado', 'Retorno empresa'], rows), ANS(`O consolidado é ${N(cons, 2)} (${pct(cons / (ata + atb), 2)}) em todos os preços: o preço de transferência só divide o resultado.`), NOTE('Para decidir comprar fora ou vender a terceiros, compare o consolidado de cada alternativa (o que varia para a empresa).')], resposta: 'Consolidado ' + N(cons, 2) }; } };
  // 16. Custo da hora de MOD
  S.custohora = { nome: 'Custo-padrão da mão de obra (hora e por unidade)', tema: 'Custo padrão (sl. 60)',
    palavras: [['encargos sociais', 4], ['beneficios', 2], ['salario', 2], ['custo horario', 3]],
    campos: [{ id: 's', label: 'Salário por hora', def: 4, pistas: ['salario horario medio[^0-9]{0,40}'] }, { id: 'e', label: 'Encargos sociais (% do salário)', def: 70 }, { id: 'b', label: 'Benefícios (% do salário)', def: 20 }, { id: 'h', label: 'Horas por unidade de produto', def: 0.085 }],
    calc(v) { const s = num(v.s), e = num(v.e) / 100, b = num(v.b) / 100, h = num(v.h); const ch = s * (1 + e + b);
      return { blocos: [EQ('Custo por hora = ', N(s, 2), ' × (1 + ', N(e, 2), ' + ', N(b, 2), ') = ', N(ch, 2)), EQ('Custo de MOD por unidade = ', N(h, 4), ' × ', N(ch, 2), ' = ', N(h * ch, 4)), TB('Composição', ['Item', 'Valor'], [['Salário/h', N(s, 2)], ['Encargos', N(s * e, 2)], ['Benefícios', N(s * b, 2)], ['Custo por hora', N(ch, 2)], ['Horas por unidade', N(h, 4)], ['Custo de MOD por unidade', N(h * ch, 4)]]), ANS(`Custo por hora ${N(ch, 2)}; MOD por unidade ${N(h * ch, 4)}.`)], resposta: `${N(h * ch, 4)} por unidade` }; } };
  // 17. Preço para retorno sobre o PL
  S.retornopl = { nome: 'Preço mínimo para retorno sobre o patrimônio líquido', tema: 'Formação de preço',
    palavras: [['patrimonio liquido', 4], ['retorno de', 2], ['menor preco', 3], ['aliquota', 1]],
    campos: [{ id: 'pl', label: 'PL inicial', def: 1500000 }, { id: 'r', label: 'Retorno desejado (% a.a.)', def: 25 }, { id: 'base', label: 'Base do retorno (final = 1, inicial = 0)', def: 1 }, { id: 'ir', label: 'Imposto sobre o lucro (%)', def: 15 }, { id: 'q', label: 'Quantidade vendida', def: 30000 }, { id: 'cvp', label: 'Custo variável (% do preço)', def: 25 }, { id: 'com', label: 'Comissões/despesas variáveis (% do preço)', def: 10 }, { id: 'fx', label: 'Custos e despesas fixos totais', def: 155000 }, { id: 'pm', label: 'Preço de mercado para testar (opcional)', def: 37 }],
    calc(v) { const pl = num(v.pl), r = num(v.r) / 100, fin = num(v.base) !== 0, ir = num(v.ir) / 100, q = num(v.q), m = 1 - num(v.cvp) / 100 - num(v.com) / 100, fx = num(v.fx), pm = num(v.pm) || 0;
      const LL = fin ? r * pl / (1 - r) : r * pl, LAIR = LL / (1 - ir), P = (fx + LAIR) / (m * q); const B = [EQ(fin ? 'LL = r × (PL + LL) → LL = ' : 'LL = r × PL = ', N(LL, 2)), EQ('LAIR = ', F(N(LL, 2), '1 − ' + N(ir, 2)), ' = ', N(LAIR, 2)), EQ(N(m, 2), ' × P × ', N(q), ' = ', N(fx), ' + ', N(LAIR, 2), ' → P = ', N(P, 4))];
      let resp = `Preço mínimo ${N(P, 4)}`; if (pm) { const fm = m * pm * q - LAIR; B.push(EQ('Fixos-meta com preço ', N(pm, 2), ' = ', N(m, 2), ' × ', N(pm, 2), ' × ', N(q), ' − ', N(LAIR, 2), ' = ', N(fm, 2))); resp += `; fixos-meta ${N(fm, 2)} (hoje ${N(fx)})`; }
      B.push(ANS(resp + '.'), NOTE('Se o retorno é sobre o PL final, o lucro entra duas vezes: é o retorno e aumenta o PL.')); return { blocos: B, resposta: resp }; } };

  // 18. Prioridade sem restrição
  S.priorizar = { nome: 'Ordem de prioridade sem restrições (margem de contribuição)', tema: 'Decisões especiais (sl. 52–53)',
    palavras: [['ordem de prioriza', 5], ['priorizacao', 3], ['nao ha limitacao', 3], ['sem (limitacao|restricao)', 2]],
    campos: [{ id: 'tab', label: 'Produtos: nome; preço; custo variável total unit.', tipo: 'tabela', def: 'A; 2760; 2070\nB; 2484; 1725\nC; 4830; 4002\nD; 1656; 1380' }],
    calc(v) { const T = tabela(v.tab).map((r) => ({ n: r[0], p: num(r[1]), cv: num(r[2]) })).filter((r) => isFinite(r.p)); T.forEach((r) => { r.mc = r.p - r.cv; r.mp = r.mc / r.p; });
      const o1 = [...T].sort((a, b) => b.mc - a.mc), o2 = [...T].sort((a, b) => b.mp - a.mp);
      return { blocos: [TB('Margem de contribuição por produto', ['Produto', 'Preço', 'CV total', 'MC unitária', 'MC %'], T.map((r) => [r.n, N(r.p), N(r.cv), N(r.mc), pct(r.mp)])), P('Custo fixo não entra: existe com ou sem cada produto, e o rateio não muda o que cada unidade acrescenta ao resultado.'),
        ANS(`Pela MC unitária: ${o1.map((r) => r.n).join(', ')}. Pela MC %: ${o2.map((r) => r.n).join(', ')}.`), NOTE('O slide 52 fala em "maior margem de contribuição". Se as ordens diferirem, confirme o critério com os professores. Produtos com MC negativa devem ser revistos.')], resposta: 'MC unit.: ' + o1.map((r) => r.n).join(' · ') }; } };
  // 19. Comportamento dos gastos
  S.comport = { nome: 'Comportamento dos gastos (fixo, variável, semivariável, semifixo) e projeção', tema: 'Introdução (sl. 12–14)',
    palavras: [['comportamento', 3], ['graficos cartesianos', 4], ['projete', 3], ['volume for zero', 3]],
    campos: [{ id: 'tab', label: 'Linhas: volume; gasto 1; gasto 2; ...', tipo: 'tabela', def: '3000; 24000; 12000; 18000; 8000\n3300; 24000; 12000; 19800; 8600\n3600; 28000; 12000; 21600; 9200\n3900; 28000; 12000; 23400; 9800\n4200; 32000; 12000; 25200; 10400' }, { id: 'proj', label: 'Volumes para projetar (;)', tipo: 'lista', def: '0; 5000' }],
    auto(t) { const L = t.split('\n').map((l) => CU.numerosDoTexto(l.replace(/^\s*ano\s*\d+/i, '')).filter((n) => !n.pct).map((n) => n.v)).filter((a) => a.length >= 3); return L.length >= 3 ? { tab: L.map((a) => a.join('; ')).join('\n') } : {}; },
    calc(v) { const T = tabela(v.tab).map((r) => r.map(num)).filter((r) => r.length >= 2 && r.every(isFinite)); const pj = lista(v.proj); const k = Math.min(...T.map((r) => r.length)) - 1; const X = T.map((r) => r[0]); const rows = [], resp = [];
      for (let j = 1; j <= k; j++) { const Y = T.map((r) => r[j]); const n = Y.length, mx = X.reduce((a, b) => a + b, 0) / n, my = Y.reduce((a, b) => a + b, 0) / n; const b = X.reduce((a, x, i) => a + (x - mx) * (Y[i] - my), 0) / X.reduce((a, x) => a + (x - mx) ** 2, 0), a = my - b * mx; const lin = Y.every((y, i) => Math.abs(y - a - b * X[i]) < 1e-6 * Math.max(1, Math.abs(y)));
        let tipo, f; if (Y.every((y) => Math.abs(y - Y[0]) < 1e-9)) { tipo = 'Fixo'; f = () => Y[0]; } else if (lin && Math.abs(a) < 1e-6 * Math.max(1, my)) { tipo = 'Variável (' + N(b, 4) + '/unid.)'; f = (x) => b * x; } else if (lin) { tipo = 'Semivariável (' + N(a, 2) + ' + ' + N(b, 4) + 'q)'; f = (x) => a + b * x; } else { tipo = 'Semifixo (degraus) ou não linear'; f = (x) => a + b * x; }
        rows.push(['Gasto ' + j, tipo, ...pj.map((x) => N(f(x), 2))]); resp.push('G' + j + ' ' + tipo.split(' ')[0].toLowerCase()); }
      const lo = Math.min(...X), hi = Math.max(...X);
      return { blocos: [TB('Classificação e projeção', ['Gasto', 'Comportamento', ...pj.map((x) => 'Volume ' + N(x))], rows), ANS(resp.join('; ') + '.'), NOTE(`Projeções fora da faixa observada (${N(lo)} a ${N(hi)}) são extrapolação. Para gasto em degraus, a projeção mostrada é a reta de regressão; projete os degraus à mão, conforme a largura de cada degrau.`)], resposta: resp.join('; ') }; } };
  // 20. Padrão de custo de material
  S.customp = { nome: 'Padrão de custo de material (ICMS, juros embutidos, frete)', tema: 'Custo padrão (sl. 60)',
    palavras: [['icms', 3], ['juros embutidos', 3], ['frete', 2], ['padrao do custo', 3]],
    campos: [{ id: 'tab', label: 'Matérias-primas: nome; preço com ICMS ($/kg); quantidade padrão (kg por unid. de produto)', tipo: 'tabela', def: 'MP1; 0,20; 0,542770\nMP2; 0,26; 0,542770' }, { id: 'icms', label: 'ICMS incluso no preço (%)', def: 15 }, { id: 'j', label: 'Juros embutidos no prazo (% no período)', def: 2 }, { id: 'fr', label: 'Frete e seguro ($ por tonelada)', def: 20 }],
    calc(v) { const T = tabela(v.tab).map((r) => ({ n: r[0], p: num(r[1]), q: num(r[2]) })); const ic = num(v.icms) / 100, j = num(v.j) / 100, fr = num(v.fr) / 1000; let tot = 0;
      const rows = T.map((r) => { const s = r.p * (1 - ic), av = s / (1 + j), c = av + fr; tot += c * r.q; return [r.n, N(r.p, 4), N(s, 4), N(av, 4), N(fr, 4), N(c, 6), N(r.q, 6), N(c * r.q, 6)]; });
      return { blocos: [P('ICMS recuperável e juros embutidos saem do custo; frete e seguro entram (custo de aquisição à vista).'), TB('Padrão de custo de material', ['MP', 'Preço c/ ICMS', 'Sem ICMS', 'À vista', 'Frete/kg', 'Custo/kg', 'Qtd. padrão', 'Custo por unid.'], rows), ANS(`Custo padrão de material = ${N(tot, 4)} por unidade de produto.`), NOTE('Supõe empresa contribuinte do ICMS (crédito integral) e juros sobre o preço total da nota.')], resposta: N(tot, 4) + ' por unidade' }; } };
  // 21. Padrão de horas
  S.horas = { nome: 'Padrão de horas de mão de obra', tema: 'Custo padrão (sl. 59–60)',
    palavras: [['funcionarios', 2], ['horas por dia', 3], ['tempo parado', 3], ['retrabalho', 2], ['padrao horario', 4]],
    campos: [{ id: 'n', label: 'Funcionários', def: 10, antes: ['funcionarios'] }, { id: 'h', label: 'Horas por dia', def: 8.5, antes: ['horas por dia'] }, { id: 'prod', label: 'Produção do dia (unidades de produto, ex.: 1000 kg)', def: 1000 }, { id: 'o', label: 'Tempo parado normal (% do dia)', def: 14 }, { id: 'r', label: 'Retrabalho/qualidade normal (% do dia)', def: 4 }],
    calc(v) { const n = num(v.n), h = num(v.h), pr = num(v.prod), o = num(v.o) / 100, r = num(v.r) / 100; const pagas = n * h, hc = pagas / pr, hi = pagas * (1 - o - r) / pr;
      return { blocos: [EQ('Horas pagas = ', N(n), ' × ', N(h, 2), ' = ', N(pagas, 2), ';   padrão corrente = ', F(N(pagas, 2), N(pr)), ' = ', N(hc, 4), ' h/unid.'), TB('Composição', ['Componente', '% do dia', 'Horas', 'Horas por unid.'], [['Produtivas', pct(1 - o - r, 0), N(pagas * (1 - o - r), 2), N(hi, 5)], ['Tempo parado', pct(o, 0), N(pagas * o, 2), N(pagas * o / pr, 5)], ['Retrabalho e qualidade', pct(r, 0), N(pagas * r, 2), N(pagas * r / pr, 5)], ['Total pago', '100%', N(pagas, 2), N(hc, 5)]]),
        ANS(`Padrão corrente ${N(hc, 4)} h por unidade (ideal, só horas produtivas: ${N(hi, 4)}).`), NOTE('No padrão corrente (sl. 59) as ineficiências normais entram; no ideal, não. Se o dia for só o tempo produtivo e as perdas vierem por cima, o padrão seria ' + N(pagas / (1 - o - r) / pr, 4) + ' h/unid.')], resposta: N(hc, 4) + ' h/unid.' }; } };

  CU.SOLVERS = S;
  CU.SOLVER_ORDER = ['comport', 'regressao', 'varabs', 'abc', 'markup', 'retornopl', 'pe1', 'pemix', 'priorizar', 'fatorlim', 'pedido', 'fazer', 'descont', 'sucata', 'substituir', 'transf', 'padraoqtd', 'customp', 'horas', 'custohora', 'variacoes'];

  // ---------- classificação e preenchimento
  CU.classificar = function (txt) {
    const f = fold(txt); const sc = CU.SOLVER_ORDER.map((id) => ({ id, s: S[id].palavras.reduce((a, [re, w]) => a + (new RegExp(re).test(f) ? w : 0), 0) })).sort((a, b) => b.s - a.s);
    return sc.filter((x) => x.s >= 2);
  };
  CU.preencher = function (id, txt) {
    const s = S[id], v = {}, auto = {};
    s.campos.forEach((c) => { v[c.id] = c.def !== undefined ? (typeof c.def === 'number' ? N(c.def, Number.isInteger(c.def) ? 0 : 4).replace(/,?0+$/, (m) => (m.startsWith(',') ? '' : m)) : c.def) : ''; });
    if (txt) {
      s.campos.forEach((c) => { if (c.pistas || c.antes) { const x = c.antes ? achar(txt, c.antes, { antes: true }) : achar(txt, c.pistas, { aceitaPct: c.aceitaPct, semDinheiro: c.semDinheiro }); if (x !== undefined) { const y = c.inverso ? 100 - x : x; v[c.id] = N(y, Number.isInteger(y) ? 0 : 4); auto[c.id] = true; } } });
      if (s.auto) { const a = s.auto(txt) || {}; Object.assign(v, a); Object.keys(a).forEach((k) => (auto[k] = true)); }
    }
    return { v, auto };
  };
  CU.resolver = function (id, v) { return S[id].calc(v); };

  // ---------- separar exercícios de um texto importado
  CU.separarExercicios = function (txt) {
    const lines = String(txt).replace(/\r/g, '').split('\n'); const items = []; let cur = null;
    const head = /^\s*((exerc[ií]cio|quest[aã]o|problema|caso)\s*n?[ºo°.]?\s*\d+[a-z]?\b|\d{1,2}\s*[\)\.\-–]\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ]))/i;
    const secao = /^\s*[IVX]{1,4}\s*\)\s+[A-ZÁÉÍÓÚÂÊÔÃÕÇ]/;
    for (const l of lines) { if (secao.test(l)) { if (cur) items.push(cur); cur = null; continue; } if (head.test(l)) { if (cur) items.push(cur); cur = { titulo: l.trim().slice(0, 90), texto: l }; } else if (cur) cur.texto += '\n' + l; else if (l.trim()) { cur = cur || { titulo: 'Trecho inicial', texto: '' }; cur.texto += (cur.texto ? '\n' : '') + l; } }
    if (cur) items.push(cur);
    return items.map((x) => ({ ...x, texto: x.texto.trim() })).filter((x) => x.texto.length > 25);
  };
})(typeof window !== 'undefined' ? window : globalThis);
