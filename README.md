# 🐭 Mouse Shop

[![Next.js](https://img.shields.io/badge/Next.js-16.4-000000?style=flat-square&logo=nextdotjs)](https://nextjs.org)
[![Payload CMS](https://img.shields.io/badge/Payload_CMS-3.94-000000?style=flat-square&logo=payloadcms)](https://payloadcms.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![Node.js](https://img.shields.io/badge/Node.js-22.23%2B-5FA04E?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![Vercel](https://img.shields.io/badge/Despliegue-Vercel_(pendiente)-000000?style=flat-square&logo=vercel)](https://vercel.com)

**Mouse Shop** es la tienda en línea y el panel de administración de una tienda de ropa, calzado, accesorios y tecnología de Quero (Tungurahua, Ecuador). Los clientes podrán ver el catálogo, comprar con envío a todo el país y pedir productos por encargo desde Miami. El dueño administra productos, stock, pedidos y cotizaciones desde un panel en español.

El proyecto nace del grupo de WhatsApp donde la tienda publica hoy sus productos. Las 475 fotos de ese grupo se analizaron y se convirtieron en el catálogo inicial, que se importa al panel como borradores.

> [!TIP]
> Para verlo funcionando en local, con Docker Desktop abierto:
> ```bash
> cd web && cp .env.example .env && docker compose up -d && npm install && npm run dev
> ```
> Luego abre `http://localhost:3000` (web) y `http://localhost:3000/admin` (panel).

---

## 📋 Descripción

### ¿Qué problema resuelve?

La tienda vende por un grupo de WhatsApp. Los productos se pierden entre mensajes, los precios casi nunca están escritos, el stock no se lleva en ningún lado y los pedidos desde Miami se cotizan a mano. Este proyecto ordena todo eso en un catálogo con stock, pedidos con estados y cotizaciones con un cálculo fijo.

### ¿Qué hace?

1. Lee el export del grupo de WhatsApp, junta cada foto con su texto y la clasifica por categoría, marca, público, talla y precio (`catalogo/`).
2. Importa ese catálogo al panel como productos en borrador, con sus fotos redimensionadas y la ficha técnica de los productos de tecnología.
3. El dueño revisa cada producto en el panel: confirma stock y precio, separa las fotos con varios productos y publica.
4. Los pedidos se registran con número propio, totales automáticos, método de pago (contra entrega, DeUna!, transferencia, efectivo en el local) y entrega por Servientrega o retiro en el local.
5. Las solicitudes desde Miami reciben un código de seguimiento, una cotización calculada sola y un historial de cada cambio de estado.

### ¿Para quién está pensado?

Para el dueño y los vendedores de la tienda, que administran todo desde el panel, y para sus clientes de todo el Ecuador, que compran desde el celular.

---

## 📸 Capturas

| | |
|---|---|
| <img width="420" src="docs/capturas/inicio.png" alt="Página de inicio temporal"><br><sub>Página de inicio temporal con el botón de WhatsApp.</sub> | <img width="420" src="docs/capturas/sistema-de-diseno.png" alt="Sistema de diseño"><br><sub>Página <code>/estilos</code>: colores, logos y componentes base.</sub> |
| <img width="420" src="docs/capturas/panel.png" alt="Panel de administración"><br><sub>Panel en español, agrupado en Ventas, Catálogo y Administración.</sub> | <img width="420" src="docs/capturas/panel-productos.png" alt="Lista de productos"><br><sub>Productos importados desde WhatsApp, en borrador.</sub> |
| <img width="420" src="docs/capturas/panel-ficha-tecnologia.png" alt="Ficha de un celular"><br><sub>Ficha técnica de un celular, completada desde las notas de la foto.</sub> | <img width="420" src="docs/capturas/inicio-movil.png" alt="Inicio en el celular"><br><sub>Página de inicio en el celular.</sub> |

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
- **Marca propia**: colores, tipografías y logos de `brand/` convertidos en tokens de Tailwind y componentes (botón, precio, etiquetas, tallas, tarjeta de producto).

---

## 🛠️ Tecnologías Utilizadas

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript 5.7, Tailwind CSS 4, fuentes Alfa Slab One (local) e Inter.
- **Backend y panel**: Payload CMS 3.94 dentro de Next.js, editor Lexical, `sharp` para redimensionar fotos.
- **Base de datos**: PostgreSQL 17 (en Docker para desarrollo) con migraciones de Payload.
- **Pruebas**: Vitest 4 con Testing Library (lógica, componentes y pruebas contra la base) y Playwright 1.63 (flujos en el navegador).
- **Herramientas del catálogo**: Python 3 (solo biblioteca estándar).
- **Despliegue**: Vercel, pendiente (ver la sección Despliegue).

---

## 🏗️ Arquitectura

```mermaid
graph TD
  WA[Export del grupo de WhatsApp] --> PY[catalogo/tools: parse_chat.py y build_catalog.py]
  PY --> CJ[catalogo.json y fotos/]
  CJ --> IMP[web: npm run import:catalog]
  IMP --> PL[Payload CMS]
  ADM[Dueño y vendedores en /admin] --> PL
  CLI[Clientes en la web] --> NX[Next.js: páginas de la tienda]
  NX --> PL
  PL --> DB[(PostgreSQL)]
  PL --> MED[Fotos en web/media]
  PL --> LIB[src/lib: cotización Miami, códigos, formato]
```

La web y el panel son una sola aplicación Next.js: Payload vive dentro de ella y expone el panel en `/admin` y la API en `/api`. La lógica que no depende de la base (cotización, códigos, mapeo del catálogo) está en funciones puras de `src/lib/`, con sus propias pruebas.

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
├── docs/
│   ├── capturas/               # Imágenes de este README
│   └── plan-implementacion.md  # Plan por fases, decisiones y pendientes
└── web/                        # Aplicación Next.js + Payload
    ├── docker-compose.yml      # PostgreSQL local
    ├── .env.example            # Variables de entorno de ejemplo
    ├── src/
    │   ├── access/             # Reglas de acceso por rol (dueño, vendedor)
    │   ├── app/(frontend)/     # Páginas de la tienda: inicio y /estilos
    │   ├── app/(payload)/      # Panel /admin y API (generado por Payload)
    │   ├── collections/        # Productos, categorías, marcas, fotos, clientes, pedidos, cupones, Miami, usuarios
    │   ├── components/ui/      # Botón, logo, precio, etiquetas, tallas, tarjeta de producto
    │   ├── fields/slug.ts      # Slug automático y único
    │   ├── globals/Settings.ts # Configuración de la tienda
    │   ├── lib/                # Cotización Miami, códigos, provincias, formato de precios, mapeo del catálogo
    │   ├── migrations/         # Migraciones de la base para producción
    │   ├── scripts/            # importCatalog.ts
    │   └── payload.config.ts   # Configuración de Payload
    └── tests/
        ├── int/                # Pruebas de Vitest
        └── e2e/                # Pruebas de Playwright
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
| `npm run generate:types` | Regenera `src/payload-types.ts` después de cambiar colecciones |
| `npm run generate:importmap` | Regenera el mapa de componentes del panel |
| `npm run payload -- migrate:create <nombre>` | Crea una migración nueva |

---

## ☁️ Despliegue

Todavía no está publicado. El plan es desplegar en Vercel desde la rama `main`, con una base PostgreSQL administrada y las fotos en Cloudinary o Cloudflare R2 (hoy se guardan en `web/media`, que no sirve en Vercel).

Variables que hay que definir en la plataforma:

| Variable | Valor |
|---|---|
| `DATABASE_URL` | Conexión a la base de producción |
| `PAYLOAD_SECRET` | Clave aleatoria distinta a la de desarrollo |

Al conectar el almacenamiento de imágenes se sumarán sus credenciales.

---

## 🧩 Modelo de datos y reglas del negocio

### Colecciones

| Colección | Grupo en el panel | Quién la edita | Qué guarda |
|---|---|---|---|
| Productos | Catálogo | Dueño y vendedor (borrar: dueño) | Nombre, marca, categoría, público, fotos, precio, oferta, variantes, ficha técnica, estado, origen |
| Categorías | Catálogo | Dueño y vendedor | Categorías principales y subcategorías (campo padre) |
| Marcas | Catálogo | Dueño y vendedor | Nombre y logo |
| Fotos | Catálogo | Dueño y vendedor | Imagen original más versiones de 400 y 800 px, y de 1600 px si la foto es más grande |
| Pedidos | Ventas | Dueño y vendedor | Cliente, productos, totales, pago, comprobante, entrega, estado |
| Pedidos desde Miami | Ventas | Dueño y vendedor | Cliente, producto pedido, cotización, pagos, guías, estado e historial |
| Clientes | Ventas | Dueño y vendedor | Nombre, WhatsApp, correo, cédula o RUC, provincia, ciudad, dirección |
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

El detalle está en `docs/plan-implementacion.md`. Lo principal: precios y stock real, datos de DeUna! y cuentas bancarias, tarifas de Servientrega, RUC y facturación, garantía de la tecnología usada, condiciones del courier para Miami y la licencia del código.

---

## 🗺️ Roadmap de Funcionalidades

- [x] Marca: logo, sello, colores y tipografía
- [x] Catálogo extraído de las 475 fotos del grupo de WhatsApp
- [x] Fase 1: base técnica (Next.js, Payload, PostgreSQL, tokens de marca y componentes)
- [x] Fase 2: importación del catálogo como borradores
- [ ] Revisión del catálogo por el dueño (stock, precios, fotos con varios productos)
- [ ] Fase 3: tienda pública (inicio, catálogo con filtros, ficha de producto, carrito, checkout)
- [ ] Fase 4: animaciones con Three.js y GSAP
- [ ] Fase 5: pedidos, pagos v1 (contra entrega, DeUna!, transferencia) y avisos
- [ ] Fase 6: página pública de pedidos desde Miami con seguimiento
- [ ] Fase 7: lanzamiento (SEO, dominio, despliegue)
- [ ] Fase 8: pasarela de tarjeta (PayPhone o Kushki)

---

## 👥 Contribuidores

| Nombre | Commits |
|---|---|
| Johan Rodríguez | 76 |

---

## 📚 Fuentes y referencias

<details>
<summary>Ver fuentes</summary>

- [Documentación de Payload CMS](https://payloadcms.com/docs)
- [Documentación de Next.js](https://nextjs.org/docs)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [Alfa Slab One en Google Fonts](https://fonts.google.com/specimen/Alfa+Slab+One) (licencia OFL, copia en `brand/fonts/OFL.txt`)
- [Vitest](https://vitest.dev) y [Playwright](https://playwright.dev)

</details>

---

## ✍️ Autor

Johan Rodríguez
