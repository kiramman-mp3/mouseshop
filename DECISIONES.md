# Decisiones del proyecto — Mouse Shop

Registro de las decisiones tomadas durante el desarrollo, con su motivo. Las más recientes van al final de cada sección. Fecha de inicio de este registro: 4 de diciembre de 2026.

---

## 1. Respuestas del dueño del proyecto (4 de diciembre de 2026)

| Pregunta | Respuesta |
|---|---|
| ¿Qué hacer con los 472 productos en borrador? | Publicarlos todos en local como demo. Los que no tienen precio muestran "Consultar precio". |
| Datos de DeUna!, cuentas, Servientrega y courier | Valores de ejemplo marcados "POR CONFIRMAR", editables desde Configuración en el panel. |
| Pieza 3D del inicio | Sello 3D, productos flotando y una zapatilla 3D. |
| Despliegue | Solo local. No se prepara ni se publica nada en internet. |

---

## 2. Decisiones anteriores (resumen)

| Tema | Decisión | Motivo |
|---|---|---|
| Marca | Logo A (aro + letras slab) y sello B. Colores tinta, hueso, queso, oferta, gris ratón. Alfa Slab One + Inter. | Fiel al logo que la tienda ya usa; marca propia, sin girar en torno a "USA". |
| Pagos v1 | Contra entrega, DeUna!, transferencia con comprobante y efectivo en el local. Tarjeta después. | Lo que la tienda ya cobra; la pasarela requiere RUC y cuenta. |
| Stack | Next.js 16 + Payload 3 + PostgreSQL + Tailwind 4. | Web y panel en un solo proyecto; panel listo sin programarlo desde cero. |
| Catálogo | Importado como borrador; tallas como texto original. | Precio y stock solo los conoce el dueño; adivinar variantes era riesgoso. |
| Panel | En español. | Lo usa el dueño. |

---

## 3. Decisiones de esta etapa (Fases 3 a 7)

Se agregan a medida que se toman.

### Datos de demostración

| Decisión | Motivo |
|---|---|
| `npm run seed:demo` publica los 472 productos con una variante por talla y stock 1. Sin talla reconocible, queda una sola variante "Talla única". | Que la tienda local se vea llena y se pueda probar el selector de talla y el carrito con fotos reales. El dueño corrige stock y precio en el panel. |
| Las tallas se leen del texto publicado con `parseSizes` (EUR, US, juvenil "Y", letras, "años", jeans W/L). | Cubre los formatos reales del grupo; probado con 21 casos sacados del catálogo. |
| Los 12 ingresos más recientes quedan como destacados. | El inicio necesita una selección; la más reciente es la más probable de seguir en stock. |
| Configuración de ejemplo: tarifas Servientrega por región (Tungurahua $3, Sierra $5, Costa $6, Amazonía $7, Galápagos $15), envío gratis desde $150, flete Miami $5,50/lb, impuesto EE. UU. 7 %, margen 15 % (mínimo $10), anticipo 50 %. Datos de DeUna!, banco, horario y courier marcados "POR CONFIRMAR". | Valores razonables para probar los cálculos; todos se cambian en Configuración sin tocar código. |
| Impuestos de importación de Miami en 0 % por defecto. | Depende de la categoría de courier vigente; se muestra como estimación y el dueño lo ajusta. |
