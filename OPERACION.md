# Radar de Chollos: guía del dueño

Web: https://radarchollos.pages.dev · Código: https://github.com/GuillermoPes/radar-chollos · Canal: https://t.me/elradardechollos

## Qué hace
Web estática (16 páginas en modo puente) + canal de Telegram de chollos de Amazon España, monetizados con Amazon Afiliados. Workflow `build`: cada 6 h (05:30, 11:30, 17:30, 23:30 UTC) y en cada push pasa tests, construye, despliega en Cloudflare Pages (`radarchollos`, wrangler 4.171.0), publica en Telegram e IndexNow (solo la ejecución de la mañana) y hace commit de `data/state.json` (solo claves de franja y ASIN, nunca precios).
Lanzar a mano: `gh workflow run build.yml --repo GuillermoPes/radar-chollos`.

## Dos modos (se eligen solos)
- **Puente** (por defecto): sin credenciales de la API. Enlaces a páginas reales de amazon.es (rankings por categoría, ofertas del día, Renewed, segunda mano; verificadas con `npm run verify`), regalos por precio, calendario de eventos (fechas calculadas) y 6 guías. Telegram: máx. 1 post/día, rotando hub o guía.
- **API**: requiere `AMAZON_TAG` + `CREATORS_CREDENTIAL_ID` + `CREATORS_CREDENTIAL_SECRET` + `CREATORS_VERSION` (3.2 para España/UE). Añade «Bajadas» (≥ 20 %), «Reacondicionados», «Lo más vendido» y fichas `/chollo/<asin>-<slug>/` con hora y aviso de Amazon. Se reconstruye cada 6 h. Telegram: máx. 3 posts/día (franjas UTC 0-7, 8-15, 16-23) con los mejores % sin repetir ASIN. Si la API falla, el build vuelve a modo puente. Los precios solo viven en `dist/` (nunca en git; máx. 6 h de antigüedad).

## Activar el tag (afiliados)
1. Rellena `OWNER_NAME`, `OWNER_NIF`, `OWNER_EMAIL` (el build FALLA con tag si falta alguno: LSSI).
2. `gh secret set AMAZON_TAG --repo GuillermoPes/radar-chollos` (formato `xxxx-21`), y lanza el workflow.
Salen los enlaces con `?tag=`, `rel="sponsored nofollow noopener"` y Telegram empieza a publicar (sin tag, no publica nada). Secrets del canal ya puestos: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHANNEL` (@elradardechollos), `TELEGRAM_CHANNEL_URL`. Variable `GSC_VERIFICATION` ya puesta.

## Creators API (sustituye a PA-API 5)
- Credenciales: Associates Central → Tools → Creators API (solo el titular de la cuenta): Credential ID, Secret y Version (EU = 3.2). Token OAuth `client_credentials` (scope `creatorsapi::default`), dura 3600 s. Endpoint de datos `https://creatorsapi.amazon/catalog/v1/`, cabecera `x-marketplace: www.amazon.es`.
- **Umbral de acceso: 10 ventas cualificadas en los últimos 30 días** (prerrequisito en la doc oficial, https://affiliate-program.amazon.com/creatorsapi/docs/en-us/introduction); el acceso se pierde si no hay ventas durante 30 días. Debes estar dado de alta en Afiliados de amazon.es.
- Pendientes / límites (no inventados):
  - `condition` solo admite `Any`/`New` en SearchItems: «Reacondicionados» busca por palabra clave y filtra por la condición del listing; el resultado depende de que la API devuelva esos listings.
  - No hay orden por ventas: «Lo más vendido» usa `sortBy: Featured` por `searchIndex` y ordena por `salesRank` si viene. Pendiente de validar los `searchIndex` válidos de ES y `browseNodeId` reales con credenciales.
  - Cliente y parseo probados solo con respuestas mock con la forma de la doc; falta una prueba real. La doc no detalla todos los campos de `offersV2` (p. ej. forma exacta de `condition`).

## Dar de alta en Afiliados
Web `https://radarchollos.pages.dev` (o dominio propio) y canal Telegram https://t.me/elradardechollos como fuentes de tráfico. Descripción del canal (obligatoria): «En calidad de Afiliado de Amazon, obtengo ingresos por las compras adscritas que cumplen los requisitos aplicables.» Los posts llevan `#publi`.
Cuenta de Afiliados: hacen falta 3 ventas en 180 días para mantenerla aprobada (según condiciones vigentes; compruébalo).

## SEO
Sitemap, robots, RSS de guías (`/rss.xml`), JSON-LD (ItemList; Product/Offer solo en fichas API con precio vigente), IndexNow (`INDEXNOW_KEY`) y meta de Google si hay `GSC_VERIFICATION`.
