# 🐭 Mouse Shop

[![Next.js](https://img.shields.io/badge/Next.js-16.4-000000?style=flat-square&logo=nextdotjs)](https://nextjs.org)
[![Payload CMS](https://img.shields.io/badge/Payload_CMS-3.94-000000?style=flat-square&logo=payloadcms)](https://payloadcms.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![Node.js](https://img.shields.io/badge/Node.js-22.23%2B-5FA04E?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![Preview](https://img.shields.io/badge/Preview-mouseshop.madebyjohan.xyz-F6C343?style=flat-square&logo=cloudflare&logoColor=121212)](https://mouseshop.madebyjohan.xyz)

**Mouse Shop** es la tienda en línea y el panel de administración de una tienda de ropa, calzado, accesorios, perfumes y tecnología de Quero (Tungurahua, Ecuador). Los clientes exploran el catálogo con filtros laterales y búsqueda integrada, compran como invitados o con cuenta registrada con envío calculado dinámicamente por provincia a todo el país, y solicitan productos por encargo desde Miami. El dueño y su equipo administran productos, stock, pedidos y cotizaciones desde un panel en español.

El proyecto nace del grupo de WhatsApp donde la tienda publica hoy sus productos. Las 475 fotos de ese grupo se procesaron y se convirtieron en el catálogo inicial, con precios referenciales de demostración y un entorno de vista previa publicado mediante Docker y Cloudflare Tunnel en `mouseshop.madebyjohan.xyz`.

> [!TIP]
> Puedes ver la vista previa en línea en [`https://mouseshop.madebyjohan.xyz`](https://mouseshop.madebyjohan.xyz) o levantar el proyecto en local con Docker Desktop abierto:
> ```bash
> git clone https://github.com/kiramman-mp3/mouseshop.git
> cd mouseshop/web && cp .env.example .env && docker compose up -d && npm install && npm run dev
> ```
> Con el catálogo importado, `npm run seed:demo` publica los productos con tallas y carga una configuración de ejemplo. Para probar tarjeta (PayPhone) y DeUna! sin credenciales reales, corre `npm run demo:payments` en otra terminal. Luego abre `http://localhost:3000` (tienda) y `http://localhost:3000/admin` (panel).

---

## 📋 Descripción

### ¿Qué problema resuelve?

La tienda vende por un grupo de WhatsApp. Los productos se pierden entre mensajes, los precios casi nunca están publicados, el stock por talla no se lleva en ningún sistema y los encargos desde Miami se cotizan manualmente. Mouse Shop centraliza todo en un catálogo filtrable con stock por variante, checkout con tarifas reales por provincia, cuentas de cliente, seguimiento de guías de Servientrega y cotizaciones con fórmula fija.

### ¿Qué hace?

1. Lee el export del grupo de WhatsApp, empareja cada foto con su texto y clasifica el inventario por categoría, marca, público, talla y precio (`catalogo/`).
2. Importa ese catálogo al panel de Payload CMS como productos en borrador, redimensionando sus fotos y cargando la ficha técnica de equipos de tecnología.
3. Permite al dueño revisar el catálogo en bloque desde `/admin/revision`: ajustar precios, ofertas, stock por talla y estado en una sola pantalla.
4. Expone la tienda pública: portada de marca con el sello de Mouse Shop, catálogo estilo Amazon con barra lateral fija de filtros y buscador superior integrado, y ficha de cada producto con galería y selector de talla.
5. Permite comprar como invitado o con cuenta (`/cuenta`), guardando direcciones, método de entrega y pago preferido, con confirmación de correo electrónico.
6. Recalcula en el servidor precios vigentes, cupones y tarifa dinámica de Servientrega según la provincia elegida (Tungurahua, Sierra, Costa, Amazonía, Galápagos o retiro gratis en Quero), reservando stock en una transacción atómica y generando un código de pedido (`MS-261204-7KQ3`).
7. Muestra en `/pedido/<número>` el estado del pedido, el pago directo con tarjeta (PayPhone) o DeUna! (con confirmación automática), la subida de comprobante para transferencias y el bloque de rastreo directo de guía en Servientrega.
8. Gestiona solicitudes por encargo desde Miami (`/miami`) con calculadora de estimado, código `MIA-XXXXXX` y seguimiento público por código y celular.
9. Presenta al equipo en `/admin` un tablero operativo con ventas, pedidos pendientes, comprobantes por revisar, solicitudes de Miami, stock bajo, productos más vistos y avisos por correo o WhatsApp con mensaje prearmado.

### ¿Para quién está pensado?

Para el dueño y los vendedores de Mouse Shop, que administran catálogo, inventario, cobros y envíos desde `/admin`, y para sus clientes en todo el Ecuador, que buscan tallas y compran desde celular o computadora.

---

## 📸 Capturas

| | |
|---|---|
| <img width="420" src="docs/capturas/inicio.png" alt="Inicio de Mouse Shop"><br><sub>Inicio: portada con el sello de la tienda, categorías y acceso rápido al catálogo.</sub> | <img width="420" src="docs/capturas/inicio-movil.png" alt="Inicio en el celular"><br><sub>Inicio adaptado a pantallas móviles.</sub> |
| <img width="420" src="docs/capturas/catalogo.png" alt="Catálogo con barra lateral fija"><br><sub>Catálogo estilo Amazon: barra lateral fija con categorías, rangos de precio, público, tallas y marcas, y buscador superior integrado.</sub> | <img width="420" src="docs/capturas/producto.png" alt="Ficha de un producto de tecnología"><br><sub>Ficha de producto con galería, ficha técnica para tecnología y consulta por WhatsApp cuando no tiene precio publicado.</sub> |
| <img width="420" src="docs/capturas/checkout.png" alt="Checkout con envío dinámico y cuentas"><br><sub>Checkout: acceso a cuenta o compra como invitado, envío dinámico por provincia y resumen con total en vivo.</sub> | <img width="420" src="docs/capturas/cuenta.png" alt="Inicio de sesión de clientes"><br><sub>Portal de clientes (`/cuenta`): inicio de sesión, registro, direcciones guardadas e historial de pedidos.</sub> |
| <img width="420" src="docs/capturas/pedido.png" alt="Página del pedido"><br><sub>Página del pedido: línea de estados, instrucciones de pago, comprobante y rastreo de guía Servientrega.</sub> | <img width="420" src="docs/capturas/miami.png" alt="Pedidos desde Miami"><br><sub>Pedidos desde Miami: formulario de encargo y calculadora de estimado.</sub> |
| <img width="420" src="docs/capturas/panel.png" alt="Inicio del panel"><br><sub>Inicio del panel (`/admin`) con métricas y tareas del día.</sub> | <img width="420" src="docs/capturas/panel-productos.png" alt="Lista de productos en el panel"><br><sub>Lista de productos en el panel con miniaturas.</sub> |
| <img width="420" src="docs/capturas/panel-revision.png" alt="Revisión rápida del catálogo"><br><sub>Revisión rápida (`/admin/revision`): edición de precio, oferta, stock por talla y estado en una sola vista.</sub> | <img width="420" src="docs/capturas/panel-avisar-whatsapp.png" alt="Pedido con botón de aviso por WhatsApp"><br><sub>Pedido en el panel con botón de aviso por WhatsApp y texto listo para enviar.</sub> |

---

## ✨ Características

- **Catálogo desde WhatsApp**: los scripts en `catalogo/tools/` convierten el export del grupo en un catálogo estructurado (`catalogo.csv`, `catalogo.json` y carpetas de fotos).
- **Importación idempotente como borradores**: `npm run import:catalog` crea categorías, marcas, medios y productos sin duplicarlos si se ejecuta más de una vez.
- **Catálogo estilo Amazon con barra lateral fija**: filtros fijos a la izquierda en escritorio (y cajón deslizante en móvil) con árbol de categorías, acceso directo y filtro **Solo bajo pedido** (`?bajopedido=1`), disponibilidad por sucursal/local, rangos de precio predefinidos y personalizados (`$ Mín – $ Máx`), solo con precio, solo en oferta, público, cuadrícula de tallas con stock y buscador de marcas; barra de búsqueda integrada en la parte superior.
- **Productos bajo pedido (venta directa)**: bandera `Bajo pedido` y plazo estimado de entrega (`leadTime`) por producto (editable también desde `/admin/revision`), apartado dedicado en `/bajo-pedido`, bloque destacado en el inicio, acceso en el encabezado y compra/reserva normal en carrito y checkout sin requerir stock físico inmediato (sin descontar inventario local ni bloquear tallas sin stock).
- **Multisucursal y disponibilidad por local**: gestión de sucursales (`Quero` matriz y futuras sucursales) desde `/admin/collections/branches`, con disponibilidad visible en tarjetas, fichas de producto, filtro `?sucursal=`, página `/tienda` y seguimiento separado en `/admin/caja` y `/admin/revision`.
- **Rendimiento con caché en memoria**: `src/lib/store/cache.ts` mantiene caché TTL con invalidación por etiquetas al actualizar productos, categorías, marcas o configuración, junto con `loading.tsx` en catálogo y ficha de producto.
- **Envío dinámico por provincia**: tarifas de Servientrega configurables por zona en el panel (Tungurahua, Sierra, Costa, Amazonía y Galápagos) calculadas al instante al elegir provincia o dirección guardada, además de retiro gratis en Quero.
- **Cuentas de clientes y checkout guardado**: registro, inicio de sesión con sesión separada del panel (`ms_customer_session`), verificación de correo electrónico, libreta de direcciones guardadas, preferencias de entrega y pago, e historial de pedidos en `/cuenta`.
- **Checkout transaccional**: el servidor siempre recalcula precios, descuentos por cupón y envío, y descuenta el stock en una sola transacción (devolviéndolo si se cancela el pedido).
- **Pasarelas de pago PayPhone y DeUna!**: soporte para pago con tarjeta vía PayPhone, cobro directo y QR dinámico con DeUna Negocios, transferencia con subida de comprobante, contra entrega y pago en el local. Incluye simuladores locales (`npm run demo:payments`) para demostraciones sin credenciales reales.
- **Rastreo de guía Servientrega**: `ServientregaTracking.tsx` permite copiar el número de guía con un clic y abrir el rastreador oficial de Servientrega desde `/pedido/<número>`, `/cuenta` y `/miami/seguimiento`.
- **Ficha técnica de tecnología**: condición (nuevo, sellado, open box, usado), capacidad, porcentaje de batería, ciclos de carga, chip físico o eSIM, estado físico, garantía y accesorios incluidos.
- **Pedidos desde Miami**: solicitud con enlace o foto, calculadora de estimado, cotización con desglose, anticipo y seguimiento público con código `MIA-XXXXXX` y celular.
- **Panel administrativo en español**: tablero operativo, control de roles (`dueno` y `vendedor`), revisión rápida en bloque (`/admin/revision`), **Estudio de fotos con identidad de marca y Modelaje con IA** (`/admin/estudio`, con modo limpio/marca de agua en lote para catálogo, modo flyer/historia `1:1` y `9:16` con precio y tallas para WhatsApp/Instagram, y **Modelaje con IA** por tipo de prenda —camisetas cintura arriba, zapatillas solo pies, pantalonetas y pantalones— con selección de género, etnia, tono de piel, fondo y 4 ángulos: frente, espalda, izquierda y derecha; funciona gratis imagen-a-imagen con FLUX.1-Kontext + respaldo Qwen-Image-Edit usando la foto real subida y acepta `HF_TOKEN` o `GEMINI_API_KEY` opcionales), módulo privado de caja, ventas en local físico con registro de descuentos y Kardex de inventario (`/admin/caja`), alertas de stock bajo, contador de visitas por sesión y avisos automáticos por correo o WhatsApp.
- **Sistema de diseño documentado**: tokens de color, tipografía (`Alfa Slab One` e `Inter`), elevación y estados definidos en `DESIGN.md` y aplicados con Tailwind CSS 4.

---

## 🛠️ Tecnologías Utilizadas

- **Frontend**: Next.js 16.4 (App Router, Turbopack), React 19.2, TypeScript 5.7, Tailwind CSS 4.3, fuentes Alfa Slab One (local) e Inter, íconos `lucide-react`.
- **Animación**: GSAP 3.15 con `@gsap/react` y Lenis 1.3 para desplazamiento suave respetando `prefers-reduced-motion`.
- **Backend y CMS**: Payload CMS 3.94 integrado en Next.js, editor Lexical, `sharp` para procesamiento de imágenes y `@payloadcms/email-nodemailer` para envío de correos.
- **Base de datos**: PostgreSQL 17 con adaptador `@payloadcms/db-postgres` y migraciones versionadas en `web/src/migrations/`.
- **Pruebas**: Vitest 4.0 con Testing Library (30 archivos / 151 pruebas unitarias y de integración) y Playwright 1.63 (pruebas end-to-end en navegador).
- **Herramientas del catálogo**: Python 3 (solo biblioteca estándar).
- **Pagos**: PayPhone (botón de pago por redirección) y API de DeUna Negocios, más simulador local en `web/scripts/demoPayments.ts`.
- **Despliegue**: Docker + Caddy + Cloudflare Tunnel para vista previa en homelab (`mouseshop.madebyjohan.xyz`), y soporte listo para producción en Vercel + Neon + Cloudflare R2 (`@payloadcms/storage-s3`).

---

## 🏗️ Arquitectura

```mermaid
graph TD
  WA[Export de WhatsApp] --> PY[catalogo/tools: parse_chat.py y build_catalog.py]
  PY --> CJ[catalogo.json y fotos/]
  CJ --> IMP[web: npm run import:catalog]
  IMP --> PL[Payload CMS 3.94]
  ADM[Dueño y vendedores en /admin] --> PL
  CLI[Clientes en la web] --> CF[Cloudflare Tunnel / Caddy]
  CF --> NX[Next.js 16: inicio, catálogo, ficha, cuenta, Miami]
  CLI --> CART[Carrito local en navegador]
  CART --> ACT[Server Actions: checkout, cuenta, comprobante, Miami]
  NX --> Q[src/lib/store: queries y caché TTL]
  Q --> PL
  ACT --> ORD[src/lib/store/order.ts y customerAccount.ts]
  ORD --> PL
  ORD --> PAY[PayPhone / DeUna! o simulador demoPayments]
  PL --> DB[(PostgreSQL 17)]
  PL --> MED[Medios locales web/media o Cloudflare R2]
  ORD --> LIB[src/lib: envío, cupones, cotización Miami, tallas]
```

La tienda pública y el panel de administración viven en una misma aplicación Next.js con Payload embebido (`/admin` y `/api`). Las reglas puras de negocio (cálculo de envío, cupones, cotización de Miami, tallas, validación de sesiones y códigos) viven desacopladas en `web/src/lib/` con pruebas automatizadas, y toda operación de precios, stock o pagos se valida exclusivamente en el servidor.

---

## 📁 Estructura del Proyecto

```bash
mouseshop/
├── brand/                          # Identidad visual: logos SVG/PNG, fuente y build_logos.py
├── catalogo/                       # Catálogo extraído del grupo de WhatsApp
│   ├── catalogo.csv                # Inventario tabular (compatible con Excel)
│   ├── catalogo.json               # Catálogo estructurado para el importador
│   ├── fotos/                      # Fotos locales clasificadas (ignoradas por git)
│   └── tools/                      # parse_chat.py, build_catalog.py, gen_html.py y notas
├── .gitattributes                  # Normalización LF para archivos generados por Payload
├── CLAUDE.md                       # Flujo de trabajo Git y guía del README
├── DECISIONES.md                   # Registro de decisiones técnicas y de negocio
├── DESIGN.md                       # Sistema de diseño: paleta, tipografía y componentes
├── docs/
│   ├── capturas/                   # Capturas de pantalla usadas en este README
│   ├── despliegue.md               # Guía de publicación en producción (Vercel, Neon, R2)
│   └── plan-implementacion.md      # Plan por fases y puntos pendientes por confirmar
└── web/                            # Aplicación principal Next.js + Payload CMS
    ├── docker-compose.yml          # PostgreSQL 17 para desarrollo local
    ├── .env.example                # Plantilla de variables de entorno
    ├── next.config.ts              # Configuración de Next.js, imágenes y cabeceras
    ├── playwright.config.ts        # Configuración de pruebas E2E
    ├── vitest.config.mts           # Configuración de pruebas unitarias e integración
    ├── scripts/
    │   ├── db-to-production.sh     # Copia la base local hacia PostgreSQL remoto
    │   └── demoPayments.ts         # Simuladores locales de PayPhone (9200) y DeUna! (9300)
    ├── src/
    │   ├── access/                 # Control de permisos por rol (dueño y vendedor)
    │   ├── app/(frontend)/         # Tienda: inicio, catalogo, bajo-pedido, producto, checkout, cuenta, pedido, pago, miami, tienda, envios, sitemap
    │   ├── app/(payload)/          # Panel /admin, API REST/GraphQL y estilos custom.scss
    │   ├── app/robots.ts           # Generación de robots.txt
    │   ├── collections/            # Productos, categorías, marcas, sucursales, fotos, comprobantes, clientes, pedidos, ventas en local, Kardex, flujo de caja, cupones, Miami y usuarios
    │   ├── components/admin/       # Tablero de inicio, miniaturas, aviso WhatsApp, revisión rápida (review/), estudio de fotos (studio/) y caja/POS privado (pos/)
    │   ├── components/catalog/     # CatalogView.tsx y CatalogShell.tsx (barra lateral fija + búsqueda superior)
    │   ├── components/home/        # Hero.tsx y BrandMarquee.tsx
    │   ├── components/product/     # Gallery.tsx, Purchase.tsx y ViewTracker.tsx
    │   ├── components/store/       # Header, Footer, CartDrawer, ServientregaTracking, SmoothScroll y WhatsAppFab
    │   ├── components/ui/          # Button, Logo, Price, Badge, SizeTag y ProductCard
    │   ├── fields/slug.ts          # Generador de slugs únicos
    │   ├── globals/Settings.ts     # Configuración global de tienda, pagos, envíos y Miami
    │   ├── lib/                    # checkout, customerAuth, miamiQuote, notifications, notify, payphone, deuna, sizes, stock, storage
    │   ├── lib/cart/               # Lógica y estado persistente del carrito
    │   ├── lib/store/              # queries, cache TTL, customerAccount, customerSession, order, cardPayment, deunaPayment, miami
    │   ├── migrations/             # Migraciones SQL/Drizzle de Payload para producción
    │   ├── scripts/                # importCatalog.ts, seedDemo.ts y uploadMedia.ts
    │   └── payload.config.ts       # Configuración principal de Payload CMS
    └── tests/
        ├── int/                    # 30 suites de Vitest (lógica pura, UI y base de datos)
        ├── e2e/                    # Suites de Playwright (inicio, filtros, compra, cuenta, tarjeta, DeUna!, Miami, revisión, admin)
        └── helpers/                # Utilidades de pruebas y servidores simulados de PayPhone y DeUna!
```

---

## 💻 Requisitos del Sistema

- Node.js `22.23.5` o superior (también `24.22.3+` o `26.13.1+`, según `engines` en `web/package.json`) y npm.
- Docker y Docker Compose (para PostgreSQL local y despliegue en homelab).
- Python 3 (opcional, solo para regenerar el catálogo desde un export de WhatsApp).
- Google Chrome o Chromium de Playwright (para ejecutar pruebas E2E).
- Solo en producción comercial: PostgreSQL administrado (Neon o Supabase), almacenamiento S3 compatible (Cloudflare R2) y hosting Node.js/Vercel.

---

## ⚙️ Instalación y Configuración

1. Clona el repositorio y entra al directorio de la aplicación:

   ```bash
   git clone https://github.com/kiramman-mp3/mouseshop.git
   cd mouseshop/web
   ```

2. Crea `.env` a partir de la plantilla y genera un `PAYLOAD_SECRET` seguro:

   ```bash
   cp .env.example .env
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

   | Variable | Para qué sirve |
   |---|---|
   | `DATABASE_URL` | Conexión a PostgreSQL. Por defecto apunta al contenedor de `web/docker-compose.yml`. |
   | `PAYLOAD_SECRET` | Firma las sesiones del panel `/admin` y de clientes (`/cuenta`). Debe ser larga y aleatoria. |
   | `NEXT_PUBLIC_SITE_URL` | URL pública de la tienda para correos, SEO y retornos de pago (en local, `http://localhost:3000`). |
   | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Opcionales. Servidor SMTP para confirmaciones de cuenta y avisos de pedidos. Sin `SMTP_HOST`, los correos se registran en consola. |
   | `PAYPHONE_TOKEN`, `PAYPHONE_STORE_ID`, `PAYPHONE_API_URL` | Opcionales. Credenciales de PayPhone para cobro con tarjeta (o URL del simulador local). |
   | `DEUNA_API_KEY`, `DEUNA_API_SECRET`, `DEUNA_POS_ID`, `DEUNA_API_URL` | Opcionales. Credenciales de DeUna Negocios para QR dinámico y confirmación automática. |

   Los secretos se mantienen únicamente en archivos `.env` excluidos por `.gitignore` y nunca deben subirse al repositorio.

3. Levanta PostgreSQL con Docker:

   ```bash
   docker compose up -d
   ```

4. Instala las dependencias:

   ```bash
   npm install
   ```

5. Arranca el servidor en desarrollo y crea el primer usuario con rol **Dueño** en `http://localhost:3000/admin`:

   ```bash
   npm run dev
   ```

6. Opcional: importa el catálogo extraído de WhatsApp y aplica la configuración de demostración:

   ```bash
   IMPORT_DRY_RUN=1 npm run import:catalog   # simulación sin escribir
   npm run import:catalog                    # importa productos como borradores
   npm run seed:demo                         # publica productos con tallas y zonas de envío
   ```

---

## 🚀 Uso y Ejecución

### Desarrollo

```bash
cd web
docker compose up -d
npm run dev
```

En desarrollo, Payload sincroniza el esquema con la base de datos automáticamente.

### Producción local

```bash
cd web
npm run build
npm run start
```

En producción, las migraciones de `web/src/migrations/` se ejecutan al arrancar. Para probar PayPhone y DeUna! en modo demostración, ejecuta en una terminal paralela `npm run demo:payments` y exporta `PAYPHONE_TOKEN=TOKEN-PRUEBA`, `PAYPHONE_API_URL=http://localhost:9200/api/button`, `DEUNA_API_KEY=KEY-PRUEBA`, `DEUNA_API_SECRET=SECRETO-PRUEBA`, `DEUNA_POS_ID=462` y `DEUNA_API_URL=http://localhost:9300`.

### Scripts

Todos los comandos se ejecutan dentro de `web/`.

| Comando | Qué hace |
|---|---|
| `npm run dev` | Inicia el servidor de desarrollo en `http://localhost:3000` |
| `npm run devsafe` | Limpia `.next` e inicia el servidor de desarrollo |
| `npm run build` | Compila la aplicación Next.js para producción |
| `npm run start` | Sirve la compilación de producción |
| `npm run demo:payments` | Levanta simuladores locales de PayPhone (`:9200`) y DeUna! (`:9300`) para demostraciones |
| `npm run lint` | Ejecuta ESLint sobre todo el proyecto |
| `npm run test:int` | Corre las pruebas unitarias y de integración con Vitest (requiere PostgreSQL activo) |
| `npm run test:e2e` | Corre las pruebas de navegador con Playwright (`PW_CHANNEL=chrome` usa Chrome local) |
| `npm test` | Ejecuta ambas suites (`test:int` y `test:e2e`) |
| `npm run import:catalog` | Importa `catalogo/catalogo.json` como borradores en Payload |
| `npm run seed:demo` | Publica productos con variantes por talla y carga zonas de envío y datos de ejemplo |
| `npm run generate:types` | Regenera `src/payload-types.ts` tras modificar colecciones |
| `npm run generate:importmap` | Regenera el mapa de componentes personalizados del panel `/admin` |
| `npm run payload -- migrate:create <nombre>` | Crea una migración nueva de PostgreSQL |
| `npm run media:upload` | Sube `web/media` al bucket S3/R2 configurado en `.env.production` (`DRY_RUN=1` solo cuenta) |
| `bash scripts/db-to-production.sh` | Copia la base local hacia `PROD_DATABASE_URL` |
| `PAYPHONE_E2E=1 npm run test:e2e` | Ejecuta las pruebas E2E incluyendo el flujo de pago con tarjeta simulado |
| `DEUNA_E2E=1 npm run test:e2e -- deuna` | Ejecuta la prueba E2E del flujo automático de DeUna! |

---

## ☁️ Despliegue

### Vista previa en homelab (Docker + Cloudflare Tunnel)

El entorno de demostración corre en el servidor `homelab` bajo `/home/johan/apps/mouseshop/` con tres servicios en Docker Compose:

- `mouseshop-db`: PostgreSQL 17 con volumen persistente y la base de demostración restaurada.
- `mouseshop-app`: aplicación Next.js + Payload en producción con volumen persistente para `web/media` y `web/private-media`, conectada a los simuladores de pago internos (`mouseshop-payments`) para demostrar PayPhone y DeUna! en vivo.
- `mouseshop-web`: proxy inverso Caddy en el puerto `80`, conectado a la red compartida `edge` para exponer `https://mouseshop.madebyjohan.xyz` a través del túnel de Cloudflare (`mouseshop.madebyjohan.xyz -> http://mouseshop-web:80`).

### Producción comercial (Vercel + Neon + Cloudflare R2)

La guía completa para publicar en el dominio propio del negocio está en `docs/despliegue.md`.

| Variable | Obligatoria | Valor |
|---|---|---|
| `DATABASE_URL` | Sí | Cadena de conexión PostgreSQL con pooling |
| `PAYLOAD_SECRET` | Sí | Clave aleatoria exclusiva de producción |
| `NEXT_PUBLIC_SITE_URL` | Sí | Dominio público, por ejemplo `https://mouseshop.madebyjohan.xyz` o `https://mouseshop.ec` |
| `S3_BUCKET`, `S3_ENDPOINT`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_PUBLIC_URL` | Solo sin volumen local | Bucket compatible con S3 (Cloudflare R2) y su dominio público |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | No | Servidor de correo para verificación de cuentas y avisos de pedidos |
| `PAYPHONE_TOKEN`, `PAYPHONE_STORE_ID` | No | Credenciales de PayPhone para cobro con tarjeta |
| `DEUNA_API_KEY`, `DEUNA_API_SECRET`, `DEUNA_POS_ID`, `DEUNA_ENV`, `DEUNA_WEBHOOK_SECRET` | No | Credenciales de DeUna Negocios y secreto de notificación |

---

## 🧭 Recorrido de la tienda

| Ruta | Qué ofrece |
|---|---|
| `/` | Portada con el sello de Mouse Shop, categorías, recién llegados, marcas, tecnología, Miami y ubicación |
| `/catalogo` y `/catalogo/<categoría>` | Catálogo con barra lateral fija (`?sucursal=`, `?talla=`, `?marca=`, `?publico=`, `?min=`, `?max=`, `?conprecio=1`, `?oferta=1`, `?orden=`), buscador superior (`?q=`) y paginación |
| `/producto/<slug>` | Ficha del producto, galería con zoom, selector de talla y ficha técnica de tecnología |
| `/checkout` | Finalizar compra como invitado o con cuenta, direcciones guardadas, envío dinámico por provincia y métodos de pago |
| `/cuenta`, `/cuenta/entrar`, `/cuenta/crear`, `/cuenta/recuperar`, `/cuenta/restablecer`, `/cuenta/verificar` | Portal del cliente: registro, inicio de sesión, recuperación de contraseña, verificación de correo, direcciones, preferencias e historial de pedidos |
| `/pedido/<número>?t=<token>` | Estado del pedido, pago con tarjeta o DeUna!, subida de comprobante y rastreo de guía Servientrega |
| `/miami` | Formulario de encargos desde Miami con calculadora de estimado |
| `/miami/seguimiento` | Seguimiento de solicitudes de Miami con código y celular, incluyendo guía Servientrega |
| `/tienda` | Dirección, horario y accesos a mapas de la tienda física en Quero |
| `/envios` | Tabla de tarifas por provincia, formas de pago y preguntas frecuentes |
| `/admin`, `/admin/revision` y `/admin/caja` | Panel de administración, revisión rápida en bloque y módulo privado de caja/POS e inventario (solo personal) |
| `/sitemap.xml` y `/robots.txt` | Mapa del sitio y reglas para buscadores |

### Reglas del checkout

| Regla | Detalle |
|---|---|
| Precios | Se consultan siempre en el servidor; si existe precio de oferta, prevalece |
| Stock | Se descuenta al crear el pedido dentro de una transacción y se restituye al cancelar |
| Envío | Retiro en Quero gratis; en Tungurahua envío gratis en toda la provincia salvo Baños de Agua Santa (`$5`); en el resto del país Servientrega cobra por zona (Sierra `$5`, Costa `$6`, Amazonía `$7`, Galápagos `$15`) |
| Cupones | Porcentaje o monto fijo, vigencia por calendario en zona horaria de Ecuador, compra mínima y categorías excluidas |
| Pagos | Contra entrega solo en Tungurahua; en el local solo con retiro; tarjeta si PayPhone está configurado; DeUna! con QR + comprobante (o automático si se configura la API de DeUna Negocios) |
| Tarjeta | Se confirma contra PayPhone al retornar y pasa a `Pagado` solo si el estado es aprobado y monto e identificador coinciden |
| DeUna! | Genera cobro válido por 15 minutos con QR dinámico y enlace a la app; pasa a `Pagado` solo al confirmar `APPROVED` y coincidencia de monto y referencia |
| Datos | Celular ecuatoriano de 10 dígitos (`09XXXXXXXX`); provincia, ciudad y dirección obligatorias para envío |

---

## 🧩 Modelo de datos y reglas del negocio

### Colecciones

| Colección | Grupo en el panel | Quién la edita | Qué guarda |
|---|---|---|---|
| Productos | Catálogo | Dueño y vendedor (borrar: dueño) | Nombre, marca, categoría, público, fotos, precio, oferta, variantes con stock, ficha técnica, estado y origen |
| Categorías | Catálogo | Dueño y vendedor | Categorías principales y subcategorías jerárquicas |
| Marcas | Catálogo | Dueño y vendedor | Nombre, slug y logo |
| Fotos | Catálogo | Dueño y vendedor | Imagen original y versiones optimizadas (400, 800 y 1600 px) |
| Comprobantes | Ventas | Dueño y vendedor (borrar: dueño) | Comprobantes privados de pago visibles solo para el personal |
| Pedidos | Ventas | Dueño y vendedor | Cliente, ítems, subtotal, descuento, envío, total, pago, comprobante, guía Servientrega y estado |
| Ventas en local | Caja e inventario | Dueño y vendedor (privado) | Ventas físicas en mostrador con precio de catálogo, precio real cobrado, descuento otorgado y anulación con devolución de stock |
| Movimientos de inventario | Caja e inventario | Dueño y vendedor (inmutable, privado) | Kardex con cada entrada, salida, venta web, venta local, ajuste o merma y evolución del stock |
| Flujo de caja | Caja e inventario | Dueño y vendedor (privado) | Ingresos y egresos manuales del local consolidados con ventas web y físicas |
| Pedidos desde Miami | Ventas | Dueño y vendedor | Cliente, producto solicitado, cotización, pagos, guías, estado e historial |
| Clientes | Ventas | Dueño y vendedor | Contacto, cédula/RUC, direcciones guardadas, preferencias, estado de cuenta y verificación de correo |
| Cupones | Ventas | Dueño | Código, tipo, valor, vigencia, compra mínima y categorías excluidas |
| Usuarios | Administración | Dueño | Personal del panel con rol `dueno` o `vendedor` |
| Sucursales | Administración | Dueño (lectura pública) | Locales físicos (`Quero` matriz y futuras sucursales) para disponibilidad de productos y caja por local |
| Configuración | Administración | Dueño | Datos de tienda, cuentas bancarias, DeUna!, zonas de envío y parámetros de Miami |

### Visibilidad de productos

| Estado | ¿Se ve en la web? | ¿Se puede comprar? |
|---|---|---|
| Borrador | No | No |
| Publicado | Sí | Sí |
| Agotado | Sí | No |
| Archivado | No | No |

### Estados de un pedido

Pendiente de pago -> Pago por confirmar -> Pagado -> Preparando -> Enviado -> Entregado. En cualquier etapa puede pasar a Cancelado.

### Avisos

| Cuándo | A quién | Cómo |
|---|---|---|
| Pedido nuevo o solicitud de Miami nueva | Tienda | Correo a la dirección configurada en Configuración |
| Registro de cuenta, pedido nuevo y cambios de estado | Cliente | Correo electrónico con enlace de verificación o seguimiento |
| A criterio del personal | Cliente | Botón "Avisar por WhatsApp" en `/admin` con el mensaje ya redactado |

### Estados de un pedido desde Miami

Solicitado -> Cotizado -> Aceptado -> Anticipo pagado -> Comprado en EE. UU. -> En tránsito -> En Ecuador -> Listo para entrega -> Entregado (o Rechazado / Cancelado con motivo).

### Cotización de Miami

`web/src/lib/miamiQuote.ts` calcula cada concepto redondeado a centavos:

| Concepto | Cálculo |
|---|---|
| Productos | Precio en EE. UU. x cantidad |
| Impuesto EE. UU. | Productos x % de impuesto de venta |
| Flete | Peso en libras x tarifa del courier por libra |
| Impuestos de importación | (Productos + impuesto + envío a Miami + flete) x % estimado |
| Costo | Suma de los conceptos anteriores |
| Margen | Costo x % de margen (respetando ganancia mínima opcional) |
| Total | Costo + margen |
| Anticipo y saldo | Total x % de anticipo y saldo restante |

### Lo que queda por confirmar para producción comercial

El detalle completo está en `docs/plan-implementacion.md` y `DECISIONES.md`: precios y stock definitivos del negocio, cuentas bancarias y datos reales de DeUna!, tarifas finales de Servientrega, horario oficial, RUC y facturación electrónica, credenciales productivas de PayPhone y DeUna Negocios, cuenta SMTP propia y licencia del código.

---

## 🗺️ Roadmap de Funcionalidades

- [x] Marca: logo, sello, colores, tipografía y `DESIGN.md`
- [x] Catálogo extraído de las 475 fotos del grupo de WhatsApp
- [x] Fase 1: base técnica con Next.js 16, Payload CMS 3.94, PostgreSQL 17 y componentes UI
- [x] Fase 2: importación idempotente del catálogo como borradores
- [x] Datos y precios referenciales de demostración publicados
- [x] Fase 3: tienda pública, ficha de producto, carrito y catálogo estilo Amazon con barra lateral fija
- [x] Fase 4: animaciones con GSAP, scroll suave con Lenis y optimización con caché TTL
- [x] Fase 5: pedidos transaccionales, envío dinámico por provincia y pagos con comprobante
- [x] Cuentas de clientes (`/cuenta`) con direcciones guardadas, preferencias y verificación de correo
- [x] Fase 6: pedidos desde Miami con calculadora y seguimiento público
- [x] Rastreo rápido de guías de Servientrega en pedidos, cuenta y Miami
- [x] Inicio del panel, miniaturas y pantalla de revisión rápida en bloque (`/admin/revision`)
- [x] SEO básico: metadatos, JSON-LD, `sitemap.xml` y `robots.txt`
- [x] Avisos automáticos por correo y botón de WhatsApp en el panel
- [x] Fase 7: entorno de vista previa desplegado en homelab con Docker y Cloudflare Tunnel (`mouseshop.madebyjohan.xyz`)
- [x] Fase 8: integraciones completas de PayPhone y DeUna! verificadas con simuladores locales
- [ ] Revisión final de precios y stock real por el dueño
- [ ] Publicación comercial con cuentas productivas de Vercel, Neon, Cloudflare R2, PayPhone y DeUna Negocios

---

## 👥 Contribuidores

| Nombre | Commits |
|---|---|
| Johan Rodríguez | 313 |

---

## 📚 Fuentes y referencias

<details>
<summary>Ver fuentes</summary>

- [Documentación de Payload CMS](https://payloadcms.com/docs)
- [Documentación de Next.js](https://nextjs.org/docs)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [Alfa Slab One en Google Fonts](https://fonts.google.com/specimen/Alfa+Slab+One) (licencia OFL, copia en `brand/fonts/OFL.txt`)
- [Vitest](https://vitest.dev) y [Playwright](https://playwright.dev)
- [GSAP](https://gsap.com/docs/v3) y [Lenis](https://lenis.darkroom.engineering)

</details>

---

## ✍️ Autor

Johan Rodríguez
