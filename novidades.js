/* Custodio · novidades.js — alerta de novidades: o ícone do Custodio brilha em vermelho e solta estrelas até a pessoa clicar.
   Também: ponto vermelho piscando no ícone da aba, "(n)" no título e número no ícone do app instalado (quando o sistema deixa). */
(function () {
  'use strict';
  const CU = window.CU, esc = CU.esc;
  const KEY = 'custodio-novidades', KEY_APP = 'custodio-novid-app';
  // novidades do próprio app (a mais nova primeiro). Cada versão nova acrescenta uma linha aqui.
  const APP = [
    { id: 'app:2026-12-11-aguas', titulo: 'Nova aba: Projeto Águas do Amanhã', texto: 'Tudo da aula de 11/12 (Lucas Allan M. Barros) em um lugar: apostila, caderno de casos, os três boards do Decision Lab, suplemento e as duas planilhas (a Custos Integrado em cópia corrigida). A apostila e o suplemento dá para ler e pesquisar no app, e os seis casos do caderno têm gabarito com resposta direta e detalhes. Abra pelo Início ou pelo menu Mais.', tab: 'aguas' },
    { id: 'app:2026-12-04-links-menu', titulo: 'Links do mestrado no Início e menu Mais na lateral', texto: 'No Início, logo abaixo do SIGAA UFC, o botão Links do mestrado abre os 30 links do PPAC, da UFC e da CAPES. No celular, o Mais da barra de baixo agora abre um menu lateral pela esquerda; para fechar, toque fora dele, no × ou em uma seção.' },
    { id: 'app:2026-12-04-teoria-turma', titulo: 'Compartilhe teoria com a turma e QR code do app', texto: 'Importou um artigo, capítulo ou resumo? Abra-o na aba Teoria (ou no quadro do Importar) e toque em "Compartilhar com a turma": ele aparece para todos em "Documentos da turma", com o seu nome e a data. E no canto superior direito agora há o QR code do Custodio: toque nele para ampliar, copiar o link ou compartilhar com um colega.' },
    { id: 'app:2026-11-29-teoria-importada', titulo: 'Teoria importada no topo da aba Teoria', texto: 'Os documentos que você importa como teoria agora aparecem no topo da lista da aba Teoria, em "Seus documentos importados", mesmo com uma seção escolhida (antes ficavam no fim, depois dos 87 slides, e sumiam com o filtro de seção). Se o aparelho não conseguir guardar o documento, o Importar avisa em vez de dizer "Pronto".' },
    { id: 'app:2026-11-29-trilha', titulo: 'Trilha, listas da turma, links e assistente', texto: 'No Início, "Sua trilha em custos" agora pergunta: Exercícios ou Teoria. Em Exercícios aparecem as listas numeradas, e as listas que os colegas compartilharem pelo Importar entram depois, como "Nome – data". Novidades também: aba Links com os 30 links do Espaço PPAC e o assistente acadêmico (avatar no canto da tela).' },
    { id: 'app:2026-11-28-importar', titulo: 'Importar refeito', texto: 'O Importar agora descobre sozinho se o material é exercício ou teoria (e diz por quê), lê só o que você escolheu por último (arquivo ou texto colado), mostra sempre o que acabou de entrar e avisa quando uma conta foi calculada mas ainda não salva. Há também o botão "Salvar as calculadas".' },
    { id: 'app:2026-11-28-help-topo', titulo: 'Ajuda agora na barra de cima', texto: 'O botão de ajuda saiu do canto da tela: agora é o balão com "?" na barra de cima, entre o nome Custodio e a sua foto. Atalho: tecla ? ou F1.' },
    { id: 'app:2026-11-28-help', titulo: 'Botão HELP: ajuda do Custodio', texto: 'Na barra de cima, o balão com "?" abre um guia geral do sistema: primeiros passos, o que cada área faz, novidades e perguntas frequentes, com busca. Atalho: tecla ? ou F1.' },
    { id: 'app:2026-11-28-complementares', titulo: '20 exercícios complementares', texto: 'Na aba Exercícios, escolha "Complementares": 20 questões novas (6 fáceis, 8 médias e 6 difíceis) com gabarito comentado, feitas no Custodio a partir das Notas de Aula. Não fazem parte da lista dos professores. PDF e Word em Início → Material da disciplina.' },
    { id: 'app:2026-11-28-boletim', titulo: 'Boletim de custos e finanças no Início', texto: 'Todo dia, notícias curtas de custos e finanças do Brasil, selecionadas e resumidas, cada uma com a fonte e uma linha sobre o que ela significa para a gestão de custos. Fica no cartão Boletim do Custodio, no Início.' },
    { id: 'app:2026-11-28', titulo: 'Custodio de cara nova', texto: 'Alerta de novidades no ícone, boas-vindas, mural dos professores com tira-dúvidas, missões em forma de história e o Custódio conversando com você. O boletim diário por e-mail chega em breve.' },
  ];
  const ler = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } };
  const gravar = (xs) => { try { localStorage.setItem(KEY, JSON.stringify(xs.slice(0, 60))); } catch (e) { /* cheio */ } };
  const subs = [];

  function add(ev) {
    if (!ev || !ev.id) return; const xs = ler(); if (xs.some((x) => x.id === ev.id)) return;
    xs.unshift(Object.assign({ em: new Date().toISOString(), visto: false }, ev)); gravar(xs); efeitos(); subs.forEach((f) => { try { f(); } catch (e) { /* */ } });
  }
  const naoVistas = () => ler().filter((x) => !x.visto).length;
  function marcarVistas() { const xs = ler(); xs.forEach((x) => (x.visto = true)); gravar(xs); efeitos(); }

  // ---------- efeitos
  const brand = document.querySelector('.cx-brand');
  if (brand && !brand.querySelector('.cx-fx')) {
    const fx = document.createElement('span'); fx.className = 'cx-fx'; fx.setAttribute('aria-hidden', 'true');
    fx.innerHTML = '<b class="cx-fx-ring"></b>' + Array.from({ length: 10 }, (_, k) => `<i style="--a:${k * 36}deg;--d:${(k % 5) * 0.28}s"></i>`).join('') + '<b class="cx-fx-n"></b>';
    brand.appendChild(fx);
  }
  const linkIcon = document.querySelector('link[rel="icon"]'); const iconOrig = linkIcon ? linkIcon.href : '';
  let iconAlerta = null, pisca = null, aceso = false; const tituloBase = document.title;
  function gerarIconAlerta() {
    if (iconAlerta || !iconOrig) return Promise.resolve(iconAlerta);
    return new Promise((res) => {
      const img = new Image(); img.onload = () => { try { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.drawImage(img, 0, 0, 64, 64); g.beginPath(); g.arc(48, 16, 15, 0, 2 * Math.PI); g.fillStyle = '#FF1E1E'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#FFFFFF'; g.stroke(); iconAlerta = c.toDataURL('image/png'); } catch (e) { iconAlerta = null; } res(iconAlerta); };
      img.onerror = () => res(null); img.src = iconOrig;
    });
  }
  const calmo = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  async function efeitos() {
    const n = naoVistas();
    if (brand) { brand.classList.toggle('cx-alerta', n > 0); const nn = brand.querySelector('.cx-fx-n'); if (nn) nn.textContent = n > 9 ? '9+' : String(n || ''); brand.setAttribute('aria-label', n ? `Custodio: ${n} novidade${n > 1 ? 's' : ''}. Clique para ver.` : 'Custodio: ir para o Início'); }
    document.title = n ? `(${n}) ${tituloBase}` : tituloBase;
    try { if (n && navigator.setAppBadge) navigator.setAppBadge(n); else if (!n && navigator.clearAppBadge) navigator.clearAppBadge(); } catch (e) { /* sem suporte */ }
    if (!linkIcon) return;
    if (n) {
      if (pisca) return; pisca = 'gerando'; // chamadas simultâneas não podem criar dois piscas (um desfaria o outro)
      await gerarIconAlerta(); if (pisca !== 'gerando') return;
      if (!iconAlerta) { pisca = null; return; }
      if (calmo()) { linkIcon.href = iconAlerta; pisca = 'calmo'; return; }
      pisca = setInterval(() => { aceso = !aceso; linkIcon.href = aceso ? iconAlerta : iconOrig; }, 700);
    } else { if (typeof pisca === 'number') clearInterval(pisca); pisca = null; aceso = false; linkIcon.href = iconOrig; }
  }

  // ---------- painel
  let back = null;
  function abrir() {
    if (!back) {
      back = document.createElement('div'); back.className = 'cx-wiz-back'; back.id = 'cx-novid'; back.hidden = true;
      back.innerHTML = '<div class="cx-wiz cx-novid" role="dialog" aria-modal="true" aria-labelledby="cx-novid-h"><div class="cx-wiz-top"><h2 id="cx-novid-h" tabindex="-1">Novidades</h2><button type="button" class="cx-x" data-fechar aria-label="Fechar">×</button></div><div class="cx-novid-l" data-lista></div><div class="cx-wiz-nav"><span class="cx-foot">As novidades ficam guardadas neste aparelho.</span><button type="button" class="cx-btn blue" data-fechar>Fechar</button></div></div>';
      (document.querySelector('.cu-app') || document.body).appendChild(back);
      back.addEventListener('click', (e) => { if (e.target === back || e.target.closest('[data-fechar]')) fechar(); const a = e.target.closest('[data-ir]'); if (a) { const x = ler().find((y) => y.id === a.dataset.ir); fechar(); if (x && x.tab) { CU.openTab(x.tab); if (x.ancora) { const el = document.getElementById(x.ancora); if (el) setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); } } if (x && x.abrir && window[x.abrir.obj]) window[x.abrir.obj][x.abrir.fn](x.abrir.arg); } });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && back && !back.hidden) fechar(); });
    }
    const xs = ler();
    back.querySelector('[data-lista]').innerHTML = xs.length ? xs.map((x) => `<div class="cx-novid-i ${x.visto ? '' : 'nova'}"><span class="cx-novid-dot" aria-hidden="true"></span><div><b>${esc(x.titulo)}</b>${x.texto ? `<p>${esc(x.texto)}</p>` : ''}<span class="cx-foot">${esc(CU.when(x.em))}</span></div>${x.tab || x.abrir ? `<button type="button" class="cx-btn ghost sm" data-ir="${esc(x.id)}">Abrir</button>` : ''}</div>`).join('') : '<p>Nada novo por enquanto.</p>';
    back.hidden = false; const h = back.querySelector('h2'); if (h) h.focus();
    marcarVistas();
  }
  function fechar() { if (back) back.hidden = true; }
  if (brand) brand.addEventListener('click', (e) => { if (!brand.classList.contains('cx-alerta')) return; e.preventDefault(); e.stopImmediatePropagation(); abrir(); }, true);

  // novidades do próprio app ainda não vistas neste aparelho
  try {
    const vistas = JSON.parse(localStorage.getItem(KEY_APP) || '[]');
    const primeira = !localStorage.getItem(KEY_APP) && !localStorage.getItem('custodio-assistente'); // aparelho novo: o assistente já apresenta o app
    APP.slice().reverse().forEach((x) => { if (!vistas.includes(x.id)) { if (!primeira) add(Object.assign({ tipo: 'app' }, x)); vistas.push(x.id); } });
    localStorage.setItem(KEY_APP, JSON.stringify(vistas));
  } catch (e) { /* */ }

  window.CUN = { add, naoVistas, lista: ler, abrir, marcarVistas, onChange: (f) => subs.push(f), app: APP };
  efeitos();
})();
