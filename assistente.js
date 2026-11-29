/* Custodio · assistente.js — Assistente Acadêmico (o mesmo do Portal PPAC, sosthenis.github.io/mestrado-ufc):
   avatar flutuante no canto e painel com duas abas.
   · Via API: conversa dentro do app com o Gemini (grátis) ou o GPT (OpenAI, pago), com a chave da própria pessoa.
     A chave fica só neste aparelho (localStorage) e as mensagens vão direto do navegador para o Google ou a OpenAI.
     Se a cota de um modelo Gemini acabar, tenta o próximo da lista sozinho.
   · Acesso direto, sem chave: ChatGPT com o pedido do PPAC já escrito (chatgpt.com/?q=, como na aba LLMs), Gemini (o pedido vai
     copiado, porque o Gemini não aceita pedido pelo link), NotebookLM e o projeto Assistente PPAC do Sosthenis no ChatGPT
     (projeto é privado: só abre para quem ele convidar ou se ele liberar o link). */
(function () {
  'use strict';
  const CU = window.CU, esc = CU.esc;
  const app = document.querySelector('.cu-app') || document.body;
  const lget = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } };
  const lset = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* sem armazenamento */ } };
  const K = { gemini: 'custodio-ia-key-gemini', openai: 'custodio-ia-key-openai', motor: 'custodio-ia-motor', gIdx: 'custodio-ia-gemini-modelo' };
  // modelos atuais (conferidos em 28/11/2026). gemini-2.0-flash e os 1.5 do portal original já foram desligados pelo Google.
  const GEMINI = ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite'];
  const OPENAI = ['gpt-6-luna', 'gpt-5.4-nano'];
  const NOME = { 'gemini-3.8-flash': 'Gemini 3.8 Flash', 'gemini-3.6-flash': 'Gemini 3.6 Flash', 'gemini-3.5-flash-lite': 'Gemini 3.5 Flash-Lite', 'gpt-6-luna': 'GPT-6 Luna', 'gpt-5.4-nano': 'GPT-5.4 nano' };
  const CHATGPT_PPAC = 'https://chatgpt.com/g/g-p-69d7197f09d48191bf754d9dfc32ee9e-assistente-ppac/project';

  function sistema() {
    const conv = (CU.CONV || []).map((c) => '- ' + c).join('\n');
    return `Você é o Assistente Acadêmico do Custodio, app de estudo da turma COGERH do Mestrado Profissional em Administração e Controladoria (PPAC-PROF) da UFC/FEAAC.

Foco principal: a disciplina Controle e Gestão de Custos (EHP714-A, 2026.2, Profs. Hugo Santana de Figueirêdo Junior e Jackeline Lucas Souza). Programa: introdução e classificação de custos; métodos de custeamento (variável, absorção, ABC, UEP); formação do preço de venda; análise custo/volume/lucro; decisões especiais; contabilidade divisional e preços de transferência; custo padrão e análise de variações; gestão estratégica de custos (cadeia de valor, direcionadores, JIT, ABM, teoria das restrições); elaboração de artigo científico.
Também ajuda no mestrado em geral: Teoria das Organizações, Metodologia de Pesquisa (projeto, ABNT, artigo), Controladoria, fichamentos, resenhas e sínteses.
${conv ? '\nConvenções das Notas de Aula da disciplina:\n' + conv + '\n' : ''}
Diretrizes:
- Responda sempre em português do Brasil, com linguagem acadêmica e acessível. Seja objetivo e direto.
- Em contas, mostre a fórmula, os valores substituídos e o resultado, e confira os números.
- Diga quando algo vem das Notas de Aula e quando é complemento (Martins, Padoveze) ou premissa sua.
- Cite autores e referências quando ajudar, mas nunca invente referência, página, dado ou norma. Se não souber, diga que não sabe.
- Use listas quando ajudarem.`;
  }
  const PEDIDO_DIRETO = 'Olá! Preciso de ajuda com o Mestrado Profissional em Administração e Controladoria (PPAC PROF) da UFC/FEAAC, turma COGERH. Estou na disciplina Controle e Gestão de Custos (EHP714-A, Profs. Hugo Santana de Figueirêdo Junior e Jackeline Lucas Souza). Responda sempre em português brasileiro, com linguagem acadêmica, e mostre as contas passo a passo.';

  // ---------- botão flutuante (avatar) e painel
  const AV_SVG = '<svg width="64" height="64" viewBox="0 0 70 70" aria-hidden="true"><circle cx="35" cy="35" r="35" fill="#123A8A"/><rect x="29" y="40" width="12" height="10" rx="3" fill="#F2BE8A"/><ellipse cx="35" cy="62" rx="18" ry="14" fill="#1E3A6A"/><rect x="33" y="48" width="4" height="12" rx="2" fill="#4285F4"/><ellipse cx="35" cy="30" rx="14" ry="15" fill="#F6C99A"/><ellipse cx="35" cy="16" rx="14" ry="8" fill="#4A2E0A"/><circle cx="30" cy="29.5" r="2" fill="#2A1A00"/><circle cx="41" cy="29.5" r="2" fill="#2A1A00"/><rect x="25" y="26.5" width="9" height="6" rx="3" fill="none" stroke="#555" stroke-width="1.2"/><rect x="36" y="26.5" width="9" height="6" rx="3" fill="none" stroke="#555" stroke-width="1.2"/><line x1="34" y1="29.5" x2="36" y2="29.5" stroke="#555" stroke-width="1.2"/><path d="M30 34 Q35 38 40 34" fill="none" stroke="#C0785A" stroke-width="1.5" stroke-linecap="round"/><rect x="42" y="52" width="10" height="13" rx="1" fill="#C0392B"/></svg>';
  const fab = document.createElement('button');
  fab.type = 'button'; fab.className = 'cx-ia-fab'; fab.setAttribute('aria-label', 'Assistente acadêmico'); fab.setAttribute('aria-expanded', 'false'); fab.setAttribute('aria-controls', 'cx-ia'); fab.title = 'Assistente acadêmico';
  fab.innerHTML = `<img src="assets/assistente.webp" alt="" width="64" height="64"><span class="cx-ia-online" aria-hidden="true"></span>`;
  fab.querySelector('img').addEventListener('error', function () { this.outerHTML = AV_SVG; });
  const P = document.createElement('div');
  P.className = 'cx-ia'; P.id = 'cx-ia'; P.hidden = true; P.setAttribute('role', 'dialog'); P.setAttribute('aria-label', 'Assistente acadêmico');
  P.innerHTML = `
    <div class="cx-ia-head"><span class="cx-ia-logo" data-logo>G</span><b>Assistente Acadêmico</b><button type="button" class="cx-ia-x" data-fechar aria-label="Fechar o assistente">×</button></div>
    <div class="cx-ia-tabs" role="tablist"><button type="button" role="tab" data-aba="api" aria-selected="true">Via API</button><button type="button" role="tab" data-aba="direto" aria-selected="false">Acesso direto</button></div>
    <div data-painel="api">
      <div class="cx-ia-motor" role="group" aria-label="Motor de IA"><button type="button" data-motor="gemini">Gemini <span class="cx-ia-free">GRÁTIS</span></button><button type="button" data-motor="openai">GPT (OpenAI)</button></div>
      <div class="cx-ia-body" data-body aria-live="polite"></div>
      <form class="cx-ia-key" data-keyform hidden><label data-keylab for="cx-ia-keyin">Cole sua chave</label><div class="cx-ia-keyrow"><input type="password" id="cx-ia-keyin" autocomplete="off" spellcheck="false"><button type="submit" class="cu-btn cu-sm">Salvar</button></div><p class="cu-foot" data-keyonde></p><button type="button" class="cx-ia-link" data-keycancel>Cancelar</button></form>
      <form class="cx-ia-in" data-form><textarea rows="1" data-input placeholder="Pergunte sobre custos ou o mestrado…" aria-label="Sua pergunta"></textarea><button type="submit" class="cx-ia-send" data-send aria-label="Enviar"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/></svg></button></form>
      <div class="cx-ia-foot"><span data-keyst></span><span class="cx-ia-modelo" data-modelo></span></div>
    </div>
    <div data-painel="direto" hidden>
      <p class="cu-foot">Abre o chat no site oficial, sem chave de API. Cada site usa a sua própria conta Google ou OpenAI.</p>
      <a class="cx-ia-dir gpt" href="https://chatgpt.com/?q=${encodeURIComponent(PEDIDO_DIRETO)}" target="_blank" rel="noopener"><span class="i" aria-hidden="true">🤖</span><span><b>ChatGPT com o pedido do PPAC</b><small>Abre o ChatGPT na sua conta com o pedido do PPAC já escrito. Funciona para todos.</small></span></a>
      <a class="cx-ia-dir gem" href="https://gemini.google.com/app" target="_blank" rel="noopener" data-copiar><span class="i" aria-hidden="true">✦</span><span><b>Gemini (Google)</b><small>O Gemini não aceita pedido pelo link: o pedido do PPAC vai copiado, é só colar.</small></span></a>
      <a class="cx-ia-dir nlm" href="https://notebooklm.google.com/" target="_blank" rel="noopener"><span class="i" aria-hidden="true">🧠</span><span><b>NotebookLM</b><small>Pesquisa com os seus próprios documentos do mestrado</small></span></a>
      <a class="cx-ia-dir proj" href="${CHATGPT_PPAC}" target="_blank" rel="noopener"><span class="i" aria-hidden="true">📁</span><span><b>Projeto Assistente PPAC (ChatGPT)</b><small>Projeto do Sosthenis no ChatGPT, com arquivos e instruções do PPAC. Só abre para quem ele convidou ou se ele liberar o link.</small></span></a>
    </div>`;
  app.appendChild(fab); app.appendChild(P);
  const $ = (s) => P.querySelector(s);
  const body = $('[data-body]'), input = $('[data-input]'), form = $('[data-form]'), send = $('[data-send]'), kf = $('[data-keyform]'), kin = $('#cx-ia-keyin');

  // ---------- estado
  let motor = lget(K.motor, 'gemini') === 'openai' ? 'openai' : 'gemini';
  let hist = [], enviando = false, ultimoModelo = '';
  const semEsforco = new Set(); // modelos da OpenAI que recusaram reasoning_effort
  const chave = (m) => lget(K[m || motor], '') || '';
  const hoje = () => new Date().toISOString().slice(0, 10);
  const gStart = () => { try { const o = JSON.parse(lget(K.gIdx, 'null')); return o && o.dia === hoje() ? Math.min(o.i, GEMINI.length - 1) : 0; } catch (e) { return 0; } };

  // ---------- mensagens (o texto da IA é escapado; só negrito, código e listas viram formatação)
  const fmt = (t) => esc(t).replace(/```([\s\S]*?)```/g, (m, c) => `<pre>${c.replace(/^\w*\n/, '')}</pre>`).replace(/`([^`\n]+)`/g, '<code>$1</code>').replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>').replace(/^#{1,4}\s*(.+)$/gm, '<b>$1</b>').replace(/^\s*[-*•]\s+/gm, '• ').replace(/\n/g, '<br>');
  function msg(tipo, html) { const d = document.createElement('div'); d.className = 'cx-ia-msg ' + tipo; d.innerHTML = html; body.appendChild(d); body.scrollTop = body.scrollHeight; return d; }
  const digitando = () => msg('bot cx-ia-dots', '<i></i><i></i><i></i>');
  function boasVindas() {
    body.innerHTML = '';
    msg('bot', `👋 Oi! Sou o assistente acadêmico do <b>PPAC-PROF/UFC</b>, com foco em <b>Controle e Gestão de Custos</b>.<br><br><b>Gemini</b>: <i>grátis</i>. Gere a chave em <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a>.<br><b>GPT</b>: pago. Chave em <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener">platform.openai.com</a>.<br><br>A chave fica só neste aparelho. Sem chave? Use a aba <b>Acesso direto</b>.`);
  }

  // ---------- interface
  function pintar() {
    P.querySelectorAll('[data-motor]').forEach((b) => { const on = b.dataset.motor === motor; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    const lg = $('[data-logo]'); lg.textContent = motor === 'gemini' ? 'G' : '⚡'; lg.className = 'cx-ia-logo ' + motor;
    const prov = motor === 'gemini' ? 'Gemini' : 'OpenAI', tem = !!chave();
    $('[data-keyst]').innerHTML = tem ? `<span class="ok">● Chave ${prov} ativa</span> · <button type="button" class="cx-ia-link" data-trocar>trocar</button> · <button type="button" class="cx-ia-link" data-esquecer>esquecer</button>` : `<button type="button" class="cx-ia-link warn" data-config>🔑 Configurar chave ${prov}</button>`;
    $('[data-modelo]').textContent = NOME[ultimoModelo] || (motor === 'gemini' ? NOME[GEMINI[gStart()]] : NOME[OPENAI[0]]);
    const c = $('[data-config]') || $('[data-trocar]'); if (c) c.onclick = abrirChave;
    const e = $('[data-esquecer]'); if (e) e.onclick = () => { lset(K[motor], null); pintar(); msg('bot', `Chave ${prov} apagada deste aparelho.`); };
  }
  function abrirChave() {
    const g = motor === 'gemini';
    $('[data-keylab]').textContent = `Cole sua chave ${g ? 'Google Gemini (começa com AIza…)' : 'OpenAI (começa com sk-…)'}`;
    $('[data-keyonde]').innerHTML = g ? 'Gere grátis em <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a>, de preferência com uma conta Google pessoal. Fica guardada só neste aparelho.' : 'Crie em <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener">platform.openai.com/api-keys</a> (uso pago). Fica guardada só neste aparelho.';
    kin.value = ''; kin.placeholder = g ? 'AIza…' : 'sk-…'; kf.hidden = false; setTimeout(() => kin.focus(), 60);
  }
  kf.addEventListener('submit', (e) => { e.preventDefault(); const v = kin.value.trim(); if (!v) { kin.focus(); return; } lset(K[motor], v); kf.hidden = true; pintar(); msg('bot', `✅ Chave ${motor === 'gemini' ? 'Google Gemini' : 'OpenAI'} salva neste aparelho. Pode perguntar.`); input.focus(); });
  $('[data-keycancel]').onclick = () => { kf.hidden = true; };
  P.querySelectorAll('[data-motor]').forEach((b) => (b.onclick = () => { motor = b.dataset.motor; lset(K.motor, motor); ultimoModelo = ''; kf.hidden = true; pintar(); }));
  P.querySelectorAll('[data-aba]').forEach((b) => (b.onclick = () => { const a = b.dataset.aba; P.querySelectorAll('[data-aba]').forEach((x) => x.setAttribute('aria-selected', x === b)); P.querySelectorAll('[data-painel]').forEach((x) => { x.hidden = x.dataset.painel !== a; }); }));
  P.querySelectorAll('[data-copiar]').forEach((a) => a.addEventListener('click', () => { try { navigator.clipboard.writeText(PEDIDO_DIRETO).then(() => CU.say('Pedido do PPAC copiado: cole no Gemini.', 'ok')).catch(() => {}); } catch (e) { /* sem área de transferência */ } }));

  function abrir(on) {
    P.hidden = !on; fab.setAttribute('aria-expanded', on ? 'true' : 'false'); fab.classList.toggle('aberto', on);
    if (on) { if (!body.childElementCount) boasVindas(); pintar(); setTimeout(() => input.focus(), 120); } else fab.focus();
  }
  fab.addEventListener('click', () => abrir(P.hidden));
  $('[data-fechar]').onclick = () => abrir(false);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !P.hidden && !document.querySelector('.cx-wiz-back:not([hidden]), .cx-help-back:not([hidden])')) abrir(false); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit ? form.requestSubmit() : enviar(); } });
  input.addEventListener('input', () => { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 120) + 'px'; });
  form.addEventListener('submit', (e) => { e.preventDefault(); enviar(); });

  // ---------- envio
  async function enviar() {
    const t = input.value.trim(); if (!t || enviando) return;
    const k = chave(), prov = motor === 'gemini' ? 'Google Gemini' : 'OpenAI';
    if (!k) { msg('erro', `Configure sua chave ${prov} primeiro.`); abrirChave(); return; }
    msg('user', esc(t).replace(/\n/g, '<br>')); input.value = ''; input.style.height = 'auto';
    enviando = true; send.disabled = true; hist.push({ role: 'user', content: t }); const dots = digitando();
    try {
      const r = motor === 'gemini' ? await gemini(k) : await openai(k);
      dots.remove(); hist.push({ role: 'assistant', content: r }); msg('bot', fmt(r));
    } catch (e) {
      dots.remove(); hist.pop(); const m = String(e && e.message || e).toLowerCase();
      if (e && e.chaveInvalida) { lset(K[motor], null); pintar(); msg('erro', `🔑 Chave ${prov} inválida: foi apagada deste aparelho.<br>• Toque em "Configurar chave ${prov}" e cole uma chave válida.<br>• ${motor === 'gemini' ? 'A chave do Gemini começa com "AIza…".' : 'A chave da OpenAI começa com "sk-…".'}`); }
      else if (e && e.cota) msg('erro', motor === 'gemini' ? '⏱️ A cota gratuita do Gemini acabou em todos os modelos que tentei, ou a sua conta não tem o plano gratuito (contas Google de escola ou empresa às vezes não têm).<br>• Espere um pouco e tente de novo, ou crie uma chave com uma conta Google pessoal em aistudio.google.com/apikey.<br>• Ou toque em "GPT (OpenAI)".' : '⏱️ A OpenAI recusou por limite de uso ou falta de crédito na conta. Confira em platform.openai.com.');
      else if (m.includes('failed to fetch') || m.includes('network')) msg('erro', 'Sem conexão com o serviço agora. Confira a internet e tente de novo.');
      else msg('erro', 'Erro: ' + esc(e && e.message || e));
      console.warn('[Custodio] assistente:', e);
    }
    enviando = false; send.disabled = false; input.focus();
  }
  const erroDe = (status, txt) => { const e = new Error(txt || 'Erro ' + status); const m = String(txt).toLowerCase(); e.status = status;
    e.chaveInvalida = status === 401 || m.includes('api key not valid') || m.includes('invalid api key') || m.includes('api_key_invalid') || m.includes('incorrect api key');
    e.cota = status === 429 || m.includes('quota') || m.includes('insufficient_quota') || m.includes('rate limit');
    e.semModelo = status === 404 || m.includes('not found') || m.includes('does not exist') || m.includes('not supported') || m.includes('model_not_found') || m.includes('no longer available');
    e.instavel = status === 500 || status === 503 || m.includes('overloaded') || m.includes('unavailable'); return e; };

  async function gemini(k) {
    const contents = hist.slice(-18).map((m) => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.content }] }));
    let ult;
    for (let i = gStart(); i < GEMINI.length; i++) {
      const modelo = GEMINI[i]; let r;
      try { r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent?key=${encodeURIComponent(k)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ systemInstruction: { parts: [{ text: sistema() }] }, contents, generationConfig: { maxOutputTokens: 4096 } }) }); }
      catch (e) { throw e; }
      if (r.ok) {
        const d = await r.json(); const c = d.candidates && d.candidates[0];
        const txt = c && c.content && Array.isArray(c.content.parts) ? c.content.parts.filter((p) => p.text && !p.thought).map((p) => p.text).join('') : '';
        if (i !== gStart()) { lset(K.gIdx, JSON.stringify({ i, dia: hoje() })); msg('bot', `ℹ️ Usando ${NOME[modelo]} (o modelo anterior não respondeu: cota ou indisponível).`); }
        ultimoModelo = modelo; pintar();
        if (txt) return txt;
        if (c && c.finishReason === 'SAFETY') return 'O Gemini bloqueou a resposta pelos filtros de segurança dele. Tente reformular a pergunta.';
        if (d.promptFeedback && d.promptFeedback.blockReason) return 'O Gemini recusou a pergunta (' + d.promptFeedback.blockReason + '). Tente reformular.';
        return 'Desculpe, não consegui processar sua pergunta.';
      }
      const ed = await r.json().catch(() => ({})); ult = erroDe(r.status, (ed.error && ed.error.message) || '');
      if (ult.chaveInvalida) throw ult;
      if ((ult.cota || ult.semModelo || ult.instavel) && i < GEMINI.length - 1) continue; // tenta o próximo modelo
      break;
    }
    throw ult || new Error('Nenhum modelo Gemini respondeu.');
  }

  async function openai(k) {
    let ult;
    for (let i = 0; i < OPENAI.length; i++) {
      const modelo = OPENAI[i];
      const corpo = { model: modelo, messages: [{ role: 'system', content: sistema() }, ...hist.slice(-20)], max_completion_tokens: 4000 }; if (!semEsforco.has(modelo)) corpo.reasoning_effort = 'low';
      for (let tentativa = 0; tentativa < 2; tentativa++) {
        const r = await fetch('https://api.openai.com/v1/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + k }, body: JSON.stringify(corpo) });
        if (r.ok) { const d = await r.json(); ultimoModelo = modelo; pintar(); const t = d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content; return t || 'Desculpe, não consegui processar sua pergunta (resposta vazia).'; }
        const ed = await r.json().catch(() => ({})); const txt = (ed.error && ed.error.message) || ''; ult = erroDe(r.status, txt);
        if (r.status === 400 && /reasoning_effort/i.test(txt) && corpo.reasoning_effort) { delete corpo.reasoning_effort; semEsforco.add(modelo); continue; } // modelo sem esse parâmetro: tenta sem ele
        break;
      }
      if (ult.chaveInvalida || ult.cota) throw ult;
      if (ult.semModelo && i < OPENAI.length - 1) continue;
      break;
    }
    throw ult || new Error('O GPT não respondeu.');
  }

  pintar();
  window.CUIA = { abrir: () => abrir(true), fechar: () => abrir(false) };
})();
