// Universo LATAM: contenido del mapa conceptual (documento "Misión y esencia LATAM", 16-dic-2026).
// Los estados siguen el documento; el mapa gráfico original tenía algunos distintos.

export type Estado = 'activo' | 'prioridad' | 'beta' | 'prueba' | 'construccion' | 'nueva' | 'idea'

export const ESTADOS: Record<Estado, { es: string; cs: string }> = {
  activo: { es: 'Activo', cs: 'Aktivní' },
  prioridad: { es: 'Prioridad', cs: 'Priorita' },
  beta: { es: 'Beta', cs: 'Beta' },
  prueba: { es: 'En prueba', cs: 'Testujeme' },
  construccion: { es: 'En construcción', cs: 'Ve výstavbě' },
  nueva: { es: 'Nueva', cs: 'Nové' },
  idea: { es: 'Idea', cs: 'Nápad' },
}

export interface Hijo { nombre: string; es: string; cs: string; estado: Estado }
export interface RamaUniverso {
  id: string
  nombre: string
  estado: Estado
  es: string
  cs: string
  // Rama de /admin/deadlines cuyas tareas pendientes se muestran aquí.
  tareasDe?: string
  hijos?: Hijo[]
}
export interface Paso { n: number; es: string; cs: string; ramas: RamaUniverso[] }

export const PASOS: Paso[] = [
  {
    n: 1, es: 'Llega con plan', cs: 'Přijeď s plánem',
    ramas: [
      { id: 'visa', nombre: 'LATAM Visa', estado: 'activo', tareasDe: 'Ventas',
        es: 'Visas de turismo y estudio para Australia, USA, Canadá, UK, Schengen y Japón, renovaciones desde Australia, traducciones y portal del cliente.',
        cs: 'Víza do 7 zemí, klientský portál a překlady.' },
      { id: 'aterriza', nombre: 'LATAM Aterriza', estado: 'nueva',
        es: 'Los primeros 90 días: banco, TFN, celular, casa y transporte.',
        cs: 'Prvních 90 dní: banka, TFN, telefon a bydlení.' },
    ],
  },
  {
    n: 2, es: 'Aprende', cs: 'Uč se',
    ramas: [
      { id: 'study', nombre: 'LATAM Study', estado: 'activo', tareasDe: 'Estudiantes',
        es: 'Consulta de estudio, escuelas aliadas y cotizador.',
        cs: 'Studium v Austrálii s partnerskými školami.' },
      { id: 'english', nombre: 'LATAM English', estado: 'prioridad',
        es: 'Dominar el inglés, el requisito número uno: abre todas las puertas.',
        cs: 'Angličtina je základ: otevírá všechny dveře.' },
    ],
  },
  {
    n: 3, es: 'Camella', cs: 'Pracuj',
    ramas: [
      { id: 'staffing', nombre: 'LATAM Staffing', estado: 'prueba',
        es: 'Conexión con turnos y empresas que buscan latinos: Cartier, Paspaley, Fendi.',
        cs: 'Směny v luxusních obchodech a na akcích.' },
      { id: 'camello', nombre: 'LATAM Camello', estado: 'prioridad',
        es: 'Ofertas, preparación y empuje para salir del trabajo básico: CV y entrevistas, sin prometer empleo.',
        cs: 'Od základní práce ke skutečné kariéře.',
        hijos: [
          { nombre: 'Blog: mis experiencias en Australia', estado: 'idea',
            es: 'Idea de Kate: blogs con las experiencias reales de Cristian en Australia, trabajo, idioma y errores incluidos.',
            cs: 'Blog: moje zkušenosti v Austrálii.' },
        ] },
    ],
  },
  {
    n: 4, es: 'Crea y emprende', cs: 'Podnikej',
    ramas: [
      { id: 'labs', nombre: 'LATAM Labs', estado: 'construccion', tareasDe: 'Labs',
        es: 'Guías cortas y cursos: campañas en Meta, marca, logo, páginas web, workflows con IA, libros aplicados al negocio, cómo crear empresa en Australia.',
        cs: 'Návody, jak vybudovat skutečný byznys.' },
      { id: 'cashflow', nombre: 'LATAM Cashflow', estado: 'beta', tareasDe: 'Cashflow',
        es: 'Finanzas ordenadas: plan semanal, ahorro, deudas, datos claros de economía y plan para volver con plata.',
        cs: 'Tvoje peníze týden po týdnu, dluhy pod kontrolou.' },
    ],
  },
  {
    n: 5, es: 'Vive con orgullo', cs: 'Žij s hrdostí',
    ramas: [
      { id: 'fit', nombre: 'LATAM Fit', estado: 'nueva',
        es: 'Ejercicio, disciplina y salud mental: cuerpo fuerte lejos de casa.',
        cs: 'Cvičení a disciplína: silné tělo daleko od domova.' },
      { id: 'merch', nombre: 'LATAM Merch', estado: 'prueba', tareasDe: 'Merch',
        es: 'Ropa y cositas latinas con orgullo, empezando por las bandanas con NOCTIVE.',
        cs: 'Stylové věci, se kterými hrdě nosíš svou vlajku.' },
    ],
  },
  {
    n: 6, es: 'Conecta y vuelve', cs: 'Propoj se a vrať se domů',
    ramas: [
      { id: 'travel', nombre: 'LATAM Travel', estado: 'activo', tareasDe: 'Travel',
        es: 'Viajes con la familia, reencuentros, destinos y postales para los de allá.',
        cs: 'Cesty domů a pohlednice pro rodinu.' },
      { id: 'volunteers', nombre: 'LATAM Volunteers', estado: 'idea',
        es: 'Voluntariados que nos forman como personas.',
        cs: 'Dobrovolnictví v Asii: cestuj a pomáhej.' },
    ],
  },
]

