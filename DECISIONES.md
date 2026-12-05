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

### Ficha de producto

| Decisión | Motivo |
|---|---|
| Galería con zoom al pasar el mouse y miniaturas; en celular, foto grande sin zoom. | Las fotos del grupo traen texto (tallas, batería): el zoom deja leerlo sin abrir otra pantalla. |
| Para agregar al carrito hay que elegir talla primero. Las tallas sin stock se ven tachadas y no se pueden elegir. | Evita pedidos con talla equivocada, el error más común en ventas de calzado por WhatsApp. |
| Sin precio, el botón principal es "Preguntar por WhatsApp" con un mensaje que ya trae el producto, la talla y el enlace. | 444 de los 472 productos aún no tienen precio; así la ficha sigue sirviendo para vender. |
| Ficha técnica en bloque oscuro solo para tecnología (condición, capacidad, batería, ciclos, chip). | Son los datos que la gente pregunta siempre antes de comprar un iPhone usado. |
| Datos estructurados `Product` (JSON-LD) y metadatos con foto para compartir. | Que Google y WhatsApp muestren nombre, foto y precio al compartir el enlace. |

### Carrito y compra

| Decisión | Motivo |
|---|---|
| Compra sin cuenta: nombre, celular y dirección. El cliente se guarda o se actualiza por su número de celular. | El público compra por WhatsApp; pedir contraseña haría perder ventas. |
| El servidor vuelve a calcular todo (precio, stock, cupón y envío) con los datos de la base; el navegador solo manda producto, talla y cantidad. | Nadie puede cambiar un precio desde el navegador. |
| El stock se reserva al hacer el pedido (se resta dentro de la misma transacción) y vuelve solo si el pedido se cancela. | Hay una sola unidad por talla: sin reserva, dos personas podrían comprar la misma. Probado en `tests/int/order.int.spec.ts`. |
| Pago contra entrega solo con envío; pago en el local solo con retiro. | Son las combinaciones que la tienda realmente puede cobrar. |
| Si la provincia no tiene tarifa configurada, el pedido se acepta con envío "a coordinar" y queda anotado. | Mejor no perder la venta; el dueño confirma el costo por WhatsApp. |
| Las vigencias de cupones se comparan por día en hora de Ecuador; el cupón vale todo su último día. | Evita que un cupón "venza" a las 19:00 por la diferencia con UTC. |
| La página del pedido se abre con un enlace secreto (`/pedido/MS-…?t=…`), sin cuenta. Muestra el estado, cómo pagar (QR de DeUna! o cuentas) y permite subir el comprobante, que pasa el pedido a "Pago por confirmar". | El cliente puede volver a ver su pedido; nadie puede ver pedidos ajenos adivinando el número. |
| Campo trampa invisible en el formulario de compra. | Frena bots sin poner captchas que molesten al cliente. |
| Límite de 7 MB para subir el comprobante. | Una foto de celular pesa entre 2 y 5 MB. |

### Inicio y escena 3D

| Decisión | Motivo |
|---|---|
| La zapatilla 3D se modeló a mano con formas extruidas de Three.js: suela, entresuela, capellada en hueso, talón y puntera en queso, forro rojo, cordones y el sello de la tienda en el talón. | Diseño propio con los colores de la marca, sin modelos de terceros ni licencias; pesa casi nada. |
| La moneda 3D lleva el sello dibujado desde el SVG de la marca en un canvas. | Usa el logo real sin exportar imágenes aparte. |
| Las fotos que flotan son los productos destacados y se pueden tocar para abrir su ficha. | El 3D muestra mercadería real y además sirve para navegar. |
| La escena se carga después del texto (sin bloquear la página), deja de dibujarse cuando sale de la pantalla y, con "reducir movimiento", queda quieta. En celular se ven tres fotos en vez de cinco. Mientras carga, o si no hay WebGL, se ve el sello. | Rendimiento y batería en celulares de gama media, que son la mayoría del público. |
| Una sola animación de entrada (el título sube línea por línea con GSAP). El resto del inicio no tiene animaciones al hacer scroll, salvo la cinta de marcas. | El movimiento llama la atención en un solo lugar; animar cada sección cansa y se ve genérico. |
| Secciones del inicio: categorías en mosaico (la más grande ocupa más espacio), recién llegados, cinta de marcas, iPhone con batería a la vista, pedidos desde Miami en cuatro pasos y "Ven a probártelo" con mapa y horario. | Responde en orden lo que pregunta un cliente nuevo: qué venden, qué hay nuevo, si es original, y cómo comprar o llegar. |
| Las tarjetas de producto fijan su color de texto. | En secciones oscuras heredaban texto claro sobre fondo blanco. |

