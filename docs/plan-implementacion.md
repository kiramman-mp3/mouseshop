# Plan de implementación — Mouse Shop

Tienda física de ropa, calzado, accesorios y tecnología en Quero (Tungurahua), con envíos a todo el Ecuador por Servientrega. Hoy vende por un grupo de WhatsApp. El objetivo es una web con carta de presentación, catálogo con stock, venta en línea y un panel para que el dueño administre todo.

Última actualización: 4 de diciembre de 2026.

---

## 1. Estado actual

| Etapa | Estado | Dónde está |
|---|---|---|
| Marca (logo, sello, colores, tipografía) | Hecha y aprobada | `brand/` y [canvas de diseño](https://claude.ai/artifact/4WQQJySnxsrAisXVZaBShC) |
| Análisis del export de WhatsApp (475 fotos) | Hecho | `catalogo/` |
| Catálogo separado por categorías | Hecho, falta que el dueño confirme stock y precios | `catalogo/catalogo.csv` |
| Repositorio Git (`main` / `develop`) | Hecho | — |
| Fase 1: base técnica (Next.js, Payload, Postgres, marca en la web) | Hecha | `web/` |
| Fase 2: catálogo importado al panel como borradores | Hecha (falta la revisión del dueño) | `web/src/scripts/importCatalog.ts` |
| Fases 3 a 6: tienda, 3D, pedidos y pagos v1, Miami | Hechas en local (5 de diciembre de 2026) | `web/src/app/(frontend)/`, decisiones en `DECISIONES.md` |
| Fase 7: lanzamiento | Listo para publicar: fotos en R2, migraciones probadas, scripts de copia y guía. Falta publicar con las cuentas del dueño | `docs/despliegue.md`, `web/src/lib/storage.ts`, `web/scripts/db-to-production.sh` |
| Fase 8: pasarela de tarjeta | Hecha con PayPhone y probada con un PayPhone simulado. Falta el token de la cuenta de comercio | `web/src/lib/payphone.ts`, `web/src/lib/store/cardPayment.ts`, `web/src/app/(frontend)/pago/` |

### Lo que salió del catálogo

- 475 fotos: 225 de ropa, 161 de calzado, 34 de accesorios, 29 de tecnología, 18 de perfumes y cuidado personal, 5 de deportes y 3 afiches.
- Solo 28 fotos tienen precio visible. Ningún producto de tecnología tiene precio publicado.
- Las publicaciones van de julio a diciembre de 2026, así que buena parte ya se vendió.
- Algunas fotos muestran varios productos (por ejemplo, 6 gorras o 3 colores de chompa): al importarlas se separan en productos o variantes.
- La tecnología se vende nueva, sellada, open box o usada, con datos propios: capacidad, % de batería, ciclos de carga, chip físico o virtual y estado físico.
- La tienda ya ofrece **pedidos por encargo desde Miami** (afiche "Ordena ya — estamos comprando en Miami"), hoy gestionados a mano por WhatsApp.

---

## 2. Decisiones tomadas

| Tema | Decisión |
|---|---|
| Marca | Logo A (aro y letras slab, fiel al original) como principal, sello B para empaques y redes. Marca propia, sin girar en torno a "USA". Colores tinta `#121212`, hueso `#F3EFE6`, queso `#F6C343`, oferta `#E5482F`. Tipografías Alfa Slab One e Inter. |
| Pagos, versión 1 | Contra entrega, DeUna! y transferencia (con subida de comprobante). Efectivo en el local. |
| Pagos, fase posterior | Pasarela de tarjeta (PayPhone o Kushki). Requiere RUC y cuenta del dueño en la pasarela. |
| Envíos | Servientrega a todo el país, con tarifa por zona. Retiro gratis en el local de Quero. |
| Pedidos desde Miami | Sección propia en la web con formulario de solicitud, cotización desde el panel, pago de anticipo y seguimiento por código. Entra en la versión 1. |
| Animaciones | Three.js (con React Three Fiber) y GSAP ScrollTrigger, con versión liviana en celulares. |
| Flujo de trabajo | Git con `main`, `develop` y ramas `feature/*`, `fix/*`, `refactor/*`, `chore/*`, `docs/*`. Commits pequeños con Conventional Commits. |

---

## 3. Arquitectura

| Capa | Tecnología | Por qué |
|---|---|---|
| Web pública | Next.js (App Router) + TypeScript + Tailwind CSS | Rápida, buena para SEO, un solo proyecto para web y panel |
| Panel de administración | Payload CMS 3 (se instala dentro de Next.js) | Panel listo para productos, stock, fotos, pedidos y usuarios con roles, sin programarlo desde cero |
| Base de datos | PostgreSQL (Neon o Supabase) | Relacional, lo que piden pedidos y stock |
| Imágenes | Cloudinary o Cloudflare R2 | Optimizan y redimensionan solas; las fotos de celular pesan mucho |
| 3D y animación | React Three Fiber, GSAP ScrollTrigger, Lenis | Hero 3D y animaciones con scroll |
| Hosting | Vercel (plan Pro, porque el gratuito no permite uso comercial) | Despliegue automático desde `main` |
| Correo | Resend o similar | Avisos de pedido al cliente y al dueño |

```mermaid
graph TD
  C[Cliente] --> W[Web Next.js]
  W --> P[Payload CMS: API y panel]
  A[Dueño en /admin] --> P
  P --> DB[(PostgreSQL)]
  P --> IMG[Cloudinary / R2]
  W --> WA[WhatsApp con mensaje prellenado]
  P --> MAIL[Correo de avisos]
  C --> M[Formulario Pedidos desde Miami]
  M --> P
  A --> Q[Cotización en el panel]
  Q --> MAIL
```

### Modelo de datos (colecciones de Payload)

| Colección | Campos principales |
|---|---|
| Productos | nombre, marca, categoría, subcategoría, público, descripción, fotos, precio, precio de oferta, estado (borrador, publicado, agotado), destacado |
| Variantes | producto, talla (EUR, US o letra), color, stock, SKU |
| Datos de tecnología | condición (nuevo, sellado, open box, usado), capacidad, % de batería, ciclos de carga, chip físico o virtual, estado físico, accesorios incluidos, garantía |
| Categorías y marcas | nombre, slug, imagen, orden. Se precargan desde el catálogo. |
| Pedidos | cliente, productos y variantes, total, método de pago, comprobante, estado, envío (zona, guía de Servientrega) |
| Clientes | nombre, cédula o RUC (para facturar), teléfono, correo, dirección, provincia y ciudad |
| Cupones | código, % o monto, vigencia, categorías excluidas (por ejemplo, tecnología) |
| Solicitudes Miami | código de seguimiento, cliente, enlace o foto del producto, tienda de origen, talla, color, cantidad, notas, cotización (desglose), anticipo, comprobantes, estado, historial de estados |
| Configuración | tarifas de Servientrega por zona, datos de DeUna y cuentas bancarias, horario, redes, textos legales, parámetros de cotización Miami (tarifa del courier por libra, margen, % de impuestos estimado, % de anticipo, tiempo estimado de entrega) |
| Usuarios del panel | roles: dueño (todo) y vendedor (pedidos y stock) |

---

## 4. Fases

Cada fase se trabaja en ramas `feature/*` desde `develop`. Al terminar cada rama se corre el linter, las pruebas y el build, y se integra con `--no-ff`.

### Fase 1 — Base técnica (1 semana)

Ramas: `chore/project-setup`, `feature/payload-admin`, `feature/design-tokens`.

1. Crear el proyecto Next.js con TypeScript, Tailwind, ESLint y Prettier.
2. Instalar Payload CMS con PostgreSQL local (Docker) y crear las colecciones del modelo de datos.
3. Pasar los colores, tipografías y logos de `brand/` a variables de Tailwind y componentes base (botón, tarjeta de producto, etiqueta de talla, badge de oferta).
4. Configurar pruebas (Vitest para lógica y Playwright para flujos) y el archivo `.env.example`.

**Estado: hecha (4 de diciembre de 2026).**

- Next.js 16, Payload 3.94, PostgreSQL 17 en Docker y Tailwind CSS 4.
- Colecciones: productos (con variantes y ficha técnica), categorías, marcas, fotos, clientes, pedidos, cupones, pedidos desde Miami (con cotización e historial) y usuarios con roles dueño y vendedor. Configuración general con pagos, envíos y valores de cotización de Miami.
- Migración inicial lista para producción.
- Página temporal "Muy pronto" con WhatsApp y página `/estilos` con los componentes base.
- 22 pruebas de Vitest y 5 de Playwright.

### Fase 2 — Importar el catálogo (3–4 días)

Rama: `feature/catalog-import`.

1. Script que lee `catalogo/catalogo.json` y crea los productos como **borradores**, con sus fotos subidas al almacenamiento de imágenes.
2. Separar las fotos que tienen varios productos en productos o variantes.
3. El dueño revisa en el panel: confirma stock, pone precios, archiva lo vendido y publica.

**Estado: hecha (4 de diciembre de 2026), salvo la revisión del dueño.**

- `npm run import:catalog` creó 472 productos en borrador (las 475 fotos menos 3 afiches), con 90 marcas, 40 categorías y subcategorías y sus fotos.
- 28 productos tienen precio; 29 son de tecnología, con capacidad, batería, chip y condición leídos de las notas de cada foto.
- Las tallas publicadas quedaron como texto en cada producto: las variantes con stock las arma el dueño al revisar.
- El panel quedó en español.
- Las fotos se guardan por ahora en `web/media`; al desplegar se pasan a Cloudinary o R2.

### Fase 3 — Tienda pública (2 semanas)

Ramas: `feature/home`, `feature/catalog-pages`, `feature/product-detail`, `feature/cart`, `feature/checkout-v1`.

1. Inicio: hero, nuevos ingresos, categorías, marcas, tecnología destacada, ubicación con mapa y horario.
2. Catálogo con filtros por categoría, marca, talla, público y precio, y buscador.
3. Ficha de producto: galería, selector de talla y color, avisos de "última unidad" y "pocas unidades", y ficha técnica para tecnología (batería, capacidad, chip, estado).
4. Carrito y checkout: datos del cliente, envío por Servientrega según provincia o retiro en el local, y método de pago.
5. Botón "Preguntar por WhatsApp" en cada producto, con el mensaje ya escrito.

**Estado: hecha (5 de diciembre de 2026).** El filtro por talla y por rango de precio quedó fuera: las tallas vienen en formatos muy distintos (EUR, US, años, letras) y casi ningún producto tiene precio todavía. Se filtra por marca, público y "solo con precio".

### Fase 4 — Animaciones (1–2 semanas, en paralelo con la fase 3)

Ramas: `feature/hero-3d`, `feature/scroll-animations`.

1. Hero 3D: el sello de Mouse Shop como pieza metálica que gira, o un producto 3D que rota con el scroll (requiere un modelo 3D con licencia).
2. GSAP ScrollTrigger y Lenis: scroll suave, textos que se revelan, carrusel de marcas y transiciones entre páginas.
3. Rendimiento: el 3D se carga después del contenido, tiene versión estática en celulares lentos y respeta "reducir movimiento".

**Estado: hecha (5 de diciembre de 2026).** La pieza 3D es una zapatilla modelada a mano en Three.js (sin modelo con licencia), la moneda con el sello y fotos de productos flotando. Se dejó una sola animación de entrada en vez de revelar cada sección con el scroll; Lenis da el desplazamiento suave y la cinta de marcas se mueve sola.

### Fase 5 — Pedidos, pagos y panel (1–2 semanas)

Ramas: `feature/orders`, `feature/payment-v1`, `feature/admin-dashboard`, `feature/notifications`.

1. Estados del pedido: pendiente de pago → pago por confirmar → pagado → preparando → enviado (con guía) → entregado, más cancelado.
2. Pagos de la versión 1:
   - **Contra entrega:** el pedido queda confirmado y se cobra al entregar.
   - **DeUna! y transferencia:** se muestran el QR o los datos de la cuenta, el cliente sube el comprobante y el dueño lo confirma en el panel.
   - **En el local:** se reserva el producto por un tiempo límite.
3. El stock se descuenta al confirmar el pago y vuelve si el pedido se cancela.
4. Panel para el dueño: ventas del día y del mes, productos más vistos, alertas de stock bajo, cupones (como el 20% de Black Friday sin tecnología).
5. Avisos por correo al cliente y al dueño, y enlace a WhatsApp con el resumen del pedido.

**Estado: hecha en su mayor parte (5 de diciembre de 2026).** Cambio respecto al plan: el stock se reserva al crear el pedido (no al confirmar el pago), porque hay una sola unidad por talla. Hechos: estados, pagos v1 con comprobante, reserva y devolución de stock, cupones, inicio del panel y resumen por WhatsApp. Pendiente: avisos por correo (necesita un proveedor de correo) y "productos más vistos".

### Fase 6 — Pedidos desde Miami (1–1,5 semanas)

Ramas: `feature/miami-orders-page`, `feature/miami-orders-admin`, `feature/miami-orders-tracking`.

Hoy el dueño recibe estos pedidos por WhatsApp y los cotiza a mano. La sección los ordena en un flujo con estados, para que nada se pierda y el cliente sepa en qué va su pedido.

#### Página pública "Pedidos desde Miami"

1. Explicación en tres pasos: "Nos mandas el producto → te cotizamos → lo traemos".
2. Formulario de solicitud:
   - Enlace del producto (Amazon, Nike, Adidas, tiendas de EE. UU.) o foto y descripción si no hay enlace.
   - Talla, color, cantidad y notas.
   - Nombre, teléfono de WhatsApp, correo y ciudad.
   - Casilla de aceptación de las condiciones del servicio.
3. Al enviar, el cliente recibe un **código de seguimiento** y un enlace a WhatsApp con el resumen.
4. Preguntas frecuentes: tiempos de entrega, qué productos no se pueden traer, cómo se calcula el precio, política de anticipo.
5. Página de seguimiento: con el código y el teléfono, el cliente ve el estado de su pedido.

#### Flujo y estados

| Estado | Quién lo mueve | Qué pasa |
|---|---|---|
| Solicitado | Cliente | Llega la solicitud al panel y un aviso al dueño |
| Cotizado | Dueño | Arma la cotización y el cliente la recibe por correo o WhatsApp |
| Aceptado | Cliente | Acepta desde el enlace de la cotización |
| Anticipo pagado | Dueño | Confirma el comprobante (DeUna! o transferencia) |
| Comprado en EE. UU. | Dueño | Registra la compra y adjunta el comprobante de la tienda |
| En tránsito | Dueño | Registra la guía del courier |
| En Ecuador | Dueño | El paquete llegó al país |
| Listo para entrega | Dueño | Se cobra el saldo y se envía por Servientrega o se retira en el local |
| Entregado | Dueño | Cierra el pedido |
| Rechazado o cancelado | Cualquiera | Con motivo registrado |

#### Cotización desde el panel

1. Calculadora con desglose: precio en la tienda de EE. UU. + impuesto de venta de EE. UU. + envío a Miami + flete del courier por peso + impuestos estimados de importación + margen de la tienda = total.
2. Los valores por defecto (tarifa por libra, margen, % de impuestos, % de anticipo) se editan en Configuración, sin tocar código.
3. La cotización tiene vigencia (por ejemplo, 48 horas), porque los precios de las tiendas cambian.
4. Botón para enviar la cotización por correo y por WhatsApp con un enlace para aceptarla.

#### Reglas que hay que definir con el dueño antes de construir

- **Límites y costos del courier:** con qué courier trabaja, tarifa por libra y tiempos. Los límites de peso y valor por paquete y los impuestos dependen de la categoría de importación vigente en Ecuador; hay que confirmarlos con el courier, porque cambian.
- **Productos restringidos:** celulares y otros equipos pueden necesitar homologación o registro para funcionar en Ecuador. Confirmar antes de aceptar pedidos de tecnología.
- **Anticipo:** qué porcentaje (por ejemplo, 50%) y si se devuelve cuando el pedido ya se compró.
- **Devoluciones y garantía:** qué pasa si el producto llega con fallas o en otra talla.

#### Pruebas de esta fase

- Cálculo de la cotización con distintos parámetros (pruebas unitarias).
- Flujo completo de punta a punta: solicitud → cotización → aceptación → cambio de estados → seguimiento (Playwright).

**Estado de la fase 6: hecha (5 de diciembre de 2026)** con formulario público, calculadora de estimado y seguimiento por código y celular. Siguen pendientes las respuestas del dueño sobre el courier, productos restringidos, anticipo y devoluciones.

### Fase 7 — Lanzamiento (1 semana)

Ramas: `feature/seo`, `chore/deploy`.

1. SEO local ("ropa original Quero", "Ambato", "Tungurahua"), metadatos y Open Graph para que los enlaces se vean bien al compartir.
2. Google Business Profile, catálogo de Meta (Facebook e Instagram) y píxel de TikTok.
3. Dominio propio, despliegue en Vercel desde `main` y analítica.
4. Capacitación corta al dueño para usar el panel, incluida la cotización de pedidos desde Miami.

### Fase 8 — Pasarela de tarjeta (1–2 semanas, cuando el dueño tenga la cuenta)

Rama: `feature/card-payments`.

1. Integrar PayPhone o Kushki con confirmación automática del pago, en la tienda y en los anticipos de pedidos desde Miami.
2. Evaluar la facturación electrónica del SRI si el volumen lo pide.

---

## 5. Cronograma estimado

| Semana | Trabajo |
|---|---|
| 1 | Fase 1: base técnica |
| 2 | Fase 2: importar catálogo (y revisión del dueño en paralelo) |
| 3–4 | Fase 3: tienda pública, con la fase 4 en paralelo |
| 5–6 | Fase 5: pedidos, pagos y panel |
| 7–8 | Fase 6: pedidos desde Miami |
| 8 | Fase 7: lanzamiento de la versión 1 |
| Después | Fase 8: pasarela de tarjeta |

---

## 6. Costos aproximados

Son valores de referencia que hay que confirmar al contratar.

| Servicio | Costo aproximado |
|---|---|
| Vercel Pro | unos USD 20 al mes |
| Base de datos (Neon o Supabase) | plan gratuito para empezar; unos USD 20–25 al mes si crece |
| Imágenes (Cloudinary o R2) | plan gratuito para empezar |
| Dominio `.com` | unos USD 12 al año (`.ec` cuesta más) |
| Pasarela de tarjeta | comisión por venta según el proveedor |

---

## 7. Pendiente de confirmar con el dueño

- Precios de los productos, sobre todo de tecnología, y qué sigue en stock.
- Datos de DeUna! y cuentas para transferencia.
- Tarifas de Servientrega por zona y quién paga el envío.
- RUC y si va a emitir factura electrónica.
- Garantía de los productos de tecnología usados y política de cambios y devoluciones.
- Horario de atención y dominio que prefiere.
- Pedidos desde Miami: courier que usa, tarifa por libra, tiempos de entrega, margen, % de anticipo, productos que no acepta y política de devoluciones.