export const ESENCIA: { titulo: string; texto: string }[] = [
  { titulo: 'El inglés es el requisito número uno', texto: 'Es la llave que abre las puertas al cielo. Sin idioma no hay buen trabajo, no hay negocio, no hay voz.' },
  { titulo: 'Salir de la zona de confort', texto: 'El cleaning y la cocina pueden ser el comienzo, nunca el destino. Venimos con carreras y experiencia: hay que demostrarlo.' },
  { titulo: 'Llegar con un plan, no improvisar', texto: 'Cada visa, cada peso y cada mes cuentan. La claridad vale más que la suerte.' },
  { titulo: 'Meterle cabrón', texto: 'Nadie nos va a regalar nada, y no lo necesitamos. Nuestra fuerza es el buen camello, la inteligencia y las ganas.' },
  { titulo: 'Crear, no solo trabajar', texto: 'Los latinos sabemos hacer negocios. Queremos más emprendedores, más marcas, más empresas latinas en el mundo.' },
  { titulo: 'Cuerpo y mente fuertes', texto: 'Hacer ejercicio, cuidarse, leer y aprender todos los días también es parte de triunfar.' },
  { titulo: 'La familia siempre cerca', texto: 'Con regalos, llamadas, postales, viajes e inversiones. Migrar no es abandonar.' },
  { titulo: 'Orgullo latino', texto: 'Amamos nuestra tierra. Nuestra cultura no se esconde, se presume.' },
  { titulo: 'Honestidad ante todo', texto: 'Somos consultoría de viajes y educación. No garantizamos visas ni prometemos trabajos: damos claridad, estructura y empuje.' },
]

export const NUNCA: string[] = [
  'Una agencia migratoria. Somos consultoría de viajes y educación.',
  'Los que garantizan visas o prometen trabajos.',
  'Los que venden humo, memes vacíos o atajos.',
  'Los que se conforman o hacen sentir menos a alguien por su acento, su origen o su trabajo actual.',
]