### Pedidos desde Miami (público)

| Decisión | Motivo |
|---|---|
| Formulario sin cuenta: enlace o foto del producto, talla, color, cantidad y WhatsApp. Al enviarlo se entrega un código `MIA-XXXXXX`. | Es como la gente ya pide por WhatsApp, pero queda registrado y con seguimiento. |
| Calculadora de estimado al lado del formulario, con las tarifas de Configuración (flete por libra, impuesto de EE. UU., margen y anticipo). Dice claramente que es un estimado. | Responde la primera pregunta ("¿cuánto me sale?") sin esperar; evita solicitudes que no van a cerrar. |
| El seguimiento pide código y celular a la vez. | Nadie puede ver el pedido de otra persona con solo adivinar un código. |
| Al cliente se le muestran seis pasos simples (Solicitado, Cotizado, Comprado, En camino, Listo, Entregado), aunque internamente hay once estados. | Los estados internos sirven al dueño; al cliente le basta saber en qué va. |
| Si el pedido está cotizado, el botón "Aceptar por WhatsApp" envía el código y el total. | El dueño confirma y cobra el anticipo por el canal que ya usa. |
| Desde Configuración se puede apagar "Recibir solicitudes"; la página muestra entonces el contacto por WhatsApp. | Para temporadas en que el courier no recibe o la tienda está llena. |

### Páginas de la tienda y de envíos

| Decisión | Motivo |
|---|---|
| `/tienda` con dirección, horario, cómo llegar y botones para Google Maps, Waze y "Apartar por WhatsApp". No se incrusta un mapa. | Un mapa incrustado carga scripts de Google en cada visita; un enlace abre la app de mapas del celular, que es lo que la gente usa para llegar. |
| `/envios` arma la tabla de tarifas desde Configuración (zonas y provincias) y muestra el envío gratis si está configurado. | El dueño cambia una tarifa y la página, el checkout y el pedido quedan iguales. |
| Preguntas frecuentes con una política de cambio de talla propuesta (sin uso, con etiquetas, envío del cambio a cargo del cliente). **POR CONFIRMAR con el dueño.** | Es la pregunta más común antes de comprar calzado en línea; el texto está en `web/src/app/(frontend)/envios/page.tsx`. |

### Panel de administración

| Decisión | Motivo |
|---|---|
| Inicio del panel con cuatro indicadores (vendido hoy y en el mes, pedidos por atender, solicitudes de Miami por cotizar, productos sin precio) y la lista de pedidos a atender. Cada indicador abre la lista ya filtrada. | El dueño entra a ver qué tiene que hacer, no a buscar en menús. |
| Los pedidos con comprobante subido se marcan "Revisar comprobante". | Es el paso que más se demora y del que depende enviar. |
| Botones rápidos: agregar producto, crear cupón, configuración y ver la tienda. | Las cuatro tareas más frecuentes a un clic. |
| Lista de productos con miniatura de la foto y 25 por página. | Con 472 productos, la foto es la forma más rápida de reconocerlos. |
| Logo y favicon de la marca en el panel. Los estilos del panel usan las variables de Payload. | Que se sienta parte de Mouse Shop y se vea bien en modo claro y oscuro. |
| Las capturas del panel se hacen con un usuario temporal que se borra al terminar; la cuenta del dueño no se toca. | No mezclar datos de prueba con la cuenta real. |

### Mejoras de la web (5 de diciembre de 2026)

