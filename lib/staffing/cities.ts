// Ciudades del módulo de staffing. El filtro vive en la URL (?city=perth).

export const CITIES = [
  { key: 'brisbane', label: 'Brisbane' },
  { key: 'adelaide', label: 'Adelaide' },
  { key: 'perth', label: 'Perth' },
] as const

export type CityName = (typeof CITIES)[number]['label']
export type CityKey = (typeof CITIES)[number]['key'] | 'all'

export const DEFAULT_CITY: CityKey = 'brisbane'
export const CITY_NAMES: CityName[] = CITIES.map((c) => c.label)

/** Lee ?city= de la URL; cualquier valor raro vuelve a Brisbane. */
export function parseCity(v: string | string[] | undefined): CityKey {
  const x = (Array.isArray(v) ? v[0] : v || '').toLowerCase()
  if (x === 'all') return 'all'
  return CITIES.some((c) => c.key === x) ? (x as CityKey) : DEFAULT_CITY
}

/** ¿Este lugar (location de un cliente, city de una persona) pertenece a la ciudad elegida? */
export function inCity(place: string | null | undefined, city: CityKey): boolean {
  if (city === 'all') return true
  return (place || '').trim().toLowerCase() === city
}

/** Nombre de ciudad listo para guardar en la base ('Perth'); si no es válido, Brisbane. */
export function cityName(v: string | null | undefined): CityName {
  const x = (v || '').trim().toLowerCase()
  return CITIES.find((c) => c.key === x)?.label ?? 'Brisbane'
}

/** Ciudad por defecto de un formulario: la elegida, o Brisbane si se está viendo "All". */
export function formCity(city: CityKey): CityName {
  return city === 'all' ? 'Brisbane' : cityName(city)
}

/** Añade ?city= a un enlace interno, conservando los otros parámetros. */
export function withCity(href: string, city: CityKey): string {
  const [path, query = ''] = href.split('?')
  const params = new URLSearchParams(query)
  params.set('city', city)
  return `${path}?${params.toString()}`
}
