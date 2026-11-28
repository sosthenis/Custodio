/**
 * Custodio · Apps Script da conta do Custodio
 * - registra os acessos de quem entra no app (com login confirmado pelo Firebase)
 * - manda o e-mail de boas-vindas no primeiro acesso de cada pessoa
 * - guarda a inscrição de cada um nos e-mails
 * - recebe as novidades da turma (soluções, avisos dos professores) para o boletim
 * - envia o boletim diário (~6h45) e o resumo de acessos ao administrador (~21h)
 *
 * Instalação (uma vez, logado na conta do Custodio):
 * 1. script.google.com → Novo projeto → cole este arquivo e o appsscript.json.
 * 2. Configurações do projeto → Propriedades do script: FIREBASE_API_KEY, FIREBASE_PROJECT, TURMA, ADMIN_EMAIL, APP_URL (e, se quiser, NOTICIAS_URL).
 * 3. Rode a função setup() e autorize. Ela cria a planilha de registros e os dois horários automáticos.
 * 4. Implantar → Nova implantação → App da Web; Executar como: eu; Quem pode acessar: qualquer pessoa. Copie o endereço /exec para o app.
 */
const PROP = PropertiesService.getScriptProperties();
const FUSO = 'America/Fortaleza';
function cfg() {
  return {
    apiKey: PROP.getProperty('FIREBASE_API_KEY'), projeto: PROP.getProperty('FIREBASE_PROJECT'), turma: PROP.getProperty('TURMA') || 'cgc2026',
    admin: (PROP.getProperty('ADMIN_EMAIL') || '').toLowerCase(), noticias: PROP.getProperty('NOTICIAS_URL') || 'https://raw.githubusercontent.com/sosthenis/Custodio/main/noticias/noticias.json',
    app: PROP.getProperty('APP_URL') || 'https://sosthenis.github.io/Custodio/', planilha: PROP.getProperty('PLANILHA_ID'),
  };
}
const ABAS = {
  acessos: ['quando', 'uid', 'nome', 'email', 'membro', 'aparelho', 'instalado', 'versao'],
  usuarios: ['uid', 'nome', 'email', 'primeiro', 'ultimo', 'acessos', 'receber', 'boasVindas'],
  eventos: ['quando', 'tipo', 'titulo', 'autor', 'uid'],
  boletins: ['data', 'assunto', 'destinatarios', 'html'],
};

function setup() {
  const c = cfg(); let ss;
  if (c.planilha) ss = SpreadsheetApp.openById(c.planilha); else { ss = SpreadsheetApp.create('Custodio – registros'); PROP.setProperty('PLANILHA_ID', ss.getId()); }
  Object.keys(ABAS).forEach((n) => { const sh = ss.getSheetByName(n) || ss.insertSheet(n); if (sh.getLastRow() === 0) sh.appendRow(ABAS[n]); sh.setFrozenRows(1); });
  ss.getSheets().forEach((sh) => { if (!ABAS[sh.getName()] && ss.getSheets().length > 1) ss.deleteSheet(sh); });
  ScriptApp.getProjectTriggers().forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('boletimDiario').timeBased().everyDays(1).atHour(6).nearMinute(45).inTimezone(FUSO).create();
  ScriptApp.newTrigger('resumoDiario').timeBased().everyDays(1).atHour(21).nearMinute(0).inTimezone(FUSO).create();
  Logger.log('Planilha: ' + ss.getUrl());
  return ss.getUrl();
}

// ---------- utilidades
const json = (o) => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
const agora = () => new Date();
const fmt = (d, p) => Utilities.formatDate(new Date(d), FUSO, p || 'dd/MM/yyyy HH:mm');
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
function aba(n) { return SpreadsheetApp.openById(cfg().planilha).getSheetByName(n); }
function linhas(n) {
  const sh = aba(n); const v = sh.getDataRange().getValues(); const h = v.shift();
  return v.map((r, i) => { const o = { _linha: i + 2 }; h.forEach((k, j) => (o[k] = r[j])); return o; });
}

