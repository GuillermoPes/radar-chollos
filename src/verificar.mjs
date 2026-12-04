// Comprueba (GET, sin leer el contenido) que las URLs de amazon.es de la web existen. Uso: npm run verify
import { todasLasRutas, regaloUrl, PARA, TRAMOS } from './data.mjs';
import { AMAZON } from './lib.mjs';

const rutas = [...todasLasRutas(), regaloUrl(PARA[0][1], TRAMOS[0]), regaloUrl(PARA[5][1], TRAMOS[4])];
let mal = 0;
for (const p of rutas) {
  let s = 0;
  for (let i = 0; i < 3 && s !== 200; i++) { // Amazon devuelve 503 intermitentes a clientes automáticos
    await new Promise((r) => setTimeout(r, 2500));
    s = (await fetch(AMAZON + p, { redirect: 'follow', signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0 Safari/537.36', 'accept-language': 'es-ES,es;q=0.9' } }).catch(() => ({ status: 0 }))).status;
  }
  if (s !== 200) mal++;
  console.log(s, p);
}
console.log(mal ? `${mal} URLs no devuelven 200` : `OK: ${rutas.length} URLs devuelven 200`);
process.exit(mal ? 1 : 0);
