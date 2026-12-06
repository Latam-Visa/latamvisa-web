# project_specs.md

Documento vivo de especificaciones (regla 3 de `public/CLAUDE.md`).

---

## Feature actual: Hero cinematográfico de /viajes (3 videos)

### Qué hace y quién lo usa
Rehace el hero de `/viajes` con el estilo de las referencias en
`public/Latam Travel Website references/` (IMG_4922, IMG_4923): paneles de
video cinematográficos, grade oscuro/moody, texto editorial mínimo con
micro-etiquetas en las esquinas. Lo ven los clientes (Australia → Sudamérica
con escala en Europa) al entrar a `/viajes`.

### Fuentes (assets)
- Videos en `public/Barcelona/` y `public/Francia/` (.mov HEVC/4K, pesados).
  Se eligen **3** y se transcodifican a MP4 web (H.264 ~1080p, sin audio,
  faststart) + poster. Destino: `public/viajes/hero/`.

### Decisiones abiertas (requieren tu OK antes de programar)
1. **Alcance**: ¿solo el hero, o re-tematizar toda /viajes a este look oscuro?
   (Un hero oscuro sobre una página clara puede chocar.)
2. **Reglas CLAUDE.md vs /viajes**: ¿/viajes sigue siendo su propio sistema
   claro (excepción documentada) o alineamos todo (oscuro, sin emoji, sin
   inline styles)?
3. **Qué 3 videos**: ¿los elijo yo (te muestro opciones) o me los dices?
4. **Layout del hero**: CORREGIDO — la referencia IMG_4922 está rotada 90°; al
   enderezarla son **3 columnas VERTICALES lado a lado** (cada una un video
   recortado a vertical con object-cover), con el título grande cruzando por
   encima. Desktop: 3 columnas. Móvil (390px): 3 columnas son muy angostas →
   adaptar (p.ej. columnas más estrechas con el título encima, o 1 columna
   dominante). A resolver en el build.
   - Videos elegidos: Sagrada Família (Barcelona/IMG_5988), Torre Eiffel
     (Francia/IMG_5686), Atardecer Niza (Francia/IMG_5883). Los verticales
     (torre, catedral) quedan perfectos; el 3º es horizontal (muestra carretera
     al recortar) — candidato a cambiar por uno más vertical si el user quiere.

### Propuesta (borrador, sujeta a tu OK)
- Hero oscuro a pantalla completa, un video cinematográfico de fondo que
  **rota entre los 3** (crossfade) o 3 paneles apilados con scroll.
- Título grande (PP Monument Extended) + micro-etiquetas en esquinas
  (`1 VIAJE · 2 VACACIONES`, coordenadas del lugar, `2026`).
- CTA a `#cotiza`. Sin emojis. Tailwind (sin inline styles). Grade/overlay
  oscuro (no gradiente genérico: un scrim cinematográfico controlado).

### Archivos a crear/modificar
- `components/viajes/HeroViajes.tsx` (reescritura del hero).
- `app/globals.css` o clases Tailwind (según se decida el tema).
- `public/viajes/hero/*.mp4` + poster (videos transcodificados).
- Posiblemente `app/viajes/fonts.ts` si se usa PP Monument en /viajes.

### "Done" (cómo sé que quedó)
- Hero reproduce los 3 videos en loop, sin audio, con poster, en todos los
  navegadores (H.264). Sin scroll horizontal. 390px perfecto.
- Estilo fiel a las referencias (cinematográfico, oscuro, editorial).
- Build limpio, sin errores nuevos de tsc. Verificado con capturas
  desktop + móvil antes de desplegar.
- No se toca el hero del sitio principal (Sydney flyover, finalizado).

### Estado: ESPERANDO APROBACIÓN (no se ha escrito código del hero)

---

## Feature (FASE 1): Rama de Telegram en el flujo de historias diarias

Decisión del 30-nov-2026. Reemplaza, solo para esta fase, el "no se toca el
flujo de Instagram" del plan de abajo.

### Qué hace
En el flujo "LATAM VISA · Historias diarias (IG + FB) 19:00 Sídney", desde
"Historia del día": Telegram Send Photo (`imageUrl`) y luego Send Message
(título sin asteriscos + instagram.com/latamvisatravel, sin atribución de n8n)
al canal privado "LATAM Borradores".

