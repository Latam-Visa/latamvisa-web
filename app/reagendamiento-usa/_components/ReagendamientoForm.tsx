'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Check,
  Lock,
  MapPin,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import {
  CIUDADES_CONSULADOS,
  DEFAULT_DIAS_AVISO,
  MAX_APLICANTES,
  MAX_DIAS_AVISO,
  MIN_APLICANTES,
  MIN_DIAS_AVISO,
  MIN_VENTANA_DIAS,
  WHATSAPP_LATAM_URL,
  calcularPrecioReagendamiento,
  diasEntreISO,
  formatearAud,
  hoyAustraliaISO,
  reagendamientoBaseSchema,
  sumarDiasISO,
  type CiudadConsulado,
  type PrecioReagendamiento,
  type ReagendamientoFormDraft,
} from '@/lib/reagendamiento/schema'
import {
  guardarBorradorReagendamiento,
  leerBorradorReagendamiento,
} from '@/lib/reagendamiento/storage'

interface Props {
  initialPrices: PrecioReagendamiento[]
}

const INPUT_CLASS =
  'w-full min-h-[46px] bg-[#F5F5F0] border border-[#E5E5E5] rounded-xl px-4 py-3 text-base sm:text-sm text-[#0A0A0A] placeholder:text-[#8A8A8A] focus:outline-none focus:border-[#C8FF00] focus:ring-2 focus:ring-[#C8FF00] focus:bg-white transition-colors'

const READONLY_CLASS =
  'w-full min-h-[46px] bg-[#F5F5F0] border border-[#E5E5E5] rounded-xl px-4 py-3 text-base sm:text-sm text-[#525252] font-medium cursor-not-allowed'

