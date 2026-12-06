import { describe, expect, it } from 'vitest'
import { costoEnvio } from '@/lib/bandanas/envio'

describe('costoEnvio', () => {
  it('sobre pequeño hasta 3', () => { expect(costoEnvio(1)).toBe(12.05); expect(costoEnvio(3)).toBe(12.05) })
  it('sube de sobre al pasar el límite', () => { expect(costoEnvio(4)).toBe(16.4); expect(costoEnvio(9)).toBe(20.7); expect(costoEnvio(16)).toBe(24.95) })
  it('más de 30 usa varios sobres', () => { expect(costoEnvio(31)).toBe(49.9) })
  it('cantidades raras no rompen', () => { expect(costoEnvio(0)).toBe(12.05); expect(costoEnvio(2.9)).toBe(12.05) })
})
