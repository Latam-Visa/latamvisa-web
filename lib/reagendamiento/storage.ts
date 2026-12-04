import type { ReagendamientoFormDraft } from './schema'

const STORAGE_KEY = 'latamvisa_reagendamiento_usa_v1'

export function guardarBorradorReagendamiento(draft: ReagendamientoFormDraft): boolean {
  try {
    if (typeof window === 'undefined') return false
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(draft))
    return true
  } catch {
    return false
  }
}

export function leerBorradorReagendamiento(): ReagendamientoFormDraft | null {
  try {
    if (typeof window === 'undefined') return null
    const raw = window.sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw) as ReagendamientoFormDraft
  } catch {
    return null
  }
}

export function limpiarBorradorReagendamiento(): void {
  try {
    if (typeof window === 'undefined') return
    window.sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // noop
  }
}
