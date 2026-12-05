# Mouse Shop — Marca

Canvas de diseño: https://claude.ai/artifact/4WQQJySnxsrAisXVZaBShC

## Logos (`logo/`)
| Archivo | Uso |
|---|---|
| `mouseshop-logo.svg` | **Logo principal** (A). Negro, fondo transparente. |
| `mouseshop-logo-negativo.svg` | Para fondos oscuros (hueso + "SHOP" amarillo). |
| `mouseshop-logo-*-fondo.svg` | Con fondo incluido (negro o amarillo): perfiles de redes. |
| `mouseshop-sello*.svg` | **Sello** (B): bolsas, stickers, etiquetas, marca de agua. |
| `mouseshop-monograma.svg` | "MS" en aro, espacios chicos. |
| `favicon.svg` | Ícono de la web. |
| `png/` | Versiones PNG (1200 px; favicon en 32/180/512). |

Las letras están convertidas a trazos: no hace falta instalar la fuente para abrirlos.
Para regenerarlos: `python brand/build_logos.py` (los PNG se hacen con sharp).

## Colores
| Nombre | Hex | Uso |
|---|---|---|
| Tinta | `#121212` | Base, textos |
| Hueso | `#F3EFE6` | Fondo |
| Queso | `#F6C343` | Acento ("SHOP", botones principales) |
| Oferta | `#E5482F` | Solo precios rebajados y promos |
| Gris ratón | `#5E5D58` | Texto secundario |

## Tipografía
- **Alfa Slab One** — logo y títulos (`fonts/`, licencia OFL).
- **Inter** 400–700 — texto e interfaz.
