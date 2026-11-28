/* Custodio · avisos.js — ponte com o Apps Script da conta do Custodio: registro de acessos, inscrição nos e-mails,
   novidades da turma para o boletim, painel de acessos do administrador e boletim do dia. Sem o endereço do script, tudo fica desligado. */
(function () {
  'use strict';
  const CU = window.CU, esc = CU.esc, CFG = window.CUSTODIO_CLOUD || {};
  const URL_SCRIPT = CFG.appsScript || '';
  const hoje = () => new Date().toISOString().slice(0, 10);
  const lget = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lset = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* */ } };

  async function post(acao, dados) {
    if (!URL_SCRIPT || !window.CUC) return { ok: false, erro: 'sem-script' };
    const token = await CUC.token(); if (!token) return { ok: false, erro: 'sem-login' };
    try {
      const r = await fetch(URL_SCRIPT, { method: 'POST', body: JSON.stringify(Object.assign({ acao, token }, dados || {})) }); // text/plain: sem pré-verificação CORS
      return await r.json();
    } catch (e) { return { ok: false, erro: String(e.message || e) }; }
  }
  const aparelho = () => (/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 'celular' : 'computador');

  const CUA = window.CUA = {
    ativo: () => !!URL_SCRIPT,
    post,
    evento: (tipo, titulo, autor) => post('evento', { tipo, titulo: String(titulo || '').slice(0, 160), autor: autor || '' }),
    inscrever: async (receber) => { const r = await post('inscricao', { receber: !!receber }); if (r && r.ok) lset('custodio-email-' + CUC.uid(), receber ? 'sim' : 'nao'); return r; },
    inscrito: () => lget('custodio-email-' + (window.CUC && CUC.uid())),
  };

  // registro de acesso: uma vez por dia em cada aparelho, depois do login com e-mail confirmado
  let enviandoAcesso = false;
  async function registrarAcesso(S) {
    if (!URL_SCRIPT || !S.user || !S.user.emailVerified || !['sync', 'pendente'].includes(S.status) || enviandoAcesso) return;
    const k = 'custodio-acesso-' + S.user.uid; if (lget(k) === hoje()) return;
    enviandoAcesso = true;
    const r = await post('acesso', { aparelho: aparelho(), instalado: !!(window.CUP && CUP.standalone && CUP.standalone()), versao: (document.querySelector('meta[name="custodio-versao"]') || {}).content || '' });
    enviandoAcesso = false;
    if (r && r.ok) { lset(k, hoje()); if (r.receber) lset('custodio-email-' + S.user.uid, r.receber); cachePainel = null; dash.draw('boletim'); dash.draw('acessos'); }
  }
  if (window.CUC && CUC.onChange) CUC.onChange((S) => { registrarAcesso(S); if (S.admin) dash.draw('acessos'); });

  // ---------- painel de acessos (só administrador)
  let cachePainel = null, cacheEm = 0, carregando = false;
  dash.draw('acessos', (el) => {
    const card = el.closest('section'); const S = window.CUC ? CUC.state : {};
    if (!S.admin) { if (card) card.hidden = true; return; }
    if (card) card.hidden = false;
    if (!URL_SCRIPT) { el.innerHTML = '<p>O registro de acessos e os e-mails dependem do Apps Script da conta do Custodio, que ainda não foi ligado. Assim que o endereço dele entrar na configuração, este painel mostra quem entrou e quando.</p>'; return; }
    const P = cachePainel;
    if (!P || Date.now() - cacheEm > 120000) { if (!carregando) { carregando = true; post('painel').then((r) => { carregando = false; cachePainel = r; cacheEm = Date.now(); if (r && r.ok && r.hoje && r.hoje.acessos && window.CUN) CUN.add({ id: 'acessos:' + hoje() + ':' + r.hoje.acessos, tipo: 'acesso', titulo: `${r.hoje.acessos} acesso${r.hoje.acessos > 1 ? 's' : ''} hoje (${r.hoje.pessoas} pessoa${r.hoje.pessoas > 1 ? 's' : ''})`, texto: (r.ultimos || []).slice(0, 3).map((a) => a.nome).join(', '), tab: 'inicio', ancora: 'admin-acessos' }); dash.draw('acessos'); }); } if (!P) { el.innerHTML = '<p class="cu-foot">Carregando os acessos…</p>'; return; } }
    if (!P.ok) { el.innerHTML = `<p class="cu-foot">Não consegui ler o painel agora (${esc(P.erro || 'erro')}).</p><button type="button" class="cu-btn cu-ghost cu-sm" data-rec>Tentar de novo</button>`; el.querySelector('[data-rec]').onclick = () => { cachePainel = null; dash.draw('acessos'); }; return; }
    el.innerHTML = `<div class="cx-kpis"><div><b>${P.hoje.acessos}</b><span>acessos hoje</span></div><div><b>${P.hoje.pessoas}</b><span>pessoas hoje</span></div><div><b>${P.semana.pessoas}</b><span>pessoas em 7 dias</span></div><div><b>${P.usuarios}</b><span>contas que já entraram</span></div><div><b>${P.inscritos}</b><span>inscritos nos e-mails</span></div></div>
      <div class="cu-tblw"><table class="cu-table"><thead><tr><th>Quando</th><th>Quem</th><th>Aparelho</th><th>Membro</th></tr></thead><tbody>${(P.ultimos || []).map((a) => `<tr><td>${esc(CU.when(a.quando))}</td><td>${esc(a.nome)}<br><span class="cu-foot">${esc(a.email)}</span></td><td>${esc(a.aparelho)}${a.instalado ? ' · app instalado' : ''}</td><td>${a.membro ? 'sim' : 'pendente'}</td></tr>`).join('') || '<tr><td colspan="4">Nenhum acesso registrado ainda.</td></tr>'}</tbody></table></div>
      <p class="cu-foot">Resumo diário por e-mail às 21h. ${P.boletim ? `Último boletim: ${esc(P.boletim.data)} para ${esc(String(P.boletim.destinatarios))} inscrito(s).` : 'Nenhum boletim enviado ainda.'} Cota de e-mails restante hoje: ${esc(String(P.cota))}. <button type="button" class="cx-link" data-rec>Atualizar</button></p>`;
    el.querySelector('[data-rec]').onclick = () => { cachePainel = null; dash.draw('acessos'); };
  });

  // ---------- boletim do dia: notícias publicadas no repositório pela rotina diária do Claude + inscrição nos e-mails
  let not = null, notEm = 0, notCarr = false;
  const https = (u) => /^https:\/\//i.test(String(u || ''));
  const dataBR = (d) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(d || '')); return m ? `${m[3]}/${m[2]}/${m[1]}` : ''; };
  async function carregarNoticias() {
    notCarr = true;
    try { const r = await fetch('noticias/noticias.json?t=' + Date.now(), { cache: 'no-store' }); not = r.ok ? await r.json() : { erro: r.status }; } catch (e) { not = { erro: 'rede' }; }
    notCarr = false; notEm = Date.now();
    if (not && not.data && Array.isArray(not.itens) && not.itens.length && window.CUN) CUN.add({ id: 'noticias:' + not.data, tipo: 'boletim', titulo: 'Notícias de custos e finanças de ' + dataBR(not.data), texto: String((not.itens[0] || {}).titulo || '').slice(0, 90), tab: 'inicio', ancora: 'boletim-card' });
    dash.draw('boletim');
  }
  dash.draw('boletim', (el) => {
    const card = el.closest('section'); if (card) card.hidden = false;
    if ((!not || Date.now() - notEm > 1800000) && !notCarr) carregarNoticias();
    const S = window.CUC ? CUC.state : {}; const logado = URL_SCRIPT && S.user && S.user.emailVerified && ['sync', 'pendente'].includes(S.status);
    const insc = CUA.inscrito();
    const opt = logado ? `<div class="cx-bv-opt"><span>Receber por e-mail às 6h45, com as novidades da turma:</span><button type="button" class="cx-btn sm ${insc === 'sim' ? 'blue' : 'ghost'}" data-rec="1">${insc === 'sim' ? 'Inscrito' : 'Quero receber'}</button>${insc === 'sim' ? '<button type="button" class="cx-btn sm ghost" data-rec="0">Parar de receber</button>' : ''}</div>` : '';
    const itens = not && Array.isArray(not.itens) ? not.itens.filter((x) => x && x.titulo) : [];
    let h;
    if (!not) h = '<p class="cu-foot">Carregando as notícias…</p>';
    else if (!itens.length) h = '<p>O primeiro boletim sai às 6h45: notícias curtas de custos e finanças do Brasil, escolhidas e resumidas pelo Claude todos os dias.</p>';
    else h = `<p class="cu-foot">${esc(dataBR(not.data))} · resumos feitos por IA (Claude) a partir das fontes indicadas; confira na fonte antes de citar.</p><div class="cx-bol"><ul class="cx-not">${itens.slice(0, 8).map((x) => `<li><b>${https(x.url) ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.titulo)}</a>` : esc(x.titulo)}</b>${x.resumo ? `<p>${esc(x.resumo)}</p>` : ''}${x.custos ? `<p class="cx-not-c"><b>Para custos:</b> ${esc(x.custos)}</p>` : ''}<span class="cx-foot">${esc(x.fonte || '')}${x.data ? ' · ' + esc(dataBR(x.data)) : ''}</span></li>`).join('')}</ul></div>`;
    el.innerHTML = h + opt; ligar(el);
  });
  function ligar(el) { el.querySelectorAll('[data-rec]').forEach((b) => (b.onclick = async () => { b.disabled = true; const r = await CUA.inscrever(b.dataset.rec === '1'); b.disabled = false; CU.say(r && r.ok ? (b.dataset.rec === '1' ? 'Pronto: você vai receber os e-mails do Custodio.' : 'Você não vai mais receber os e-mails.') : 'Não consegui salvar agora. Tente de novo.', r && r.ok ? 'ok' : 'bad'); dash.draw('boletim'); })); }
})();
