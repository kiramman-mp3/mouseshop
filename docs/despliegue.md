# Despliegue de Mouse Shop

Guía para pasar la tienda de la computadora a internet. El código ya está listo; faltan las cuentas, que
son del dueño de la tienda. Nada de esto se ha publicado todavía.

## Qué se necesita

| Pieza | Servicio recomendado | Costo aproximado | Para qué |
|---|---|---|---|
| Hosting de la web | Vercel Pro | US$20 al mes | Corre la tienda y el panel. El plan gratis (Hobby) no permite uso comercial. |
| Base de datos | Neon (PostgreSQL) | Gratis hasta 0,5 GB | Productos, pedidos, clientes. Con 472 productos se usa menos de 50 MB. |
| Fotos | Cloudflare R2 | Gratis hasta 10 GB, sin cobro por descargas | Las fotos de productos y comprobantes. Hoy pesan unos 300 MB. |
| Dominio | NIC.ec u otro registrador | Pago anual; un `.ec` cuesta más que un `.com` | La dirección de la tienda, por ejemplo `mouseshop.ec`. |
| Correo de avisos | Brevo, Resend, Zoho o Gmail | Gratis con límites diarios | Los avisos de pedidos. Es opcional. |

Alternativas más baratas al hosting: Railway o Render (planes de pocos dólares al mes), o un servidor propio con Coolify.
Los precios son orientativos: confírmalos en cada servicio antes de contratar.
Funcionan con las mismas variables; esta guía detalla Vercel.

## 1. Base de datos (Neon)

1. Crea un proyecto en Neon, en la región **US East (N. Virginia)**: queda cerca de Ecuador y en la misma zona que los servidores de Vercel.
2. Copia la cadena de conexión **con pooling** (el host lleva `-pooler`). Termina en `?sslmode=require`.
3. Copia la base local a la de producción. La base de producción tiene que estar vacía; el script se niega si no lo está:

   ```bash
   cd web
   docker compose up -d
   PROD_DATABASE_URL='postgres://...-pooler.../neondb?sslmode=require' bash scripts/db-to-production.sh
   ```

   Copia el esquema, los productos, las categorías, la configuración y los usuarios, incluida la cuenta del dueño
   con su misma contraseña. No copia sesiones abiertas. Deja registradas las migraciones, así que la web arranca sin
   pedir nada.

   Si se prefiere empezar de cero en vez de copiar, basta con desplegar: al primer arranque, la web crea las tablas
   con las migraciones (`prodMigrations`). Después se crea el primer usuario en `/admin` y se importa el catálogo con
   `npm run import:catalog` apuntando a la base de producción.

## 2. Fotos (Cloudflare R2)

1. En Cloudflare, crea un bucket en R2, por ejemplo `mouseshop-fotos`.
2. En **Settings → Public access**, conecta un subdominio propio (por ejemplo `fotos.mouseshop.ec`). Ese es el valor de
   `S3_PUBLIC_URL`, y es obligatorio: las fotos se sirven desde ahí, rápido y sin pasar por el servidor.
   Mientras no haya dominio propio sirve la dirección pública `https://pub-<id>.r2.dev` que da Cloudflare.
3. En **Settings → CORS policy**, permite que el panel suba fotos directo al bucket:

   ```json
   [
     {
       "AllowedOrigins": ["https://mouseshop.ec", "https://www.mouseshop.ec"],
       "AllowedMethods": ["PUT", "GET"],
       "AllowedHeaders": ["content-type"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```

4. Crea un token de API de R2 con permiso **Object Read & Write** solo para ese bucket. Anota el Access Key ID, el
   Secret Access Key y el endpoint (`https://<id-de-cuenta>.r2.cloudflarestorage.com`).
5. Crea `web/.env.production` (está en `.gitignore`, nunca se sube) con los datos del bucket y sube las fotos locales:

   ```bash
   S3_BUCKET=mouseshop-fotos
   S3_ENDPOINT=https://<id-de-cuenta>.r2.cloudflarestorage.com
   S3_REGION=auto
   S3_ACCESS_KEY_ID=...
   S3_SECRET_ACCESS_KEY=...
   S3_PUBLIC_URL=https://fotos.mouseshop.ec
   ```

   ```bash
   DRY_RUN=1 npm run media:upload   # cuenta lo que subiría
   npm run media:upload             # sube; si se corta, se vuelve a correr y sigue donde quedó
   ```

## 3. Web (Vercel)

1. Sube el repositorio a GitHub (privado) e impórtalo en Vercel.
2. En **Root Directory** elige `web`. Vercel reconoce Next.js solo; el comando de build es `npm run build`.
3. En **Settings → Functions**, elige la región `iad1` (Washington), la misma zona que la base.
4. Define las variables de entorno (sección siguiente) para **Production**.
5. Despliega desde la rama `main`. Cada fusión a `main` vuelve a publicar.
6. En **Settings → Domains**, conecta el dominio y sigue las instrucciones de DNS.

## Variables de entorno de producción

