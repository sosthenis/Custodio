# Custodio

Aplicativo de estudo da disciplina **Controle e Gestão de Custos** (EHP714-A) do PPAC-PROF/UFC, turma COGERH 2026.2.

**Abrir:** https://sosthenis.github.io/Custodio/

## O que tem

- **Início → Sua trilha em custos:** escolha *Exercícios* (aparecem as listas numeradas: 1. LISTA 1 – Exercícios Professores, 2. LISTA COMPLEMENTAR e as listas da turma) ou *Teoria*.
- **Exercícios:** as 21 questões da lista com enunciado original, resolução comentada, simulador e teste rápido. Na resolução (das 21 e das 20 complementares), *Detalhes da Solução* mostra o assunto e a explicação de professor e *Resposta direta* mostra o passo a passo; ao chegar ao fim, o assistente pergunta se a pessoa entendeu e, se não, explica de outro jeito, mais simples. As explicações ficam em `data/explicacoes.json` (código em `tutor.js`).
- **Exercícios complementares:** 20 questões a mais (6 fáceis, 8 médias e 6 difíceis) sobre os assuntos que a lista não trabalha, com gabarito comentado, na mesma aba (botão *Complementares*). Feitas no Custodio a partir das Notas de Aula; não fazem parte da lista dos professores. PDF e Word em *Início → Material da disciplina*.
- **Soluções:** as resoluções da lista e tudo o que você resolver com as calculadoras ou trouxer de uma LLM.
- **Teoria:** os 87 slides das Notas de Aula, com busca, e os documentos de teoria que você importar, que ficam no topo da lista ("Seus documentos importados", do mais novo para o mais antigo), em qualquer seção escolhida.
- **Disciplina:** ementa, plano de aula e bibliografia com links.
- **Artigo:** o roteiro teórico-empírico da ementa passo a passo, com checklist e rascunho.
- **LLMs:** monta o pedido com as convenções da disciplina para Claude, ChatGPT ou Gemini.
- **Importar e exportar:** importa PDF, DOCX, PPTX e TXT; exporta em PDF; troca soluções com a turma.
- **Listas da turma:** quem importa exercícios pode tocar em *Compartilhar com a turma como lista*; a lista aparece para todos como "Nome – data", depois das duas listas da disciplina, sem resolução pronta (cada um resolve quando quiser). Ficam no Firestore (coleção `listas`, regras em `firebase/firestore-custodio.rules`).
- **Documentos da turma:** quem importa teoria (um artigo, um capítulo, um resumo) pode tocar em *Compartilhar com a turma*, no quadro do Importar ou no documento aberto na aba Teoria. Vai só o texto (até 200 mil caracteres); o documento aparece para todos na aba Teoria, em "Documentos da turma", com o nome de quem enviou e a data. Quem enviou ou o administrador pode excluir. Ficam no Firestore (coleção `leituras`, regras em `firebase/firestore-custodio.rules`; o administrador precisa publicar o bloco novo no console do Firebase). Código em `leituras.js`.
- **QR code do app:** no canto superior direito, em todas as telas, com o endereço sosthenis.github.io/Custodio. Um toque amplia o QR para um colega apontar a câmera, com *Copiar link* e *Compartilhar*. Código em `qr.js`.
- **Links:** os 30 links do Espaço PPAC_UFC_COGERH (do Portal PPAC, `mestrado-ufc`), em seis grupos, com filtro.
- **Assistente acadêmico:** o avatar no canto da tela, o mesmo do Portal PPAC. *Via API*: Gemini (grátis) ou GPT (OpenAI) com a chave da própria pessoa, guardada só no aparelho; se um modelo Gemini ficar sem cota, tenta o próximo. *Acesso direto*: Assistente PPAC (ChatGPT), Gemini e NotebookLM, sem chave. Modelos em `assistente.js` (`GEMINI` e `OPENAI`).

## Ajuda (botão HELP)

