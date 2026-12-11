/* Custodio · sw.js — guarda o app neste aparelho para funcionar sem internet. Versão gerada no build. */
const V = 'custodio-21a64de68e';
const FILES = ["./", "aguas.js", "assets/Ementa_CGC_2026-2.pdf", "assets/Exercicios_Complementares_CGC_2026-2.docx", "assets/Exercicios_Complementares_CGC_2026-2.pdf", "assets/Gabarito_Exercicios_Complementares_CGC_2026-2.docx", "assets/Gabarito_Exercicios_Complementares_CGC_2026-2.pdf", "assets/Lista_Exercicios_CGC_2026-2.pdf", "assets/Notas_de_Aula_CGC_v06-11-2026.pdf", "assets/assistente.webp", "assets/painel-el-nino.webp", "assets/slides0.jpg", "assets/slides1.jpg", "assets/slides2.jpg", "assets/slides3.jpg", "assets/slides4.jpg", "assets/slides5.jpg", "assets/slides6.jpg", "assets/slides7.jpg", "assets/slides8.jpg", "assistente.js", "avisos.js", "boasvindas.js", "cloud-config.js", "cloud.js", "core.js", "custodio.js", "data/aguas.json", "data/complementares-resolucoes.json", "data/complementares.json", "data/explicacoes.json", "data/lista.json", "data/notas.json", "data/resolucoes.json", "ex.js", "folder.js", "fonts/manrope-latin-400-normal.woff2", "fonts/manrope-latin-500-normal.woff2", "fonts/manrope-latin-600-normal.woff2", "fonts/manrope-latin-700-normal.woff2", "fonts/manrope-latin-800-normal.woff2", "help.js", "home-c.js", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-32.png", "icons/icon-512.png", "icons/icon.svg", "icons/maskable-512.png", "index.html", "io.js", "leituras.js", "links.js", "listas.js", "manifest.webmanifest", "mural.js", "novidades.js", "pwa.js", "qr.js", "redes.js", "runtime.js", "solvers.js", "styles.css", "trava.js", "tutor.js", "vendor/fb.js", "views.js", "wizard.js"];
// cache: 'reload' busca cada arquivo direto no servidor, sem passar pelo cache HTTP do navegador: a versão nova nunca guarda CSS ou JS antigos
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(FILES.map((u) => new Request(u, { cache: 'reload' }))))); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('custodio-') && k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', (e) => { if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url); if (u.origin !== self.location.origin) return;
  // Painel El Niño: página própria, sempre da rede (as notícias são atualizadas pelo GitHub a cada 6 h)
  if (u.pathname.includes('/el-nino/')) return;
  // notícias do dia: sempre tenta a rede primeiro; sem internet, mostra a última guardada
  if (u.pathname.includes('/noticias/')) { e.respondWith(caches.open(V).then((c) => fetch(r).then((res) => { if (res.ok) c.put(r, res.clone()); return res; }).catch(() => c.match(r, { ignoreSearch: true }).then((h) => h || Response.error())))); return; }
  e.respondWith(caches.open(V).then((c) => c.match(r, { ignoreSearch: true }).then((hit) => hit || fetch(r).then((res) => {
    if (res.ok && res.type === 'basic' && !r.headers.has('range')) c.put(r, res.clone());
    return res;
  }).catch(() => (r.mode === 'navigate' ? c.match('./') : Response.error())))));
});
