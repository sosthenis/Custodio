/* Custodio · redes.js — atalhos para os aplicativos da própria pessoa (WhatsApp, Instagram, X e Investing.com), no menu de baixo
   do celular e no topo do computador. Cada link abre a conta de quem está usando, fora do Custodio; o Custodio fica aberto por trás.
   No celular, o WhatsApp abre direto no aplicativo (whatsapp://); no computador, no WhatsApp Web. */
(function () {
  'use strict';
  const celular = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.userAgentData && navigator.userAgentData.mobile);
  if (celular) document.querySelectorAll('.cx-rede[data-rede="whatsapp"]').forEach((a) => { a.href = 'whatsapp://'; a.removeAttribute('target'); });
})();
