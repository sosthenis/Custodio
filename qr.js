/* Custodio · qr.js — QR code do app no canto superior direito, em todas as telas.
   Um toque amplia o QR para um colega apontar a câmera, com "Copiar link" e "Compartilhar". */
(function () {
  'use strict';
  const URL_APP = 'https://sosthenis.github.io/Custodio/';
  const btn = document.getElementById('cx-qr'); if (!btn) return;
  const say = (t, tone) => (window.CU && CU.say ? CU.say(t, tone) : null);
  let back = null;
  function abrir() {
    if (!back) {
      back = document.createElement('div'); back.className = 'cx-wiz-back'; back.id = 'cx-qr-modal'; back.hidden = true;
      back.innerHTML = `<div class="cx-wiz cx-qr-box" role="dialog" aria-modal="true" aria-label="QR code do Custodio">
        <div class="cx-wiz-top"><span></span><button type="button" class="cx-x" data-fechar aria-label="Fechar">×</button></div>
        <div class="cx-qr-big" data-qr></div>
        <p class="cx-qr-big-url">sosthenis.github.io/Custodio</p>
        <div class="cx-pills cx-qr-acoes"><button type="button" class="cx-btn" data-copiar>Copiar link</button>${navigator.share ? '<button type="button" class="cx-btn ghost" data-compart>Compartilhar</button>' : ''}</div></div>`;
      const svg = btn.querySelector('svg').cloneNode(true); svg.removeAttribute('class'); back.querySelector('[data-qr]').appendChild(svg);
      (document.querySelector('.cu-app') || document.body).appendChild(back);
      back.addEventListener('click', async (e) => {
        if (e.target === back || e.target.closest('[data-fechar]')) { fechar(); return; }
        if (e.target.closest('[data-copiar]')) {
          try { await navigator.clipboard.writeText(URL_APP); say('Link do Custodio copiado.', 'ok'); }
          catch (er) { window.prompt('Copie o link do Custodio:', URL_APP); }
        }
        if (e.target.closest('[data-compart]')) { try { await navigator.share({ title: 'Custodio · Controle e Gestão de Custos', url: URL_APP }); } catch (er) { /* cancelado */ } }
      });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && back && !back.hidden) fechar(); });
    }
    back.hidden = false; btn.setAttribute('aria-expanded', 'true');
    const x = back.querySelector('[data-fechar]'); if (x) x.focus();
  }
  function fechar() { if (back) back.hidden = true; btn.setAttribute('aria-expanded', 'false'); btn.focus(); }
  btn.addEventListener('click', abrir);
  window.CUQ = { abrir, fechar, url: URL_APP };
})();
