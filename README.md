# 🐭 Mouse Shop

[![Next.js](https://img.shields.io/badge/Next.js-16.4-000000?style=flat-square&logo=nextdotjs)](https://nextjs.org)
[![Payload CMS](https://img.shields.io/badge/Payload_CMS-3.94-000000?style=flat-square&logo=payloadcms)](https://payloadcms.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![Node.js](https://img.shields.io/badge/Node.js-22.23%2B-5FA04E?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![Vercel](https://img.shields.io/badge/Despliegue-Vercel_(listo,_sin_publicar)-000000?style=flat-square&logo=vercel)](https://vercel.com)

**Mouse Shop** es la tienda en línea y el panel de administración de una tienda de ropa, calzado, accesorios y tecnología de Quero (Tungurahua, Ecuador). Los clientes ven el catálogo, compran sin crear cuenta con envío a todo el país y piden productos por encargo desde Miami. El dueño administra productos, stock, pedidos y cotizaciones desde un panel en español.

El proyecto nace del grupo de WhatsApp donde la tienda publica hoy sus productos. Las 475 fotos de ese grupo se analizaron y se convirtieron en el catálogo inicial. Por ahora funciona solo en local, con esos productos publicados como demostración.

> [!TIP]
> Para verlo funcionando en local, con Docker Desktop abierto:
> ```bash
> cd web && cp .env.example .env && docker compose up -d && npm install && npm run dev
> ```
> Con el catálogo importado, `npm run seed:demo` publica los productos con tallas y deja una configuración de ejemplo.
> Luego abre `http://localhost:3000` (web) y `http://localhost:3000/admin` (panel).

---

## 📋 Descripción

### ¿Qué problema resuelve?

La tienda vende por un grupo de WhatsApp. Los productos se pierden entre mensajes, los precios casi nunca están escritos, el stock no se lleva en ningún lado y los pedidos desde Miami se cotizan a mano. Este proyecto ordena todo eso en un catálogo con stock, pedidos con estados y cotizaciones con un cálculo fijo.

### ¿Qué hace?

1. Lee el export del grupo de WhatsApp, junta cada foto con su texto y la clasifica por categoría, marca, público, talla y precio (`catalogo/`).
2. Importa ese catálogo al panel como productos en borrador, con sus fotos redimensionadas y la ficha técnica de los productos de tecnología.
3. El dueño revisa el catálogo en el panel: pone precio y stock a muchos productos a la vez en la revisión rápida, separa las fotos con varios productos y publica.
4. El cliente navega la tienda: portada de inicio con el sello de la tienda, catálogo con filtros y búsqueda, y ficha de cada producto con selector de talla.
5. Compra sin cuenta: el servidor recalcula precio, cupón y envío, reserva el stock y crea el pedido con un número propio (`MS-261204-7KQ3`).
6. En la página de su pedido, el cliente ve el estado y cómo pagar: con tarjeta en la página de PayPhone o en la app DeUna! (las dos se confirman solas), o con una transferencia, subiendo la foto del comprobante.
7. Las solicitudes desde Miami se hacen desde la web, reciben un código `MIA-XXXXXX` y se siguen con ese código y el celular.
8. El dueño ve en el inicio del panel lo que tiene que atender: pedidos, comprobantes, solicitudes de Miami y productos sin precio.
9. Cada vez que cambia el estado de un pedido, el cliente recibe un correo (si dejó su correo) y el dueño puede avisarle por WhatsApp con el mensaje ya escrito.

### ¿Para quién está pensado?

Para el dueño y los vendedores de la tienda, que administran todo desde el panel, y para sus clientes de todo el Ecuador, que compran desde el celular.

---

## 📸 Capturas

| | |
|---|---|
| <img width="420" src="docs/capturas/inicio.png" alt="Inicio de Mouse Shop"><br><sub>Inicio: portada con el sello de la tienda y acceso rápido al catálogo y WhatsApp.</sub> | <img width="420" src="docs/capturas/inicio-movil.png" alt="Inicio en el celular"><br><sub>El mismo inicio adaptado al celular.</sub> |
| <img width="420" src="docs/capturas/producto.png" alt="Ficha de un iPhone"><br><sub>Ficha de producto con ficha técnica y botón de WhatsApp cuando no hay precio.</sub> | <img width="420" src="docs/capturas/checkout.png" alt="Checkout"><br><sub>Checkout sin cuenta: datos, entrega, pago y resumen con el total en vivo.</sub> |
| <img width="420" src="docs/capturas/pedido.png" alt="Página del pedido"><br><sub>Página del pedido: estado, instrucciones de DeUna! y subida del comprobante.</sub> | <img width="420" src="docs/capturas/miami.png" alt="Pedidos desde Miami"><br><sub>Pedidos desde Miami: formulario y calculadora de estimado.</sub> |
| <img width="420" src="docs/capturas/panel.png" alt="Inicio del panel"><br><sub>Inicio del panel con lo que hay que atender hoy (usuario de prueba).</sub> | <img width="420" src="docs/capturas/panel-productos.png" alt="Lista de productos en el panel"><br><sub>Lista de productos con miniaturas.</sub> |
| <img width="420" src="docs/capturas/panel-revision.png" alt="Revisión rápida del catálogo"><br><sub>Revisión rápida: precio, oferta, stock por talla y estado de muchos productos en una pantalla. La fila amarilla tiene cambios sin guardar.</sub> | <img width="420" src="docs/capturas/panel-avisar-whatsapp.png" alt="Pedido con botón de aviso por WhatsApp"><br><sub>Pedido en el panel con el botón "Avisar por WhatsApp" (datos de prueba).</sub> |

---

## ✨ Características

- **Catálogo desde WhatsApp**: los scripts de `catalogo/tools/` convierten el export del grupo en un catálogo clasificado (CSV, JSON y fotos ordenadas en carpetas).
- **Importación como borradores**: `npm run import:catalog` crea categorías, marcas, fotos y productos sin publicarlos. Se puede correr varias veces sin duplicar nada.
- **Ficha técnica de tecnología**: condición (nuevo, sellado, open box, usado), capacidad, % de batería, ciclos de carga, chip físico o eSIM, estado físico, garantía y lo que incluye.
- **Variantes con stock**: cada producto tiene filas de talla y color con su propio stock y SKU.
- **Pedidos con totales automáticos**: subtotal y total se recalculan al guardar, y cada pedido recibe un número como `MS-261204-7KQ3`.
- **Pedidos desde Miami**: solicitud con enlace o foto del producto, cotización con desglose, anticipo, pagos con comprobante y un historial de estados que se llena solo.
- **Roles**: el dueño administra todo; el vendedor ve pedidos, stock y solicitudes, pero no cambia la configuración ni los usuarios.
- **Configuración sin tocar código**: datos de DeUna!, cuentas bancarias, tarifas de Servientrega por zona y valores por defecto de la cotización de Miami.
- **Animación y desplazamiento suave**: animación de entrada con GSAP y scroll suave con Lenis que respetan la preferencia de "reducir movimiento".
- **Catálogo con filtros**: por categoría y subcategoría, talla (solo las que tienen stock, agrupadas por sistema), marca, público, solo con precio y orden; búsqueda por nombre o marca; paginación.
- **Ficha de producto**: galería con zoom, selector de talla con stock, ficha técnica para tecnología, productos relacionados y datos estructurados para Google.
- **Carrito, cuentas y checkout**: el carrito vive en el navegador; el cliente puede comprar como invitado o iniciar sesión / crear cuenta (`/cuenta`) para guardar direcciones, elegir entrega y método de pago preferido, confirmar su correo electrónico y revisar su historial de pedidos. El servidor siempre recalcula precios, cupones y envío y reserva el stock en una transacción.
- **Seguimiento sin cuenta**: el pedido se abre con un enlace secreto; los pedidos de Miami, con código y celular.
- **Inicio del panel**: ventas del día y del mes, pedidos por atender, comprobantes por revisar, solicitudes de Miami, productos sin precio, stock bajo (con el límite en Configuración) y los productos más vistos.
- **Revisión rápida del catálogo**: en `/admin/revision`, una fila por producto con foto, precio, oferta, stock por talla y estado; se guarda con Enter. Filtra sin precio, con tallas agotadas o borradores, y muestra primero los más vistos.
- **Pago con tarjeta (PayPhone)**: el cliente paga en la página segura de PayPhone y la web confirma el pago al volver; el pedido pasa solo a "Pagado" si el monto coincide. La opción aparece cuando se configura el token de la tienda.
- **Cobro directo con DeUna!**: en el celular, un botón abre la app DeUna! con el monto listo; en la computadora se muestra el QR y un código. La web consulta el estado y el pedido pasa solo a "Pagado" con el número de transferencia. Sin las credenciales de DeUna Negocios, sigue el QR fijo con comprobante.
- **Lista para producción**: fotos en un bucket compatible con S3 (Cloudflare R2), migraciones probadas en una base vacía, scripts para copiar la base y las fotos, fotos achicadas en el navegador antes de subirse y cabeceras de seguridad.
- **Avisos de pedidos**: correo al cliente cuando pide y en cada cambio de estado (con la guía de Servientrega al enviar), correo a la tienda por cada pedido o solicitud de Miami, y un botón "Avisar por WhatsApp" en el panel con el mismo texto.
- **Visitas por producto**: se cuentan una vez por sesión del navegador, sin contar recargas ni buscadores.
- **Marca propia**: colores, tipografías y logos de `brand/` convertidos en tokens de Tailwind y componentes (botón, precio, etiquetas, tallas, tarjeta de producto).

---

## 🛠️ Tecnologías Utilizadas

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript 5.7, Tailwind CSS 4, fuentes Alfa Slab One (local) e Inter, íconos `lucide-react`.
- **Animación**: GSAP 3.15 con `@gsap/react` y Lenis para el desplazamiento suave.
- **Backend y panel**: Payload CMS 3.94 dentro de Next.js, editor Lexical, `sharp` para redimensionar fotos y `@payloadcms/email-nodemailer` para los correos.
- **Base de datos**: PostgreSQL 17 (en Docker para desarrollo) con migraciones de Payload.
- **Pruebas**: Vitest 4 con Testing Library (lógica, componentes y pruebas contra la base) y Playwright 1.63 (flujos en el navegador).
- **Herramientas del catálogo**: Python 3 (solo biblioteca estándar).
- **Pagos**: PayPhone (botón de pago por redirección) para tarjetas y la API de pagos de DeUna Negocios para DeUna!.
- **Despliegue**: preparado para Vercel, Neon y Cloudflare R2 con `@payloadcms/storage-s3`; sin publicar (ver la sección Despliegue).

---

## 🏗️ Arquitectura

```mermaid
graph TD
  WA[Export del grupo de WhatsApp] --> PY[catalogo/tools: parse_chat.py y build_catalog.py]
  PY --> CJ[catalogo.json y fotos/]
  CJ --> IMP[web: npm run import:catalog]
  IMP --> PL[Payload CMS]
  ADM[Dueño y vendedores en /admin] --> PL
  CLI[Clientes en la web] --> NX[Next.js: inicio, catálogo, ficha, Miami]
  CLI --> CART[Carrito en el navegador]
  CART --> ACT[Server actions: checkout, comprobante, solicitud Miami]
  NX --> Q[src/lib/store: consultas]
  Q --> PL
  ACT --> ORD[src/lib/store/order.ts: precio, cupón, envío y stock]
  ORD --> PL
  PL --> DB[(PostgreSQL)]
  PL --> MED[Fotos en web/media]
  ORD --> LIB[src/lib: reglas puras de envío, cupones, cotización]
```

La web y el panel son una sola aplicación Next.js: Payload vive dentro de ella y expone el panel en `/admin` y la API en `/api`. La lógica que no depende de la base (envío, cupones, cotización, tallas, códigos) está en funciones puras de `src/lib/`, con sus propias pruebas. Todo lo que toca dinero o stock se calcula en el servidor: el navegador solo manda producto, talla y cantidad.

---

## 📁 Estructura del Proyecto

```bash
mouseshop/
├── brand/                      # Marca: logos SVG y PNG, fuente, generador y guía de uso
│   ├── build_logos.py          # Genera los logos con las letras convertidas a trazos
│   └── logo/                   # Logo principal, sello, monograma y favicon
├── catalogo/                   # Catálogo extraído del grupo de WhatsApp
│   ├── catalogo.csv            # Una fila por foto (abre en Excel)
│   ├── catalogo.json           # Lo mismo en JSON, lo usa el importador
│   ├── fotos/                  # Fotos por categoría (no se sube a git: se regenera)
│   └── tools/                  # parse_chat.py, build_catalog.py, gen_html.py y notas de cada foto
├── .gitattributes              # Finales de línea LF para los archivos que genera Payload
├── DECISIONES.md               # Registro de cada decisión del proyecto y su motivo
├── DESIGN.md                   # Especificación del sistema de diseño (tokens, tipografía, superficies y estados)
├── docs/
│   ├── capturas/               # Imágenes de este README
│   ├── despliegue.md           # Guía para publicar: Vercel, Neon, R2, dominio, PayPhone y DeUna!
│   └── plan-implementacion.md  # Plan por fases, decisiones y pendientes
└── web/                        # Aplicación Next.js + Payload
    ├── docker-compose.yml      # PostgreSQL local
    ├── scripts/db-to-production.sh # Copia la base local a una base de producción vacía
    ├── .env.example            # Variables de entorno de ejemplo
    ├── src/
    │   ├── access/             # Reglas de acceso por rol (dueño, vendedor)
    │   ├── app/(frontend)/     # Tienda: inicio, catalogo, producto, checkout, cuenta (entrar, crear, verificar), pedido, pago (PayPhone y aviso de DeUna!), miami, tienda, envios, sitemap
    │   ├── app/(payload)/      # Panel /admin, API y estilos del panel (custom.scss)
    │   ├── app/robots.ts       # robots.txt
    │   ├── collections/        # Productos, categorías, marcas, fotos, comprobantes privados, clientes, pedidos, cupones, Miami, usuarios
    │   ├── components/admin/   # Inicio del panel, logo, miniaturas, aviso por WhatsApp y revisión rápida (review/)
    │   ├── components/catalog/ # Vista de catálogo y barra de filtros
    │   ├── components/home/    # Hero y cinta de marcas
    │   ├── components/product/ # Galería y caja de compra
    │   ├── components/store/   # Encabezado, pie, carrito lateral, botón de WhatsApp
    │   ├── components/ui/      # Botón, logo, precio, etiquetas, tallas, tarjeta de producto
    │   ├── fields/slug.ts      # Slug automático y único
    │   ├── globals/Settings.ts # Configuración de la tienda
    │   ├── lib/                # Envío y cupones, stock, tallas, cotización Miami, avisos, revisión, PayPhone, DeUna!, fotos en la nube, validación de imágenes, códigos, WhatsApp, formato
    │   ├── lib/cart/           # Carrito: reglas y estado guardado en el navegador
    │   ├── lib/store/          # Consultas y caché de la tienda, sesiones y cuentas de clientes, pedidos, pago con tarjeta, cobro con DeUna! y solicitudes de Miami
    │   ├── migrations/         # Migraciones de la base para producción
    │   ├── scripts/            # importCatalog.ts, seedDemo.ts y uploadMedia.ts (fotos al bucket)
    │   └── payload.config.ts   # Configuración de Payload
    └── tests/
        ├── int/                # Pruebas de Vitest (reglas puras y contra la base)
        ├── e2e/                # Playwright: inicio, compra completa, tarjeta, DeUna!, Miami, filtros, revisión y panel
        └── helpers/            # Usuario y producto de prueba que se borran solos, y PayPhone y DeUna! simulados
```

---

## 💻 Requisitos del Sistema

- Node.js 22.23.5 o superior (también 24.22.3+ o 26.13.1+, según `engines`) y npm.
- Docker Desktop, para la base de datos local.
- Python 3, solo para regenerar el catálogo desde el export de WhatsApp.
- Google Chrome o el Chromium de Playwright, para las pruebas en el navegador.
- Solo en producción: una base PostgreSQL administrada (Neon o Supabase), un almacenamiento de imágenes (Cloudinary o Cloudflare R2) y el hosting.

---

## ⚙️ Instalación y Configuración

1. Clona el repositorio y entra a la aplicación:

   ```bash
   git clone <url-del-repositorio> mouseshop
   cd mouseshop/web
   ```

2. Crea el archivo de entorno y genera una clave para `PAYLOAD_SECRET`:

   ```bash
   cp .env.example .env
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

   | Variable | Para qué sirve |
   |---|---|
   | `DATABASE_URL` | Conexión a PostgreSQL. La de `.env.example` apunta a la base de `docker-compose.yml`. |
   | `PAYLOAD_SECRET` | Firma las sesiones del panel. Debe ser larga y aleatoria. |
   | `NEXT_PUBLIC_SITE_URL` | Dirección pública de la web, para los enlaces de los correos y el SEO. En local, `http://localhost:3000`. |
   | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Opcionales. Servidor de correo para los avisos (Gmail con contraseña de aplicación, Brevo, Resend, Zoho...). Sin `SMTP_HOST`, los correos solo se escriben en la consola. |

   Los secretos van solo en `.env`, que está en `.gitignore`. Nunca se suben al repositorio.

3. Levanta la base de datos:

   ```bash
   docker compose up -d
   ```

4. Instala las dependencias:

   ```bash
   npm install
   ```

5. Arranca en modo desarrollo y crea el primer usuario en `http://localhost:3000/admin`, con el rol **Dueño**:

   ```bash
   npm run dev
   ```

6. Opcional: importa el catálogo. Necesita `catalogo/fotos/`, que se genera con las herramientas de `catalogo/tools/` a partir del export de WhatsApp:

   ```bash
   IMPORT_DRY_RUN=1 npm run import:catalog   # simula, sin escribir
   npm run import:catalog                    # importa como borradores
   ```

---

## 🚀 Uso y Ejecución

### Desarrollo

```bash
cd web
docker compose up -d
npm run dev
```

En desarrollo, Payload sincroniza el esquema de la base solo cada vez que cambian las colecciones.

### Producción local

```bash
cd web
npm run build
npm run start
```

En producción, las migraciones de `src/migrations/` se aplican al arrancar.

### Scripts

Todos se corren desde `web/`.

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo en `http://localhost:3000` |
| `npm run devsafe` | Borra la caché `.next` y arranca el servidor de desarrollo |
| `npm run build` | Compila para producción |
| `npm run start` | Sirve la versión compilada |
| `npm run lint` | Revisa el código con ESLint |
| `npm run test:int` | Pruebas de Vitest (necesita la base levantada) |
| `npm run test:e2e` | Pruebas de Playwright; con `PW_CHANNEL=chrome` usa el Chrome instalado |
| `npm test` | Corre las dos suites de pruebas |
| `npm run import:catalog` | Importa `catalogo/catalogo.json` como productos en borrador |
| `npm run seed:demo` | Publica los productos importados con una variante por talla (stock 1), marca 12 destacados y carga una configuración de ejemplo |
| `npm run generate:types` | Regenera `src/payload-types.ts` después de cambiar colecciones |
| `npm run generate:importmap` | Regenera el mapa de componentes del panel |
| `npm run payload -- migrate:create <nombre>` | Crea una migración nueva |
| `npm run media:upload` | Sube `web/media` al bucket de producción (lee `.env.production`; `DRY_RUN=1` solo cuenta) |
| `bash scripts/db-to-production.sh` | Copia la base local a una base de producción vacía (`PROD_DATABASE_URL`) |
| `PAYPHONE_E2E=1 npm run test:e2e` | Incluye la prueba del pago con tarjeta; el servidor debe arrancar con `PAYPHONE_TOKEN=TOKEN-PRUEBA` y `PAYPHONE_API_URL=http://localhost:9200/api/button` |
| `DEUNA_E2E=1 npm run test:e2e -- deuna` | Prueba del cobro con DeUna!; el servidor debe arrancar con `DEUNA_API_KEY=KEY-PRUEBA`, `DEUNA_API_SECRET=SECRETO-PRUEBA`, `DEUNA_POS_ID=462` y `DEUNA_API_URL=http://localhost:9300` |

---

## ☁️ Despliegue

El código está listo para publicar, pero todavía no se publicó: faltan las cuentas del dueño. La guía paso a paso está en `docs/despliegue.md`. El stack recomendado es Vercel Pro (el plan gratis no permite uso comercial), Neon para PostgreSQL y Cloudflare R2 para las fotos.

| Variable | Obligatoria | Valor |
|---|---|---|
| `DATABASE_URL` | Sí | Conexión a la base de producción (con pooling) |
| `PAYLOAD_SECRET` | Sí | Clave aleatoria distinta a la de desarrollo |
| `NEXT_PUBLIC_SITE_URL` | Sí | Dominio de la tienda, por ejemplo `https://mouseshop.ec` |
| `S3_BUCKET`, `S3_ENDPOINT`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_PUBLIC_URL` | Sí | Bucket de fotos y su dominio público |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | No | Cuenta de correo para los avisos |
| `PAYPHONE_TOKEN`, `PAYPHONE_STORE_ID` | No | Cobro con tarjeta |
| `DEUNA_API_KEY`, `DEUNA_API_SECRET`, `DEUNA_POS_ID` | No | Cobro directo con DeUna! |
| `DEUNA_ENV`, `DEUNA_WEBHOOK_SECRET` | No | `pruebas` para el servidor de pruebas de DeUna; clave secreta de la dirección del aviso |

Las migraciones se aplican solas al arrancar. Para llevar lo hecho en local: `scripts/db-to-production.sh` copia la base y `npm run media:upload` sube las fotos.

---

## 🧭 Recorrido de la tienda

| Ruta | Qué hay |
|---|---|
| `/` | Inicio con portada de marca, categorías, recién llegados, marcas, tecnología, Miami y cómo llegar |
| `/catalogo` y `/catalogo/<categoría>` | Catálogo con filtros (`?talla=`, `?marca=`, `?publico=`, `?conprecio=1`, `?orden=`), búsqueda (`?q=`) y paginación |
| `/producto/<slug>` | Ficha del producto |
| `/checkout` | Finalizar compra (invitado o con cuenta, direcciones y método de pago guardados) |
| `/cuenta`, `/cuenta/entrar`, `/cuenta/crear`, `/cuenta/verificar` | Portal del cliente: inicio de sesión, registro con confirmación por correo, direcciones guardadas, preferencias e historial de pedidos |
| `/pedido/<número>?t=<token>` | Estado del pedido, cómo pagar y subida del comprobante |
| `/miami` | Formulario de pedidos desde Miami y calculadora de estimado |
| `/miami/seguimiento` | Seguimiento con código y celular |
| `/tienda` | Dirección, horario y botones de mapas |
| `/envios` | Tarifas por provincia, formas de pago y preguntas frecuentes |
| `/admin` | Panel de administración |
| `/sitemap.xml` y `/robots.txt` | Para buscadores |

### Reglas del checkout

| Regla | Detalle |
|---|---|
| Precios | Se toman de la base; el precio de oferta manda si existe |
| Stock | Se resta al crear el pedido, en la misma transacción; vuelve solo si el pedido se cancela |
| Envío | Retiro en Quero gratis; Servientrega según la zona de la provincia; gratis desde el monto configurado; provincia sin zona: "a coordinar" |
| Cupones | % o monto fijo, vigencia por día en hora de Ecuador, compra mínima y categorías excluidas |
| Pagos | Contra entrega solo con envío; en el local solo con retiro; tarjeta solo si PayPhone está configurado; DeUna! por la app solo si DeUna Negocios está configurado |
| Tarjeta | Se confirma con PayPhone al volver; pasa a "Pagado" solo si el estado es aprobado y el monto y el id del intento coinciden |
| DeUna! | Cobro de 15 minutos que se reutiliza al recargar; se consulta cada 20 s (DeUna permite 3 por minuto) y pasa a "Pagado" solo si DeUna dice APPROVED y el monto y la referencia coinciden. El aviso de DeUna solo dispara esa consulta |
| Datos | Celular de Ecuador de 10 dígitos; dirección obligatoria si hay envío |

---

## 🧩 Modelo de datos y reglas del negocio

### Colecciones

| Colección | Grupo en el panel | Quién la edita | Qué guarda |
|---|---|---|---|
| Productos | Catálogo | Dueño y vendedor (borrar: dueño) | Nombre, marca, categoría, público, fotos, precio, oferta, variantes, ficha técnica, estado, origen |
| Categorías | Catálogo | Dueño y vendedor | Categorías principales y subcategorías (campo padre) |
| Marcas | Catálogo | Dueño y vendedor | Nombre y logo |
| Fotos | Catálogo | Dueño y vendedor | Imagen original más versiones de 400 y 800 px, y de 1600 px si la foto es más grande |
| Comprobantes | Ventas | Dueño y vendedor (borrar: dueño) | Comprobantes de pago y fotos privadas de clientes (solo visibles para el personal) |
| Pedidos | Ventas | Dueño y vendedor | Cliente, productos, totales, pago, comprobante, entrega, estado |
| Pedidos desde Miami | Ventas | Dueño y vendedor | Cliente, producto pedido, cotización, pagos, guías, estado e historial |
| Clientes | Ventas | Dueño y vendedor | Nombre, WhatsApp, correo, cédula o RUC, direcciones guardadas, preferencias de pago y entrega, estado de cuenta y verificación de correo |
| Cupones | Ventas | Dueño | Código, % o monto, vigencia, compra mínima, categorías excluidas |
| Usuarios | Administración | Dueño | Nombre, correo y rol |
| Configuración | Administración | Dueño | Tienda, pagos, envíos y valores de la cotización de Miami |

### Visibilidad de productos

| Estado | ¿Se ve en la web? | ¿Se puede comprar? |
|---|---|---|
| Borrador | No | No |
| Publicado | Sí | Sí |
| Agotado | Sí | No |
| Archivado | No | No |

### Estados de un pedido

Pendiente de pago → Pago por confirmar → Pagado → Preparando → Enviado → Entregado. En cualquier momento puede pasar a Cancelado.

### Avisos

| Cuándo | A quién | Cómo |
|---|---|---|
| Pedido nuevo o solicitud de Miami nueva | Tienda | Correo a "Correo para avisos de la tienda" (Configuración); vacío = sin aviso |
| Pedido nuevo y cada cambio de estado | Cliente | Correo, si dejó su correo; con enlace a su pedido |
| Cuando el dueño quiera | Cliente | Botón "Avisar por WhatsApp" en el pedido o la solicitud, con el aviso del estado guardado |

Los textos están en `src/lib/notifications.ts` y los envía `src/lib/notify.ts`, sin esperar la respuesta: si el correo falla, el pedido se guarda igual y el error queda en el registro.

### Estados de un pedido desde Miami

Solicitado → Cotizado → Aceptado → Anticipo pagado → Comprado en EE. UU. → En tránsito → En Ecuador → Listo para entrega → Entregado. También puede quedar Rechazado o Cancelado, con un motivo.

### Cotización de Miami

`src/lib/miamiQuote.ts` calcula, redondeando a centavos:

| Concepto | Cálculo |
|---|---|
| Productos | precio en EE. UU. × cantidad |
| Impuesto EE. UU. | productos × % de impuesto de venta |
| Flete | peso en libras × tarifa del courier por libra |
| Impuestos de importación | (productos + impuesto + envío a Miami + flete) × % estimado |
| Costo | suma de todo lo anterior |
| Margen | costo × % de margen, con una ganancia mínima opcional |
| Total | costo + margen |
| Anticipo y saldo | total × % de anticipo, y lo que falta |

Los impuestos de importación son una estimación. El valor real depende de la categoría de courier vigente en Ecuador y hay que confirmarlo con el courier.

### Importación del catálogo

| Regla | Detalle |
|---|---|
| Qué se omite | Las 3 fotos que son afiches o anuncios |
| Estado | Todo entra como borrador |
| Duplicados | Se reconoce cada producto por su n.º de foto y no se vuelve a crear |
| Nombres | La marca del nombre pasa a formato título ("Victoria's Secret"); "iPhone" no se toca |
| Tallas | El texto original queda en "Tallas publicadas"; las variantes con stock las arma el dueño |
| Tecnología | Capacidad, batería, chip, condición e "incluye" se leen de las notas de la foto |
| Si algo falla | Se borra la foto subida para no dejarla huérfana |

### Lo que queda por confirmar

El detalle está en `docs/plan-implementacion.md` y en `DECISIONES.md`. Lo principal: precios y stock real (hoy hay stock 1 por talla como demostración), datos de DeUna! y cuentas bancarias, tarifas de Servientrega, horario, política de cambios de talla, RUC y facturación, garantía de la tecnología usada, condiciones del courier para Miami, la cuenta de correo para los avisos, la cuenta de comercio de PayPhone, el contrato de DeUna Negocios con su documentación de la API, si conviene separar el IVA en los cobros con tarjeta y la licencia del código. Los valores de ejemplo dicen "POR CONFIRMAR" y se cambian en Configuración.

---

## 🗺️ Roadmap de Funcionalidades

- [x] Marca: logo, sello, colores y tipografía
- [x] Catálogo extraído de las 475 fotos del grupo de WhatsApp
- [x] Fase 1: base técnica (Next.js, Payload, PostgreSQL, tokens de marca y componentes)
- [x] Fase 2: importación del catálogo como borradores
- [x] Datos de demostración publicados en local
- [x] Fase 3: tienda pública (inicio, catálogo con filtros, ficha de producto, carrito, checkout)
- [x] Fase 4: animación de entrada con GSAP y desplazamiento suave con Lenis
- [x] Fase 5: pedidos con reserva de stock y pagos v1 (contra entrega, DeUna!, transferencia, en el local) con comprobante
- [x] Fase 6: página pública de pedidos desde Miami con seguimiento
- [x] Inicio del panel con tareas del día y miniaturas de productos
- [x] SEO básico: metadatos, datos estructurados, sitemap y robots
- [x] Filtro por talla, aviso de stock bajo y productos más vistos
- [x] Pantalla de revisión rápida del catálogo en el panel
- [ ] Revisión del catálogo por el dueño (stock, precios, fotos con varios productos)
- [x] Avisos automáticos por correo y botón de aviso por WhatsApp al cambiar el estado de un pedido
- [x] Fase 7: preparación del lanzamiento (fotos en R2, migraciones probadas, scripts de copia, guía de despliegue)
- [ ] Fase 7: publicar (cuentas de Vercel, Neon, R2 y dominio del dueño)
- [x] Fase 8: pago con tarjeta por PayPhone (probado con un PayPhone simulado)
- [ ] Fase 8: activar PayPhone con la cuenta de comercio y probar en su entorno de pruebas
- [x] Cobro directo con DeUna! por la app (probado con un DeUna simulado)
- [ ] Activar DeUna! con las credenciales de DeUna Negocios y probar en su servidor de pruebas

---

## 👥 Contribuidores

| Nombre | Commits |
|---|---|
| Johan Rodríguez | 263 |

---

## 📚 Fuentes y referencias

<details>
<summary>Ver fuentes</summary>

- [Documentación de Payload CMS](https://payloadcms.com/docs)
- [Documentación de Next.js](https://nextjs.org/docs)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [Alfa Slab One en Google Fonts](https://fonts.google.com/specimen/Alfa+Slab+One) (licencia OFL, copia en `brand/fonts/OFL.txt`)
- [Vitest](https://vitest.dev) y [Playwright](https://playwright.dev)
- [GSAP](https://gsap.com/docs/v3)

</details>

---

## ✍️ Autor

Johan Rodríguez