// ---------- login: só aceita token do Firebase válido e com e-mail confirmado
function verificar(token) {
  if (!token) return null; const c = cfg();
  const r = UrlFetchApp.fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + encodeURIComponent(c.apiKey), { method: 'post', contentType: 'application/json', payload: JSON.stringify({ idToken: token }), muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return null;
  const x = (JSON.parse(r.getContentText()).users || [])[0];
  if (!x || !x.emailVerified) return null;
  const email = String(x.email || '').toLowerCase();
  return { uid: x.localId, email, nome: x.displayName || email.split('@')[0], token };
}
function ehMembro(u) {
  const c = cfg();
  const url = 'https://firestore.googleapis.com/v1/projects/' + c.projeto + '/databases/(default)/documents/custodio/' + c.turma + '/membros/' + u.uid;
  const r = UrlFetchApp.fetch(url, { headers: { Authorization: 'Bearer ' + u.token }, muteHttpExceptions: true });
  return r.getResponseCode() === 200;
}

function doPost(e) {
  let out;
  try {
    const b = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const u = verificar(b.token); if (!u) return json({ ok: false, erro: 'login inválido' });
    const cache = CacheService.getScriptCache(); const k = 'q:' + u.uid; const n = Number(cache.get(k) || 0);
    if (n > 60) return json({ ok: false, erro: 'muitas chamadas; tente mais tarde' }); cache.put(k, String(n + 1), 600);
    const admin = u.email === cfg().admin;
    switch (b.acao) {
      case 'acesso': out = acesso(u, b); break;
      case 'inscricao': out = inscricao(u, !!b.receber); break;
      case 'evento': out = (admin || ehMembro(u)) ? evento(u, b) : { ok: false, erro: 'acesso ainda não aprovado' }; break;
      case 'painel': out = admin ? painel() : { ok: false, erro: 'só o administrador' }; break;
      case 'boletim': out = (admin || ehMembro(u)) ? ultimoBoletim() : { ok: false, erro: 'acesso ainda não aprovado' }; break;
      default: out = { ok: false, erro: 'ação desconhecida' };
    }
  } catch (err) { out = { ok: false, erro: String((err && err.message) || err) }; }
  return json(out);
}

// ---------- ações
function acesso(u, b) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const membro = u.email === cfg().admin || ehMembro(u);
    aba('acessos').appendRow([agora(), u.uid, u.nome, u.email, membro ? 'sim' : 'não', String(b.aparelho || '').slice(0, 20), b.instalado ? 'sim' : 'não', String(b.versao || '').slice(0, 20)]);
    const us = linhas('usuarios'); let x = us.find((r) => r.uid === u.uid); const sh = aba('usuarios'); let primeiro = false;
    if (!x) { sh.appendRow([u.uid, u.nome, u.email, agora(), agora(), 1, '', '']); primeiro = true; x = linhas('usuarios').find((r) => r.uid === u.uid); }
    else { sh.getRange(x._linha, 2, 1, 5).setValues([[u.nome, u.email, x.primeiro, agora(), Number(x.acessos || 0) + 1]]); }
    if (!x.boasVindas && MailApp.getRemainingDailyQuota() > 3) {
      MailApp.sendEmail({ to: u.email, subject: 'Bem-vindo ao Custodio, ' + u.nome.split(' ')[0] + '!', htmlBody: emailBoasVindas(u), name: 'Custodio' });
      sh.getRange(x._linha, 8).setValue(agora());
    }
    return { ok: true, primeiro, receber: x.receber === 'sim' ? 'sim' : x.receber === 'não' ? 'nao' : '' };
  } finally { lock.releaseLock(); }
}
function inscricao(u, receber) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    let x = linhas('usuarios').find((r) => r.uid === u.uid); const sh = aba('usuarios');
    if (!x) { sh.appendRow([u.uid, u.nome, u.email, agora(), agora(), 0, receber ? 'sim' : 'não', '']); return { ok: true }; }
    sh.getRange(x._linha, 7).setValue(receber ? 'sim' : 'não'); return { ok: true };
  } finally { lock.releaseLock(); }
}
function evento(u, b) {
  aba('eventos').appendRow([agora(), String(b.tipo || '').slice(0, 20), String(b.titulo || '').slice(0, 160), String(b.autor || u.nome).slice(0, 80), u.uid]);
  return { ok: true };
}
function painel() {
  const ac = linhas('acessos'); const hojeS = fmt(agora(), 'yyyy-MM-dd'); const semana = agora().getTime() - 7 * 864e5;
  const deHoje = ac.filter((a) => fmt(a.quando, 'yyyy-MM-dd') === hojeS); const daSemana = ac.filter((a) => new Date(a.quando).getTime() >= semana);
  const us = linhas('usuarios'); const bs = linhas('boletins'); const ult = bs[bs.length - 1];
  return {
    ok: true, hoje: { acessos: deHoje.length, pessoas: new Set(deHoje.map((a) => a.uid)).size }, semana: { pessoas: new Set(daSemana.map((a) => a.uid)).size },
    usuarios: us.length, inscritos: us.filter((x) => x.receber === 'sim').length, cota: MailApp.getRemainingDailyQuota(),
    ultimos: ac.slice(-30).reverse().map((a) => ({ quando: new Date(a.quando).toISOString(), nome: a.nome, email: a.email, aparelho: a.aparelho, instalado: a.instalado === 'sim', membro: a.membro === 'sim' })),
    boletim: ult ? { data: ult.data, destinatarios: ult.destinatarios } : null,
  };
}
function ultimoBoletim() {
  const bs = linhas('boletins'); const b = bs[bs.length - 1];
  return { ok: true, boletim: b ? { data: String(b.data), assunto: b.assunto, html: b.html } : null };
}

