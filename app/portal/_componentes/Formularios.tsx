'use client'
/// <reference types="react-dom/canary" />

import { useState } from 'react'
import Link from 'next/link'
import { useFormState, useFormStatus } from 'react-dom'
import { Eye, EyeOff } from 'lucide-react'
import {
  crearCuentaPortal, entrarPortal, entrarYActivarPortal, nuevaClavePortal, recuperarPortal, type Estado,
} from '../acciones'
import { avisoError, avisoOk, btnPrimario, campo, enlace, etiqueta, foco } from '@/app/(portal)/_componentes/ui'

function Enviar({ texto, cargando }: { texto: string; cargando: string }) {
  const { pending } = useFormStatus()
  return <button type="submit" disabled={pending} className={btnPrimario}>{pending ? cargando : texto}</button>
}

function Mensaje({ estado }: { estado: Estado }) {
  if (!estado?.mensaje) return null
  return <p role={estado.ok ? 'status' : 'alert'} className={estado.ok ? avisoOk : avisoError}>{estado.mensaje}</p>
}

function CampoCorreo({ valor }: { valor?: string }) {
  return (
    <div>
      <label className={etiqueta} htmlFor="email">Correo</label>
      <input id="email" name="email" type="email" inputMode="email" autoComplete="email" required defaultValue={valor} className={campo} placeholder="tu@correo.com" />
    </div>
  )
}

function CampoClave({ nueva, texto = 'Contraseña' }: { nueva?: boolean; texto?: string }) {
  const [ver, setVer] = useState(false)
  return (
    <div>
      <label className={etiqueta} htmlFor="password">{texto}</label>
      <div className="relative">
        <input id="password" name="password" type={ver ? 'text' : 'password'} autoComplete={nueva ? 'new-password' : 'current-password'}
          minLength={nueva ? 8 : undefined} required className={`${campo} pr-12`} />
        <button type="button" onClick={() => setVer(!ver)} aria-label={ver ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          className={`absolute right-1 top-1/2 -translate-y-1/2 h-11 w-11 flex items-center justify-center rounded-lg text-[#0d2b0d]/60 hover:text-[#0d2b0d] ${foco}`}>
          {ver ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
        </button>
      </div>
      {nueva && <p className="mt-1.5 text-xs text-[#0d2b0d]/60">Mínimo 8 caracteres.</p>}
    </div>
  )
}

/* /portal/activar: crear el perfil con la invitación, o entrar con una cuenta que ya existe. */
export function FormularioActivarPortal({ codigo, correo }: { codigo: string; correo: string }) {
  const [modo, setModo] = useState<'crear' | 'entrar'>('crear')
  const [estadoCrear, accionCrear] = useFormState(crearCuentaPortal.bind(null, codigo), null)
  const [estadoEntrar, accionEntrar] = useFormState(entrarYActivarPortal.bind(null, codigo), null)
  return (
    <div className="space-y-5">
      <div role="tablist" aria-label="Cómo quieres entrar" className="grid grid-cols-2 gap-1 rounded-xl bg-[#0d2b0d]/5 p-1">
        {(['crear', 'entrar'] as const).map((m) => (
          <button key={m} type="button" role="tab" aria-selected={modo === m} onClick={() => setModo(m)}
            className={`rounded-lg min-h-[44px] text-sm font-semibold ${foco} ${modo === m ? 'bg-white shadow-sm text-[#0d2b0d]' : 'text-[#0d2b0d]/60'}`}>
            {m === 'crear' ? 'Crear mi perfil' : 'Ya tengo cuenta'}
          </button>
        ))}
      </div>
      {modo === 'crear' ? (
        <form action={accionCrear} className="space-y-4">
          <CampoCorreo valor={correo} />
          <CampoClave nueva texto="Crea una contraseña" />
          <Mensaje estado={estadoCrear} />
          <Enviar texto="Crear mi perfil" cargando="Creando tu perfil…" />
        </form>
      ) : (
        <form action={accionEntrar} className="space-y-4">
          <CampoCorreo valor={correo} />
          <CampoClave />
          <Mensaje estado={estadoEntrar} />
          <Enviar texto="Entrar y continuar" cargando="Entrando…" />
          <p className="text-center text-sm"><Link href="/portal/recuperar" className={enlace}>Olvidé mi contraseña</Link></p>
        </form>
      )}
    </div>
  )
}

export function FormularioEntrarPortal() {
  const [estado, accion] = useFormState(entrarPortal, null)
  return (
    <form action={accion} className="space-y-4">
      <CampoCorreo />
      <CampoClave />
      <Mensaje estado={estado} />
      <Enviar texto="Entrar" cargando="Entrando…" />
      <p className="text-center text-sm"><Link href="/portal/recuperar" className={enlace}>Olvidé mi contraseña</Link></p>
    </form>
  )
}

export function FormularioRecuperarPortal() {
  const [estado, accion] = useFormState(recuperarPortal, null)
  if (estado?.ok) return <Mensaje estado={estado} />
  return (
    <form action={accion} className="space-y-4">
      <CampoCorreo />
      <Mensaje estado={estado} />
      <Enviar texto="Enviarme el enlace" cargando="Enviando…" />
    </form>
  )
}

export function FormularioNuevaClavePortal() {
  const [estado, accion] = useFormState(nuevaClavePortal, null)
  return (
    <form action={accion} className="space-y-4">
      <CampoClave nueva texto="Nueva contraseña" />
      <Mensaje estado={estado} />
      <Enviar texto="Guardar contraseña" cargando="Guardando…" />
    </form>
  )
}
