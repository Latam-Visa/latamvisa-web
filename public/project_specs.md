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
