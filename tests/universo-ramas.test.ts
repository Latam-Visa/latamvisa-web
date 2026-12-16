import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { PASOS } from '@/lib/universo/data'
import { obtenerRamaPorId, obtenerVecinosRama, RAMAS_UNIVERSO } from '@/lib/universo/ramas'

describe('Universo LATAM — catálogo de 12 ramas y páginas', () => {
  it('cubre exactamente las 12 ramas definidas en PASOS en orden 01..12', () => {
    const idsEsperados = PASOS.flatMap((p) => p.ramas.map((r) => r.id))
    expect(RAMAS_UNIVERSO).toHaveLength(12)
    expect(RAMAS_UNIVERSO.map((r) => r.id)).toEqual(idsEsperados)
    expect(RAMAS_UNIVERSO[0].index).toBe('01')
    expect(RAMAS_UNIVERSO[11].index).toBe('12')
  })

  it('todas las 6 ramas nuevas tienen página propia, bloques y checklist', () => {
    const nuevas = ['aterriza', 'study', 'english', 'staffing', 'camello', 'fit']
    for (const id of nuevas) {
      const rama = obtenerRamaPorId(id)
      expect(rama).toBeDefined()
      expect(rama?.href).toBe(`/${id}`)
      expect(rama?.queIncluye.length).toBeGreaterThanOrEqual(3)
      expect(rama?.checklist.length).toBeGreaterThanOrEqual(5)
      expect(existsSync(join(process.cwd(), 'app', id, 'page.tsx'))).toBe(true)
    }
  })

  it('navegación circular entre ramas vecinas funciona en extremos', () => {
    const vPrimero = obtenerVecinosRama('visa')
    expect(vPrimero?.anterior.id).toBe('volunteers')
    expect(vPrimero?.siguiente.id).toBe('aterriza')

    const vUltimo = obtenerVecinosRama('volunteers')
    expect(vUltimo?.anterior.id).toBe('travel')
    expect(vUltimo?.siguiente.id).toBe('visa')
  })

  it('mantiene cumplimiento legal (sin mencionar asesoría migratoria)', () => {
    const archivos = [
      'lib/universo/ramas.ts',
      'app/toto/page.tsx',
      'app/toto/_components/UniversoLatamHome.tsx',
      'components/universo/RamaUniversoView.tsx',
    ]
    for (const rel of archivos) {
      const src = readFileSync(join(process.cwd(), rel), 'utf8').toLowerCase()
      expect(src).not.toContain('asesoría migratoria')
      expect(src).not.toContain('asesoria migratoria')
    }
  })
})