### Reglas
- Un fallo de Telegram no debe detener Instagram (rama debajo, continuar si falla).
- Prueba solo en un flujo temporal sin nodos de Instagram, sin activarlo, y
  avisando antes de enviar. No usar "Execute workflow" en el flujo real.
- No publicar sin un OK aparte.
- No mostrar claves ni tokens (`imageUrl` puede contener una).

### Archivos
Solo cambios en n8n; sin código en este repo.

### "Done"
Prueba en el flujo temporal: llegan foto y texto al canal. Borrador del flujo
real listo, sin publicar hasta el OK.

---

## Feature (FASE 2): Borradores para el canal de WhatsApp (vía Telegram)

### Qué hace y quién lo usa
Lunes, miércoles y viernes un flujo de n8n prepara una publicación con
información real y la envía al canal privado de Telegram "LATAM Borradores".
Cristian la revisa y la publica a mano en el canal de WhatsApp (iPhone:
foto desde la galería + pegar texto; el canal no aparece al compartir).
Objetivo: llevar contactos al canal y seguidores a Instagram.

### Enfoque (30-nov-2026)
Solo visas de turismo: principalmente EE. UU. (visitante B1/B2), luego Australia
(visitante, subclase 600). Noticia solo si afecta esas visas; si no la hay,
guía basada en texto oficial que Cristian haya verificado.
Fuentes: feeds de embajadas de EE. UU. (probados: CO, MX, AU; requieren filtro).
travel.state.gov bloquea consultas automáticas: revisión manual, sin evadir.
Home Affairs: la consulta simple no trae el contenido.

### Flujo
Horario (L/Mi/V 9:00 Sídney) -> Configuración -> leer fuentes oficiales ->
descartar lo ya usado -> resumen con IA (solo lo que dice la fuente) ->
imagen 1080x1350 -> Telegram: 1) foto  2) texto con fecha y enlace.
Sin novedad real: avisa por Telegram y no inventa contenido.

### Archivos
- Nuevo `app/api/canal/route.tsx` (imagen 1080x1350, misma marca y fondos).
- Nuevo JSON de flujo n8n en `~/Desktop/n8n-historias/` (fuera del repo).
- No se toca `/api/historia` ni el flujo de Instagram.

### Fuera de alcance
Publicación automática en WhatsApp. Datos de clientes en el canal.

### "Done"
- Fuentes comprobadas como legibles automáticamente.
- Imagen de prueba aprobada por Cristian.
- Llega a Telegram foto + texto, con cifras y fechas iguales a la fuente.
- La foto se guarda en la galería del iPhone (por verificar).

### Estado: ESPERANDO APROBACIÓN (no se ha escrito código)

### Público y calendario (30-nov-2026, reemplaza lo anterior si difiere)
Latinos que viven en Australia y aplican desde allí. Prioridad: visas de
turismo desde Australia. Fuente principal de EE. UU.: au.usembassy.gov.
Lun: EE. UU. (noticia o consejo). Mié: guía EE. UU. Vie: Australia 600.
Un viernes al mes: otros países o estadísticas globales (fuentes globales
sin probar todavía). Los requisitos pueden variar según nacionalidad.

### Estado del canal: APROBADO (30-nov-2026)
Cristian entrega la imagen base (1080x1350); la IA escribe el texto y
`/api/canal` lo coloca encima, igual que el flujo de Instagram.
Pendiente: recibir la imagen base.

---

