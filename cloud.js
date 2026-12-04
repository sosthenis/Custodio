/* Custodio · cloud.js — login Google, acesso aprovado pelo administrador e sincronização com o Firestore.
   Os dados continuam guardados primeiro no aparelho (runtime.js); a nuvem é cópia e ponte com a turma. */
(function () {
  'use strict';
  const CFG = window.CUSTODIO_CLOUD || {}, FB = window.FB, CUR = window.CUR, CU = window.CU;
  const PRIV = ['progresso', 'artigo', 'prefs', 'importados'];
  const S = { status: 'off', user: null, member: false, admin: false, pedidoEm: null, pend: [], membros: [], turmaN: 0, enviando: 0, ultima: null, erro: null, on: false, podeEnviar: true };
  let unsubAuth = [], unsubSync = [], auth = null, db = null;
  const esc = (s) => CU.esc(s);
  const iso = () => new Date().toISOString();
  const nome = () => (S.user && (S.user.displayName || (S.user.email || '').split('@')[0])) || '';
  // CFG.admins traz o e-mail do administrador como resumo SHA-256 ("sha256:…"), para o endereço não ficar em texto no código público
  const sha256 = async (t) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((x) => x.toString(16).padStart(2, '0')).join('');
  async function isAdminEmail(e) {
    if (!e) return false; const em = String(e).trim().toLowerCase(); let h = '';
    try { h = 'sha256:' + (await sha256(em)); } catch (err) { /* sem crypto.subtle */ }
    return (CFG.admins || []).some((x) => { x = String(x).toLowerCase(); return x === em || (h && x === h); });
  }
  const mine = (data) => !data.autorUid || (S.user && data.autorUid === S.user.uid);

  window.CUC = { state: S, uid: () => (S.user ? S.user.uid : null), isMember: () => S.member, isAdmin: () => S.admin, nome: () => nome(), token: async () => null };
  CU.podeExcluir = (r) => !r.autorUid || (S.user && r.autorUid === S.user.uid) || S.admin;

  const T = () => `custodio/${CFG.turma}`;
  const P = {
    membro: (u) => `${T()}/membros/${u}`, membros: () => `${T()}/membros`, pedido: (u) => `${T()}/pedidos/${u}`, pedidos: () => `${T()}/pedidos`,
    sol: (id) => `${T()}/solucoes/${id}`, sols: () => `${T()}/solucoes`, priv: (u) => `${T()}/usuarios/${u}/docs`, privDoc: (u, k) => `${T()}/usuarios/${u}/docs/${k}`,
  };
  const ERR = { 'permission-denied': 'o Firebase recusou o acesso (regras de segurança).', unavailable: 'sem conexão com o Firebase agora; tento de novo sozinho.', 'auth/popup-blocked': 'o navegador bloqueou a janela de login. Permita pop-ups para este site e tente de novo.', 'auth/unauthorized-domain': 'este endereço ainda não está autorizado no Firebase (Authorized domains).', 'auth/operation-not-allowed': 'o login com Google não está ativado no Firebase.', 'auth/network-request-failed': 'sem internet para entrar agora.' };
  function setErr(e) { const c = e && (e.code || '').replace(/^firestore\//, ''); S.erro = ERR[c] || ERR[e && e.code] || (e && e.message) || String(e); console.warn('[Custodio] nuvem:', e); draw(); }
  const subs = []; CUC.onChange = (f) => subs.push(f);
  const draw = () => { try { dash.draw('turma'); dash.draw('avatar'); } catch (e) { /* sem cartão */ } subs.forEach((f) => { try { f(S); } catch (e) { console.error(e); } }); };

  // ---------- partida
  if (!CFG.firebase || !CFG.firebase.apiKey || !CFG.turma) { S.status = 'desativada'; dash.draw('turma', render); return; }
  if (!FB) { S.status = 'indisponivel'; dash.draw('turma', render); return; }
  try {
    const app = FB.initializeApp(CFG.firebase, 'custodio'); auth = FB.getAuth(app); db = FB.getFirestore(app);
  } catch (e) { S.status = 'indisponivel'; S.erro = String(e.message || e); dash.draw('turma', render); return; }
  dash.draw('turma', render);
  CUC.token = async () => (auth && auth.currentUser ? auth.currentUser.getIdToken() : null);
  CUC.db = () => db; CUC.path = P;
  FB.getRedirectResult(auth).catch((e) => { if (e && e.code !== 'auth/no-auth-event') setErr(e); });
  window.addEventListener('online', () => { draw(); setTimeout(flush, 1500); }); window.addEventListener('offline', draw);
  setInterval(() => { if (navigator.onLine !== false) flush(); }, 60000);

  FB.onAuthStateChanged(auth, (u) => { aoEntrar(u); });
  async function aoEntrar(u) {
    stopSync(); unsubAuth.forEach((f) => f()); unsubAuth = [];
    S.user = u && !u.isAnonymous ? u : null; S.member = false; S.admin = false; S.pend = []; S.membros = []; S.erro = null; S.pedidoEm = null;
    if (!S.user) { S.status = 'off'; draw(); return; }
    if (!S.user.emailVerified) { S.status = 'verificar'; draw(); return; } // conta por e-mail e senha: só depois de confirmar o e-mail
    S.admin = (await isAdminEmail(S.user.email)) && S.user.emailVerified !== false; S.status = 'checando';
    if (!auth.currentUser || auth.currentUser.uid !== u.uid) return; // trocou de conta enquanto conferia
    try { const dono = localStorage.getItem('custodio-dono'); if (!dono) localStorage.setItem('custodio-dono', S.user.uid); S.podeEnviar = !dono || dono === S.user.uid; } catch (e) { S.podeEnviar = true; }
    draw();
    if (S.admin) { try { await FB.setDoc(FB.doc(db, P.membro(S.user.uid)), { nome: nome(), email: S.user.email, aprovadoEm: iso(), aprovadoPor: S.user.email, admin: true }, { merge: true }); } catch (e) { setErr(e); } watchAdmin(); }
    unsubAuth.push(FB.onSnapshot(FB.doc(db, P.membro(S.user.uid)), (snap) => {
      const was = S.member; S.member = snap.exists() || S.admin; S.papel = snap.exists() && snap.data() ? snap.data().papel || '' : ''; S.professor = S.papel === 'professor';
      if (S.member && !was) { S.pedidoEm = null; startSync(); } if (!S.member && was) stopSync();
      if (!S.member) pedir();
      S.status = S.member ? 'sync' : 'pendente'; draw();
    }, (e) => { if (S.admin) { S.member = true; S.status = 'sync'; startSync(); } else { S.status = 'pendente'; pedir(); } setErr(e); }));
  }
  const MSG = { 'auth/invalid-credential': 'e-mail ou senha incorretos.', 'auth/wrong-password': 'e-mail ou senha incorretos.', 'auth/user-not-found': 'não há conta com este e-mail. Use Criar conta.', 'auth/invalid-email': 'e-mail inválido.', 'auth/email-already-in-use': 'já existe conta com este e-mail. Use Entrar.', 'auth/weak-password': 'senha fraca: use pelo menos 6 caracteres.', 'auth/missing-password': 'digite a senha.', 'auth/too-many-requests': 'muitas tentativas. Espere alguns minutos e tente de novo.', 'auth/operation-not-allowed': 'esse tipo de login ainda não está ativado no Firebase.', 'auth/network-request-failed': 'sem internet para entrar agora.', 'auth/popup-blocked': ERR['auth/popup-blocked'], 'auth/unauthorized-domain': ERR['auth/unauthorized-domain'] };
  const msgAuth = (e) => MSG[e && e.code] || (e && e.message) || String(e);
  const tenta = async (fn) => { try { await fn(); return { ok: true }; } catch (e) { return { ok: false, msg: msgAuth(e) }; } };
  CUC.disponivel = () => true;
  CUC.entrarSenha = (email, senha) => tenta(() => FB.signInWithEmailAndPassword(auth, String(email).trim(), senha));
  CUC.criarConta = (nm, email, senha) => tenta(async () => {
    const r = await FB.createUserWithEmailAndPassword(auth, String(email).trim(), senha);
    if (nm && String(nm).trim()) { try { await FB.updateProfile(r.user, { displayName: String(nm).trim() }); } catch (e) { /* nome fica para depois */ } }
    await FB.sendEmailVerification(r.user); S.verifEm = iso(); await aoEntrar(r.user);
  });
  CUC.recuperarSenha = (email) => tenta(() => FB.sendPasswordResetEmail(auth, String(email).trim()));
  CUC.reenviar = () => tenta(async () => { await FB.sendEmailVerification(auth.currentUser); S.verifEm = iso(); draw(); });
  CUC.jaConfirmei = async () => {
    const u = auth.currentUser; if (!u) return { ok: false, msg: 'entre de novo na sua conta.' };
    const r = await tenta(async () => { await u.reload(); await u.getIdToken(true); }); if (!r.ok) return r;
    if (!auth.currentUser.emailVerified) return { ok: false, msg: 'o e-mail ainda não aparece como confirmado. Abra o link que enviamos e tente de novo.' };
    await aoEntrar(auth.currentUser); return { ok: true };
  };

  async function pedir() {
    if (!S.user || S.pedidoEm) return;
    try {
      const ref = FB.doc(db, P.pedido(S.user.uid)); const sn = await FB.getDoc(ref);
      if (sn.exists()) { S.pedidoEm = sn.data().em || iso(); } else { S.pedidoEm = iso(); await FB.setDoc(ref, { nome: nome(), email: S.user.email, em: S.pedidoEm }); }
    } catch (e) { S.pedidoEm = null; setErr(e); }
    draw();
  }

  // ---------- administrador
  function watchAdmin() {
    unsubAuth.push(FB.onSnapshot(FB.collection(db, P.pedidos()), (snap) => { const xs = []; snap.forEach((d) => xs.push(Object.assign({ uid: d.id }, d.data()))); S.pend = xs.sort((a, b) => String(a.em).localeCompare(String(b.em))); if (window.CUN) S.pend.forEach((p) => CUN.add({ id: 'pedido:' + p.uid, tipo: 'pedido', titulo: 'Pedido de acesso: ' + (p.nome || p.email), texto: p.email || '', tab: 'inicio', ancora: 'turma' })); draw(); }, setErr));
    unsubAuth.push(FB.onSnapshot(FB.collection(db, P.membros()), (snap) => { const xs = []; snap.forEach((d) => xs.push(Object.assign({ uid: d.id }, d.data()))); S.membros = xs.sort((a, b) => String(a.nome).localeCompare(String(b.nome))); draw(); }, setErr));
  }
  CUC.aprovar = async (uid) => { const p = S.pend.find((x) => x.uid === uid); if (!p) return; try { await FB.setDoc(FB.doc(db, P.membro(uid)), { nome: p.nome || '', email: p.email || '', aprovadoEm: iso(), aprovadoPor: S.user.email }); await FB.deleteDoc(FB.doc(db, P.pedido(uid))); CU.say(`${p.nome || p.email} aprovado(a).`, 'ok'); } catch (e) { setErr(e); } };
  CUC.recusar = async (uid) => { try { await FB.deleteDoc(FB.doc(db, P.pedido(uid))); } catch (e) { setErr(e); } };
  CUC.remover = async (uid) => { try { await FB.deleteDoc(FB.doc(db, P.membro(uid))); } catch (e) { setErr(e); } };
  CUC.papel = async (uid) => { const m = S.membros.find((x) => x.uid === uid); if (!m) return; try { await FB.setDoc(FB.doc(db, P.membro(uid)), { papel: m.papel === 'professor' ? '' : 'professor' }, { merge: true }); CU.say(m.papel === 'professor' ? `${m.nome || m.email} deixou de ser professor(a).` : `${m.nome || m.email} agora é professor(a): pode publicar no mural e responder dúvidas.`, 'ok'); } catch (e) { setErr(e); } };
  CUC.entrar = async () => {
    const prov = new FB.GoogleAuthProvider(); try { prov.setCustomParameters({ prompt: 'select_account' }); } catch (e) { /* opcional */ }
    S.erro = null; draw();
    try { await FB.signInWithPopup(auth, prov); return { ok: true }; } catch (e) {
      if (e && (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment')) { try { await FB.signInWithRedirect(auth, prov); return { ok: true }; } catch (e2) { setErr(e2); return { ok: false, msg: msgAuth(e2) }; } }
      if (e && (e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request')) return { ok: false, msg: '' };
      setErr(e); return { ok: false, msg: msgAuth(e) };
    }
  };
  CUC.sair = async () => { try { await FB.signOut(auth); } catch (e) { setErr(e); } };

  // ---------- sincronização
  const inflight = new Set();
  function startSync() {
    if (S.on || !S.user) return; S.on = true; const uid = S.user.uid;
    unsubSync.push(FB.onSnapshot(FB.collection(db, P.sols()), (snap) => { applyShared(snap).catch(setErr); }, setErr));
    unsubSync.push(FB.onSnapshot(FB.collection(db, P.priv(uid)), (snap) => { applyPriv(snap).catch(setErr); }, setErr));
  }
  // reenvia o que ficou pendente (gravado sem internet ou que falhou)
  function flush() {
    if (!S.on || !S.user || !S.podeEnviar) return;
    CUR.allRecs().forEach((l) => { if (l.sy) return; if (l.ds === 'solucoes') { if (mine(l.data) && !l.data.enviadoPor) pushShared(l); } else if (PRIV.includes(l.ds)) pushPriv(l); });
  }
  CUC.flush = flush;
  function stopSync() { unsubSync.forEach((f) => f()); unsubSync = []; S.on = false; }
  const track = async (key, fn) => { if (inflight.has(key)) return; inflight.add(key); S.enviando++; draw(); try { await fn(); S.ultima = new Date(); S.erro = null; } catch (e) { setErr(e); } finally { inflight.delete(key); S.enviando--; draw(); } };

  const remotos = new Set(); // ids que já existem na turma (para saber o que é solução nova)
  function avisarNovas(remote) {
    if (!window.CUN || !S.user) return;
    const k = 'custodio-sol-visto-' + S.user.uid; let base = 0; try { base = +localStorage.getItem(k) || 0; } catch (e) { /* */ }
    let max = base;
    for (const [id, d] of remote) {
      const t = d._t || 0; if (t > max) max = t;
      if (base && t > base && d.autorUid && d.autorUid !== S.user.uid) CUN.add({ id: 'sol:' + id, tipo: 'solucao', titulo: (d.autorNome || 'Um colega') + ' compartilhou uma solução', texto: d.titulo || '', tab: 'solucoes' });
    }
    try { localStorage.setItem(k, String(max || Date.now())); } catch (e) { /* */ }
  }
  async function applyShared(snap) {
    const cache = !!(snap.metadata && snap.metadata.fromCache); // sem servidor: só aplica o que veio, não apaga nem reenvia
    const remote = new Map(); snap.forEach((d) => remote.set(d.id, d.data())); if (!cache) { S.turmaN = remote.size; remotos.clear(); remote.forEach((v, id) => remotos.add(id)); avisarNovas(remote); }
    const locals = CUR.allRecs().filter((r) => r.ds === 'solucoes');
    for (const [id, d] of remote) {
      const t = d._t || 0; const data = Object.assign({}, d); delete data._t; const l = locals.find((r) => r.id === id); const path = CUR.PATH.solucoes + id;
      if (!l) await CUR.putDoc(path, data, { remote: true, t });
      else if (l.t < t) await CUR.putDoc(path, data, { remote: true, t });
      else if (l.t > t && !l.sy && mine(l.data)) pushShared(l);
      else if (!l.sy) await CUR.markSynced(path, l.t);
    }
    if (!cache) for (const l of locals) {
      if (remote.has(l.id)) continue;
      if (l.sy) { await CUR.delDoc(l.path, { remote: true }); continue; } // apagada em outro aparelho ou pelo administrador
      if (S.podeEnviar && !l.data.enviadoPor && mine(l.data)) pushShared(l); // ainda não enviada: compartilhamento automático
    }
    draw();
  }
  function pushShared(l) {
    return track('s:' + l.id, async () => {
      const data = Object.assign({}, l.data, { autorUid: S.user.uid, autorNome: l.data.autorNome || nome() });
      const nova = !remotos.has(l.id);
      await FB.setDoc(FB.doc(db, P.sol(l.id)), Object.assign({}, data, { _t: l.t })); remotos.add(l.id);
      if (nova && window.CUA) CUA.evento('solucao', data.titulo || '', data.autorNome || nome());
      await CUR.putDoc(l.path, data, { remote: true, t: l.t });
    });
  }
  async function applyPriv(snap) {
    const cache = !!(snap.metadata && snap.metadata.fromCache);
    const remote = new Map(); snap.forEach((d) => { const v = d.data(); if (v && v.ds && v.id != null) remote.set(v.ds + '__' + v.id, v); });
    const lmap = new Map(CUR.allRecs().filter((r) => PRIV.includes(r.ds)).map((r) => [r.ds + '__' + r.id, r]));
    for (const [k, v] of remote) {
      if (!PRIV.includes(v.ds)) continue; const l = lmap.get(k), path = CUR.PATH[v.ds] + v.id;
      if (v.deleted) { if (l && l.t <= v.t) await CUR.delDoc(path, { remote: true }); continue; }
      if (!l || l.t < v.t) await CUR.putDoc(path, v.data || {}, { remote: true, t: v.t });
      else if (l.t > v.t) pushPriv(l);
      else if (!l.sy) await CUR.markSynced(path, l.t);
    }
    if (S.podeEnviar && !cache) for (const [k, l] of lmap) if (!remote.has(k)) pushPriv(l);
  }
  function pushPriv(l) {
    return track('p:' + l.ds + l.id, async () => {
      await FB.setDoc(FB.doc(db, P.privDoc(S.user.uid, l.ds + '__' + l.id)), { ds: l.ds, id: l.id, data: l.data, t: l.t });
      await CUR.markSynced(l.path, l.t);
    });
  }

  // ganchos: o que muda no aparelho vai para a nuvem
  CUR.hooks.beforePut = (ds, id, data) => (ds === 'solucoes' && S.member && S.user && !data.autorUid && !data.enviadoPor ? Object.assign({}, data, { autorUid: S.user.uid, autorNome: nome() }) : data);
  CUR.hooks.afterPut = (rec) => { if (!S.on) return; if (rec.ds === 'solucoes') { if (mine(rec.data) && !rec.data.enviadoPor) pushShared(rec); } else if (PRIV.includes(rec.ds)) pushPriv(rec); };
  CUR.hooks.afterDel = (rec) => {
    if (!S.on) return;
    if (rec.ds === 'solucoes') { if (rec.sy && (mine(rec.data) || S.admin)) track('d:' + rec.id, () => FB.deleteDoc(FB.doc(db, P.sol(rec.id)))); }
    else if (PRIV.includes(rec.ds)) track('dp:' + rec.ds + rec.id, () => FB.setDoc(FB.doc(db, P.privDoc(S.user.uid, rec.ds + '__' + rec.id)), { ds: rec.ds, id: rec.id, deleted: true, t: Date.now() }));
  };

  // ---------- cartão "Turma e sincronização"
  function render(el) {
    const on = navigator.onLine !== false; let h = '';
    if (S.status === 'desativada') h = '<p>A conta da turma ainda não foi ativada. Por enquanto o Custodio funciona só com os dados deste aparelho. Para levar suas soluções a um colega, use <b>Importar e exportar → Pacote de soluções</b>.</p>';
    else if (S.status === 'indisponivel') h = `<p>A sincronização com a turma não está disponível agora${S.erro ? ' (' + esc(S.erro) + ')' : ''}. O Custodio funciona normalmente, com os dados guardados neste aparelho.</p>`;
    else if (!S.user) h = `<p>Entre com e-mail e senha ou com a conta Google para <b>compartilhar suas soluções com a turma automaticamente</b>, ver as soluções dos colegas e <b>sincronizar</b> progresso, rascunho do artigo e documentos entre celular e computador. O acesso é aprovado pelo administrador da turma.</p><div class="cu-row"><button type="button" class="cu-btn" data-c="entrar">Entrar ou criar conta</button><span class="cu-foot">Sem entrar, tudo continua funcionando só neste aparelho.</span></div>`;
    else {
      const quem = `${esc(S.user.displayName || '')}${S.user.email ? ' (' + esc(S.user.email) + ')' : ''}`;
      if (S.status === 'verificar') h = `<p>Conta criada para ${quem}. <b>Confirme seu e-mail:</b> enviamos um link${S.verifEm ? ' em ' + esc(CU.when(S.verifEm)) : ''}. Depois de abrir o link, clique em "Já confirmei". Até lá, tudo fica neste aparelho.</p><div class="cu-row" style="margin-bottom:8px"><button type="button" class="cu-btn cu-sm" data-c="ja">Já confirmei</button><button type="button" class="cu-btn cu-ghost cu-sm" data-c="reenviar">Reenviar e-mail</button></div>`;
      else if (S.status === 'checando') h = `<p>Conectado como ${quem}. Verificando seu acesso…</p>`;
      else if (S.status === 'pendente') h = `<p>Conectado como ${quem}. <b>Pedido de acesso enviado</b>${S.pedidoEm ? ' em ' + esc(CU.when(S.pedidoEm)) : ''}. Assim que o administrador aprovar, suas soluções passam a ser compartilhadas com a turma e seus dados sincronizam sozinhos. Até lá, tudo fica neste aparelho.</p>`;
      else h = `<p>Conectado como ${quem}${S.admin ? ' · <b>administrador</b>' : ''}. Soluções da turma na nuvem: <b>${S.turmaN}</b>. ${!on ? '<b>Sem internet:</b> o que você fizer fica aqui e é enviado quando a conexão voltar.' : S.enviando ? `Enviando ${S.enviando}…` : 'Sincronização em dia' + (S.ultima ? ' (último envio ' + esc(S.ultima.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })) + ')' : '') + '.'}</p>`;
      if (!S.podeEnviar) h += '<p class="cu-foot">Este aparelho foi usado antes por outra conta: os dados que já estavam aqui não são enviados para esta conta.</p>';
      h += '<div class="cu-row"><button type="button" class="cu-btn cu-ghost cu-sm" data-c="sair">Sair da conta</button><span class="cu-foot">Suas soluções salvas vão para a turma com o seu nome. Progresso, artigo e documentos importados ficam só para você, a menos que você toque em Compartilhar com a turma.</span></div>';
      if (S.admin) {
        h += `<h3 class="cu-h3" style="margin-top:14px">Pedidos de acesso (${S.pend.length})</h3>` + (S.pend.length ? `<div class="cu-tblw"><table class="cu-table"><thead><tr><th>Nome</th><th>E-mail</th><th>Pedido em</th><th></th></tr></thead><tbody>${S.pend.map((p) => `<tr><td>${esc(p.nome)}</td><td>${esc(p.email)}</td><td>${esc(CU.when(p.em))}</td><td><span class="cu-row"><button type="button" class="cu-btn cu-sm" data-c="aprovar" data-u="${esc(p.uid)}">Aprovar</button><button type="button" class="cu-btn cu-ghost cu-sm" data-c="recusar" data-u="${esc(p.uid)}">Recusar</button></span></td></tr>`).join('')}</tbody></table></div>` : '<p class="cu-foot">Nenhum pedido esperando.</p>');
        h += `<details style="margin-top:10px"><summary class="cu-foot">Membros aprovados (${S.membros.length})</summary><div class="cu-tblw"><table class="cu-table"><thead><tr><th>Nome</th><th>E-mail</th><th>Aprovado em</th><th>Papel</th><th></th></tr></thead><tbody>${S.membros.map((m) => `<tr><td>${esc(m.nome)}</td><td>${esc(m.email)}</td><td>${esc(CU.when(m.aprovadoEm))}</td><td>${m.uid === S.user.uid ? 'administrador' : `<button type="button" class="cu-btn cu-ghost cu-sm" data-c="papel" data-u="${esc(m.uid)}">${m.papel === 'professor' ? 'Professor(a) ✓' : 'Marcar como professor(a)'}</button>`}</td><td>${m.uid === S.user.uid ? '<span class="cu-foot">você</span>' : `<button type="button" class="cu-btn cu-danger cu-sm" data-c="remover" data-u="${esc(m.uid)}">Remover</button>`}</td></tr>`).join('')}</tbody></table></div><p class="cu-foot">Professores publicam no mural e respondem o tira-dúvidas. Peça a eles que criem a conta no Custodio; depois de aprovar, marque aqui.</p></details>`;
      }
    }
    if (S.erro) h += `<p class="cu-foot" style="color:var(--cg-bad)">Atenção: ${esc(S.erro)}</p>`;
    el.innerHTML = h;
    el.querySelectorAll('[data-c]').forEach((b) => (b.onclick = async () => {
      const c = b.dataset.c, u = b.dataset.u;
      if (c === 'remover' && b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Confirmar'; return; }
      if (c === 'entrar' && window.CUW) { CUW.abrir('conta'); return; }
      b.disabled = true; const r = await (c === 'entrar' ? CUC.entrar() : c === 'sair' ? CUC.sair() : c === 'ja' ? CUC.jaConfirmei() : c === 'reenviar' ? CUC.reenviar() : c === 'aprovar' ? CUC.aprovar(u) : c === 'recusar' ? CUC.recusar(u) : c === 'papel' ? CUC.papel(u) : CUC.remover(u)); b.disabled = false;
      if (r && r.ok === false && r.msg) CU.say(r.msg, 'bad'); else if (c === 'reenviar' && r && r.ok) CU.say('E-mail de confirmação reenviado.', 'ok');
    }));
  }
})();