// ---------- boletim diário (~6h45)
function boletimDiario() {
  const c = cfg(); const hoje = fmt(agora(), 'dd/MM/yyyy');
  // notícias do dia: a rotina diária do Claude publica no repositório do app antes das 6h45
  let noticias = '';
  try {
    const r = UrlFetchApp.fetch(c.noticias + '?t=' + Date.now(), { muteHttpExceptions: true });
    if (r.getResponseCode() === 200) {
      const n = JSON.parse(r.getContentText());
      if (n && n.data === fmt(agora(), 'yyyy-MM-dd') && Array.isArray(n.itens) && n.itens.length) {
        noticias = '<ul>' + n.itens.slice(0, 8).map((x) => '<li style="margin-bottom:10px"><b>' + (/^https:\/\//i.test(x.url || '') ? '<a href="' + esc(x.url) + '">' + esc(x.titulo) + '</a>' : esc(x.titulo)) + '</b><br>' + esc(x.resumo || '') +
          (x.custos ? '<br><i>Para custos:</i> ' + esc(x.custos) : '') + '<br><span style="color:#5B6A86;font-size:13px">' + esc(x.fonte || '') + '</span></li>').join('') + '</ul><p style="color:#5B6A86;font-size:13px">Resumos feitos por IA (Claude) a partir das fontes indicadas. Confira na fonte antes de citar.</p>';
      }
    }
  } catch (err) { /* sem notícias hoje */ }
  const desde = agora().getTime() - 864e5;
  const ev = linhas('eventos').filter((r) => new Date(r.quando).getTime() >= desde);
  if (!noticias && !ev.length) return; // nada novo: não incomoda ninguém
  const recado = RECADOS[Number(fmt(agora(), 'D')) % RECADOS.length];
  const assunto = 'Custodio · boletim de ' + hoje;
  const html = montarBoletim(hoje, noticias, ev, recado, c.app);
  const dest = linhas('usuarios').filter((x) => x.receber === 'sim' && x.email).map((x) => x.email);
  const proprio = Session.getEffectiveUser().getEmail(); let enviados = 0;
  for (let i = 0; i < dest.length; i += 40) {
    const lote = dest.slice(i, i + 40); if (MailApp.getRemainingDailyQuota() < lote.length + 3) break;
    MailApp.sendEmail({ to: proprio, bcc: lote.join(','), subject: assunto, htmlBody: html, name: 'Custodio' }); enviados += lote.length;
  }
  aba('boletins').appendRow([hoje, ev.length ? ev.length + ' novidade(s) da turma' + (noticias ? ' e notícias do dia' : '') : 'Notícias de custos e finanças', enviados, html.slice(0, 45000)]);
}

// ---------- resumo de acessos ao administrador (~21h)
function resumoDiario() {
  const c = cfg(); if (!c.admin) return;
  const hojeS = fmt(agora(), 'yyyy-MM-dd');
  const ac = linhas('acessos').filter((a) => fmt(a.quando, 'yyyy-MM-dd') === hojeS);
  const novos = linhas('usuarios').filter((x) => x.primeiro && fmt(x.primeiro, 'yyyy-MM-dd') === hojeS);
  const ev = linhas('eventos').filter((r) => fmt(r.quando, 'yyyy-MM-dd') === hojeS);
  const pessoas = new Set(ac.map((a) => a.uid)).size;
  const linhasAc = ac.map((a) => '<tr><td>' + esc(fmt(a.quando, 'HH:mm')) + '</td><td>' + esc(a.nome) + '</td><td>' + esc(a.email) + '</td><td>' + esc(a.aparelho) + (a.instalado === 'sim' ? ' (app)' : '') + '</td><td>' + esc(a.membro) + '</td></tr>').join('');
  const html = '<div style="font-family:Arial,sans-serif;color:#101B33"><h2 style="color:#1F4FD6">Custodio · acessos de ' + esc(fmt(agora(), 'dd/MM/yyyy')) + '</h2>' +
    '<p><b>' + ac.length + '</b> acesso(s) de <b>' + pessoas + '</b> pessoa(s). Contas novas hoje: <b>' + novos.length + '</b>' + (novos.length ? ' (' + novos.map((x) => esc(x.nome)).join(', ') + ')' : '') + '. Novidades da turma: <b>' + ev.length + '</b>.</p>' +
    (ac.length ? '<table cellpadding="6" style="border-collapse:collapse;font-size:14px"><tr style="background:#E9EEF7"><th align="left">Hora</th><th align="left">Quem</th><th align="left">E-mail</th><th align="left">Aparelho</th><th align="left">Membro</th></tr>' + linhasAc + '</table>' : '<p>Ninguém entrou hoje.</p>') +
    '<p style="color:#5B6A86;font-size:13px">Cota de e-mails restante hoje: ' + MailApp.getRemainingDailyQuota() + '. Painel completo no app (Início → Acessos ao Custodio): ' + esc(c.app) + '</p></div>';
  MailApp.sendEmail({ to: c.admin, subject: 'Custodio · ' + ac.length + ' acesso(s) hoje', htmlBody: html, name: 'Custodio' });
}

// ---------- conteúdo dos e-mails
function emailBoasVindas(u) {
  const c = cfg(); const nome = esc(u.nome.split(' ')[0]);
  return '<div style="font-family:Arial,sans-serif;color:#101B33;max-width:640px">' +
    '<div style="background:#1F4FD6;color:#fff;border-radius:16px;padding:20px"><h1 style="margin:0;font-size:24px">Bem-vindo, ' + nome + '!</h1><p style="margin:8px 0 0;color:#DCE6FF">O Custodio é o app de estudo da turma COGERH 2026.2 em Controle e Gestão de Custos.</p></div>' +
    '<h3>Aqui, compartilhar faz todo mundo ganhar</h3><p>Cada solução que você salva vai para a turma com o seu nome. Numa turma de vinte, cada um ganha dezenove jeitos de olhar o mesmo problema.</p>' +
    '<h3>Por que custos importam na COGERH</h3><p>A tarifa da água bruta paga a operação e a manutenção de reservatórios, canais e adutoras. Saber quanto custa cada m³ entregue, cada estação elevatória e cada processo é o que transforma "cortar gastos" em decisão com número.</p>' +
    '<h3>Leve para o seu setor</h3><ul><li>Custo por m³ entregue em cada sistema</li><li>Energia: kWh por m³ bombeado e o efeito de bombear fora da ponta</li><li>Capacidade ociosa nos processos de apoio (ABC por tempo)</li><li>Cada gerência avaliada pelo que ela controla</li><li>Previsto × realizado em manutenção e obras (custo padrão)</li><li>Terceirizar ou fazer em casa (análise incremental)</li></ul>' +
    '<h3>Links úteis</h3><ul><li><a href="https://www.gov.br/tesouronacional/pt-br/contabilidade-e-custos/custos">Custos no setor público (Tesouro Nacional)</a></li><li><a href="https://anaiscbc.emnuvens.com.br">Anais do Congresso Brasileiro de Custos</a></li><li><a href="https://www.gov.br/ana/pt-br/assuntos/seguranca-hidrica/pisf/estudos-sobre-o-pisf/copy_of_Produto3.pdf">Contabilidade gerencial da operação dos sistemas hídricos (ANA, PISF)</a></li></ul>' +
    '<p>Quer receber o boletim diário (6h45) com notícias de custos e finanças e as novidades da turma? No app, abra o cartão <b>Boletim do Custodio</b>, no Início, e toque em <b>Quero receber</b>.</p>' +
    '<p><a href="' + esc(c.app) + '" style="display:inline-block;background:#0A2E7A;color:#fff;padding:12px 18px;border-radius:12px;text-decoration:none;font-weight:bold">Abrir o Custodio</a></p>' +
    '<p style="color:#5B6A86;font-size:13px">O Custodio é uma iniciativa inovadora de Sosthenis de Lima Timóteo (@Sosthenis), engenheiro da COGERH e colega de mestrado, construída com apoio de IA (Claude). Material de estudo, não oficial dos professores. Para acompanhar o uso, o app registra seus acessos (data, hora e tipo de aparelho).</p></div>';
}
function montarBoletim(hoje, noticias, ev, recado, app) {
  const evHtml = ev.length ? '<h2 style="font-size:18px;color:#0A2E7A">Na turma</h2><ul>' + ev.map((r) => '<li>' + esc(r.autor) + (r.tipo === 'solucao' ? ' compartilhou uma solução' : r.tipo === 'mural' ? ' publicou no mural' : r.tipo === 'resposta' ? ' respondeu uma dúvida' : ' publicou') + (r.titulo ? ': <i>' + esc(r.titulo) + '</i>' : '') + '</li>').join('') + '</ul>' : '';
  return '<div style="font-family:Arial,sans-serif;color:#101B33;max-width:680px">' +
    '<div style="background:#1F4FD6;color:#fff;border-radius:16px;padding:16px 20px"><b style="font-size:20px">Custodio · boletim de ' + esc(hoje) + '</b></div>' +
    (noticias ? '<h2 style="font-size:18px;color:#0A2E7A">Custos e finanças no Brasil</h2>' + noticias : '') + evHtml +
    '<div style="background:#FFF8E6;border-left:4px solid #FFC24A;border-radius:10px;padding:12px 14px;margin-top:14px"><b>Recado do Custódio</b><br>' + esc(recado) + '</div>' +
    '<p><a href="' + esc(app) + '">Abrir o Custodio</a> · Para parar de receber, abra o cartão Boletim do Custodio no app e toque em Parar de receber.</p></div>';
}
const RECADOS = [
  'Bom dia! Uma questão por dia já fecha a lista antes da prova. Qual vai ser a de hoje?',
  'Custo fixo não muda com o volume; o seu progresso no mestrado, sim. Bora para mais um passo.',
  'Hoje vale olhar o seu setor com olhos de custo: qual atividade consome mais e entrega menos?',
  'Dica: quando a conta não fechar, volte aos pressupostos. Quase sempre é ali que está a pegadinha.',
  'Como está o mestrado? Se estiver pesado, lembre: até a teoria das restrições começa identificando o gargalo.',
  'Compartilhar uma solução leva um minuto e pode salvar a tarde de um colega.',
  'Margem de contribuição pequena com volume grande também paga a conta. Constância vale mais que pressa.',
  'Escolha um slide da seção 8 e tente explicar em voz alta para alguém. Se conseguir, aprendeu.',
  'Sexta é um bom dia para revisar a semana: o que ficou claro e o que ainda é dúvida para os professores?',
  'O artigo nasce de uma pergunta boa. Que custo da COGERH ninguém mede direito hoje?',
];
