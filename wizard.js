/* Custodio · wizard.js — assistente de primeira vez: conta, instalar, baixar tudo, pasta no computador. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id); const back = $('cx-wiz'); if (!back) return;
  const CU = window.CU, esc = CU.esc, KEY = 'custodio-assistente';
  const ua = navigator.userAgent || '';
  const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(ua);
  const firefox = /Firefox\//.test(ua);
  const standalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  const st = (id, t, tone) => { const e = $(id); if (!e) return; e.textContent = t || ''; e.className = 'cx-st' + (tone ? ' ' + tone : ''); };
  let passos = [], i = 0, modo = 'entrar', antes = null; const feito = {};

  function montar() { passos = ['conta', 'instalar', 'baixar']; if (window.CUF && CUF.suportado()) passos.push('pasta'); passos.push('pronto'); }
  function mostrar() {
    const nome = passos[i], n = passos.length - 1;
    back.querySelectorAll('[data-wstep]').forEach((p) => { p.hidden = p.dataset.wstep !== nome; });
    $('cx-wiz-passo').textContent = nome === 'pronto' ? 'Concluído' : `Passo ${i + 1} de ${n}`;
    $('cx-wiz-dots').innerHTML = passos.slice(0, n).map((_, k) => `<i class="${k < i ? 'done' : k === i ? 'on' : ''}"></i>`).join('');
    $('cx-wiz-voltar').hidden = i === 0; $('cx-wiz-depois').hidden = nome === 'pronto';
    $('cx-wiz-seguir').textContent = nome === 'pronto' ? 'Começar a estudar' : 'Continuar';
    (ENTRA[nome] || (() => {}))();
    const h = back.querySelector('[data-wstep]:not([hidden]) h2'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  }
  function abrir(passo) { montar(); antes = document.activeElement; i = Math.max(0, passos.indexOf(passo || 'conta')); back.hidden = false; document.body.style.overflow = 'hidden'; mostrar(); }
  function fechar(concluido) { back.hidden = true; document.body.style.overflow = ''; try { if (concluido || !localStorage.getItem(KEY)) localStorage.setItem(KEY, concluido ? 'ok' : 'depois'); } catch (e) { /* sem armazenamento */ } if (antes && antes.focus) antes.focus(); }
  window.CUW = { abrir, fechar };

  $('cx-wiz-seguir').addEventListener('click', () => { if (passos[i] === 'pronto') { fechar(true); return; } i++; mostrar(); });
  $('cx-wiz-voltar').addEventListener('click', () => { if (i > 0) { i--; mostrar(); } });
  $('cx-wiz-depois').addEventListener('click', () => fechar(false));
  back.addEventListener('keydown', (e) => { if (e.key === 'Escape') fechar(false); });

  // ---------- 1. conta
  const temNuvem = () => !!(window.CUC && CUC.entrarSenha);
  back.querySelectorAll('[data-modo]').forEach((b) => b.addEventListener('click', () => {
    modo = b.dataset.modo; back.querySelectorAll('[data-modo]').forEach((x) => x.classList.toggle('on', x === b));
    $('cx-nome-l').hidden = modo !== 'criar'; $('cx-conta-ok').textContent = modo === 'criar' ? 'Criar conta' : 'Entrar';
    $('cx-senha').setAttribute('autocomplete', modo === 'criar' ? 'new-password' : 'current-password'); st('cx-conta-st', '');
  }));
  async function acao(fn, okMsg) { const r = await fn(); contaView(); if (r && r.ok === false && r.msg) st('cx-conta-st', 'Não foi: ' + r.msg, 'bad'); else if (r && r.ok && okMsg) st('cx-conta-st', okMsg, 'ok'); return r; }
  $('cx-conta-ok').addEventListener('click', async () => {
    if (!temNuvem()) { contaView(); return; }
    const email = $('cx-email').value.trim(), senha = $('cx-senha').value, nome = $('cx-nome').value.trim();
    if (!email || !senha) { st('cx-conta-st', 'Preencha e-mail e senha.', 'bad'); return; }
    if (modo === 'criar' && !nome) { st('cx-conta-st', 'Digite seu nome: ele aparece nas soluções que você compartilhar.', 'bad'); return; }
    const b = $('cx-conta-ok'); b.disabled = true; st('cx-conta-st', modo === 'criar' ? 'Criando a conta…' : 'Entrando…');
    await acao(() => (modo === 'criar' ? CUC.criarConta(nome, email, senha) : CUC.entrarSenha(email, senha))); b.disabled = false; $('cx-senha').value = '';
  });
  $('cx-google').addEventListener('click', () => temNuvem() && acao(() => CUC.entrar()));
  $('cx-esqueci').addEventListener('click', () => { if (!temNuvem()) return; const email = $('cx-email').value.trim(); if (!email) { st('cx-conta-st', 'Digite seu e-mail acima e clique de novo em "Esqueci minha senha".', 'bad'); return; } acao(() => CUC.recuperarSenha(email), `Se existir conta para ${email}, chega um e-mail com o link para criar uma nova senha.`); });
  $('cx-ja').addEventListener('click', () => acao(() => CUC.jaConfirmei()));
  $('cx-reenviar').addEventListener('click', () => acao(() => CUC.reenviar(), 'E-mail de confirmação reenviado.'));
  function contaView() {
    const S = window.CUC && CUC.state; const form = $('cx-conta-form'), verif = $('cx-conta-verif');
    if (!temNuvem() && S && S.status === 'desativada') { form.hidden = true; verif.hidden = true; st('cx-conta-st', 'A conta da turma ainda não foi ativada. Pode seguir sem conta: tudo funciona neste aparelho. Quando a conta for ativada, entre em Início → Turma e sincronização.'); return; }
    if (!temNuvem()) { form.hidden = true; verif.hidden = true; st('cx-conta-st', 'A conta da turma não está disponível agora (sem conexão com o serviço de login). Você pode continuar sem conta: tudo funciona neste aparelho, e dá para entrar depois em Início → Turma e sincronização.'); return; }
    const u = S && S.user; form.hidden = !!u; verif.hidden = !(u && S.status === 'verificar');
    if (!u) return;
    const quem = (u.displayName ? u.displayName + ' · ' : '') + (u.email || '');
    const t = S.status === 'verificar' ? `Conta criada (${quem}). Enviamos um link de confirmação para o seu e-mail. Abra o link e depois clique em "Já confirmei".` : S.status === 'pendente' ? `Conectado como ${quem}. Pedido de acesso enviado: quando o administrador aprovar, suas soluções passam a ir para a turma.` : S.status === 'sync' ? `Conectado como ${quem}. Acesso aprovado: sincronização ligada.` : `Conectado como ${quem}. Verificando o acesso…`;
    st('cx-conta-st', t, S.status === 'sync' ? 'ok' : '');
  }
  if (window.CUC && CUC.onChange) CUC.onChange(() => { if (!back.hidden && passos[i] === 'conta') contaView(); });

  // ---------- 2. instalar
  $('cx-inst-btn').addEventListener('click', async () => {
    const r = await CUP.instalar(); if (r === 'accepted') { feito.instalado = true; st('cx-inst-st', 'Instalado. O Custodio agora tem ícone próprio neste aparelho.', 'ok'); $('cx-inst-btn').hidden = true; }
    else st('cx-inst-st', r === 'dismissed' ? 'Instalação cancelada. Dá para instalar depois pelo navegador.' : 'O navegador não ofereceu a instalação agora. Siga o passo a passo abaixo.');
  });
  function instView() {
    const pl = standalone() || feito.instalado ? 'instalado' : ios ? 'ios' : android ? 'android' : firefox ? 'firefox' : 'desktop';
    back.querySelectorAll('[data-plat]').forEach((p) => { p.hidden = p.dataset.plat !== pl; });
    $('cx-inst-btn').hidden = !(pl !== 'instalado' && window.CUP && CUP.podeInstalar());
  }

  // ---------- 3. baixar tudo
  let baixando = false;
  async function baixar() {
    if (baixando) return; baixando = true; const bar = $('cx-prog'); bar.style.width = '0';
    try {
      if (!('caches' in window) || !('serviceWorker' in navigator)) throw new Error('este navegador não guarda o app para uso sem internet.');
      await navigator.serviceWorker.ready;
      const man = await (await fetch('precache.json', { cache: 'no-store' })).json(); const c = await caches.open('custodio-' + man.v);
      let feitos = 0, bytes = 0, novos = 0;
      for (const f of man.files) {
        const url = new URL(f.u, location.href).href;
        if (!(await c.match(url, { ignoreSearch: true }))) { const r = await fetch(url, { cache: 'no-store' }); if (!r.ok) throw new Error('falhou ao baixar ' + f.u); await c.put(url, r); novos++; }
        feitos++; bytes += f.b || 0; bar.style.width = Math.round(feitos / man.files.length * 100) + '%';
        if (feitos % 5 === 0 || feitos === man.files.length) st('cx-baixar-st', `Guardando… ${feitos} de ${man.files.length} arquivos`);
      }
      feito.baixado = true; $('cx-baixar-btn').textContent = 'Verificar de novo';
      st('cx-baixar-st', `Tudo guardado neste aparelho: ${man.files.length} arquivos, ${(bytes / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB${novos ? ` (${novos} baixados agora)` : ''}. O Custodio abre mesmo sem internet.`, 'ok');
    } catch (e) { st('cx-baixar-st', 'Não terminou: ' + (e && e.message ? e.message : e) + ' Tente de novo com internet.', 'bad'); }
    baixando = false;
  }
  $('cx-baixar-btn').addEventListener('click', baixar);

  // ---------- 4. pasta
  function pastaView() {
    const e = window.CUF ? CUF.estado() : 'indisponivel';
    $('cx-pasta-btn').textContent = e === 'ok' ? 'Trocar a pasta' : e === 'reconectar' ? 'Reconectar a pasta' : 'Escolher a pasta';
    if (e === 'ok') st('cx-pasta-st', `Pasta ligada: ${CUF.nome()}.`, 'ok'); else if (e === 'reconectar') st('cx-pasta-st', `A pasta ${CUF.nome()} precisa de nova permissão.`); else st('cx-pasta-st', '');
  }
  $('cx-pasta-btn').addEventListener('click', async () => {
    try { st('cx-pasta-st', 'Escolha ou crie a pasta na janela que abriu…'); const r = CUF.estado() === 'reconectar' ? await CUF.reconectar() : await CUF.escolher(); feito.pasta = true; st('cx-pasta-st', `Pasta ligada: ${r.nome}.${r.pdfs != null ? ` Copiei ${r.pdfs} PDFs da disciplina e a primeira cópia dos seus dados.` : ''}`, 'ok'); $('cx-pasta-btn').textContent = 'Trocar a pasta'; }
    catch (e) { st('cx-pasta-st', e && e.name === 'AbortError' ? 'Nenhuma pasta escolhida. Dá para fazer depois em Importar e exportar.' : 'Não foi: ' + (e && e.message ? e.message : e), e && e.name === 'AbortError' ? '' : 'bad'); }
  });

  // ---------- 5. pronto
  function resumo() {
    const S = window.CUC && CUC.state, u = S && S.user; const li = (ok, t) => `<li><span class="cx-ico" aria-hidden="true">${ok ? '✓' : '–'}</span><span>${t}</span></li>`;
    const pasta = window.CUF && CUF.pronto();
    $('cx-resumo').innerHTML = [
      li(!!u, u ? `Conta: ${esc(u.email || '')}${S.status === 'sync' ? ' (acesso aprovado)' : S.status === 'verificar' ? ' (falta confirmar o e-mail)' : ' (aguardando aprovação)'}` : 'Sem conta por enquanto: tudo fica neste aparelho.'),
      li(standalone() || feito.instalado, standalone() || feito.instalado ? 'Instalado neste aparelho.' : 'Ainda não instalado: dá para instalar pelo navegador quando quiser.'),
      li(!!feito.baixado, feito.baixado ? 'Tudo guardado para usar sem internet.' : 'O conteúdo vai sendo guardado conforme você usa.'),
      window.CUF && CUF.suportado() ? li(pasta, pasta ? `Pasta no computador: ${esc(CUF.nome())}.` : 'Sem pasta no computador: exportações vão para os downloads.') : '',
    ].join('');
  }
  const ENTRA = { conta: contaView, instalar: instView, baixar: () => { if (!feito.baixado) baixar(); }, pasta: pastaView, pronto: resumo };

  // primeira vez: abre sozinho depois que os dados carregam
  let jaViu = null; try { jaViu = localStorage.getItem(KEY); } catch (e) { jaViu = 'ok'; }
  if (!jaViu) (window.CUR ? CUR.ready : Promise.resolve()).then(() => setTimeout(() => { if (back.hidden) abrir('conta'); }, 400));
})();
