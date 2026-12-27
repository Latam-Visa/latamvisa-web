import localFont from 'next/font/local'

/* Playball, Cormorant Garamond y Archivo Black son fuentes de Google (licencia
   OFL) guardadas en public/fonts/google, corte latin. No se usan con
   next/font/google porque Next 14.2.5 rompe el build de Vercel cuando Google
   responde con enlaces de fuente sin extensión. */

/* Display de la campaña: PPMonumentCondensed, el corte estrecho de la propia
   tipografía de marca. Los archivos ya estaban en public/fonts/PPMonument
   pero ninguna @font-face los registraba — el sitio solo tenía dada de alta
   la variante Extended, que es la MÁS ancha de las cinco.

   Medido a 200px, el ancho de "LATAM" contra la altura de mayúscula:
   Condensed 2.78 · Narrow 3.94 · Normal 5.10 · Wide 6.23 · Extended 7.35.
   Condensed es 2.6x más estrecha que la que usa el resto del sitio, que es
   exactamente el registro alargado que pide el wordmark.

   Reemplaza a Anton (next/font/google): siendo la fuente de la marca y ya
   presente en el repo, no hay razón para depender de Google Fonts. */
export const viajesDisplay = localFont({
  src: [
    { path: '../../public/fonts/PPMonument/PPMonumentCondensed-Regular.otf', weight: '400', style: 'normal' },
    { path: '../../public/fonts/PPMonument/PPMonumentCondensed-Black.otf', weight: '900', style: 'normal' },
  ],
  variable: '--font-viajes-display',
  display: 'swap',
})

/* Script de la campaña. Playball trae un único peso (400) y es una cursiva
   de rótulo: contrasta con la condensada sin competir por el mismo registro.
   Se usa en la palabra "Travel", en "1 viaje / 2 vacaciones" y en los
   acentos editoriales del resto de la página.

   Va en caja mixta a propósito: una script en MAYÚSCULAS pierde los enlaces
   entre letras, que es justo lo que la hace legible. */
export const viajesScript = localFont({
  src: '../../public/fonts/google/Playball-latin.woff2',
  weight: '400',
  variable: '--font-viajes-script',
  display: 'swap',
})

/* Serif editorial del hero (estilo "Travel Sensations"): un título mediano y
   elegante sobre el video de fondo, en mayúsculas y con tracking amplio. */
export const viajesSerif = localFont({
  src: '../../public/fonts/google/CormorantGaramond-latin.woff2',
  weight: '300 700',
  adjustFontFallback: 'Times New Roman',
  variable: '--font-viajes-serif',
  display: 'swap',
})

/* Títulos de los paneles (nombres de ciudad), estilo "CASA COCO": grotesca
   pesada y compacta. Archivo Black solo trae un peso (400, ya de por sí muy
   grueso). Va en crema (#F3EBA8) sobre el video, con el tracking apretado
   a -4% para ese look macizo. */
export const viajesBlack = localFont({
  src: '../../public/fonts/google/ArchivoBlack-latin.woff2',
  weight: '400',
  variable: '--font-viajes-black',
  display: 'swap',
})
