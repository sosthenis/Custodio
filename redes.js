/* Custodio · redes.js — atalhos para os aplicativos da própria pessoa (WhatsApp, Instagram, X e Investing.com), no menu de baixo
   do celular e no canto do computador. Cada link abre a conta de quem está usando, fora do Custodio; o Custodio fica aberto por trás.
   WhatsApp: no celular, a pessoa escolhe a cada toque entre WhatsApp e WhatsApp Business.
   · Android: intent do Chrome com o pacote de cada aplicativo (com.whatsapp e com.whatsapp.w4b), que abre a tela de nova conversa;
     sem o aplicativo instalado, o próprio Chrome leva à Play Store.
   · iPhone: esquemas whatsapp-consumer:// (WhatsApp) e whatsapp-smb:// (Business). Não são documentados pelo WhatsApp: foram
     encontrados em fontes de terceiros (um aplicativo lançador da App Store e notas de desenvolvedor). Se o iPhone não abrir o
     aplicativo em 2 segundos, o menu oferece o endereço oficial whatsapp://app e a página da App Store.
   · Computador: WhatsApp Web, que serve às duas contas. */
(function () {
  'use strict';
  const CU = window.CU || {}, esc = CU.esc || ((s) => String(s));
  const ua = navigator.userAgent || '';
  const android = /Android/i.test(ua), ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const play = (p) => encodeURIComponent('https://play.google.com/store/apps/details?id=' + p);
  const intent = (p) => `intent://send/#Intent;scheme=whatsapp;package=${p};S.browser_fallback_url=${play(p)};end`;
  const OPCOES = android
    ? [{ nome: 'WhatsApp', url: intent('com.whatsapp') }, { nome: 'WhatsApp Business', url: intent('com.whatsapp.w4b') }]
    : [{ nome: 'WhatsApp', url: 'whatsapp-consumer://', oficial: 'whatsapp://app', loja: 'https://apps.apple.com/app/id310633997' },
       { nome: 'WhatsApp Business', url: 'whatsapp-smb://', loja: 'https://apps.apple.com/app/id1386412985' }];

  let menu = null, espera = null;
  const saiu = () => { if (espera) { clearTimeout(espera); espera = null; } fechar(); };
  function fechar() {
    if (!menu) return; menu.remove(); menu = null; if (espera) { clearTimeout(espera); espera = null; }
    document.removeEventListener('click', fora, true); document.removeEventListener('keydown', tecla, true);
  }
  function fora(e) { if (menu && !menu.contains(e.target)) fechar(); }
  function tecla(e) { if (e.key === 'Escape') { e.preventDefault(); fechar(); } }
  // iPhone: se a página continuar visível, o aplicativo não abriu
  function vigiar(op) {
    if (!ios) { setTimeout(fechar, 50); return; }
    if (espera) clearTimeout(espera);
    espera = setTimeout(() => {
      espera = null; if (!menu || document.visibilityState !== 'visible') return;
      const box = menu.querySelector('.cx-wa-aviso');
      box.hidden = false;
      box.innerHTML = `<p>O iPhone não abriu o <b>${esc(op.nome)}</b>. Ele está instalado?</p>`
        + (op.oficial ? `<a class="cx-wa-op2" href="${op.oficial}">Tentar pelo endereço oficial</a>` : '')
        + `<a class="cx-wa-op2" href="${op.loja}" target="_blank" rel="noopener">Ver na App Store</a>`;
    }, 2000);
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saiu(); });
  window.addEventListener('pagehide', saiu);

  function escolher(a) {
    if (menu) { fechar(); return; }
    menu = document.createElement('div'); menu.className = 'cx-wa-menu'; menu.setAttribute('role', 'dialog'); menu.setAttribute('aria-label', 'Abrir qual WhatsApp?');
    menu.innerHTML = '<b>Abrir qual WhatsApp?</b>' + OPCOES.map((o, i) => `<a class="cx-wa-op" data-i="${i}" href="${o.url}">${esc(o.nome)}</a>`).join('')
      + '<div class="cx-wa-aviso" hidden aria-live="polite"></div><button type="button" class="cx-wa-x">Cancelar</button>';
    (document.querySelector('.cu-app') || document.body).appendChild(menu);
    const r = a.getBoundingClientRect(), w = menu.offsetWidth;
    menu.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
    menu.style.bottom = (window.innerHeight - r.top + 8) + 'px';
    menu.querySelectorAll('.cx-wa-op').forEach((o) => o.addEventListener('click', () => { const box = menu.querySelector('.cx-wa-aviso'); box.hidden = true; vigiar(OPCOES[+o.dataset.i]); }));
    menu.querySelector('.cx-wa-x').addEventListener('click', fechar);
    setTimeout(() => { document.addEventListener('click', fora, true); document.addEventListener('keydown', tecla, true); }, 0);
    const o1 = menu.querySelector('.cx-wa-op'); if (o1) o1.focus();
  }

  if (!android && !ios) return; // computador: fica o WhatsApp Web do HTML
  document.querySelectorAll('.cx-rede[data-rede="whatsapp"]').forEach((a) => {
    a.href = OPCOES[0].url; a.removeAttribute('target'); a.setAttribute('aria-haspopup', 'dialog');
    a.setAttribute('aria-label', 'Abrir o seu WhatsApp ou WhatsApp Business (abre fora do Custodio)');
    a.addEventListener('click', (e) => { e.preventDefault(); escolher(a); });
  });
})();
