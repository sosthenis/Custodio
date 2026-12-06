/**
 * Painel El Niño · coletor de notícias (Apps Script)
 * Faz o papel do servidor do ChatGPT: busca no Google Notícias as publicações sobre o El Niño
 * nas fontes de cada canal e devolve a lista ao botão "News Up" do painel.
 *
 * Instalação (uma vez, logado na sua conta Google):
 * 1. script.google.com → Novo projeto → apague o conteúdo e cole este arquivo inteiro.
 * 2. Salve. Clique em Executar com a função "teste" selecionada e autorize o acesso à internet.
 * 3. Implantar → Nova implantação → tipo "App da Web".
 *    Executar como: eu. Quem pode acessar: qualquer pessoa.
 * 4. Copie o endereço que termina em /exec e cole em NEWS_API, no início de el-nino/news.js
 *    (ou mande o endereço para o Claude colocar).
 * Para atualizar depois: Implantar → Gerenciar implantações → editar → Nova versão.
 */

const CANAIS = {
  internacional: {
    sites: ['wmo.int', 'noaa.gov', 'columbia.edu', 'ciifen.org', 'bom.gov.au', 'jma.go.jp', 'reuters.com', 'apnews.com'],
    hl: 'en-US', gl: 'US', ceid: 'US:en',
  },
  brasil: {
    sites: ['gov.br', 'inmet.gov.br', 'agenciabrasil.ebc.com.br'],
    hl: 'pt-BR', gl: 'BR', ceid: 'BR:pt-419',
  },
  ceara: {
    sites: ['ce.gov.br', 'ceara.gov.br', 'funceme.br', 'cogerh.com.br', 'fortaleza.ce.gov.br', 'opovo.com.br', 'diariodonordeste.verdesmares.com.br'],
    hl: 'pt-BR', gl: 'BR', ceid: 'BR:pt-419',
  },
};

function doGet(e) {
  const canal = String((e && e.parameter && e.parameter.channel) || '');
  if (!CANAIS[canal]) return saida({ status: 'error', message: 'Canal inválido' });
  try {
    const cache = CacheService.getScriptCache();
    const guardado = cache.get('elnino_' + canal);
    if (guardado) return ContentService.createTextOutput(guardado).setMimeType(ContentService.MimeType.JSON);
    const resultado = { status: 'success', checkedAt: new Date().toISOString(), items: coletar(canal) };
    const texto = JSON.stringify(resultado);
    if (texto.length < 90000) cache.put('elnino_' + canal, texto, 600); // 10 min, poupa a cota
    return ContentService.createTextOutput(texto).setMimeType(ContentService.MimeType.JSON);
  } catch (erro) {
    return saida({ status: 'error', message: 'Coleta indisponível neste momento. ' + String(erro && erro.message || erro).slice(0, 120) });
  }
}

function coletar(canal) {
  const c = CANAIS[canal];
  const q = '("El Niño" OR "El Nino") (' + c.sites.map(s => 'site:' + s).join(' OR ') + ') when:120d';
  const url = 'https://news.google.com/rss/search?q=' + encodeURIComponent(q) + '&hl=' + c.hl + '&gl=' + c.gl + '&ceid=' + encodeURIComponent(c.ceid);
  const resp = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true });
  if (resp.getResponseCode() !== 200) throw new Error('HTTP ' + resp.getResponseCode());
  const agora = new Date().toISOString();
  const itens = [];
  const blocos = resp.getContentText().split('<item>').slice(1);
  for (const b of blocos) {
    const tit = tag(b, 'title'), link = tag(b, 'link'), data = tag(b, 'pubDate'), fonte = tag(b, 'source');
    if (!tit || !link || !data) continue;
    const quando = new Date(data);
    if (isNaN(quando)) continue;
    let titulo = tit, origem = fonte || '';
    if (origem && titulo.endsWith(' - ' + origem)) titulo = titulo.slice(0, -(' - ' + origem).length);
    else if (!origem) { const i = titulo.lastIndexOf(' - '); if (i > 0) { origem = titulo.slice(i + 3); titulo = titulo.slice(0, i); } }
    itens.push({ channel: canal, title: titulo.trim(), source: (origem || 'Google Notícias').trim(), url: link.trim(), date: quando.toISOString(), via: 'Google Notícias', collectedAt: agora });
    if (itens.length >= 30) break;
  }
  return itens;
}

function tag(texto, nome) {
  const m = texto.match(new RegExp('<' + nome + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + nome + '>'));
  if (!m) return '';
  return m[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
}

function saida(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

// Rode esta função uma vez para autorizar e conferir no registro de execução
function teste() { for (const canal of Object.keys(CANAIS)) Logger.log(canal + ': ' + coletar(canal).length + ' notícias'); }
