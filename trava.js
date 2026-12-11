/* Custodio · trava.js — "Custodio fechado": enquanto CUSTODIO_CLOUD.fechado for true, o app só abre para o administrador.
   A tela de bloqueio (#cx-trava) já vem no index.html, para nada aparecer antes da verificação; se este arquivo falhar, o app fica fechado.
   Limite: é uma tranca de interface. Os arquivos do site (PDFs, JSON) continuam acessíveis por link direto e o repositório é público.
   Para reabrir para a turma: fechado: false em cloud-config.js. */
(function () {
  'use strict';
  const CFG = window.CUSTODIO_CLOUD || {}, el = document.getElementById('cx-trava');
  if (!el) return;
  const abrir = () => { el.remove(); document.documentElement.classList.remove('cx-trancado'); };
  if (!CFG.fechado) { abrir(); return; }
  const msg = el.querySelector('[data-trava-msg]'), form = el.querySelector('form'), g = el.querySelector('[data-trava-google]');
  const C = window.CUC;
  const pinta = (s) => {
    if (!s) return;
    if (s.user && s.admin) { abrir(); return; }
    if (s.status === 'desativada' || s.status === 'indisponivel') msg.textContent = 'Não consegui verificar a conta agora. Verifique a internet e recarregue a página.';
    else if (s.user && s.status === 'checando') msg.textContent = 'Verificando a conta…';
    else if (s.user && s.status === 'verificar') msg.textContent = 'Confirme o seu e-mail antes de entrar.';
    else if (s.user) msg.textContent = 'Esta conta não tem acesso no momento.';
    else msg.textContent = '';
  };
  if (!C) { msg.textContent = 'A conta não está disponível neste aparelho agora.'; return; }
  C.onChange(pinta); pinta(C.state);
  if (g) g.onclick = async () => { g.disabled = true; const r = await C.entrar(); g.disabled = false; if (r && !r.ok && r.msg) msg.textContent = r.msg; };
  if (form) form.onsubmit = async (e) => {
    e.preventDefault(); const b = form.querySelector('button'); b.disabled = true;
    const r = C.entrarSenha ? await C.entrarSenha(form.email.value, form.senha.value) : null; b.disabled = false;
    if (r && r.ok === false && r.msg) msg.textContent = r.msg;
  };
})();
