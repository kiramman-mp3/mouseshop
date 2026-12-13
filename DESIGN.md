# DESIGN.md — Mouse Shop

Sistema de diseño de **Mouse Shop** (Quero, Tungurahua, Ecuador): tienda física y en línea de ropa, calzado, accesorios y tecnología original traída de EE. UU.

## 1. Dirección visual y tono

- **Personalidad:** directa, cálida, con contraste editorial fuerte (tinta sobre papel hueso) y acento amarillo queso de marca.
- **Modo por superficie:**
  - Portada (`/`, `/miami`, `/tienda`): clara y persuasiva, liderada por producto real y el sello tipográfico de la tienda.
  - Catálogo, ficha y checkout (`/catalogo`, `/producto/*`, `/checkout`): enfoque operativo, escaneable y sin distracciones.
  - Panel (`/admin`): alta densidad funcional con acciones directas.
- **Principios:** una pieza memorable por vista, cero decoración gratuita, copy en español claro de Ecuador, accesibilidad de teclado y respeto estricto a `prefers-reduced-motion`.

## 2. Tokens de color

| Token Tailwind | Hex | Uso |
|---|---|---|
| `tinta` (`--color-tinta`) | `#121212` | Texto principal, header, footer, hero y bloques oscuros |
| `hueso` (`--color-hueso`) | `#F3EFE6` | Fondo base cálido de la tienda |
| `hueso-oscuro` (`--color-hueso-oscuro`) | `#E6E0D3` | Superficies secundarias, bordes suaves y skeletons |
| `blanco` (`--color-blanco`) | `#FFFFFF` | Tarjetas de producto, formularios y cajas elevadas |
| `queso` (`--color-queso`) | `#F6C343` | CTA primario, foco visible, selección de texto y acento |
| `queso-oscuro` (`--color-queso-oscuro`) | `#DCA82A` | Hover del CTA primario |
| `oferta` (`--color-oferta`) | `#E5482F` | Descuentos, última unidad y errores de validación |
| `raton` (`--color-raton`) | `#5E5D58` | Texto secundario (contraste ≥ 4.5:1 sobre hueso y blanco) |

## 3. Tipografía

- **Display (`--font-display`):** `Alfa Slab One` (autoalojada en `web/src/fonts/`), solo en `h1`, `h2`, `h3` y cinta de marcas, con `text-wrap: balance` y `line-height: 1.05`.
- **Interfaz (`--font-sans`):** `Inter`, cuerpo base de 16 px, longitud de línea contenida (`max-w-md` a `max-w-2xl`).
- **Cifras:** `tabular-nums` obligatorio en precios, totales, cantidades del carrito y contadores.

## 4. Superficies, radios y elevación

- **Radios:** tarjetas `rounded-tarjeta` (`1rem`), controles y píldoras `rounded-full`, miniaturas internas `rounded-xl`.
- **Separación de tarjetas:** `bg-blanco ring-1 ring-tinta/8 shadow-tarjeta` sobre `bg-hueso` para definir bordes sin sombras pesadas.
- **Insignias sobre producto:** reservarlas para información que diferencia (`Agotado`, `-XX %`). No estampar etiquetas repetidas sobre todo el catálogo.

## 5. Movimiento y estados

- Una sola secuencia de entrada en el Hero con GSAP (`power3.out`); desplazamiento suave con Lenis desactivado cuando `prefers-reduced-motion: reduce`.
- Todos los controles interactivos mantienen estados visibles de `:hover`, `:focus-visible` (anillo `--color-queso` de 3 px), `:active` y `:disabled`.
- Las rutas dinámicas (`/catalogo`, `/producto/[slug]`) muestran esqueletos inmediatos (`loading.tsx`) durante la transición.
