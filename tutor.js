/* Custodio · tutor.js — ao chegar ao fim da resolução de uma questão, o assistente acadêmico sai da casinha (o círculo do canto),
   pergunta se a pessoa entendeu e, conforme a resposta, convida para o teste rápido ou mostra a explicação de outro jeito.
   Pergunta uma vez por questão aberta. Quem pede menos movimento no sistema vê o assistente aparecer sem o salto e o texto sem digitação. */
(function () {
  'use strict';
  const CU = window.CU, esc = CU.esc;
  const calmo = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
  let atual = null; // { code, fim, outra, teste, perguntou, timer }
  let aberto = null; // diálogo na tela

  // ---------- observar o fim da resolução
  function chegouAoFim() {
    if (!atual || atual.perguntou || aberto) return false;
    const f = atual.fim; if (!f || !f.isConnected || !f.offsetParent) return false;
    const r = f.getBoundingClientRect(), vh = window.innerHeight || document.documentElement.clientHeight;
    const fimDaTela = window.scrollY + vh >= document.documentElement.scrollHeight - 80;
    return r.bottom <= vh + 40 || (fimDaTela && r.top < vh);
  }
  function conferir() {
    if (chegouAoFim()) { if (!atual.timer) atual.timer = setTimeout(() => { atual.timer = null; if (chegouAoFim()) perguntar(); }, 1300); }
    else if (atual && atual.timer) { clearTimeout(atual.timer); atual.timer = null; }
  }
  window.addEventListener('scroll', conferir, { passive: true });
  window.addEventListener('resize', conferir, { passive: true });
  CU.tutor = {
    observar(el, code, o) {
      if (atual && atual.code === code && atual.fim === o.fim) { setTimeout(conferir, 400); return; }
      if (atual && atual.timer) clearTimeout(atual.timer);
      atual = { code, fim: o.fim, outra: o.outra, teste: o.teste, perguntou: false, timer: null };
      setTimeout(conferir, 600);
    },
  };

  // ---------- o assistente sai da casinha
  function montar() {
    const fab = document.querySelector('.cx-ia-fab'); const app = document.querySelector('.cu-app') || document.body;
    const img = fab && fab.querySelector('img');
    const w = document.createElement('div'); w.className = 'cx-tutor';
    w.innerHTML = `<div class="cx-tutor-fundo"></div>
      <div class="cx-tutor-caixa" role="dialog" aria-modal="true" aria-labelledby="cx-tutor-fala">
        <div class="cx-tutor-balao"><button type="button" class="cx-tutor-x" aria-label="Fechar">×</button><div class="cx-tutor-msgs" id="cx-tutor-fala" aria-live="polite"></div><div class="cx-tutor-bts"></div></div>
        <div class="cx-tutor-av" aria-hidden="true">${img ? `<img src="${esc(img.getAttribute('src'))}" alt="">` : '<span>?</span>'}</div>
      </div>`;
    w.querySelector('.cx-tutor-av').style.visibility = 'hidden'; app.appendChild(w);
    return { w, fab, av: w.querySelector('.cx-tutor-av'), caixa: w.querySelector('.cx-tutor-caixa'), msgs: w.querySelector('.cx-tutor-msgs'), bts: w.querySelector('.cx-tutor-bts'), balao: w.querySelector('.cx-tutor-balao') };
  }
  function salto(d, volta) {
    const { av, fab } = d; if (!fab || calmo() || !av.animate) { av.style.visibility = ''; return Promise.resolve(); }
    const a = av.getBoundingClientRect(), f = fab.getBoundingClientRect();
    const dx = (f.left + f.width / 2) - (a.left + a.width / 2), dy = (f.top + f.height / 2) - (a.top + a.height / 2), s = f.width / a.width;
    const k = [
      { transform: `translate(${dx}px, ${dy}px) scale(${s})`, offset: 0 },
      { transform: `translate(${dx}px, ${dy + 6}px) scale(${s * 1.18}, ${s * 0.78})`, offset: 0.16 },
      { transform: `translate(${dx * 0.55}px, ${dy * 0.35 - 90}px) scale(${s * 0.94}, ${s * 1.12}) rotate(-8deg)`, offset: 0.52 },
      { transform: 'translate(0, 6px) scale(1.12, .86)', offset: 0.84 },
      { transform: 'translate(0, 0) scale(1)', offset: 1 },
    ];
    const anim = av.animate(k, { duration: volta ? 620 : 780, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'both', direction: volta ? 'reverse' : 'normal' });
    av.style.visibility = '';
    return anim.finished.catch(() => {});
  }
  async function digitando(d) {
    const p = document.createElement('div'); p.className = 'cx-tutor-dig'; p.innerHTML = '<i></i><i></i><i></i>'; p.setAttribute('aria-label', 'digitando');
    d.msgs.appendChild(p); await espera(calmo() ? 150 : 650 + Math.random() * 650); p.remove();
  }
  async function fala(d, texto) {
    await digitando(d);
    const p = document.createElement('p'); p.className = 'cx-tutor-fala'; d.msgs.appendChild(p);
    if (calmo()) { p.textContent = texto; return; }
    const cur = document.createElement('span'); cur.className = 'cx-tutor-cur'; p.appendChild(cur);
    for (const ch of texto) {
      cur.before(document.createTextNode(ch));
      await espera(/[,.!?]/.test(ch) ? 240 : 30 + Math.random() * 45);
    }
    await espera(250); cur.remove();
  }
  function resposta(d, texto) { const p = document.createElement('p'); p.className = 'cx-tutor-eu'; p.textContent = texto; d.msgs.appendChild(p); }
  function escolha(d, ops) {
    return new Promise((ok) => {
      d.bts.innerHTML = ops.map(([v, t], i) => `<button type="button" class="cu-btn ${i ? 'cu-ghost' : ''} cu-sm" data-v="${esc(v)}">${esc(t)}</button>`).join('');
      d.bts.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { d.bts.replaceChildren(); resposta(d, b.textContent); ok(b.dataset.v); }));
      const b0 = d.bts.querySelector('button'); if (b0) b0.focus();
      d.fechar = () => { d.bts.replaceChildren(); ok('fechar'); };
    });
  }
  async function guardar(d) {
    if (!d || d.indo) return; d.indo = true;
    d.w.classList.add('saindo'); d.balao.classList.add('some');
    await espera(calmo() ? 0 : 180); await salto(d, true);
    d.w.remove(); if (d.fab) { d.fab.classList.remove('cx-ia-vazia'); } aberto = null;
    document.removeEventListener('keydown', d.tecla, true);
  }

  async function perguntar() {
    if (!atual || atual.perguntou || aberto) return;
    atual.perguntou = true; const q = atual;
    const d = montar(); aberto = d;
    d.tecla = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (d.fechar) d.fechar(); else guardar(d); } };
    document.addEventListener('keydown', d.tecla, true);
    d.w.querySelector('.cx-tutor-x').addEventListener('click', () => { if (d.fechar) d.fechar(); else guardar(d); });
    if (d.fab) d.fab.classList.add('cx-ia-vazia');
    d.balao.classList.add('esconde');
    await salto(d, false);
    d.balao.classList.remove('esconde');
    await fala(d, 'Entendeu a questão?');
    const r1 = await escolha(d, [['sim', 'Sim'], ['nao', 'Não']]);
    if (r1 === 'fechar') return guardar(d);
    if (r1 === 'sim') {
      await fala(d, 'Ok!'); await espera(450);
      if (q.teste) {
        await fala(d, 'Quer tentar um exercício parecido? Tem um teste rápido nesta questão.');
        const r2 = await escolha(d, [['vai', 'Quero tentar'], ['nao', 'Agora não']]);
        if (r2 === 'vai') { await fala(d, 'Boa! Vou te levar até lá.'); await espera(500); await guardar(d); return irAoTeste(q.teste); }
        if (r2 === 'nao') { await fala(d, 'Combinado. Se precisar, estou aqui no canto.'); await espera(900); }
        return guardar(d);
      }
      await fala(d, 'Parabéns! Se precisar, estou aqui no canto.'); await espera(900); return guardar(d);
    }
    await fala(d, 'Posso te explicar novamente de outra forma?');
    const r3 = await escolha(d, [['sim', 'Sim, explica'], ['nao', 'Não']]);
    if (r3 === 'sim' && q.outra) { await fala(d, 'Vamos lá! Preparei um jeito mais simples.'); await espera(500); await guardar(d); return mostrarOutra(q.outra); }
    if (r3 === 'nao') { await fala(d, 'Tudo bem. Se quiser, me chame aqui no canto.'); await espera(900); }
    return guardar(d);
  }
  function mostrarOutra(sec) {
    sec.hidden = false; sec.classList.add('cx-brilho');
    sec.scrollIntoView({ block: 'start', behavior: calmo() ? 'auto' : 'smooth' });
    setTimeout(() => { try { sec.focus({ preventScroll: true }); } catch (e) { /* sem foco */ } }, 400);
    setTimeout(() => sec.classList.remove('cx-brilho'), 2600);
  }
  function irAoTeste(sec) {
    sec.classList.add('cx-brilho'); sec.scrollIntoView({ block: 'center', behavior: calmo() ? 'auto' : 'smooth' });
    setTimeout(() => { const i = sec.querySelector('input'); if (i) try { i.focus({ preventScroll: true }); } catch (e) { /* sem foco */ } }, 500);
    setTimeout(() => sec.classList.remove('cx-brilho'), 2600);
  }
})();
