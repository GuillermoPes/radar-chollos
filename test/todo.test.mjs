import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { enlace, modo, eventos, proximos, tagDe, titular, AVISO } from '../src/lib.mjs';
import { parseItems, recolectar } from '../src/api.mjs';
import { publicar, franja, enviar } from '../src/telegram.mjs';
import { build } from '../src/build.mjs';

const CRED = { AMAZON_TAG: 'chollos-21', CREATORS_CREDENTIAL_ID: 'a', CREATORS_CREDENTIAL_SECRET: 'b', CREATORS_VERSION: '3.2' };

test('enlace con y sin tag', () => {
  assert.equal(enlace('/gp/bestsellers', 'x-21'), 'https://www.amazon.es/gp/bestsellers?tag=x-21');
  assert.equal(enlace('/gp/bestsellers', ''), 'https://www.amazon.es/gp/bestsellers');
  assert.equal(enlace('/s?k=a%20b&rh=p_36%3A-2000', 'x-21'), 'https://www.amazon.es/s?k=a+b&rh=p_36%3A-2000&tag=x-21');
  assert.equal(enlace('/s?k=a%20b&rh=p_36%3A-2000', ''), 'https://www.amazon.es/s?k=a%20b&rh=p_36%3A-2000');
  assert.equal(enlace('/Amazon-Segunda-mano/b?node=1951051031', 'x-21'), 'https://www.amazon.es/Amazon-Segunda-mano/b?node=1951051031&tag=x-21');
  assert.throws(() => tagDe({ AMAZON_TAG: 'malo' }));
  assert.equal(tagDe({ AMAZON_TAG: '  ' }), '');
});

test('selección de modo', () => {
  assert.equal(modo({}), 'puente');
  assert.equal(modo({ AMAZON_TAG: 'a-21' }), 'puente');
  assert.equal(modo({ ...CRED, CREATORS_VERSION: '' }), 'puente');
  assert.equal(modo({ CREATORS_CREDENTIAL_ID: 'a', CREATORS_CREDENTIAL_SECRET: 'b', CREATORS_VERSION: '3.2' }), 'puente'); // sin tag
  assert.equal(modo(CRED), 'api');
});

test('titular obligatorio con tag', () => {
  assert.throws(() => titular({ AMAZON_TAG: 'a-21', OWNER_NAME: 'X' }));
  assert.equal(titular({}).nombre, '');
  assert.equal(titular({ AMAZON_TAG: 'a-21', OWNER_NAME: 'X', OWNER_NIF: '1', OWNER_EMAIL: 'a@b.c' }).nif, '1');
});

test('calendario', () => {
  const f = (y, id) => eventos(y).find((e) => e.id === id).fecha;
  assert.equal(f(2026, 'black-friday'), '2026-11-27');
  assert.equal(f(2025, 'black-friday'), '2025-11-28');
  assert.equal(f(2026, 'cyber-monday'), '2026-11-30');
  assert.equal(f(2026, 'madre'), '2026-05-03');
  assert.equal(f(2027, 'madre'), '2027-05-02');
  const p = proximos(new Date('2026-12-04T10:00:00Z'), 2);
  assert.deepEqual(p.map((e) => e.id), ['navidad', 'reyes']);
  assert.equal(p[0].dias, 21);
  assert.equal(p[1].fecha, '2027-01-06');
});

// Respuesta de ejemplo con la forma de la doc de SearchItems (searchResult.items[].offersV2.listings[].price)
const MOCK = { searchResult: { totalResultCount: 146, items: [
  { asin: 'B000000001', detailPageURL: 'https://www.amazon.es/dp/B000000001', images: { primary: { large: { url: 'https://m.media-amazon.com/images/I/x.jpg', width: 500, height: 500 } } }, itemInfo: { title: { displayValue: 'Auriculares de prueba', label: 'Title', locale: 'es_ES' } },
    offersV2: { listings: [{ condition: { value: 'New' }, isBuyBoxWinner: true, price: { money: { amount: 59.49, currency: 'EUR', displayAmount: '59,49 €' }, savingBasis: { savingBasisType: 'LIST_PRICE', money: { amount: 69.99, currency: 'EUR' } }, savings: { percentage: 15 } } }] } },
  { asin: 'B000000002', itemInfo: { title: { displayValue: 'Portátil reacondicionado' } }, offersV2: { listings: [{ condition: 'Refurbished', price: { money: { amount: 300, currency: 'EUR' }, savingBasis: { money: { amount: 500 } } } }] } },
  { asin: 'B000000003', itemInfo: { title: { displayValue: 'Sin oferta' } } },
] } };

test('parseo de la respuesta de la API', () => {
  const [a, b, ...r] = parseItems(MOCK);
  assert.equal(r.length, 0); // el que no tiene precio se descarta
  assert.deepEqual([a.asin, a.precio, a.base, a.pct, a.cond, a.img.w], ['B000000001', 59.49, 69.99, 15, 'New', 500]);
  assert.deepEqual([b.pct, b.cond], [40, 'Refurbished']); // % calculado desde savingBasis
  assert.deepEqual(parseItems({}), []);
});

