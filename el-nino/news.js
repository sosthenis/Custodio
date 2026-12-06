// Endereço /exec do Apps Script do coletor (el-nino/coletor-noticias.gs). Vazio = News Up usa só a coleta automática (noticias.json).
const NEWS_API = 'https://script.google.com/macros/s/AKfycbwVjpx4Ofom17ceQCJieRCZR43txWZXR131ibHAnr76EncthLKazcNP3Pvc5V030VVffg/exec'
const seeds = [
 ['internacional','OMM','2026-12-03','OMM atualiza o cenário global do El Niño para 2026–2027','https://wmo.int/resources/publication-series/el-ninola-nina-updates/november-2026'],
 ['internacional','Reuters','2026-12-03','Supersized El Niño to persist into 2027, prolonging extreme weather risk, WMO says','https://www.reuters.com/business/environment/supersized-el-nio-persist-into-2027-prolonging-extreme-weather-risk-wmo-says-2026-12-03/'],
 ['internacional','NOAA / CPC','2026-11-12','Diagnóstico mensal do El Niño e probabilidades de evolução','https://www.cpc.ncep.noaa.gov/products/analysis_monitoring/enso_advisory/ensodisc.shtml'],
 ['internacional','JMA','2026-11-10','El Niño Outlook — November 2026 to May 2027','https://www.data.jma.go.jp/tcc/tcc/products/elnino/outlook.html'],
 ['brasil','INPE','2026-12-01','Sexto boletim do Painel El Niño 2026–2027 reúne monitoramento e previsões','https://www.gov.br/inpe/pt-br/assuntos/ultimas-noticias/painel-el-nino-2026-2027-sexto-boletim-sobre-o-monitoramento-do-fenomeno-no-brasil-e-publicado'],
 ['ceara','Alece / Funceme','2026-11-30','Diretor da Funceme explica a influência do El Niño na temperatura e nas chuvas do Ceará','https://www.al.ce.gov.br/noticias/54504-diretor-da-funceme-explica-influencia-do-el-nino-na-temperatura-e-nas-chuvas-no-ceara-no-conexao-alece'],
 ['ceara','Defesa Civil / CBMCE','2026-11-14','Parecer técnico subsidia a situação de emergência em municípios do Ceará','https://www.ce.gov.br/bombeiros/2026/11/14/parecer-tecnico-da-defesa-civil-subsidia-decretacao-de-situacao-de-emergencia/'],
 ['ceara','SDA','2026-11-13','Equipe da SDA conhece técnicas de palma forrageira para enfrentar a estiagem','https://www.sda.ce.gov.br/2026/11/13/sda-participa-de-intercambio-tecnico-sobre-cultivo-e-manejo-da-palma-forrageira-em-taperoa-pb/'],
 ['ceara','Governo do Ceará','2026-11-11','Governador dialoga com bancada federal sobre recursos para reduzir os efeitos do El Niño','https://www.ce.gov.br/2026/11/11/governador-elmano-dialoga-com-bancada-federal-sobre-recursos-para-reduzir-os-efeitos-do-el-nino-no-ceara/'],
].map(([channel,source,date,title,url])=>({channel,source,date:date+'T12:00:00Z',title,url,via:'Acervo inicial · 03/12/2026'}))
const labels = {internacional:'Internacional',brasil:'Brasil',ceara:'Ceará'}
const coverage = {internacional:'OMM, NOAA, Columbia, CIIFEN, Bureau australiano, JMA, Reuters e AP.',brasil:'Portais gov.br, INMET e Agência Brasil.',ceara:'Portais ce.gov.br e ceara.gov.br, Funceme, Cogerh, Prefeitura de Fortaleza, O Povo e Diário do Nordeste.'}
const el=id=>document.getElementById(id)
const normalize=value=>value.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase()
const safeUrl=value=>{try {const u=new URL(value);return ['http:','https:'].includes(u.protocol)?u.href:''}catch{return ''}}
const valid=item=>item && labels[item.channel] && typeof item.title==='string' && typeof item.source==='string' && safeUrl(item.url) && Number.isFinite(Date.parse(item.date))
let saved={items:[],updates:{}}
try {const parsed=JSON.parse(localStorage.getItem('el-nino-news-v1'));if(parsed && Array.isArray(parsed.items)){saved.items=parsed.items.filter(valid);saved.updates=parsed.updates||{}}}catch{}
let items=merge([...seeds,...saved.items])
let active='todas'
let shown=12
let pending=false
let collected=null
async function loadCollected(){
 try{const r=await fetch('noticias.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)return null;const j=await r.json();if(!j||!Array.isArray(j.items))return null;collected=j;items=merge([...items,...j.items.filter(valid)]);return j}catch{return null}
}
const formatter = new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeZone:'America/Fortaleza'})
const timeFormatter = new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short',timeZone:'America/Fortaleza'})
function merge(all) {
 const urls=new Map()
 for(const item of all) if(valid(item)) urls.set(item.url,item)
 const titles=new Map()
 for(const item of urls.values()) titles.set(normalize(item.title),item)
 return [...titles.values()].sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)).slice(0,400)
}
function render() {
 const query=normalize(el('news-query').value)
 const since=Date.now()-Number(el('news-period').value)*86400000
 const matches=items.filter(item=>(active==='todas'||item.channel===active)&&Date.parse(item.date)>=since&&normalize(item.title+' '+item.source).includes(query))
 const grid=el('news-results');grid.replaceChildren()
 for(const item of matches.slice(0,shown)) {
  const card=document.createElement('article');card.className='news-card'
  const region=document.createElement('span');region.className='tag';region.textContent=labels[item.channel]
  const title=document.createElement('h3');const link=document.createElement('a');link.href=safeUrl(item.url);link.target='_blank';link.rel='noopener noreferrer';link.textContent=item.title;title.append(link)
  const source=document.createElement('p');source.className='news-origin';source.textContent=item.source+' · '+formatter.format(new Date(item.date))
  const meta=document.createElement('p');meta.className='news-meta';meta.textContent=item.via+(item.collectedAt?' · Consulta '+timeFormatter.format(new Date(item.collectedAt)):'')
  card.append(region,title,source,meta);grid.append(card)
 }
 if(!matches.length){const empty=document.createElement('p');empty.className='empty';empty.textContent='Nenhuma notícia neste filtro. Ajuste a busca ou o período.';grid.append(empty)}
 el('news-more').hidden=matches.length<=shown
 document.querySelectorAll('[data-news-channel]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.newsChannel===active)))
 el('news-coverage').replaceChildren()
 for(const channel of Object.keys(labels)) {
  const p=document.createElement('p');p.className='news-coverage-row'
  const update=saved.updates[channel]
  p.textContent=labels[channel]+' — '+coverage[channel]+(update?' Consulta em '+timeFormatter.format(new Date(update.checkedAt))+' · '+(update.status==='success'?(update.auto?'coleta automática do GitHub':'coleta ao vivo concluída'):update.message):' Coleta ao vivo ainda pendente.')
  el('news-coverage').append(p)
 }
}
async function updateNews() {
 if(pending)return
 pending=true;el('news-up').disabled=true;el('news-up').textContent='Atualizando…'
 el('news-status').textContent='Consultando Internacional, Brasil e Ceará…'
 const before=new Set(items.map(item=>normalize(item.title)))
 await loadCollected()
 const results=await Promise.all(Object.keys(labels).map(async channel=>{
  try {
   if(!NEWS_API)throw new Error('sem-api')
   const response=await fetch(NEWS_API+'?channel='+encodeURIComponent(channel),{signal:AbortSignal.timeout(25000)})
   const result=await response.json()
   if(!response.ok||result.status!=='success')throw new Error(result.message||'Serviço indisponível')
   if(!Array.isArray(result.items))throw new Error('Resposta inválida')
   items=merge([...items,...result.items.filter(valid)])
   saved.updates[channel]={status:'success',checkedAt:result.checkedAt}
   return true
  }catch(error){
   // reserva: última coleta automática (GitHub, a cada 6 h)
   const auto=collected&&collected.updates&&collected.updates[channel]
   if(auto&&auto.status==='success'){items=merge([...items,...collected.items.filter(i=>i.channel===channel&&valid(i))]);saved.updates[channel]={status:'success',checkedAt:auto.checkedAt,auto:true};return true}
   saved.updates[channel]={status:'error',checkedAt:new Date().toISOString(),message:error.message==='sem-api'?'Coleta ao vivo não configurada e sem coleta automática disponível':error.name==='TimeoutError'?'Tempo de resposta excedido':error.message};return false
  }
 }))
 saved.items=items
 let storageIssue=false
 try{localStorage.setItem('el-nino-news-v1',JSON.stringify(saved))}catch{storageIssue=true}
 const ok=results.filter(Boolean).length
 const added=items.filter(item=>!before.has(normalize(item.title))).length
 el('news-status').textContent=ok+' de 3 canais consultados · '+added+' novas notícias · '+timeFormatter.format(new Date())+'.'+(ok<3?' Há canais indisponíveis. O acervo anterior foi preservado. Veja os detalhes em “Fontes e funcionamento da atualização”.':'')+(storageIssue?' O navegador não permitiu guardar o histórico.':'')
 pending=false;el('news-up').disabled=false;el('news-up').textContent='News Up';shown=12;render()
}
el('news-up').addEventListener('click',updateNews)
el('news-query').addEventListener('input',()=>{shown=12;render()})
el('news-period').addEventListener('change',()=>{shown=12;render()})
el('news-more').addEventListener('click',()=>{shown+=12;render()})
document.querySelectorAll('[data-news-channel]').forEach(button=>button.addEventListener('click',()=>{active=button.dataset.newsChannel;shown=12;render()}))
if(Object.keys(saved.updates).length)el('news-status').textContent='Acervo salvo neste navegador. Consulte os horários por canal em “Fontes e funcionamento da atualização”.'
render()
loadCollected().then(j=>{if(!j)return;const t=j.geradoEm||Object.values(j.updates||{}).map(u=>u.checkedAt).sort().pop();if(t&&!Object.keys(saved.updates).length)el('news-status').textContent='Coleta automática de '+timeFormatter.format(new Date(t))+'. Clique em News Up para consultar agora.';render()})
