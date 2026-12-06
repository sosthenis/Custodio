// Painel El Niño · coleta automática de notícias (roda no GitHub Actions, a cada 6 h)
// Mesma busca do coletor do Apps Script; grava el-nino/noticias.json, lido pelo painel ao abrir e como reserva do News Up.
import { readFile, writeFile } from 'node:fs/promises'

const CANAIS = {
  internacional: { sites: ['wmo.int', 'noaa.gov', 'columbia.edu', 'ciifen.org', 'bom.gov.au', 'jma.go.jp', 'reuters.com', 'apnews.com'], hl: 'en-US', gl: 'US', ceid: 'US:en' },
  brasil: { sites: ['gov.br', 'inmet.gov.br', 'agenciabrasil.ebc.com.br'], hl: 'pt-BR', gl: 'BR', ceid: 'BR:pt-419' },
  ceara: { sites: ['ce.gov.br', 'ceara.gov.br', 'funceme.br', 'cogerh.com.br', 'fortaleza.ce.gov.br', 'opovo.com.br', 'diariodonordeste.verdesmares.com.br'], hl: 'pt-BR', gl: 'BR', ceid: 'BR:pt-419' },
}
const ARQ = new URL('./noticias.json', import.meta.url)

const ent = (s) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim()
const tag = (t, n) => { const m = t.match(new RegExp(`<${n}(?:\\s[^>]*)?>([\\s\\S]*?)</${n}>`)); return m ? ent(m[1]) : '' }

export function lerRss(xml, canal, agora) {
  const itens = []
  for (const b of xml.split('<item>').slice(1)) {
    const tit = tag(b, 'title'), link = tag(b, 'link'), data = tag(b, 'pubDate'), fonte = tag(b, 'source')
    const quando = new Date(data)
    if (!tit || !link || isNaN(quando)) continue
    let titulo = tit, origem = fonte
    if (origem && titulo.endsWith(' - ' + origem)) titulo = titulo.slice(0, -(' - ' + origem).length)
    else if (!origem) { const i = titulo.lastIndexOf(' - '); if (i > 0) { origem = titulo.slice(i + 3); titulo = titulo.slice(0, i) } }
    itens.push({ channel: canal, title: titulo.trim(), source: (origem || 'Google Notícias').trim(), url: link.trim(), date: quando.toISOString(), via: 'Google Notícias · coleta automática', collectedAt: agora })
    if (itens.length >= 30) break
  }
  return itens
}

async function coletar(canal, agora) {
  const c = CANAIS[canal]
  const q = `("El Niño" OR "El Nino") (${c.sites.map((s) => 'site:' + s).join(' OR ')}) when:120d`
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=${c.hl}&gl=${c.gl}&ceid=${encodeURIComponent(c.ceid)}`
  const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (painel-el-nino)' }, signal: AbortSignal.timeout(30000) })
  if (!r.ok) throw new Error('HTTP ' + r.status)
  return lerRss(await r.text(), canal, agora)
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  let anterior = { updates: {}, items: [] }
  try { anterior = JSON.parse(await readFile(ARQ, 'utf8')) } catch {}
  const agora = new Date().toISOString()
  const saida = { geradoEm: agora, updates: {}, items: [] }
  for (const canal of Object.keys(CANAIS)) {
    try {
      const itens = await coletar(canal, agora)
      saida.items.push(...itens)
      saida.updates[canal] = { status: 'success', checkedAt: agora, count: itens.length }
    } catch (e) {
      // canal fora do ar: mantém a última coleta boa desse canal
      saida.items.push(...(anterior.items || []).filter((i) => i.channel === canal))
      saida.updates[canal] = { status: 'error', checkedAt: agora, message: 'Coleta indisponível neste momento. ' + e.message, last: anterior.updates?.[canal] }
    }
    console.log(canal, saida.updates[canal].status, saida.updates[canal].count ?? '')
  }
  // só regrava (e gera commit) se mudou a lista de notícias ou o estado de algum canal
  const assinatura = (o) => JSON.stringify([(o.items || []).map((i) => i.url).sort(), Object.entries(o.updates || {}).map(([k, v]) => k + v.status).sort()])
  if (assinatura(saida) === assinatura(anterior)) console.log('sem novidades; arquivo mantido')
  else await writeFile(ARQ, JSON.stringify(saida, null, 1) + '\n')
}
