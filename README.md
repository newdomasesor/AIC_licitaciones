# Monitor de Licitaciones SNC — Asesores Integrales Corp, C.A. (AIC)

Revisa diariamente el listado de "Llamados a Concurso" del Sistema Integrado
SNC, detecta cuáles son **nuevos** desde la última revisión, evalúa cuáles
clientes de AIC aplican por rubro/palabras clave, y envía un **correo**
con el resumen.

## ⚠️ Aviso importante antes de usarlo

El sitio `sistemaintegrado.snc.gob.ve` tiene su `robots.txt` configurado
para **no permitir acceso automatizado**. Esto no lo hace ilegal per se,
pero sí implica que:

- Es tu responsabilidad como usuario decidir ejecutar este scraper.
- El cron está configurado para correr **una sola vez al día** (no en loop),
  para minimizar el impacto sobre el servidor.
- Si el sitio cambia de estructura, bloquea la IP del servidor, o exige
  login para ver el listado, el scraper dejará de funcionar y habrá que
  ajustarlo (o considerar una vía alterna, como pedir al SNC un canal
  oficial de notificaciones).

**No pude leer el HTML real de la página** porque mi herramienta de
navegación respeta ese mismo `robots.txt`. El scraper (`lib/scraper.js`)
está escrito de forma genérica: recorre todas las tablas y filas de la
página y evalúa el texto completo de cada fila. Es razonablemente robusto,
pero **debe calibrarse** con el HTML real. Ver sección "Calibrar el
scraper" más abajo.

## Marca

El correo (`lib/email.js`) ya está diseñado con la paleta extraída de tu
logo:

- Azul marino: `#0f2743` (encabezado y textos principales)
- Dorado: `#b8935d` (acentos, enlaces, línea divisoria)
- Fondo claro: `#f4f6f8`

El logo está incluido en `assets/logo_AIC.png`. Para que aparezca dentro
del correo (los correos no pueden leer imágenes locales), súbelo a algún
lugar con URL pública — por ejemplo, un repositorio de GitHub, Vercel
Blob, o tu propia web — y coloca esa URL en la variable de entorno
`ALERTA_LOGO_URL`. Si la dejas vacía, el correo se envía igual, solo sin
el logo en el encabezado (el nombre y colores de AIC sí se muestran).

## Qué incluye

- `lib/scraper.js` — obtiene y parsea el listado de llamados.
- `lib/matcher.js` — compara cada llamado contra `config/clientes.json` por
  palabras clave/rubro.
- `lib/store.js` — recuerda qué llamados ya se notificaron (usando Vercel
  KV), para no repetir alertas.
- `lib/email.js` — arma y envía el correo con Resend.
- `api/cron/check.js` — el endpoint que Vercel ejecuta diariamente.
- `config/clientes.json` — **edítalo tú mismo** para agregar/quitar
  clientes y sus rubros/palabras clave.

## Paso 1 — Calibrar el scraper (recomendado antes de desplegar)

1. Abre `https://sistemaintegrado.snc.gob.ve/index.php/llamadoxterno` en tu
   navegador (inicia sesión si el sistema lo requiere para ver el listado).
2. Click derecho → "Ver código fuente" → copia todo el HTML.
3. Guárdalo en un archivo, o pégamelo en nuestra próxima conversación, y te
   ajusto los selectores exactos en `lib/scraper.js` (número de proceso,
   ente contratante, fecha límite de entrega, rubro/categoría, etc. como
   campos separados en vez de un solo bloque de texto).
4. Mientras tanto, puedes probar el scraper genérico así:

```bash
npm install
node scripts/run-local.js
```

Esto imprime en consola lo que el scraper logra extraer, sin enviar correo.

## Paso 2 — Configurar los clientes

Edita `config/clientes.json`. Cada cliente tiene una lista de `rubros`
(palabras o frases clave). Si cualquiera de esas palabras aparece en el
texto de un llamado, ese cliente se marca como "aplica". Agrega, quita o
ajusta libremente — mientras más específicas las palabras clave, menos
falsos positivos.

## Paso 3 — Crear cuentas necesarias

### Resend (envío de correo)
1. Crea cuenta en https://resend.com (ya la usaste antes para NewDom, crea una nueva cuenta u organización para AIC si prefieres separarlas).
2. Verifica tu dominio (o usa el dominio de prueba de Resend para arrancar).
3. Genera un API Key.

### Vercel KV (para no repetir alertas del mismo llamado)
1. En tu proyecto de Vercel → pestaña **Storage** → **Create Database** →
   **KV**.
2. Conéctala a este proyecto. Vercel agrega automáticamente las variables
   `KV_REST_API_URL` y `KV_REST_API_TOKEN` (entre otras).

## Paso 4 — Variables de entorno

Copia `.env.example` a `.env` (para pruebas locales) y en Vercel
(**Settings → Environment Variables**) agrega:

- `RESEND_API_KEY`
- `ALERTA_EMAIL_FROM`
- `ALERTA_EMAIL_DESTINO` (tu correo, o varios separados por coma si Resend
  lo soporta en tu plan)
- `CRON_SECRET` (cualquier string aleatorio largo, para proteger el
  endpoint de llamadas externas no autorizadas)
- Las de Vercel KV (se agregan solas al conectar la base de datos)

## Paso 5 — Desplegar

```bash
npm install
vercel deploy --prod
```

El archivo `vercel.json` ya define el cron:

```json
{ "crons": [{ "path": "/api/cron/check", "schedule": "0 11 * * *" }] }
```

`0 11 * * *` = todos los días a las **11:00 UTC = 7:00 AM hora de
Venezuela**. Ajusta la hora si prefieres otra (recuerda que Vercel Cron
usa siempre UTC).

> Nota: los Cron Jobs de Vercel están disponibles en el plan Hobby con
> ejecución diaria; para más de una vez al día se requiere plan Pro.
> Como pediste solo 1 vez al día, el plan gratuito alcanza.

## Paso 6 — Probar manualmente

Una vez desplegado, puedes forzar una ejecución visitando (o con curl):

```
https://tu-proyecto.vercel.app/api/cron/check
```

con el header `Authorization: Bearer TU_CRON_SECRET`.

## Sobre WhatsApp (pendiente, según acordamos)

Quedó fuera por ahora. Cuando quieras agregarlo, lo más simple dado lo que
ya exploramos antes es Twilio WhatsApp: se agregaría un módulo
`lib/whatsapp.js` análogo a `lib/email.js`, llamado desde
`api/cron/check.js`. Aviso cuando quieras retomarlo.

## Próximos ajustes sugeridos

- Calibrar selectores exactos del scraper (Paso 1).
- Revisar si el listado del SNC pagina resultados (si hay más de una
  página, hay que recorrerlas todas — actualmente el scraper solo lee la
  primera carga de la página).
- Confirmar si el listado requiere sesión iniciada para mostrarse completo.