export default function ReagendamientoForm({ initialPrices }: Props) {
  const router = useRouter()

  const hoy = useMemo(() => hoyAustraliaISO(), [])
  const inicioPorDefecto = useMemo(() => sumarDiasISO(hoy, DEFAULT_DIAS_AVISO), [hoy])
  const finPorDefecto = useMemo(() => sumarDiasISO(inicioPorDefecto, 120), [inicioPorDefecto])

  const [precios, setPrecios] = useState<PrecioReagendamiento[]>(initialPrices)
  const [cargandoPrecios, setCargandoPrecios] = useState(initialPrices.length === 0)

  const [numAplicantes, setNumAplicantes] = useState<number>(1)
  const [mismaCuenta, setMismaCuenta] = useState<boolean>(true)
  const [consulados, setConsulados] = useState<CiudadConsulado[]>([...CIUDADES_CONSULADOS])
  const [diasAviso, setDiasAviso] = useState<number>(DEFAULT_DIAS_AVISO)
  const [ventanaInicio, setVentanaInicio] = useState<string>(inicioPorDefecto)
  const [ventanaFin, setVentanaFin] = useState<string>(finPorDefecto)
  const [tieneCitaActual, setTieneCitaActual] = useState<boolean>(false)
  const [fechaCitaActual, setFechaCitaActual] = useState<string>('')
  const [requisitosConfirmados, setRequisitosConfirmados] = useState<boolean>(false)
  const [nombre, setNombre] = useState<string>('')
  const [email, setEmail] = useState<string>('')
  const [whatsapp, setWhatsapp] = useState<string>('+61 ')
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [errorGeneral, setErrorGeneral] = useState<string>('')

  // Cargar precios desde Supabase (RLS lectura pública)
  useEffect(() => {
    let mounted = true
    const sb = createClient()
    sb.from('reagendamiento_precios')
      .select('num_ciudades, precio_primera_persona_aud, precio_persona_adicional_aud, activo')
      .eq('activo', true)
      .order('num_ciudades', { ascending: true })
      .then(({ data, error }) => {
        if (!mounted) return
        if (!error && data && data.length > 0) {
          setPrecios(
            data.map((r) => ({
              num_ciudades: Number(r.num_ciudades),
              precio_primera_persona_aud: Number(r.precio_primera_persona_aud),
              precio_persona_adicional_aud: Number(r.precio_persona_adicional_aud),
              activo: Boolean(r.activo),
            })),
          )
        }
        setCargandoPrecios(false)
      })
    return () => {
      mounted = false
    }
  }, [])

  // Restaurar borrador si vuelve desde /terminos
  useEffect(() => {
    const draft = leerBorradorReagendamiento()
    if (!draft) return
    if (draft.num_aplicantes >= MIN_APLICANTES && draft.num_aplicantes <= MAX_APLICANTES) {
      setNumAplicantes(draft.num_aplicantes)
    }
    if (typeof draft.misma_cuenta_portal === 'boolean') setMismaCuenta(draft.misma_cuenta_portal)
    if (Array.isArray(draft.consulados) && draft.consulados.length > 0) {
      setConsulados(draft.consulados)
    }
    if (typeof draft.dias_aviso === 'number') setDiasAviso(draft.dias_aviso)
    if (draft.ventana_inicio) setVentanaInicio(draft.ventana_inicio)
    if (draft.ventana_fin) setVentanaFin(draft.ventana_fin)
    if (typeof draft.tiene_cita_actual === 'boolean') setTieneCitaActual(draft.tiene_cita_actual)
    if (draft.fecha_cita_actual) setFechaCitaActual(draft.fecha_cita_actual)
    if (typeof draft.requisitos_confirmados === 'boolean') {
      setRequisitosConfirmados(draft.requisitos_confirmados)
    }
    if (draft.nombre) setNombre(draft.nombre)
    if (draft.email) setEmail(draft.email)
    if (draft.whatsapp) setWhatsapp(draft.whatsapp)
  }, [])

  const fechaMinimaInicio = useMemo(() => sumarDiasISO(hoy, diasAviso), [hoy, diasAviso])

  // Si cambian los días de aviso y el inicio queda antes del mínimo, se ajusta
  useEffect(() => {
    if (ventanaInicio && fechaMinimaInicio && ventanaInicio < fechaMinimaInicio) {
      setVentanaInicio(fechaMinimaInicio)
    }
  }, [fechaMinimaInicio, ventanaInicio])

  const diasVentana = useMemo(
    () => diasEntreISO(ventanaInicio, ventanaFin),
    [ventanaInicio, ventanaFin],
  )
  const ventanaCorta = diasVentana !== null && diasVentana < MIN_VENTANA_DIAS

  const calculo = useMemo(
    () => calcularPrecioReagendamiento(precios, consulados.length, numAplicantes),
    [precios, consulados.length, numAplicantes],
  )

  const todasSeleccionadas = consulados.length === CIUDADES_CONSULADOS.length

  const toggleCiudad = (ciudad: CiudadConsulado) => {
    setConsulados((prev) =>
      prev.includes(ciudad) ? prev.filter((c) => c !== ciudad) : [...prev, ciudad],
    )
    setErrores((prev) => {
      const next = { ...prev }
      delete next.consulados
      return next
    })
  }

  const seleccionarTodas = () => {
    setConsulados([...CIUDADES_CONSULADOS])
    setErrores((prev) => {
      const next = { ...prev }
      delete next.consulados
      return next
    })
  }

  const limpiarError = (campo: string) => {
    setErrores((prev) => {
      if (!prev[campo]) return prev
      const next = { ...prev }
      delete next[campo]
      return next
    })
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setErrorGeneral('')

    const draft: ReagendamientoFormDraft = {
      num_aplicantes: numAplicantes,
      misma_cuenta_portal: mismaCuenta,
      consulados,
      ventana_inicio: ventanaInicio,
      ventana_fin: ventanaFin,
      dias_aviso: diasAviso,
      tiene_cita_actual: tieneCitaActual,
      fecha_cita_actual: tieneCitaActual ? fechaCitaActual : '',
      requisitos_confirmados: requisitosConfirmados,
      nombre: nombre.trim(),
      email: email.trim().toLowerCase(),
      whatsapp: whatsapp.trim(),
    }

    const parsed = reagendamientoBaseSchema.safeParse(draft)
    if (!parsed.success) {
      const mapa: Record<string, string> = {}
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || 'general')
        if (!mapa[key]) mapa[key] = issue.message
      }
      setErrores(mapa)
      setErrorGeneral('Revisa los campos marcados antes de continuar.')
      return
    }

    if (!calculo) {
      setErrorGeneral('No pudimos calcular el precio en este momento. Recarga la página e intenta de nuevo.')
      return
    }

    const guardado = guardarBorradorReagendamiento(draft)
    if (!guardado) {
      setErrorGeneral('Tu navegador bloqueó el almacenamiento temporal. Activa cookies/almacenamiento e intenta de nuevo.')
      return
    }

    router.push('/reagendamiento-usa/terminos')
  }

  const bloqueoContinuar = !mismaCuenta || ventanaCorta || consulados.length === 0 || !calculo

  const textoPersonas = numAplicantes === 1 ? '1 persona' : `${numAplicantes} personas`
  const textoCiudades =
    consulados.length === 1 ? '1 ciudad' : `${consulados.length} ciudades`

  return (
    <div className="min-h-screen bg-[#FAFAF7] text-[#111111] font-funnel overflow-x-hidden selection:bg-[#C8FF00]/40 selection:text-[#111111]">
      {/* Header limpio con logo */}
      <header className="w-full bg-white/90 backdrop-blur-md border-b border-[#E5E5E5] sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-4">
          <Link href="/" className="inline-flex items-center hover:opacity-80 transition-opacity">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="LATAM VISA"
              className="h-10 sm:h-12 w-auto object-contain"
            />
          </Link>
          <a
            href={WHATSAPP_LATAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-[#5B6A00]/30 bg-[#F2FBDD] px-3.5 py-2 text-xs font-bold text-[#2F4A00] hover:bg-[#C8FF00] transition-colors min-h-[40px]"
          >
            Dudas por WhatsApp
          </a>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 pb-20">
        {/* Hero */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-3xl mb-8 sm:mb-12"
        >
          <span className="inline-block font-iceland text-[#5B6A00] font-bold text-xs tracking-[0.2em] uppercase mb-3 border border-[#5B6A00]/30 bg-[#C8FF00]/25 px-3.5 py-1 rounded-sm">
            AUSTRALIA · VISA B1/B2
          </span>
          <h1 className="font-monument font-black text-2xl sm:text-3xl lg:text-4xl tracking-tight text-[#111111] leading-tight mb-4">
            Reagendamiento de cita — Visa de EE.UU.
          </h1>
          <p className="text-base sm:text-lg text-[#404040] leading-relaxed mb-4">
            ¿Tu cita quedó para dentro de meses? Buscamos una más pronto por ti en Sydney,
            Melbourne, Perth o Canberra.
          </p>
          <div className="inline-flex items-start gap-2.5 rounded-xl bg-[#F2FBDD] border border-[#D9EFB0] px-4 py-3 text-sm text-[#2F4A00]">
            <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5 text-[#2F4A00]" />
            <span className="font-medium leading-snug">
              Sin promesas falsas: si no conseguimos cita dentro de tus fechas, te devolvemos el
              100%.
            </span>
          </div>
        </motion.section>

        {/* Formulario + Tarjeta de precio */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start"
        >
          {/* Columna izquierda: formulario */}
          <div className="lg:col-span-7 space-y-6">
            {/* Bloque 1: Servicio fijo */}
            <section className="bg-white border border-[#E5E5E5] rounded-2xl p-5 sm:p-7 shadow-[0_2px_16px_-6px_rgba(0,0,0,0.05)] space-y-5">
              <div>
                <h2 className="font-monument text-sm sm:text-base uppercase tracking-wide text-[#111111]">
                  1. Detalles del servicio
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-[#525252]">País</label>
                  <input
                    type="text"
                    value="Australia"
                    readOnly
                    aria-readonly="true"
                    className={READONLY_CLASS}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-[#525252]">Tipo de visa</label>
                  <input
                    type="text"
                    value="B1/B2 (turismo/negocios)"
                    readOnly
                    aria-readonly="true"
                    className={READONLY_CLASS}
                  />
                  <p className="text-xs text-[#525252] mt-0.5">
                    ¿Otra visa?{' '}
                    <a
                      href={WHATSAPP_LATAM_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-[#2F4A00] underline underline-offset-2 hover:text-[#5B6A00]"
                    >
                      Escríbenos por WhatsApp
                    </a>
                  </p>
                </div>
              </div>

              {/* Número de personas */}
              <div className="pt-2 border-t border-[#F0F0EA] space-y-4">
                <div className="flex items-center justify-between gap-4 p-4 rounded-xl border border-[#E5E5E5] bg-[#FAFAF7]">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#F2FBDD] flex items-center justify-center shrink-0">
                      <Users className="w-5 h-5 text-[#2F4A00]" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-[#111111]">
                        Número de personas
                      </div>
                      <div className="text-xs text-[#525252]">Entre 1 y 6 aplicantes</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 bg-white rounded-xl p-1 border border-[#E5E5E5]">
                    <button
                      type="button"
                      onClick={() => setNumAplicantes((n) => Math.max(MIN_APLICANTES, n - 1))}
                      disabled={numAplicantes <= MIN_APLICANTES}
                      aria-label="Restar una persona"
                      className="w-9 h-9 flex items-center justify-center rounded-lg bg-[#F5F5F0] border border-[#E5E5E5] text-[#111111] font-bold hover:bg-[#C8FF00]/40 disabled:opacity-40 transition-colors"
                    >
                      -
                    </button>
                    <span className="font-monument text-sm w-6 text-center text-[#111111]">
                      {numAplicantes}
                    </span>
                    <button
                      type="button"
                      onClick={() => setNumAplicantes((n) => Math.min(MAX_APLICANTES, n + 1))}
                      disabled={numAplicantes >= MAX_APLICANTES}
                      aria-label="Sumar una persona"
                      className="w-9 h-9 flex items-center justify-center rounded-lg bg-[#F5F5F0] border border-[#E5E5E5] text-[#111111] font-bold hover:bg-[#C8FF00]/40 disabled:opacity-40 transition-colors"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* ¿Están todas en la misma cuenta del portal? */}
                <div className="flex flex-col gap-2">
                  <span className="text-sm font-medium text-[#525252]">
                    ¿Están todas en la misma cuenta del portal? <span className="text-[#DC2626]">*</span>
                  </span>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setMismaCuenta(true)
                        limpiarError('misma_cuenta_portal')
                      }}
                      className={`min-h-[46px] rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors ${
                        mismaCuenta
                          ? 'bg-[#F2FBDD] border-[#5B6A00] text-[#2F4A00]'
                          : 'bg-white border-[#E5E5E5] text-[#525252] hover:bg-[#F5F5F0]'
                      }`}
                    >
                      Sí, misma cuenta
                    </button>
                    <button
                      type="button"
                      onClick={() => setMismaCuenta(false)}
                      className={`min-h-[46px] rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors ${
                        !mismaCuenta
                          ? 'bg-[#FEF2F2] border-[#DC2626] text-[#B91C1C]'
                          : 'bg-white border-[#E5E5E5] text-[#525252] hover:bg-[#F5F5F0]'
                      }`}
                    >
                      No, cuentas separadas
                    </button>
                  </div>

                  {!mismaCuenta && (
                    <div
                      role="alert"
                      className="mt-1 flex items-start gap-2.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3.5 text-sm text-[#B91C1C]"
                    >
                      <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                      <span>
                        Cada cuenta del portal es un pago aparte. Haz una solicitud por cada cuenta.
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* Bloque 2: Ciudades y fechas */}
            <section className="bg-white border border-[#E5E5E5] rounded-2xl p-5 sm:p-7 shadow-[0_2px_16px_-6px_rgba(0,0,0,0.05)] space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-monument text-sm sm:text-base uppercase tracking-wide text-[#111111]">
                  2. Ciudades y ventana de fechas
                </h2>
                <button
                  type="button"
                  onClick={seleccionarTodas}
                  disabled={todasSeleccionadas}
                  className="text-xs font-bold text-[#2F4A00] bg-[#F2FBDD] border border-[#D9EFB0] px-3 py-1.5 rounded-full hover:bg-[#C8FF00] disabled:opacity-50 transition-colors"
                >
                  Seleccionar todas
                </button>
              </div>

              {/* Ciudades */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-[#525252] flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#5B6A00]" />
                  Ciudades (consulados) <span className="text-[#DC2626]">*</span>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {CIUDADES_CONSULADOS.map((ciudad) => {
                    const activa = consulados.includes(ciudad)
                    return (
                      <button
                        key={ciudad}
                        type="button"
                        onClick={() => toggleCiudad(ciudad)}
                        aria-pressed={activa}
                        className={`min-h-[48px] rounded-xl border px-4 py-3 text-sm font-semibold flex items-center justify-between gap-2 transition-all ${
                          activa
                            ? 'bg-[#F2FBDD] border-[#5B6A00] text-[#2F4A00] shadow-[0_2px_10px_-4px_rgba(91,106,0,0.25)]'
                            : 'bg-white border-[#E5E5E5] text-[#404040] hover:bg-[#F5F5F0]'
                        }`}
                      >
                        <span>{ciudad}</span>
                        <span
                          className={`w-5 h-5 rounded-md flex items-center justify-center border ${
                            activa
                              ? 'bg-[#C8FF00] border-[#5B6A00] text-[#111111]'
                              : 'bg-[#F5F5F0] border-[#D4D4D4]'
                          }`}
                        >
                          {activa && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </span>
                      </button>
                    )
                  })}
                </div>
                {errores.consulados && (
                  <p className="text-xs text-[#DC2626] flex items-center gap-1 mt-1">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    {errores.consulados}
                  </p>
                )}
              </div>

              {/* Días mínimos de aviso */}
              <div className="space-y-1.5">
                <label htmlFor="dias_aviso" className="text-sm font-medium text-[#525252]">
                  Días mínimos de aviso (0 a 30) <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  id="dias_aviso"
                  type="number"
                  min={MIN_DIAS_AVISO}
                  max={MAX_DIAS_AVISO}
                  value={diasAviso}
                  onChange={(e) => {
                    const val = e.target.value === '' ? 0 : Number(e.target.value)
                    const clamped = Math.max(MIN_DIAS_AVISO, Math.min(MAX_DIAS_AVISO, Math.trunc(val)))
                    setDiasAviso(Number.isFinite(clamped) ? clamped : 0)
                    limpiarError('dias_aviso')
                  }}
                  className={INPUT_CLASS}
                />
                <p className="text-xs text-[#525252]">
                  Los días mínimos entre que te agendamos y tu cita. Pon 0 si puedes ir al día
                  siguiente.
                </p>
                {errores.dias_aviso && (
                  <p className="text-xs text-[#DC2626] flex items-center gap-1">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    {errores.dias_aviso}
                  </p>
                )}
              </div>

              {/* Ventana de fechas */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[#525252] flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-[#5B6A00]" />
                    Ventana de fechas <span className="text-[#DC2626]">*</span>
                  </span>
                  {diasVentana !== null && diasVentana >= 0 && (
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                        ventanaCorta
                          ? 'bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]'
                          : 'bg-[#F2FBDD] text-[#2F4A00] border border-[#D9EFB0]'
                      }`}
                    >
                      {diasVentana} días
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="ventana_inicio" className="text-xs font-medium text-[#525252]">
                      Desde
                    </label>
                    <input
                      id="ventana_inicio"
                      type="date"
                      min={fechaMinimaInicio}
                      value={ventanaInicio}
                      onChange={(e) => {
                        setVentanaInicio(e.target.value)
                        limpiarError('ventana_inicio')
                        limpiarError('ventana_fin')
                      }}
                      className={INPUT_CLASS}
                    />
                    {errores.ventana_inicio && (
                      <p className="text-xs text-[#DC2626] flex items-start gap-1">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{errores.ventana_inicio}</span>
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="ventana_fin" className="text-xs font-medium text-[#525252]">
                      Hasta (mínimo 100 días desde inicio)
                    </label>
                    <input
                      id="ventana_fin"
                      type="date"
                      min={ventanaInicio || fechaMinimaInicio}
                      value={ventanaFin}
                      onChange={(e) => {
                        setVentanaFin(e.target.value)
                        limpiarError('ventana_fin')
                      }}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                {ventanaCorta && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] p-3.5 text-sm text-[#92400E]"
                  >
                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">
                        La ventana debe ser de al menos {MIN_VENTANA_DIAS} días.
                      </p>
                      <p className="mt-1">
                        Para ventanas más cortas te cotizamos por WhatsApp:{' '}
                        <a
                          href={WHATSAPP_LATAM_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-bold underline underline-offset-2 text-[#78350F]"
                        >
                          escribir ahora
                        </a>
                        .
                      </p>
                    </div>
                  </div>
                )}

                {!ventanaCorta && errores.ventana_fin && (
                  <p className="text-xs text-[#DC2626] flex items-start gap-1">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{errores.ventana_fin}</span>
                  </p>
                )}
              </div>

              {/* ¿Ya tienes cita? */}
              <div className="pt-2 border-t border-[#F0F0EA] space-y-3">
                <span className="text-sm font-medium text-[#525252] block">
                  ¿Ya tienes cita agendada actualmente? <span className="text-[#DC2626]">*</span>
                </span>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setTieneCitaActual(true)}
                    className={`min-h-[46px] rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors ${
                      tieneCitaActual
                        ? 'bg-[#F2FBDD] border-[#5B6A00] text-[#2F4A00]'
                        : 'bg-white border-[#E5E5E5] text-[#525252] hover:bg-[#F5F5F0]'
                    }`}
                  >
                    Sí, ya tengo cita
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTieneCitaActual(false)
                      setFechaCitaActual('')
                      limpiarError('fecha_cita_actual')
                    }}
                    className={`min-h-[46px] rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors ${
                      !tieneCitaActual
                        ? 'bg-[#F2FBDD] border-[#5B6A00] text-[#2F4A00]'
                        : 'bg-white border-[#E5E5E5] text-[#525252] hover:bg-[#F5F5F0]'
                    }`}
                  >
                    No todavía
                  </button>
                </div>

                {tieneCitaActual && (
                  <div className="flex flex-col gap-1.5 pt-1">
                    <label htmlFor="fecha_cita_actual" className="text-sm font-medium text-[#525252]">
                      Fecha actual de tu cita <span className="text-[#DC2626]">*</span>
                    </label>
                    <input
                      id="fecha_cita_actual"
                      type="date"
                      value={fechaCitaActual}
                      onChange={(e) => {
                        setFechaCitaActual(e.target.value)
                        limpiarError('fecha_cita_actual')
                      }}
                      className={INPUT_CLASS}
                    />
                    {errores.fecha_cita_actual && (
                      <p className="text-xs text-[#DC2626] flex items-center gap-1">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        {errores.fecha_cita_actual}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </section>

            {/* Bloque 3: Tus datos y requisitos */}
            <section className="bg-white border border-[#E5E5E5] rounded-2xl p-5 sm:p-7 shadow-[0_2px_16px_-6px_rgba(0,0,0,0.05)] space-y-5">
              <h2 className="font-monument text-sm sm:text-base uppercase tracking-wide text-[#111111]">
                3. Tus datos de contacto
              </h2>

              {/* Aviso de seguridad — nunca pedimos contraseña */}
              <div className="flex items-start gap-3 rounded-xl bg-[#FAFAF7] border border-[#D9EFB0] p-4">
                <Lock className="w-5 h-5 text-[#2F4A00] shrink-0 mt-0.5" />
                <p className="text-sm text-[#2F4A00] font-medium leading-snug">
                  Nunca te vamos a pedir tu contraseña del portal.
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="nombre" className="text-sm font-medium text-[#525252]">
                    Nombre completo <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    id="nombre"
                    type="text"
                    autoComplete="name"
                    value={nombre}
                    onChange={(e) => {
                      setNombre(e.target.value)
                      limpiarError('nombre')
                    }}
                    placeholder="Ej: Laura Camila Gómez"
                    className={INPUT_CLASS}
                  />
                  {errores.nombre && (
                    <p className="text-xs text-[#DC2626] flex items-center gap-1">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      {errores.nombre}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="email" className="text-sm font-medium text-[#525252]">
                      Email <span className="text-[#DC2626]">*</span>
                    </label>
                    <input
                      id="email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value)
                        limpiarError('email')
                      }}
                      placeholder="tu@correo.com"
                      className={INPUT_CLASS}
                    />
                    {errores.email && (
                      <p className="text-xs text-[#DC2626] flex items-center gap-1">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        {errores.email}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="whatsapp" className="text-sm font-medium text-[#525252]">
                      WhatsApp (con indicativo) <span className="text-[#DC2626]">*</span>
                    </label>
                    <input
                      id="whatsapp"
                      type="tel"
                      autoComplete="tel"
                      value={whatsapp}
                      onChange={(e) => {
                        setWhatsapp(e.target.value)
                        limpiarError('whatsapp')
                      }}
                      placeholder="+61 412 345 678"
                      className={INPUT_CLASS}
                    />
                    {errores.whatsapp && (
                      <p className="text-xs text-[#DC2626] flex items-center gap-1">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        {errores.whatsapp}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Checkbox requisitos previos */}
              <div className="pt-2 border-t border-[#F0F0EA]">
                <label className="flex items-start gap-3 cursor-pointer p-3.5 rounded-xl bg-[#FAFAF7] border border-[#E5E5E5] hover:border-[#C8FF00] transition-colors">
                  <input
                    type="checkbox"
                    checked={requisitosConfirmados}
                    onChange={(e) => {
                      setRequisitosConfirmados(e.target.checked)
                      limpiarError('requisitos_confirmados')
                    }}
                    className="mt-0.5 h-5 w-5 rounded border-[#D4D4D4] accent-[#2F4A00] shrink-0 cursor-pointer"
                  />
                  <span className="text-sm text-[#111111] leading-snug">
                    Ya tengo el DS-160 completo, la tarifa consular (MRV) pagada y mi cuenta en el
                    portal oficial. <span className="text-[#DC2626]">*</span>
                  </span>
                </label>
                {errores.requisitos_confirmados && (
                  <p className="text-xs text-[#DC2626] flex items-center gap-1 mt-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    {errores.requisitos_confirmados}
                  </p>
                )}
              </div>
            </section>
          </div>

          {/* Columna derecha: Tarjeta de precio sticky */}
          <aside className="lg:col-span-5 lg:sticky lg:top-24">
            <div className="rounded-2xl border border-[#C8FF00]/60 bg-gradient-to-br from-[#B22234]/10 via-white to-[#3C3B6E]/10 p-6 sm:p-7 shadow-[0_12px_36px_-14px_rgba(47,74,0,0.16)] space-y-6">
              <div>
                <span className="inline-block font-iceland text-[#5B6A00] font-bold text-xs tracking-[0.2em] uppercase border border-[#5B6A00]/30 bg-[#C8FF00]/25 px-3 py-1 rounded-sm mb-3">
                  TARIFA DEL SERVICIO
                </span>

                {cargandoPrecios ? (
                  <div className="h-10 w-44 rounded-lg bg-[#F0F0EA] animate-pulse" />
                ) : calculo ? (
                  <div className="space-y-1.5">
                    <p className="text-sm font-medium text-[#404040]">
                      Para <strong className="text-[#111111]">{textoPersonas}</strong> en{' '}
                      <strong className="text-[#111111]">{textoCiudades}</strong>:
                    </p>
                    <p className="font-funnel font-bold text-3xl sm:text-4xl text-[#111111] tracking-tight">
                      AUD {formatearAud(calculo.totalAud)}
                    </p>
                    <p className="text-xs text-[#525252]">
                      Primera persona: AUD {formatearAud(calculo.primeraPersonaAud)}
                      {numAplicantes > 1
                        ? ` + ${numAplicantes - 1} adicional(es) × AUD ${formatearAud(calculo.adicionalAud)}`
                        : ''}
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-[#525252]">
                    Selecciona al menos una ciudad para ver el precio.
                  </p>
                )}
              </div>

              <p className="text-xs text-[#404040] leading-relaxed bg-white/80 border border-[#E5E5E5] rounded-xl p-3.5">
                Más ciudades = cita más rápida y menor precio. Ventanas más amplias consiguen cita
                más rápido.
              </p>

              {/* Resumen rápido */}
              <div className="space-y-2.5 border-t border-[#111111]/10 pt-5 text-sm">
                <div className="flex justify-between gap-3">
                  <span className="text-[#525252]">Consulados</span>
                  <span className="font-semibold text-[#111111] text-right">
                    {consulados.length > 0 ? consulados.join(', ') : 'Ninguno'}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[#525252]">Personas</span>
                  <span className="font-semibold text-[#111111]">{textoPersonas}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[#525252]">Días de aviso</span>
                  <span className="font-semibold text-[#111111]">
                    {diasAviso} {diasAviso === 1 ? 'día' : 'días'}
                  </span>
                </div>
              </div>

              {errorGeneral && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3 text-xs text-[#B91C1C]"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorGeneral}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={bloqueoContinuar}
                className="w-full min-h-[52px] px-6 py-3.5 rounded-xl bg-[#C8FF00] text-[#111111] font-monument text-xs sm:text-sm uppercase tracking-wide font-bold hover:bg-[#b5eb00] active:scale-[0.99] transition-all disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 shadow-[0_6px_20px_-6px_rgba(91,106,0,0.35)]"
              >
                <span>Continuar</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <p className="text-[11px] text-center text-[#525252] leading-relaxed">
                En el siguiente paso verás los términos completos antes de ir al pago seguro con
                Stripe.
              </p>
            </div>
          </aside>
        </form>
      </main>
    </div>
  )
}
