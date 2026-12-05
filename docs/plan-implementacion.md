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
| Web, panel y pagos | Por hacer | Fases 1 a 7 de este plan |

### Lo que salió del catálogo

- 475 fotos: 225 de ropa, 161 de calzado, 34 de accesorios, 29 de tecnología, 18 de perfumes y cuidado personal, 5 de deportes y 3 afiches.
- Solo 28 fotos tienen precio visible. Ningún producto de tecnología tiene precio publicado.
- Las publicaciones van de julio a diciembre de 2026, así que buena parte ya se vendió.
- Algunas fotos muestran varios productos (por ejemplo, 6 gorras o 3 colores de chompa): al importarlas se separan en productos o variantes.
- La tecnología se vende nueva, sellada, open box o usada, con datos propios: capacidad, % de batería, ciclos de carga, chip físico o virtual y estado físico.

---

## 2. Decisiones tomadas

| Tema | Decisión |
|---|---|
| Marca | Logo A (aro y letras slab, fiel al original) como principal, sello B para empaques y redes. Marca propia, sin girar en torno a "USA". Colores tinta `#121212`, hueso `#F3EFE6`, queso `#F6C343`, oferta `#E5482F`. Tipografías Alfa Slab One e Inter. |
| Pagos, versión 1 | Contra entrega, DeUna! y transferencia (con subida de comprobante). Efectivo en el local. |
| Pagos, fase posterior | Pasarela de tarjeta (PayPhone o Kushki). Requiere RUC y cuenta del dueño en la pasarela. |
| Envíos | Servientrega a todo el país, con tarifa por zona. Retiro gratis en el local de Quero. |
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
| Configuración | tarifas de Servientrega por zona, datos de DeUna y cuentas bancarias, horario, redes, textos legales |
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

### Fase 2 — Importar el catálogo (3–4 días)

Rama: `feature/catalog-import`.

1. Script que lee `catalogo/catalogo.json` y crea los productos como **borradores**, con sus fotos subidas al almacenamiento de imágenes.
2. Separar las fotos que tienen varios productos en productos o variantes.
3. El dueño revisa en el panel: confirma stock, pone precios, archiva lo vendido y publica.

### Fase 3 — Tienda pública (2 semanas)

Ramas: `feature/home`, `feature/catalog-pages`, `feature/product-detail`, `feature/cart`, `feature/checkout-v1`.

1. Inicio: hero, nuevos ingresos, categorías, marcas, tecnología destacada, ubicación con mapa y horario.
2. Catálogo con filtros por categoría, marca, talla, público y precio, y buscador.
3. Ficha de producto: galería, selector de talla y color, avisos de "última unidad" y "pocas unidades", y ficha técnica para tecnología (batería, capacidad, chip, estado).
4. Carrito y checkout: datos del cliente, envío por Servientrega según provincia o retiro en el local, y método de pago.
5. Botón "Preguntar por WhatsApp" en cada producto, con el mensaje ya escrito.

### Fase 4 — Animaciones (1–2 semanas, en paralelo con la fase 3)

Ramas: `feature/hero-3d`, `feature/scroll-animations`.

1. Hero 3D: el sello de Mouse Shop como pieza metálica que gira, o un producto 3D que rota con el scroll (requiere un modelo 3D con licencia).
2. GSAP ScrollTrigger y Lenis: scroll suave, textos que se revelan, carrusel de marcas y transiciones entre páginas.
3. Rendimiento: el 3D se carga después del contenido, tiene versión estática en celulares lentos y respeta "reducir movimiento".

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

### Fase 6 — Pasarela de tarjeta (1–2 semanas, cuando el dueño tenga la cuenta)

Rama: `feature/card-payments`.

1. Integrar PayPhone o Kushki con confirmación automática del pago.
2. Evaluar la facturación electrónica del SRI si el volumen lo pide.

### Fase 7 — Lanzamiento (1 semana)

Ramas: `feature/seo`, `chore/deploy`.

1. SEO local ("ropa original Quero", "Ambato", "Tungurahua"), metadatos y Open Graph para que los enlaces se vean bien al compartir.
2. Google Business Profile, catálogo de Meta (Facebook e Instagram) y píxel de TikTok.
3. Dominio propio, despliegue en Vercel desde `main` y analítica.
4. Capacitación corta al dueño para usar el panel.

---

## 5. Cronograma estimado

| Semana | Trabajo |
|---|---|
| 1 | Fase 1: base técnica |
| 2 | Fase 2: importar catálogo (y revisión del dueño en paralelo) |
| 3–4 | Fase 3: tienda pública, con la fase 4 en paralelo |
| 5–6 | Fase 5: pedidos, pagos y panel |
| 7 | Fase 7: lanzamiento de la versión 1 |
| Después | Fase 6: pasarela de tarjeta |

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