## Arreglo: imagen de /api/historia más robusta (30-nov-2026)
La ejecución 533 falló en "IG · crear historia" ("Only photo or video can be
accepted as media type"). Causa sin confirmar. Se endurece la ruta: JPEG,
imagen generada completa antes de responder, tamaño declarado, error 500 sin
caché si algo falla. Archivo: `app/api/historia/route.tsx`. El diseño no cambia.
"Done": build correcto, JPEG 1080x1920 en local y en producción.

### Diseño de la imagen del canal (2-dic-2026)
Fondo nuevo (olas, sin arco ni estrellas) en 1080x1350. Todo el texto en blanco,
sin resaltados ni neón. Título grande y específico (máx. 80 caracteres, sin
asteriscos), subtítulo corto (máx. 110). Logo LATAM VISA pequeño y abajo.

### Contenido del canal: dirección de Cristian (2-dic-2026)
Información valiosa y estadística, en español, con poco texto. Visas de turismo
de EE. UU. (B1/B2) y de Australia (visitante, subclase 600), con muchas
noticias de migración de Australia. Imagen: título corto + subtítulo + fuente + fecha.
Fuentes probadas el 2-dic-2026 (solo lectura):
- Australia, estadísticas oficiales: data.gov.au "Visitor visa program"
  (BP0018, XLSX trimestral, por ciudadanía y subclase; Home Affairs, CC BY 2.5 AU).
- Noticias en español: Google News RSS (consultas por tema; también acotada a
  SBS Spanish con site:sbs.com.au/language/spanish). Home Affairs news y
  tiempos de tramitación no se leen de forma simple.
- EE. UU.: travel.state.gov responde 403 (no se evade); el feed de la embajada
  en Australia trae casi solo notas de prensa, no de visas.
Estado: ESPERANDO APROBACIÓN (no se ha construido el flujo de visas).

### Calendario aprobado (2-dic-2026)
Cristian aprobó: Lun EE. UU. (noticia/dato B1/B2), Mié estadística Australia (600),
Vie noticia de migración de Australia, más extra si hay novedad importante.
Decisiones por defecto mientras no diga otra cosa: EE. UU. con cifras citadas por
medios (nombre del medio siempre); textos con reglas simples, sin clave de IA.
Prueba real del dato de Australia (BP0018, subclase 600, cliente fuera de Australia,
visas OTORGADAS, año fiscal 2025-26 vs 2024-25): Brasil 29.096 (+13,2%), Chile 13.441
(+2,4%), México 11.630 (+8,9%), Colombia 11.305 (+9,8%), Argentina 9.416 (+6,4%),
Perú 3.716 (+4,7%). Total visitor visas nacional 2025-26: 5.156.543 (turismo 4.618.757).
Limitación: solo otorgadas, no hay tasa de rechazo. El XLSX trae la tabla dinámica
con el desglose por país dentro del caché (pivotCacheRecords).
Estado: flujo aún sin construir; falta OK para crear el flujo de prueba en n8n.

### Estado: ACTIVO (3-dic-2026)
Flujo n8n "LATAM VISA - Canal borradores (L/Mi/V 9:00 Sydney)" (id cPHBXiXV7xrscYUT,
antes "PRUEBA imagen canal"), publicado con Schedule cron `0 9 * * 1,3,5`, zona
Australia/Sydney. Lun: noticia EE. UU. (Google News, lista de medios, <10 días); Mié: dato
Home Affairs 600 (7 países en rotación semanal, cifras fijas 2025-26 vs 2024-25: hay que
actualizarlas cuando salga el siguiente XLSX trimestral); Vie: noticia SBS Australia que
mencione visa/migración y Australia. Sin noticia fiable: va un dato con aviso. Foto con
caption (texto sin IA, link acortado con is.gd). Va a LATAM Borradores; Cristian revisa y
publica a mano. Nodo de texto aparte desactivado.

### Cambios 3-dic-2026 (jueves + sin repetidos)
Cron `0 0 9 * * 1,3,4,5` (zona Sydney). Jueves: consejo para la entrevista B1/B2 de EE. UU.
(12 consejos en rotación: inglés, comunicación verbal y no verbal, preparación). Los marcados
"oficial" enlazan a travel.state.gov / au.usembassy.gov / ustraveldocs.com (no se pudieron
abrir automáticamente: 403, no se evade; links tomados de resultados de búsqueda de esos
dominios). Los demás van como "consejo práctico, no regla oficial". Sin repetidos: el flujo
guarda en static data los titulares usados (últimos 80) y contadores de país/consejo; solo se
persiste en ejecuciones programadas, no en manuales.

---

## Feature: Pañuelo NOCTIVE · LATAM en la tienda (/bandanas)

### Qué hace y quién lo usa
Suma el pañuelo 90×90 al catálogo existente (`bandana_products`, Stripe Checkout
alojado, AUD, solo Australia). Lo ven y compran los clientes en `/bandanas`.

### Hallazgos (3-dic-2026)
- Solo existe la imagen del rombo: `public/bandanas/noctive-latam-producto-web-3000px.jpg`
  (3000x3000, sin commit). La vista plana 90x90 NO está en el proyecto.
- El sitio no tiene carrito: cada producto se compra con cantidad + Checkout de Stripe.
- La tienda cobra en AUD; la venta sigue cerrada (`ENVIO_AUD = null`).
- Falta precio; falta política de devoluciones.

### Propuesta (sujeta a OK)
1. SQL (lo corre el usuario): insertar el producto, oculto (`active = false`).
2. Ficha propia del pañuelo en `lib/bandanas/` (material, medidas, paleta,
   cuidado), sin columnas nuevas; las bandanas no cambian.
3. Galería con selector Rombo / Plana 90×90 y lupa al pasar el cursor.
4. Paleta cromática y tabla de especificaciones en la página del producto.
5. Aparece en el listado de /bandanas.

### Archivos
`supabase/` (SQL del insert), `lib/bandanas/` (ficha), `app/bandanas/[slug]/`
(galería con selector + bloques), imágenes en `public/bandanas/`.

### Estado: reemplazado por la actualización de abajo

### Actualización 3-dic-2026: carrito completo
Datos: precio 40 AUD; devolución = reembolso total, el cliente paga el envío de
vuelta. Faltan: costo de envío (`ENVIO_AUD`), si es preventa, y aclarar las dos
imágenes (rombo y plana no muestran el mismo estampado).
Carrito: en el navegador (localStorage), cajón lateral, ícono con contador en la
tienda. Checkout de Stripe con varias líneas; precios siempre desde la base de
datos. SQL: `supabase/bandanas_carrito.sql` (columna `tipo`, tabla
`bandana_order_items`, producto oculto). Webhook y correo al admin con el detalle.
Antes de abrir la venta: costo de envío, filtro de n8n (`metadata.tipo != bandana`),
compra real de prueba y su reembolso.
### Estado: ESPERANDO QUE EL USUARIO EJECUTE EL SQL Y RESPONDA

---

## Feature: Staffing por ciudad (Brisbane / Adelaide / Perth)
Selector global `?city=` (default Brisbane; All agrupa por ciudad) con conteo de huecos
a 14 días por ciudad. Filtra calendario, turnos, personal, candidatos, horas y misiones.
Misión nueva: Butler/Waiter · Perth (VCA). Archivos: `lib/staffing/cities.ts`,
`app/admin/staffing/_components/{CityBar,CitySwitcher}.tsx` y las páginas del módulo.
SQL pendiente: `supabase/staffing_candidates_city.sql` (la tabla de candidatos no tenía `city`).

---

## Feature: LATAM LAB (guías públicas)
Sección pública /lab (portada con grilla de guías) y /lab/de-idea-a-campana (primera guía:
mapa de 5 fases, barra de progreso, 12 pasos, errores, CTA a WhatsApp). Contenido genérico:
sin proveedores, costos, IDs ni tablas reales. Datos en `lib/lab/guias.ts` (agregar una guía
= agregar un objeto). Componentes en `components/lab/`. Fondo morado #150B3F, lime #CBFD0E,
ondas solo en el hero. Navbar: link en menú móvil y desde 2xl en escritorio; Footer y sitemap.

---

## Feature: Scroll estilo "Kind 50" en /bandanas (7-dic-2026)
Referencia solo de mecánica (gofundme.com/kind-50): scroll suave (Lenis), pista "Baja para descubrir",
cúpula que sube sobre la portada, titular gigante con parallax y fotos flotantes, abanico curvo
de diseños (arrastrar / flechas), tramos de color (negro → crema → negro con lima).
El anillo de rombos queda igual. Reusa `lib/lenis.ts` (useLenis, scrollToId, stopLenis/startLenis).
Archivos nuevos en `app/bandanas/_components/`: `ScrollSuave`, `useProgreso`, `PistaBajar`,
`TitularGigante`, `Abanico`, `Cierre`; se editan `app/bandanas/page.tsx`, `layout.tsx` y `CarritoPanel.tsx`
(frena Lenis con el cajón abierto). Respeta prefers-reduced-motion. Hecho = se ve en celular y escritorio,
sin errores ni scroll horizontal, y el cajón del carrito sigue desplazándose.

---

## Actualización 7-dic-2026: venta abierta con envío calculado
`ENVIO_AUD` desaparece; `VENTA_ABIERTA = true`. Envío = `costoEnvio(unidades)` (lib/bandanas/envio.ts):
sobres prepagados Parcel Post (pequeño ≤3 uds $12.05, mediano ≤8 $16.40, grande ≤15 $20.70, extra grande ≤30 $24.95;
precios 1-jul-2026, aproximados; el sobre no varía por destino). El servidor calcula el mismo monto para Stripe
(`shipping_options`); el carrito muestra subtotal, envío aprox. y total. Pendiente fuera del código: filtro n8n
(`metadata.tipo != bandana`) y confirmar los precios de Australia Post.