| Decisión | Motivo |
|---|---|
| Aviso de stock bajo en el inicio del panel, con el límite editable en Configuración ("Avisar stock bajo desde", 1 unidad por defecto). Suma todas las tallas del producto y dice qué tallas quedan. | Cada tienda decide cuándo reponer; con una unidad por talla, el aviso por talla sola sería ruido. |
| Filtro por talla en el catálogo, agrupado por sistema (letras, EUR, US, niños, otras) y con cuántos productos tiene cada talla. Solo aparecen tallas con stock en la categoría que se está viendo. | Es lo primero que filtra quien compra calzado; mostrar tallas sin stock frustra. |
| Una talla doble como "9 US / 42.5 EUR" aparece al filtrar por "9 US" y por "42.5 EUR". | El cliente busca en el sistema que conoce. |
| El filtro por talla se resuelve en el servidor con las variantes (talla y stock en la misma fila) y después se consulta por id. | La base no puede exigir que talla y stock coincidan en la misma variante; con 472 productos es rápido. |
| Visitas por producto: se cuentan desde el navegador una vez por sesión y se suman con un UPDATE directo, sin cambiar la fecha de modificación. | No se inflan con recargas ni con buscadores, y el sitemap conserva la fecha real del producto. |
| "Lo más visto" en el panel marca los productos sin precio con "Ponle precio: se está mirando". | Convierte la estadística en una tarea concreta para vender más. |
| Orden del inicio del panel: pedidos para atender, stock bajo, lo más visto. | De lo más urgente a lo que puede esperar. |
| Pruebas nuevas en el navegador: compra completa con DeUna! y comprobante (con su limpieza), pedido desde Miami cotizado y seguimiento, y filtro por talla. Usan un producto de prueba propio, no los de la demo. | Cubren los flujos donde un error cuesta dinero, sin alterar los datos de la tienda. |
| `.gitattributes` fija finales de línea LF en `payload-types.ts` e `importMap.js`. | Payload los genera con LF y en Windows aparecían como modificados sin cambios reales. |

### Avisos al cliente y a la tienda (5 de diciembre de 2026)

| Decisión | Motivo |
|---|---|
| Correo automático al cliente cuando hace un pedido o cuando cambia su estado (pagado, enviado con la guía, entregado...), y lo mismo para los pedidos desde Miami. Editar el pedido sin cambiar el estado no manda nada. | El cliente sabe en qué va su compra sin tener que preguntar. |
| Aviso a la tienda por cada pedido nuevo y cada solicitud de Miami, al correo de Configuración "Correo para avisos de la tienda" (vacío = sin avisos). Ese correo no se muestra en la web. | El dueño se entera aunque no esté mirando el panel. |
| El correo sale por SMTP (`SMTP_HOST`, `SMTP_USER`...) con el adaptador oficial de Payload. Sin SMTP configurado, los correos se escriben en la consola. Sirve Gmail con contraseña de aplicación, Brevo, Resend o Zoho. | No ata la tienda a un proveedor ni obliga a crear una cuenta para trabajar en local. POR CONFIRMAR: qué cuenta de correo usará la tienda. |
| El correo se manda sin esperar la respuesta y, si falla, solo queda en el registro. | Un problema con el correo nunca debe impedir que se guarde un pedido. |
| Botón "Avisar por WhatsApp" en cada pedido y solicitud de Miami del panel, con el aviso del estado guardado ya escrito. | La mayoría de clientes da su WhatsApp y no su correo; el dueño avisa con un toque. |
| El correo y el WhatsApp usan los mismos textos (`src/lib/notifications.ts`), cortos y en tuteo, con el nombre del cliente y un enlace a su pedido. El correo lleva los colores de la marca, con tablas y estilos en línea. | Un solo lugar para cambiar lo que se le dice al cliente; las tablas se ven bien en Gmail y Outlook. |

### Revisión rápida del catálogo (5 de diciembre de 2026)

| Decisión | Motivo |
|---|---|
| Pantalla "Revisión rápida" en el panel (`/admin/revision`): una fila por producto con foto, precio, oferta, stock por talla y estado, y se guarda fila por fila con el botón o con Enter. | Con 444 productos sin precio, abrir cada ficha es lento; así el dueño revisa decenas en minutos. |
| Filtros: sin precio (por defecto), con tallas agotadas, borradores y todos; búsqueda por nombre o marca; 20 por página, primero los más vistos. | Empieza por lo que más vende: lo que la gente ya está mirando. |
| Los precios aceptan coma o punto ("35,50"), el stock vacío cuenta como 0 y la oferta tiene que ser menor que el precio. Los errores se marcan en el campo. | Así escribe la gente en Ecuador; errores claros en vez de un rechazo silencioso. |
| Se guarda con la sesión y los permisos del usuario del panel (dueño o vendedor), no con acceso total. | Las mismas reglas que en la ficha normal del producto. |
| Una fila cambiada sin guardar se resalta en amarillo. | Que no se pierdan cambios por olvido. |
| Enlace en el menú lateral, en las acciones rápidas del inicio y en la tarjeta "Productos sin precio". | Se encuentra desde donde el dueño ya mira. |
| La prueba en el navegador usa un producto de prueba propio y lo borra al terminar. | No alterar los productos de la demo. |