| Variable | Obligatoria | Valor |
|---|---|---|
| `DATABASE_URL` | Sí | Cadena de Neon con pooling y `?sslmode=require` |
| `PAYLOAD_SECRET` | Sí | Clave nueva, larga y aleatoria; distinta a la de desarrollo |
| `NEXT_PUBLIC_SITE_URL` | Sí | `https://mouseshop.ec` (sin barra al final) |
| `S3_BUCKET`, `S3_ENDPOINT`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | Sí | Los del bucket de R2 |
| `S3_PUBLIC_URL` | Sí | `https://fotos.mouseshop.ec` (o la dirección `r2.dev` pública del bucket). Sin ella las fotos se quedan en el disco, que en Vercel se borra. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | No | Cuenta de correo para los avisos |
| `PAYPHONE_TOKEN`, `PAYPHONE_STORE_ID` | No | Para cobrar con tarjeta (sección siguiente). Sin token, la opción "Tarjeta" no aparece. |
| `DEUNA_API_KEY`, `DEUNA_API_SECRET`, `DEUNA_POS_ID` | No | Para el cobro directo con DeUna! (sección "Pago con DeUna!"). Sin ellas se usa el QR fijo y el comprobante. |
| `DEUNA_ENV`, `DEUNA_WEBHOOK_SECRET` | No | `pruebas` para el servidor de pruebas de DeUna; la clave secreta de la dirección del aviso. |

`NEXT_PUBLIC_SITE_URL` y `S3_PUBLIC_URL` se leen al compilar: si se cambian, hay que volver a desplegar.

## Pago con tarjeta (PayPhone)

1. El dueño crea su cuenta de comercio en PayPhone Business y entra a PayPhone Developer.
2. Crea una aplicación de tipo **WEB** con el dominio de la tienda (`https://mouseshop.ec`) y la URL de respuesta
   `https://mouseshop.ec/pago/payphone`. PayPhone rechaza los pagos que vienen de otro dominio.
3. Copia el **token** y el **Store ID** a `PAYPHONE_TOKEN` y `PAYPHONE_STORE_ID` en Vercel y vuelve a desplegar.
4. Primero en el entorno de pruebas de PayPhone (ahí todo se aprueba y no se cobra): haz un pedido con "Tarjeta", págalo
   y revisa que en el panel quede "Pagado" con la autorización y los últimos 4 dígitos. Luego pasa la aplicación a producción.
5. No hace falta abrir nada más: la web confirma cada pago al instante (PayPhone reversa los que no se confirman en 5 minutos).

## Pago con DeUna!

1. El dueño afilia la tienda a DeUna Negocios (Empresas) y pide la integración por API. DeUna entrega el
   **API key**, el **API secret**, el **ID del punto de venta** y su documentación técnica.
2. Copia los tres datos a `DEUNA_API_KEY`, `DEUNA_API_SECRET` y `DEUNA_POS_ID`. Para empezar en el servidor de
   pruebas de DeUna, pon `DEUNA_ENV=pruebas`; para cobrar de verdad, déjala vacía.
3. Inventa una clave larga para `DEUNA_WEBHOOK_SECRET` y pide a DeUna que envíe los avisos de pago a
   `https://mouseshop.ec/pago/deuna/aviso/<esa clave>`. Es opcional: sin aviso, la página del pedido consulta
   el estado cada 20 segundos y al volver de la app.
4. Vuelve a desplegar y haz un pedido con "DeUna!": en el celular, el botón abre la app con el monto listo;
   en la computadora se ve el QR. Al pagar, el pedido pasa solo a "Pagado" con el número de transferencia.
5. Revisa con la documentación de DeUna que los nombres de campos coincidan con `web/src/lib/deuna.ts`. Se
   tomaron de un SDK comunitario porque la documentación oficial no es pública; si algo cambia, se ajusta ahí.

## Lo que el código ya resuelve para producción

| Tema | Cómo |
|---|---|
| Esquema de la base | Las migraciones se aplican solas al arrancar (`prodMigrations`). Se probaron en una base vacía y dan el mismo esquema que desarrollo. |
| Fotos | Sin las variables `S3_*`, se guardan en `web/media`; con ellas, en el bucket. Se probó contra un servidor compatible con S3. |
| Límite de 4,5 MB por petición en Vercel | Los comprobantes y las fotos de Miami se achican en el navegador antes de subirse (una foto de 10 MB queda en unos 500 KB). Las fotos del panel van directo al bucket. |
| Seguridad | Cabeceras `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy` y HSTS. Los secretos solo viven en las variables de entorno. |
| SEO | `sitemap.xml` y `robots.txt` usan `NEXT_PUBLIC_SITE_URL`. |

## Después de publicar

1. Entra a `https://mouseshop.ec/admin` con la cuenta del dueño y cambia la contraseña si fue compartida.
2. Revisa en Configuración los datos de pago, las tarifas y el correo para avisos (los que dicen "POR CONFIRMAR").
3. Haz un pedido de prueba con retiro en tienda y cancélalo: el stock vuelve solo.
4. Registra el sitio en Google Search Console y envía `https://mouseshop.ec/sitemap.xml`.
5. Revisa cuánto historial de restauración da el plan de Neon y, si es corto, programa una copia (`pg_dump`) semanal.
