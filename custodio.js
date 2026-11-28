/* Custodio · custodio.js — o Custódio conversa: cumprimenta, pergunta como vai o mestrado, sugere música, evento ou leitura
   e, de vez em quando, oferece uma missão em forma de história para resolver brincando. Tudo fica neste aparelho. */
(function () {
  'use strict';
  const CU = window.CU, esc = CU.esc;
  const lget = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const lset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* */ } };
  const br = (x, d) => Number(x).toLocaleString('pt-BR', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
  const diaDoAno = () => { const n = new Date(), i = new Date(n.getFullYear(), 0, 0); return Math.floor((n - i) / 864e5); };
  const nome = () => { const S = window.CUC && CUC.state; const n = S && S.user ? (S.user.displayName || (S.user.email || '').split('@')[0]) : ''; return String(n).split(' ')[0]; };

  const RECADOS = [
    ['dica', 'Uma questão por dia fecha a lista antes da prova. Qual vai ser a de hoje?'],
    ['musica', 'Para estudar hoje: "Tocando em Frente", de Almir Sater. Devagar também se chega.'],
    ['pergunta', 'Olhe para o seu setor com olhos de custo: qual atividade consome mais e entrega menos?'],
    ['dica', 'Quando a conta não fechar, volte aos pressupostos. Quase sempre a pegadinha mora ali.'],
    ['evento', 'O Congresso Brasileiro de Custos acontece todo ano, em geral em novembro. Os anais estão abertos e cheios de casos do setor público.'],
    ['musica', 'Trilha de hoje: "Andar com Fé", de Gilberto Gil. Mestrado é maratona, não tiro curto.'],
    ['dica', 'Compartilhar uma solução leva um minuto e pode salvar a tarde de um colega.'],
    ['curiosidade', 'O ABC nasceu nos anos 1980 porque o rateio por horas de mão de obra começou a distorcer o custo de fábricas automatizadas.'],
    ['pergunta', 'Se você tivesse de medir um custo da COGERH que ninguém mede hoje, qual seria? Isso pode virar o seu artigo.'],
    ['dica', 'Explique um slide da seção 8 em voz alta. Se conseguir explicar, aprendeu.'],
    ['musica', 'Para revisar a semana: "O Sal da Terra", de Beto Guedes.'],
    ['curiosidade', 'Na teoria das restrições, uma hora perdida no gargalo é uma hora perdida do sistema inteiro. Uma hora ganha fora dele é miragem.'],
    ['dica', 'Margem pequena com volume grande também paga a conta. Constância vale mais que pressa.'],
    ['pergunta', 'Qual dúvida você ainda não levou ao tira-dúvidas? Se ela é sua, provavelmente é de mais três colegas.'],
    ['evento', 'O Tesouro Nacional mantém uma página sobre custos no setor público, com o boletim Foco em Custos. Vale uma olhada no intervalo do café.'],
    ['musica', 'Para quando a semana pesar: "Epitáfio", dos Titãs. Lembra de viver também.'],
  ];
  const HUMOR = {
    animado: ['Que bom! Aproveite a maré: que tal uma missão hoje?', 'missao'],
    tranquilo: ['Ótimo momento para avançar sem pressa. Os exercícios complementares do item 8 estão esperando por você.', 'teoria'],
    corrido: ['Semana corrida é normal com trabalho e mestrado juntos. Escolha uma questão só e dê 25 minutos de foco total. Já conta.', 'exercicios'],
    pesado: ['Mestrado junto com o trabalho é puxado mesmo, e sentir o peso não é falta de capacidade. Respeite seu ritmo: um passo pequeno hoje já vale. Converse com os colegas e com seu orientador. E se o peso estiver além do estudo, procure alguém de confiança para conversar.', ''],
  };

  // ---------- missões: histórias com perguntas; as respostas são calculadas aqui mesmo, a partir dos dados
  const M1 = (() => {
    const tar = 0.13, eP = 0.09, eF = 0.05, pPonta = 0.25, cf = 84000, vol = 1500000, extra = 200000, pPonta2 = 0.05;
    const cvMed = pPonta * eP + (1 - pPonta) * eF, mc = tar - cvMed, pe = cf / mc;
    const plenoPonta = eP + cf / vol, ganhoExtra = extra * (tar - eP), perdaPleno = extra * (tar - plenoPonta);
    const economia = vol * (pPonta - pPonta2) * (eP - eF);
    return {
      id: 'elevatoria', titulo: 'A conta de luz da Elevatória Sertão', capa: 'Uma estação elevatória (fictícia) leva água bruta a um perímetro irrigado. A gerente desconfia que a conta de energia está mal explicada e chama você.',
      caps: [
        { texto: `A tarifa é R$ ${br(tar, 2)}/m³. A energia custa R$ ${br(eP, 2)}/m³ no horário de ponta e R$ ${br(eF, 2)}/m³ fora dele; hoje ${br(pPonta * 100)}% do bombeamento cai na ponta. Os custos fixos (equipe, manutenção, depreciação) somam R$ ${br(cf)} por mês. Quantos m³ por mês a elevatória precisa entregar para empatar?`,
          op: [br(pe) + ' m³', br(cf / (tar - eF)) + ' m³', br(cf / tar) + ' m³', br(cf / (tar - eP)) + ' m³'], certa: 0,
          explica: `Custo variável médio = ${br(pPonta * 100)}% × ${br(eP, 2)} + ${br((1 - pPonta) * 100)}% × ${br(eF, 2)} = R$ ${br(cvMed, 2)}/m³. Margem = ${br(tar, 2)} − ${br(cvMed, 2)} = R$ ${br(mc, 2)}/m³. Ponto de equilíbrio = ${br(cf)} ÷ ${br(mc, 2)} = ${br(pe)} m³ (slides 45 e 49).` },
        { texto: `A elevatória entrega ${br(vol)} m³ por mês e tem folga. Um irrigante pede mais ${br(extra)} m³, mas só pode receber no horário de ponta, pagando a tarifa normal. Vale atender?`,
          op: [`Aceitar: ganho de R$ ${br(ganhoExtra)}`, `Recusar: pelo custo pleno daria prejuízo de R$ ${br(-perdaPleno)}`, `Aceitar: ganho de R$ ${br(extra * tar)}`, 'Recusar: o custo médio da água sobe'], certa: 0,
          explica: `Os fixos não mudam com o pedido. Só conta o que muda: ${br(extra)} × (${br(tar, 2)} − ${br(eP, 2)}) = R$ ${br(ganhoExtra)}. O custo pleno (R$ ${br(plenoPonta, 3)}/m³) engana porque inclui fixos que já são pagos de qualquer jeito (slide 55).` },
        { texto: `A equipe de operação propõe encher o reservatório de compensação à noite, para que só ${br(pPonta2 * 100)}% do bombeamento caia na ponta (hoje são ${br(pPonta * 100)}%). Quanto isso economiza por mês, com os mesmos ${br(vol)} m³?`,
          op: [`R$ ${br(economia)}`, `R$ ${br(vol * (pPonta - pPonta2) * eP)}`, `R$ ${br(vol * pPonta2 * (eP - eF))}`, `R$ ${br(vol * pPonta * (eP - eF))}`], certa: 0,
          explica: `${br(vol)} m³ × ${br((pPonta - pPonta2) * 100)}% que saem da ponta × (${br(eP, 2)} − ${br(eF, 2)}) = R$ ${br(economia)} por mês. É um direcionador de execução: usar melhor a capacidade que já existe (slide 74).` },
      ],
      fim: 'Caso resolvido! Você mostrou à gerente que a conta de luz depende tanto do volume quanto de quando se bombeia.',
      _r: { cvMed, mc, pe, ganhoExtra, perdaPleno, economia },
    };
  })();
  const M2 = (() => {
    const cap = { 'Trecho 1': 6, 'Trecho 2': 4, 'Trecho 3': 5 }, dem = 5, parada = 0.10, dias = 30;
    const restr = Object.keys(cap).reduce((a, b) => (cap[a] <= cap[b] ? a : b)), hoje = cap[restr] * (1 - parada), ganho = (cap[restr] - hoje) * 86400 * dias;
    return {
      id: 'canal', titulo: 'O gargalo do Canal Novo', capa: 'Um canal (fictício) leva água a três perímetros irrigados. Na estiagem, a fila de reclamações cresce e o diretor quer saber onde está o problema.',
      caps: [
        { texto: `As capacidades de vazão são: Trecho 1, ${cap['Trecho 1']} m³/s; Trecho 2, ${cap['Trecho 2']} m³/s; Trecho 3, ${cap['Trecho 3']} m³/s. A demanda é de ${dem} m³/s. Qual é a restrição do sistema?`,
          op: ['Trecho 2', 'Trecho 1', 'Trecho 3', 'A demanda'], certa: 0,
          explica: `O sistema entrega no máximo o que passa pelo trecho mais estreito: ${restr}, com ${cap[restr]} m³/s, abaixo da demanda (passo 1 da TOC, slide 79).` },
        { texto: `Hoje a comporta do ${restr} fica fechada ${br(parada * 100)}% do tempo por falta de operador na troca de turno. Se a troca for organizada e a comporta não parar mais, quantos m³ a mais o canal entrega em ${dias} dias?`,
          op: [`${br(ganho)} m³`, `${br(ganho / 10)} m³`, `${br(cap[restr] * parada * 3600 * dias)} m³`, `${br(ganho * 10)} m³`], certa: 0,
          explica: `Hoje passam ${br(hoje, 1)} m³/s em média. Sem a parada, ${cap[restr]} m³/s. Ganho = ${br(cap[restr] - hoje, 1)} m³/s × 86.400 s × ${dias} dias = ${br(ganho)} m³. Explorar a restrição: nenhum minuto parado no gargalo (passo 2).` },
        { texto: `Com o ${restr} funcionando sem paradas, quanto o Trecho 1 deve mandar para jusante?`,
          op: [`${cap[restr]} m³/s`, `${cap['Trecho 1']} m³/s`, `${dem} m³/s`, `${br(hoje, 1)} m³/s`], certa: 0,
          explica: `Subordinar (passo 3): o resto do sistema trabalha no ritmo da restrição. Mandar mais que ${cap[restr]} m³/s só vira perda, extravasamento ou água parada antes do gargalo, como o estoque que a TOC manda evitar (slide 80).` },
      ],
      fim: 'Caso resolvido! O diretor agora sabe onde investir: no trecho que limita o sistema inteiro.',
      _r: { restr, hoje, ganho },
    };
  })();
  const MISSOES = [M1, M2];

  // ---------- cartão
  function saudacao() { const h = new Date().getHours(); return h < 5 ? 'Boa noite' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'; }
  const rosto = '<svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true"><rect x="2" y="2" width="52" height="52" rx="17" fill="#1F4FD6"/><path d="M40 17.5a15 15 0 1 0 0 21" fill="none" stroke="#FFFFFF" stroke-width="4.5" stroke-linecap="round"/><circle cx="23" cy="25" r="3" fill="#FFFFFF"/><circle cx="33" cy="25" r="3" fill="#FFFFFF"/><path d="M22 33q6 5 12 0" fill="none" stroke="#FFC24A" stroke-width="3" stroke-linecap="round"/></svg>';
  dash.draw('custodio', (el) => {
    const n = nome(); const d = diaDoAno(); const rec = RECADOS[d % RECADOS.length];
    const hum = lget('custodio-humor', null); const semanaPassou = !hum || Date.now() - new Date(hum.em).getTime() > 6 * 864e5;
    const feitas = lget('custodio-missoes', []); const surpresa = d % 3 === 0 || !feitas.length; const prox = MISSOES.find((m) => !feitas.includes(m.id)) || MISSOES[d % MISSOES.length];
    let h = `<div class="cx-cust-in">${rosto}<div class="cx-cust-t"><b>${saudacao()}${n ? ', ' + esc(n) : ''}!</b> <span class="cx-foot">O Custódio diz:</span><p>${esc(rec[1])}</p>`;
    if (hum && !semanaPassou && hum.resp) h += `<p class="cx-cust-resp">${esc(hum.resp)}</p>`;
    if (semanaPassou) h += `<div class="cx-cust-q"><span>Como está o mestrado esta semana?</span><div class="cx-pills">${[['animado', 'Animado'], ['tranquilo', 'Tranquilo'], ['corrido', 'Corrido'], ['pesado', 'Pesado']].map(([k, v]) => `<button type="button" class="cx-pill" data-humor="${k}">${v}</button>`).join('')}</div></div>`;
    h += `<div class="cx-pills" style="margin-top:10px">${surpresa ? `<button type="button" class="cx-btn sm blue" data-missao="${prox.id}">Surpresa de hoje: missão "${esc(prox.titulo)}"</button>` : `<button type="button" class="cx-btn sm ghost" data-missao="${prox.id}">Missão do Custódio</button>`}${feitas.length ? `<span class="cx-chip warm">Detetive de Custos · ${feitas.length} de ${MISSOES.length} casos</span>` : ''}</div></div></div>`;
    el.innerHTML = h;
    el.querySelectorAll('[data-humor]').forEach((b) => (b.onclick = () => { const x = HUMOR[b.dataset.humor]; lset('custodio-humor', { humor: b.dataset.humor, em: new Date().toISOString(), resp: x[0] }); dash.draw('custodio'); }));
    el.querySelectorAll('[data-missao]').forEach((b) => (b.onclick = () => abrirMissao(b.dataset.missao)));
  });

  // ---------- missão (janela)
  let back = null, M = null, cap = -1, acertos = 0;
  function abrirMissao(id) {
    M = MISSOES.find((m) => m.id === id) || MISSOES[0]; cap = -1; acertos = 0;
    if (!back) { back = document.createElement('div'); back.className = 'cx-wiz-back'; back.id = 'cx-missao'; (document.querySelector('.cu-app') || document.body).appendChild(back);
      back.addEventListener('click', (e) => {
        if (e.target === back || e.target.closest('[data-m-fechar]')) { back.hidden = true; dash.draw('custodio'); return; }
        const o = e.target.closest('[data-op]'); if (o && !o.disabled) responder(+o.dataset.op);
        if (e.target.closest('[data-m-seguir]')) { cap++; tela(); }
      });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && back && !back.hidden) { back.hidden = true; dash.draw('custodio'); } });
    }
    back.hidden = false; tela();
  }
  const ordem = (k) => { const n = M.caps[k].op.length; const s = (diaDoAno() + k) % n; return Array.from({ length: n }, (_, i) => (i + s) % n); }; // embaralha sem sorteio
  function tela() {
    let h = `<div class="cx-wiz cx-missao" role="dialog" aria-modal="true" aria-labelledby="cx-m-h"><div class="cx-wiz-top"><span class="cx-wiz-step">Missão do Custódio${cap >= 0 && cap < M.caps.length ? ` · capítulo ${cap + 1} de ${M.caps.length}` : ''}</span><button type="button" class="cx-x" data-m-fechar aria-label="Fechar">×</button></div>`;
    if (cap < 0) h += `<h2 id="cx-m-h" tabindex="-1">${esc(M.titulo)}</h2><p>${esc(M.capa)}</p><p class="cx-foot">Dados fictícios, conta de verdade. Cada capítulo tem uma pergunta e a explicação com o slide de referência.</p><div class="cx-wiz-nav"><span></span><button type="button" class="cx-btn blue" data-m-seguir>Começar</button></div>`;
    else if (cap < M.caps.length) { const c = M.caps[cap]; h += `<h2 id="cx-m-h" tabindex="-1">${esc(M.titulo)}</h2><p>${esc(c.texto)}</p><div class="cx-ops">${ordem(cap).map((k) => `<button type="button" class="cx-op" data-op="${k}">${esc(c.op[k])}</button>`).join('')}</div><div data-m-fb></div>`; }
    else { const fe = lget('custodio-missoes', []); if (!fe.includes(M.id)) { fe.push(M.id); lset('custodio-missoes', fe); }
      h += `<div class="cx-m-fim"><span class="cx-fx cx-fx-on" aria-hidden="true"><b class="cx-fx-ring"></b>${Array.from({ length: 10 }, (_, k) => `<i style="--a:${k * 36}deg;--d:${(k % 5) * 0.28}s"></i>`).join('')}</span>${rosto}</div><h2 id="cx-m-h" tabindex="-1">${esc(M.fim)}</h2><p>Você acertou <b>${acertos} de ${M.caps.length}</b> de primeira. Distintivo: <b>Detetive de Custos</b> (${fe.length} de ${MISSOES.length} casos).</p><div class="cx-wiz-nav"><span class="cx-foot">Quer levar a ideia para o seu setor? Ela pode virar dúvida no tira-dúvidas ou tema do artigo.</span><button type="button" class="cx-btn blue" data-m-fechar>Fechar</button></div>`; }
    back.innerHTML = h + '</div>'; const t = back.querySelector('h2'); if (t) t.focus();
  }
  let tentou = false;
  function responder(k) {
    const c = M.caps[cap]; const fb = back.querySelector('[data-m-fb]'); const b = back.querySelector(`[data-op="${k}"]`);
    if (k === c.certa) {
      if (!tentou) acertos++; tentou = false;
      back.querySelectorAll('.cx-op').forEach((x) => (x.disabled = true)); b.classList.add('certa');
      fb.innerHTML = `<div class="cx-m-ok"><b>Isso!</b> ${esc(c.explica)}</div><div class="cx-wiz-nav"><span></span><button type="button" class="cx-btn blue" data-m-seguir>${cap + 1 < M.caps.length ? 'Próximo capítulo' : 'Fechar o caso'}</button></div>`;
    } else { tentou = true; b.classList.add('errada'); b.disabled = true; fb.innerHTML = '<div class="cx-m-no"><b>Ainda não.</b> Releia os dados: o que muda de fato com a decisão? Tente outra opção.</div>'; }
  }
  let quem = null; if (window.CUC && CUC.onChange) CUC.onChange((S) => { const u = S.user ? S.user.uid : null; if (u !== quem) { quem = u; dash.draw('custodio'); } });
  window.CUD = { missoes: MISSOES, abrirMissao };
})();