Na barra de cima, o balão com **?** (entre o nome Custodio e a foto da conta) abre a ajuda do Custodio: primeiros passos, o que cada área faz, novidades e perguntas frequentes, com busca e botões que levam direto a cada área. Atalho: tecla **?** ou **F1**; **Esc** fecha. Os textos ficam em `help.js` (atualize o tópico quando uma função mudar) e as novidades vêm da lista do `novidades.js`.

## Primeira vez

Na primeira visita, um assistente de 4 ou 5 passos ajuda a:

1. entrar na conta da turma (e-mail e senha ou Google);
2. instalar o app (ícone na área de trabalho, no menu Iniciar ou na tela do celular);
3. baixar todo o conteúdo para usar sem internet;
4. no Chrome ou no Edge do computador e no Chrome do Android: escolher uma pasta, onde o app grava os 3 PDFs da disciplina, os 2 dos exercícios complementares, as exportações e uma cópia de segurança diária;
5. revisar o que ficou pronto.

Dá para pular qualquer passo e voltar depois em **Início → Leve no celular e no computador → Configurar este aparelho**.

## O que há no app

- **Novidades no ícone:** quando chega algo novo (solução de colega, aviso no mural, resposta a uma dúvida, boletim, versão nova), o ícone do Custodio brilha em vermelho e solta estrelas até você clicar nele. A aba do navegador pisca um ponto vermelho e, no app instalado, o sistema mostra um número sobre o ícone, quando permite.
- **Mural e tira-dúvidas:** os professores publicam avisos, notícias, exercícios extras e leituras; os alunos perguntam, apoiam as dúvidas dos colegas e recebem a resposta. Professores são marcados pelo administrador.
- **O Custódio:** cumprimenta conforme a hora do dia (bom dia, boa tarde, boa noite). No mesmo cartão, o botão **SIGAA UFC** abre a tela de entrada do SIGAA (matrícula, notas e frequência).
- **Onda:** o cartão da trilha tem ondas azul-clarinhas animadas no pé (efeito do Portal PPAC); param para quem pede menos movimento no sistema.
- **Boletim e e-mails** (quando o Apps Script da conta do Custodio estiver ligado): boas-vindas por e-mail, boletim diário às 6h45 para quem se inscrever e resumo diário de acessos para o administrador. O código está em `apps-script/`.

## Instalar

- **Android (Chrome):** abra o link, menu ⋮ e depois *Instalar app* ou *Adicionar à tela inicial*.
- **iPhone e iPad (Safari):** abra o link, botão Compartilhar e depois *Adicionar à Tela de Início*.
- **Computador (Chrome ou Edge):** abra o link e clique no ícone de instalar na barra de endereço.

Depois do primeiro acesso, o app funciona sem internet. Só a bibliografia e as LLMs precisam de conexão.

## Seus dados e a turma

Tudo fica guardado primeiro no seu aparelho, e o app funciona sem conta. Quem entra (e-mail e senha ou Google), confirma o e-mail e é aprovado pelo administrador da turma:

- compartilha automaticamente as soluções que salvar (com o próprio nome) e vê as dos colegas;
- sincroniza progresso, rascunho do artigo, preferências e o texto dos documentos importados entre celular e computador (isso fica visível só para a própria pessoa).

Os arquivos originais importados (PDF, DOCX) ficam só no aparelho onde foram importados. A nuvem é o Firestore (Firebase, servidor em São Paulo), protegido pelas regras em `firebase/firestore-custodio.rules`. Sem login, use **Importar e exportar → Cópia de segurança** e **Gerar pacote de soluções para a turma**.

## Créditos e avisos

- Material da disciplina (Lista de Exercícios, Notas de Aula, Ementa): Prof. Dr. Hugo Santana de Figueirêdo Junior e Profa. Dra. Jackeline Lucas Souza.
- As resoluções são comentários para estudo e **não são gabarito oficial** dos professores. Os pontos a confirmar com eles estão listados na aba Início.
- Design do sistema: por @Sosthenis.
