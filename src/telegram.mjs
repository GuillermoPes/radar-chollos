// Publica en Telegram. Solo con AMAZON_TAG + token + canal. Idempotente por franja (data/state.json, solo claves y ASIN).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tagDe, modo, enlace, esc } from './lib.mjs';
import { HUBS, OTROS } from './data.mjs';
import { GUIAS } from './guias.mjs';

const ES = 'https://radarchollos.pages.dev';
// Puente: 1 franja/día. API: 3 franjas/día (UTC 0-7, 8-15, 16-23); con cron cada 6 h, la 4.ª ejecución repite franja y se omite.
export const franja = (now, m) => now.toISOString().slice(0, 10) + (m === 'api' ? `-${Math.floor(now.getUTCHours() / 8)}` : '');

export function mensajePuente(n, tag, site) {
  const items = [
    ...HUBS.map((h) => ({ t: h.nombre, f: h.frase, amz: h.path })),
    ...OTROS.map((h) => ({ t: h.nombre, f: h.frase, amz: h.path })),
    ...GUIAS.map((g) => ({ t: g.titulo, f: g.desc, amz: g.hub[1], web: `${site}/guias/${g.slug}/` })),
  ];
  const it = items[n % items.length];
  return `🔎 <b>${esc(it.t)}</b>\n${esc(it.f)}\n\n${it.web ? `📖 Guía: ${esc(it.web)}\n` : ''}👉 ${esc(enlace(it.amz, tag))}\n\n#publi`;
}

export function mensajeApi(chollos, tag, hora) {
  const l = chollos.map((c) => `🔥 <b>-${c.pct} %</b> ${esc(c.titulo.slice(0, 90))}\n${new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(c.precio)} · ${esc(enlace(`/dp/${c.asin}`, tag))}`);
  return `${l.join('\n\n')}\n\nPrecios a las ${esc(hora)}; pueden cambiar.\n#publi`;
}

// sendMessage con reintentos: respeta retry_after en 429; 5xx con espera corta.
export async function enviar(token, chat_id, text, f = fetch, dormir = (ms) => new Promise((r) => setTimeout(r, ms))) {
  for (let i = 0; i < 4; i++) {
    const r = await f(`https://api.telegram.org/bot${token}/sendMessage`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id, text, parse_mode: 'HTML', disable_web_page_preview: true }) });
    if (r.ok) return true;
    const j = await r.json().catch(() => ({}));
    if (r.status === 429) await dormir(((j.parameters?.retry_after ?? 5) + 1) * 1000);
    else if (r.status >= 500) await dormir(2000 * (i + 1));
    else throw new Error(`Telegram HTTP ${r.status} ${String(j.description || '').replaceAll(token, '***').slice(0, 150)}`);
  }
  throw new Error('Telegram: reintentos agotados');
}

// Devuelve el nuevo estado (o el mismo si no se publicó).
export async function publicar({ env, now, st, chollos = [], hora = '', f, dormir }) {
  const tag = tagDe(env), { TELEGRAM_BOT_TOKEN: token, TELEGRAM_CHANNEL: canal } = env;
  if (!tag || !token || !canal) { console.log('post: falta AMAZON_TAG, token o canal; nada que hacer'); return st; }
  const m = chollos.length ? 'api' : 'puente', k = franja(now, m);
  if (st.slots[k]) { console.log('post: franja ya publicada', k); return st; }
  const site = (env.SITE_URL || ES).replace(/\/+$/, '');
  let text, asins = st.asins;
  if (m === 'api') {
    const nuevos = chollos.filter((c) => !st.asins.includes(c.asin)).sort((a, b) => b.pct - a.pct).slice(0, 3);
    if (!nuevos.length) return st;
    text = mensajeApi(nuevos, tag, hora); asins = [...nuevos.map((c) => c.asin), ...st.asins].slice(0, 90);
  } else text = mensajePuente(st.n, tag, site);
  if (text.length >= 4096) throw new Error('mensaje demasiado largo');
  await enviar(token, canal, text, f, dormir);
  const slots = Object.fromEntries([...Object.keys(st.slots), k].slice(-40).map((x) => [x, 1]));
  return { slots, n: st.n + 1, asins };
}

if (process.argv[1]?.endsWith('telegram.mjs')) {
  const env = process.env, ruta = 'data/state.json';
  const st = JSON.parse(readFileSync(ruta, 'utf8'));
  const ch = existsSync('out/chollos.json') ? JSON.parse(readFileSync('out/chollos.json', 'utf8')) : { chollos: [] };
  const nuevo = await publicar({ env, now: new Date(), st, chollos: modo(env) === 'api' ? ch.chollos : [], hora: ch.hora });
  if (nuevo !== st) { writeFileSync(ruta, JSON.stringify(nuevo, null, 1) + '\n'); console.log('post: publicado'); }
}
