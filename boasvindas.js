/* Custodio · boasvindas.js — recepção no primeiro login de cada conta neste aparelho. */
(function () {
  'use strict';
  const CU = window.CU, esc = CU.esc;
  const LINKS = [
    ['Custos no setor público (Tesouro Nacional)', 'https://www.gov.br/tesouronacional/pt-br/contabilidade-e-custos/custos', 'Sistema de Informações de Custos do Governo Federal, manuais e o boletim Foco em Custos.'],
    ['Anais do Congresso Brasileiro de Custos', 'https://anaiscbc.emnuvens.com.br', 'O principal evento da área no Brasil, com artigos sobre custos no setor público.'],
    ['Contabilidade gerencial da operação dos sistemas hídricos (ANA, estudos do PISF)', 'https://www.gov.br/ana/pt-br/assuntos/seguranca-hidrica/pisf/estudos-sobre-o-pisf/copy_of_Produto3.pdf', 'Proposta de manual com centros de custo para os estados que recebem águas do PISF, com a COGERH no caso do Ceará.'],
  ];
  const IDEIAS = [
    ['Custo por m³ entregue em cada sistema', 'métodos de custeio (item 2)'],
    ['Energia: kWh por m³ bombeado × tarifa, e o efeito de bombear fora da ponta', 'decisões especiais e direcionadores de execução (itens 5 e 8)'],
    ['Processos de apoio (compras, atendimento, laboratório) e sua capacidade ociosa', 'ABC e ABC por tempo (itens 2 e 8)'],
    ['Cada gerência avaliada pelo que ela controla', 'centros de responsabilidade (item 6)'],
    ['Previsto × realizado em manutenção e obras', 'custo padrão e análise de variações (item 7)'],
    ['Terceirizar ou fazer em casa', 'análise incremental (item 5)'],
  ];
  let back = null;
  function html(nome) {
    const insc = window.CUA && CUA.inscrito();
    return `<div class="cx-wiz cx-bv" role="dialog" aria-modal="true" aria-labelledby="cx-bv-h">
      <div class="cx-bv-hero"><h2 id="cx-bv-h" tabindex="-1">Bem-vindo${nome ? ', ' + esc(nome) : ''}! Este é o Custodio.</h2>
        <p>O app de estudo da turma COGERH 2026.2 em Controle e Gestão de Custos: a lista resolvida passo a passo, os 87 slides pesquisáveis, calculadoras, exercícios complementares, o roteiro do artigo, uma área dos professores e um lugar para a turma trocar soluções. Funciona no celular e no computador, até sem internet.</p></div>
      <div class="cx-bv-g">
        <div class="cx-bv-c"><h3>Aqui, compartilhar faz todo mundo ganhar</h3><p>Cada solução que você salva vai para a turma com o seu nome. Numa turma de vinte, cada um ganha dezenove jeitos de olhar o mesmo problema. Discordou de uma resolução? Salve a sua: comparar ensina mais que qualquer gabarito.</p></div>
        <div class="cx-bv-c"><h3>Por que custos importam na COGERH</h3><p>A tarifa da água bruta paga a operação e a manutenção de reservatórios, canais e adutoras. Saber quanto custa cada m³ entregue, cada estação elevatória e cada processo é o que transforma "cortar gastos" em decisão com número.</p></div>
        <div class="cx-bv-c cx-wide2"><h3>Leve para o seu setor</h3><ul>${IDEIAS.map((x) => `<li><b>${esc(x[0])}</b> — ${esc(x[1])}</li>`).join('')}</ul><p style="margin-top:8px">Gestão por custos não é cortar por cortar: é saber onde cada real vira água entregue e onde vira desperdício. Uma ideia bem medida no seu setor pode virar projeto, artigo da disciplina e economia de verdade.</p></div>
        <div class="cx-bv-c"><h3>Links úteis</h3><ul>${LINKS.map((l) => `<li><a href="${esc(l[1])}" target="_blank" rel="noopener">${esc(l[0])}</a><br><span class="cx-foot">${esc(l[2])}</span></li>`).join('')}<li>A bibliografia da disciplina está na aba <b>Disciplina</b>.</li></ul></div>
        <div class="cx-bv-c"><h3>Fique por dentro</h3><p>Todo dia às 6h45, um boletim curto com notícias de custos e finanças do Brasil, o que a turma publicou e um recado do Custódio.</p>
          ${window.CUA && CUA.ativo() ? `<div class="cx-bv-opt"><button type="button" class="cx-btn sm ${insc === 'sim' ? 'blue' : 'ghost'}" data-bv-email="1">${insc === 'sim' ? 'Inscrito' : 'Quero receber por e-mail'}</button></div>` : '<p class="cx-foot">Os e-mails ainda estão sendo ligados. A inscrição aparece no cartão do boletim, no Início.</p>'}
          <p class="cx-foot" style="margin-top:8px">Para acompanhar o uso, o Custodio registra seus acessos (data, hora e tipo de aparelho) para o administrador da turma. O que você estuda e escreve não entra nesse registro.</p></div>
        <div class="cx-bv-c cx-wide2 cx-bv-cred"><h3>Uma iniciativa da própria turma</h3><p>O Custodio é uma iniciativa inovadora de <b>Sosthenis de Lima Timóteo</b> (@Sosthenis), engenheiro da COGERH e colega de mestrado: ideia, design e curadoria dele, construção com apoio de IA (Claude). Material de estudo, não oficial dos professores.</p></div>
      </div>
      <div class="cx-wiz-nav"><span class="cx-foot">Você pode rever esta tela em Início → Leve no celular e no computador.</span><button type="button" class="cx-btn blue" data-bv-fechar>Começar</button></div>
    </div>`;
  }
  function abrir() {
    const S = window.CUC ? CUC.state : {}; const nome = S.user ? String(S.user.displayName || (S.user.email || '').split('@')[0]).split(' ')[0] : '';
    if (!back) { back = document.createElement('div'); back.className = 'cx-wiz-back'; back.id = 'cx-bv'; (document.querySelector('.cu-app') || document.body).appendChild(back);
      back.addEventListener('click', async (e) => {
        if (e.target === back || e.target.closest('[data-bv-fechar]')) { fechar(); return; }
        const b = e.target.closest('[data-bv-email]'); if (b && window.CUA) { b.disabled = true; const r = await CUA.inscrever(true); b.disabled = false; if (r && r.ok) { b.textContent = 'Inscrito'; b.classList.remove('ghost'); b.classList.add('blue'); } else CU.say('Não consegui salvar a inscrição agora. Tente de novo pelo cartão do boletim.', 'bad'); }
      });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && back && !back.hidden) fechar(); });
    }
    back.innerHTML = html(nome); back.hidden = false; const h = back.querySelector('h2'); if (h) h.focus();
  }
  function fechar() { if (back) back.hidden = true; const S = window.CUC ? CUC.state : {}; if (S.user) { try { localStorage.setItem('custodio-bv-' + S.user.uid, new Date().toISOString()); } catch (e) { /* */ } } }
  let espera = null;
  function talvez(S) {
    if (!S || !S.user || !S.user.emailVerified || !['sync', 'pendente'].includes(S.status)) return;
    let visto = null; try { visto = localStorage.getItem('custodio-bv-' + S.user.uid); } catch (e) { /* */ }
    if (visto || (back && !back.hidden)) return;
    const wiz = document.getElementById('cx-wiz'); // espera o assistente da primeira vez fechar
    if (wiz && !wiz.hidden) { if (!espera) espera = setInterval(() => { if (wiz.hidden) { clearInterval(espera); espera = null; talvez(CUC.state); } }, 800); return; }
    abrir();
  }
  if (window.CUC && CUC.onChange) CUC.onChange(talvez);
  window.CUB = { abrir };
})();
