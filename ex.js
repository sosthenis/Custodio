/* Custodio · ex.js — questões da lista: enunciado original, resolução, simulador (da lista resolvida anterior), teste rápido e modo estudo. */
(function () {
  const CU = window.CU;
  const BRL = CU.BRL;
  const annuity = (i, n) => (i === 0 ? n : (1 - Math.pow(1 + i, -n)) / i);
const SIM = {
'I.1': {
  inputs: [{ id: 'q', label: 'Volume de produção', unit: 'unid.', min: 0, max: 6000, step: 100, v: 5000 }],
  calc(v) {
    const q = v.q, g1 = 24000 + 4000 * Math.floor((q - 3000) / 600), g2 = 12000, g3 = 6 * q, g4 = 2000 + 2 * q;
    const steps = []; for (let k = -5; k <= 5; k++) { const x0 = Math.max(0, 3000 + 600 * k), x1 = Math.min(6000, 3600 + 600 * k); if (x1 > x0) { const y = 24000 + 4000 * k; steps.push([x0, y], [x1, y]); } }
    const dq = [3000, 3300, 3600, 3900, 4200];
    return {
      out: [['Gasto 1 · semifixo', g1, { pre: 'R$ ', suf: ' mil' }], ['Gasto 2 · fixo', g2, { pre: 'R$ ', suf: ' mil' }], ['Gasto 3 · variável', g3, { pre: 'R$ ', suf: ' mil' }], ['Gasto 4 · semivariável', g4, { pre: 'R$ ', suf: ' mil' }], ['Soma dos quatro', g1 + g2 + g3 + g4, { pre: 'R$ ', suf: ' mil' }, 'em']],
      note: (q < 3000 || q > 4200) ? 'Volume fora da faixa observada (3.000 a 4.200): a projeção é extrapolação.' : 'Volume dentro da faixa observada nos dados.',
      chart: { type: 'line', xlabel: 'Volume de produção (unid.)', ylabel: 'R$ mil', x: [0, 6000], y: [0, 45000], band: [3000, 4200], vline: q,
        series: [{ name: 'Gasto 1 · semifixo', pts: steps, c: 1 }, { name: 'Gasto 2 · fixo', fn: () => 12000, c: 2 }, { name: 'Gasto 3 · variável', fn: x => 6 * x, c: 3 }, { name: 'Gasto 4 · semivariável', fn: x => 2000 + 2 * x, c: 4 }],
        dots: [{ pts: dq.map((x, i) => [x, [24000, 24000, 28000, 28000, 32000][i]]), c: 1 }, { pts: dq.map(x => [x, 12000]), c: 2 }, { pts: dq.map(x => [x, 6 * x]), c: 3 }, { pts: dq.map(x => [x, 2000 + 2 * x]), c: 4 }] }
    };
  } },
'I.2': {
  inputs: [{ id: 'x', label: 'Quantidade', unit: 'unid.', min: 15000, max: 40000, step: 500, v: 35000 },
           { id: 'm', label: 'Método para viagem', type: 'select', opts: ['Regressão linear', 'Máximo e mínimo'], v: 0 }],
  calc(v) {
    const aE = 20000, bE = 5, aV = v.m == 0 ? 21942.857142857145 : 23333.333333333332, bV = v.m == 0 ? 2.3714285714285714 : 2.3333333333333335;
    const xs = [20000, 22000, 24000, 26000, 28000, 30000, 32000], en = [120000, 130000, 140000, 150000, 160000, 170000, 180000], vi = [70000, 74000, 78000, 83600, 88400, 93200, 98000];
    const out = v.x < 20000 || v.x > 32000;
    return {
      out: [['Energia · fixo', aE, { pre: 'R$ ', suf: ' mil' }], ['Energia · variável', bE, { pre: 'R$ ', suf: ' mil/un.', d: 0 }], ['Energia estimada', aE + bE * v.x, { pre: 'R$ ', suf: ' mil' }, 'em'],
            ['Viagem · fixo', aV, { pre: 'R$ ', suf: ' mil', d: 2 }], ['Viagem · variável', bV, { pre: 'R$ ', suf: ' mil/un.', d: 4 }], ['Viagem estimada', aV + bV * v.x, { pre: 'R$ ', suf: ' mil', d: 2 }, 'em']],
      note: out ? 'Quantidade fora da faixa observada (20.000 a 32.000): estimativa por extrapolação.' : 'Quantidade dentro da faixa observada.',
      chart: { type: 'line', xlabel: 'Quantidade (unid.)', ylabel: 'R$ mil', x: [15000, 40000], y: [50000, 230000], vline: v.x,
        series: [{ name: 'Energia: 20.000 + 5x', fn: x => aE + bE * x, c: 1 }, { name: 'Viagem: reta ' + (v.m == 0 ? 'de regressão' : 'máx.–mín.'), fn: x => aV + bV * x, c: 2 }],
        dots: [{ pts: xs.map((x, i) => [x, en[i]]), c: 1 }, { pts: xs.map((x, i) => [x, vi[i]]), c: 2 }],
        marks: [{ x: v.x, y: aE + bE * v.x, c: 1 }, { x: v.x, y: aV + bV * v.x, c: 2 }] }
    };
  } },
'II.1': {
  inputs: [{ id: 'p', label: 'Unidades produzidas', unit: 'unid.', min: 12000, max: 20000, step: 500, v: 15000 },
           { id: 's', label: 'Unidades vendidas', unit: 'unid.', min: 6000, max: 15000, step: 500, v: 12000 }],
  calc(v) {
    const s = Math.min(v.s, v.p), p = v.p;
    const lv = s * (50 - 25 - 5) - 150000 - 50000, cu = 25 + 150000 / p, la = s * (50 - cu) - 5 * s - 50000;
    return {
      out: [['Custo unitário (absorção)', cu, { pre: 'R$ ', d: 2 }], ['Lucro · custeio variável', lv, { pre: 'R$ ' }, lv < 0 ? 'bad' : ''], ['Lucro · custeio por absorção', la, { pre: 'R$ ' }, la < 0 ? 'bad' : ''],
            ['Diferença (absorção − variável)', la - lv, { pre: 'R$ ' }, 'em'], ['Estoque final', p - s, { suf: ' un.' }], ['Custo fixo "estocado"', (p - s) * 150000 / p, { pre: 'R$ ' }]],
      note: v.s > v.p ? 'Vendas limitadas à produção (não há estoque inicial).' : 'A diferença entre os lucros é sempre o custo fixo que fica no estoque: (produção − vendas) × custo fixo por unidade.',
      chart: { type: 'bar', ylabel: 'Lucro (R$)', cats: ['Custeio variável', 'Custeio por absorção'], series: [{ name: 'Lucro', vals: [lv, la], c: 1 }] }
    };
  } },
'II.2': {
  inputs: [{ id: 'ps', label: 'Preço do Standard', unit: '$/un.', min: 1.5, max: 2.5, step: 0.01, v: 1.95, d: 2 },
           { id: 'pa', label: 'Preço do Alta qualidade', unit: '$/un.', min: 3.0, max: 4.2, step: 0.01, v: 3.60, d: 2 }],
  calc(v) {
    const cuT = [2.06, 3.01], cuA = [1.8959047619047622, 3.5022857142857142], q = [300000, 100000], pr = [v.ps, v.pa];
    const rT = [0, 1].map(i => (pr[i] - cuT[i]) * q[i]), rA = [0, 1].map(i => (pr[i] - cuA[i]) * q[i]);
    return {
      out: [['Standard · resultado tradicional', rT[0], { pre: '$ ' }, rT[0] < 0 ? 'bad' : 'ok'], ['Standard · resultado ABC', rA[0], { pre: '$ ' }, rA[0] < 0 ? 'bad' : 'ok'],
            ['Alta qualidade · tradicional', rT[1], { pre: '$ ' }, rT[1] < 0 ? 'bad' : 'ok'], ['Alta qualidade · ABC', rA[1], { pre: '$ ' }, rA[1] < 0 ? 'bad' : 'ok'],
            ['Total (igual nos dois)', rT[0] + rT[1], { pre: '$ ' }, 'em']],
      note: 'Custos unitários fixos no exemplo: tradicional 2,06 e 3,01; ABC 1,8959 e 3,5023. Mude os preços e veja qual método indicaria prejuízo.',
      chart: { type: 'bar', ylabel: 'Resultado ($)', cats: ['Standard', 'Alta qualidade'], series: [{ name: 'Absorção tradicional', vals: rT, c: 5 }, { name: 'ABC', vals: rA, c: 1 }] }
    };
  } },
'III.1': {
  inputs: [{ id: 'c', label: 'Despesas comerciais', unit: '%', min: 0, max: 30, step: 0.5, v: 12, d: 1 }, { id: 'a', label: 'Despesas administrativas', unit: '%', min: 0, max: 30, step: 0.5, v: 11, d: 1 },
           { id: 'f', label: 'Custo financeiro', unit: '%', min: 0, max: 20, step: 0.5, v: 6, d: 1 }, { id: 'l', label: 'Margem de lucro', unit: '%', min: 0, max: 30, step: 0.5, v: 1, d: 1 },
           { id: 'k', label: 'Custo do produto', unit: '$', min: 50000, max: 500000, step: 10000, v: 200000 }],
  calc(v) {
    const s = (v.c + v.a + v.f + v.l) / 100, m = 1 / (1 - s), p = v.k * m, errado = v.k * (1 + s);
    return {
      out: [['Soma dos percentuais', s * 100, { suf: '%', d: 1 }], ['Divisor (1 − soma)', 1 - s, { d: 4 }], ['Mark-up multiplicador', m, { d: 4 }, 'em'], ['Preço sem impostos', p, { pre: '$ ', d: 2 }, 'em'],
            ['Preço errado (custo × (1 + soma))', errado, { pre: '$ ', d: 2 }, 'bad'], ['Diferença', p - errado, { pre: '$ ', d: 2 }]],
      note: s >= 1 ? 'A soma dos percentuais chegou a 100%: não há preço possível.' : 'O preço errado não cobre os percentuais, porque eles incidem sobre o preço, não sobre o custo.',
      chart: { type: 'bar', ylabel: '$', cats: ['Custo', 'Comerciais', 'Administrativas', 'Financeiro', 'Lucro'], series: [{ name: 'Composição do preço', vals: [v.k, p * v.c / 100, p * v.a / 100, p * v.f / 100, p * v.l / 100], c: 1 }] }
    };
  } },
'III.2': {
  inputs: [{ id: 'r', label: 'Retorno desejado sobre o PL final', unit: '%', min: 5, max: 40, step: 0.5, v: 25, d: 1 }, { id: 'ir', label: 'Imposto de renda', unit: '%', min: 0, max: 34, step: 1, v: 15 },
           { id: 'pm', label: 'Preço de mercado', unit: '$', min: 30, max: 45, step: 0.25, v: 37, d: 2 }],
  calc(v) {
    const r = v.r / 100, ir = v.ir / 100, LL = r * 1500000 / (1 - r), LAIR = LL / (1 - ir), Pmin = (155000 + LAIR) / (0.65 * 30000), fm = 0.65 * v.pm * 30000 - LAIR;
    const ll = P => (0.65 * P * 30000 - 155000) * (1 - ir);
    return {
      out: [['Lucro líquido necessário', LL, { pre: '$ ', d: 2 }], ['Lucro antes do IR', LAIR, { pre: '$ ', d: 2 }], ['Preço mínimo', Pmin, { pre: '$ ', d: 4 }, 'em'],
            ['Fixos totais meta (preço de mercado)', fm, { pre: '$ ', d: 2 }, fm < 0 ? 'bad' : 'em'], ['Despesas fixas meta (CIF mantido)', fm - 105000, { pre: '$ ', d: 2 }, fm - 105000 < 0 ? 'bad' : '']],
      note: 'O lucro conta duas vezes: é o retorno e também aumenta o PL sobre o qual o retorno é medido. Por isso LL = r × PL inicial ÷ (1 − r).',
      chart: { type: 'line', xlabel: 'Preço de venda ($)', ylabel: 'Lucro líquido ($)', x: [30, 45], hline: { y: LL, label: 'meta' }, vline: Pmin,
        series: [{ name: 'Lucro líquido com fixos de $ 155.000', fn: ll, c: 1 }], marks: [{ x: Pmin, y: LL, c: 1 }] }
    };
  } },
'IV.1': {
  inputs: [{ id: 'mix', label: 'Participação de A no volume', unit: '%', min: 0, max: 100, step: 5, v: 80 }, { id: 'cf', label: 'Custos fixos', unit: 'R$', min: 100000, max: 300000, step: 10000, v: 200000 },
           { id: 'q', label: 'Vendas totais', unit: 'unid.', min: 4000, max: 16000, step: 500, v: 10000 }],
  calc(v) {
    const a = v.mix / 100, mcm = a * 20 + (1 - a) * 45, pm = a * 90 + (1 - a) * 140, cvm = pm - mcm;
    const PE = v.cf / mcm, RT = v.q * pm, RPE = PE * pm, MC = v.q * mcm, LO = MC - v.cf, MS = (RT - RPE) / RT;
    const xmax = Math.max(16000, Math.ceil(PE * 1.3 / 1000) * 1000);
    return {
      out: [['MC unitária média', mcm, { pre: 'R$ ', d: 2 }], ['Ponto de equilíbrio', PE, { suf: ' un.' }, 'em'], ['Receita de equilíbrio', RPE, { pre: 'R$ ' }],
            ['Lucro operacional', LO, { pre: 'R$ ' }, LO < 0 ? 'bad' : 'ok'], ['Margem de segurança', MS * 100, { suf: '%', d: 1 }, MS < 0 ? 'bad' : ''], ['Alavancagem operacional', LO > 0 ? MC / LO : null, { d: 2 }]],
      note: 'PE: A ' + BRL(PE * a) + ' un. e B ' + BRL(PE * (1 - a)) + ' un. Mais B no mix eleva a margem média e baixa o ponto de equilíbrio.',
      chart: { type: 'line', xlabel: 'Unidades vendidas', ylabel: 'R$', x: [0, xmax], vline: v.q, vlabel: 'vendas',
        series: [{ name: 'Receita total', fn: x => pm * x, c: 1 }, { name: 'Custos e despesas totais', fn: x => v.cf + cvm * x, c: 2 }, { name: 'Custos fixos', fn: () => v.cf, c: 5, dash: true }],
        marks: [{ x: PE, y: RPE, c: 0, label: 'PE' }] }
    };
  } },
'IV.2': {
  inputs: [{ id: 'cf', label: 'Custos fixos', unit: '$', min: 600000, max: 2000000, step: 20000, v: 1240000 }, { id: 'qa', label: 'Vendas esperadas de A', unit: 'unid.', min: 0, max: 400000, step: 10000, v: 100000 },
           { id: 'qb', label: 'Vendas esperadas de B', unit: 'unid.', min: 0, max: 400000, step: 10000, v: 150000 }, { id: 'qc', label: 'Vendas esperadas de C', unit: 'unid.', min: 0, max: 400000, step: 10000, v: 250000 }],
  calc(v) {
    const q = [v.qa, v.qb, v.qc], p = [5, 6, 7], mc = [2, 4, 3], Q = q[0] + q[1] + q[2];
    if (Q === 0) return { out: [['Sem vendas', null, {}]], note: 'Defina ao menos um produto com vendas.', chart: null };
    const mcm = q.reduce((s, x, i) => s + x * mc[i], 0) / Q, PE = v.cf / mcm, pe = q.map(x => PE * x / Q);
    return {
      out: [['MC unitária média', mcm, { pre: '$ ', d: 2 }], ['PE total', PE, { suf: ' un.' }, 'em'], ['PE de A', pe[0], { suf: ' un.' }], ['PE de B', pe[1], { suf: ' un.' }], ['PE de C', pe[2], { suf: ' un.' }],
            ['Receita de equilíbrio', pe.reduce((s, x, i) => s + x * p[i], 0), { pre: '$ ' }, 'em']],
      note: 'Prova: ' + pe.map((x, i) => BRL(x) + ' × ' + mc[i]).join(' + ') + ' = ' + BRL(pe.reduce((s, x, i) => s + x * mc[i], 0)) + ' = custos fixos.',
      chart: { type: 'bar', ylabel: 'Unidades no PE', cats: ['A', 'B', 'C'], series: [{ name: 'PE (unid.)', vals: pe, c: 1 }] }
    };
  } },
'V.1': {
  inputs: [{ id: 'k', label: 'Critério', type: 'select', opts: ['Margem de contribuição unitária', 'Margem de contribuição %'], v: 0 }],
  calc(v) {
    const d = { A: [2760, 2070], B: [2484, 1725], C: [4830, 4002], D: [1656, 1380] };
    const val = Object.entries(d).map(([k, [p, c]]) => [k, v.k == 0 ? p - c : (p - c) / p * 100]);
    val.sort((a, b) => b[1] - a[1]);
    return {
      out: val.map(([k, x], i) => [(i + 1) + 'º · produto ' + k, x, v.k == 0 ? { pre: '$ ' } : { suf: '%', d: 2 }, i === 0 ? 'em' : '']),
      note: 'A ordem muda com o critério: confirme com os professores qual se espera. Custo fixo não entra: ele existe com ou sem cada produto.',
      chart: { type: 'hbar', xlabel: v.k == 0 ? 'MC unitária ($)' : 'MC (%)', cats: val.map(x => x[0]), series: [{ name: v.k == 0 ? 'MC unitária' : 'MC %', vals: val.map(x => x[1]), c: 1 }] }
    };
  } },
'V.2': {
  inputs: [{ id: 'x', label: 'Produto X', unit: 'un.', min: 0, max: 30, step: 1, v: 12 }, { id: 'y', label: 'Produto Y', unit: 'un.', min: 0, max: 30, step: 1, v: 30 }, { id: 'z', label: 'Produto Z', unit: 'un.', min: 0, max: 30, step: 1, v: 30 }],
  presets: [{ label: 'Ordem dos slides', v: { x: 12, y: 30, z: 30 } }, { label: 'Ótimo inteiro', v: { x: 15, y: 28, z: 30 } }],
  calc(v) {
    const uso = 8 * v.x + 10 * v.y + 8 * v.z, mc = 480 * v.x + 605 * v.y + 495 * v.z, ok = uso <= 640;
    return {
      out: [['Uso do componente A', uso, { suf: ' de 640' }, ok ? (uso === 640 ? 'ok' : '') : 'bad'], ['Saldo de A', 640 - uso, { suf: ' un.' }, ok ? '' : 'bad'],
            ['Margem de contribuição', mc, { pre: '$ ' }, ok ? 'em' : 'bad'], ['Lucro do mês', mc - 15000, { pre: '$ ' }, ok ? 'em' : 'bad']],
      note: ok ? (mc === 38990 ? 'Este é o ótimo: nenhuma combinação inteira dá mais que $ 38.990.' : 'O máximo possível é $ 38.990. Tente chegar lá.') : 'Plano inviável: usa mais de 640 unidades de A.',
      chart: { type: 'bar', ylabel: 'Unidades de A', cats: ['X', 'Y', 'Z', 'Saldo'], series: [{ name: 'Uso de A', vals: [8 * v.x, 10 * v.y, 8 * v.z, Math.max(0, 640 - uso)], c: 1 }] }
    };
  } },
'V.3': {
  inputs: [{ id: 'p', label: 'Preço oferecido', unit: '$/bola', min: 0.2, max: 2.5, step: 0.05, v: 1.0, d: 2 }, { id: 'q', label: 'Quantidade do pedido', unit: 'bolas/mês', min: 0, max: 700000, step: 50000, v: 300000 },
           { id: 'fx', label: 'Custo fixo adicional', unit: '$/mês', min: 0, max: 300000, step: 10000, v: 0 },
           { id: 'cf', label: 'Custos fixos atuais (o enunciado não fecha)', type: 'select', opts: ['$ 320.000 (fecha com o total de $ 480.000)', '$ 120.000 (valor escrito na tabela)'], v: 0 }],
  calc(v) {
    const cf = v.cf == 1 ? 120000 : 320000;
    const inc = v.q * (v.p - 0.40) - v.fx, antes = 1000000 - 160000 - cf, cap = 400000 + v.q;
    return {
      out: [['Resultado sem o pedido', antes, { pre: '$ ' }], ['Resultado incremental', inc, { pre: '$ ' }, inc > 0 ? 'ok' : 'bad'], ['Resultado com o pedido', antes + inc, { pre: '$ ' }, 'em'],
            ['Capacidade usada', cap / 10000, { suf: '%', d: 0 }, cap > 1000000 ? 'bad' : ''], ['Decisão', null, { txt: inc > 0 && cap <= 1000000 ? 'Aceitar' : 'Recusar' }, inc > 0 && cap <= 1000000 ? 'ok' : 'bad']],
      note: (cap > 1000000 ? 'O pedido passa da capacidade instalada de 1 milhão de bolas/mês. ' : 'Só importa o que varia com a decisão: o preço precisa cobrir o custo variável de $ 0,40 e algum custo fixo novo. ') +
            'Os fixos atuais mudam o resultado antes e depois, mas não o incremental: a decisão é a mesma nas duas leituras.',
      chart: { type: 'bar', ylabel: '$/mês', cats: ['Sem o pedido', 'Com o pedido'], series: [{ name: 'Resultado', vals: [antes, antes + inc], c: 1 }] }
    };
  } },
'V.4': {
  inputs: [{ id: 'l', label: 'Linha desativada', type: 'select', opts: ['Nenhuma', 'A', 'B', 'C'], v: 0 }],
  calc(v) {
    const md = { A: 42500, B: 29500, C: 5000 }, lab = ['Nenhuma', 'A', 'B', 'C'][v.l], tot = 20000 - (md[lab] || 0);
    const cen = ['Nenhuma', 'Sem A', 'Sem B', 'Sem C'], vals = [20000, 20000 - 42500, 20000 - 29500, 20000 - 5000];
    return {
      out: [['Margem direta de A', 42500, { pre: '$ ' }], ['Margem direta de B', 29500, { pre: '$ ' }], ['Margem direta de C', 5000, { pre: '$ ' }], ['Lucro total da empresa', tot, { pre: '$ ' }, tot < 20000 ? 'bad' : 'em']],
      note: lab === 'Nenhuma' ? 'Margem direta = MC − fixos evitáveis. Toda linha com margem direta positiva ajuda a pagar os $ 57.000 de custos comuns.' : 'Sem a linha ' + lab + ', a empresa perde ' + BRL(md[lab]) + ' de margem direta; depreciação e aluguéis continuam.',
      chart: { type: 'bar', ylabel: 'Lucro total ($)', cats: cen, series: [{ name: 'Lucro total', vals, c: 1 }], hi: v.l }
    };
  } },
'V.5': {
  inputs: [{ id: 's', label: 'Venda como sucata', unit: '$', min: 0, max: 80000, step: 5000, v: 30000 }, { id: 'c', label: 'Custo do recondicionamento', unit: '$', min: 0, max: 120000, step: 5000, v: 60000 },
           { id: 'p', label: 'Venda após recondicionar', unit: '$', min: 40000, max: 150000, step: 5000, v: 100000 }],
  calc(v) {
    const r = v.p - v.c, d = r - v.s;
    return {
      out: [['Sucatear', v.s, { pre: '$ ' }], ['Recondicionar (líquido)', r, { pre: '$ ' }], ['Diferença', d, { pre: '$ ' }, d >= 0 ? 'ok' : 'bad'], ['Decisão', null, { txt: d > 0 ? 'Recondicionar' : (d < 0 ? 'Sucatear' : 'Indiferente') }, 'em']],
      note: 'Os $ 80.000 de fabricação são custo perdido: iguais nas duas alternativas, não entram na conta.',
      chart: { type: 'bar', ylabel: '$', cats: ['Sucatear', 'Recondicionar'], series: [{ name: 'Resultado', vals: [v.s, r], c: 1 }] }
    };
  } },
'V.6': {
  inputs: [{ id: 'r', label: 'MOD realocada se comprar', unit: '%', min: 0, max: 100, step: 5, v: 50 }, { id: 'b', label: 'Preço de compra', unit: '$/un.', min: 14, max: 25, step: 0.5, v: 19, d: 2 }],
  calc(v) {
    const ev = 12 + 2 + 7 * v.r / 100, eco = (v.b - ev) * 10000;
    return {
      out: [['Custo evitável por unidade', ev, { pre: '$ ', d: 2 }, 'em'], ['Preço de compra', v.b, { pre: '$ ', d: 2 }], ['Economia anual ao fabricar', eco, { pre: '$ ' }, eco >= 0 ? 'ok' : 'bad'],
            ['Decisão', null, { txt: eco > 0 ? 'Continuar fabricando' : (eco < 0 ? 'Comprar' : 'Indiferente') }, 'em']],
      note: 'Evitável = material 12 + indiretos variáveis 2 + parte da MOD que de fato deixaria de ser paga (7 × % realocada).',
      chart: { type: 'bar', ylabel: '$/un.', cats: ['Custo evitável', 'Preço de compra'], series: [{ name: '$/un.', vals: [ev, v.b], c: 1 }] }
    };
  } },
'V.7': {
  inputs: [{ id: 'i', label: 'Custo de capital', unit: '% a.a.', min: 0, max: 30, step: 0.5, v: 10, d: 1 }],
  calc(v) {
    const npv = i => -52000 + 15000 * annuity(i / 100, 5), x = npv(v.i);
    return {
      out: [['Investimento líquido', 52000, { pre: '$ ' }], ['Economia anual', 15000, { pre: '$ ' }], ['Economia sem desconto (5 anos)', 23000, { pre: '$ ' }], ['VPL da substituição', x, { pre: '$ ', d: 2 }, x >= 0 ? 'ok' : 'bad'],
            ['TIR', 13.596, { suf: '% a.a.', d: 1 }], ['Decisão', null, { txt: x >= 0 ? 'Substituir' : 'Manter' }, 'em']],
      note: 'O valor contábil do equipamento atual ($ 30.000) é custo perdido. Acima de 13,6% a.a. de custo de capital, a substituição deixa de compensar.',
      chart: { type: 'line', xlabel: 'Custo de capital (% a.a.)', ylabel: 'VPL ($)', x: [0, 30], hline: { y: 0, label: 'VPL = 0' }, vline: v.i,
        series: [{ name: 'VPL da substituição', fn: npv, c: 1 }], marks: [{ x: v.i, y: x, c: 1 }] }
    };
  } },
'VI.1': {
  inputs: [{ id: 't', label: 'Preço de transferência', unit: '$/un.', min: 0.5, max: 1.3, step: 0.0025, v: 1.0625, d: 4 }, { id: 'pa', label: '(d) Preço de A a terceiros', unit: '$/un.', min: 0.9, max: 1.2, step: 0.01, v: 1.07, d: 2 },
           { id: 'pct', label: '(d) Parcela que A consegue vender', unit: '%', min: 50, max: 100, step: 1, v: 95 }],
  presets: [{ label: 'A custo (1,0625)', v: { t: 1.0625 } }, { label: 'A mercado (1,03)', v: { t: 1.03 } }],
  calc(v) {
    const ra = 8000 * v.t - 8500, rb = 35200 - 8000 * v.t - 26000, qd = 8000 * v.pct / 100, alt = (qd * v.pa - (qd * 0.5 + 4500)) + (35200 - 8000 * 1.03 - 26000);
    return {
      out: [['Resultado de A', ra, { pre: '$ ' }, ra < 0 ? 'bad' : ''], ['Retorno de A', ra / 2000 * 100, { suf: '%', d: 1 }], ['Resultado de B', rb, { pre: '$ ' }, rb < 0 ? 'bad' : ''], ['Retorno de B', rb / 4000 * 100, { suf: '%', d: 1 }],
            ['Consolidado (não muda)', 700, { pre: '$ ' }, 'em'], ['Alternativa (d) consolidada', alt, { pre: '$ ', d: 0 }, alt > 700 ? 'ok' : 'bad']],
      note: 'O preço de transferência só divide o mesmo resultado entre as divisões. A alternativa (d) compensa quando passa de $ 700.',
      chart: { type: 'bar', ylabel: 'Resultado ($)', cats: ['Divisão A', 'Divisão B', 'Consolidado', 'Alternativa (d)'], series: [{ name: 'Resultado', vals: [ra, rb, 700, alt], c: 1 }] }
    };
  } },
'VII.1': {
  inputs: [{ id: 'p', label: 'Perda no processo', unit: '%', min: 0, max: 20, step: 0.5, v: 6, d: 1 }, { id: 'r', label: 'Refugo no controle de qualidade', unit: '%', min: 0, max: 10, step: 0.5, v: 2, d: 1 }],
  calc(v) {
    const ac = 1 / (1 - v.r / 100), en = ac / (1 - v.p / 100);
    return {
      out: [['Matéria-prima que entra', en, { suf: ' kg', d: 6 }, 'em'], ['MP1 (metade)', en / 2, { suf: ' kg', d: 6 }], ['MP2 (metade)', en / 2, { suf: ' kg', d: 6 }],
            ['Produto acabado', ac, { suf: ' kg', d: 6 }], ['Produto pronto para venda', 1, { suf: ' kg', d: 6 }]],
      note: 'De trás para frente: divide-se por (1 − refugo) e depois por (1 − perda).',
      chart: { type: 'bar', ylabel: 'kg', cats: ['Entra', 'Perda', 'Acabado', 'Refugo', 'Final'], series: [{ name: 'kg', vals: [en, en - ac, ac, ac - 1, 1], c: 1 }] }
    };
  } },
'VII.2': {
  inputs: [{ id: 'icms', label: 'ICMS incluso no preço', unit: '%', min: 0, max: 25, step: 0.5, v: 15, d: 1 }, { id: 'j', label: 'Juros embutidos (30 dias)', unit: '%', min: 0, max: 6, step: 0.25, v: 2, d: 2 },
           { id: 'fr', label: 'Frete e seguro', unit: '$/t', min: 0, max: 60, step: 1, v: 20 }],
  calc(v) {
    const k = (1 - v.icms / 100) / (1 + v.j / 100), f = v.fr / 1000, m1 = 0.20 * k + f, m2 = 0.26 * k + f, q = 1.0855405992184108 / 2;
    return {
      out: [['MP1 · custo padrão por kg', m1, { pre: '$ ', d: 6 }], ['MP2 · custo padrão por kg', m2, { pre: '$ ', d: 6 }], ['Material por kg de produto', q * (m1 + m2), { pre: '$ ', d: 4 }, 'em']],
      note: 'ICMS recuperável e juros embutidos saem do custo; frete e seguro entram. Quantidades do exercício VII.1 (0,542770 kg de cada MP).',
      chart: { type: 'bar', ylabel: '$/kg de MP', cats: ['MP1', 'MP2'], series: [{ name: 'Preço à vista sem ICMS', vals: [0.20 * k, 0.26 * k], c: 1 }, { name: 'Frete e seguro', vals: [f, f], c: 3 }] }
    };
  } },
'VII.3': {
  inputs: [{ id: 'n', label: 'Funcionários', unit: '', min: 5, max: 20, step: 1, v: 10 }, { id: 'h', label: 'Horas por dia', unit: 'h', min: 6, max: 10, step: 0.5, v: 8.5, d: 1 },
           { id: 'o', label: 'Tempo parado', unit: '%', min: 0, max: 30, step: 1, v: 14 }, { id: 'r', label: 'Retrabalho e qualidade', unit: '%', min: 0, max: 15, step: 1, v: 4 }],
  calc(v) {
    const pagas = v.n * v.h, hk = pagas / 1000, prod = pagas * (1 - v.o / 100 - v.r / 100) / 1000;
    return {
      out: [['Horas pagas por tonelada', pagas, { suf: ' h', d: 2 }], ['Padrão corrente', hk, { suf: ' h/kg', d: 4 }, 'em'], ['Horas produtivas por kg (padrão ideal)', prod, { suf: ' h/kg', d: 4 }], ['Ineficiência normal embutida', hk - prod, { suf: ' h/kg', d: 4 }]],
      note: 'No padrão corrente, tempo parado e retrabalho normais entram no padrão; no ideal, só as horas produtivas.',
      chart: { type: 'bar', ylabel: 'h por tonelada', cats: ['Produtivas', 'Parado', 'Retrabalho'], series: [{ name: 'Horas', vals: [prod * 1000, pagas * v.o / 100, pagas * v.r / 100], c: 1 }] }
    };
  } },
'VII.4': {
  inputs: [{ id: 's', label: 'Salário por hora', unit: '$', min: 2, max: 10, step: 0.1, v: 4, d: 2 }, { id: 'e', label: 'Encargos sociais', unit: '%', min: 0, max: 120, step: 1, v: 70 },
           { id: 'b', label: 'Benefícios espontâneos', unit: '%', min: 0, max: 60, step: 1, v: 20 }, { id: 'hk', label: 'Horas por kg', unit: 'h/kg', min: 0.05, max: 0.12, step: 0.001, v: 0.085, d: 3 }],
  calc(v) {
    const ch = v.s * (1 + v.e / 100 + v.b / 100);
    return {
      out: [['Custo por hora', ch, { pre: '$ ', d: 2 }, 'em'], ['Custo de MOD por kg', ch * v.hk, { pre: '$ ', d: 4 }, 'em']],
      note: 'Custo horário = salário × (1 + encargos + benefícios). Com o padrão de 0,085 h/kg do exercício VII.3.',
      chart: { type: 'bar', ylabel: '$/h', cats: ['Salário', 'Encargos', 'Benefícios'], series: [{ name: '$/h', vals: [v.s, v.s * v.e / 100, v.s * v.b / 100], c: 1 }] }
    };
  } },
'VII.5': {
  inputs: [{ id: 'ca', label: 'Custo real do Material A', unit: 'R$/ud.', min: 90, max: 110, step: 0.05, v: 101.65, d: 2 }, { id: 'h', label: 'Horas reais de MOD', unit: 'h', min: 200000, max: 225000, step: 400, v: 208800 },
           { id: 'tc', label: 'Taxa real dos indiretos variáveis', unit: 'R$/h', min: 0.5, max: 0.8, step: 0.01, v: 0.70, d: 2 }],
  calc(v) {
    const it = [['Material A', 96.65, v.ca, 4280, 4260], ['Material B', 0.18, 0.18, 1961300, 2000000], ['MOD', 3.80, 3.81, 213960, v.h], ['Indiretos variáveis', 0.60, v.tc, 213960, v.h], ['Indiretos fixos', 225, 223.6, 3566, 3600]];
    const vp = it.map(([, cp, cr, , qr]) => (cp - cr) * qr), vq = it.map(([, cp, , qp, qr]) => (qp - qr) * cp), tot = vp.reduce((a, b) => a + b) + vq.reduce((a, b) => a + b);
    const out = it.map(([n], i) => [n, vp[i] + vq[i], { pre: 'R$ ', d: 2, fd: true }, vp[i] + vq[i] >= 0 ? 'ok' : 'bad']);
    out.push(['Variação total', tot, { pre: 'R$ ', d: 2, fd: true }, tot >= 0 ? 'ok' : 'bad']);
    return { out, note: 'Positivo = favorável (F, real abaixo do padrão); negativo = desfavorável (D).',
      chart: { type: 'hbar', xlabel: 'R$ (+ favorável / − desfavorável)', cats: it.map(x => x[0]), series: [{ name: 'Variação de custo (preço, taxa)', vals: vp, c: 2 }, { name: 'Variação de quantidade (eficiência, volume)', vals: vq, c: 1 }] } };
  } },
};

  CU.SIM = SIM;
  CU.FIG = { 'fig/i1.png': 'I.1', 'fig/i2.png': 'I.2', 'fig/ii2.png': 'II.2', 'fig/iv1.png': 'IV.1', 'fig/vii5.png': 'VII.5' };
  CU.simDefaults = (code) => { const v = {}; SIM[code].inputs.forEach((i) => (v[i.id] = i.v)); return v; };
  const esc = CU.esc;

  // ---------- trilho de questões (LISTA 1 dos professores, LISTA COMPLEMENTAR e, em listas.js, as listas da turma)
  const NV = { 'Fácil': 'F', 'Médio': 'M', 'Difícil': 'D' };
  const short = (code) => (CU.serieOf(code) === 'comp' ? String(code).slice(2) : code);
  const goCode = (code) => { CU.state.ex = code; CU.state.exLast[CU.serieOf(code)] = code; dash.draw('ex-main'); dash.draw('ex-rail'); };
  dash.draw('ex-rail', (el) => {
    const serie = CU.serieOf(CU.state.ex), L = CU.parse(CU.SERIES[serie].L);
    const nL = CU.parse('lista').rows.length, nC = CU.parse('complementares').rows.length;
    const bt = (k, nome, n) => `<button type="button" class="${serie === k ? 'on' : ''}" data-serie="${k}" aria-pressed="${serie === k}"><span>${nome}</span>${n ? `<span class="n">${n} questões</span>` : ''}</button>`;
    let h = CU.seletorListas ? CU.seletorListas(serie) : `<div class="cu-serie" role="group" aria-label="Qual série de exercícios">${bt('lista', 'Lista dos professores', nL)}${bt('comp', 'Complementares', nC)}</div>`;
    if (serie === 'comp') h += `<p class="cu-serie-nota">Feitos no Custodio a partir das Notas de Aula. Não fazem parte da lista dos professores. Exercícios: <a href="${CU.A.compPdf}" target="_blank" rel="noopener">PDF</a> · <a href="${CU.A.compDocx}" download>Word</a>. Gabarito: <a href="${CU.A.gabPdf}" target="_blank" rel="noopener">PDF</a> · <a href="${CU.A.gabDocx}" download>Word</a>.</p>`;
    if (L.status !== 'ok') h += `<p class="cu-foot">${CU.statusMsg(L.status, serie === 'comp' ? 'os exercícios complementares' : 'a lista')}</p>`;
    else {
      const P = CU.progresso();
      h += CU.blocosOf(serie).map(([b, nome]) => `<div class="gh">${b} · ${esc(nome)}</div>` + L.rows.filter((r) => r.bloco === b).map((r) => `<button type="button" class="${r.code === CU.state.ex ? 'on' : ''}" data-go="${esc(r.code)}" title="${esc(r.titulo + (r.nivel ? ' · ' + r.nivel : ''))}"><span class="cu-cd">${esc(short(r.code))}</span><span class="tt">${esc(r.titulo)}</span>${r.nivel ? `<span class="cu-nv" title="${esc(r.nivel)}">${NV[r.nivel] || ''}</span>` : ''}<span class="cu-dot ${P[r.code] ? 'done' : CU.state.seen[r.code] ? 'seen' : ''}"></span></button>`).join('')).join('');
    }
    el.innerHTML = h;
    el.querySelectorAll('[data-serie]').forEach((b) => (b.onclick = () => { const sr = b.dataset.serie; if (sr !== serie) goCode(CU.state.exLast[sr] || (sr === 'comp' ? 'C-I.1' : 'I.1')); }));
    if (CU.ligarSeletor) CU.ligarSeletor(el);
    el.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => { goCode(b.dataset.go); const m = document.querySelector('.cu-ex-main'); if (m && m.scrollIntoView) m.scrollIntoView({ block: 'start', behavior: 'smooth' }); }));
  });

  // ---------- enunciado
  CU.enunHTML = (x) => {
    const its = (x.itens || []).length ? `<ul class="cu-itens">${x.itens.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>` : '';
    if (CU.serieOf(x.code) === 'comp') {
      // complementares: parágrafos e tabelas na ordem do enunciado
      const body = (x.partes || []).map((p) => (p.t === 'table' ? CU.tableHTML({ caption: p.caption, head: p.head, rows: p.rows }) : `<p>${esc(p.text)}</p>`)).join('');
      return `<div class="cu-enun-partes">${body}</div>${its}<p class="cu-foot" style="margin-top:6px">Exercício complementar, p. ${esc(x.pagina)} do PDF · <a href="${CU.A.compPdf}#page=${esc(x.pagina)}" target="_blank" rel="noopener">abrir o PDF</a> · <a href="${CU.A.compDocx}" download>Word</a>. Feito no Custodio a partir das Notas de Aula; não é da lista dos professores.</p>`;
    }
    const tbs = (x.tabelas || []).map((t) => CU.tableHTML({ caption: t.caption, head: t.head, rows: t.rows, foot: t.foot })).join('<div style="height:10px"></div>');
    return `<p>${esc(x.enunciado)}</p>${tbs}${its}${x.errata ? `<p class="cu-foot" style="margin-top:8px"><b>Errata do enunciado:</b> ${esc(x.errata)}</p>` : ''}<p class="cu-foot" style="margin-top:6px">Texto original da Lista de Exercícios, p. ${esc(x.pagina)} · <a href="${CU.A.listaPdf}#page=${esc(x.pagina)}" target="_blank" rel="noopener">abrir o PDF</a></p>`;
  };

  // ---------- questão
  function render(el, m) {
    const code = CU.state.ex, { x, r, serie } = CU.exItem(code);
    if (!x || !r) { el.innerHTML = '<p class="cu-foot">Questão não encontrada.</p>'; return; }
    if (!CU.state.seen[code]) { CU.state.seen[code] = true; try { localStorage.setItem('custodio-seen', JSON.stringify(CU.state.seen)); } catch (e) { /* sem armazenamento */ } }
    const comp = serie === 'comp', ORD = CU.orderOf(serie), i = ORD.indexOf(code), blk = CU.blocosOf(serie).find((b) => b[0] === x.bloco), sim = SIM[code], q = r.quiz || {};
    const ctl = !sim ? '' : sim.inputs.map((inp) => inp.type === 'select'
      ? `<label>${esc(inp.label)}<select class="dash-select" data-in="${inp.id}">${inp.opts.map((o, k) => `<option value="${k}" ${k == inp.v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`
      : `<label><span class="lr"><span>${esc(inp.label)}</span><span class="val" data-val="${inp.id}"></span></span><input type="range" data-in="${inp.id}" min="${inp.min}" max="${inp.max}" step="${inp.step}" value="${inp.v}" aria-label="${esc(inp.label)}"></label>`).join('');
    const pres = !sim ? '' : `<div class="cu-presets">${(sim.presets || []).map((p, k) => `<button type="button" class="cu-btn cu-ghost cu-sm" data-preset="${k}">${esc(p.label)}</button>`).join('')}<button type="button" class="cu-btn cu-ghost cu-sm" data-preset="reset">Valores da lista</button></div>`;
    const qf = q.opts ? `<div class="cu-qrow">${q.opts.map((o, k) => `<label class="cu-opt"><input type="radio" name="qopt" value="${k}"> ${esc(o)}</label>`).join('')}</div>` : `<div class="cu-qrow"><input type="text" data-q="in" inputmode="decimal" autocomplete="off" placeholder="sua resposta${q.u ? ' (' + esc(q.u) + ')' : ''}" aria-label="Sua resposta"></div>`;
    const solSec = `<section class="cu-card cu-pad" id="resolucao" data-source="${CU.SERIES[serie].R}" data-where="code=${encodeURIComponent(code)}" data-field="blocos"><div class="cu-sec-h">Resolução${comp ? ' <span class="cu-foot">(gabarito comentado, não oficial)</span>' : ''}</div><div class="cu-steps-ctl cu-hid" data-steps><span data-stepinfo></span><button type="button" class="cu-btn cu-sm" data-stepnext>Próximo passo</button><button type="button" class="cu-btn cu-ghost cu-sm" data-stepall>Mostrar tudo</button></div><div class="cu-sol" data-sol>${r.blocos.map(CU.blockHTML).join('')}</div>${r.confirmar ? `<div class="cu-box note" style="margin-top:12px"><b class="lb">Confirmar</b>${esc(r.confirmar)}</div>` : ''}</section>`;
    const aside = (sim ? `<section class="cu-card cu-pad cu-sim" id="simulador"><h3>Simulador</h3><p class="lead">Começa com os dados da lista. Mexa nos controles e acompanhe.</p><div class="cu-ctl">${ctl}</div>${pres}<div class="cu-outs" data-outs></div><p class="cu-simnote" data-simnote></p><div class="cu-chart" data-simchart></div></section>` : '')
      + (q.q ? `<section class="cu-card cu-pad cu-quiz" id="teste"><h3>Teste rápido</h3><form data-qform><p class="q">${esc(q.q)}</p>${qf}<div class="cu-qrow"><button class="cu-btn" type="submit">Conferir</button><button class="cu-btn cu-ghost" type="button" data-qshow>Ver resposta</button></div><div class="cu-fb" data-qfb aria-live="polite"></div></form></section>` : '');
    const crumb = comp ? `Complementares · Bloco ${esc(x.bloco)} · ${esc(blk ? blk[1] : '')} · ${esc(x.nivel)}${x.slides ? ' · slides ' + esc(x.slides) : ''}` : `Bloco ${esc(x.bloco)} · ${esc(blk ? blk[1] : '')}`;
    const prev = i > 0 ? ORD[i - 1] : '', next = i >= 0 && i < ORD.length - 1 ? ORD[i + 1] : '';
    el.innerHTML = `<div class="cu-crumb">${crumb}</div>
      <div class="cu-xh" id="questao"><span class="code">${esc(short(code))}</span><h2>${esc(x.titulo)}</h2>${comp ? '<span class="cu-chip" title="Feito no Custodio; não é da lista dos professores">complementar · não oficial</span>' : ''}${r.confirmar ? `<span class="cu-chip warn" title="${esc(r.confirmar)}">confirmar com os professores</span>` : ''}</div>
      <section class="cu-card cu-pad cu-enun" data-source="${CU.SERIES[serie].L}" data-where="code=${encodeURIComponent(code)}" data-field="enunciado"><div class="cu-sec-h">Enunciado</div>${CU.enunHTML(x)}</section>
      ${aside ? `<div class="cu-grid2"><div>${solSec}</div><div class="cu-aside">${aside}</div></div>` : `<div style="margin-top:16px">${solSec}</div>`}
      <div class="cu-xnav"><button type="button" class="cu-btn cu-ghost" data-nav="${esc(prev)}" ${prev ? '' : 'disabled'}>‹ ${prev ? esc(short(prev)) : 'início'}</button>
      <label class="cu-chk"><input type="checkbox" data-done> Questão estudada</label>
      <span class="cu-row"><button type="button" class="cu-btn cu-ghost" data-pdf>Exportar em PDF</button><button type="button" class="cu-btn cu-ghost" data-llm>Levar a uma LLM</button></span>
      <button type="button" class="cu-btn" data-nav="${esc(next)}" ${next ? '' : 'disabled'}>${next ? esc(short(next)) : 'fim'} ›</button></div>`;
    // gráficos estáticos da resolução
    el.querySelectorAll('[data-chart]').forEach((b) => CU.bindTip(b, SIM[b.dataset.chart].calc(CU.simDefaults(b.dataset.chart)).chart));
    // simulador (só nas questões da lista que têm um)
    if (sim) {
      const v = CU.simDefaults(code);
      const run = () => {
        sim.inputs.forEach((inp) => { if (inp.type !== 'select') { const s = el.querySelector(`[data-val="${inp.id}"]`); if (s) s.textContent = CU.BRL(v[inp.id], inp.d ?? 0) + (inp.unit ? ' ' + inp.unit : ''); } });
        let res; try { res = sim.calc(v); } catch (e) { res = { out: [['Erro', null, {}]], note: String(e.message || e), chart: null }; }
        el.querySelector('[data-outs]').innerHTML = res.out.map(([l, val, f, st]) => `<div class="cu-tile ${st || ''}"><div class="tl">${esc(l)}</div><div class="tv">${esc(CU.fmt(val, f))}</div></div>`).join('');
        el.querySelector('[data-simnote]').textContent = res.note || '';
        const ch = el.querySelector('[data-simchart]'); ch.innerHTML = CU.chartSVG(res.chart); CU.bindTip(ch, res.chart);
      };
      el.querySelectorAll('[data-in]').forEach((inp) => inp.addEventListener('input', () => { v[inp.dataset.in] = parseFloat(inp.value); run(); }));
      el.querySelectorAll('[data-preset]').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.preset, pv = k === 'reset' ? CU.simDefaults(code) : sim.presets[+k].v; Object.entries(pv).forEach(([id, val]) => { v[id] = val; const e = el.querySelector(`[data-in="${id}"]`); if (e) e.value = val; }); run(); }));
      run();
    }
    // teste rápido
    if (q.q) {
      let tries = 0; const parse = (s) => CU.num(String(s).replace('−', '-'));
      const ansTxt = q.opts ? q.opts[q.a] : CU.BRL(q.a, (String(q.a).split('.')[1] || '').length) + (q.u ? ' ' + q.u : '');
      el.querySelector('[data-qform]').addEventListener('submit', (ev) => {
        ev.preventDefault(); const fb = el.querySelector('[data-qfb]'); let ok;
        if (q.opts) { const c = el.querySelector('input[name=qopt]:checked'); if (!c) { fb.className = 'cu-fb'; fb.textContent = 'Escolha uma opção.'; return; } ok = +c.value === q.a; }
        else { const xv = parse(el.querySelector('[data-q=in]').value); if (!isFinite(xv)) { fb.className = 'cu-fb'; fb.textContent = 'Digite um número, por exemplo 12.000 ou 1,4286.'; return; } ok = Math.abs(xv - q.a) <= q.tol; }
        tries++; fb.className = 'cu-fb ' + (ok ? 'ok' : 'bad'); fb.textContent = ok ? 'Certo: ' + ansTxt + '.' : tries === 1 ? 'Ainda não. Dica: ' + q.hint : 'Ainda não. Confira a resolução ou use "Ver resposta".';
      });
      el.querySelector('[data-qshow]').addEventListener('click', () => { const fb = el.querySelector('[data-qfb]'); fb.className = 'cu-fb'; fb.textContent = 'Resposta: ' + ansTxt + '. ' + q.hint; });
    }
    // navegação e ações
    el.querySelectorAll('[data-nav]').forEach((b) => b.addEventListener('click', () => { if (!b.dataset.nav) return; goCode(b.dataset.nav); const t = document.getElementById('exercicios'); if (t && t.scrollIntoView) t.scrollIntoView({ block: 'start' }); }));
    const done = el.querySelector('[data-done]'); done.checked = !!CU.progresso()[code];
    done.addEventListener('change', async () => { try { await CU.saveMine('progresso', code, { estudada: done.checked, em: new Date().toISOString() }); CU.say(done.checked ? `${CU.codeLabel(code)} marcada como estudada.` : `${CU.codeLabel(code)} desmarcada.`, 'ok'); } catch (e) { done.checked = !done.checked; CU.saveErr(e); } });
    el.querySelector('[data-pdf]').addEventListener('click', () => CU.exportQuestoes([code], `Custodio_${code}.pdf`));
    el.querySelector('[data-llm]').addEventListener('click', () => CU.levarLLM && CU.levarLLM('lista:' + code));
    m.done = done; applyStudy(el);
  }
  // modo estudo: respostas e notas atrás de botão; resolução passo a passo (subtítulo acompanha o passo seguinte)
  function applyStudy(el) {
    const sol = el.querySelector('[data-sol]'); if (!sol) return; sol.querySelectorAll('.cu-reveal').forEach((r) => r.remove());
    const kids = [...sol.children], ctl = el.querySelector('[data-steps]'); kids.forEach((k) => k.classList.remove('cu-hid'));
    if (!CU.state.study) { ctl.classList.add('cu-hid'); return; }
    kids.filter((k) => k.dataset.kind).forEach((k) => { k.classList.add('cu-hid'); const r = document.createElement('div'); r.className = 'cu-reveal'; r.innerHTML = `<button type="button" class="cu-btn cu-ghost cu-sm">Mostrar ${k.dataset.kind === 'ans' ? 'resposta' : 'nota'}</button>`; r.firstChild.addEventListener('click', () => { k.classList.remove('cu-hid'); r.remove(); }); k.before(r); });
    const isHead = (k) => k.classList.contains('cu-subh');
    const steps = kids.filter((k) => !k.dataset.kind && !isHead(k)), heads = kids.filter(isHead); let shown = 1;
    const upd = () => { steps.forEach((k, j) => k.classList.toggle('cu-hid', j >= shown)); heads.forEach((hd) => { let n = hd.nextElementSibling; while (n && (isHead(n) || n.classList.contains('cu-reveal'))) n = n.nextElementSibling; hd.classList.toggle('cu-hid', !!n && steps.includes(n) && steps.indexOf(n) >= shown); }); [...sol.querySelectorAll('.cu-reveal')].forEach((r) => { const tgt = r.nextElementSibling; const prev = steps.filter((s) => s.compareDocumentPosition(tgt) & Node.DOCUMENT_POSITION_FOLLOWING); r.classList.toggle('cu-hid', prev.length > shown); }); el.querySelector('[data-stepinfo]').textContent = 'Passo ' + Math.min(shown, steps.length) + ' de ' + steps.length; el.querySelector('[data-stepnext]').disabled = shown >= steps.length; };
    ctl.classList.remove('cu-hid'); el.querySelector('[data-stepnext]').onclick = () => { shown++; upd(); }; el.querySelector('[data-stepall]').onclick = () => { shown = steps.length; upd(); }; upd();
  }
  dash.draw('ex-main', {
    mount: () => ({ key: null }),
    update: (el, m) => {
      const serie = CU.serieOf(CU.state.ex), L = dash.data(CU.SERIES[serie].L), R = dash.data(CU.SERIES[serie].R);
      if (L.status !== 'ok' || R.status !== 'ok') { const st = L.status !== 'ok' ? L.status : R.status; if (m.key !== 'wait' + serie + st) { m.key = 'wait' + serie + st; el.innerHTML = `<p class="cu-foot">${CU.statusMsg(st, serie === 'comp' ? 'os exercícios complementares' : 'a lista e as resoluções')}</p>`; } return; }
      const key = CU.state.ex + '|' + CU.state.study;
      if (key !== m.key) { m.key = key; render(el, m); return; }
      if (m.done && document.activeElement !== m.done) m.done.checked = !!CU.progresso()[CU.state.ex];
    },
  });
  document.querySelectorAll('#modo-estudo').forEach((cb) => cb.addEventListener('change', () => { CU.state.study = cb.checked; dash.draw('ex-main'); dash.draw('blocos-inicio'); dash.draw('quadro'); }));

  // ---------- exportar questões em PDF (lista ou complementares)
  CU.exportQuestoes = (codes, filename) => {
    const first = CU.exItem(codes[0]); if (!first.x) { CU.say('As questões ainda não carregaram.', 'bad'); return; }
    const pdf = new CU.PDF(codes.length > 1 ? 'Lista de Exercícios resolvida' : first.serie === 'comp' ? 'Exercício complementar ' + short(codes[0]) : 'Questão ' + codes[0]);
    if (codes.length > 1) { pdf.h1('Lista de Exercícios resolvida'); pdf.small('Controle e Gestão de Custos (EHP714-A) · PPAC-PROF/UFC · Turma COGERH 2026.2 · Profs. Hugo Santana de Figueirêdo Junior e Jackeline Lucas Souza. Resolução comentada para estudo, não oficial.'); }
    codes.forEach((c, k) => {
      const { x, r, serie } = CU.exItem(c); if (!x || !r) return; const comp = serie === 'comp';
      if (k > 0) pdf.newPage(); pdf.h1((comp ? 'Exercício complementar ' + short(c) : c) + ' · ' + x.titulo);
      if (comp) pdf.small('Exercícios complementares à Lista de Exercícios · Controle e Gestão de Custos (EHP714-A) · PPAC-PROF/UFC · Turma COGERH 2026.2 · Nível ' + String(x.nivel || '').toLowerCase() + (x.slides ? ' · slides de referência: ' + x.slides : '') + '. Feito no Custodio a partir das Notas de Aula; não é da lista dos professores, e a resolução não é gabarito oficial.');
      pdf.h2(comp ? 'Enunciado' : 'Enunciado (original)');
      if (comp) (x.partes || []).forEach((p) => { if (p.t === 'table') pdf.table(p.head, p.rows, p.caption); else pdf.text(p.text); });
      else { pdf.text(x.enunciado); (x.tabelas || []).forEach((t) => { pdf.table(t.head, t.rows, t.caption); if (t.foot) pdf.small(t.foot); }); }
      (x.itens || []).forEach((i) => pdf.text(i, { indent: 8 })); if (x.errata) pdf.small('Errata: ' + x.errata);
      pdf.h2(comp ? 'Resolução (gabarito comentado, não oficial)' : 'Resolução'); CU.blocksToPDF(pdf, r.blocos); if (r.confirmar) pdf.box('Confirmar com os professores', r.confirmar, 'note');
    });
    CU.download(filename, pdf.bytes());
  };
})();
