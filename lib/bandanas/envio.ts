/* Costo de envío dentro de Australia, según el tamaño del pedido.
   Referencia: sobres prepagados Parcel Post de Australia Post (tarifa por tamaño, hasta 5 kg;
   precios publicados para el 1-jul-2026). Es una aproximación: el precio de estos sobres
   no cambia por destino. Cada pañuelo doblado pesa ~100 g. Para ajustar, editar TARIFAS. */

export interface Tarifa {
  /** Hasta cuántos pañuelos caben en este sobre. */
  hasta: number
  aud: number
  sobre: string
}

export const TARIFAS: Tarifa[] = [
  { hasta: 3, aud: 12.05, sobre: 'Sobre pequeño' },
  { hasta: 8, aud: 16.4, sobre: 'Sobre mediano' },
  { hasta: 15, aud: 20.7, sobre: 'Sobre grande' },
  { hasta: 30, aud: 24.95, sobre: 'Sobre extra grande' },
]

const REDONDEO = (n: number) => Math.round(n * 100) / 100

/** Costo de envío en AUD para `unidades` pañuelos (más de 30: un sobre extra grande por cada 30). */
export function costoEnvio(unidades: number): number {
  const n = Math.max(1, Math.floor(unidades))
  const maximo = TARIFAS[TARIFAS.length - 1]
  if (n > maximo.hasta) {
    const cajas = Math.ceil(n / maximo.hasta)
    return REDONDEO(cajas * maximo.aud)
  }
  return REDONDEO((TARIFAS.find((t) => n <= t.hasta) ?? maximo).aud)
}