test('recolectar filtra ≥20 % y reacondicionados; tolera fallos', async () => {
  let n = 0;
  const c = { buscar: async () => { if (++n === 1) throw new Error('429'); return parseItems(MOCK); } };
  const r = await recolectar(c, () => {});
  assert.deepEqual(r.bajadas.map((i) => i.asin), ['B000000002']);
  assert.deepEqual(r.reacond.map((i) => i.asin), ['B000000002']);
  assert.ok(r.vendidos.length >= 1);
});

const env = { AMAZON_TAG: 'chollos-21', TELEGRAM_BOT_TOKEN: 't', TELEGRAM_CHANNEL: '@c' };
const ok = () => { const calls = []; return { calls, f: async (u, o) => { calls.push(JSON.parse(o.body)); return { ok: true }; } }; };

test('post: idempotente por franja y sin tag no publica', async () => {
  const { calls, f } = ok(), now = new Date('2026-12-04T05:00:00Z');
  let st = { slots: {}, n: 0, asins: [] };
  assert.equal(await publicar({ env: { ...env, AMAZON_TAG: '' }, now, st, f }), st);
  assert.equal(await publicar({ env: { ...env, TELEGRAM_CHANNEL: '' }, now, st, f }), st);
  assert.equal(calls.length, 0);
  st = await publicar({ env, now, st, f });
  assert.equal(calls.length, 1);
  assert.match(calls[0].text, /#publi/);
  assert.match(calls[0].text, /tag=chollos-21/);
  const st2 = await publicar({ env, now: new Date('2026-12-04T17:00:00Z'), st, f }); // mismo día en modo puente
  assert.equal(st2, st); assert.equal(calls.length, 1);
  await publicar({ env, now: new Date('2026-12-05T05:00:00Z'), st, f });
  assert.equal(calls.length, 2);
});

test('post modo API: 3 franjas/día, máx. 3 chollos, sin repetir ASIN', async () => {
  const { calls, f } = ok();
  const ch = Array.from({ length: 8 }, (_, i) => ({ asin: 'A' + i, titulo: 'P' + i, precio: 10, pct: 20 + i }));
  let st = { slots: {}, n: 0, asins: [] };
  st = await publicar({ env, now: new Date('2026-12-04T05:00:00Z'), st, chollos: ch, hora: '06:00', f });
  assert.equal(calls[0].text.match(/🔥/g).length, 3);
  assert.match(calls[0].text, /A7/);
  const mismo = await publicar({ env, now: new Date('2026-12-04T07:00:00Z'), st, chollos: ch, f });
  assert.equal(mismo, st);
  st = await publicar({ env, now: new Date('2026-12-04T11:00:00Z'), st, chollos: ch, f });
  assert.doesNotMatch(calls[1].text, /A7|A6|A5/);
  assert.equal(franja(new Date('2026-12-04T23:30:00Z'), 'api'), '2026-12-04-2');
});

test('sendMessage respeta retry_after', async () => {
  const esperas = []; let n = 0;
  const f = async () => (++n === 1 ? { ok: false, status: 429, json: async () => ({ parameters: { retry_after: 7 } }) } : { ok: true });
  assert.equal(await enviar('t', '@c', 'x', f, async (ms) => esperas.push(ms)), true);
  assert.deepEqual(esperas, [8000]);
});

test('build puente: páginas, divulgación, rel y sin precios', async () => {
  const root = mkdtempSync(join(tmpdir(), 'rc-'));
  const r = await build({ GSC_VERIFICATION: 'abc', INDEXNOW_KEY: 'k1' }, new Date('2026-12-04T10:00:00Z'), root);
  assert.equal(r.modo, 'puente');
  const home = readFileSync(join(root, 'dist/index.html'), 'utf8');
  assert.ok(home.includes(AVISO));
  assert.ok(home.includes('google-site-verification'));
  assert.ok(!home.includes('tag='));
  assert.ok(/rel="sponsored nofollow noopener"/.test(home));
  assert.ok(existsSync(join(root, 'dist/guias/como-saber-si-una-oferta-es-real/index.html')));
  assert.ok(existsSync(join(root, 'dist/k1.txt')));
  await assert.rejects(build({ AMAZON_TAG: 'a-21' }, new Date(), root), /OWNER/);
  const t = await build({ AMAZON_TAG: 'a-21', OWNER_NAME: 'N', OWNER_NIF: '1', OWNER_EMAIL: 'e@e.es' }, new Date(), root);
  assert.ok(readFileSync(join(root, 'dist/index.html'), 'utf8').includes('tag=a-21'));
  assert.ok(t.paginas > 15);
});
