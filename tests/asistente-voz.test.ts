import { describe, expect, it } from 'vitest'
import { HERRAMIENTAS, instrucciones } from '@/lib/asistente/agente'
import { NOMBRES_HERRAMIENTAS, ejecutar } from '@/lib/asistente/herramientas'
import { coincideNombre, enFrases, limpiarTexto, saludo } from '@/lib/asistente/texto'

describe('limpiarTexto: nada sensible sale del servidor', () => {
  it.each([
    ['Pasaporte AB123456 vence pronto', 'AB123456'],
    ['Pasaporte pe 1234567', '1234567'],
    ['Llamar al +61 426 000 111', '426 000 111'],
    ['CC 1.020.304.050', '1.020.304.050'],
    ['Escribir a ana.perez@gmail.com', 'ana.perez@gmail.com'],
    ['Ver https://x.supabase.co/a?token=abc', 'token=abc'],
  ])('%s', (texto, secreto) => {
    expect(limpiarTexto(texto)).not.toContain(secreto)
  })
  it('conserva fechas, precios y texto normal', () => {
    const t = 'Cita el 2027-01-15 en Sydney, pagó 250 AUD, vuelve 15/02/2027'
    expect(limpiarTexto(t)).toBe(t)
  })
  it('recorta lo largo y respeta los vacíos', () => {
    expect(limpiarTexto('a'.repeat(500), 50)).toHaveLength(51)
    expect(limpiarTexto(null)).toBeNull()
  })
})

describe('coincideNombre', () => {
  it('ignora tildes y mayúsculas', () => expect(coincideNombre('María José Peña', 'maria pena')).toBe(true))
  it('busca por inicio de palabra', () => {
    expect(coincideNombre('Juan Camilo Ríos', 'rios')).toBe(true)
    expect(coincideNombre('Juan Camilo Ríos', 'milo')).toBe(false)
    expect(coincideNombre('Juan', '  ')).toBe(false)
  })
})

describe('saludo', () => {
  const cero = { tareasAtrasadas: 0, tareasHoy: 0, pagosVencidos: 0, documentosPorRevisar: 0, borradoresPendientes: 0 }
  it('todo al día', () => expect(saludo(cero)).toContain('al día'))
  it('singular y plural', () => {
    expect(saludo({ ...cero, tareasHoy: 1, documentosPorRevisar: 9 })).toBe('Quihubo Cristian. Tienes 1 tarea para hoy y 9 documentos por revisar. ¿Por dónde arrancamos?')
  })
})

describe('agente', () => {
  it('las herramientas anunciadas son exactamente las que existen', () => {
    expect(HERRAMIENTAS.map((h) => h.name).sort()).toEqual([...NOMBRES_HERRAMIENTAS].sort())
  })
  it('el prompt deja claro que no envía', () => expect(instrucciones('Dom 2026-12-27')).toContain('Tú NO envías nada'))
})

describe('enFrases', () => {
  it('parte sin perder texto y quita marcas', () => {
    expect(enFrases('Listo. **Tienes 3** tareas, ¿seguimos? Son 1.500 dólares')).toEqual(['Listo.', 'Tienes 3 tareas, ¿seguimos?', 'Son 1.500 dólares'])
    expect(enFrases('  ')).toEqual([])
  })
})

describe('ejecutar valida antes de tocar la base', () => {
  it.each([
    ['borrar_todo', {}],
    ['constructor', {}],
    ['mover_tarea', { id: 'x', fecha: '2027-01-01' }],
    ['mover_tarea', { id: '00000000-0000-4000-8000-000000000000', fecha: '2027-02-31' }],
    ['dejar_borrador', { cliente_id: '00000000-0000-4000-8000-000000000000', canal: 'sms', mensaje: 'hola' }],
    ['listar_clientes', { grupo: 'todos' }],
  ])('%s', async (nombre, args) => {
    expect(await ejecutar(nombre, args)).toMatchObject({ ok: false })
  })
})
