/* Custodio · redes.js — atalhos para os aplicativos da própria pessoa (WhatsApp, Instagram, X e Investing.com), no menu de baixo
   do celular e no canto do computador. Cada link abre a conta de quem está usando, fora do Custodio; o Custodio fica aberto por trás.
   WhatsApp:
   · Android: ao tocar, a pessoa escolhe WhatsApp ou WhatsApp Business. O link é um intent do Chrome com o pacote de cada aplicativo
     (com.whatsapp e com.whatsapp.w4b) e abre a tela de nova conversa; se o aplicativo não estiver instalado, vai para a Play Store.
   · iPhone: whatsapp://app (esquema documentado pelo WhatsApp). O iOS não deixa escolher entre os dois aplicativos por link,
     e o WhatsApp não documenta um endereço próprio do Business; abre o aplicativo que o iPhone associar.
   · Computador: WhatsApp Web, que serve às duas contas. */
(function () {
  'use strict';
  const ua = navigator.userAgent || '';
  const android = /Android/i.test(ua), ios = /iPhone|iPad|iPod/i.test(ua);
  const loja = (p) => encodeURIComponent('https://play.google.com/store/apps/details?id=' + p);
  const intent = (p) => `intent://send/#Intent;scheme=whatsapp;package=${p};S.browser_fallback_url=${loja(p)};end`;
  const OPCOES = [['WhatsApp', 'com.whatsapp'], ['WhatsApp Business', 'com.whatsapp.w4b']];

  let menu = null;
  function fechar() { if (!menu) return; menu.remove(); menu = null; document.removeEventListener('click', fora, true); document.removeEventListener('keydown', tecla, true); }
  function fora(e) { if (menu && !menu.contains(e.target)) fechar(); }
  function tecla(e) { if (e.key === 'Escape') { e.preventDefault(); fechar(); } }
  function escolher(a) {
    if (menu) { fechar(); return; }
    menu = document.createElement('div'); menu.className = 'cx-wa-menu'; menu.setAttribute('role', 'dialog'); menu.setAttribute('aria-label', 'Abrir qual WhatsApp?');
    menu.innerHTML = '<b>Abrir qual WhatsApp?</b>' + OPCOES.map(([n, p]) => `<a class="cx-wa-op" href="${intent(p)}">${n}</a>`).join('') + '<button type="button" class="cx-wa-x">Cancelar</button>';
    (document.querySelector('.cu-app') || document.body).appendChild(menu);
    const r = a.getBoundingClientRect(), w = menu.offsetWidth;
    menu.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
    menu.style.bottom = (window.innerHeight - r.top + 8) + 'px';
    menu.querySelectorAll('.cx-wa-op').forEach((o) => o.addEventListener('click', () => setTimeout(fechar, 50)));
    menu.querySelector('.cx-wa-x').addEventListener('click', fechar);
    setTimeout(() => { document.addEventListener('click', fora, true); document.addEventListener('keydown', tecla, true); }, 0);
    const o1 = menu.querySelector('.cx-wa-op'); if (o1) o1.focus();
  }

  document.querySelectorAll('.cx-rede[data-rede="whatsapp"]').forEach((a) => {
    if (ios) { a.href = 'whatsapp://app'; a.removeAttribute('target'); return; }
    if (android) {
      a.href = intent('com.whatsapp'); a.removeAttribute('target'); a.setAttribute('aria-haspopup', 'dialog');
      a.setAttribute('aria-label', 'Abrir o seu WhatsApp ou WhatsApp Business (abre fora do Custodio)');
      a.addEventListener('click', (e) => { e.preventDefault(); escolher(a); });
    }
  });
})();
