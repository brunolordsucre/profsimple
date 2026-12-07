/* ProfSimple · service worker: o app abre sem internet (ex.: na escola sem Wi-Fi).
   - Páginas: rede primeiro (até 3,5 s); sem rede, a última cópia guardada.
   - Arquivos do próprio site (JS, CSS, BNCC, imagens, fontes): a cópia guardada na hora e uma atualização
     em segundo plano. Os arquivos têm ?v=N, então uma versão nova chega pela página nova.
   - Nada de outros domínios (Supabase, pagamento, métricas) passa por aqui.
   Para trocar tudo de uma vez, mude VERSAO. */
'use strict';
const VERSAO = 'ps-v7'; // v7: plano de aula com o visual do mockup da home. v6: deploy de 06/12 (fase 2: planejamento por série com escola, aula que não aconteceu, menu da semana, revisão de textos, trava da abertura). v5: home a, selo do material, proteção de versão. v4: deploy de 05/12 (aulas já preenchidas, teste de 7 dias, material da aula). v3: deploy de 04/12 (C1, B3, M9 e B1). v2: lote do Mateus e itens 1 a 4
const BASE = new URL('./', self.location).href;
const EXTRAS = ['app.html', 'manifest.webmanifest', 'assets/data/bncc.json', 'assets/img/sofia-3d/head.png?v=1',
  'assets/img/app/icon-192.png', 'assets/img/app/icon-512.png', 'assets/vendor/supabase-js-2.120.0.min.js'];
const RIG = ['body.png', 'happy.png', 'wing-open-l.png', 'wing-open-r.png', 'wing-rest-l.png', 'wing-rest-r.png'];

/* guarda o app inteiro na instalação: lê o app.html e pega os arquivos que ele carrega */
async function precache() {
  const cache = await caches.open(VERSAO);
  const urls = new Set(EXTRAS.map((u) => BASE + u));
  try {
    const html = await (await fetch(BASE + 'app.html', { cache: 'no-cache' })).text();
    for (const m of html.matchAll(/(?:src|href)="([^"#]+)"/g)) {
      const u = new URL(m[1], BASE + 'app.html');
      if (u.origin === self.location.origin && /\.(js|css|woff2|png|jpg|webmanifest)(\?|$)/.test(u.pathname + u.search)) urls.add(u.href);
    }
    const rigSrc = [...urls].find((u) => /sofia-rig\.js/.test(u));
    if (rigSrc) {
      const ver = ((await (await fetch(rigSrc)).text()).match(/VER\s*=\s*'(\?v=\d+)'/) || [])[1] || '';
      RIG.forEach((f) => urls.add(`${BASE}assets/img/sofia-3d/rig/${f}${ver}`));
    }
    const css = [...urls].filter((u) => /fonts\.css/.test(u));
    for (const c of css) {
      const txt = await (await fetch(c)).text();
      for (const m of txt.matchAll(/url\(([^)]+\.woff2)\)/g)) urls.add(new URL(m[1].replace(/['"]/g, ''), c).href);
    }
  } catch (e) { /* sem rede na instalação: guarda o que der */ }
  await Promise.all([...urls].map((u) => cache.add(new Request(u, { cache: 'no-cache' })).catch(() => {})));
}

self.addEventListener('install', (e) => { e.waitUntil(precache().then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('ps-') && k !== VERSAO).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

/* ao guardar app.js?v=27, apaga o app.js?v=26: o cache não cresce para sempre */
async function put(cache, req, res) {
  const u = new URL(req.url);
  if (u.search) {
    for (const k of await cache.keys()) { const ku = new URL(k.url); if (ku.pathname === u.pathname && ku.search !== u.search) cache.delete(k); }
  }
  await cache.put(req, res);
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.href.startsWith(BASE)) return;

  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const cache = await caches.open(VERSAO);
      const key = url.origin + url.pathname; // sem ?query nem #hash
      const guarda = (res) => { if (res && res.status === 200) cache.put(key, res.clone()).catch(() => {}); return res; };
      const rede = fetch(req).then(guarda);
      // Só o app (e a raiz) abre a cópia guardada quando a rede demora. As outras páginas (Termos, Política,
      // Reembolso) esperam a rede e só usam a cópia sem internet: quem aceita a versão nova lê a versão nova.
      const rapido = /\/(app\.html)?$/.test(url.pathname);
      try {
        const primeiro = await (rapido ? Promise.race([rede, new Promise((r) => setTimeout(r, 3500, 'lento'))]) : rede);
        if (primeiro !== 'lento' && primeiro.status < 500) return primeiro;
        if (primeiro !== 'lento') return (await cache.match(key)) || primeiro; // servidor fora do ar
        const salvo = await cache.match(key); // rede lenta: abre a cópia guardada e atualiza depois
        if (salvo) { e.waitUntil(rede.catch(() => {})); return salvo; }
        return await rede;
      } catch (err) { // sem rede
        return (await cache.match(key)) || (/\/(app\.html)?$/.test(url.pathname) && (await cache.match(BASE + 'app.html'))) || Response.error();
      }
    })());
    return;
  }

  e.respondWith((async () => {
    const cache = await caches.open(VERSAO);
    const hit = await cache.match(req);
    const net = fetch(req).then((res) => { if (res.status === 200 && res.type === 'basic') put(cache, req, res.clone()).catch(() => {}); return res; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || Response.error();
  })());
});
