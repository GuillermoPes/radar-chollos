// Genera dist/ (web estática). Modo puente por defecto; modo API si hay tag + credenciales de la Creators API.
import { mkdirSync, writeFileSync, readFileSync, rmSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { AVISO, REL, esc, slug, tagDe, enlace, modo, titular, proximos } from './lib.mjs';
import { HUBS, OTROS, CATS, hubUrl, TRAMOS, PARA, regaloUrl } from './data.mjs';
import { GUIAS } from './guias.mjs';
import { cliente, recolectar } from './api.mjs';

export async function build(env = process.env, ahora = new Date(), root = '.') {
  const site = (env.SITE_URL || 'https://radarchollos.pages.dev').replace(/\/+$/, '');
  const tag = tagDe(env), tit = titular(env);
  let m = modo(env), api = null;
  if (m === 'api') {
    try { api = await recolectar(await cliente(env)); } catch (e) { console.warn('build: API caída, se usa modo puente:', e.message); }
    if (!api || !(api.bajadas.length + api.reacond.length + api.vendidos.length)) { api = null; m = 'puente'; }
  }
  const css = readFileSync(new URL('./style.css', import.meta.url), 'utf8');
  const dist = join(root, 'dist'), out = join(root, 'out');
  rmSync(dist, { recursive: true, force: true }); mkdirSync(dist, { recursive: true }); mkdirSync(out, { recursive: true });
  const fE = (d) => new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(d));
  const fH = new Intl.DateTimeFormat('es-ES', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Madrid' }).format(ahora);
  const eur = (n) => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(n);
  const urls = [];
  const w = (path, html) => { const f = join(dist, path); mkdirSync(join(f, '..'), { recursive: true }); writeFileSync(f, html); };
  const A = (path, txt, cls = 'btn') => `<a class="${cls}" href="${esc(enlace(path, tag))}" rel="${REL}" target="_blank">${txt}</a>`;
  const logo = `<svg width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#e11d48"/><stop offset="1" stop-color="#f97316"/></linearGradient></defs><circle cx="16" cy="16" r="14" stroke="url(#lg)" stroke-width="2"/><circle cx="16" cy="16" r="8" stroke="url(#lg)" stroke-width="1.75" opacity=".6"/><path d="M16 16 26 9" stroke="url(#lg)" stroke-width="2.5" stroke-linecap="round"/><circle cx="22" cy="21" r="2.5" fill="#f97316"/></svg>`;
  const nav = [['/rankings/', 'Rankings'], ['/ofertas/', 'Ofertas'], ['/regalos/', 'Regalos'], ['/calendario/', 'Calendario'], ['/guias/', 'Guías']];
  const links = nav.map(([h, t]) => `<a href="${h}">${t}</a>`).join('');
  const canal = env.TELEGRAM_CHANNEL_URL;
  const legal = [['/aviso-legal/', 'Aviso legal'], ['/privacidad/', 'Privacidad'], ['/cookies/', 'Cookies']];

  const page = ({ path, title, desc, body, ld, home, noindex }) => {
    if (title.length > 60) throw new Error(`título >60: ${title}`);
    if (!noindex) urls.push(site + path);
    const gsc = home && env.GSC_VERIFICATION ? `<meta name="google-site-verification" content="${esc(env.GSC_VERIFICATION)}">` : '';
    const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${site}${path}">${noindex ? '<meta name="robots" content="noindex">' : ''}${gsc}<meta name="theme-color" content="#e11d48"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website"><meta property="og:url" content="${site}${path}"><link rel="alternate" type="application/rss+xml" title="Guías de Radar de Chollos" href="/rss.xml"><link rel="icon" href="data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="none" stroke="#e11d48" stroke-width="3"/><path d="M16 16 26 9" stroke="#f97316" stroke-width="3" stroke-linecap="round"/></svg>')}"><style>${css}</style>${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}</head><body><a class="skip" href="#c">Saltar al contenido</a>
<header class="top"><div class="w"><a class="logo" href="/">${logo}Radar de Chollos</a><nav class="d" aria-label="Principal">${links}</nav>${canal ? `<a class="btn p d-cta" href="${esc(canal)}" rel="noopener" target="_blank">Telegram</a>` : ''}<details class="m"><summary class="m">Menú</summary><nav aria-label="Menú móvil">${links}</nav></details></div></header>
<main id="c" class="w">${body}</main>
<footer><div class="w"><div class="cols"><div><h3>Radar de Chollos</h3><p>${esc(AVISO)}</p><p>Los enlaces a Amazon son enlaces de afiliado${tag ? '' : ' (aún sin activar)'}: no pagas más por usarlos. Amazon y su logotipo son marcas de Amazon.com, Inc.</p></div>
<div><h3>Legal</h3><ul>${legal.map(([h, t]) => `<li><a href="${h}">${t}</a></li>`).join('')}<li><a href="/rss.xml">RSS de guías</a></li>${canal ? `<li><a href="${esc(canal)}" rel="noopener">Canal de Telegram</a></li>` : ''}</ul></div>
<div><h3>Otras webs</h3><ul><li><a href="https://radarayudas.pages.dev" rel="noopener">Radar de Ayudas</a></li><li><a href="https://gasolinerasbaratas-2dg.pages.dev" rel="noopener">Gasolineras Baratas</a></li><li><a href="https://horasbaratas-82e.pages.dev" rel="noopener">Horas Baratas</a></li></ul></div></div>
<p class="note">Web actualizada el ${esc(fH)} (hora de Madrid).</p></div></footer></body></html>`;
    w(path.slice(1) + (path.endsWith('/') ? 'index.html' : ''), html);
  };

  const crumb = (...xs) => `<p class="crumb"><a href="/">Inicio</a>${xs.map(([h, t]) => ` › ${h ? `<a href="${h}">${t}</a>` : t}`).join('')}</p>`;
  const itemList = (items) => ({ '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, url: it.url })) });
  const abs = (p) => (p.startsWith('http') ? p : site + p);
  const cardHub = (h) => `<div class="card"><span class="lab">Amazon.es</span><h3>${h.nombre}</h3><p>${h.frase}</p><div class="acts">${A(hubUrl(h), 'Ver en Amazon', 'btn p')}</div></div>`;
  const aviso = tag ? '<p class="aff">Enlace de afiliado: si compras, puedo recibir una comisión sin coste extra para ti.</p>' : '';

  // ---- Fichas del modo API ----
  const prod = (i) => `<article class="card prod">${i.img ? `<img src="${esc(i.img.url)}" width="${i.img.w || 96}" height="${i.img.h || 96}" alt="${esc(i.titulo)}" loading="lazy">` : ''}<div><div class="t">${esc(i.titulo)}</div><div class="pr">${eur(i.precio)}${i.base > i.precio ? `<s>${eur(i.base)}</s>` : ''}</div>${i.pct >= 20 ? `<span class="chip hot">-${i.pct} %</span> ` : ''}<div class="acts"><a href="${fichaPath(i)}">Ver ficha</a></div></div></article>`;
  const fichaPath = (i) => `/chollo/${i.asin}-${slug(i.titulo)}/`;
  const todos = api ? [...new Map([...api.bajadas, ...api.reacond, ...api.vendidos].map((i) => [i.asin, i])).values()] : [];
  const seccionApi = (t, xs, id) => (xs.length ? `<h2 id="${id}">${t}</h2><div class="grid">${xs.map(prod).join('')}</div><p class="note">Precios y disponibilidad a ${esc(fH)}; pueden cambiar. Los de Amazon en el momento de la compra son los que aplican.</p>` : '');
  for (const i of todos) {
    const path = fichaPath(i), t = i.titulo.length > 46 ? i.titulo.slice(0, 45).trimEnd() + '…' : i.titulo;
    page({
      path, title: `${t} · ${eur(i.precio)}`.slice(0, 60), desc: `${i.titulo.slice(0, 110)}: ${eur(i.precio)}${i.pct ? `, ${i.pct} % de ahorro` : ''} en Amazon.es a ${fH}.`,
      ld: { '@context': 'https://schema.org', '@type': 'Product', name: i.titulo, image: i.img?.url, offers: { '@type': 'Offer', price: i.precio.toFixed(2), priceCurrency: i.moneda, url: enlace(`/dp/${i.asin}`, tag), priceValidUntil: new Date(+ahora + 6 * 36e5).toISOString().slice(0, 10) } },
      body: `${crumb(['/ofertas/', 'Ofertas'], [null, 'Chollo'])}<div class="hero"><h1>${esc(i.titulo)}</h1><p class="big">${eur(i.precio)}</p>${i.pct ? `<p><span class="chip hot">-${i.pct} %</span>${i.base ? ` sobre ${eur(i.base)}` : ''}</p>` : ''}${i.img ? `<p><img src="${esc(i.img.url)}" width="${i.img.w || 160}" height="${i.img.h || 160}" alt="${esc(i.titulo)}" style="background:#fff;border-radius:16px"></p>` : ''}<div class="acts">${A(`/dp/${i.asin}`, 'Ver en Amazon', 'btn p')}</div>${aviso}<p class="note">Precio y disponibilidad a ${esc(fH)} (hora de Madrid). Los precios y la disponibilidad de los productos son exactos en la fecha y hora indicadas y están sujetos a cambios. Cualquier información de precio y disponibilidad que se muestre en Amazon en el momento de la compra se aplicará a la compra de este producto.</p></div>`,
    });
  }

  // ---- Portada ----
  const prox = proximos(ahora, 3), ev = prox[0];
  page({
    path: '/', home: true, title: 'Radar de Chollos: ofertas y rankings de Amazon España',
    desc: 'Atajos a los rankings de Amazon.es, ofertas del día, reacondicionados, regalos por precio, calendario de ofertas y guías para comprar mejor.',
    ld: itemList([...HUBS, ...OTROS].map((h) => ({ name: h.nombre, url: abs('/rankings/') }))),
    body: `<section class="hero"><h1>Los chollos de Amazon España, sin perder tiempo</h1><p class="sub">${api ? 'Bajadas de precio de al menos un 20 % y lo más vendido, con la hora de cada precio.' : 'Atajos directos a los rankings oficiales de Amazon.es, regalos por precio y guías para comprobar que una oferta es real.'}</p><div class="acts">${A('/gp/bestsellers', 'Más vendidos ahora', 'btn p')}${A('/deals', 'Ofertas del día')}${canal ? `<a class="btn" href="${esc(canal)}" rel="noopener" target="_blank">Únete al canal de Telegram</a>` : ''}</div>${aviso}</section>
<div class="grid"><div class="card"><span class="lab">Próximo evento</span><div class="big">${ev.dias}</div><p>días para ${esc(ev.nombre)}${ev.aprox ? ' (fecha aproximada)' : ''}: ${esc(fE(ev.fecha))}.</p><a href="/calendario/">Ver calendario</a></div><a class="card" href="/regalos/"><span class="lab">Regalos</span><h3>Por precio: de 10 a 100 €</h3><p>Búsquedas con filtro de precio ya preparadas.</p></a><a class="card" href="/guias/"><span class="lab">Guías</span><h3>Compra con cabeza</h3><p>Cómo saber si una oferta es real y más.</p></a></div>
${api ? seccionApi('Bajadas de precio', api.bajadas.slice(0, 6), 'bajadas') : ''}
<h2>Rankings de Amazon</h2><div class="grid">${HUBS.map(cardHub).join('')}</div><p><a href="/rankings/">Todas las categorías</a></p>
<h2>Más atajos</h2><div class="grid">${OTROS.map(cardHub).join('')}</div>
<h2>Guías para comprar mejor</h2><div class="grid">${GUIAS.slice(0, 3).map((g) => `<a class="card" href="/guias/${g.slug}/"><h3>${esc(g.titulo)}</h3><p>${esc(g.desc)}</p></a>`).join('')}</div>`,
  });

  // ---- Rankings ----
  page({
    path: '/rankings/', title: 'Rankings de Amazon.es por categoría: atajos', desc: 'Más vendidos, tendencias, más deseados, más regalados y novedades de Amazon España, por categoría.',
    ld: itemList(HUBS.map((h) => ({ name: h.nombre, url: abs('/rankings/') }))),
    body: `${crumb([null, 'Rankings'])}<h1>Rankings de Amazon España</h1><p class="sub">Cada enlace abre el ranking oficial de Amazon.es, que se actualiza solo. Nosotros no copiamos sus datos.</p>${aviso}${HUBS.map((h) => `<h2>${h.nombre}</h2><p>${h.frase}</p><div class="chips">${A(hubUrl(h), 'Todas', 'btn p')}${CATS.map(([c, n]) => A(hubUrl(h, c), n, '')).join('')}</div>`).join('')}`,
  });

  // ---- Ofertas ----
  page({
    path: '/ofertas/', title: 'Ofertas del día, reacondicionados y segunda mano', desc: 'Ofertas del día de Amazon.es, productos reacondicionados (Amazon Renewed) y segunda mano.',
    ld: itemList(OTROS.map((h) => ({ name: h.nombre, url: abs('/ofertas/') }))),
    body: `${crumb([null, 'Ofertas'])}<h1>Ofertas, reacondicionados y segunda mano</h1>${aviso}<div class="grid">${OTROS.map(cardHub).join('')}</div>${api ? seccionApi('Bajadas de precio', api.bajadas, 'bajadas') + seccionApi('Reacondicionados', api.reacond, 'reacondicionados') + seccionApi('Lo más vendido', api.vendidos, 'vendidos') : '<p class="note">Cuando se active la API de Amazon, aquí aparecerán bajadas de precio de al menos un 20 %, reacondicionados y lo más vendido.</p>'}<p>¿No sabes si merece la pena? Lee <a href="/guias/nuevo-reacondicionado-o-segunda-mano/">nuevo, reacondicionado o segunda mano</a>.</p>`,
  });

  // ---- Regalos ----
  page({
    path: '/regalos/', title: 'Regalos por precio en Amazon: de 10 a 100 euros', desc: 'Ideas de regalo en Amazon.es filtradas por precio máximo: para ella, para él, niños, gamers, cocina y tecnología.',
    ld: itemList(TRAMOS.map((t) => ({ name: `Regalos de hasta ${t} euros`, url: abs(`/regalos/#hasta-${t}`) }))),
    body: `${crumb([null, 'Regalos'])}<h1>Regalos por precio</h1><p class="sub">Búsquedas de Amazon.es ya filtradas por precio máximo. Útiles para Navidad y Reyes: pide con margen de entrega.</p>${aviso}${TRAMOS.map((t) => `<h2 id="hasta-${t}">Hasta ${t} €</h2><div class="chips">${PARA.map(([n, q]) => A(regaloUrl(q, t), n, '')).join('')}</div>`).join('')}`,
  });

  // ---- Calendario ----
  const evs = proximos(ahora, 12);
  page({
    path: '/calendario/', title: 'Calendario de ofertas en Amazon España', desc: 'Fechas de Black Friday, Cyber Monday, Reyes, rebajas, Prime Day y otros eventos de ofertas, calculadas cada año.',
    ld: itemList(evs.map((e) => ({ name: e.nombre, url: abs('/calendario/') }))),
    body: `${crumb([null, 'Calendario'])}<h1>Calendario de grandes ofertas</h1><p class="sub">Fechas calculadas a partir de reglas fijas. Las marcadas como aproximadas dependen de lo que anuncie Amazon.</p><table><thead><tr><th>Evento</th><th>Fecha</th><th>Faltan</th><th>Nota</th></tr></thead><tbody>${evs.map((e) => `<tr><td><b>${esc(e.nombre)}</b></td><td>${esc(fE(e.fecha))}${e.aprox ? ' (aprox.)' : ''}</td><td>${e.dias} días</td><td>${esc(e.nota)}</td></tr>`).join('')}</tbody></table>`,
  });

  // ---- Guías ----
  page({
    path: '/guias/', title: 'Guías para comprar mejor en Amazon España', desc: 'Guías prácticas: ofertas reales, reacondicionados, garantías, devoluciones, vendedores y opiniones.',
    ld: itemList(GUIAS.map((g) => ({ name: g.titulo, url: abs(`/guias/${g.slug}/`) }))),
    body: `${crumb([null, 'Guías'])}<h1>Guías para comprar mejor</h1><div class="grid">${GUIAS.map((g) => `<a class="card" href="/guias/${g.slug}/"><h3>${esc(g.titulo)}</h3><p>${esc(g.desc)}</p></a>`).join('')}</div>`,
  });
  for (const g of GUIAS) {
    page({
      path: `/guias/${g.slug}/`, title: g.titulo, desc: g.desc,
      ld: { '@context': 'https://schema.org', '@type': 'Article', headline: g.titulo, datePublished: g.fecha, dateModified: g.fecha, inLanguage: 'es', author: { '@type': 'Organization', name: 'Radar de Chollos' } },
      body: `${crumb(['/guias/', 'Guías'], [null, esc(g.titulo)])}<article><h1>${esc(g.titulo)}</h1>${g.html}<p>${A(g.hub[1], `Ver ${esc(g.hub[0])} en Amazon`, 'btn p')}</p>${aviso}<p class="note">Información general, no asesoramiento jurídico. Las condiciones de Amazon pueden cambiar.</p></article>`,
    });
  }

  // ---- Legales ----
  const titHtml = tit.nombre || tit.nif || tit.email
    ? `<ul>${tit.nombre ? `<li>Titular: ${esc(tit.nombre)}</li>` : ''}${tit.nif ? `<li>NIF: ${esc(tit.nif)}</li>` : ''}${tit.email ? `<li>Correo de contacto: ${esc(tit.email)}</li>` : ''}</ul>`
    : '<p>Los datos del titular se publicarán aquí antes de activar el programa de afiliados.</p>';
  const L = (path, title, desc, h1, html) => page({ path, title, desc, body: `${crumb([null, h1])}<article><h1>${h1}</h1>${html}</article>` });
  L('/aviso-legal/', 'Aviso legal · Radar de Chollos', 'Titular, finalidad, programa de afiliados de Amazon y condiciones de uso de Radar de Chollos.', 'Aviso legal', `<h2>Titular</h2>${titHtml}<h2>Finalidad</h2><p>Radar de Chollos es una web informativa que enlaza con Amazon.es y publica guías de compra.</p><h2>Afiliación</h2><p>${esc(AVISO)} Los enlaces a Amazon pueden incluir un identificador de afiliado; comprar a través de ellos no te cuesta más. Los precios y la disponibilidad pertenecen a Amazon y pueden cambiar en cualquier momento.</p><h2>Responsabilidad</h2><p>Hacemos lo posible por que la información sea correcta, pero no garantizamos que esté libre de errores. Las guías son orientativas y no constituyen asesoramiento jurídico.</p>`);
  L('/privacidad/', 'Política de privacidad · Radar de Chollos', 'Qué datos trata Radar de Chollos: ninguno propio. Información sobre Amazon, Cloudflare y Telegram.', 'Política de privacidad', `<p>Esta web no tiene formularios, cuentas de usuario ni analítica propia, y no recoge datos personales.</p><h2>Terceros</h2><ul><li><b>Cloudflare Pages</b> aloja la web y puede registrar datos técnicos como la IP para garantizar su seguridad.</li><li><b>Amazon</b>: al pulsar un enlace saldrás a amazon.es, que aplica su propia política de privacidad y cookies.</li><li><b>Telegram</b>: si te unes al canal, Telegram trata tus datos conforme a su política.</li></ul><h2>Contacto</h2>${titHtml}`);
  L('/cookies/', 'Política de cookies · Radar de Chollos', 'Radar de Chollos no instala cookies propias. Amazon puede usar las suyas al visitar su web.', 'Política de cookies', `<p>Esta web no instala cookies propias ni de analítica o publicidad, por lo que no muestra banner de cookies.</p><p>Al hacer clic en un enlace a Amazon, esa web puede instalar cookies de afiliación para atribuir la compra. Se rigen por la política de cookies de Amazon.</p>`);
  w('404.html', `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Página no encontrada</title><body style="font:1.1rem system-ui;max-width:40ch;margin:20vh auto;padding:16px"><h1>No encontramos esa página</h1><p><a href="/">Volver a Radar de Chollos</a></p><p style="font-size:.85rem">${esc(AVISO)}</p>`);

  // ---- SEO ----
  const hoy = ahora.toISOString().slice(0, 10);
  w('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${u}</loc><lastmod>${hoy}</lastmod></url>`).join('')}</urlset>`);
  w('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`);
  w('rss.xml', `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Radar de Chollos: guías</title><link>${site}/guias/</link><description>Guías para comprar mejor en Amazon España</description><language>es</language>${GUIAS.map((g) => `<item><title>${esc(g.titulo)}</title><link>${site}/guias/${g.slug}/</link><guid>${site}/guias/${g.slug}/</guid><pubDate>${new Date(g.fecha).toUTCString()}</pubDate><description>${esc(g.desc)}</description></item>`).join('')}</channel></rss>`);
  if (env.INDEXNOW_KEY) {
    w(`${env.INDEXNOW_KEY}.txt`, env.INDEXNOW_KEY);
    writeFileSync(join(out, 'indexnow.json'), JSON.stringify({ host: new URL(site).host, key: env.INDEXNOW_KEY, keyLocation: `${site}/${env.INDEXNOW_KEY}.txt`, urlList: urls }));
  }
  // Efímero (out/ no va a git): lo usa telegram.mjs en modo API. Los precios no se guardan en git.
  writeFileSync(join(out, 'chollos.json'), JSON.stringify({ modo: m, hora: fH, chollos: api ? api.bajadas.map(({ asin, titulo, precio, pct }) => ({ asin, titulo, precio, pct })) : [] }));

  const count = (d) => readdirSync(d).reduce((n, f) => (statSync(join(d, f)).isDirectory() ? n + count(join(d, f)) : n + (f.endsWith('.html') ? 1 : 0)), 0);
  return { modo: m, paginas: count(dist) };
}

if (process.argv[1]?.endsWith('build.mjs')) console.log('build:', await build());