### Fase 7: preparación del lanzamiento (5 de diciembre de 2026)

El usuario pidió las fases 7 y 8. Se dejó todo listo para publicar, pero no se publicó nada: faltan las cuentas del dueño (hosting, base, bucket y dominio). La guía paso a paso está en `docs/despliegue.md`.

| Decisión | Motivo |
|---|---|
| Stack recomendado: Vercel Pro, Neon (PostgreSQL) y Cloudflare R2, todo en la zona este de EE. UU. | Es el camino con menos mantenimiento para Next.js + Payload. El plan gratis de Vercel no permite uso comercial; se mencionan Railway, Render y Coolify como alternativas más baratas. |
| Fotos en un bucket compatible con S3 (adaptador oficial de Payload), solo si están `S3_BUCKET`, las claves y `S3_PUBLIC_URL`. Sin ellas, siguen en `web/media`. | En Vercel el disco se borra. R2 no cobra las descargas, que es lo que más consume una tienda con fotos. |
| `S3_PUBLIC_URL` es obligatoria y las fotos se sirven directo desde el bucket. | En la prueba, servirlas a través de Next (`/api/media/file`) devolvía 200 con el cuerpo vacío. El mismo código fuera de Next funcionaba. Servirlas directo además es más rápido y no gasta tiempo de servidor. |
| El plugin de almacenamiento se registra siempre (apagado en local) y con `alwaysInsertFields`. Migración `media_storage_fields`. | Encendido, el plugin agrega columnas (`prefix`, `_objectkey`) que las migraciones no tenían: en producción cada consulta de fotos habría fallado. Así el esquema y el mapa de componentes del panel son iguales en local y en producción. |
| Fotos del panel: subida directa al bucket (`clientUploads`). Comprobantes y fotos de Miami: se achican en el navegador a 1800 px en JPEG. | En Vercel una petición no puede pasar de 4,5 MB. Una foto de 10 MB queda en unos 500 KB, y se sube más rápido por datos móviles. |
| `scripts/db-to-production.sh` copia la base local completa a una base de producción vacía y deja las migraciones registradas. Se niega si la base de destino ya tiene tablas. | Conserva el trabajo hecho en local (precios, stock, configuración, cuenta del dueño). Funciona sin superusuario, como en Neon: se probó con un rol sin privilegios. |
| `npm run media:upload` sube `web/media` al bucket y no repite lo que ya está. | Se puede volver a correr si se corta. Se probó con las 1449 fotos contra un servidor compatible con S3. |
| Cabeceras de seguridad (`nosniff`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy` y HSTS en producción). | Protección básica sin romper el panel ni la escena 3D. Se dejó fuera una CSP estricta, porque Three.js y el panel necesitan scripts en línea. |
| Prueba completa antes de documentar: base nueva con migraciones, copia de datos, build con las variables de producción y `next start` contra esa base. | Así se encontraron los dos problemas de arriba antes de que llegaran a producción. |

### Fase 8: pago con tarjeta por PayPhone (5 de diciembre de 2026)

| Decisión | Motivo |
|---|---|
| PayPhone con el "Botón de pago por redirección". | Es ecuatoriano, acepta Visa, Mastercard, Diners y Discover, y los datos de la tarjeta se escriben en su página: la tienda no toca datos de tarjetas (PCI). |
| La opción "Tarjeta" solo aparece si existe `PAYPHONE_TOKEN`, y el servidor la rechaza si no está configurado. | Sin cuenta de comercio no se muestra una opción que no funciona. |
| Flujo: el pedido se crea y reserva stock como siempre. En la página del pedido, "Pagar con tarjeta" pide un enlace a PayPhone (Prepare). Al volver, la web confirma (Confirm) en el acto y lleva al cliente a su pedido con el resultado. | PayPhone reversa los pagos que no se confirman en 5 minutos, así que se confirma en la misma petición de regreso. El enlace dura 10 minutos: si vence, el cliente pide uno nuevo con el mismo botón. |
| Un pedido se marca "Pagado" solo si PayPhone responde aprobado (código 3) y el monto y el id del intento coinciden con el pedido. | Evita aprobar un pedido con el pago de otro, o con un monto distinto. |
| Cada intento de pago tiene su propio id (`MS-…-XXXX`). Si el cliente vuelve dos veces a la página de regreso, no se confirma dos veces. | Permite cancelar y reintentar, y las recargas no repiten nada. |
| Todo el monto va como `amountWithoutTax`, porque los precios de la tienda ya son finales. | PayPhone exige que el monto sea la suma de sus partes. POR CONFIRMAR con el contador si conviene separar el IVA. |
| Se envían a PayPhone el correo, el celular (+593…) y la cédula solo si el cliente los escribió. | PayPhone bloquea los datos inventados o repetidos. |
| No se usa la "notificación externa" (webhook) de PayPhone. | PayPhone la activa a pedido tras una revisión de 3 a 5 días hábiles. Sin ella, si el cliente cierra la pestaña antes de volver, el pago queda sin confirmar y PayPhone lo reversa: el cliente no pierde dinero y el pedido sigue pendiente. |
| Las devoluciones se hacen desde PayPhone Business, no desde el panel. | Solo se pueden reversar el mismo día, y es una operación rara que conviene hacer con cuidado. |
| Para probar sin cuenta: `PAYPHONE_API_URL` apunta a un PayPhone simulado (`tests/helpers/fakePayphone.ts`), y la prueba `tarjeta.e2e.spec.ts` corre con `PAYPHONE_E2E=1`. | El flujo completo en el navegador (cancelar, reintentar, aprobar) se probó sin cobrar nada. Falta probarlo en el entorno de pruebas real de PayPhone con el token de la tienda. |

### Pulido de diseño (5 de diciembre de 2026)

| Decisión | Por qué |
|---|---|
| Se quita la insignia "Nuevo" de las tarjetas. | Los 472 productos se importaron la misma semana y todos la mostraban: no distinguía nada. Quedan solo "Agotado" y el descuento. |
| La marca no se repite en la tarjeta si el nombre ya la dice ("Zapatilla Skechers para niña"). Con una sola talla, el título "Talla" no la repite. | Etiquetas redundantes que alargaban cada tarjeta sin dar información. |
| Titular de portada: "Zapatillas Nike, Skechers y iPhone originales." en tres líneas fijas, cada una una frase completa. | Es más concreto que "Ropa, calzado y tecnología original" y nombra lo que más se busca. Las líneas no se parten en pantallas medianas. |
| Una sola acción principal en la portada: "Ver el catálogo" en tamaño grande; WhatsApp pasa a enlace secundario. | Dos botones igual de llamativos competían entre sí. |
| La portada muestra un producto real con foto y precio, tomado del catálogo (el primero con precio y en stock). | La zapatilla 3D es marca; la tarjeta enseña lo que de verdad se vende. |
| Nuevos tokens: `acento` (#8A5700) para texto sobre fondos claros, `whatsapp`, y `raton` más oscuro (#4A4945). Texto secundario sobre tinta al 70 % o más. | El queso no llega a 4,5:1 sobre hueso, y el gris anterior quedaba justo. |
| Paneles con `panel` y sus hijos con `rounded-interior` (radio del panel menos su padding). | Las esquinas de adentro siguen la curva de afuera. |
| Precios, cantidades y totales con cifras tabulares (`cifras`). | Los números no bailan al cambiar la cantidad o el total. |
| Pasos de Miami y beneficios del producto sin cajas: se agrupan con espacio. Se quita el sello repetido de "Ven a probártelo" (ya está en el pie). | Menos adornos; el espacio separa igual de bien. |
| Esqueletos de carga en catálogo y producto, y "Buscando…" al filtrar. | Antes la pantalla quedaba quieta mientras llegaban los datos. |
| Animaciones de respuesta: sacudida si falta la talla, ✓ al agregar, pulso en la cantidad del carrito y en el cupón aplicado. Respetan "reducir movimiento". | Confirman lo que pasó sin texto extra. |
| No había cursivas ni tipografía mono en la tienda, así que no hubo nada que quitar. | — |
| Las reglas quedan escritas en `/estilos`. | Para que los cambios futuros sigan el mismo sistema. |
