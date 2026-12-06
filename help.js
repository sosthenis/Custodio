/* Custodio · help.js — botão de ajuda (balão "?" na barra de cima) e ajuda geral do sistema: primeiros passos, o que cada área faz, novidades e perguntas frequentes.
   Abre pelo balão "?" da barra de cima, pela tecla ? ou F1. Os textos descrevem o que o app faz hoje; ao mudar uma função, atualize o tópico aqui. */
(function () {
  'use strict';
  const CU = window.CU, esc = CU.esc;
  const app = document.getElementById('cu-app'); if (!app) return;

  // ---------- ícone (balão com "?", barras e moedas), no estilo do selo HELP do Custodio
  let gid = 0;
  const icone = () => { const g = 'cxh' + (++gid); return `<svg class="cx-help-ico" viewBox="0 0 62 40" aria-hidden="true" focusable="false"><defs><linearGradient id="${g}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5ADBFF"/><stop offset="1" stop-color="#1D63F0"/></linearGradient><linearGradient id="${g}b" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#1FA9D9"/><stop offset="1" stop-color="#8BEBFF"/></linearGradient></defs>`
    + `<path d="M19 3a16 16 0 1 1-9.6 28.8L3.2 35l2.4-6.4A16 16 0 0 1 19 3z" fill="url(#${g}a)"/><path d="M14.2 14.6a4.9 4.9 0 1 1 7.2 4.3c-1.5.8-2.3 1.7-2.3 3.4v.9" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/><circle cx="19.1" cy="27.6" r="2" fill="#fff"/>`
    + `<rect x="38" y="20" width="4.4" height="12" rx="1.3" fill="url(#${g}b)"/><rect x="44" y="13.5" width="4.4" height="18.5" rx="1.3" fill="url(#${g}b)"/><rect x="50" y="7" width="4.4" height="25" rx="1.3" fill="url(#${g}b)"/>`
    + `<g fill="#0D3566" stroke="#7FE6FF" stroke-width="1.3"><ellipse cx="47" cy="36.4" rx="7" ry="2.3"/><ellipse cx="47" cy="33.6" rx="7" ry="2.3"/><ellipse cx="47" cy="30.8" rx="7" ry="2.3"/></g></svg>`; };

  // ---------- botão de ajuda: balão com "?" na barra de cima, entre o nome Custodio e a foto da conta
  const iconeQ = () => { const g = 'cxq' + (++gid); return `<svg class="cx-help-q" viewBox="2 2 34 34" aria-hidden="true" focusable="false"><defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5ADBFF"/><stop offset="1" stop-color="#1D63F0"/></linearGradient></defs>`
    + `<path d="M19 3a16 16 0 1 1-9.6 28.8L3.2 35l2.4-6.4A16 16 0 0 1 19 3z" fill="url(#${g})"/><path d="M14.2 14.6a4.9 4.9 0 1 1 7.2 4.3c-1.5.8-2.3 1.7-2.3 3.4v.9" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/><circle cx="19.1" cy="27.6" r="2.2" fill="#fff"/></svg>`; };
  const fab = document.createElement('button');
  fab.type = 'button'; fab.className = 'cx-help-btn'; fab.setAttribute('aria-haspopup', 'dialog'); fab.setAttribute('aria-expanded', 'false');
  fab.setAttribute('aria-label', 'Ajuda do Custodio: como usar e novidades'); fab.title = 'Ajuda do Custodio · tecla ?';
  fab.innerHTML = iconeQ();
  const barra = document.querySelector('.cx-bar-in'), conta = barra && barra.querySelector('.cx-me');
  // fica no grupo da conta: no computador anda junto com a foto; no celular o CSS centraliza no espaço livre da barra
  if (barra && conta) conta.insertBefore(fab, conta.firstChild); else { fab.classList.add('cx-help-solto'); app.appendChild(fab); }

  // ---------- tópicos (o que o sistema faz hoje)
  const abrirAba = (tab, depois) => () => { fechar(); CU.openTab(tab); if (depois) setTimeout(depois, 0); const t = document.getElementById(tab); if (t && t.scrollIntoView) t.scrollIntoView({ block: 'start' }); };
  const T = [
    { id: 'comecar', titulo: 'Primeiros passos', resumo: 'O Custodio é o app de estudo da disciplina Controle e Gestão de Custos (EHP714-A, PPAC-PROF/UFC, turma COGERH 2026.2).',
      itens: ['Em Início, "Configurar este aparelho" abre um assistente: entrar na conta da turma, instalar o app, baixar tudo para usar sem internet e, no computador, escolher uma pasta. Dá para pular qualquer passo e voltar depois.',
        'Sem conta, tudo funciona neste aparelho. Com a conta aprovada, suas soluções vão para a turma e o progresso sincroniza entre celular e computador.',
        'Para estudar, use "Sua trilha em custos" no Início: escolha Exercícios (aparecem as listas numeradas) ou Teoria. O "Continuar" da próxima questão fica em "Para hoje".',
        'Quando sair uma versão nova, aparece no alto a faixa "Há uma versão nova do Custodio": clique em "Atualizar agora".'],
      acoes: [['Configurar este aparelho', () => { fechar(); if (window.CUW) CUW.abrir(); }], ['Rever as boas-vindas', () => { fechar(); if (window.CUB) CUB.abrir(); }]] },
    { id: 'inicio', aba: 'inicio', titulo: 'Início', resumo: 'O painel do dia: onde você parou, o que fazer hoje e o material da disciplina.',
      itens: ['O Custódio cumprimenta você conforme a hora do dia: bom dia, boa tarde ou boa noite. Ao lado fica o botão do SIGAA UFC (matrícula, notas e frequência), que abre a tela de entrada do SIGAA em outra aba.',
        'Sua trilha em custos: o anel mostra quantas das 21 questões da LISTA 1 você marcou como estudadas. Toque em Exercícios para ver as listas numeradas (1. LISTA 1 – Exercícios Professores, 2. LISTA COMPLEMENTAR e, depois, as listas da turma, com o nome de quem enviou e a data) ou em Teoria para ir aos slides.',
        'Para hoje: a próxima questão, a teoria do bloco dela e a próxima parte do artigo que ainda não tem rascunho.',
        'Blocos da lista: o avanço em cada bloco do programa.',
        'Material da disciplina: Lista de Exercícios, Notas de Aula e Ementa em PDF; exercícios complementares e gabarito em PDF e Word.',
        'Turma e sincronização: entrar, ver a situação do acesso e da sincronização, sair da conta.',
        'Boletim do Custodio: notícias do dia sobre custos e finanças no Brasil, com resumo e fonte.',
        'Pontos a confirmar com os professores: onde a resolução depende de uma leitura que ainda precisa ser confirmada.'] },
    { id: 'exercicios', aba: 'exercicios', titulo: 'Exercícios', resumo: 'As questões com enunciado e resolução comentada, em duas séries.',
      itens: ['No alto da lista lateral, escolha a lista: 1. LISTA 1 – Exercícios Professores (21 questões), 2. LISTA COMPLEMENTAR (20 questões) ou uma das listas da turma (3, 4…).',
        'Cada questão tem o enunciado, com link para a página do PDF, e a resolução comentada.',
        'Nas questões da lista dos professores há também o simulador, para mexer nos dados e ver o resultado mudar, e o teste rápido, para conferir a sua resposta.',
        'Na resolução, escolha "Detalhes da Solução" (o assunto da questão e a explicação de professor) ou "Resposta direta" (a resolução passo a passo).',
        'Ao chegar ao fim da resolução, o assistente pergunta se você entendeu: se não, explica de outro jeito, mais simples; se sim, convida para o teste rápido.',
        'Marque "Questão estudada" para registrar o progresso; a bolinha da questão fica verde.',
        '"Exportar em PDF" gera o PDF da questão; "Levar a uma LLM" monta o pedido com o enunciado e as convenções da disciplina.',
        'A etiqueta "confirmar com os professores" indica um ponto em aberto na questão.'] },
    { id: 'complementares', aba: 'exercicios', titulo: 'Exercícios complementares', novo: true, resumo: '20 questões novas sobre os assuntos que a lista dos professores não trabalha.',
      itens: ['6 fáceis, 8 médias e 6 difíceis: conceitos básicos, UEP e variantes de custeio, preço pelo valor percebido, pontos de equilíbrio financeiro e econômico, centros de responsabilidade e preço de transferência negociado, e gestão estratégica de custos.',
        'Cada questão mostra o nível (F, M ou D) e os slides de referência das Notas de Aula.',
        'O gabarito comentado aparece na própria questão e também está em PDF e Word no Início.',
        'Foram feitos no Custodio a partir das Notas de Aula. Não fazem parte da lista dos professores, e o gabarito não é oficial.'],
      acoes: [['Abrir os complementares', () => { fechar(); CU.goEx(CU.state.exLast.comp || 'C-I.1'); }]] },
    { id: 'listas-turma', aba: 'exercicios', titulo: 'Listas da turma', novo: true, resumo: 'Exercícios que um colega importou e compartilhou com todos, com o nome dele e a data.',
      itens: ['Em Importar, traga um PDF, DOCX ou texto com exercícios. No quadro do resultado, toque em "Compartilhar com a turma como lista" e confirme.',
        'A lista aparece para todos como "Nome – data" (ex.: Maria Souza – 28/11/2026), numerada depois da LISTA 1 e da LISTA COMPLEMENTAR: no Início (Sua trilha → Exercícios) e no alto da aba Exercícios.',
        'As questões vêm como estavam no material, sem resolução pronta. Cada um resolve quando quiser, com a calculadora ou com uma LLM, e salva em Soluções.',
        'Precisa de conta aprovada. Depois de enviada, a lista não é editada; quem enviou ou o administrador pode excluí-la para todos.',
        'Uma cópia fica no aparelho, para abrir mesmo sem internet.'],
      acoes: [['Ir ao Importar', abrirAba('importar')]] },
    { id: 'assistente', titulo: 'Assistente acadêmico', novo: true, resumo: 'O avatar no canto da tela: conversa sobre custos e o mestrado, o mesmo do Portal PPAC.',
      itens: ['Via API: converse dentro do app com o Gemini (grátis) ou o GPT (OpenAI, pago). Cole a sua chave uma vez: ela fica só neste aparelho e pode ser apagada em "esquecer".',
        'As perguntas vão direto do navegador para o Google ou a OpenAI, com a sua chave. Não mande dados pessoais ou sigilosos.',
        'Gemini: se um modelo ficar sem cota ou indisponível, o assistente tenta o próximo sozinho e avisa. Chave grátis em aistudio.google.com/apikey (de preferência com conta Google pessoal).',
        'Acesso direto, sem chave: ChatGPT com o pedido do PPAC já escrito, Gemini (o pedido vai copiado, é só colar), NotebookLM e o projeto Assistente PPAC no ChatGPT (só abre para quem o Sosthenis convidar).',
        'IA também erra conta e inventa referência: confira os números e as fontes.'] },
    { id: 'links', aba: 'links', titulo: 'Links do mestrado', novo: true, resumo: 'Os 30 links do Espaço PPAC_UFC_COGERH, com filtro.',
      itens: ['Seis grupos: Sistemas UFC, Ferramentas IA, Programa PPAC, Acadêmico e Normativos, Produção Científica e Comunicação.',
        'Digite no filtro para achar um link (ex.: CAPES, formulário, docentes).',
        'Atalho no Início: o botão Links do mestrado, logo abaixo do SIGAA UFC. No celular, a aba também está no menu lateral Mais → Links do mestrado. Os links abrem em outra aba.'] },
    { id: 'solucoes', aba: 'solucoes', titulo: 'Soluções', resumo: 'Tudo o que está resolvido, num lugar só.',
      itens: ['Reúne a lista oficial resolvida, os complementares resolvidos, as soluções que você salvou e as dos colegas.',
        'Busque por tema, código ou palavra e filtre por tipo.',
        '"Nova solução com calculadora": 21 calculadoras por tema, como custeio variável × absorção, ABC, mark-up, ponto de equilíbrio, fator limitante, pedido especial, fazer ou comprar, preço de transferência e custo-padrão com análise das variações.',
        'Quadro-resumo das respostas da lista, no fim da página.',
        'Em cada solução: exportar em PDF, levar a uma LLM para conferir e excluir as que você salvou.'] },
    { id: 'teoria', aba: 'teoria', titulo: 'Teoria', resumo: 'Os 87 slides das Notas de Aula, com busca.',
      itens: ['Texto e imagem de cada slide lado a lado; os slides que são só imagem foram transcritos e estão marcados.',
        'Busque por palavra (ex.: margem de segurança, ABC, preço de transferência) ou filtre por seção.',
        'Em cada slide: pedir explicação a uma LLM e exportar o texto em PDF.',
        'Os documentos que você importar como teoria aparecem no topo da lista, em "Seus documentos importados", qualquer que seja a seção escolhida, e entram na busca.',
        'Para a turma ver um documento seu (um artigo, por exemplo), abra-o na aba Teoria e toque em "Compartilhar com a turma". Ele aparece para todos em "Documentos da turma", com o seu nome e a data. Vai só o texto; o arquivo original fica no seu aparelho. Quem enviou (ou o administrador) pode excluir.'] },
    { id: 'mural', aba: 'mural', titulo: 'Mural e tira-dúvidas', resumo: 'O canal da turma com os professores. Precisa de conta aprovada.',
      itens: ['Mural: avisos, notícias, exercícios extras e leituras publicados pelos professores.',
        'Tira-dúvidas: o aluno pergunta sobre o conteúdo; o professor responde ou marca "Vou tratar em aula".',
        'Antes de perguntar, veja se alguém já perguntou e toque em "Também tenho essa dúvida": ela sobe na fila dos professores.',
        'Cada pessoa pode ter até 3 dúvidas esperando resposta ao mesmo tempo.',
        'Prazos, notas e assuntos pessoais: fale direto com os professores.'] },
    { id: 'disciplina', aba: 'disciplina', titulo: 'Disciplina', resumo: 'A ementa organizada para consulta.',
      itens: ['Ementa, objetivo geral, programa, metodologia, avaliação, plano de aula (às sextas) e bibliografia com links.', 'Link para o PDF da ementa original.'] },
    { id: 'artigo', aba: 'artigo', titulo: 'Artigo', resumo: 'O roteiro do artigo teórico-empírico da ementa, passo a passo.',
      itens: ['As 7 partes do roteiro, mais "Antes de escrever" e "Resumo", com o que a ementa pede e dicas dos slides 82 a 87 (Borja, 2014).',
        'Checklists e ideias de tema ligadas à COGERH (marcadas como sugestão do Custodio).',
        'Espaço para o rascunho de cada parte. Ele fica no aparelho e, com a conta aprovada, sincroniza entre os seus aparelhos.',
        'Exportar o rascunho em PDF e levar uma parte a uma LLM para revisão.',
        'Calendário da ementa: seminários de proposta em 08 e 15/01, resumo estendido em 22 e 29/01, texto em 05 e 12/02 e apresentação em 19 e 26/02.'] },
    { id: 'llms', aba: 'llms', titulo: 'LLMs (Claude, ChatGPT, Gemini)', resumo: 'O Custodio monta o pedido; você usa a sua própria conta da LLM.',
      itens: ['Escolha a LLM preferida.',
        'Monte o pedido: a tarefa (resolver, conferir, explicar, gerar questões, revisar o artigo ou pedido livre), sobre o quê (questão da lista ou complementar, documento, solução, seção da teoria, parte do artigo) e um complemento, se quiser. Dá para pedir a resposta também em Word.',
        'Copie ou abra direto: Claude e ChatGPT abrem com o pedido escrito; no Gemini, cole.',
        'Cole a resposta de volta e salve em Soluções.',
        'Aqui não há chave de API: nada sai do aparelho sem você copiar o pedido ou abrir a LLM. Para conversar dentro do app, use o assistente acadêmico (avatar no canto). LLM também erra conta: confira os números.'] },
    { id: 'importar', aba: 'importar', titulo: 'Importar e exportar', resumo: 'Trazer material de fora e levar o seu trabalho para fora.',
      itens: ['Importe PDF com texto, DOCX, PPTX ou TXT. O .doc antigo é lido de forma aproximada; PDF escaneado não tem texto: cole o texto.',
        'Lê uma fonte por vez: o arquivo ou o texto colado, o que você mexeu por último. A linha "Vai ler" mostra qual. Depois de importar, o formulário fica limpo para o próximo.',
        '"Descobrir sozinho" decide se é lista de exercícios ou teoria e mostra o motivo; se errar, toque em "Não é teoria" ou "Não são exercícios" e ele troca.',
        'Exercícios: cada questão ganha Resolver com calculadora e Resolver com LLM. Calcular só mostra a conta; para guardar, toque em Salvar em Soluções (o botão fica azul depois do cálculo) ou em "Salvar as calculadas" no topo da lista.',
        'Teoria: o documento entra no topo da aba Teoria, em "Seus documentos importados", com busca. Se o aparelho não conseguir guardar, o Custodio avisa e mantém o formulário preenchido para tentar de novo.',
        'Teoria que a turma deve ver (um artigo, um resumo): no quadro do resultado, toque em "Compartilhar com a turma" e confirme. O documento vai para "Documentos da turma", na aba Teoria de todos.',
        'O quadro abaixo do botão mostra sempre o material que acabou de entrar. Os anteriores ficam em Documentos importados (Abrir ou Ler).',
        'Exportar em PDF: lista completa resolvida, quadro-resumo, soluções salvas, texto dos 87 slides e rascunho do artigo.',
        'Cópia de segurança (JSON) e pacote de soluções para a turma. "Importar arquivo do Custodio" nunca apaga nada: só acrescenta ou atualiza.'] },
    { id: 'aparelho', titulo: 'Celular, computador e sem internet', resumo: 'Instale o Custodio como app e use mesmo sem conexão.',
      itens: ['Android (Chrome): menu ⋮ e "Instalar app". iPhone e iPad (Safari): botão Compartilhar e "Adicionar à Tela de Início". Computador (Chrome ou Edge): ícone de instalar na barra de endereço.',
        'Depois de baixar tudo, o app funciona sem internet. Só a bibliografia e as LLMs precisam de conexão.',
        'No computador (Chrome ou Edge) e no Chrome do Android, escolha uma pasta: o app grava nela o material da disciplina, as suas exportações e uma cópia de segurança por dia (guarda as 14 últimas).'],
      acoes: [['Configurar este aparelho', () => { fechar(); if (window.CUW) CUW.abrir(); }]] },
    { id: 'conta', titulo: 'Conta, turma e privacidade', resumo: 'O que fica no aparelho e o que vai para a turma.',
      itens: ['Entre com e-mail e senha ou com a conta Google, confirme o e-mail e espere a aprovação do administrador da turma.',
        'Com acesso aprovado, as soluções que você salvar e as listas e documentos de teoria que você compartilhar vão para a turma com o seu nome. Progresso, rascunho do artigo e documentos importados (enquanto você não compartilhar) sincronizam só para você.',
        'As chaves de API do assistente acadêmico ficam só neste aparelho e não vão para a nuvem da turma.',
        'Os arquivos originais importados (PDF, DOCX) ficam só no aparelho em que foram importados.',
        'Sem internet, o que você fizer fica no aparelho e é enviado quando a conexão voltar.',
        'A nuvem é o Firestore (Firebase, servidor em São Paulo). Professores são marcados pelo administrador.'],
      acoes: [['Ver Turma e sincronização', abrirAba('inicio', () => { const t = document.getElementById('turma'); if (t && t.scrollIntoView) t.scrollIntoView({ block: 'start', behavior: 'smooth' }); })]] },
    { id: 'avisos', titulo: 'Avisos de novidade e boletim', resumo: 'Como o Custodio avisa que chegou algo novo.',
      itens: ['O ícone do Custodio brilha em vermelho e solta estrelas até você clicar nele. A aba do navegador pisca um ponto vermelho e, no app instalado, aparece um número sobre o ícone (quando o sistema deixa).',
        'Clique no ícone para ver a lista: solução de colega, aviso no mural, resposta a uma dúvida, boletim e versão nova do app.',
        'Boletim: notícias curtas de custos e finanças do Brasil, selecionadas e resumidas todos os dias, com a fonte de cada uma. Confira na fonte antes de citar.',
        'Com a conta confirmada, você pode se inscrever no Início para receber o boletim por e-mail às 6h45, quando o envio estiver ligado.'] },
    { id: 'faq', titulo: 'Perguntas frequentes', resumo: '',
      qa: [['As resoluções são oficiais?', 'Não. São comentários para estudo, com as convenções das Notas de Aula; onde os slides não tratam do tema, Martins e Padoveze. Os pontos em aberto estão em "Pontos a confirmar com os professores".'],
        ['Onde ficam os meus dados?', 'Primeiro neste aparelho. Sem conta e sem cópia de segurança, limpar os dados do navegador apaga o que você fez aqui.'],
        ['Como levo tudo para outro aparelho?', 'Entre com a mesma conta nos dois, ou gere a "Cópia de segurança dos meus dados" num aparelho e use "Importar arquivo do Custodio" no outro.'],
        ['O app não mostra o que mudou.', 'Clique em "Atualizar agora" na faixa do alto. Se ela não aparecer, feche e abra o app de novo.'],
        ['Com quem falo?', 'Dúvida de conteúdo: tira-dúvidas. Prazos, notas e assuntos pessoais: direto com os professores. Problema no app: com o administrador da turma (@Sosthenis).'],
        ['Importei teoria e não acho na aba Teoria.', 'Ela fica no topo da lista da aba Teoria, em "Seus documentos importados" (o mais novo primeiro), em qualquer seção. Também está em Importar e exportar → Documentos importados → Ler. Se você importou em outro aparelho, entre com a mesma conta da turma nos dois. Se ainda não aparecer, clique em "Atualizar agora" na faixa do alto.'],
        ['Importei um artigo e a turma não vê.', 'Documento importado é só seu até você compartilhar. Abra-o na aba Teoria (Seus documentos importados) e toque em "Compartilhar com a turma". Precisa estar na conta da turma com acesso aprovado.'],
        ['Tem atalho?', 'A tecla ? (ou F1) abre esta ajuda, e Esc fecha.']] },
  ];
  const TITULO_ABA = { inicio: 'Início', exercicios: 'Exercícios', solucoes: 'Soluções', teoria: 'Teoria', mural: 'Mural e tira-dúvidas', disciplina: 'Disciplina', artigo: 'Artigo', llms: 'LLMs', importar: 'Importar e exportar' };

  // novidades do app: as mesmas da caixa de novidades (novidades.js)
  const novidades = () => ((window.CUN && Array.isArray(CUN.app)) ? CUN.app : []);
  const textoTopico = (t) => [t.titulo, t.resumo, ...(t.itens || []), ...(t.qa || []).flat()].join(' ');

  // ---------- janela
  let back = null, ultimoFoco = null;
  function montar() {
    back = document.createElement('div'); back.className = 'cx-help-back'; back.hidden = true;
    back.innerHTML = `<div class="cx-help" role="dialog" aria-modal="true" aria-labelledby="cx-help-h">
      <div class="cx-help-top"><span class="cx-help-badge">${icone()}</span><div class="cx-help-tt"><h2 id="cx-help-h">Ajuda do Custodio</h2><p>Guia geral: o que cada parte do sistema faz e o que há de novo.</p></div><button type="button" class="cx-x" data-fechar aria-label="Fechar a ajuda">×</button></div>
      <div class="cx-help-busca"><input type="search" data-busca placeholder="Buscar na ajuda (ex.: resolução, pasta, LLM, tira-dúvidas)" aria-label="Buscar na ajuda" autocomplete="off"><span class="cx-foot" data-conta aria-live="polite"></span></div>
      <div class="cx-help-aqui" data-aqui hidden></div>
      <nav class="cx-help-chips" aria-label="Tópicos da ajuda" data-chips></nav>
      <div class="cx-help-body" data-body tabindex="-1"></div>
      <div class="cx-help-pe">Custodio · design do sistema: por @Sosthenis · resoluções para estudo, não oficiais</div>
    </div>`;
    app.appendChild(back);
    back.addEventListener('click', (e) => { if (e.target === back || e.target.closest('[data-fechar]')) fechar(); });
    back.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); fechar(); return; }
      if (e.key === 'Tab') { const f = [...back.querySelectorAll('button:not([hidden]), input, a[href], [tabindex="0"]')].filter((x) => x.offsetParent !== null); if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
    });
    back.querySelector('[data-busca]').addEventListener('input', filtrar);
  }
  function corpo() {
    const nov = novidades();
    const secNov = `<section class="cx-help-sec" data-t="novidades" id="cxh-novidades" data-texto="${esc(CU.fold('novidades o que ha de novo ' + nov.map((x) => x.titulo + ' ' + x.texto).join(' ')))}"><h3>Novidades</h3>${nov.length ? `<ol class="cx-help-nov">${nov.map((x, k) => `<li><b>${esc(x.titulo)}</b>${k === 0 ? ' <span class="cx-help-novo">novo</span>' : ''}<p>${esc(x.texto)}</p></li>`).join('')}</ol>` : '<p class="cx-foot">Nenhuma novidade registrada.</p>'}<p class="cx-foot">Quando chega algo novo, o ícone do Custodio brilha em vermelho; clique nele para ver a lista.</p></section>`;
    const secs = T.map((t) => `<section class="cx-help-sec" data-t="${t.id}" id="cxh-${t.id}" data-texto="${esc(CU.fold(textoTopico(t)))}"><h3>${esc(t.titulo)}${t.novo ? ' <span class="cx-help-novo">novo</span>' : ''}</h3>${t.resumo ? `<p class="cx-help-res">${esc(t.resumo)}</p>` : ''}`
      + (t.itens ? `<ul>${t.itens.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>` : '')
      + (t.qa ? `<dl class="cx-help-qa">${t.qa.map(([q, a]) => `<dt>${esc(q)}</dt><dd>${esc(a)}</dd>`).join('')}</dl>` : '')
      + ((t.aba || t.acoes) ? `<div class="cx-pills">${t.aba && !(t.acoes || []).length ? `<button type="button" class="cx-btn sm blue" data-aba="${t.aba}">Abrir ${esc(TITULO_ABA[t.aba])}</button>` : ''}${(t.acoes || []).map((a, k) => `<button type="button" class="cx-btn sm ${k ? 'ghost' : 'blue'}" data-acao="${t.id}:${k}">${esc(a[0])}</button>`).join('')}</div>` : '')
      + '</section>').join('');
    return secNov + secs + '<p class="cx-foot" data-vazio hidden>Nada encontrado. Tente outra palavra ou pergunte no tira-dúvidas.</p>';
  }
  function filtrar() {
    const q = CU.fold(back.querySelector('[data-busca]').value).split(/\s+/).filter(Boolean); let n = 0;
    back.querySelectorAll('.cx-help-sec').forEach((s) => { const ok = q.every((t) => s.dataset.texto.includes(t)); s.hidden = !ok; if (ok) n++; });
    back.querySelectorAll('[data-chips] button').forEach((b) => { const s = back.querySelector('#cxh-' + b.dataset.ir); b.hidden = !!(s && s.hidden); });
    back.querySelector('[data-vazio]').hidden = n > 0;
    back.querySelector('[data-conta]').textContent = q.length ? `${n} ${n === 1 ? 'tópico' : 'tópicos'}` : '';
  }
  const ir = (id) => { const s = back.querySelector('#cxh-' + id), b = back.querySelector('[data-body]'); if (s && b) { b.scrollTo({ top: s.offsetTop - b.offsetTop - 4, behavior: 'smooth' }); s.classList.add('cx-help-flash'); setTimeout(() => s.classList.remove('cx-help-flash'), 1200); } };
  function abrir(topico) {
    if (!back) montar();
    const body = back.querySelector('[data-body]'); body.innerHTML = corpo();
    back.querySelector('[data-chips]').innerHTML = [['novidades', 'Novidades'], ...T.map((t) => [t.id, t.titulo])].map(([id, nome]) => `<button type="button" data-ir="${id}">${esc(nome)}</button>`).join('');
    back.querySelector('[data-busca]').value = ''; filtrar();
    const aba = CU.state.tab, tAba = T.find((t) => t.aba === aba && t.id === aba), aqui = back.querySelector('[data-aqui]');
    if (tAba && aba !== 'inicio') { aqui.hidden = false; aqui.innerHTML = `Você está em <b>${esc(TITULO_ABA[aba])}</b>. <button type="button" class="cx-link" data-ir="${tAba.id}">Ver a ajuda desta tela</button>`; } else aqui.hidden = true;
    back.querySelectorAll('[data-ir]').forEach((b) => (b.onclick = () => ir(b.dataset.ir)));
    body.querySelectorAll('[data-aba]').forEach((b) => (b.onclick = abrirAba(b.dataset.aba)));
    body.querySelectorAll('[data-acao]').forEach((b) => { const [id, k] = b.dataset.acao.split(':'); const t = T.find((x) => x.id === id); b.onclick = t.acoes[+k][1]; });
    ultimoFoco = document.activeElement; back.hidden = false; document.body.style.overflow = 'hidden'; fab.setAttribute('aria-expanded', 'true');
    body.scrollTop = 0; if (topico) setTimeout(() => ir(topico), 60);
    setTimeout(() => { const i = back.querySelector('[data-busca]'); if (i && window.matchMedia('(min-width: 761px)').matches) i.focus(); else back.querySelector('.cx-x').focus(); }, 30);
    try { localStorage.setItem('custodio-help-visto', new Date().toISOString()); } catch (e) { /* sem armazenamento */ }
    fab.classList.remove('cx-help-pulse');
  }
  function fechar() {
    if (!back || back.hidden) return; back.hidden = true; document.body.style.overflow = ''; fab.setAttribute('aria-expanded', 'false');
    if (ultimoFoco && ultimoFoco.focus && document.contains(ultimoFoco)) ultimoFoco.focus();
  }
  fab.addEventListener('click', () => abrir());
  // atalho: ? ou F1 (fora de campos de texto)
  document.addEventListener('keydown', (e) => {
    const alvo = e.target, digitando = alvo && (alvo.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(alvo.tagName));
    if (e.key === 'F1' || (e.key === '?' && !digitando && !e.ctrlKey && !e.metaKey && !e.altKey)) { if (back && !back.hidden) return; const outra = document.querySelector('.cx-wiz-back:not([hidden])'); if (outra) return; e.preventDefault(); abrir(); }
  });
  // quem nunca abriu a ajuda vê o botão pulsar de leve
  try { if (!localStorage.getItem('custodio-help-visto')) fab.classList.add('cx-help-pulse'); } catch (e) { /* sem armazenamento */ }

  window.CUH = { abrir, fechar };
})();
