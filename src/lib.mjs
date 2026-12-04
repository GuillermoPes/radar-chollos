// Utilidades puras: enlaces con/sin tag, selección de modo, calendario de eventos.
export const AVISO = 'En calidad de Afiliado de Amazon, obtengo ingresos por las compras adscritas que cumplen los requisitos aplicables.';
export const REL = 'sponsored nofollow noopener';
export const AMAZON = 'https://www.amazon.es';

export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const slug = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');

// Devuelve '' si no hay tag; lanza si el formato es inválido (xxxx-21).
export function tagDe(env) {
  const t = (env.AMAZON_TAG || '').trim();
  if (!t) return '';
  if (!/^[a-z0-9][a-z0-9-]*-21$/i.test(t)) throw new Error('AMAZON_TAG con formato inválido (esperado xxxx-21)');
  return t;
}

// Con tag añade ?tag=; sin tag devuelve la URL de Amazon tal cual (enlace normal, no de afiliado).
export function enlace(url, tag) {
  const u = new URL(url, AMAZON);
  if (tag) u.searchParams.set('tag', tag);
  return u.href;
}

// 'api' solo si hay tag Y las tres credenciales de la Creators API; si no, 'puente'.
export function modo(env) {
  const ok = tagDe(env) && env.CREATORS_CREDENTIAL_ID && env.CREATORS_CREDENTIAL_SECRET && env.CREATORS_VERSION;
  return ok ? 'api' : 'puente';
}

// Si hay tag, el aviso legal exige titular completo (LSSI art. 10).
export function titular(env) {
  const t = { nombre: env.OWNER_NAME || '', nif: env.OWNER_NIF || '', email: env.OWNER_EMAIL || '' };
  if (tagDe(env) && (!t.nombre || !t.nif || !t.email)) throw new Error('Con AMAZON_TAG hacen falta OWNER_NAME, OWNER_NIF y OWNER_EMAIL (LSSI)');
  return t;
}

// ---- Calendario (fechas UTC como 'YYYY-MM-DD') ----
const iso = (y, m, d) => new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10);
// n-ésimo día de la semana (0=domingo) del mes m (1-12)
const nesimo = (y, m, dow, n) => 1 + ((dow - new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 7) % 7) + 7 * (n - 1);
const suma = (f, dias) => new Date(Date.parse(f) + dias * 864e5).toISOString().slice(0, 10);

export function eventos(y) {
  const bf = iso(y, 11, nesimo(y, 11, 5, 4)); // 4.º viernes de noviembre
  return [
    { id: 'reyes', nombre: 'Reyes Magos', fecha: iso(y, 1, 6), nota: 'Última oportunidad para regalos; mira plazos de entrega.' },
    { id: 'rebajas-inv', nombre: 'Rebajas de invierno', fecha: iso(y, 1, 7), nota: 'Inicio tradicional; Amazon suele lanzar ofertas en moda y hogar.' },
    { id: 'valentin', nombre: 'San Valentín', fecha: iso(y, 2, 14), nota: 'Perfumes, joyas y tecnología para regalar.' },
    { id: 'padre', nombre: 'Día del Padre', fecha: iso(y, 3, 19), nota: 'Herramientas, tecnología y cuidado personal.' },
    { id: 'madre', nombre: 'Día de la Madre', fecha: iso(y, 5, nesimo(y, 5, 0, 1)), nota: 'Primer domingo de mayo.' },
    { id: 'rebajas-ver', nombre: 'Rebajas de verano', fecha: iso(y, 7, 1), nota: 'Inicio tradicional de las rebajas de verano.' },
    { id: 'prime-day', nombre: 'Prime Day', fecha: iso(y, 7, 15), aprox: true, nota: 'Suele ser en julio, pero Amazon anuncia las fechas con unas semanas de antelación y solo para miembros Prime.' },
    { id: 'cole', nombre: 'Vuelta al cole', fecha: iso(y, 9, 1), nota: 'Material escolar, mochilas y portátiles.' },
    { id: 'big-deal', nombre: 'Ofertas de otoño para Prime', fecha: iso(y, 10, 8), aprox: true, nota: 'Evento de octubre solo para miembros Prime; fechas por confirmar.' },
    { id: 'black-friday', nombre: 'Black Friday', fecha: bf, nota: 'Cuarto viernes de noviembre; Amazon suele empezar la semana anterior.' },
    { id: 'cyber-monday', nombre: 'Cyber Monday', fecha: suma(bf, 3), nota: 'El lunes tras el Black Friday; foco en tecnología.' },
    { id: 'navidad', nombre: 'Navidad', fecha: iso(y, 12, 25), nota: 'Pide con margen: los plazos de entrega se alargan en diciembre.' },
  ];
}

export function proximos(hoy, n = 4) {
  const d = hoy.toISOString().slice(0, 10), y = hoy.getUTCFullYear();
  return [...eventos(y), ...eventos(y + 1)].filter((e) => e.fecha >= d).sort((a, b) => a.fecha.localeCompare(b.fecha)).slice(0, n)
    .map((e) => ({ ...e, dias: Math.round((Date.parse(e.fecha) - Date.parse(d)) / 864e5) }));
}
