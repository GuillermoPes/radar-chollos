// Cliente mínimo de la Creators API de Amazon (sustituye a PA-API 5). Solo modo API.
// Docs: https://affiliate-program.amazon.com/creatorsapi/docs/en-us/migrating-to-creatorsapi-from-paapi
const MKT = 'www.amazon.es';
const BASE = 'https://creatorsapi.amazon/catalog/v1/';
// Endpoint de token por versión de credencial (EU = 3.2, que cubre ES).
const TOKEN = { '3.1': 'https://api.amazon.com/auth/o2/token', '3.2': 'https://api.amazon.co.uk/auth/o2/token', '3.3': 'https://api.amazon.co.jp/auth/o2/token' };
const RES = ['images.primary.large', 'itemInfo.title', 'offersV2.listings.price', 'offersV2.listings.condition', 'offersV2.listings.availability', 'browseNodeInfo.browseNodes.salesRank'];
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

// ponytail: la forma de la respuesta sale de la doc (searchResult.items[].offersV2.listings[].price...); campos no confirmados se leen con tolerancia.
export function parseItems(json) {
  return (json?.searchResult?.items || []).map((it) => {
    const ls = it.offersV2?.listings || [];
    const l = ls.find((x) => x.isBuyBoxWinner) ?? ls[0];
    const money = l?.price?.money;
    if (!it.asin || !(money?.amount > 0)) return null;
    const base = l.price.savingBasis?.money?.amount;
    const pct = l.price.savings?.percentage ?? (base > money.amount ? Math.round((1 - money.amount / base) * 100) : 0);
    const img = it.images?.primary?.large ?? it.images?.primary?.medium;
    return {
      asin: it.asin, titulo: it.itemInfo?.title?.displayValue || it.asin,
      precio: money.amount, moneda: money.currency || 'EUR', base: base ?? null, pct,
      cond: typeof l.condition === 'string' ? l.condition : l.condition?.value || 'New',
      img: img?.url ? { url: img.url, w: img.width, h: img.height } : null,
      rango: it.browseNodeInfo?.browseNodes?.find((b) => b.salesRank)?.salesRank ?? null,
    };
  }).filter(Boolean);
}

export async function cliente(env, f = fetch, pausa = 1100) {
  const url = TOKEN[env.CREATORS_VERSION];
  if (!url) throw new Error('CREATORS_VERSION desconocida (3.1, 3.2 o 3.3)');
  const r = await f(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ grant_type: 'client_credentials', client_id: env.CREATORS_CREDENTIAL_ID, client_secret: env.CREATORS_CREDENTIAL_SECRET, scope: 'creatorsapi::default' }) });
  if (!r.ok) throw new Error(`Creators API token HTTP ${r.status}`);
  const { access_token } = await r.json(); // dura 3600 s: más que un build
  const tag = env.AMAZON_TAG.trim();
  return {
    async buscar(q) {
      await dormir(pausa); // ponytail: 1 TPS inicial; sin backoff por 429, la consulta fallida se omite
      const res = await f(BASE + 'searchItems', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${access_token}`, 'x-marketplace': MKT }, body: JSON.stringify({ itemCount: 10, resources: RES, ...q, marketplace: MKT, partnerTag: tag }) });
      if (!res.ok) throw new Error(`searchItems HTTP ${res.status}`);
      return parseItems(await res.json());
    },
  };
}

const uniq = (xs) => [...new Map(xs.map((x) => [x.asin, x])).values()];

// Devuelve { bajadas, reacond, vendidos }. Cada consulta que falle se omite (no rompe el build).
export async function recolectar(c, log = console.warn) {
  const run = async (q) => { try { return await c.buscar(q); } catch (e) { log('api:', e.message); return []; } };
  const bajadas = [], reacond = [], vendidos = [];
  for (const k of ['ofertas', 'electrónica', 'hogar', 'juguetes', 'informática', 'videojuegos']) bajadas.push(...await run({ keywords: k, minSavingPercent: 20 }));
  // ponytail: `condition` solo admite Any/New en SearchItems: se busca "reacondicionado" y se filtra por la condición del listing.
  for (const k of ['reacondicionado', 'portátil reacondicionado', 'móvil reacondicionado']) reacond.push(...(await run({ keywords: k })).filter((i) => /refurb|used/i.test(i.cond)));
  // ponytail: no hay orden por ventas; se pide "Featured" por categoría y se ordena por salesRank si viene.
  for (const si of ['Electronics', 'Computers', 'VideoGames', 'Toys', 'Kitchen', 'Beauty']) {
    const xs = (await run({ searchIndex: si, sortBy: 'Featured', itemCount: 6 })).sort((a, b) => (a.rango ?? 1e12) - (b.rango ?? 1e12));
    vendidos.push(...xs.slice(0, 4));
  }
  return {
    bajadas: uniq(bajadas).filter((i) => i.pct >= 20).sort((a, b) => b.pct - a.pct).slice(0, 24),
    reacond: uniq(reacond).slice(0, 12),
    vendidos: uniq(vendidos).slice(0, 24),
  };
}
