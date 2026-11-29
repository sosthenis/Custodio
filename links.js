/* Custodio · links.js — aba Links: os 30 links do "Espaço - PPAC_UFC_COGERH" do Portal PPAC (sosthenis.github.io/mestrado-ufc),
   em seis grupos, com filtro. Abrem em outra aba.
   Conferidos em 28/11/2026: os endereços do PPAC seguem o menu atual do site ppacprof.ufc.br (Formulários mudou para /pt/formularios/);
   SIGAA, Portal UFC e CAPES passaram a https; SIGAA vai direto para a tela de login. */
(function () {
  'use strict';
  const CU = window.CU, esc = CU.esc;
  const G = [
    ['Sistemas UFC', [
      ['🎓', 'SIGAA UFC', 'Matrícula, notas, frequência e atestados', 'https://si3.ufc.br/sigaa/verTelaLogin.do'],
      ['📖', 'Repositório UFC', 'Acervo digital de teses e dissertações', 'https://repositorio.ufc.br/'],
      ['📚', 'Biblioteca Universitária', 'Acervo, periódicos CAPES e normalização ABNT', 'https://biblioteca.ufc.br/'],
      ['🔍', 'Periódicos CAPES', 'Acesso a milhares de periódicos científicos', 'https://www.periodicos.capes.gov.br/'],
      ['🏛️', 'Portal UFC', 'Site institucional da Universidade', 'https://www.ufc.br/'],
      ['💧', 'Portal COGERH', 'Companhia de Gestão dos Recursos Hídricos', 'https://www.cogerh.com.br/'],
    ]],
    ['Ferramentas IA', [
      ['🤖', 'NotebookLM', 'Pesquisa com seus PDFs do mestrado', 'https://notebooklm.google.com/'],
      ['🟢', 'Gemini API Key', 'Gere sua chave grátis no Google AI Studio', 'https://aistudio.google.com/apikey'],
      ['⚡', 'OpenAI API Key', 'Chave da API do ChatGPT (pago)', 'https://platform.openai.com/api-keys'],
    ]],
    ['Programa PPAC', [
      ['🏛️', 'Site Oficial PPAC', 'Página inicial do Programa de Pós-Graduação em Administração e Controladoria', 'https://ppacprof.ufc.br/pt/'],
      ['ℹ️', 'Sobre o PPAC Profissional', 'História, missão e área de concentração (Gestão Organizacional)', 'https://ppacprof.ufc.br/pt/sobre-o-ppac-profissional/'],
      ['🔬', 'Linhas de Pesquisa', 'Linhas ativas e projetos em andamento no programa', 'https://ppacprof.ufc.br/pt/linhas-de-pesquisa/'],
      ['👥', 'Corpo Docente', 'Professores, áreas de pesquisa e disponibilidade para orientação', 'https://ppacprof.ufc.br/pt/docentes/'],
      ['🎓', 'Corpo Discente e Egressos', 'Mestrandos atuais e egressos do programa', 'https://ppacprof.ufc.br/pt/corpo-discente/'],
      ['📋', 'Integralização Curricular', 'Estrutura, créditos e disciplinas do mestrado', 'https://ppacprof.ufc.br/pt/estrutura-curricular/'],
      ['🎯', 'Planejamento Estratégico', 'Documentos de planejamento e autoavaliação do programa', 'https://ppacprof.ufc.br/pt/planejamento-estrategico/'],
      ['🌎', 'Inserção Local/Regional/Nacional', 'Conexões do programa com empresas e governo', 'https://ppacprof.ufc.br/pt/insercao-local-regional-e-nacional/'],
    ]],
    ['Acadêmico e Normativos', [
      ['📚', 'Dissertações Defendidas', 'Repositório de dissertações dos egressos', 'https://ppacprof.ufc.br/pt/dissertacoes/'],
      ['📋', 'Formulários Acadêmicos', 'Banca, prorrogação, trancamento, declarações', 'https://ppacprof.ufc.br/pt/formularios/'],
      ['⚖️', 'Normativos', 'Regulamento interno e resoluções do programa', 'https://ppacprof.ufc.br/pt/normativos/'],
      ['🛠️', 'Produtos Técnicos', 'Catálogo de produtos do mestrado profissional', 'https://ppacprof.ufc.br/pt/produtos-tecnicos-tecnologicos/'],
      ['📕', 'Livros do PPAC', 'Publicações de docentes e egressos do programa', 'https://ppacprof.ufc.br/pt/livros-desenvolvidos-no-ambito-do-ppac-profissional/'],
      ['🤝', 'Ações Afirmativas', 'Diretrizes de inclusão e diversidade', 'https://ppacprof.ufc.br/pt/politicas-de-acoes-afirmativas/'],
    ]],
    ['Produção Científica', [
      ['⭐', 'Destaques Docentes 2021-2024', 'Produção destacada dos professores no quadriênio', 'https://ppacprof.ufc.br/pt/destaques-do-corpo-docente-em-2021-2024/'],
      ['📰', 'Artigos Aprovados', 'Artigos publicados em eventos e periódicos', 'https://ppacprof.ufc.br/pt/artigos-aprovados-em-eventos-periodicos/'],
      ['📢', 'Chamada de Trabalhos', 'Eventos científicos com chamadas abertas', 'https://ppacprof.ufc.br/pt/lista-de-eventos-cientificos/'],
    ]],
    ['Comunicação', [
      ['📰', 'Notícias do PPAC', 'Últimas atualizações e avisos importantes', 'https://ppacprof.ufc.br/pt/category/noticias/'],
      ['📸', 'Galeria de Fotos', 'Fotos de eventos e atividades do programa', 'https://ppacprof.ufc.br/pt/galeria-de-fotos/'],
      ['🔗', 'Links Úteis (PPAC)', 'Coletânea oficial de links recomendados', 'https://ppacprof.ufc.br/pt/links-uteis/'],
      ['📞', 'Contatos', 'Coordenação, secretaria e endereço (Benfica)', 'https://ppacprof.ufc.br/pt/contatos/'],
    ]],
  ];
  CU.LINKS = G;
  const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
  let filtro = '';
  dash.draw('links', (el) => {
    const q = CU.fold(filtro.trim());
    let n = 0;
    const h = G.map(([cat, xs]) => {
      const vis = xs.filter((x) => !q || CU.fold(x.slice(1).join(' ') + ' ' + cat).includes(q)); n += vis.length;
      if (!vis.length) return '';
      return `<section class="cx-lk-cat"><h3>${esc(cat)} <span>${vis.length}</span></h3><div class="cx-lk-grid">${vis.map(([ic, t, d, u]) => `<a class="cx-lk" href="${esc(u)}" target="_blank" rel="noopener"><span class="cx-lk-ic" aria-hidden="true">${ic}</span><span class="cx-lk-tx"><b>${esc(t)}</b><small>${esc(d)}</small><i>${esc(host(u))}</i></span></a>`).join('')}</div></section>`;
    }).join('');
    el.innerHTML = h || `<p class="cu-foot">Nenhum link com "${esc(filtro)}".</p>`;
    const c = document.getElementById('lk-conta'); if (c) c.textContent = q ? `${n} de 30 links` : '30 links';
  });
  const inp = document.getElementById('lk-busca');
  if (inp) inp.addEventListener('input', () => { filtro = inp.value; dash.draw('links'); });
})();
